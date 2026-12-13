// SPDX-License-Identifier: MIT
// Lanternmere — The Dusk Catch. Boot, fixed-step loop, and wiring between
// input, world, renderer, HUD and sound. No network, no assets, no library.

import { FIELD, STEP } from './config.js';
import { PHASE, World } from './world.js';
import { drawScene } from './render.js';
import { SHOP_ROWS, drawCatchCard, drawDayEnd, drawHud, drawOverlay, drawTitle } from './hud.js';
import { Input } from './input.js';
import { LakeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 100000);
const world = new World(seed);
const audio = new LakeAudio();
let paused = false;
let reelClickT = 0;

if (params.get('shot')) stageShot(params.get('shot'), world);

function fitCanvas() {
  const scale = Math.min(innerWidth / FIELD.width, innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * devicePixelRatio);
  canvas.style.width = `${FIELD.width * scale}px`;
  canvas.style.height = `${FIELD.height * scale}px`;
  canvas.style.left = `${(innerWidth - FIELD.width * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - FIELD.height * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

function announce(text) { status.textContent = text; }

const input = new Input(canvas, {
  onPress() {
    audio.wake();
    if (world.overlay) return;
    if (world.phase === PHASE.TITLE) { world.phase = PHASE.AIM; world.say('Dawn on Lanternmere. Hold to charge your first cast.', 3); return; }
    if (world.phase === PHASE.CAUGHT) { world.continueAfterCatch(); return; }
    if (world.phase === PHASE.DAY_END) { world.nextDay(); return; }
    if (world.phase === PHASE.BITE || world.phase === PHASE.WAIT) {
      const before = world.phase;
      world.tryHook();
      if (world.phase === PHASE.FIGHT) { audio.bite(); announce('Hooked! Hold to reel.'); }
      else if (before === PHASE.WAIT) audio.nibble();
      return;
    }
    if (world.phase === PHASE.AIM) world.startCast();
  },
  onRelease() {
    if (world.phase === PHASE.AIM && world.charging) {
      world.releaseCast();
      setTimeout(() => audio.plop(), 560);
    }
  },
  onWheel(dir) {
    if (world.bobber) world.bobber.lureDepth = Math.min(0.97, Math.max(0.05, world.bobber.lureDepth + dir * 0.06));
  },
  onClick(e) {
    if (world.overlay !== 'shop') return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * FIELD.width;
    const y = (e.clientY - rect.top) / rect.height * FIELD.height;
    const row = SHOP_ROWS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (row) { world.say(world.buy(row.kind), 3); audio.fanfare(false); }
  },
  onKey(k) {
    audio.wake();
    if (k === '1' || k === '2' || k === '3') world.setSpot(Number(k) - 1);
    else if (k === 'q') world.cycleBait();
    else if (k === 'l') world.overlay = world.overlay === 'log' ? null : 'log';
    else if (k === 'b') world.overlay = world.overlay === 'shop' ? null : 'shop';
    else if (k === 'escape') world.overlay = null;
    else if (k === 'm') { audio.muted = !audio.muted; world.say(audio.muted ? 'Sound off.' : 'Sound on.', 1.4); }
    else if (k === 'p') { paused = !paused; world.say(paused ? 'Paused. The lake waits.' : 'Back to it.', 1.4); }
    else if (k === 'r' && world.phase === PHASE.WAIT) {
      world.bobber = null; world.phase = PHASE.AIM; world.say('Reeled in. Cast again.', 1.6);
    }
  },
});

let last = performance.now();
let acc = 0;
let caughtSeen = 0;

function frame(nowMs) {
  requestAnimationFrame(frame);
  const now = nowMs / 1000;
  acc += Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  while (acc >= STEP) {
    acc -= STEP;
    if (!paused) world.update(STEP, input);
  }
  // sound + announcements follow state changes
  if (world.phase === PHASE.FIGHT && input.reel) {
    reelClickT -= STEP;
    if (reelClickT <= 0) { audio.reelClick(world.tension); reelClickT = 0.14 - world.tension * 0.08; }
  }
  if (world.phase === PHASE.CAUGHT && world.caughtCount !== caughtSeen) {
    caughtSeen = world.caughtCount;
    audio.fanfare(world.lastCatch?.trophy);
    announce(`Caught a ${world.lastCatch?.sp.name}, ${world.lastCatch?.kg.toFixed(2)} kilograms.`);
  }
  if (world.phase === PHASE.LOST && world.message.includes('SNAP')) audio.snap();

  const sx = canvas.width / FIELD.width, sy = canvas.height / FIELD.height;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 14, (Math.random() - 0.5) * world.shake * 10);
  }
  drawScene(ctx, world, now);
  drawHud(ctx, world, now);
  if (world.phase === PHASE.TITLE) drawTitle(ctx, world, now);
  if (world.phase === PHASE.CAUGHT) drawCatchCard(ctx, world, now);
  if (world.phase === PHASE.DAY_END && !world.overlay) drawDayEnd(ctx, world);
  if (world.overlay) drawOverlay(ctx, world, now);
  if (paused) {
    ctx.fillStyle = 'rgba(6,16,30,0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#f4ecd9';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — P to resume', FIELD.width / 2, FIELD.height / 2);
    ctx.textAlign = 'left';
  }
}
requestAnimationFrame(frame);
