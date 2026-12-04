// Ravi: a shaded, semi-realistic cartoon host (curly hair, trimmed beard, black hoodie) sitting bottom-right behind a laptop.
// Everything is drawn here, nothing is a picture. The head is built from layers (cached hair, face, features) and the hand is a separate
// layer that slides in from the side with a small overshoot, the way the reference reels do it. The body never swaps drawings.
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { clamp, rng } from './core.mjs';
import { planGestures } from './host.mjs';
import { visAt, Spring } from './leo.mjs';

const SK = { base: '#D9944F', light: '#EDB070', shade: '#B8713B', deep: '#8A5128' };
const HAIR = '#050506';

// ---- cached layers ---------------------------------------------------------------------------------------------------------------
function layer(w, h, ox, oy, S, draw) { const cv = createCanvas(w * S, h * S), g = cv.getContext('2d'); g.scale(S, S); g.translate(ox, oy); draw(g); return { cv, ox, oy, w, h }; }
const put = (ctx, L) => ctx.drawImage(L.cv, -L.ox, -L.oy, L.w, L.h);

function curl(g, x, y, r, a) {
  g.lineCap = 'round';
  g.strokeStyle = '#000'; g.lineWidth = r * 0.55; g.beginPath(); g.arc(x, y, r, a, a + Math.PI * 1.7); g.stroke();
  g.strokeStyle = '#33333b'; g.lineWidth = r * 0.17; g.beginPath(); g.arc(x - r * 0.1, y - r * 0.16, r * 0.8, a + 0.6, a + Math.PI * 0.95); g.stroke();
}
const hairlineY = (x) => -136 + 36 * (x / 118) ** 2 + 5 * Math.sin(x * 0.09);

let HAIR_BACK, HAIR_FRONT;
function buildHair() {
  const R = rng(21);
  HAIR_BACK = layer(440, 400, 220, 350, 2, (g) => {
    g.fillStyle = HAIR; g.beginPath(); g.ellipse(0, -140, 172, 178, 0, 0, 7); g.fill();
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 132, -78, 38, 62, 0, 0, 7); g.fill(); }
    const pts = []; let tries = 0;
    while (pts.length < 230 && tries++ < 6000) { const x = (R() - 0.5) * 400, y = -310 + R() * 360; const inE = (x / 174) ** 2 + ((y + 140) / 180) ** 2 < 1, inS = Math.abs(x) > 100 && Math.abs(x) < 168 && y > -130 && y < -40; if (inE || inS) pts.push([x, y]); }
    pts.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => curl(g, x, y, 14 + R() * 9, R() * 6.3));
  });
  HAIR_FRONT = layer(440, 400, 220, 350, 2, (g) => {
    const edge = () => { g.beginPath(); g.moveTo(-200, -330); g.lineTo(200, -330); g.lineTo(200, -22); g.lineTo(124, -22); g.lineTo(118, -64); for (let x = 112; x >= -112; x -= 8) g.lineTo(x, hairlineY(x)); g.lineTo(-118, -64); g.lineTo(-124, -22); g.lineTo(-200, -22); g.closePath(); };
    g.save(); edge(); g.clip(); g.beginPath(); g.ellipse(0, -140, 172, 178, 0, 0, 7); for (const sx of [-1, 1]) { g.moveTo(sx * 170, -78); g.ellipse(sx * 132, -78, 38, 62, 0, 0, 7); } g.clip(); g.fillStyle = HAIR; g.fillRect(-300, -400, 600, 500);
    const pts = []; let tries = 0; while (pts.length < 190 && tries++ < 6000) { const x = (R() - 0.5) * 400, y = -320 + R() * 300; if ((x / 176) ** 2 + ((y + 140) / 182) ** 2 < 1) pts.push([x, y]); }
    pts.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => curl(g, x, y, 14 + R() * 9, R() * 6.3));
    g.restore();
    // fringe: bigger curls hanging over the hairline so it reads as hair and not a cut-out
    for (let x = -118; x <= 118; x += 21) curl(g, x + (R() - 0.5) * 6, hairlineY(x) + R() * 8, 13 + R() * 6, R() * 6.3);
    for (const sx of [-1, 1]) for (let y = -104; y < -56; y += 24) curl(g, sx * (122 + R() * 6), y, 12 + R() * 4, R() * 6.3);
  });
}

