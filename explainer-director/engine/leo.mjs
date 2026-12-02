// Leo: Open Peeps body, hair and goatee (hand-drawn, CC0) + a face drawn here in the same ink style, so it can move.
// Body poses are real drawings (correct hands by construction), switched on the word with a 4-frame dissolve; the face is continuous:
// phoneme visemes, blinks, saccades, brows, smile, surprise, worry, a jaw that moves the chin tuft, head tilt/nod/turn, breathing.
import { Path2D } from '@napi-rs/canvas';
import { clamp, lerp, rng } from './core.mjs';
import { DATA, VB, part } from './peeps.mjs';
import { planGestures } from './host.mjs';

const INK = '#111111', SKIN = '#C98E62', SKIN_D = '#B07A50', MOUTH = '#2A1616', TONGUE = '#E07A7A', TEETH = '#FFFFFF';
// one outfit: a black tee. topColor = ink hides every pattern, so these bodies all read as the same plain shirt.
export const POSES = { rest: 'Tee', explain: 'Explaining', open: 'Whatever', cross: 'TeeArmsCrossed' };
const HEAD_DY = { Explaining: 30, Tee: 0, Whatever: 0, TeeArmsCrossed: 0 };
// gesture (from the shared planner) -> pose + face
const MAP = {
  explain: ['explain', { smile: 0.35, brow: 0.25 }], explainL: ['explain', { smile: 0.3, brow: 0.2 }], explainR: ['explain', { smile: 0.3, brow: 0.2 }],
  count1: ['explain', { brow: 0.35, smile: 0.35 }], count2: ['explain', { brow: 0.35, smile: 0.35 }], count3: ['explain', { brow: 0.35, smile: 0.35 }], count4: ['explain', { brow: 0.35, smile: 0.35 }], count5: ['explain', { brow: 0.35, smile: 0.35 }],
  point: ['explain', { brow: 0.3, smile: 0.3, look: 1 }], pointL: ['explain', { brow: 0.3, smile: 0.3, look: 1 }],
  thumbs: ['open', { smile: 0.95, squint: 0.55, brow: 0.45 }], present: ['open', { smile: 0.6, brow: 0.35 }], wow: ['open', { surprise: 1, brow: 0.9, smile: 0.4 }], shrug: ['open', { worry: 0.5, brow: 0.6 }],
  stop: ['cross', { frown: 0.45, brow: -0.2, smile: -0.1 }], think: ['open', { brow: 0.6, think: 0.6, smile: 0.35 }], // a question to the viewer is an open, inviting ask, not crossed arms balance: ['cross', { brow: 0.2 }],
};
const HOLD = { count1: 1.4, count2: 1.4, count3: 1.4, count4: 1.4, count5: 1.4, think: 1.6, point: 1.3, thumbs: 1.1, stop: 1.4, wow: 1.0, explain: 1.2, present: 1.4, shrug: 1.0 };

// ---- visemes from Kokoro phonemes: [jaw open, width (-1 round .. 1 spread), teeth] ----
const VIS = {}; const put = (c, v) => { for (const k of c) VIS[k] = v; };
put('mbp', [0, 0, 0]); put('fv', [0.1, 0.25, 1]); put('uʊwoOɔɒY', [0.42, -0.9, 0]); put('ieɪᵻjAɛ', [0.32, 0.9, 0.3]); put('ɑaæʌɐWIɜ', [0.95, 0.15, 0]); put('əɚ', [0.5, 0.1, 0]); put('szʃʒʧʤ', [0.16, 0.55, 0.8]); put('tdnlɹɾθðkgŋh', [0.3, 0.1, 0.2]);
const visAt = (ph, t) => { let lo = 0, hi = ph.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ph[m].t1 <= t) lo = m + 1; else if (ph[m].t0 > t) hi = m - 1; else return VIS[ph[m].p] || (/[ˈˌː ,.!?;:]/.test(ph[m].p) ? null : [0.3, 0.1, 0]); } return null; };

class Spring { constructor(x, k = 80, z = 0.9) { this.x = x; this.v = 0; this.k = k; this.c = 2 * Math.sqrt(k) * z; } step(t, dt) { this.v += (this.k * (t - this.x) - this.c * this.v) * dt; this.x += this.v * dt; return this.x; } }

