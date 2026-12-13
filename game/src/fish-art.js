// SPDX-License-Identifier: MIT
// Drawing each species so it looks like itself: body plan, pattern, fins, eye.
// All shapes are canvas paths — no images, nothing to download.

function bodyPath(ctx, len, deep) {
  const h = len * deep;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(-len * 0.18, -h, len * 0.22, -h * 0.72);
  ctx.quadraticCurveTo(len * 0.46, -h * 0.3, len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.46, h * 0.3, len * 0.22, h * 0.72);
  ctx.quadraticCurveTo(-len * 0.18, h, -len * 0.5, 0);
  ctx.closePath();
}

function tail(ctx, len, deep, fin, wag) {
  const h = len * deep;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.72, -h * 1.15 + wag, -len * 0.78, -h * 0.9 + wag);
  ctx.quadraticCurveTo(-len * 0.62, 0, -len * 0.78, h * 0.9 + wag);
  ctx.quadraticCurveTo(-len * 0.72, h * 1.15 + wag, -len * 0.44, 0);
  ctx.fill();
}

function pattern(ctx, sp, len, deep, t) {
  const h = len * deep;
  ctx.save();
  bodyPath(ctx, len, deep);
  ctx.clip();
  if (sp.pattern === 'bars') {
    ctx.fillStyle = 'rgba(38,66,30,0.55)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.32 + i * len * 0.17, -h, len * 0.075, h * 2);
  } else if (sp.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,244,214,0.85)';
    ctx.fillRect(-len * 0.5, -h * 0.16, len, h * 0.32);
  } else if (sp.pattern === 'spots' || sp.pattern === 'speckle') {
    ctx.fillStyle = sp.pattern === 'spots' ? 'rgba(70,100,160,0.6)' : 'rgba(60,40,40,0.55)';
    for (let i = 0; i < 26; i++) {
      const x = -len * 0.42 + ((i * 37) % 100) / 100 * len * 0.84;
      const y = -h * 0.7 + ((i * 53) % 100) / 100 * h * 1.4;
      ctx.beginPath(); ctx.arc(x, y, len * 0.028, 0, 7); ctx.fill();
    }
    if (sp.pattern === 'speckle') { // trout's rosy flank
      ctx.fillStyle = 'rgba(230,130,130,0.4)';
      ctx.fillRect(-len * 0.5, -h * 0.2, len, h * 0.4);
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(140,80,30,0.45)';
    ctx.lineWidth = 1.4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      ctx.beginPath();
      ctx.arc(-len * 0.36 + c * len * 0.13 + (r % 2) * 6, -h * 0.6 + r * h * 0.4, len * 0.075, 0.2, 2.9);
      ctx.stroke();
    }
  } else if (sp.pattern === 'mottle') {
    ctx.fillStyle = 'rgba(220,230,170,0.5)';
    for (let i = 0; i < 18; i++) {
      const x = -len * 0.44 + ((i * 41) % 100) / 100 * len * 0.88;
      const y = -h * 0.6 + ((i * 29) % 100) / 100 * h * 1.2;
      ctx.beginPath(); ctx.ellipse(x, y, len * 0.06, h * 0.16, 0.4, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'glass') {
    ctx.fillStyle = 'rgba(255,90,90,0.9)'; // the visible heart
    ctx.beginPath(); ctx.arc(len * 0.18, 0, len * 0.045 + Math.sin(t * 6) * 1.2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.4 + i * len * 0.14, -h * 0.55);
      ctx.lineTo(-len * 0.4 + i * len * 0.14, h * 0.55);
      ctx.stroke();
    }
  } else if (sp.pattern === 'crown') {
    ctx.fillStyle = 'rgba(242,201,76,0.85)';
    for (let i = 0; i < 5; i++) {
      const x = len * 0.12 + i * len * 0.07;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.78); ctx.lineTo(x + len * 0.03, -h * 1.25); ctx.lineTo(x + len * 0.06, -h * 0.78);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.4 + ((i * 47) % 100) / 100 * len * 0.8, -h * 0.5 + ((i * 31) % 100) / 100 * h, 2.4, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Draw one fish centred at (x,y), facing dir, length in pixels.
export function drawFish(ctx, sp, x, y, len, dir, t, alpha = 1) {
  const deep = sp.id === 'eel' ? 0.13 : sp.id === 'pike' ? 0.17 : sp.id === 'carp' || sp.id === 'king' ? 0.3 : 0.24;
  const wag = Math.sin(t * 7 + x * 0.01) * len * 0.05;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(t * 3 + x * 0.008) * 0.05);
  tail(ctx, len, deep, sp.fin, wag);
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -len * deep * 0.85);
  ctx.quadraticCurveTo(len * 0.05, -len * deep * 1.7, len * 0.2, -len * deep * 0.8);
  ctx.quadraticCurveTo(len * 0.02, -len * deep * 0.6, -len * 0.12, -len * deep * 0.85);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, -len * deep, 0, len * deep);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  bodyPath(ctx, len, deep);
  ctx.fillStyle = grad;
  ctx.globalAlpha = alpha * (sp.pattern === 'glass' ? 0.55 : 1);
  ctx.fill();
  ctx.globalAlpha = alpha;
  pattern(ctx, sp, len, deep, t);
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); // pectoral fin, rowing
  ctx.ellipse(len * 0.16, len * deep * 0.55, len * 0.11, len * 0.045, 0.7 + Math.sin(t * 7) * 0.25, 0, 7);
  ctx.fill();
  // gill curve, eye, mouth (pike and king get a jaw of teeth)
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, len * deep * 0.78, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#101820';
  ctx.beginPath(); ctx.arc(len * 0.38, -len * deep * 0.28, Math.max(2, len * 0.032), 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.39, -len * deep * 0.36, Math.max(0.8, len * 0.012), 0, 7); ctx.fill();
  if (sp.id === 'pike' || sp.id === 'king') {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const tx = len * (0.4 + i * 0.022);
      ctx.beginPath(); ctx.moveTo(tx, len * deep * 0.12); ctx.lineTo(tx + 2, len * deep * 0.34); ctx.lineTo(tx + 4, len * deep * 0.12); ctx.fill();
    }
  }
  ctx.restore();
}