// ---- head parts ------------------------------------------------------------------------------------------------------------------
function facePath(g) { g.beginPath(); g.moveTo(0, -175); g.bezierCurveTo(104, -175, 126, -70, 121, 4); g.bezierCurveTo(118, 66, 108, 122, 74, 160); g.bezierCurveTo(50, 186, 22, 194, 0, 194); g.bezierCurveTo(-22, 194, -50, 186, -74, 160); g.bezierCurveTo(-108, 122, -118, 66, -121, 4); g.bezierCurveTo(-126, -70, -104, -175, 0, -175); g.closePath(); }

function eye(g, sx, F) {
  const w = 27.5, o = clamp((1 - F.blink) * (1 - F.squint * 0.5)), h = 12 * o * (1 + F.surprise * 0.6) + 1.5;
  g.save(); g.translate(sx * 52, -24 + F.surprise * -3); g.scale(sx, 1);
  const shape = () => { g.beginPath(); g.moveTo(-w, 3); g.bezierCurveTo(-w * 0.5, -h * 1.75, w * 0.55, -h * 1.75, w, 0); g.bezierCurveTo(w * 0.5, h * 0.95, -w * 0.5, h * 1.05, -w, 3); g.closePath(); };
  g.fillStyle = 'rgba(120,60,20,0.28)'; g.beginPath(); g.ellipse(0, -2, w + 7, 17 * (0.4 + o * 0.6), 0, 0, 7); g.fill();
  if (o > 0.14) {
    g.save(); shape(); g.fillStyle = '#F6EFE6'; g.fill(); g.clip();
    const ix = clamp(F.gx, -1, 1) * 8 * sx, iy = clamp(F.gy, -1, 1) * 4 - 1.5;
    g.fillStyle = '#4A2A16'; g.beginPath(); g.arc(ix, iy, 12.5, 0, 7); g.fill();
    const gr = g.createRadialGradient(ix, iy + 5, 1, ix, iy, 12.5); gr.addColorStop(0, 'rgba(190,120,60,0.9)'); gr.addColorStop(1, 'rgba(60,30,12,0)'); g.fillStyle = gr; g.beginPath(); g.arc(ix, iy, 12.5, 0, 7); g.fill();
    g.fillStyle = '#0A0605'; g.beginPath(); g.arc(ix, iy, 6.2, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - 3.5, iy - 4.2, 2.8, 0, 7); g.fill(); g.beginPath(); g.arc(ix + 3.5, iy + 3, 1.3, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(-w, -h * 2, w * 2, h * 0.85);
    g.restore();
  }
  g.strokeStyle = '#0C0605'; g.lineCap = 'round'; g.lineWidth = 6.4; g.beginPath(); g.moveTo(-w - 1, 3); g.bezierCurveTo(-w * 0.5, -h * 1.75, w * 0.55, -h * 1.75, w + 3, -1); g.stroke();
  g.lineWidth = 3.4; g.beginPath(); g.moveTo(w, -1); g.lineTo(w + 7, -5); g.stroke();
  g.strokeStyle = 'rgba(110,60,25,0.55)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-w + 4, -2 - h * 1.35 - 5); g.bezierCurveTo(-w * 0.4, -h * 2.5 - 6, w * 0.5, -h * 2.5 - 6, w - 2, -h * 0.9 - 4); g.stroke();
  g.strokeStyle = 'rgba(90,45,20,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w + 6, 5 + h * 0.2); g.quadraticCurveTo(0, 9 + h * 0.7, w - 4, 3 + h * 0.2); g.stroke();
  g.restore();
}

function brows(g, F) {
  const up = F.brow * 11 + F.surprise * 16, wo = F.worry * 8, fr = F.frown * 9, th = F.think * 12;
  for (const sx of [-1, 1]) {
    const lift = up + (sx > 0 ? th : 0), ix = sx * 17, iy = -64 - lift + fr - wo, px = sx * 54, py = -80 - lift - fr * 0.3 - wo * 0.3, ox = sx * 90, oy = -64 - lift * 0.8 + fr * 0.6;
    g.lineCap = 'round'; g.strokeStyle = '#140D09'; g.lineWidth = 11; g.beginPath(); g.moveTo(ix, iy); g.quadraticCurveTo(px, py, sx * 76, oy - 4); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(sx * 70, oy - 4); g.lineTo(ox, oy); g.stroke();
  }
}

function nose(g) {
  g.fillStyle = 'rgba(255,215,160,0.35)'; g.beginPath(); g.ellipse(-4, 36, 22, 16, 0, 0, 7); g.fill();
  const sh = g.createLinearGradient(8, -30, 30, 50); sh.addColorStop(0, 'rgba(120,60,25,0)'); sh.addColorStop(1, 'rgba(120,60,25,0.4)'); g.fillStyle = sh; g.beginPath(); g.moveTo(8, -26); g.quadraticCurveTo(24, 20, 26, 48); g.lineTo(8, 50); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(100,50,20,0.6)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-22, 44); g.quadraticCurveTo(-24, 56, -10, 56); g.moveTo(22, 44); g.quadraticCurveTo(24, 56, 10, 56); g.stroke();
  g.fillStyle = 'rgba(40,18,8,0.7)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 9, 54, 5, 3, 0, 0, 7); g.fill(); }
}