// ---- the face, in Open Peeps' face box coordinates (head local, native units) ----------------------------------------------------
// drawn in a design space (eyes at 586/744), mapped onto the Afro head with FACE: measured eyes (627,493) (737,490), nose (700,527), mouth (688,598), chin tuft from y 607
const FACE = (ctx) => { ctx.translate(682, 491); ctx.scale(0.696, 0.696); ctx.translate(-665, -595); }; const JAW_Y = 614;
function face(ctx, f) {
  const gx = f.gx * 9, gy = f.gy * 8, sq = f.squint, sur = f.surprise, bl = f.blink;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // brows: thick ink strokes; brow raises both, worry lifts the inner ends, frown drops them, think raises one
  // brows: neutral = soft arcs with level ends. worry lifts the inner ends, frown drops them, think lifts the right brow
  const B = (xo, yo, xi, yi) => { ctx.strokeStyle = INK; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(xo, yo); ctx.quadraticCurveTo((xo + xi) / 2, Math.min(yo, yi) - 20, xi, yi); ctx.stroke(); };
  const up = f.brow * 22 + sur * 34, wo = f.worry * 34, fr = f.frown * 28, th = f.think * 34;
  B(530, 540 - up + wo * 0.25, 618, 532 - up - wo + fr); B(800, 520 - up - th + wo * 0.25, 712, 516 - up - wo + fr - th * 0.6);
  if (f.frown > 0.2) { ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.globalAlpha = clamp(f.frown * 1.5); ctx.beginPath(); ctx.moveTo(660, 528); ctx.quadraticCurveTo(666, 546, 662, 562); ctx.stroke(); ctx.globalAlpha = 1; }
  // eyes: white only when surprised; otherwise ink ovals (the Open Peeps way); happy = upturned arcs; blink = a line
  for (const [ex, ey] of [[586, 602], [744, 588]]) {
    const open = clamp((1 - bl) * (1 - sq * 0.75)), cx = ex + gx, cy = ey + gy;
    if (sur > 0.05) { ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(ex, ey, 30 + sur * 8, (36 + sur * 8) * Math.max(0.1, open), 0, 0, 7); ctx.fill(); ctx.globalAlpha = sur; ctx.stroke(); ctx.globalAlpha = 1; }
    if (open < 0.18) { ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.beginPath(); if (sq > 0.4 && bl < 0.5) ctx.arc(ex, ey + 14, 24, Math.PI * 1.15, Math.PI * 1.85); else { ctx.moveTo(ex - 17, ey + 2); ctx.quadraticCurveTo(ex, ey + 9, ex + 17, ey + 2); } ctx.stroke(); continue; }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy, 21 - sur * 5, 28 * open, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 7, cy - 10 * open, 6.5, 0, 7); ctx.fill();
    if (sq > 0.15) { ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex - 20, ey + 16 - sq * 6); ctx.quadraticCurveTo(ex, ey + 6 - sq * 10, ex + 20, ey + 16 - sq * 6); ctx.stroke(); }
  }
  // nose: the Open Peeps "3"
  ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(692, 612); ctx.bezierCurveTo(730, 622, 734, 664, 694, 670); ctx.quadraticCurveTo(670, 672, 657, 656); ctx.stroke();
}
// mouth (drawn before the mustache so the mustache sits on the top lip)
function mouth(ctx, f) {
  const o = clamp(f.mo), w = 118 * (1 + f.mw * 0.22 + f.smile * 0.1), x = 674, y = 752, sm = f.smile * 12 - f.frown * 9, round = f.mw < -0.3;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (o < 0.06) { // closed: a lip line under the mustache; teeth show on s / f
    if (f.mt > 0.55) { ctx.fillStyle = TEETH; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - w * 0.34, y - 6, w * 0.68, 16, 6); ctx.fill(); ctx.stroke(); return; }
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - w / 2, y - sm * 0.4); ctx.quadraticCurveTo(x, y + 10 + sm, x + w / 2, y - sm * 0.4); ctx.stroke(); return;
  }
  const h = 14 + o * 62, rw = round ? w * 0.58 : w; const M = new Path2D();
  M.moveTo(x - rw / 2, y - sm * 0.4); M.quadraticCurveTo(x, y - 6, x + rw / 2, y - sm * 0.4); M.bezierCurveTo(x + rw * (round ? 0.55 : 0.45), y + h * 0.9, x + rw * 0.2, y + h + 8, x, y + h + 8); M.bezierCurveTo(x - rw * 0.2, y + h + 8, x - rw * (round ? 0.55 : 0.45), y + h * 0.9, x - rw / 2, y - sm * 0.4); M.closePath();
  ctx.fillStyle = MOUTH; ctx.fill(M); ctx.save(); ctx.clip(M); ctx.fillStyle = TEETH; ctx.fillRect(x - rw / 2, y - 12, rw, 12 + o * 9 + f.mt * 6); ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(x, y + h + 10, rw * 0.3, 10 + o * 8, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke(M);
}
// the Goatee in two halves: mustache fixed, chin tuft rides the jaw
// the goatee is one drawing: draw it whole, open the mouth over its tuft, then redraw only the mustache (above JAW_Y) on the top lip
function beard(ctx, colors) { ctx.save(); ctx.translate(495, 518); part(ctx, 'beard/Goatee', colors); ctx.restore(); }
function mustache(ctx, colors) { ctx.save(); ctx.beginPath(); ctx.rect(-4000, -4000, 8000, JAW_Y + 4000); ctx.clip(); ctx.translate(495, 518); part(ctx, 'beard/Goatee', colors); ctx.restore(); }

