// Ravi: a shaded, semi-realistic cartoon host (curly hair, trimmed beard, black hoodie) sitting bottom-right behind a laptop.
// Everything is drawn here, nothing is a picture. The head is built from layers (cached hair, face, features) and the hand is a separate
// layer that slides in from the side with a small overshoot, the way the reference reels do it. The body never swaps drawings.
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { clamp, lerp, ease, rng } from './core.mjs';
import { planGestures } from './host.mjs';
import { visAt, Spring } from './leo.mjs';
import { ik2, G, EXPR, EXPR_KEYS, HANDS, REST } from './rig.mjs';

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
  const w = 27.5, o = clamp((1 - F.blink) * (1 - F.squint * 0.5) * (1 - (F.droop || 0) * 0.35)), h = 12 * o * (1 + F.surprise * 0.6) + 1.5;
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
    const lift = sx > 0 ? (F.br ?? up + th) : (F.bl ?? up), ix = sx * 17, iy = -64 - lift + fr - wo, px = sx * 54, py = -80 - lift - fr * 0.3 - wo * 0.3, ox = sx * 90, oy = -64 - lift * 0.8 + fr * 0.6;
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
  const o = clamp(F.mo), sm = F.smile * 7 - F.frown * 5, hw = Math.max(26, 34 + F.mw * 6 + F.smile * 7), jaw = o * 11, my = 112;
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
  g.fillStyle = `rgba(210,90,60,${0.12 + Math.max(0, F.smile) * 0.1})`; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 76, 44, 30, 20, 0, 0, 7); g.fill(); }
  g.restore();
  g.save(); facePath(g); g.clip();
  for (const sx of [-1, 1]) { const tg = g.createRadialGradient(sx * 112, -44, 4, sx * 112, -44, 58); tg.addColorStop(0, 'rgba(12,7,5,0.32)'); tg.addColorStop(1, 'rgba(12,7,5,0)'); g.fillStyle = tg; g.fillRect(sx * 112 - 60, -120, 120, 110);
    g.fillStyle = 'rgba(255,225,170,0.12)'; g.beginPath(); g.ellipse(sx * 68, 18, 30, 12, sx * -0.45, 0, 7); g.fill();
    g.strokeStyle = `rgba(110,55,22,${0.18 + Math.max(0, F.smile) * 0.35})`; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx * 40, 62); g.quadraticCurveTo(sx * 58, 82, sx * 62, 104); g.stroke(); }
  g.restore();
  nose(g); eye(g, -1, F); eye(g, 1, F); brows(g, F); mustacheAndMouth(g, F);
  put(g, HAIR_FRONT);
}

