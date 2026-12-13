// SPDX-License-Identifier: MIT
// Interface that stays out of the water: a slim top bar, a catch log card,
// tension and stamina during the fight, and full log / shop overlays.

import { BAITS, FIELD, FONT, GOLD, INK, LINES, PANEL, RODS, SANS, SPECIES, SPOTS } from './config.js';
import { PHASE } from './world.js';
import { drawFish } from './fish-art.js';
import { clamp } from './rng.js';

const W = FIELD.width, H = FIELD.height;

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(242,201,76,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}

function text(ctx, s, x, y, size, colour = INK, font = SANS, weight = '', align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, world, now) {
  // Top bar: day, clock, spot, coins, catch count, gear.
  panel(ctx, 14, 12, W - 28, 52, 14);
  text(ctx, 'LANTERNMERE', 30, 46, 24, GOLD, FONT, 'bold');
  text(ctx, `Day ${world.daysFished} · ${world.clockLabel()}`, 232, 45, 19, INK, SANS, 'bold');
  // day progress: dawn to dusk
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(382, 34, 170, 9, 5); ctx.fill();
  const grad = ctx.createLinearGradient(382, 0, 552, 0);
  grad.addColorStop(0, '#ffb3a0'); grad.addColorStop(0.5, '#ffe9a0'); grad.addColorStop(1, '#8a6bd8');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(382, 34, 170 * world.dayFrac, 9, 5); ctx.fill();
  text(ctx, world.spotDef.name, 568, 45, 18, '#bfe3ff', SANS, 'bold');
  text(ctx, `● ${world.coins} coins`, 772, 45, 19, GOLD, SANS, 'bold');
  text(ctx, `Caught ${world.caughtCount} · ${world.dayWeight.toFixed(1)} kg · ${world.dayCoins}c today`, 922, 45, 17, INK, SANS, 'bold');

  drawLogCard(ctx, world);
  drawPrompt(ctx, world, now);
  if (world.phase === PHASE.FIGHT) drawFightBars(ctx, world);
  if (world.messageT > 0 && world.phase !== PHASE.TITLE) {
    const w = Math.min(860, 60 + world.message.length * 9.4);
    panel(ctx, (W - w) / 2, H - 64, w, 42, 12);
    text(ctx, world.message, W / 2, H - 37, 18, INK, SANS, 'bold', 'center');
  }
  // controls footer, small and out of the way
  text(ctx, 'Hold SPACE/click: cast · W/S: lure depth · SPACE on the plunge: hook · Hold: reel, ease off on runs · 1/2/3 spots · Q bait · L log · B shop · M mute',
    W / 2, H - 8, 13.5, 'rgba(244,236,217,0.75)', SANS, '', 'center');
}