function mustacheAndMouth(g, F) {
  const o = clamp(F.mo), sm = F.smile * 7 - F.frown * 5, hw = 34 + F.mw * 6 + F.smile * 7, jaw = o * 11, my = 112;
  const BEARD = '#140B08';
  // beard body: a crisp line-up from the sideburn to the corner of the mouth, dense on the jaw, fading to stubble toward the cheek
  g.save(); facePath(g); g.clip();
  const bg = g.createLinearGradient(0, 8, 0, 150); bg.addColorStop(0, 'rgba(20,11,8,0.0)'); bg.addColorStop(0.18, 'rgba(20,11,8,0.7)'); bg.addColorStop(0.5, 'rgba(20,11,8,0.88)'); bg.addColorStop(1, 'rgba(18,10,7,0.97)');
  const B = new Path2D(); B.moveTo(-124, -34); B.bezierCurveTo(-118, 22, -100, 56, -74, 70); B.bezierCurveTo(-60, 78, -52, 90, -50, 100); B.lineTo(50, 100); B.bezierCurveTo(52, 90, 60, 78, 74, 70); B.bezierCurveTo(100, 56, 118, 22, 124, -34); B.lineTo(130, 230); B.lineTo(-130, 230); B.closePath();
  g.fillStyle = bg; g.fill(B);
  g.strokeStyle = 'rgba(14,8,5,0.9)'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-122, -30); g.bezierCurveTo(-116, 22, -100, 54, -74, 68); g.bezierCurveTo(-60, 76, -52, 88, -50, 98); g.moveTo(122, -30); g.bezierCurveTo(116, 22, 100, 54, 74, 68); g.bezierCurveTo(60, 76, 52, 88, 50, 98); g.stroke();
  g.restore();
  // chin volume below the jaw so the beard has weight
  g.save(); g.translate(0, jaw * 0.6); const cg = g.createLinearGradient(0, 150, 0, 214); cg.addColorStop(0, 'rgba(18,10,7,0.97)'); cg.addColorStop(1, 'rgba(18,10,7,0.9)'); g.fillStyle = cg;
  g.beginPath(); g.moveTo(-76, 150); g.bezierCurveTo(-70, 196, -36, 216, 0, 216); g.bezierCurveTo(36, 216, 70, 196, 76, 150); g.bezierCurveTo(40, 188, -40, 188, -76, 150); g.fill(); g.restore();
  // skin patch around the mouth (the beard parts around the lips), lips, then the mouth itself
  g.fillStyle = '#9E5A3A'; g.beginPath(); g.ellipse(0, my + 8, hw + 7, 18 + o * 4, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(210,130,95,0.85)'; g.beginPath(); g.ellipse(0, my + 14 + jaw * 0.5, hw * 0.62, 7.5 + o * 1.5, 0, 0, 7); g.fill();
  if (o < 0.07) {
    if (F.mt > 0.5) { g.fillStyle = '#F4EDE4'; g.strokeStyle = '#3A1A10'; g.lineWidth = 3; g.beginPath(); g.roundRect(-hw * 0.7, my - 2, hw * 1.4, 10, 4); g.fill(); g.stroke(); }
    else { g.strokeStyle = '#2E140C'; g.lineWidth = 4.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-hw, my + 1 - sm * 0.6); g.quadraticCurveTo(0, my + 8 + sm, hw, my + 1 - sm * 0.6); g.stroke(); }
  } else {
    const h = 5 + o * 34, rw = F.mw < -0.3 ? hw * 0.62 : hw;
    const M = new Path2D(); M.moveTo(-rw, my - sm * 0.5); M.quadraticCurveTo(0, my - 6, rw, my - sm * 0.5); M.bezierCurveTo(rw * 0.9, my + h * 0.9, rw * 0.35, my + h + 6, 0, my + h + 6); M.bezierCurveTo(-rw * 0.35, my + h + 6, -rw * 0.9, my + h * 0.9, -rw, my - sm * 0.5); M.closePath();
    g.fillStyle = '#2B0F0D'; g.fill(M); g.save(); g.clip(M);
    g.fillStyle = '#F6EFE6'; g.fillRect(-rw, my - 8, rw * 2, 8 + o * 7 + F.mt * 5);
    g.fillStyle = '#C8604F'; g.beginPath(); g.ellipse(0, my + h + 4, rw * 0.5, 7 + o * 8, 0, 0, 7); g.fill(); g.restore();
    g.strokeStyle = '#3A1A10'; g.lineWidth = 3; g.stroke(M);
  }
  // moustache: full, shaped, ends turned down at the corners; drawn last so it overlaps the lip
  g.fillStyle = BEARD; g.beginPath(); g.moveTo(-74, 100); g.bezierCurveTo(-70, 64, -24, 58, 0, 78); g.bezierCurveTo(24, 58, 70, 64, 74, 100); g.bezierCurveTo(60, 108, 26, 104, 0, 97); g.bezierCurveTo(-26, 104, -60, 108, -74, 100); g.fill();
  g.strokeStyle = 'rgba(70,45,35,0.55)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-50, 78); g.quadraticCurveTo(-26, 70, -6, 82); g.moveTo(50, 78); g.quadraticCurveTo(26, 70, 6, 82); g.stroke();
}