function drawLeo(ctx, th, F, at) {
  const colors = { __SKIN__: SKIN, __TOP__: INK, __LINE__: INK }; const s = at.scale * 1100 / VB[3];
  ctx.save(); ctx.translate(at.x + F.sway, at.y); ctx.scale(s * (at.mirror ? -1 : 1) * (1 + F.pop * 0.4), s * (1 + F.breathe + F.pop)); ctx.translate(-(VB[0] + VB[2] / 2), -(VB[1] + VB[3]));
  // just enough light behind him for black ink to read on a black board
  if (th.name === 'black') { const cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] * 0.62, g = ctx.createRadialGradient(cx, cy, 60, cx, cy, VB[2] * 0.7); g.addColorStop(0, 'rgba(244,240,232,0.62)'); g.addColorStop(0.5, 'rgba(244,240,232,0.34)'); g.addColorStop(1, 'rgba(244,240,232,0)'); ctx.fillStyle = g; ctx.fillRect(VB[0] - 200, VB[1], VB[2] + 400, VB[3] + 40); }
  // bodies: current pose, dissolving from the previous one
  const body = (name, a) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(147, 639); part(ctx, 'effigy/' + name, colors); ctx.restore(); };
  // pose to pose like drawn animation: a clean cut to the new drawing (no see-through bodies); the bounce below sells the change
  body(F.pose, 1);
  // head: pivots at the neck
  ctx.save(); ctx.translate(0, F.headDy + F.nod * 22); ctx.translate(640, 860); ctx.rotate(F.tilt); ctx.translate(-640, -860); ctx.translate(F.turn * 10, 0);
  ctx.save(); ctx.translate(342, 190); part(ctx, 'head/Afro', colors); ctx.restore();
  const fc = { ...F }; beard(ctx, colors); ctx.save(); FACE(ctx); face(ctx, fc); mouth(ctx, fc); ctx.restore(); mustache(ctx, colors); // chin, then mouth, then mustache on the top lip
  ctx.restore(); ctx.restore();
}