// The always-visible log card: what the day was worth, at a glance.
function drawLogCard(ctx, world) {
  const x = W - 292, y = 76, w = 278;
  const rows = Math.min(5, Math.max(2, world.log.length));
  const h = 64 + rows * 30;
  panel(ctx, x, y, w, h);
  text(ctx, "TODAY'S CATCH LOG", x + 16, y + 28, 15, GOLD, SANS, 'bold');
  text(ctx, `${world.dayCoins}c`, x + w - 16, y + 28, 16, GOLD, SANS, 'bold', 'right');
  if (!world.log.length) {
    text(ctx, 'No fish yet. The lake is waiting…', x + 16, y + 58, 15, 'rgba(244,236,217,0.8)');
    text(ctx, `Bait: ${BAITS.find((b) => b.id === world.bait).name} · ${world.rod.name}`, x + 16, y + 84, 13.5, 'rgba(244,236,217,0.65)');
    return;
  }
  world.log.slice(0, 5).forEach((c, i) => {
    const ry = y + 52 + i * 30;
    drawFish(ctx, c.sp, x + 40, ry - 5, 52, 1, i * 2.1, 1);
    const shortName = c.sp.name === 'Old King of the Hollow' ? '★ Old King' : `${c.trophy ? '★ ' : ''}${c.sp.name}`;
    text(ctx, shortName, x + 76, ry, 14.5, INK, SANS, 'bold');
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.value}c`, x + w - 14, ry, 14, GOLD, SANS, '', 'right');
  });
  text(ctx, `Bait: ${BAITS.find((b) => b.id === world.bait).name} · ${world.rod.name} · ${world.line.name}`,
    x + 16, y + h - 12, 12.5, 'rgba(244,236,217,0.65)');
}

function drawPrompt(ctx, world, now) {
  if (world.overlay) return;
  const pulse = 0.82 + 0.18 * Math.sin(now * 4);
  // dark pill behind the prompt so it reads against noon sky and dusk alike
  if (world.phase === PHASE.AIM || world.phase === PHASE.WAIT || world.phase === PHASE.BITE) {
    panel(ctx, W / 2 - 430, 128, 860, 46, 23);
  }
  ctx.globalAlpha = pulse;
  if (world.phase === PHASE.AIM && !world.charging) {
    text(ctx, 'Hold SPACE or mouse to charge your cast — release to throw', W / 2, 158, 20, '#fff', SANS, 'bold', 'center');
  } else if (world.phase === PHASE.WAIT) {
    const nibbling = world.fish.some((f) => f.state === 'nibble');
    text(ctx, nibbling ? 'Nibbles… wait for the plunge!' : 'Watch the bobber. W/S works the lure deeper or shallower.',
      W / 2, 158, 19, nibbling ? '#ffd166' : '#fff', SANS, 'bold', 'center');
  } else if (world.phase === PHASE.BITE) {
    text(ctx, 'NOW! SPACE / CLICK TO HOOK!', W / 2, 150, 34, '#ffdf6b', FONT, 'bold', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawFightBars(ctx, world) {
  const x = W / 2 - 260, y = 86, w = 520;
  panel(ctx, x - 18, y - 34, w + 36, 104);
  text(ctx, 'LINE TENSION', x, y - 10, 14, GOLD, SANS, 'bold');
  text(ctx, world.tension > 0.82 ? 'EASE OFF!' : world.running > 0 ? "IT'S RUNNING!" : 'steady…',
    x + w, y - 10, 15, world.tension > 0.82 ? '#ff6b5a' : INK, SANS, 'bold', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 18, 9); ctx.fill();
  const tg = ctx.createLinearGradient(x, 0, x + w, 0);
  tg.addColorStop(0, '#57c785'); tg.addColorStop(0.6, '#ffd166'); tg.addColorStop(1, '#ff5347');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.roundRect(x, y, w * clamp(world.tension, 0, 1), 18, 9); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * 0.86, y - 3, 3, 24); // snap zone marker
  text(ctx, 'FISH STAMINA', x, y + 42, 14, GOLD, SANS, 'bold');
  text(ctx, `${world.fishDist.toFixed(1)} m of line out`, x + w, y + 42, 14, INK, SANS, '', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y + 50, w, 13, 7); ctx.fill();
  ctx.fillStyle = '#6fc3df';
  ctx.beginPath(); ctx.roundRect(x, y + 50, w * clamp(world.stamina, 0, 1), 13, 7); ctx.fill();
}

export function drawTitle(ctx, world, now) {
  ctx.fillStyle = 'rgba(6,16,30,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 430, 92, 860, 430, 22);
  text(ctx, 'LANTERNMERE', W / 2, 178, 64, GOLD, FONT, 'bold', 'center');
  text(ctx, '— The Dusk Catch —', W / 2, 216, 26, INK, FONT, 'italic', 'center');
  text(ctx, 'One lake, three spots, eight species, one long day from dawn to dusk.', W / 2, 254, 19, INK, SANS, '', 'center');
  text(ctx, 'Cast where they feed, at the depth they keep, with the bait they love.', W / 2, 282, 19, INK, SANS, '', 'center');
  text(ctx, 'Read the nibbles. Strike on the plunge. Reel, but never against a run.', W / 2, 310, 19, INK, SANS, '', 'center');
  // species parade
  SPECIES.forEach((sp, i) => {
    const x = W / 2 - 350 + i * 100;
    drawFish(ctx, sp, x, 372 + Math.sin(now * 2 + i) * 5, Math.min(86, sp.len * 0.62), 1, now + i, 1);
    text(ctx, sp.name.replace('Old King of the Hollow', 'Old King'), x, 412, 11.5, 'rgba(244,236,217,0.85)', SANS, '', 'center');
  });
  const pulse = 0.7 + 0.3 * Math.sin(now * 3.4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to fish', W / 2, 470, 25, '#ffdf6b', SANS, 'bold', 'center');
  ctx.globalAlpha = 1;
}

export function drawCatchCard(ctx, world, now) {
  const c = world.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(6,16,30,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 118, 720, 400, 22);
  text(ctx, c.trophy ? '★ TROPHY CATCH! ★' : 'CAUGHT!', W / 2, 172, 36, GOLD, FONT, 'bold', 'center');
  drawFish(ctx, c.sp, W / 2, 276 + Math.sin(now * 2.4) * 5, Math.min(290, c.sp.len * 1.9), 1, now, 1);
  text(ctx, c.sp.name, W / 2, 372, 34, INK, FONT, 'bold', 'center');
  text(ctx, c.sp.note, W / 2, 398, 18, 'rgba(244,236,217,0.85)', FONT, 'italic', 'center');
  text(ctx, `${c.kg.toFixed(2)} kg   ·   worth ${c.value} coins   ·   ${c.at} at ${c.spot}`,
    W / 2, 438, 21, GOLD, SANS, 'bold', 'center');
  text(ctx, `Catch #${world.caughtCount} today · day total ${world.dayCoins} coins · press ENTER to cast again`,
    W / 2, 478, 17, INK, SANS, '', 'center');
}