function drawHead(g, F) {
  put(g, HAIR_BACK);
  for (const sx of [-1, 1]) { g.fillStyle = SK.base; g.strokeStyle = SK.deep; g.lineWidth = 3; g.beginPath(); g.ellipse(sx * 124, 12, 20, 33, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = SK.shade; g.beginPath(); g.ellipse(sx * 122, 13, 9, 19, 0, 0, 7); g.fill(); }
  facePath(g); const fg = g.createRadialGradient(-34, -50, 20, 0, 40, 190); fg.addColorStop(0, SK.light); fg.addColorStop(0.55, SK.base); fg.addColorStop(1, SK.shade); g.fillStyle = fg; g.fill();
  g.save(); facePath(g); g.clip();
  const rs = g.createLinearGradient(40, 0, 130, 0); rs.addColorStop(0, 'rgba(110,55,20,0)'); rs.addColorStop(1, 'rgba(110,55,20,0.38)'); g.fillStyle = rs; g.fillRect(40, -180, 100, 380);
  const fh = g.createLinearGradient(0, -120, 0, -60); fh.addColorStop(0, 'rgba(60,25,8,0.5)'); fh.addColorStop(1, 'rgba(60,25,8,0)'); g.fillStyle = fh; g.fillRect(-130, -125, 260, 70);
  g.fillStyle = `rgba(210,90,60,${0.12 + F.smile * 0.1})`; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 76, 44, 30, 20, 0, 0, 7); g.fill(); }
  g.restore();
  g.save(); facePath(g); g.clip();
  for (const sx of [-1, 1]) { const tg = g.createRadialGradient(sx * 112, -44, 4, sx * 112, -44, 58); tg.addColorStop(0, 'rgba(12,7,5,0.32)'); tg.addColorStop(1, 'rgba(12,7,5,0)'); g.fillStyle = tg; g.fillRect(sx * 112 - 60, -120, 120, 110);
    g.fillStyle = 'rgba(255,225,170,0.12)'; g.beginPath(); g.ellipse(sx * 68, 18, 30, 12, sx * -0.45, 0, 7); g.fill();
    g.strokeStyle = `rgba(110,55,22,${0.18 + F.smile * 0.35})`; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx * 40, 62); g.quadraticCurveTo(sx * 58, 82, sx * 62, 104); g.stroke(); }
  g.restore();
  nose(g); eye(g, -1, F); eye(g, 1, F); brows(g, F); mustacheAndMouth(g, F);
  put(g, HAIR_FRONT);
}