// ---- hands ----------------------------------------------------------------------------------------------------------------------------
function capsule(g, x0, y0, x1, y1, w, col, edge) { g.lineCap = 'round'; g.strokeStyle = edge; g.lineWidth = w + 6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,225,170,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 - w * 0.2, y0 - 2); g.lineTo(x1 - w * 0.2, y1 + 1); g.stroke(); }
// A finger is three phalanges. Closing it bends the knuckle, then the middle and tip joints in turn; seen from the front a bent phalanx is shorter by cos(its angle), so the finger
// shortens and folds onto the palm instead of shrinking in one piece. Opening and closing are continuous, which is what makes a hand close around an object.
function finger(g, x, base, ang, L, w, e) {
  const c = 1 - e, th = [c * 1.2, c * 1.7, c * 1.0], ls = [0.46, 0.32, 0.22]; let X = x, Y = base, phi = 0; const pts = [[X, Y]];
  th.forEach((q, k) => { phi += q; const len = L * ls[k] * Math.max(0.14, Math.cos(phi)); X += Math.sin(ang) * len; Y -= Math.cos(ang) * len; pts.push([X, Y]); });
  for (let k = 0; k < 3; k++) capsule(g, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], w * (1 - 0.08 * k), SK.base, SK.deep);
  g.strokeStyle = 'rgba(100,50,20,0.45)'; g.lineWidth = 2; g.lineCap = 'round'; for (let k = 1; k < 3; k++) { const [px, py] = pts[k]; g.beginPath(); g.moveTo(px - w * 0.28, py); g.lineTo(px + w * 0.28, py); g.stroke(); } // the two creases
}
function hand(g, H) {
  const fw = [20, 21, 19, 16], fl = [64, 72, 66, 50], base = -78;
  for (let i = 0; i < 4; i++) { const e = H.ext[i + 1]; if (e > 0.97 && false) continue; const x = -27 + i * 18, ang = (i - 1.5) * H.spread * 0.5; if (e < 0.08) continue; finger(g, x, base + 6, ang, fl[i], fw[i], e); }
  g.fillStyle = SK.base; g.strokeStyle = SK.deep; g.lineWidth = 3.4; g.beginPath(); g.roundRect(-37, -88, 74, 96, 26); g.fill(); g.stroke();
  const pg = g.createLinearGradient(-37, 0, 37, 0); pg.addColorStop(0, 'rgba(255,225,170,0.25)'); pg.addColorStop(1, 'rgba(110,55,20,0.3)'); g.fillStyle = pg; g.beginPath(); g.roundRect(-37, -88, 74, 96, 26); g.fill();
  for (let i = 0; i < 4; i++) { const c = 1 - H.ext[i + 1]; if (c < 0.55) continue; const x = -27 + i * 18, k = Math.min(1, (c - 0.55) / 0.45); g.save(); g.globalAlpha = k; g.fillStyle = SK.base; g.strokeStyle = SK.deep; g.lineWidth = 3; g.beginPath(); g.roundRect(x - fw[i] / 2 - 1, -92, fw[i] + 2, 40, 10); g.fill(); g.stroke(); g.strokeStyle = 'rgba(100,50,20,0.5)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 6, -66); g.quadraticCurveTo(x, -62, x + 6, -66); g.stroke(); g.restore(); } // knuckles of a closed finger, fading in as it folds
  const te = H.ext[0], up = te > 0.7 && H.ext[1] < 0.1, a1 = up ? 0.1 : 0.2 + 0.75 * te, flex = up ? 0 : (1 - te) * 0.9, L1 = up ? 44 : 30, L2 = up ? 40 : 28, w = up ? 27 : 21, x0 = 34, y0 = -26, x1 = x0 + Math.sin(a1) * L1, y1 = y0 - Math.cos(a1) * L1, a2 = a1 - flex;
  capsule(g, x0 - 2, y0, x1 - 2, y1, w, SK.base, SK.deep); capsule(g, x1 - 2, y1, x1 - 2 + Math.sin(a2) * L2, y1 - Math.cos(a2) * L2, w * 0.92, SK.base, SK.deep); // thumb: two segments
}

// ---- arm: a two-bone sleeve (shoulder, elbow, wrist), a cuff that follows the forearm, a wrist that rotates, then the hand and its prop ---------
function prop(g, th, name, k) {
  if (!name || k < 0.02) return; g.save(); g.globalAlpha *= clamp(k * 1.5);
  if (name === 'magnifier') { g.strokeStyle = '#3B2A1E'; g.lineCap = 'round'; g.lineWidth = 15; g.beginPath(); g.moveTo(0, -52); g.lineTo(0, -108); g.stroke(); g.fillStyle = 'rgba(235,245,255,0.34)'; g.beginPath(); g.arc(0, -168, 60, 0, 7); g.fill(); g.strokeStyle = '#1C1C22'; g.lineWidth = 12; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 5; g.beginPath(); g.arc(0, -168, 44, 3.6, 4.5); g.stroke(); }
  if (name === 'card') { g.rotate(-0.1); g.fillStyle = th.card; g.strokeStyle = th.ink; g.lineWidth = 5; g.beginPath(); g.roundRect(-58, -190, 116, 82, 12); g.fill(); g.stroke(); g.fillStyle = th.accent; g.fillRect(-42, -170, 52, 12); g.fillStyle = th.border; g.fillRect(-42, -146, 84, 9); g.fillRect(-42, -128, 62, 9); }
  g.restore();
}
function arm(g, th, side, A) {
  if (A.y > 870 && Math.abs(A.x) > 300) return; // resting below the frame
  const dark = th.name === 'black', cloth = dark ? '#23232A' : '#101012', rim = dark ? '#5A5A66' : '#34343C', m = side === 'R' ? -1 : 1;
  const wx = A.x * m, ang = A.a * m, { E, W } = ik2(wx, A.y);
  g.save(); if (m < 0) g.scale(-1, 1);
  const fa = Math.atan2(W[0] - E[0], -(W[1] - E[1])), ux = Math.sin(fa), uy = -Math.cos(fa), Wc = [W[0] - ux * 20, W[1] - uy * 20];
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [col, extra] of [[rim, 8], [cloth, 0]]) { g.strokeStyle = col; g.lineWidth = 150 + extra; g.beginPath(); g.moveTo(SHL[0], SHL[1]); g.lineTo(E[0], E[1]); g.stroke(); g.lineWidth = 134 + extra; g.beginPath(); g.moveTo(E[0], E[1]); g.lineTo(Wc[0], Wc[1]); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 6; g.beginPath(); g.moveTo(E[0] + 24, E[1]); g.lineTo(Wc[0] + 24, Wc[1]); g.stroke();
  g.save(); g.translate(W[0], W[1]); g.rotate(fa + (ang - fa) * 0.6);
  g.fillStyle = dark ? '#1A1A20' : '#0A0A0C'; g.strokeStyle = rim; g.lineWidth = 3; g.beginPath(); g.roundRect(-62, -8, 124, 40, 10); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 2.4; for (let x = -48; x <= 48; x += 16) { g.beginPath(); g.moveTo(x, -2); g.lineTo(x, 28); g.stroke(); }
  g.restore();
  g.save(); g.translate(W[0], W[1]); g.rotate(ang); g.translate(0, -4); g.scale(1.65, 1.65); hand(g, A); prop(g, th, A.prop, A.pk); g.restore();
  g.restore();
}
const SHL = [-330, 360];
// ---- body: hoodie, hood, strings, logo, laptop ----------------------------------------------------------------------------------
function body(g, th, F) {
  const dark = th.name === 'black', cloth = dark ? '#1F1F25' : '#0F0F11', fold = dark ? '#32323A' : '#202025', rim = dark ? '#5E5E6A' : '#2E2E35';
  g.save(); g.translate(0, F.breathe * 7 - (F.shrug || 0) * 24);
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


// ---- Ravi is painted into a layer first so the film's light is added only where he is: a warm key from the upper left, and a thin rim of the accent
// colour on the side facing the card (the silhouette shifted and subtracted, so it hugs hair, face and hoodie alike).
const LW = 1500, LH = 1320, LOX = 750, LOY = 780; let LAYER = null, RIM = null;
function paintRavi(ctx, th, F, at) {
  if (!HAIR_BACK) buildHair(); const fx = at.flip ? -1 : 1;
  ctx.save(); ctx.translate(at.x + F.sway * fx, at.y); ctx.scale(fx * at.scale, at.scale);
  if (th.name === 'black') { const g = ctx.createRadialGradient(0, 120, 40, 0, 120, 520); g.addColorStop(0, 'rgba(244,236,224,0.55)'); g.addColorStop(0.5, 'rgba(244,236,224,0.22)'); g.addColorStop(1, 'rgba(244,236,224,0)'); ctx.fillStyle = g; ctx.fillRect(-640, -420, 1280, 1100); }
  ctx.save(); ctx.translate(0, 700); ctx.rotate(F.lean); ctx.translate(0, -700); // the whole bust leans from the hips
  body(ctx, th, F);
  const arms = () => { for (const s of ['L', 'R']) arm(ctx, th, s, F.arms[s]); };
  if (!F.front) arms();
  ctx.save(); ctx.translate(0, F.nod * 14 + F.breathe * 5 - F.shrug * 8); ctx.translate(0, 215); ctx.rotate(F.tilt); ctx.translate(0, -215); ctx.transform(1 - Math.abs(F.turn) * 0.05, 0, F.turn * 0.05, 1, F.turn * 20, 0); drawHead(ctx, F); ctx.restore();
  if (F.front) arms();
  ctx.restore();
  laptop(ctx);
  ctx.restore();
}
function drawRavi(ctx, th, F, at) {
  if (!LAYER) { LAYER = createCanvas(LW, LH); RIM = createCanvas(LW, LH); }
  const g = LAYER.getContext('2d'), r = RIM.getContext('2d'), fx = at.flip ? -1 : 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, LW, LH); g.save(); g.translate(LOX - at.x, LOY - at.y); paintRavi(g, th, F, at); g.restore();
  g.save(); g.globalCompositeOperation = 'source-atop'; const kl = g.createLinearGradient(LOX - 300, LOY - 330, LOX + 200, LOY + 200); kl.addColorStop(0, th.name === 'black' ? 'rgba(255,238,214,0.10)' : 'rgba(255,232,196,0.16)'); kl.addColorStop(1, 'rgba(255,232,196,0)'); g.fillStyle = kl; g.fillRect(0, 0, LW, LH);
  const sh = g.createLinearGradient(0, LOY + 120, 0, LH); sh.addColorStop(0, 'rgba(10,8,6,0)'); sh.addColorStop(1, 'rgba(10,8,6,0.28)'); g.fillStyle = sh; g.fillRect(0, LOY + 120, LW, LH); g.restore();
  r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, LW, LH); r.drawImage(LAYER, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = th.accent2 || th.accent; r.fillRect(0, 0, LW, LH);
  r.globalCompositeOperation = 'destination-out'; r.drawImage(LAYER, -8 * fx * at.scale / 0.8, -5 * at.scale / 0.8); r.globalCompositeOperation = 'source-over';
  ctx.drawImage(LAYER, at.x - LOX, at.y - LOY); ctx.save(); ctx.globalAlpha = th.name === 'black' ? 0.4 : 0.3; ctx.drawImage(RIM, at.x - LOX, at.y - LOY); ctx.restore();
}

// ---- the animator: cues (what, when, aimed where) -> one rig state per frame ---------------------------------------------------------------
const minjerk = (x) => { x = clamp(x); return x * x * x * (10 - 15 * x + 6 * x * x); };
const holdOf = (g) => (g.hold ?? g.d.hold ?? 1.2) * 0.8; // the library's holds are upper bounds: a presenter who keeps a hand up looks stiff
const wOf = (t, g) => { const h = holdOf(g), P = g.d.prep ?? 0.45; return t < g.t - P ? 0 : t < g.t ? minjerk((t - (g.t - P)) / P) : t < g.t + h ? 1 : minjerk(1 - (t - g.t - h) / 0.6); };
const LEGACY = { count1: 'count1', explain: 'explain', point: 'point', thumbs: 'thumbs', present: 'present', wow: 'wow', shrug: 'shrug', stop: 'stop', think: 'think' };

export function buildRavi(sb, tl, timing, FPS) {
  const total = Math.ceil(tl.duration * FPS) + 14, dt = 1 / FPS, R = rng(7), env = timing.env, dir = tl.direction;
  const plan = (sb.hostCues || (dir ? dir.cues : planGestures(tl.scenes, tl.blocks))).map((g) => ({ ...g, d: G[LEGACY[g.g] || g.g] || G.explain }));
  const exprCues = dir ? dir.expr : [], gazeCues = dir ? dir.gaze : [];
  const ph = timing.scenes.flatMap((s) => s.ph || []).sort((a, b) => a.t0 - b.t0);
  const keys = new Set(tl.scenes.flatMap((s) => s.chunks.flatMap((c) => c.words.filter((w) => w.key).map((w) => Math.round(w.t0 * FPS)))));
  const E0 = EXPR.neutral, sp = {}; for (const n of EXPR_KEYS) sp[n] = new Spring(E0[n], n === 'surprise' ? 140 : 80, 0.85);
  const ctl = { lean: new Spring(0, 40, 0.8), shrug: new Spring(0, 70, 0.7), turn: new Spring(0, 50, 0.8), gx: new Spring(0, 160, 0.9), gy: new Spring(0, 160, 0.9), nod: new Spring(0, 170, 0.45), wx: new Spring(0, 14, 0.9) };
  const arms = { L: { x: new Spring(REST.L.x, 120, 0.7), y: new Spring(REST.L.y, 120, 0.7), a: new Spring(REST.L.a, 130, 0.75), ext: [0.85, 1, 1, 1, 1], spread: 0.1 }, R: { x: new Spring(REST.R.x, 120, 0.7), y: new Spring(REST.R.y, 120, 0.7), a: new Spring(REST.R.a, 130, 0.75), ext: [0.85, 1, 1, 1, 1], spread: 0.1 } };
  const place = tl.scenes.map((s) => ({ t: s.t0, ...(s.hostAt || { x: 835, y: 1566, scale: 0.72 }), ...(s.i === 0 ? sb.hostAt || {} : {}) }));
  const placeAt = (t) => { // slide between placements; a flip means he drops out of frame, turns around and rises on the other side
    let i = 0; while (i + 1 < place.length && t >= place[i + 1].t) i++; const c = place[i], p = place[Math.max(0, i - 1)]; const u = i ? clamp((t - c.t) / (p.flip !== c.flip ? 0.9 : 0.7)) : 1;
    if (u >= 1) return { x: c.x, y: c.y, scale: c.scale, flip: !!c.flip }; const k = ease.snap(u), dip = p.flip !== c.flip ? Math.sin(Math.PI * k) * 620 : 0;
    return { x: lerp(p.x, c.x, k), y: lerp(p.y, c.y, k) + dip, scale: lerp(p.scale, c.scale, k), flip: !!(k < 0.5 && p.flip !== c.flip ? p.flip : c.flip) };
  };
  const m = { o: 0, w: 0, t: 0 }; let blinkAt = 50, blink = -1, sacAt = 40, sx = 0, sy = 0, shiftAt = 150, shiftTo = 0, prevExp = null; const frames = [];
  for (let f = 0; f < total; f++) {
    const t = f * dt, at = placeAt(t), fl = at.flip ? -1 : 1;
    const ws = plan.map((g) => wOf(t, g)), sum = ws.reduce((a, b) => a + b, 0), tot = Math.max(1, sum), restW = Math.max(0, 1 - sum);
    const loc = (a) => ({ x: ((a.x - at.x) / at.scale) * fl, y: (a.y - (at.y - 24 * at.scale)) / at.scale }); // screen point -> Ravi space
    // arms
    const A = {}; let front = false, domI = -1; ws.forEach((w, i) => { if (w > 0.3 && (domI < 0 || w > ws[domI])) domI = i; }); const dom = domI >= 0 ? plan[domI] : null; if (dom && dom.d.front) front = true;
    for (const side of ['L', 'R']) {
      let x = REST[side].x * restW, y = REST[side].y * restW, a = REST[side].a * restW, vis = 0; const ext = [0, 0, 0, 0, 0]; let spread = 0, pr = null, pk = 0, ew = restW;
      HANDS.open.ext.forEach((v, k) => (ext[k] += v * restW)); spread += HANDS.open.spread * restW;
      plan.forEach((g, i) => {
        const w = ws[i]; if (!w) return; const d = g.d[side]; let tg = d || REST[side]; if (d) vis += w; let tx = tg.x, ty = tg.y, ta = tg.a;
        if (d && d.mv) { const u = clamp((t - g.t) / holdOf(g)), mv = d.mv; if (mv.k === 'lin') { const e = ease.snap(u); tx += mv.dx * e; ty += (mv.dy || 0) * e; ta += (mv.da || 0) * e; } else { const o = Math.sin(2 * Math.PI * mv.f * (t - g.t)); tx += mv.ax * o; ty += mv.ay * o; } }
        if (d && d.aim && g.anchor) { const q = loc(g.anchor), dx = q.x - tx, dy = q.y - ty; ta = clamp(Math.atan2(dx, -dy), -1.7, 1.7); if (d.prop) { /* the lens sits between the hand and the target */ } }
        if (d) { // gesture phases: anticipation (the wrist drops and turns back), the stroke, an overshoot on landing, a hold that breathes
          const P_ = g.d.prep ?? 0.45, u = (t - (g.t - P_)) / P_; if (u > 0 && u < 0.55) { const bump = Math.sin(Math.PI * (u / 0.55)); ty += 16 * bump; ta -= Math.sign(ta || 1) * 0.22 * bump; }
          if (t >= g.t && t < g.t + 0.6) { const q = t - g.t; ty -= 12 * Math.exp(-q * 5) * Math.sin(q * 15); }
          if (t >= g.t && t < g.t + holdOf(g)) { ty += Math.sin(2 * Math.PI * 1.1 * (t - g.t)) * 3.2; tx += Math.sin(2 * Math.PI * 0.7 * (t - g.t) + 1) * 2.2; } }
        x += tx * w; y += ty * w; a += ta * w; const H = HANDS[tg.hand] || HANDS.open; H.ext.forEach((v, k) => (ext[k] += v * w)); spread += H.spread * w; if (d && d.prop && w > pk) { pr = d.prop; pk = w; }
      });
      const S = arms[side]; S.x.step(x / tot, dt); S.y.step(y / tot, dt); S.a.step(a / tot, dt);
      const kf = 1 - Math.exp(-dt / 0.07); S.ext = S.ext.map((v, k) => v + (ext[k] / tot - v) * kf); S.spread += (spread / tot - S.spread) * kf;
      A[side] = { x: S.x.x, y: S.y.x, a: S.a.x, ext: S.ext, spread: S.spread, prop: pr, pk };
    }
    // face: the director's expression, or (V3/V4 films) the active gesture's own
    let name = 'neutral', mix = null; for (const e of exprCues) if (e.t <= t) { name = e.e; mix = e.mix || null; } if (!exprCues.length && dom) name = dom.d.expr || 'neutral'; const X0 = EXPR[name] || E0; let X = X0;
    if (mix && EXPR[mix.name]) { X = {}; for (const k of EXPR_KEYS) X[k] = X0[k] + (EXPR[mix.name][k] - X0[k]) * mix.w; name = `${name}+${mix.name}`; } // two expressions at once: smiling while skeptical, surprised while looking at something
    const phase = !dom ? 'idle' : t < dom.t - 0.55 * (dom.d.prep ?? 0.45) ? 'anticipation' : t < dom.t ? 'stroke' : t < dom.t + 0.6 ? 'action' : t < dom.t + holdOf(dom) ? 'hold' : 'recovery';
    const hi = plan.findIndex((g, i) => g.holds && ws[i] > 0.02), hold = hi >= 0 ? { k: ws[hi], id: plan[hi].holds, x: at.x + fl * A.L.x * at.scale, y: at.y + A.L.y * at.scale, r: 150 * at.scale } : null; // where the held object should be: in his hand
    for (const n of EXPR_KEYS) sp[n].step(X[n], dt);
    const laugh = sp.laugh.x; if (keys.has(f)) { ctl.nod.v += 0.8; sp.brow.v += 2.2; if (dom) arms.L.y.v -= 60; } ctl.nod.step(laugh * 0.22 * Math.sin(t * 13) * 0.5, dt);
    // gaze: toward whatever the director says is interesting (a card that just arrived, the thing he points at), else the camera with small saccades
    let gz = null; for (const g of gazeCues) if (t >= g.t0 && t < g.t1) gz = g; if (!gz && dom && dom.anchor && dom.d.body && dom.d.body.aim) gz = { x: dom.anchor.x, y: dom.anchor.y };
    if (f >= sacAt) { sx = (R() - 0.5) * 0.3; sy = (R() - 0.5) * 0.2; sacAt = f + 40 + Math.floor(R() * 60); }
    let gx = sx, gy = sy, turn = 0, tiltG = 0; if (gz) { const q = loc(gz); gx = clamp(q.x / 600, -1, 1) * 1.0; gy = clamp(q.y / 900, -1, 0.6) * 0.8; turn = clamp(q.x / 1800, -0.55, 0.55); tiltG = -turn * 0.06; } else if (dom && dom.d.gaze) { gx = dom.d.gaze[0]; gy = dom.d.gaze[1]; turn = gx * 0.25; }
    ctl.gx.step(gx, dt); ctl.gy.step(gy, dt); ctl.turn.step(turn, dt);
    // body: gesture poses + idle (breathing, drifting lean, a slow weight shift every few seconds)
    let lean = 0, shrug = 0; plan.forEach((g, i) => { const w = ws[i]; if (!w || !g.d.body) return; let l = g.d.body.lean || 0; if (g.d.body.aim && g.anchor) l = Math.sign(loc(g.anchor).x || -1) * Math.abs(l); lean += l * w; shrug += (g.d.body.shrug || 0) * w; });
    ctl.lean.step(lean + 0.011 * Math.sin(t * 0.37) + 0.007 * Math.sin(t * 0.91 + 1.3) + (gz ? -turn * 0.03 : 0), dt); ctl.shrug.step(shrug + laugh * 0.12 * (0.5 + 0.5 * Math.sin(t * 13)), dt);
    if (f >= shiftAt) { shiftTo = (R() - 0.5) * 26; shiftAt = f + 150 + Math.floor(R() * 170); } ctl.wx.step(shiftTo, dt);
    const tilt = X.tilt + tiltG + Math.sin(t * 0.8) * 0.012 + (dom ? 0.01 : 0);
    // mouth: phoneme viseme, loudness scales the opening; a held-open mouth (surprise, laugh) is added on top
    const v = visAt(ph, t + 0.035) || [0, 0.1, 0]; const gain = 0.35 + 0.65 * clamp((env.open[Math.min(f + 1, env.open.length - 1)] ?? 0) * 1.3); const k = 1 - Math.exp(-dt / 0.03);
    m.o += (v[0] * (v[0] > 0.2 ? gain : 1) - m.o) * k; m.w += (v[1] - m.w) * k; m.t += (v[2] - m.t) * k; const mo0 = sp.mo0.x + laugh * 0.28 * (0.5 + 0.5 * Math.sin(t * 13));
    if (f === blinkAt) { blink = 0; blinkAt = f + (R() < 0.15 ? 9 : 75 + Math.floor(R() * 90)); } let bl = 0; if (blink >= 0) { bl = Math.sin((blink / 5) * Math.PI); blink++; if (blink > 5) blink = -1; }
    const up = sp.brow.x * 11 + clamp(sp.surprise.x) * 16;
    frames.push({ arms: A, front, expr: name, phase, hold, at, wmax: Math.max(0, ...ws), lean: ctl.lean.x, shrug: ctl.shrug.x, turn: ctl.turn.x, bl: up, br: up + sp.asym.x * 14,
      brow: sp.brow.x, smile: sp.smile.x, worry: sp.worry.x, frown: sp.frown.x, surprise: clamp(sp.surprise.x), squint: clamp(sp.squint.x), droop: clamp(sp.droop.x), think: 0, gx: ctl.gx.x, gy: ctl.gy.x, tilt, nod: ctl.nod.x,
      mo: clamp(m.o + mo0), mw: m.w - mo0 * 0.9, mt: m.t, blink: bl, breathe: Math.sin(t * 1.5) * 0.5, sway: Math.sin(t * 0.7) * 3 + ctl.wx.x, wrist: [A.L.x, A.L.y, A.R.x, A.R.y], w0: A.L.x, w1: A.L.y, w2: A.R.x, w3: A.R.y });
  }
  return { plan, frames, state: (f) => frames[Math.min(Math.max(0, f), frames.length - 1)].hold, draw: (ctx, f, th) => { const F = frames[Math.min(f, frames.length - 1)]; drawRavi(ctx, th, F, F.at); } };
}
export { drawRavi };