export function drawDayEnd(ctx, world) {
  ctx.fillStyle = 'rgba(6,16,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 400, 96, 800, 470, 22);
  text(ctx, 'DUSK ON LANTERNMERE', W / 2, 156, 38, GOLD, FONT, 'bold', 'center');
  text(ctx, `Day ${world.daysFished} is done. The lanterns take the lake.`, W / 2, 190, 19, INK, SANS, '', 'center');
  world.log.slice(0, 7).forEach((c, i) => {
    const y = 232 + i * 36;
    drawFish(ctx, c.sp, W / 2 - 300, y - 6, 64, 1, i * 1.7, 1);
    text(ctx, `${c.trophy ? '★ ' : ''}${c.sp.name}`, W / 2 - 252, y, 18, INK, SANS, 'bold');
    text(ctx, `${c.kg.toFixed(2)} kg`, W / 2 + 60, y, 18, INK);
    text(ctx, `${c.value} coins`, W / 2 + 300, y, 18, GOLD, SANS, 'bold', 'right');
  });
  if (!world.log.length) text(ctx, 'An empty bucket, but a full heart. Tomorrow, then.', W / 2, 260, 19, INK, SANS, '', 'center');
  text(ctx, `${world.caughtCount} fish · ${world.dayWeight.toFixed(1)} kg · the day was worth ${world.dayCoins} coins`,
    W / 2, 512, 22, GOLD, SANS, 'bold', 'center');
  text(ctx, 'B: shop before tomorrow · ENTER: fish another day', W / 2, 544, 18, INK, SANS, '', 'center');
}