// ---- hands: a separate layer; fingers are capsules, curled fingers are knuckles ------------------------------------------------
// ext = [thumb, index, middle, ring, pinky] 0..1, spread = fan of the fingers, a = tilt of the whole hand (rad, negative = toward screen-left)
const HANDS = {
  point: { ext: [0.25, 1, 0, 0, 0], spread: 0, a: -0.95, W: [-232, 352] },
  up: { ext: [0.15, 1, 0, 0, 0], spread: 0, a: -0.12, W: [-214, 372] },
  open: { ext: [0.85, 1, 1, 1, 1], spread: 0.1, a: -0.45, W: [-238, 372] },
  stop: { ext: [0.7, 1, 1, 1, 1], spread: 0.02, a: -0.08, W: [-224, 366] },
  thumbs: { ext: [1, 0, 0, 0, 0], spread: 0, a: -0.1, W: [-216, 378] },
};
function capsule(g, x0, y0, x1, y1, w, col, edge) { g.lineCap = 'round'; g.strokeStyle = edge; g.lineWidth = w + 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,225,170,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 - w * 0.2, y0 - 2); g.lineTo(x1 - w * 0.2, y1 + 1); g.stroke(); }
function hand(g, H) {
  const fw = [20, 21, 19, 16], fl = [64, 72, 66, 50], base = -78;
  for (let i = 0; i < 4; i++) { const e = H.ext[i + 1]; if (e < 0.1) continue; const x = -27 + i * 18, ang = (i - 1.5) * H.spread * 0.5, L = fl[i] * e; capsule(g, x, base + 6, x + Math.sin(ang) * L, base - Math.cos(ang) * L, fw[i], SK.base, SK.deep); }
  g.fillStyle = SK.base; g.strokeStyle = SK.deep; g.lineWidth = 3.4; g.beginPath(); g.roundRect(-37, -88, 74, 96, 26); g.fill(); g.stroke();
  const pg = g.createLinearGradient(-37, 0, 37, 0); pg.addColorStop(0, 'rgba(255,225,170,0.25)'); pg.addColorStop(1, 'rgba(110,55,20,0.3)'); g.fillStyle = pg; g.beginPath(); g.roundRect(-37, -88, 74, 96, 26); g.fill();
  for (let i = 0; i < 4; i++) { if (H.ext[i + 1] >= 0.1) continue; const x = -27 + i * 18; g.fillStyle = SK.base; g.strokeStyle = SK.deep; g.lineWidth = 3; g.beginPath(); g.roundRect(x - fw[i] / 2 - 1, -92, fw[i] + 2, 40, 10); g.fill(); g.stroke(); g.strokeStyle = 'rgba(100,50,20,0.5)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 6, -66); g.quadraticCurveTo(x, -62, x + 6, -66); g.stroke(); }
  const te = H.ext[0]; const tx0 = 34, ty0 = -26, up = te > 0.7 && H.ext[1] < 0.1; const tx1 = up ? tx0 + 6 : tx0 + 22 * te + 6, ty1 = up ? ty0 - 82 : ty0 - 40 * te - 8;
  capsule(g, tx0 - 2, ty0, tx1 - 2, ty1, up ? 27 : 21, SK.base, SK.deep);
}
function arm(g, th, key, k, wob) {
  const H = HANDS[key]; if (!H || k < 0.01) return;
  const dark = th.name === 'black', cloth = dark ? '#23232A' : '#101012', rim = dark ? '#5A5A66' : '#34343C';
  const out = 1 - k, Wx = H.W[0] - out * 90, Wy = H.W[1] + out * 260 + wob, Ex = -400, Ey = 760;
  const dx = Wx - Ex, dy = Wy - Ey, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
  g.lineCap = 'butt'; g.strokeStyle = rim; g.lineWidth = 148; g.beginPath(); g.moveTo(Ex, Ey); g.lineTo(Wx - ux * 18, Wy - uy * 18); g.stroke();
  g.strokeStyle = cloth; g.lineWidth = 140; g.beginPath(); g.moveTo(Ex, Ey); g.lineTo(Wx - ux * 18, Wy - uy * 18); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 6; g.beginPath(); g.moveTo(Ex + 30, Ey); g.lineTo(Wx + 24, Wy); g.stroke();
  g.save(); g.translate(Wx, Wy); g.rotate(H.a * k + (1 - k) * -0.3);
  g.fillStyle = dark ? '#1A1A20' : '#0A0A0C'; g.strokeStyle = rim; g.lineWidth = 3; g.beginPath(); g.roundRect(-62, -8, 124, 40, 10); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 2.4; for (let x = -48; x <= 48; x += 16) { g.beginPath(); g.moveTo(x, -2); g.lineTo(x, 28); g.stroke(); }
  g.translate(0, -4); g.scale(1.65, 1.65); hand(g, H); g.restore();
}

// ---- body: hoodie, hood, strings, logo, laptop ----------------------------------------------------------------------------------
function body(g, th, F) {
  const dark = th.name === 'black', cloth = dark ? '#1F1F25' : '#0F0F11', fold = dark ? '#32323A' : '#202025', rim = dark ? '#5E5E6A' : '#2E2E35';
  g.save(); g.translate(0, F.breathe * 7);
  // hood behind the neck
  g.fillStyle = cloth; g.strokeStyle = rim; g.lineWidth = 3; g.beginPath(); g.moveTo(-170, 330); g.bezierCurveTo(-190, 215, -120, 168, 0, 170); g.bezierCurveTo(120, 168, 190, 215, 170, 330); g.closePath(); g.fill(); g.stroke();
  // neck
  const ng = g.createLinearGradient(0, 100, 0, 290); ng.addColorStop(0, SK.base); ng.addColorStop(0.45, SK.shade); ng.addColorStop(1, SK.deep); g.fillStyle = ng; g.beginPath(); g.moveTo(-64, 90); g.lineTo(-70, 260); g.lineTo(70, 260); g.lineTo(64, 90); g.closePath(); g.fill();
  // torso
  g.fillStyle = cloth; g.strokeStyle = rim; g.lineWidth = 3; g.beginPath(); g.moveTo(-460, 760); g.lineTo(-430, 470); g.bezierCurveTo(-410, 330, -300, 290, -170, 250); g.lineTo(-96, 222); g.lineTo(96, 222); g.lineTo(170, 250); g.bezierCurveTo(300, 290, 410, 330, 430, 470); g.lineTo(460, 760); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = fold; g.lineWidth = 5; g.lineCap = 'round'; for (const [a, b, c, d, e, f] of [[-300, 400, -250, 450, -230, 540], [300, 400, 250, 450, 230, 540], [-120, 470, -150, 520, -140, 600], [140, 480, 160, 530, 150, 600]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); }
  // neckline: skin V under two hood flaps
  g.fillStyle = SK.deep; g.beginPath(); g.moveTo(-72, 214); g.quadraticCurveTo(0, 340, 72, 214); g.closePath(); g.fill();
  for (const sx of [-1, 1]) { g.fillStyle = cloth; g.strokeStyle = rim; g.lineWidth = 3.5; g.beginPath(); g.moveTo(sx * 92, 205); g.bezierCurveTo(sx * 128, 270, sx * 104, 350, sx * 36, 430); g.lineTo(sx * 10, 400); g.bezierCurveTo(sx * 58, 340, sx * 56, 276, sx * 62, 226); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = fold; g.lineWidth = 4; g.beginPath(); g.moveTo(sx * 98, 250); g.quadraticCurveTo(sx * 88, 330, sx * 40, 400); g.stroke(); }
  // drawstrings
  for (const sx of [-1, 1]) { g.strokeStyle = '#D9D9DF'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx * 30, 318); g.quadraticCurveTo(sx * 40, 380, sx * 36, 462); g.stroke(); g.strokeStyle = '#8F8F98'; g.lineWidth = 9; g.beginPath(); g.moveTo(sx * 36, 450); g.lineTo(sx * 36, 468); g.stroke(); }
  // chest mark: a small pixel spark in the film's accent colour
  const px = 9, X = 118, Y = 440; g.fillStyle = th.accent; for (const [cx, cy] of [[3, 0], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [2, 3], [3, 3], [4, 3], [3, 4]]) g.fillRect(X + cx * px, Y + cy * px, px - 1, px - 1);
  g.restore();
}
function laptop(g) {
  const lg = g.createLinearGradient(0, 462, 0, 540); lg.addColorStop(0, '#C9CBD2'); lg.addColorStop(0.18, '#8E9098'); lg.addColorStop(1, '#6A6C74');
  g.fillStyle = lg; g.strokeStyle = '#3A3B41'; g.lineWidth = 3; g.beginPath(); g.moveTo(-290, 640); g.lineTo(-262, 482); g.quadraticCurveTo(0, 462, 262, 482); g.lineTo(290, 640); g.closePath(); g.fill(); g.stroke();
}

