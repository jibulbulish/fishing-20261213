// SPDX-License-Identifier: MIT
// Screenshot scenes behind ?shot=cover|cast|catch|shop. Each stages a real
// moment of the game — same world, same rules, same renderer — with a seeded
// lake and a day already partly fished, so the frame is honest and repeatable.

import { SPECIES } from './config.js';
import { PHASE } from './world.js';

function stockLog(world) {
  const byId = (id) => SPECIES.find((s) => s.id === id);
  world.log = [
    { sp: byId('carp'), kg: 3.42, value: 151, at: '17:48', spot: 'Lantern Pier', trophy: false },
    { sp: byId('trout'), kg: 1.86, value: 134, at: '06:12', spot: 'Lantern Pier', trophy: false },
    { sp: byId('perch'), kg: 0.94, value: 32, at: '09:37', spot: 'Reed Shallows', trophy: false },
    { sp: byId('goby'), kg: 0.51, value: 30, at: '18:05', spot: 'Lantern Pier', trophy: false },
    { sp: byId('minnow'), kg: 0.22, value: 6, at: '08:20', spot: 'Reed Shallows', trophy: false },
  ];
  world.dayCoins = world.log.reduce((s, c) => s + c.value, 0);
  world.coins = 40 + world.dayCoins;
  world.bestKg = 3.42;
}

function placeFish(world, id, x, y, size = 1.1, dir = -1) {
  const sp = SPECIES.find((s) => s.id === id);
  const f = { sp, x, y, size, dir, speed: 22, phase: x * 0.01, state: 'swim',
    interest: 0, kg: (sp.kg[0] + sp.kg[1]) / 2 };
  world.fish.push(f);
  return f;
}

export function stageShot(name, world) {
  world.phase = PHASE.AIM;
  if (name === 'cast') {
    // Mid-afternoon at the pier: bobber down, a carp circling the lure,
    // the whole lake visible in cross-section.
    world.time = 300 * 0.52;
    stockLog(world);
    world.bobber = { x: 838, y: 302, lureDepth: 0.52, dip: 5, flyT: 1 };
    world.phase = PHASE.WAIT;
    const carp = placeFish(world, 'carp', 786, 452, 1.18, 1);
    carp.state = 'nibble'; carp.interest = 0.85;
    placeFish(world, 'perch', 560, 418, 1, 1);
    placeFish(world, 'minnow', 1010, 352, 1.1, -1);
    placeFish(world, 'trout', 1108, 398, 1.05, -1);
    placeFish(world, 'goby', 660, 596, 1, 1);
    world.say('Nibbles… the carp is tasting the corn. Wait for the plunge!', 99);
    return;
  }
  if (name === 'catch') {
    world.time = 300 * 0.84;
    stockLog(world);
    const king = SPECIES.find((s) => s.id === 'king');
    world.lastCatch = { sp: king, kg: 12.74, value: 1147, at: '19:21', spot: 'The Deep Hollow', trophy: true };
    world.log.unshift(world.lastCatch);
    world.dayCoins += 1147;
    world.coins += 1147;
    world.bestKg = 12.74;
    world.spot = 2;
    world.phase = PHASE.CAUGHT;
    placeFish(world, 'eel', 980, 612, 1.1, -1);
    placeFish(world, 'pike', 700, 470, 1.05, 1);
    return;
  }
  if (name === 'shop') {
    world.time = 300 * 0.88;
    stockLog(world);
    world.rodTier = 1;
    world.ownedBaits = new Set(['worm', 'crumb', 'corn']);
    world.bait = 'corn';
    world.overlay = 'shop';
    placeFish(world, 'carp', 900, 470, 1.1, -1);
    return;
  }
  // cover: golden hour, a Lantern Carp on the line and running,
  // tension in the amber, the day's log already worth reading.
  world.time = 300 * 0.8;
  stockLog(world);
  world.rodTier = 1;
  world.ownedBaits = new Set(['worm', 'crumb', 'corn', 'fly']);
  world.bait = 'corn';
  const carp = placeFish(world, 'carp', 812, 338, 1.24, 1);
  carp.kg = 4.18;
  carp.state = 'hooked';
  world.hooked = carp;
  world.phase = PHASE.FIGHT;
  world.fishDist = 21.5;
  world.stamina = 0.46;
  world.tension = 0.68;
  world.running = 1;
  world.runTimer = 9;
  placeFish(world, 'trout', 1086, 402, 1.05, -1);
  placeFish(world, 'perch', 552, 430, 1, 1);
  placeFish(world, 'goby', 664, 600, 1.05, 1);
  placeFish(world, 'minnow', 1180, 350, 1.1, -1);
  world.say('A Lantern Carp, running for the reeds — ease off, let it tire!', 99);
}
