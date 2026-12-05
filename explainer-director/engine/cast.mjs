// Cast v2: five host designs on one rig. The rig fixes the "tubes stuck on a body" look:
//  - the UPPER ARM is drawn BEHIND the torso and starts inside a rounded shoulder, so the arm grows out of the body
//  - the FOREARM + HAND are drawn IN FRONT, so a hand can cross the chest (think, point across)
//  - arms taper (wide at the shoulder, narrow at the wrist), sleeves end in a cuff, hands are scaled to the head
// Coordinates: origin = bottom centre of the bust; y up is negative. Shoulders at (+-SHX, SHY). Head centre at (0, HEADY).
import { clamp, lerp, rr } from './core.mjs';

export const SHX = 160, SHY = -312, HEADY = -500, L1 = 178, L2 = 168;
const OUT = '#1A1412';

export function ik(side, wx, wy) {
  const sx = side === 'l' ? -SHX : SHX, sy = SHY; let dx = wx - sx, dy = wy - sy, d = Math.hypot(dx, dy); const reach = L1 + L2 - 4;
  if (d > reach) { dx *= reach / d; dy *= reach / d; d = reach; } if (d < 130) { const k = 130 / Math.max(1, d); dx *= k; dy *= k; d = 130; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = dx / d, uy = dy / d;
  const n = side === 'l' ? [uy, -ux] : [-uy, ux]; // elbow always outside/below the shoulder-wrist line: never flips
  return { s: [sx, sy], e: [sx + ux * a + n[0] * h, sy + uy * a + n[1] * h], w: [sx + dx, sy + dy] };
}

// tapered limb segment as a filled polygon with round ends
function seg(ctx, a, b, wa, wb, fill, stroke, lw) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; const ang = Math.atan2(dy, dx);
  ctx.beginPath(); ctx.moveTo(a[0] + nx * wa / 2, a[1] + ny * wa / 2); ctx.lineTo(b[0] + nx * wb / 2, b[1] + ny * wb / 2);
  ctx.arc(b[0], b[1], wb / 2, ang + Math.PI / 2, ang - Math.PI / 2, true); ctx.lineTo(a[0] - nx * wa / 2, a[1] - ny * wa / 2); ctx.arc(a[0], a[1], wa / 2, ang - Math.PI / 2, ang + Math.PI / 2, true); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

// ---- hands: cartoon 4-finger hand; f = [thumb, index, middle, ring] extension 0..1 (pinky merged into ring for clean silhouettes) -------------
function hand(ctx, C, f, mirror, roll, mitten) {
  ctx.save(); ctx.rotate(roll); if (mirror) ctx.scale(-1, 1); const s = C.handScale; ctx.scale(s, s);
  const skin = C.skin, line = C.line, lw = C.lineW / s;
  const fingers = mitten ? [] : [[-16, 0.92], [0, 1.04], [16, 0.94]].map(([x, len], i) => ({ x, len: lerp(12, 42 * len, f[i + 1]), e: f[i + 1] }));
  const draw = (fill, stroke) => {
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (mitten) { const open = (f[1] + f[2] + f[3]) / 3; ctx.beginPath(); ctx.ellipse(0, -30 - open * 10, 30, 34 + open * 12, 0, 0, 7); ctx.fill(); if (stroke) ctx.stroke(); }
    // palm
    else { ctx.beginPath(); ctx.roundRect(-28, -52, 56, 58, 22); ctx.fill(); if (stroke) ctx.stroke();
      for (const g of fingers) { ctx.beginPath(); ctx.roundRect(g.x - 9, -46 - g.len, 18, g.len + 14, 9); ctx.fill(); if (stroke) ctx.stroke(); } }
    // thumb: out to the side when extended, folded over the palm when not
    const te = f[0]; ctx.save(); ctx.translate(-22, -16); ctx.rotate(lerp(0.35, -0.8, te)); ctx.beginPath(); ctx.roundRect(-9, -lerp(16, 38, te), 18, lerp(16, 38, te) + 8, 9); ctx.fill(); if (stroke) ctx.stroke(); ctx.restore();
  };
  if (C.outline) draw(skin, line); else { draw(C.skinShade, null); ctx.translate(0, -3); draw(skin, null); }
  if (!mitten && !C.outline) { ctx.fillStyle = skin; ctx.beginPath(); ctx.roundRect(-26, -46, 52, 40, 18); ctx.fill(); } // hide finger roots
  ctx.restore();
}

// ---- face parts ---------------------------------------------------------------------------------------------------------------------------
function eyes(ctx, C, p, ex) {
  const bl = p.blink || 0, sp = C.eyeSpread, ey = C.eyeY, s = C.eyeSize;
  for (const k of [-1, 1]) {
    const x = k * sp + ex * 10, open = (1 - bl) * (1 + (p.surprise || 0) * 0.25) * (1 - (p.squint || 0) * 0.45);
    if (C.eyeStyle === 'dot') { ctx.fillStyle = C.eye; ctx.beginPath(); ctx.ellipse(x, ey, s * 0.55, s * 0.75 * Math.max(0.08, open), 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + s * 0.18 + (p.gx || 0) * 3, ey - s * 0.28, s * 0.18, 0, 7); ctx.fill(); }
    else if (C.eyeStyle === 'screen') { ctx.strokeStyle = C.eye; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.shadowColor = C.eye; ctx.shadowBlur = 18; ctx.beginPath(); if (open < 0.3) { ctx.moveTo(x - s * 0.6, ey); ctx.lineTo(x + s * 0.6, ey); } else if (p.smile > 0.5 && !p.surprise) { ctx.arc(x, ey + s * 0.3, s * 0.55, Math.PI * 1.15, Math.PI * 1.85); } else { ctx.ellipse(x, ey, s * 0.42, s * 0.62 * open, 0, 0, 7); } ctx.stroke(); ctx.shadowBlur = 0; }
    else { // white eye + iris
      ctx.fillStyle = '#fff'; ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW * 0.6; ctx.beginPath(); ctx.ellipse(x, ey, s * 0.62, s * 0.72 * Math.max(0.06, open), 0, 0, 7); ctx.fill(); if (C.outline || C.eyeRim) ctx.stroke();
      if (open > 0.2) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, ey, s * 0.62, s * 0.72 * open, 0, 0, 7); ctx.clip(); ctx.fillStyle = C.iris; ctx.beginPath(); ctx.arc(x + (p.gx || 0) * s * 0.25, ey + (p.gy || 0) * s * 0.2, s * 0.4, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + (p.gx || 0) * s * 0.27, ey + (p.gy || 0) * s * 0.22, s * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + s * 0.14, ey - s * 0.18, s * 0.11, 0, 7); ctx.fill(); ctx.restore(); }
    }
    // brows
    if (C.brow) { const by = ey - s * 1.05 - (p.brow || 0) * 12 - (p.surprise || 0) * 10, inner = (p.worry || 0) * 10 - (p.frown || 0) * 12; ctx.strokeStyle = C.brow; ctx.lineWidth = C.browW; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - k * s * 0.7, by + 2); ctx.quadraticCurveTo(x, by - 7, x + k * s * 0.7, by - inner); ctx.stroke(); }
  }
  if (C.glasses) { ctx.strokeStyle = C.glasses; ctx.lineWidth = 6; for (const k of [-1, 1]) { ctx.beginPath(); ctx.roundRect(k * sp + ex * 10 - s * 1.0, ey - s * 0.85, s * 2.0, s * 1.6, s * 0.55); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-sp + s + ex * 10, ey - 4); ctx.quadraticCurveTo(ex * 10, ey - 12, sp - s + ex * 10, ey - 4); ctx.stroke(); }
}
function mouth(ctx, C, p, ex) {
  const o = clamp(p.mo || 0), wd = (p.mw || 0), x = ex * 12, y = C.mouthY, w = C.mouthW * (1 + wd * 0.35 + (p.smile || 0) * 0.15), sm = (p.smile || 0) * 12 - (p.frown || 0) * 10;
  if (C.eyeStyle === 'screen') { ctx.strokeStyle = C.eye; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.shadowColor = C.eye; ctx.shadowBlur = 16; ctx.beginPath(); if (o < 0.08) { ctx.moveTo(x - w / 2, y - sm * 0.4); ctx.quadraticCurveTo(x, y + sm, x + w / 2, y - sm * 0.4); } else { ctx.ellipse(x, y + o * 8, w * (wd < -0.3 ? 0.3 : 0.48), 6 + o * 24, 0, 0, 7); } ctx.stroke(); ctx.shadowBlur = 0; return; }
  if (o < 0.07) {
    if ((p.mt || 0) > 0.5) { ctx.fillStyle = '#fff'; ctx.strokeStyle = C.line; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - w * 0.36, y - 8, w * 0.72, 14, 5); ctx.fill(); ctx.stroke(); return; }
    ctx.strokeStyle = C.lip; ctx.lineWidth = C.mouthLine; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - w / 2, y - sm * 0.5); ctx.quadraticCurveTo(x, y + 4 + sm, x + w / 2, y - sm * 0.5); ctx.stroke(); return;
  }
  const h = 6 + o * 40, rw = wd < -0.3 ? w * 0.62 : w; ctx.beginPath(); ctx.moveTo(x - rw / 2, y - sm * 0.5); ctx.quadraticCurveTo(x, y - 4, x + rw / 2, y - sm * 0.5); ctx.quadraticCurveTo(x + rw * (wd < -0.3 ? 0.55 : 0.42), y + h, x, y + h + 4); ctx.quadraticCurveTo(x - rw * (wd < -0.3 ? 0.55 : 0.42), y + h, x - rw / 2, y - sm * 0.5); ctx.closePath();
  ctx.fillStyle = C.mouthIn; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(x - rw / 2, y - 10, rw, 8 + o * 10 + (p.mt || 0) * 6); ctx.fillStyle = C.tongue; ctx.beginPath(); ctx.ellipse(x, y + h + 6, rw * 0.3, 10 + o * 6, 0, 0, 7); ctx.fill(); ctx.restore();
  if (C.outline) { ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW * 0.6; ctx.stroke(); }
}