// ---- gestures to hand + face ----------------------------------------------------------------------------------------------------
const MAP = {
  explain: ['open', { smile: 0.3, brow: 0.2 }], explainL: ['open', { smile: 0.3, brow: 0.2 }], explainR: ['open', { smile: 0.3, brow: 0.2 }],
  count1: ['up', { brow: 0.3, smile: 0.3 }], count2: ['up', { brow: 0.3, smile: 0.3 }], count3: ['up', { brow: 0.3, smile: 0.3 }], count4: ['up', { brow: 0.3, smile: 0.3 }], count5: ['up', { brow: 0.3, smile: 0.3 }],
  point: ['point', { brow: 0.25, smile: 0.3, look: 1 }], pointL: ['point', { brow: 0.25, smile: 0.3, look: 1 }],
  thumbs: ['thumbs', { smile: 0.95, squint: 0.55, brow: 0.4 }], present: ['open', { smile: 0.6, brow: 0.3 }], wow: ['open', { surprise: 1, brow: 0.7, smile: 0.3 }],
  shrug: ['open', { worry: 0.6, brow: 0.5 }], stop: ['stop', { frown: 0.4, brow: -0.1 }], think: [null, { brow: 0.5, think: 0.7, smile: 0.2, look: 1 }],
};
const HOLD = { count1: 1.4, count2: 1.4, count3: 1.4, count4: 1.4, count5: 1.4, think: 1.6, point: 1.5, thumbs: 1.2, stop: 1.4, wow: 1.0, explain: 1.3, present: 1.4, shrug: 1.0 };