// Full overlays. Shop rows are clickable; main.js hit-tests the same layout.
export const SHOP_ROWS = [];
export function drawOverlay(ctx, world, now) {
  ctx.fillStyle = 'rgba(6,16,30,0.6)';
  ctx.fillRect(0, 0, W, H);
  if (world.overlay === 'log') {
    panel(ctx, W / 2 - 440, 70, 880, 560, 20);
    text(ctx, `CATCH LOG — Day ${world.daysFished}`, W / 2, 122, 30, GOLD, FONT, 'bold', 'center');
    text(ctx, `${world.caughtCount} fish · ${world.dayWeight.toFixed(1)} kg · worth ${world.dayCoins} coins · best ever ${world.bestKg.toFixed(2)} kg`,
      W / 2, 152, 18, INK, SANS, '', 'center');
    if (!world.log.length) text(ctx, 'Nothing yet. Dawn fish bite first — try the Dusk Fly at first light.', W / 2, 220, 19, INK, SANS, '', 'center');
    world.log.slice(0, 10).forEach((c, i) => {
      const y = 196 + i * 40;
      drawFish(ctx, c.sp, W / 2 - 350, y - 7, 72, 1, i * 2.3, 1);
      text(ctx, `${i + 1}. ${c.trophy ? '★ ' : ''}${c.sp.name}`, W / 2 - 296, y, 18, INK, SANS, 'bold');
      text(ctx, `${c.kg.toFixed(2)} kg · ${c.at} · ${c.spot}`, W / 2 + 40, y, 16, 'rgba(244,236,217,0.8)');
      text(ctx, `${c.value}c`, W / 2 + 380, y, 18, GOLD, SANS, 'bold', 'right');
    });
    // species guide along the bottom: who lives where, and when
    text(ctx, 'THE LAKE GUIDE', W / 2 - 400, 566, 15, GOLD, SANS, 'bold');
    SPECIES.forEach((sp, i) => {
      const x = W / 2 - 400 + (i % 4) * 205, y = 592 + Math.floor(i / 4) * 0;
      text(ctx, `${sp.name.split(' ').slice(-2).join(' ')}: ${sp.bait}`, x, y, 12.5, 'rgba(244,236,217,0.8)');
    });
    text(ctx, 'L or ESC to close', W / 2, 618, 15, 'rgba(244,236,217,0.7)', SANS, '', 'center');
  }
  if (world.overlay === 'shop') {
    SHOP_ROWS.length = 0;
    panel(ctx, W / 2 - 470, 62, 940, 586, 20);
    text(ctx, 'THE LANTERN SHOP', W / 2, 114, 32, GOLD, FONT, 'bold', 'center');
    text(ctx, `You have ${world.coins} coins · today's catch was worth ${world.dayCoins} coins · click a row to buy`,
      W / 2, 144, 18, INK, SANS, '', 'center');
    let y = 176;
    const row = (kind, name, desc, cost, owned) => {
      const x = W / 2 - 420, w = 840, h = 46;
      ctx.fillStyle = owned ? 'rgba(87,199,133,0.16)' : 'rgba(255,255,255,0.07)';
      ctx.strokeStyle = 'rgba(242,201,76,0.35)';
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
      text(ctx, name, x + 18, y + 30, 19, INK, SANS, 'bold');
      text(ctx, desc, x + 300, y + 30, 15.5, 'rgba(244,236,217,0.82)');
      text(ctx, owned ? 'OWNED' : `${cost} coins`, x + w - 18, y + 30, 18, owned ? '#57c785' : GOLD, SANS, 'bold', 'right');
      SHOP_ROWS.push({ kind, x, y, w, h });
      y += h + 9;
    };
    const nextRod = RODS[world.rodTier + 1];
    row('rod', nextRod ? nextRod.name : world.rod.name,
      nextRod ? `Longer casts, faster reel (now: ${world.rod.name})` : 'The finest rod on the lake.',
      nextRod?.cost ?? 0, !nextRod);
    const nextLine = LINES[world.lineTier + 1];
    row('line', nextLine ? nextLine.name : world.line.name,
      nextLine ? `Forgives hard runs (now: ${world.line.name})` : 'Moonwire. It sings, it holds.',
      nextLine?.cost ?? 0, !nextLine);
    for (const bait of BAITS) {
      row(bait.id, bait.name, bait.blurb, bait.cost, world.ownedBaits.has(bait.id));
    }
    text(ctx, 'Spots: ' + SPOTS.map((s) => `${s.key} ${s.name}`).join('   ·   ') + '      B or ESC to close',
      W / 2, y + 26, 16, 'rgba(244,236,217,0.85)', SANS, '', 'center');
  }
}
