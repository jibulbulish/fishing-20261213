// SPDX-License-Identifier: MIT
// Painting Lanternmere: a dawn-to-dusk sky, the dock and its lanterns,
// a cross-section of living water, the angler, rod, line and bobber.

import { FIELD, FONT, SANS } from './config.js';
import { PHASE, depthY } from './world.js';
import { drawFish } from './fish-art.js';
import { clamp, lerp } from './rng.js';

const W = FIELD.width, H = FIELD.height, WY = FIELD.waterY;

// Sky stops across the day: dawn rose -> noon blue -> amber dusk -> violet night.
const SKY = [
  [0.0, '#2b3a67', '#e88ca0', '#ffd9a0'],
  [0.18, '#4a7fb5', '#a8c8e0', '#ffe9c4'],
  [0.5, '#3d7ab8', '#9fd0e8', '#eaf6ff'],
  [0.78, '#3a4a7d', '#e08a5a', '#ffc46b'],
  [1.0, '#141c3d', '#4a3a6b', '#8a5a7d'],
];

function skyColours(t) {
  for (let i = 1; i < SKY.length; i++) {
    if (t <= SKY[i][0]) {
      const f = (t - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]);
      return [mix(SKY[i - 1][1], SKY[i][1], f), mix(SKY[i - 1][2], SKY[i][2], f), mix(SKY[i - 1][3], SKY[i][3], f)];
    }
  }
  return SKY[SKY.length - 1].slice(1);
}