// Ravi is painted into a layer first so the film's light can be added only where he is: a warm key from the upper left, and a thin rim of the accent
// colour on the side facing the card (the silhouette shifted and subtracted, so it hugs hair, face and hoodie alike).
const LW = 1100, LH = 1060, LOX = 560, LOY = 640; let LAYER = null, RIM = null;
function paintRavi(ctx, th, F, at) {
  if (!HAIR_BACK) buildHair();
  ctx.save(); ctx.translate(at.x + F.sway, at.y); ctx.scale(at.scale, at.scale);
  // a soft light behind a dark hoodie on a black board
  if (th.name === 'black') { const g = ctx.createRadialGradient(0, 120, 40, 0, 120, 520); g.addColorStop(0, 'rgba(244,236,224,0.55)'); g.addColorStop(0.5, 'rgba(244,236,224,0.22)'); g.addColorStop(1, 'rgba(244,236,224,0)'); ctx.fillStyle = g; ctx.fillRect(-640, -420, 1280, 1100); }
  body(ctx, th, F);
  arm(ctx, th, F.hand, F.handK, F.handWob);
  ctx.save(); ctx.translate(0, F.nod * 14 + F.breathe * 5); ctx.translate(0, 215); ctx.rotate(F.tilt); ctx.translate(0, -215); drawHead(ctx, F); ctx.restore();
  laptop(ctx);
  ctx.restore();
}
function drawRavi(ctx, th, F, at) {
  if (!LAYER) { LAYER = createCanvas(LW, LH); RIM = createCanvas(LW, LH); }
  const g = LAYER.getContext('2d'), r = RIM.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, LW, LH); g.save(); g.translate(LOX - at.x, LOY - at.y); paintRavi(g, th, F, at); g.restore();
  // warm key light, upper left, only on his pixels
  g.save(); g.globalCompositeOperation = 'source-atop'; const kl = g.createLinearGradient(LOX - 300, LOY - 330, LOX + 200, LOY + 200); kl.addColorStop(0, th.name === 'black' ? 'rgba(255,238,214,0.10)' : 'rgba(255,232,196,0.16)'); kl.addColorStop(1, 'rgba(255,232,196,0)'); g.fillStyle = kl; g.fillRect(0, 0, LW, LH);
  const sh = g.createLinearGradient(0, LOY + 120, 0, LH); sh.addColorStop(0, 'rgba(10,8,6,0)'); sh.addColorStop(1, 'rgba(10,8,6,0.28)'); g.fillStyle = sh; g.fillRect(0, LOY + 120, LW, LH); g.restore();
  r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, LW, LH); r.drawImage(LAYER, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = th.accent2 || th.accent; r.fillRect(0, 0, LW, LH);
  r.globalCompositeOperation = 'destination-out'; r.drawImage(LAYER, -8 * at.scale / 0.8, -5 * at.scale / 0.8); r.globalCompositeOperation = 'source-over';
  ctx.drawImage(LAYER, at.x - LOX, at.y - LOY); ctx.save(); ctx.globalAlpha = th.name === 'black' ? 0.4 : 0.3; ctx.drawImage(RIM, at.x - LOX, at.y - LOY); ctx.restore();
}