export function buildLeo(sb, tl, timing, FPS) {
  const total = Math.ceil(tl.duration * FPS) + 14, dt = 1 / FPS, R = rng(11), env = timing.env;
  const plan = (sb.hostCues || planGestures(tl.scenes, tl.blocks)).map((g) => ({ ...g, m: MAP[g.g] || ['explain', {}] }));
  const ph = timing.scenes.flatMap((s) => s.ph || []).sort((a, b) => a.t0 - b.t0);
  const keys = new Set(tl.scenes.flatMap((s) => s.chunks.flatMap((c) => c.words.filter((w) => w.key).map((w) => Math.round(w.t0 * FPS)))));
  const sp = {}; for (const [n, k] of [['brow', 90], ['smile', 70], ['worry', 80], ['frown', 80], ['surprise', 140], ['squint', 90], ['think', 60], ['tilt', 50], ['turn', 50], ['gx', 160], ['gy', 160], ['headDy', 120], ['nod', 170]]) sp[n] = new Spring(0, k, n === 'nod' ? 0.45 : 0.9);
  const m = { o: 0, w: 0, t: 0 }; let blinkAt = 50, blink = -1, sacAt = 40, sx = 0, sy = 0, poseName = POSES.rest, prev = POSES.rest, swapF = -99; const frames = [];
  for (let f = 0; f < total; f++) {
    const t = f * dt; let act = null; for (const g of plan) if (t >= g.t - 0.12 && t < g.t + (HOLD[g.g] || 1.2)) act = g; // the pose arrives just before its word
    // pose cut + a ~2% stretch that settles in 8 frames
    const want = act ? POSES[act.m[0]] : POSES.rest; if (want !== poseName) { prev = poseName; poseName = want; swapF = f; }
    const mix = 1, since = f - swapF, pop = since >= 0 && since < 8 ? 0.022 * Math.sin((since / 8) * Math.PI) * (1 - since / 8) : 0; const ex = act ? act.m[1] : {};
    // face targets: resting presenter face = friendly, eyes on the viewer
    sp.brow.step((ex.brow ?? 0.1), dt); sp.smile.step(ex.smile ?? 0.3, dt); sp.worry.step(ex.worry ?? 0, dt); sp.frown.step(ex.frown ?? 0, dt); sp.surprise.step(ex.surprise ?? 0, dt); sp.squint.step(ex.squint ?? 0, dt); sp.think.step(ex.think ?? 0, dt);
    if (f >= sacAt) { sx = (R() - 0.5) * 0.5; sy = (R() - 0.5) * 0.3; sacAt = f + 40 + Math.floor(R() * 60); } // small saccades keep the eyes alive
    const look = ex.look ? 1 : 0, think = ex.think ? 1 : 0; sp.gx.step(look ? 0.8 : think ? -0.6 : sx, dt); sp.gy.step(look ? -0.8 : think ? -0.9 : sy, dt); // design faces right; mirrored on screen so +x looks at the card
    sp.tilt.step((look ? -0.05 : think ? -0.07 : 0) + (ex.surprise ? 0.02 : 0) + Math.sin(t * 0.8) * 0.012, dt); sp.turn.step(look ? 0.5 : 0, dt); sp.headDy.step(HEAD_DY[poseName] || 0, dt);
    if (keys.has(f)) sp.nod.v += 0.9; if (f === swapF) sp.nod.v += 0.5; sp.nod.step(0, dt);
    const v = visAt(ph, t + 0.035) || [0, 0.1, 0]; const gain = 0.35 + 0.65 * clamp((env.open[Math.min(f + 1, env.open.length - 1)] ?? 0) * 1.3); const k = 1 - Math.exp(-dt / 0.03);
    m.o += (v[0] * (v[0] > 0.2 ? gain : 1) - m.o) * k; m.w += (v[1] - m.w) * k; m.t += (v[2] - m.t) * k;
    if (f === blinkAt) { blink = 0; blinkAt = f + (R() < 0.15 ? 9 : 75 + Math.floor(R() * 90)); } let bl = 0; if (blink >= 0) { bl = Math.sin((blink / 5) * Math.PI); blink++; if (blink > 5) blink = -1; }
    frames.push({ pose: poseName, prev, mix, brow: sp.brow.x, smile: sp.smile.x, worry: sp.worry.x, frown: sp.frown.x, surprise: clamp(sp.surprise.x), squint: clamp(sp.squint.x), think: sp.think.x, gx: sp.gx.x, gy: sp.gy.x, tilt: sp.tilt.x, turn: sp.turn.x, headDy: sp.headDy.x, nod: sp.nod.x, mo: m.o, mw: m.w, mt: m.t, blink: bl, breathe: Math.sin(t * 1.5) * 0.006, pop, sway: Math.sin(t * 0.7) * 3, wmax: act ? 1 : 0 });
  }
  const at = { x: 730, y: 1985, scale: 0.55, mirror: true, ...(sb.hostAt || {}) };
  return { plan, frames, draw: (ctx, f, th) => drawLeo(ctx, th, frames[Math.min(f, frames.length - 1)], at) };
}
export { drawLeo, face, mouth };