// ---- the five designs --------------------------------------------------------------------------------------------------------------------
const base = { handScale: 1, lineW: 6, outline: true, eyeStyle: 'iris', eyeSpread: 38, eyeY: -14, eyeSize: 24, brow: '#2A1E18', browW: 9, mouthY: 52, mouthW: 46, mouthLine: 6, mouthIn: '#5B1F22', tongue: '#D26A6A', line: OUT, iris: '#3A2618', lip: '#9A4E3A', eye: '#222' };
export const CAST = {
  kai: { ...base, name: 'Kai', blurb: 'Friendly dev, curly hair, short beard, hoodie. Warm and casual.', skin: '#C98E62', skinShade: '#A9714A', hair: '#1E1714', top: '#2E3442', topShade: '#232836', cuff: '#3A4152', trim: '#E8E2D6', beard: '#2A1F1A', headW: 104, headH: 122, hairStyle: 'curly', lip: '#8A4A3A' },
  mira: { ...base, name: 'Mira', blurb: 'Tech presenter, black bob, round glasses, blazer over a tee. Sharp and clear.', skin: '#F0C7A6', skinShade: '#D9A986', hair: '#17120F', top: '#2B2F3A', topShade: '#20232C', inner: '#F4EFE6', cuff: '#F4EFE6', glasses: '#1d1d22', headW: 96, headH: 118, hairStyle: 'bob', lip: '#C0574C', iris: '#4A2E20', brow: '#17120F', browW: 8 },
  bolt: { ...base, name: 'Bolt', blurb: 'Robot mascot, screen face, rounded shell. Never looks like a person with odd arms.', outline: true, eyeStyle: 'screen', eye: '#7CF2FF', skin: '#E9ECF2', skinShade: '#C5CBD6', top: '#E9ECF2', topShade: '#C9CFDA', cuff: '#3B4256', headW: 118, headH: 104, hairStyle: 'robot', mouthW: 60, handScale: 1.05, brow: null },
  bean: { ...base, name: 'Bean', blurb: 'Kurzgesagt-like round character: one soft shape, big eyes, mitten hands. Very readable small.', outline: false, eyeStyle: 'dot', eye: '#1E1A2B', skin: '#FFC56B', skinShade: '#E8A94A', top: '#FFC56B', topShade: '#F0AE52', cuff: '#FFC56B', headW: 150, headH: 150, hairStyle: 'none', eyeSpread: 40, eyeSize: 26, eyeY: -20, mouthY: 40, mouthW: 40, mouthIn: '#6B2F2F', brow: '#1E1A2B', browW: 7, mitten: true, lip: '#1E1A2B', handScale: 1.1 },
  ink: { ...base, name: 'Ink', blurb: 'Hand-drawn ink style (Open Peeps feel): white fill, bold black line, one accent shirt.', skin: '#FFFFFF', skinShade: '#E8E8E8', hair: '#111111', top: '#FFFFFF', topShade: '#F2F2F2', cuff: '#FFFFFF', accentShirt: true, headW: 100, headH: 120, hairStyle: 'messy', lineW: 7, lip: '#111', iris: '#111', eyeStyle: 'dot', eye: '#111', eyeSize: 18, brow: '#111', browW: 7 },
};