export function buildRavi(sb, tl, timing, FPS) {
  const total = Math.ceil(tl.duration * FPS) + 14, dt = 1 / FPS, R = rng(7), env = timing.env;
  const plan = (sb.hostCues || planGestures(tl.scenes, tl.blocks)).map((g) => ({ ...g, m: MAP[g.g] || ['open', {}] }));
  const ph = timing.scenes.flatMap((s) => s.ph || []).sort((a, b) => a.t0 - b.t0);
  const keys = new Set(tl.scenes.flatMap((s) => s.chunks.flatMap((c) => c.words.filter((w) => w.key).map((w) => Math.round(w.t0 * FPS)))));
  const sp = {}; for (const [n, k] of [['brow', 90], ['smile', 70], ['worry', 80], ['frown', 80], ['surprise', 140], ['squint', 90], ['think', 60], ['tilt', 50], ['gx', 160], ['gy', 160], ['nod', 170]]) sp[n] = new Spring(0, k, n === 'nod' ? 0.45 : 0.9);
  const hk = new Spring(0, 150, 0.5); const m = { o: 0, w: 0, t: 0 }; let blinkAt = 50, blink = -1, sacAt = 40, sx = 0, sy = 0, hand = 'open'; const frames = [];
  for (let f = 0; f < total; f++) {
    const t = f * dt; let act = null; for (const g of plan) if (t >= g.t - 0.1 && t < g.t + (HOLD[g.g] || 1.2)) act = g;
    const want = act && act.m[0]; if (want) hand = want; const ex = act ? act.m[1] : {};
    // the hand arrives with a little overshoot and leaves without bouncing
    hk.c = 2 * Math.sqrt(hk.k) * (want ? 0.5 : 1); hk.step(want ? 1 : 0, dt);
    sp.brow.step(ex.brow ?? 0.1, dt); sp.smile.step(ex.smile ?? 0.3, dt); sp.worry.step(ex.worry ?? 0, dt); sp.frown.step(ex.frown ?? 0, dt); sp.surprise.step(ex.surprise ?? 0, dt); sp.squint.step(ex.squint ?? 0, dt); sp.think.step(ex.think ?? 0, dt);
    if (f >= sacAt) { sx = (R() - 0.5) * 0.3; sy = (R() - 0.5) * 0.2; sacAt = f + 40 + Math.floor(R() * 60); }
    const look = ex.look ? 1 : 0; sp.gx.step(look ? -0.8 : sx, dt); sp.gy.step(look ? -0.6 : sy, dt);
    sp.tilt.step((look ? -0.03 : 0) + (ex.think ? 0.05 : 0) + Math.sin(t * 0.8) * 0.012 + (act ? 0.01 : 0), dt);
    if (keys.has(f)) { sp.nod.v += 0.8; sp.brow.v += 2.2; hk.v += want ? 1.6 : 0; } sp.nod.step(0, dt);
    const v = visAt(ph, t + 0.035) || [0, 0.1, 0]; const gain = 0.35 + 0.65 * clamp((env.open[Math.min(f + 1, env.open.length - 1)] ?? 0) * 1.3); const k = 1 - Math.exp(-dt / 0.03);
    m.o += (v[0] * (v[0] > 0.2 ? gain : 1) - m.o) * k; m.w += (v[1] - m.w) * k; m.t += (v[2] - m.t) * k;
    if (f === blinkAt) { blink = 0; blinkAt = f + (R() < 0.15 ? 9 : 75 + Math.floor(R() * 90)); } let bl = 0; if (blink >= 0) { bl = Math.sin((blink / 5) * Math.PI); blink++; if (blink > 5) blink = -1; }
    frames.push({ hand, handK: hk.x, handWob: Math.sin(t * 2.1) * 3 * clamp(hk.x), brow: sp.brow.x, smile: sp.smile.x, worry: sp.worry.x, frown: sp.frown.x, surprise: clamp(sp.surprise.x), squint: clamp(sp.squint.x), think: sp.think.x, gx: sp.gx.x, gy: sp.gy.x, tilt: sp.tilt.x, nod: sp.nod.x, mo: m.o, mw: m.w, mt: m.t, blink: bl, breathe: Math.sin(t * 1.5) * 0.5 + 0.5 - 0.5, sway: Math.sin(t * 0.7) * 3, wmax: want ? 1 : 0 });
  }
  const at = { x: 835, y: 1566, scale: 0.72, ...(sb.hostAt || {}) };
  return { plan, frames, draw: (ctx, f, th) => drawRavi(ctx, th, frames[Math.min(f, frames.length - 1)], at) };
}
export { drawRavi };
