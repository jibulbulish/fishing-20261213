// SPDX-License-Identifier: MIT
// The lake itself: day clock, swimming fish, casting, the bite you must read,
// the fight you must not mash, the catch log and the shop till.
// Rendering lives in render.js / hud.js; this file only decides what happens.

import { BAITS, DAY_SECONDS, FIELD, LINES, RODS, SPECIES, SPOTS } from './config.js';
import { clamp, lerp, makeRng } from './rng.js';

export const PHASE = {
  TITLE: 'title', AIM: 'aim', FLY: 'fly', WAIT: 'wait', BITE: 'bite',
  FIGHT: 'fight', CAUGHT: 'caught', LOST: 'lost', DAY_END: 'dayEnd',
};

const depthY = (d) => FIELD.waterY + 26 + d * (FIELD.height - FIELD.waterY - 70);

export class World {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.resetDay();
    this.coins = 40;
    this.rodTier = 0;
    this.lineTier = 0;
    this.ownedBaits = new Set(['worm']);
    this.bait = 'worm';
    this.bestKg = 0;
    this.daysFished = 1;
  }

  resetDay() {
    this.phase = PHASE.TITLE;
    this.time = 0;                 // seconds into the day
    this.spot = 1;                 // Lantern Pier
    this.fish = [];
    this.particles = [];
    this.rings = [];
    this.log = [];                 // today's catches, newest first
    this.dayCoins = 0;
    this.message = '';
    this.messageT = 0;
    this.power = 0;                // cast charge 0..1
    this.charging = false;
    this.bobber = null;            // {x, y, lureY, dip}
    this.hooked = null;            // the fish on the line
    this.tension = 0;
    this.fishDist = 0;             // metres of line out during a fight
    this.stamina = 1;
    this.biteTimer = 0;
    this.nibbles = 0;
    this.overlay = null;           // 'log' | 'shop' | null
    this.lastCatch = null;
    this.shake = 0;
    for (let i = 0; i < 16; i++) this.fish.push(this.spawnFish(true));
  }

  get dayFrac() { return clamp(this.time / DAY_SECONDS, 0, 1); }
  get rod() { return RODS[this.rodTier]; }
  get line() { return LINES[this.lineTier]; }
  get spotDef() { return SPOTS[this.spot]; }
  get caughtCount() { return this.log.length; }
  get dayWeight() { return this.log.reduce((s, c) => s + c.kg, 0); }

  clockLabel() {
    const mins = 5 * 60 + this.dayFrac * 15 * 60; // 05:00 dawn .. 20:00 dusk
    const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  // Pick a species that belongs at this spot, at this hour, weighted by rarity
  // and by whether the chosen bait is the one it loves.
  pickSpecies() {
    const spotId = this.spotDef.id, t = this.dayFrac;
    let total = 0;
    const weights = SPECIES.map((sp) => {
      if (!sp.spots.includes(spotId)) return 0;
      const inHours = t >= sp.hours[0] && t <= sp.hours[1];
      let w = sp.rarity * (inHours ? 1 : 0.12);
      if (sp.bait === this.bait) w *= 2.6;
      total += w;
      return w;
    });
    let roll = this.rng.next() * total;
    for (let i = 0; i < SPECIES.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return SPECIES[i];
    }
    return SPECIES[0];
  }

  spawnFish(anywhere = false) {
    const sp = this.pickSpecies();
    const dir = this.rng.chance(0.5) ? 1 : -1;
    return {
      sp, dir,
      x: anywhere ? this.rng.range(330, 1240) : (dir > 0 ? 300 : 1260),
      y: depthY(clamp(sp.depth + this.rng.range(-0.09, 0.09), 0.04, 0.98)),
      speed: this.rng.range(14, 34) * (1.25 - sp.fight * 0.25),
      phase: this.rng.range(0, Math.PI * 2),
      size: this.rng.range(0.75, 1.3),
      state: 'swim',       // swim | curious | nibble | hooked | flee
      interest: 0,
      kg: this.rng.range(sp.kg[0], sp.kg[1]),
    };
  }

  say(text, seconds = 2.6) { this.message = text; this.messageT = seconds; }

  splash(x, y, n = 14, power = 1) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y, vx: this.rng.range(-70, 70) * power, vy: this.rng.range(-190, -40) * power,
        life: this.rng.range(0.35, 0.8), r: this.rng.range(1.5, 3.6),
      });
    }
    this.rings.push({ x, y: FIELD.waterY + 4, r: 6, life: 1 });
  }

  startCast() {
    if (this.phase !== PHASE.AIM) return;
    this.charging = true;
    this.power = 0;
  }

  releaseCast() {
    if (!this.charging || this.phase !== PHASE.AIM) return;
    this.charging = false;
    const reach = this.rod.reach * this.spotDef.depth;
    const dist = 190 + this.power * 640 * reach;
    this.bobber = {
      x: FIELD.dockX + 60 + dist, y: FIELD.waterY + 2,
      lureDepth: 0.35, dip: 0, flyT: 0,
      fromX: FIELD.dockX + 118, fromY: 196,
    };
    this.phase = PHASE.FLY;
    this.nibbles = 0;
    this.say(this.power > 0.92 ? 'A mighty cast!' : this.power < 0.25 ? 'A gentle plop…' : 'Cast away…', 1.4);
  }

  // The reading part: nibbles dip the bobber, a real bite plunges it.
  // Pressing on a nibble scares the fish; waiting too long loses the bite.
  tryHook() {
    if (this.phase === PHASE.WAIT) {
      const near = this.fish.find((f) => f.state === 'nibble');
      if (near) { near.state = 'flee'; near.interest = 0; }
      this.say('Too soon — that was only a nibble.', 2);
      this.splash(this.bobber.x, FIELD.waterY, 8, 0.6);
      return;
    }
    if (this.phase !== PHASE.BITE || !this.hooked) return;
    const f = this.hooked;
    f.state = 'hooked';
    this.phase = PHASE.FIGHT;
    this.fishDist = clamp((f.x - FIELD.dockX) / 26, 6, 34);
    this.stamina = 1;
    this.tension = 0.35;
    this.runTimer = this.rng.range(0.8, 1.8);
    this.running = 0;
    this.shake = 0.35;
    this.splash(f.x, FIELD.waterY, 26, 1.3);
    this.say(`Hooked! Something ${f.kg > 3 ? 'heavy' : 'lively'} — hold to reel, ease off when the line screams.`, 3);
  }

  landFish() {
    const f = this.hooked;
    const value = Math.max(2, Math.round(f.kg * f.sp.value * 0.55 * (f.size > 1.18 ? 1.5 : 1)));
    const entry = { sp: f.sp, kg: f.kg, value, at: this.clockLabel(), spot: this.spotDef.name, trophy: f.size > 1.18 };
    this.log.unshift(entry);
    this.lastCatch = entry;
    this.coins += value;
    this.dayCoins += value;
    this.bestKg = Math.max(this.bestKg, f.kg);
    this.phase = PHASE.CAUGHT;
    this.splash(FIELD.dockX + 90, FIELD.waterY, 30, 1.4);
    this.fish = this.fish.filter((x) => x !== f);
    this.fish.push(this.spawnFish());
    this.hooked = null;
    this.bobber = null;
  }

  loseFish(reason) {
    if (this.hooked) { this.hooked.state = 'flee'; this.hooked.interest = 0; }
    this.hooked = null;
    this.bobber = null;
    this.phase = PHASE.LOST;
    this.lostTimer = 1.6;
    this.say(reason, 2.4);
  }

  setSpot(index) {
    if (index === this.spot || this.phase === PHASE.FIGHT) return;
    this.spot = index;
    this.bobber = null;
    if (this.phase !== PHASE.TITLE) this.phase = PHASE.AIM;
    this.fish = [];
    for (let i = 0; i < 16; i++) this.fish.push(this.spawnFish(true));
    this.say(`${this.spotDef.name} — ${this.spotDef.blurb}`, 3);
  }

  cycleBait() {
    const owned = BAITS.filter((b) => this.ownedBaits.has(b.id));
    const i = owned.findIndex((b) => b.id === this.bait);
    this.bait = owned[(i + 1) % owned.length].id;
    this.say(`Bait: ${BAITS.find((b) => b.id === this.bait).name}`, 1.6);
  }

  // Shop: returns a message. Buying is how a good day becomes a better tomorrow.
  buy(kind) {
    if (kind === 'rod' && this.rodTier < RODS.length - 1) {
      const next = RODS[this.rodTier + 1];
      if (this.coins < next.cost) return `Need ${next.cost} coins for the ${next.name}.`;
      this.coins -= next.cost; this.rodTier++;
      return `${next.name} in hand. Longer casts, faster reel.`;
    }
    if (kind === 'line' && this.lineTier < LINES.length - 1) {
      const next = LINES[this.lineTier + 1];
      if (this.coins < next.cost) return `Need ${next.cost} coins for ${next.name}.`;
      this.coins -= next.cost; this.lineTier++;
      return `${next.name} spooled. The line will forgive more.`;
    }
    const bait = BAITS.find((b) => b.id === kind);
    if (bait && !this.ownedBaits.has(bait.id)) {
      if (this.coins < bait.cost) return `Need ${bait.cost} coins for ${bait.name}.`;
      this.coins -= bait.cost; this.ownedBaits.add(bait.id); this.bait = bait.id;
      return `${bait.name} tied on. ${bait.blurb}`;
    }
    return 'Nothing to buy there.';
  }

  update(dt, input) {
    if (this.messageT > 0) this.messageT -= dt;
    if (this.shake > 0) this.shake -= dt;
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) { r.r += 46 * dt; r.life -= dt * 0.9; }
    this.rings = this.rings.filter((r) => r.life > 0);
    if (this.overlay || this.phase === PHASE.TITLE || this.phase === PHASE.CAUGHT) return;

    this.time += dt;
    if (this.dayFrac >= 1 && this.phase !== PHASE.FIGHT) {
      this.phase = PHASE.DAY_END;
      this.bobber = null;
      return;
    }

    if (this.charging) this.power = clamp(this.power + dt * 0.85, 0, 1);

    // Swimming fish: wander their depth band, turn at the edges.
    for (const f of this.fish) {
      f.phase += dt * (2 + f.speed * 0.06);
      if (f.state === 'swim' || f.state === 'flee') {
        const sp = f.state === 'flee' ? f.speed * 4.2 : f.speed;
        f.x += f.dir * sp * dt;
        f.y += Math.sin(f.phase) * 7 * dt;
        if (f.x > 1252) f.dir = -1;
        if (f.x < 318) f.dir = 1;
        if (f.state === 'flee' && Math.abs(f.x - (this.bobber?.x ?? 0)) > 260) f.state = 'swim';
      }
    }

    if (this.phase === PHASE.FLY && this.bobber) {
      this.bobber.flyT += dt * 1.7;
      if (this.bobber.flyT >= 1) {
        this.phase = PHASE.WAIT;
        this.splash(this.bobber.x, FIELD.waterY, 12, 0.8);
        this.waitTimer = this.rng.range(1.2, 3.2);
      }
    }

    if (this.phase === PHASE.WAIT && this.bobber) {
      // W/S (or wheel) works the lure up and down through the depth bands.
      this.bobber.lureDepth = clamp(this.bobber.lureDepth + input.depth * dt * 0.55, 0.05, 0.97);
      const lureY = depthY(this.bobber.lureDepth);
      let candidate = null, bestScore = 0;
      for (const f of this.fish) {
        if (f.state === 'flee') continue;
        const dx = Math.abs(f.x - this.bobber.x), dy = Math.abs(f.y - lureY);
        const depthMatch = 1 - clamp(dy / 190, 0, 1);
        const baitBonus = f.sp.bait === this.bait ? 1.7 : 0.75;
        const score = depthMatch * baitBonus * (1 - clamp(dx / 620, 0, 1));
        if (score > bestScore) { bestScore = score; candidate = f; }
      }
      if (candidate && bestScore > 0.16) {
        candidate.state = candidate.interest > 0.75 ? 'nibble' : 'curious';
        candidate.interest += dt * bestScore * 0.34;
        candidate.dir = candidate.x < this.bobber.x ? 1 : -1;
        candidate.x = lerp(candidate.x, this.bobber.x - candidate.dir * 34, dt * 0.9);
        candidate.y = lerp(candidate.y, lureY + Math.sin(candidate.phase * 2) * 5, dt * 1.6);
        this.bobber.dip = candidate.state === 'nibble'
          ? Math.max(0, Math.sin(this.time * 7)) * 7 : Math.sin(this.time * 2.2) * 2;
        if (candidate.interest >= 1) {
          this.hooked = candidate;
          this.phase = PHASE.BITE;
          this.biteTimer = clamp(0.95 - candidate.sp.fight * 0.28, 0.42, 0.95);
          this.bobber.dip = 20;
          this.splash(this.bobber.x, FIELD.waterY, 16, 1);
        }
      } else {
        this.bobber.dip = Math.sin(this.time * 2.2) * 2;
        this.waitTimer -= dt;
        if (this.waitTimer < -14) { // nothing here: reel in and rethink
          this.bobber = null; this.phase = PHASE.AIM;
          this.say('No takers. Try another depth, bait, spot — or hour.', 2.6);
        }
      }
    }

    if (this.phase === PHASE.BITE) {
      this.biteTimer -= dt;
      if (this.bobber) this.bobber.dip = 20 + Math.sin(this.time * 26) * 4;
      if (this.biteTimer <= 0) this.loseFish('It spat the hook. Strike the instant the bobber plunges!');
    }

    if (this.phase === PHASE.FIGHT && this.hooked) {
      const f = this.hooked;
      this.runTimer -= dt;
      if (this.runTimer <= 0) {
        this.running = this.rng.chance(0.62) ? this.rng.range(0.7, 1.5) : 0;
        this.runTimer = this.rng.range(1.1, 2.4) / (0.6 + f.sp.fight * 0.4);
        if (this.running) this.splash(f.x, FIELD.waterY, 18, 1.1);
      }
      if (this.running > 0) this.running -= dt;
      const reeling = input.reel ? 1 : 0;
      const lean = input.lean; // A/D steers the fish, bleeding tension on a run
      const strength = this.rod.line * this.line.strength;
      const pull = f.sp.fight * (this.running > 0 ? 1.65 : 0.8) * (0.55 + f.kg / 9);
      this.tension = clamp(
        this.tension + dt * (reeling * 0.74 + pull * 0.42 - (reeling ? 0 : 0.8) - Math.abs(lean) * 0.22) / Math.sqrt(strength),
        0, 1.25);
      this.fishDist += dt * ((this.running > 0 ? 3.4 * f.sp.fight : 0.7) - reeling * 4.6 * this.rod.reel * (1.15 - this.tension * 0.5));
      this.stamina -= dt * (reeling && this.tension > 0.25 ? 0.055 + pull * 0.03 : 0.012);
      f.x = FIELD.dockX + 70 + this.fishDist * 26;
      f.y = depthY(clamp(f.sp.depth * 0.55 + (1 - this.stamina) * 0.1, 0.08, 0.8)) + Math.sin(this.time * 6) * 9;
      f.dir = this.running > 0 ? 1 : -1;
      if (this.tension >= 1.12) {
        this.shake = 0.5;
        this.loseFish('SNAP! The line gave. Ease off when it sings, or buy stronger line.');
      } else if (this.fishDist <= 1.2 || this.stamina <= 0) {
        this.landFish();
      } else if (this.fishDist > 40) {
        this.loseFish('It ran for the deep and took your hook with it.');
      }
    }

    if (this.phase === PHASE.LOST) {
      this.lostTimer -= dt;
      if (this.lostTimer <= 0) this.phase = PHASE.AIM;
    }
  }

  continueAfterCatch() {
    if (this.phase === PHASE.CAUGHT) { this.phase = PHASE.AIM; this.lastCatch = null; }
  }

  nextDay() {
    const coins = this.coins, rod = this.rodTier, line = this.lineTier;
    const baits = this.ownedBaits, bait = this.bait, best = this.bestKg;
    this.resetDay();
    this.coins = coins; this.rodTier = rod; this.lineTier = line;
    this.ownedBaits = baits; this.bait = bait; this.bestKg = best;
    this.daysFished++;
    this.phase = PHASE.AIM;
    this.say(`Day ${this.daysFished} on Lanternmere. The water is glass.`, 3);
  }
}

export { depthY };