function torso(ctx, C, th, p) {
  const top = C.top, sh = C.topShade, lift = p.lift || 0;
  if (C.hairStyle === 'none') return; // bean: body drawn with the head
  ctx.beginPath(); ctx.moveTo(-205, 0); ctx.bezierCurveTo(-206, -120, -212, -250, -196, -300 - lift); ctx.bezierCurveTo(-180, -346 - lift, -110, -364, -52, -368); ctx.lineTo(52, -368); ctx.bezierCurveTo(110, -364, 180, -346 - lift, 196, -300 - lift); ctx.bezierCurveTo(212, -250, 206, -120, 205, 0); ctx.closePath();
  const g = ctx.createLinearGradient(0, -370, 0, 0); g.addColorStop(0, top); g.addColorStop(1, sh); ctx.fillStyle = C.accentShirt ? th.accent : g; ctx.fill(); if (C.outline) { ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW; ctx.stroke(); }
  if (C.hairStyle === 'curly') { // hoodie: hood rim + strings
    ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(-88, -364); ctx.quadraticCurveTo(0, -300, 88, -364); ctx.quadraticCurveTo(0, -336, -88, -364); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 4; ctx.stroke();
    for (const k of [-1, 1]) { ctx.strokeStyle = C.trim; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(k * 30, -326); ctx.lineTo(k * 34, -236); ctx.stroke(); }
    ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(-110, -190, 16, 0, 7); ctx.fill(); }
  if (C.hairStyle === 'bob') { // blazer: tee in the V + lapels
    ctx.fillStyle = C.inner; ctx.beginPath(); ctx.moveTo(-54, -366); ctx.lineTo(0, -230); ctx.lineTo(54, -366); ctx.closePath(); ctx.fill();
    ctx.fillStyle = th.accent; ctx.beginPath(); ctx.moveTo(-40, -366); ctx.quadraticCurveTo(0, -330, 40, -366); ctx.lineTo(30, -366); ctx.quadraticCurveTo(0, -342, -30, -366); ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 4; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 54, -366); ctx.lineTo(k * 6, -226); ctx.lineTo(k * 70, -250); ctx.stroke(); } }
  if (C.hairStyle === 'robot') { ctx.fillStyle = '#2A3042'; rr(ctx, -70, -250, 140, 86, 22); ctx.fill(); ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(-30, -207, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#7CF2FF'; ctx.fillRect(0, -214, 44, 6); ctx.fillRect(0, -200, 30, 6); }
  if (C.accentShirt) { ctx.strokeStyle = C.line; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-60, -366); ctx.quadraticCurveTo(0, -300, 60, -366); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-120, -120); ctx.quadraticCurveTo(-100, -160, -126, -200); ctx.stroke(); }
}
function neck(ctx, C) {
  if (C.hairStyle === 'none') return; if (C.hairStyle === 'robot') { ctx.fillStyle = '#9AA3B5'; ctx.fillRect(-26, -420, 52, 60); ctx.strokeStyle = C.line; ctx.lineWidth = 5; ctx.strokeRect(-26, -420, 52, 60); return; }
  ctx.fillStyle = C.skinShade; ctx.beginPath(); ctx.roundRect(-30, -430, 60, 74, 14); ctx.fill(); if (C.outline) { ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW * 0.8; ctx.stroke(); }
}
function hairBack(ctx, C) {
  ctx.fillStyle = C.hair; ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW;
  if (C.hairStyle === 'curly') { for (let i = 0; i < 13; i++) { const a = Math.PI * 0.95 + (i / 12) * Math.PI * 1.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 112, -20 + Math.sin(a) * 124, 40, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(0, -30, 110, 112, 0, 0, 7); ctx.fill(); }
  if (C.hairStyle === 'bob') { ctx.beginPath(); ctx.moveTo(-118, 70); ctx.bezierCurveTo(-138, -60, -110, -150, 0, -150); ctx.bezierCurveTo(110, -150, 138, -60, 118, 70); ctx.quadraticCurveTo(0, 96, -118, 70); ctx.fill(); ctx.stroke(); }
  if (C.hairStyle === 'messy') { ctx.beginPath(); ctx.ellipse(0, -40, 108, 100, 0, 0, 7); ctx.fill(); }
}
function headShape(ctx, C, p) {
  const w = C.headW, h = C.headH;
  if (C.hairStyle === 'robot') { ctx.fillStyle = C.skin; rr(ctx, -w, -h, w * 2, h * 2, 46); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW; ctx.stroke(); ctx.fillStyle = '#1C2130'; rr(ctx, -w + 22, -h + 24, w * 2 - 44, h * 2 - 48, 32); ctx.fill();
    ctx.strokeStyle = C.line; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(0, -h - 46); ctx.stroke(); ctx.fillStyle = '#FF7A59'; ctx.beginPath(); ctx.arc(0, -h - 54, 14, 0, 7); ctx.fill(); ctx.stroke(); for (const k of [-1, 1]) { ctx.fillStyle = '#C5CBD6'; rr(ctx, k * w - (k > 0 ? 0 : 22), -30, 22, 60, 10); ctx.fill(); ctx.stroke(); } return; }
  if (C.hairStyle === 'none') return;
  // ears
  ctx.fillStyle = C.skin; ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW * 0.8; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * (w - 2), 8, 18, 26, 0, 0, 7); ctx.fill(); if (C.outline) ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, -h); ctx.bezierCurveTo(w * 0.82, -h, w, -h * 0.55, w, -h * 0.05); ctx.bezierCurveTo(w, h * 0.55, w * 0.55, h, 0, h); ctx.bezierCurveTo(-w * 0.55, h, -w, h * 0.55, -w, -h * 0.05); ctx.bezierCurveTo(-w, -h * 0.55, -w * 0.82, -h, 0, -h); ctx.closePath();
  ctx.fillStyle = C.skin; ctx.fill(); if (C.outline) { ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW; ctx.stroke(); }
  if (!C.accentShirt) { ctx.save(); ctx.clip(); ctx.fillStyle = C.skinShade; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(w * 0.75, h * 0.2, w * 0.55, h * 1.2, 0.15, 0, 7); ctx.fill(); ctx.restore(); }
  if (C.beard) { ctx.fillStyle = C.beard; ctx.beginPath(); ctx.moveTo(-w + 4, 10); ctx.bezierCurveTo(-w, h * 0.7, -w * 0.5, h + 6, 0, h + 6); ctx.bezierCurveTo(w * 0.5, h + 6, w, h * 0.7, w - 4, 10); ctx.bezierCurveTo(w * 0.7, 40, w * 0.45, 30, w * 0.3, 34); ctx.quadraticCurveTo(0, 22, -w * 0.3, 34); ctx.bezierCurveTo(-w * 0.45, 30, -w * 0.7, 40, -w + 4, 10); ctx.fill(); if (C.outline) { ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW * 0.7; ctx.stroke(); }
    ctx.fillStyle = C.skin; ctx.beginPath(); ctx.ellipse((p.turn || 0) * 12, C.mouthY + 8 + (p.mo || 0) * 10, 34 + (p.mo || 0) * 8, 14 + (p.mo || 0) * 24, 0, 0, 7); ctx.fill(); } // lips stay visible: skin window around the mouth
  // nose + cheeks
  const ex = p.turn || 0; ctx.strokeStyle = C.outline ? C.line : C.skinShade; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex * 12 - 2, 6); ctx.quadraticCurveTo(ex * 12 + 12, 26, ex * 12 - 6, 28); ctx.stroke();
  if (!C.accentShirt) { ctx.fillStyle = '#E8756B'; ctx.globalAlpha = 0.18 + (p.smile || 0) * 0.12; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 56 + ex * 10, 34, 18, 11, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
}
function hairFront(ctx, C) {
  ctx.fillStyle = C.hair; ctx.strokeStyle = C.line; ctx.lineWidth = C.lineW;
  if (C.hairStyle === 'curly') { for (let i = 0; i < 8; i++) { const a = Math.PI * 1.1 + (i / 7) * Math.PI * 0.8; ctx.beginPath(); ctx.arc(Math.cos(a) * 86, -48 + Math.sin(a) * 92, 34, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.moveTo(-100, -54); ctx.quadraticCurveTo(0, -150, 100, -54); ctx.lineTo(100, -98); ctx.quadraticCurveTo(0, -176, -100, -98); ctx.fill(); }
  if (C.hairStyle === 'bob') { ctx.beginPath(); ctx.moveTo(-100, -40); ctx.bezierCurveTo(-104, -128, -40, -140, 10, -136); ctx.bezierCurveTo(70, -132, 104, -100, 100, -40); ctx.bezierCurveTo(70, -82, 30, -86, -10, -70); ctx.bezierCurveTo(-46, -58, -80, -50, -100, -40); ctx.fill(); ctx.stroke(); }
  if (C.hairStyle === 'messy') { ctx.beginPath(); ctx.moveTo(-104, -30); for (let i = 0; i <= 9; i++) { const a = Math.PI + (i / 9) * Math.PI; ctx.lineTo(Math.cos(a) * (104 + (i % 2) * 22), -38 + Math.sin(a) * (96 + (i % 2) * 24)); } ctx.lineTo(104, -30); ctx.quadraticCurveTo(40, -86, -20, -74); ctx.quadraticCurveTo(-70, -64, -104, -30); ctx.fill(); }
}
function beanBody(ctx, C, th) {
  // one soft pill: head and body are the same shape (no neck, so no joint to get wrong)
  ctx.save(); ctx.translate(0, 0); const g = ctx.createLinearGradient(0, -660, 0, 0); g.addColorStop(0, C.skin); g.addColorStop(1, C.skinShade); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-230, 0); ctx.bezierCurveTo(-240, -260, -200, -520, 0, -560); ctx.bezierCurveTo(200, -520, 240, -260, 230, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = th.accent; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(-226, -60); ctx.quadraticCurveTo(0, -120, 226, -60); ctx.lineTo(230, 0); ctx.lineTo(-230, 0); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
}

// pose: { lx,ly,rx,ry (wrist targets), lf,rf (5 fingers 0..1; index 4 ignored), lr,rr (hand roll), tilt, turn, nod, brow, smile, surprise, worry, frown, squint, mo, mw, mt, blink, gx, gy, lift }
export function drawCast(ctx, C, th, p, at) {
  ctx.save(); ctx.translate(at.x, at.y); ctx.scale(at.scale, at.scale);
  const armL = ik('l', p.lx, p.ly), armR = ik('r', p.rx, p.ry); const bean = C.hairStyle === 'none';
  const sw = bean ? 66 : 76, fw = bean ? 62 : 64, ww = bean ? 56 : 52; // upper arm / forearm / wrist widths
  const sleeve = bean ? C.skin : C.top, sleeveShade = bean ? C.skinShade : C.topShade, stroke = C.outline ? C.line : null;
  // 1. upper arms BEHIND the body
  for (const a of [armL, armR]) seg(ctx, a.s, a.e, sw, fw, sleeveShade, stroke, C.lineW);
  // 2. body
  if (bean) beanBody(ctx, C, th); else { torso(ctx, C, th, p); neck(ctx, C); }
  // 3. head (bean: the face sits on the body)
  ctx.save(); ctx.translate((p.turn || 0) * 8, (bean ? -380 : HEADY) + (p.nod || 0) * 18); ctx.rotate((p.tilt || 0) + (p.nod || 0) * 0.04);
  if (!bean) { hairBack(ctx, C); headShape(ctx, C, p); hairFront(ctx, C); }
  eyes(ctx, C, p, p.turn || 0); mouth(ctx, C, p, p.turn || 0); ctx.restore();
  // 4. forearms + hands IN FRONT (elbow cap first so the joint is round)
  for (const [a, side] of [[armL, 'l'], [armR, 'r']]) {
    seg(ctx, a.e, a.w, fw, ww, sleeve, stroke, C.lineW);
    if (!bean) { const ang = Math.atan2(a.w[1] - a.e[1], a.w[0] - a.e[0]); ctx.save(); ctx.translate(...a.w); ctx.rotate(ang - Math.PI / 2); ctx.fillStyle = C.cuff; ctx.beginPath(); ctx.roundRect(-ww / 2 - 2, -6, ww + 4, 20, 8); ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = C.lineW * 0.7; ctx.stroke(); } ctx.restore(); }
    const ang = Math.atan2(a.w[1] - a.e[1], a.w[0] - a.e[0]) + Math.PI / 2; ctx.save(); ctx.translate(...a.w); ctx.rotate(ang * 0.55); hand(ctx, C, p[side + 'f'], side === 'r', p[side + 'r'] || 0, C.mitten); ctx.restore();
  }
  ctx.restore();
}