function mix(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], f))).join(',')})`;
}

export function drawScene(ctx, world, now) {
  const t = world.dayFrac;
  const [top, mid, horizon] = skyColours(t);
  const sky = ctx.createLinearGradient(0, 0, 0, WY);
  sky.addColorStop(0, top); sky.addColorStop(0.62, mid); sky.addColorStop(1, horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WY + 2);

  // Sun arcs east to west; the moon takes the last watch.
  const sunX = lerp(180, 1120, t), sunY = WY - 40 - Math.sin(t * Math.PI) * 190;
  if (t < 0.92) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
    glow.addColorStop(0, 'rgba(255,224,150,0.95)');
    glow.addColorStop(0.25, 'rgba(255,190,100,0.45)');
    glow.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
    ctx.fillStyle = '#fff3c9';
    ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();
  }
  if (t > 0.72) {
    ctx.globalAlpha = clamp((t - 0.72) / 0.2, 0, 1);
    ctx.fillStyle = '#f4ecd9';
    ctx.beginPath(); ctx.arc(1130, 74, 21, 0, 7); ctx.fill();
    ctx.fillStyle = top;
    ctx.beginPath(); ctx.arc(1141, 66, 18, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 190;
      ctx.globalAlpha = clamp((t - 0.72) / 0.2, 0, 1) * (0.35 + 0.65 * Math.abs(Math.sin(now * 0.7 + i)));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Clouds drift; birds cross at dawn and dusk.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + now * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 44 + (i * 37) % 110;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.52, 0, 0, 7); ctx.fill();
    }
  }
  if (t < 0.3 || t > 0.72) {
    ctx.strokeStyle = 'rgba(30,40,60,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((now * 34 + i * 90) % (W + 120)) - 60;
      const by = 70 + i * 16 + Math.sin(now * 2 + i) * 5;
      const flap = Math.sin(now * 9 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
      ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }

  // Far hills, pine shore, then the water itself.
  ctx.fillStyle = mix('#5a7d8f', '#2b3a5d', t);
  ctx.beginPath();
  ctx.moveTo(0, WY);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, WY - 58 - Math.sin(x * 0.006 + 2) * 34 - Math.sin(x * 0.017) * 12);
  ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#33523f', '#16263a', t);
  ctx.beginPath();
  ctx.moveTo(0, WY);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, WY - 20 - Math.sin(x * 0.011 + 5) * 16);
  ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 30; i++) { // pines on the far shore
    const px = 330 + i * 32 + ((i * 53) % 17), ph = 26 + ((i * 31) % 22);
    ctx.fillStyle = mix('#274a36', '#101f30', t);
    ctx.beginPath();
    ctx.moveTo(px, WY - 14 - ph); ctx.lineTo(px - 8, WY - 12); ctx.lineTo(px + 8, WY - 12);
    ctx.closePath(); ctx.fill();
  }

  const water = ctx.createLinearGradient(0, WY, 0, H);
  water.addColorStop(0, world.spotDef.tint);
  water.addColorStop(0.35, mix(world.spotDef.tint, '#0d2f4d', 0.55));
  water.addColorStop(1, '#081c33');
  ctx.fillStyle = water;
  ctx.fillRect(0, WY, W, H - WY);

  // Sun glitter and god-rays slanting through the shallows.
  ctx.save();
  ctx.globalAlpha = 0.16 + 0.1 * Math.sin(now * 0.8);
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 5; i++) {
    const rx = sunX - 160 + i * 95 + Math.sin(now * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, WY); ctx.lineTo(rx + 44, WY); ctx.lineTo(rx + 150, H); ctx.lineTo(rx + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  drawLakeBed(ctx, world, now);
  drawDockAndAngler(ctx, world, now);

  // Fish under the surface, dimmer the deeper they swim.
  const sorted = [...world.fish].sort((a, b) => a.y - b.y);
  for (const f of sorted) {
    if (f === world.hooked && world.phase === PHASE.FIGHT) continue;
    const depthFade = clamp(1.12 - (f.y - WY) / 520, 0.45, 1);
    drawFish(ctx, f.sp, f.x, f.y, f.sp.len * f.size * 0.82, f.dir, now + f.phase, depthFade);
  }
  drawLineAndBobber(ctx, world, now);

  if (world.phase === PHASE.FIGHT && world.hooked) {
    const f = world.hooked;
    const leap = world.running > 0 ? Math.max(0, Math.sin(now * 5.2)) * 46 : 0;
    drawFish(ctx, f.sp, f.x, Math.min(f.y, WY + 34) - leap, f.sp.len * f.size, f.dir, now * 1.7, 1);
    if (leap > 20) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `bold 30px ${FONT}`;
      ctx.fillText('!', f.x - 4, WY - leap - 34);
    }
  }

  // Surface skin: wavelets, rings, splashes, fireflies at dusk.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const wx = (i * 101 + Math.sin(now * 1.3 + i) * 12) % W;
    ctx.beginPath();
    ctx.moveTo(wx, WY + 3 + (i % 3) * 3);
    ctx.quadraticCurveTo(wx + 16, WY - 1 + (i % 3) * 3, wx + 34, WY + 3 + (i % 3) * 3);
    ctx.stroke();
  }
  for (const r of world.rings) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * r.life})`;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,246,255,0.92)';
  for (const p of world.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  if (t > 0.68) {
    for (let i = 0; i < 22; i++) {
      const fx = 60 + ((i * 211 + Math.sin(now * 0.6 + i * 3) * 40) % 1160);
      const fy = WY - 26 - ((i * 67) % 90) + Math.cos(now * 0.9 + i) * 9;
      ctx.fillStyle = `rgba(255,226,130,${0.35 + 0.6 * Math.abs(Math.sin(now * 1.6 + i * 2.4))})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, 7); ctx.fill();
    }
  }
}

function drawLakeBed(ctx, world, now) {
  // Sand, rocks, weed beds and the drowned lantern post of the Hollow.
  ctx.fillStyle = '#173a4d';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 70) ctx.lineTo(x, H - 26 - Math.sin(x * 0.008 + 1) * 15);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#22485c';
  for (let i = 0; i < 12; i++) {
    const rx = 340 + i * 82 + ((i * 41) % 30);
    ctx.beginPath(); ctx.ellipse(rx, H - 30 - ((i * 23) % 14), 30 + ((i * 17) % 22), 15, 0, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 34; i++) {
    const wx = 320 + i * 29 + ((i * 37) % 15);
    const wh = 52 + ((i * 43) % 80);
    const sway = Math.sin(now * 1.1 + i * 1.7) * 9;
    ctx.strokeStyle = i % 3 ? 'rgba(64,160,110,0.75)' : 'rgba(90,190,140,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx, H - 18);
    ctx.quadraticCurveTo(wx + sway * 0.4, H - 18 - wh * 0.6, wx + sway, H - 18 - wh);
    ctx.stroke();
    if (i % 5 === 0) { // lily pads near the reeds
      ctx.fillStyle = 'rgba(70,150,95,0.9)';
      ctx.beginPath(); ctx.ellipse(wx, WY + 8, 17, 5, 0, 0.4, 6.1); ctx.fill();
    }
  }
  // rising bubbles
  ctx.strokeStyle = 'rgba(200,235,255,0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 20; i++) {
    const bx = 350 + ((i * 149) % 880);
    const by = H - 40 - ((now * (14 + (i % 5) * 5) + i * 61) % 340);
    ctx.beginPath(); ctx.arc(bx + Math.sin(now * 2 + i) * 4, by, 2 + (i % 3), 0, 7); ctx.stroke();
  }
}

function drawDockAndAngler(ctx, world, now) {
  const dockY = WY - 14;
  // grassy bank, planks, posts, crate, bucket of the day's catch
  // grassy bank above water, sloping earth beneath it
  ctx.fillStyle = '#2c4a34';
  ctx.beginPath();
  ctx.moveTo(0, WY + 4); ctx.lineTo(0, WY - 66);
  ctx.quadraticCurveTo(120, WY - 52, FIELD.dockX + 30, dockY + 6);
  ctx.lineTo(FIELD.dockX + 30, WY + 4); ctx.closePath(); ctx.fill();
  const earth = ctx.createLinearGradient(0, WY, 0, H);
  earth.addColorStop(0, '#3d5a44'); earth.addColorStop(1, '#14283a');
  ctx.fillStyle = earth;
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, WY + 2);
  ctx.lineTo(FIELD.dockX + 30, WY + 2);
  ctx.quadraticCurveTo(FIELD.dockX - 30, WY + 190, 150, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 16; i++) { // stones in the bank
    ctx.beginPath();
    ctx.ellipse(24 + ((i * 67) % 190), WY + 40 + ((i * 89) % 330), 9 + (i % 4) * 4, 6, 0.3, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(58, dockY, FIELD.dockX + 66, 13);
  ctx.fillStyle = '#8f6c44';
  for (let x = 62; x < FIELD.dockX + 116; x += 27) ctx.fillRect(x, dockY, 23, 5);
  ctx.fillStyle = '#5d4329';
  for (const px of [86, 178, FIELD.dockX + 96]) ctx.fillRect(px, dockY + 10, 13, 92);
  // lantern posts glow harder as the day fades
  for (const px of [70, FIELD.dockX + 108]) {
    ctx.fillStyle = '#4a3620';
    ctx.fillRect(px, dockY - 86, 7, 86);
    const glowA = 0.25 + world.dayFrac * 0.75;
    const g = ctx.createRadialGradient(px + 3, dockY - 96, 2, px + 3, dockY - 96, 74);
    g.addColorStop(0, `rgba(255,205,105,${0.85 * glowA})`);
    g.addColorStop(1, 'rgba(255,205,105,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - 72, dockY - 172, 150, 150);
    ctx.fillStyle = '#2e2a24';
    ctx.fillRect(px - 7, dockY - 110, 21, 27);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(px - 3, dockY - 105, 13, 17);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.ellipse(px + 3, dockY - 96, 3.4, 6, 0, 0, 7); ctx.fill();
  }
  // bucket with tails sticking out once the day has fish in it
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath();
  ctx.moveTo(118, dockY - 30); ctx.lineTo(152, dockY - 30); ctx.lineTo(147, dockY); ctx.lineTo(123, dockY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9d6dd';
  ctx.fillRect(116, dockY - 34, 38, 6);
  world.log.slice(0, 3).forEach((c, i) => {
    ctx.save();
    ctx.translate(128 + i * 9, dockY - 38);
    ctx.rotate(-0.5 + i * 0.45);
    ctx.fillStyle = c.sp.fin;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-9, -17); ctx.lineTo(2, -11); ctx.lineTo(10, -18); ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  // The angler: hat, coat, boots; rod bends with charge and with tension.
  const ax = FIELD.dockX - 6, ay = dockY;
  const bend = world.phase === PHASE.FIGHT ? world.tension * 46
    : world.charging ? world.power * 30 : 6 + Math.sin(now * 1.4) * 2;
  ctx.strokeStyle = '#26303c';
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 8, ay - 2); ctx.stroke(); // legs
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 52); ctx.lineTo(ax + 15, ay - 2); ctx.stroke();
  ctx.fillStyle = '#31435c'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 15, ay - 52); ctx.quadraticCurveTo(ax - 17, ay - 96, ax - 4, ay - 104);
  ctx.lineTo(ax + 13, ay - 102); ctx.quadraticCurveTo(ax + 18, ay - 74, ax + 14, ay - 50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c94c'; // scarf
  ctx.fillRect(ax - 6, ay - 108, 20, 8);
  ctx.fillStyle = '#e8b48c'; // head
  ctx.beginPath(); ctx.arc(ax + 4, ay - 118, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4a2a'; // wide hat
  ctx.beginPath(); ctx.ellipse(ax + 4, ay - 126, 24, 6, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 3, ay - 133, 13, 9, 0, Math.PI, 7); ctx.fill();
  // rod: a bending quadratic from hands to tip
  const handX = ax + 26, handY = ay - 86;
  const tipX = handX + 128 - bend * 0.55, tipY = handY - 92 + bend;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX - 22, handY + 12);
  ctx.quadraticCurveTo(handX + 66, handY - 62 + bend * 0.5, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#e8b48c'; // arms to the grip
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 94); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.fillStyle = '#c9a24a'; // reel
  ctx.beginPath(); ctx.arc(handX + 8, handY + 13, 8, 0, 7); ctx.fill();
  world.rodTip = { x: tipX, y: tipY };
}

function drawLineAndBobber(ctx, world, now) {
  const tip = world.rodTip ?? { x: FIELD.dockX + 118, y: 196 };
  const b = world.bobber;
  ctx.lineWidth = 1.7;
  if (world.phase === PHASE.FIGHT && world.hooked) {
    const f = world.hooked;
    const fy = Math.min(f.y, WY + 30);
    ctx.strokeStyle = world.tension > 0.82 ? '#ff6b5a' : world.tension > 0.55 ? '#ffd166' : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.6 + world.tension * 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + f.x) / 2, Math.min(tip.y, fy) + 26 - world.tension * 30, f.x - f.dir * f.sp.len * f.size * 0.42, fy);
    ctx.stroke();
    return;
  }
  if (!b) { // idle line dangling from the tip
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 14, tip.y + 62, tip.x + 8 + Math.sin(now * 1.6) * 5, tip.y + 108);
    ctx.stroke();
    ctx.fillStyle = '#e5534b';
    ctx.beginPath(); ctx.arc(tip.x + 8 + Math.sin(now * 1.6) * 5, tip.y + 112, 5, 0, 7); ctx.fill();
    return;
  }
  let bx = b.x, by = WY + 2 + (b.dip ?? 0);
  if (world.phase === PHASE.FLY) {
    const f = clamp(b.flyT, 0, 1);
    bx = lerp(b.fromX, b.x, f);
    by = lerp(b.fromY, WY + 2, f) - Math.sin(f * Math.PI) * 150;
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) + 44, bx, by);
  ctx.stroke();
  // bobber: red over white, plunging on the bite
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e5534b';
  ctx.beginPath(); ctx.arc(bx, by, 8, Math.PI, 7); ctx.fill();
  ctx.strokeStyle = '#26303c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx, by - 8); ctx.lineTo(bx, by - 17); ctx.stroke();
  if (world.phase === PHASE.WAIT || world.phase === PHASE.BITE) {
    const lureY = depthY(b.lureDepth);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(bx, by + 6); ctx.lineTo(bx, lureY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(bx, lureY, 7, 4, 0.5, 0, 7); ctx.fill();
    if (world.phase === PHASE.BITE) {
      ctx.fillStyle = '#ffdf6b';
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText('!', bx - 6, by - 34 - Math.sin(now * 18) * 4);
    }
  }
  if (world.charging) { // cast power arc over the angler
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(FIELD.dockX + 20, WY - 120, 52, Math.PI * 0.95, Math.PI * 1.95); ctx.stroke();
    ctx.strokeStyle = world.power > 0.9 ? '#ff6b5a' : '#ffd166';
    ctx.beginPath(); ctx.arc(FIELD.dockX + 20, WY - 120, 52, Math.PI * 0.95, Math.PI * (0.95 + world.power)); ctx.stroke();
  }
}

export { depthY };
