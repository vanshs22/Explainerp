// A rigged vector host. Three rules keep it from looking like a puppet on a string:
//  1. Hands rest most of the time. A gesture is a planned event (rise -> hold on the word -> return), at most one per ~2.4 s, and each one
//     is tied to a reason: a count, a pointer to something the card is highlighting, a "free", a warning, a question, a big number.
//  2. Arms are two-bone IK with a FIXED elbow side (no flips), moved by a smooth min-jerk curve, never by springs or loudness.
//  3. The mouth is driven by the phonemes the TTS model itself reported (viseme per phoneme), scaled by loudness. Not by loudness alone.
import { clamp, lerp, rng, rr } from './core.mjs';

export const LOOKS = {
  kai:  { skin: '#D8A06E', shade: '#BE8452', hair: '#1D1815', hairStyle: 'curly', beard: '#2B211B', glasses: false, top: '#272B35', topShade: '#1B1E26', eye: '#2A1C13', lip: '#A5593F' },
  mira: { skin: '#EFC3A0', shade: '#D9A47F', hair: '#5B2D1E', hairStyle: 'bun', beard: null, glasses: '#1d1d22', top: '#E7633C', topShade: '#C94F2B', eye: '#3B2418', lip: '#C2584A' },
};
const OUT = '#17120F';
const CURL = [0.2, 0.3, 0.3, 0.3, 0.3], OPEN = [0.9, 1, 1, 1, 1], PT = [0.25, 1, 0, 0, 0], THUMB = [1, 0, 0, 0, 0];
const N = (n) => [n === 5 ? 1 : 0.1, ...[0, 1, 2, 3].map((i) => (i < Math.min(n, 4) ? 1 : 0))];
const REST = { l: { x: -225, y: 110, f: CURL, r: 0 }, r: { x: 225, y: 110, f: CURL, r: 0 } }; // arms hang; hands below the frame edge

// ---- gestures: wrist targets (local px, origin = torso bottom centre; shoulders at (+-190,-300)); keep wrist >= 150 px from its shoulder ------------
// arm: {x,y,f,r}  face: brow (-1..1), smile (-1..1), head {tilt,turn}, gaze [x,y]
export const G = {
  explain: { l: { x: -300, y: -230, f: OPEN, r: 0.5 }, r: { x: 300, y: -240, f: OPEN, r: -0.5 }, brow: 0.2, smile: 0.4, head: { tilt: 0.03, turn: 0 }, gaze: [0, 0] },
  present: { l: { x: -320, y: -200, f: [0.7, 1, 1, 1, 1], r: 1.0 }, r: { x: 320, y: -200, f: [0.7, 1, 1, 1, 1], r: -1.0 }, brow: 0.3, smile: 0.55, head: { tilt: 0, turn: 0 }, gaze: [0, 0] },
  point:   { l: { x: -380, y: -640, f: PT, r: -0.5 }, brow: 0.25, smile: 0.35, head: { tilt: -0.05, turn: -0.35 }, gaze: [-0.8, -0.5] },
  count1:  { r: { x: 280, y: -600, f: N(1), r: -0.05 }, brow: 0.35, smile: 0.35, head: { tilt: 0.05, turn: 0 }, gaze: [0, -0.1] },
  count2:  { r: { x: 280, y: -600, f: N(2), r: -0.05 }, brow: 0.35, smile: 0.35, head: { tilt: 0.05, turn: 0 }, gaze: [0, -0.1] },
  count3:  { r: { x: 280, y: -600, f: N(3), r: -0.05 }, brow: 0.35, smile: 0.35, head: { tilt: 0.05, turn: 0 }, gaze: [0, -0.1] },
  count4:  { r: { x: 280, y: -600, f: N(4), r: -0.05 }, brow: 0.35, smile: 0.35, head: { tilt: 0.05, turn: 0 }, gaze: [0, -0.1] },
  count5:  { r: { x: 280, y: -600, f: N(5), r: -0.05 }, brow: 0.35, smile: 0.35, head: { tilt: 0.05, turn: 0 }, gaze: [0, -0.1] },
  shrug:   { l: { x: -340, y: -400, f: OPEN, r: -0.9 }, r: { x: 340, y: -400, f: OPEN, r: 0.9 }, brow: 0.7, smile: 0.1, head: { tilt: 0.1, turn: 0 }, gaze: [0, -0.1] },
  think:   { r: { x: 300, y: -470, f: OPEN, r: 0.75 }, brow: -0.15, smile: 0, head: { tilt: -0.12, turn: -0.3 }, gaze: [-0.7, -0.8] },
  wow:     { l: { x: -300, y: -560, f: OPEN, r: -0.35 }, r: { x: 300, y: -560, f: OPEN, r: 0.35 }, brow: 1, smile: 0.7, head: { tilt: 0, turn: 0 }, gaze: [0, -0.1] },
  thumbs:  { r: { x: 290, y: -480, f: THUMB, r: 0.1 }, brow: 0.5, smile: 0.9, head: { tilt: 0.06, turn: 0 }, gaze: [0, 0] },
  stop:    { r: { x: 250, y: -540, f: OPEN, r: 0.02 }, brow: -0.35, smile: -0.1, head: { tilt: -0.04, turn: 0 }, gaze: [0, 0] },
};
const HOLD = { count1: 1.5, count2: 1.5, count3: 1.5, count4: 1.5, count5: 1.5, think: 1.3, point: 1.1, thumbs: 0.9, stop: 1.1, wow: 1.0, explain: 0.8, present: 1.0, shrug: 0.9 };
const PREP_BIG = 0.62, PREP = 0.46, RETRACT = 0.6, GAP = 2.4; const BIG = new Set(['count1', 'count2', 'count3', 'count4', 'count5', 'point', 'wow', 'think', 'thumbs', 'stop']); const prepOf = (g) => (BIG.has(g.g) ? PREP_BIG : PREP); // gesture starts are at least GAP seconds apart

// ---- gesture planner: scenes + blocks -> [{t (the stroke lands here), g, why}] ----------------------------------------------------------
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, first: 1, second: 2, third: 3, fourth: 4 };
export function planGestures(scenes, blocks) {
  const cand = []; let nThumb = 0, nStop = 0, nWow = 0;
  const add = (t, g, pr, why) => cand.push({ t, g, pr, why });
  scenes.forEach((s) => {
    const manual = new Map((s.host || []).map(([w, g]) => [w.toLowerCase(), g]));
    const w0 = s.words[0].w.toLowerCase().replace(/[^a-z]/g, '');
    if (NUMW[w0] && /[,.]$/.test(s.words[0].w)) add(s.words[0].t0, 'count' + NUMW[w0], 11, 'enumeration'); // "Two, build." is a step; "Two hundred..." is a number
    if (s.say.includes('?')) add(s.words[0].t0 + 0.05, 'think', 6, 'question');
    let pointed = false, thumb = false;
    s.words.forEach((w) => {
      const k = w.w.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (manual.has(k)) return add(w.t0, manual.get(k), 10, 'manual');
      if (/^(free|open|apache)$/.test(k) && !thumb && nThumb < 3) { thumb = true; nThumb++; add(w.t0, 'thumbs', 7, 'free'); }
      else if (/^(but|warning|alpha|careful|never|catch)$/.test(k) && nStop < 2) { nStop++; add(w.t0, 'stop', 8, 'warning'); }
      else if (/^(thousand|million|billion)$/.test(k) && nWow < 2) { nWow++; add(w.t0 - 0.35, 'wow', 6, 'big number'); }
      else if (/^(you|your|try|tell)$/.test(k) && s === scenes[scenes.length - 1]) add(w.t0, 'present', 5, 'to the viewer');
    });
    if (manual.has('start')) add(s.t0 + 0.1, manual.get('start'), 10, 'manual');
    // point when the card itself highlights something (a ring, a cursor click, a zoom): the host looks where the card looks
    for (const b of blocks) if (b.t0 >= s.t0 - 0.01 && b.t0 < s.t1) for (const e of b.ev) if (!pointed && /^(ring|cursor)$/.test(e.op) && e.t < s.t1) { pointed = true; add(e.t, 'point', 5, 'card highlight'); }
  });
  cand.sort((a, b) => a.t - b.t); const plan = [];
  for (const c of cand) { const l = plan[plan.length - 1]; if (l && c.t - l.t < GAP) { if (c.pr > l.pr) plan[plan.length - 1] = c; } else plan.push(c); }
  // a presenter who never moves for 8 s looks frozen: open palms on the first word after a comma in the middle of a long gap
  const words = scenes.flatMap((s) => s.words); const last = scenes[scenes.length - 1].t1;
  for (let i = 0; i <= plan.length; i++) { const a = i ? plan[i - 1].t : 0, b = i < plan.length ? plan[i].t : last; if (b - a > 8) { const mid = (a + b) / 2; const w = words.filter((x, k) => k && /,$/.test(words[k - 1].w) && x.t0 > a + 3 && x.t0 < b - 3).sort((p, q) => Math.abs(p.t0 - mid) - Math.abs(q.t0 - mid))[0]; if (w) { plan.splice(i, 0, { t: w.t0, g: 'explain', pr: 1, why: 'long silence of the hands' }); i++; } } }
  return plan;
}

// ---- motion helpers ------------------------------------------------------------------------------------------------------------------------
const minjerk = (x) => { x = clamp(x); return x * x * x * (10 - 15 * x + 6 * x * x); };
const weight = (t, g) => { const h = HOLD[g.g] || 1, P = prepOf(g); return t < g.t - P ? 0 : t < g.t ? minjerk((t - (g.t - P)) / P) : t < g.t + h ? 1 : minjerk(1 - (t - g.t - h) / RETRACT); };
class Spring { constructor(x, k = 90) { this.x = x; this.v = 0; this.k = k; this.c = 2 * Math.sqrt(k) * 0.95; } step(tg, dt) { this.v += (this.k * (tg - this.x) - this.c * this.v) * dt; this.x += this.v * dt; return this.x; } }

const L1 = 215, L2 = 205, SH = { l: [-190, -300], r: [190, -300] };
export function ik(side, wx, wy) {
  const [sx, sy] = SH[side]; let dx = wx - sx, dy = wy - sy; let d = Math.hypot(dx, dy); const reach = L1 + L2 - 2;
  if (d > reach) { dx *= reach / d; dy *= reach / d; d = reach; } if (d < 150) { const o = side === 'l' ? -1 : 1; dx = dx * (150 / Math.max(d, 1)) || o * 150; dy = dy * (150 / Math.max(d, 1)); d = Math.hypot(dx, dy); }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), ux = dx / d, uy = dy / d;
  const n = side === 'l' ? [uy, -ux] : [-uy, ux]; // fixed handedness: the elbow always sits outside / below the shoulder-wrist line
  return { s: [sx, sy], e: [sx + ux * a + n[0] * h, sy + uy * a + n[1] * h], w: [sx + dx, sy + dy] };
}

// ---- visemes: Kokoro phoneme -> [open, wide, teeth] ----------------------------------------------------------------------------------------
const VIS = {};
const put = (chars, v) => { for (const c of chars) VIS[c] = v; };
put('mbp', [0, 0, 0]); put('fv', [0.12, 0.2, 1]); put('uʊwoOɔɒY', [0.38, -0.85, 0]); put('ieɪᵻjAɛ', [0.3, 0.85, 0.2]);
put('ɑaæʌɐWIɜ', [0.9, 0.15, 0]); put('əɚ', [0.5, 0.1, 0]); put('szʃʒʧʤ', [0.18, 0.5, 0.7]); put('tdnlɹɾθðkgŋh', [0.3, 0.1, 0.15]);
const visAt = (ph, t) => { // binary search the phoneme spanning t
  let lo = 0, hi = ph.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (ph[m].t1 <= t) lo = m + 1; else if (ph[m].t0 > t) hi = m - 1; else return VIS[ph[m].p] || (/[ˈˌː ,.!?;:]/.test(ph[m].p) ? null : [0.3, 0.1, 0]); }
  return null;
};

export function buildHost(sb, tl, timing, FPS) {
  const look = LOOKS[sb.hostLook || 'kai']; const total = Math.ceil(tl.duration * FPS) + 14; const dt = 1 / FPS; const R = rng(7);
  const plan = (sb.hostCues || planGestures(tl.scenes, tl.blocks)).slice(); const env = timing.env;
  const ph = timing.scenes.flatMap((s) => s.ph || []).sort((a, b) => a.t0 - b.t0);
  const nodAt = new Set(plan.map((g) => Math.round(g.t * FPS))); // head nods land on gestures only
  const sp = {}; for (const n of ['tilt', 'turn', 'nod', 'brow', 'smile', 'gx', 'gy', 'lean']) sp[n] = new Spring(0, n === 'nod' ? 160 : 70);
  const mouth = { o: 0, w: 0, t: 0 }; let blinkAt = 40, blink = -1; const frames = [];
  for (let f = 0; f < total; f++) {
    const t = f * dt; const ws = plan.map((g) => weight(t, g)); const tot = Math.max(1, ws.reduce((a, b) => a + b, 0)); const restW = Math.max(0, 1 - ws.reduce((a, b) => a + b, 0));
    const p = { wmax: Math.max(0, ...ws) };
    for (const side of ['l', 'r']) {
      let x = REST[side].x * restW, y = REST[side].y * restW, roll = 0, fin = REST[side].f.map((v) => v * restW);
      plan.forEach((g, i) => { const a = G[g.g][side]; const w = ws[i]; if (!w) return; const tg = a || REST[side]; x += tg.x * w; y += tg.y * w; roll += (tg.r || 0) * w; tg.f.forEach((v, k) => (fin[k] += v * w)); });
      p[side + 'x'] = x / tot * (tot > 1 ? 1 : 1) + (side === 'l' ? -1 : 1) * Math.sin(t * 0.8) * 2; p[side + 'y'] = y / tot + Math.sin(t * 1.1 + (side === 'l' ? 0 : 2)) * 2; p[side + 'r'] = roll; p[side + 'f'] = fin.map((v) => v / tot);
    }
    let brow = 0.1, smile = 0.28, tilt = 0, turn = 0, gx = 0, gy = -0.03; // default: talk to the camera
    plan.forEach((g, i) => { const w = ws[i], d = G[g.g]; if (!w) return; brow += (d.brow - 0.1) * w; smile += (d.smile - 0.28) * w; tilt += d.head.tilt * w; turn += d.head.turn * w; gx += d.gaze[0] * w; gy += d.gaze[1] * w; });
    sp.brow.step(brow, dt); sp.smile.step(smile, dt); sp.tilt.step(tilt + Math.sin(t * 0.7) * 0.01, dt); sp.turn.step(turn, dt);
    if (nodAt.has(f)) sp.nod.v += 1.0; sp.nod.step(0, dt); sp.gx.step(gx + Math.sin(t * 0.6) * 0.04, dt); sp.gy.step(gy + Math.sin(t * 0.45) * 0.03, dt);
    // mouth: phoneme at (t + 1 frame) -> target shape; first-order smoothing ~30 ms; loudness only scales the opening
    const v = visAt(ph, t + 0.035) || [0, 0.1, 0]; const gain = 0.35 + 0.65 * clamp((env.open[Math.min(f + 1, env.open.length - 1)] ?? 0) * 1.3); const k = 1 - Math.exp(-dt / 0.03);
    mouth.o += (v[0] * (v[0] > 0.2 ? gain : 1) - mouth.o) * k; mouth.w += (v[1] - mouth.w) * k; mouth.t += (v[2] - mouth.t) * k;
    if (f === blinkAt) { blink = 0; blinkAt = f + 70 + Math.floor(R() * 90); } let bl = 0; if (blink >= 0) { bl = Math.sin((blink / 6) * Math.PI); blink++; if (blink > 6) blink = -1; }
    frames.push({ ...p, tilt: sp.tilt.x, turn: sp.turn.x, nod: sp.nod.x, brow: sp.brow.x, smile: sp.smile.x, gx: sp.gx.x, gy: sp.gy.x, lean: 0, lift: 0, mo: mouth.o, mw: mouth.w, mt: mouth.t, blink: bl, breathe: Math.sin(t * 1.6) * 0.008, sway: Math.sin(t * 0.9) * 4 });
  }
  return { plan, frames, draw: (ctx, f, th) => drawHost(ctx, frames[Math.min(f, frames.length - 1)], look, tl.L.host, th) };
}

// ---- drawing ---------------------------------------------------------------------------------------------------------------------------------
function capsule(ctx, a, b, w) { ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
function limb(ctx, pts, ws, look) { for (const pass of [0, 1]) { ctx.strokeStyle = pass ? look.top : OUT; for (let i = 0; i < pts.length - 1; i++) capsule(ctx, pts[i], pts[i + 1], ws[i] + (pass ? 0 : 12)); } }
function hand(ctx, look, f, mirror) {
  ctx.save(); if (mirror) ctx.scale(-1, 1);
  const parts = [['palm']]; const bx = [-33, -11, 11, 33], len = [74, 86, 80, 62]; const spread = f.slice(1).reduce((a, b) => a + b, 0) / 4;
  bx.forEach((x, i) => { const e = f[i + 1]; parts.push(['finger', x, -88, lerp(14, len[i], e), (i - 1.5) * 0.09 * spread, e]); }); parts.push(['thumb', f[0]]);
  for (const pass of [0, 1]) {
    const ow = pass ? 0 : 11; ctx.fillStyle = pass ? look.skin : OUT; ctx.strokeStyle = pass ? look.skin : OUT; ctx.lineCap = 'round';
    for (const p of parts) {
      if (p[0] === 'palm') { rr(ctx, -48 - ow / 2, -104 - ow / 2, 96 + ow, 104 + ow, 34); ctx.fill(); }
      else if (p[0] === 'finger') { const [, x, y, L, ang, e] = p; ctx.lineWidth = 26 + ow; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ang) * L, y - Math.cos(ang) * L); ctx.stroke(); if (e < 0.5) { ctx.beginPath(); ctx.arc(x, y - 4, 13 + ow / 2, 0, 7); ctx.fill(); } }
      else { const e = p[1], up = f.slice(1).reduce((x, y) => x + y, 0) < 1; const L = lerp(26, 70, e); const dx = up ? -0.3 : -1, dy = up ? -1 : -0.55; const n = Math.hypot(dx, dy); ctx.lineWidth = 28 + ow; ctx.beginPath(); ctx.moveTo(-40, -36); ctx.lineTo(e < 0.5 ? -40 + 22 * (1 - e) : -40 + (dx / n) * L, e < 0.5 ? -50 : -36 + (dy / n) * L); ctx.stroke(); }
    }
  }
  ctx.strokeStyle = look.shade; ctx.lineWidth = 3; ctx.lineCap = 'round';
  bx.forEach((x, i) => { if (f[i + 1] < 0.5) { ctx.beginPath(); ctx.moveTo(x - 9, -78); ctx.lineTo(x + 9, -78); ctx.stroke(); } });
  ctx.restore();
}
function arm(ctx, side, look, p) {
  const { s, e, w } = ik(side, p[side + 'x'], p[side + 'y']); limb(ctx, [s, e, w], [92, 80], look);
  const ang = Math.atan2(w[1] - e[1], w[0] - e[0]) + Math.PI / 2;
  ctx.save(); ctx.translate(...w); ctx.rotate(ang * 0.6 + p[side + 'r']);
  ctx.fillStyle = look.topShade; rr(ctx, -46, -16, 92, 34, 12); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; rr(ctx, -46, -16, 92, 34, 12); ctx.stroke();
  hand(ctx, look, p[side + 'f'].map((v) => clamp(v, 0, 1)), side === 'r'); ctx.restore();
}
function face(ctx, look, p) {
  const fx = p.turn * 16;
  ctx.fillStyle = look.skin; ctx.strokeStyle = OUT; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 106, 0, 22, 30, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, -136); ctx.bezierCurveTo(86, -136, 112, -70, 108, -8); ctx.bezierCurveTo(104, 62, 62, 128, 0, 130); ctx.bezierCurveTo(-62, 128, -104, 62, -108, -8); ctx.bezierCurveTo(-112, -70, -86, -136, 0, -136); ctx.closePath();
  ctx.fillStyle = look.skin; ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.fillStyle = look.shade; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(70, 30, 70, 150, 0.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
  if (look.beard) { ctx.fillStyle = look.beard; ctx.beginPath(); ctx.moveTo(-104, 0); ctx.bezierCurveTo(-110, 70, -64, 132, 0, 132); ctx.bezierCurveTo(64, 132, 110, 70, 104, 0); ctx.bezierCurveTo(96, 34, 70, 44, 52, 52); ctx.bezierCurveTo(30, 40, -30, 40, -52, 52); ctx.bezierCurveTo(-70, 44, -96, 34, -104, 0); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#E8756B'; ctx.globalAlpha = 0.16; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 62 + fx, 38, 22, 14, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  ctx.strokeStyle = look.shade; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx - 6, 4); ctx.quadraticCurveTo(fx + 12, 30, fx - 8, 32); ctx.stroke();
  const bl = p.blink; for (const s of [-1, 1]) {
    const ex = s * 42 + fx, ey = -22; const ry = 24 * (1 - bl * 0.92); ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(ex, ey, 19, ry * 0.88, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (bl < 0.8) { ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 19, ry * 0.88, 0, 0, 7); ctx.clip(); ctx.fillStyle = look.eye; ctx.beginPath(); ctx.arc(ex + p.gx * 8, ey + p.gy * 7, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex + p.gx * 9, ey + p.gy * 8, 6.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + p.gx * 8 + 4, ey + p.gy * 7 - 5, 3.6, 0, 7); ctx.fill(); ctx.restore(); }
    const by = -68 - p.brow * 14, fr = Math.max(0, -p.brow), up = Math.max(0, p.brow); ctx.strokeStyle = look.beard || look.hair; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - s * 24, by - up * 5 + fr * 16); ctx.quadraticCurveTo(ex, by - 8, ex + s * 24, by + fr * -4 + up * 2); ctx.stroke();
  }
  if (look.glasses) { ctx.strokeStyle = look.glasses; ctx.lineWidth = 7; for (const s of [-1, 1]) { rr(ctx, s * 42 + fx - 36, -52, 72, 62, 22); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(fx - 6, -30); ctx.lineTo(fx + 6, -30); ctx.stroke(); }
  // mouth from visemes: mo = jaw opening, mw = -1 round .. +1 spread, mt = teeth showing
  const open = clamp(p.mo), w = 60 + p.mw * 26 + p.smile * 14, cy = 80, sm = p.smile * 14, mx = fx; ctx.lineJoin = 'round';
  if (look.beard && open > 0.08) { ctx.save(); ctx.fillStyle = look.skin; ctx.strokeStyle = look.shade; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(mx, cy + 6 + open * 8, 38 + open * 22 + Math.max(0, p.mw) * 8, 16 + open * 30, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); } // the beard is cut away around the mouth so the lips read
  if (open < 0.05) {
    if (p.mt > 0.5) { ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; rr(ctx, mx - w * 0.38, cy - 10, w * 0.76, 16, 6); ctx.fill(); ctx.stroke(); ctx.strokeStyle = look.lip; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mx - w * 0.4, cy + 10); ctx.quadraticCurveTo(mx, cy + 16, mx + w * 0.4, cy + 10); ctx.stroke(); }
    else { ctx.strokeStyle = look.beard ? '#d7a38a' : look.lip; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx - w / 2, cy - sm * 0.6); ctx.quadraticCurveTo(mx, cy + 5 + sm * 0.6, mx + w / 2, cy - sm * 0.6); ctx.stroke(); }
  } else {
    const hgt = 8 + open * 60, rw = p.mw < -0.3 ? w * 0.82 : w; ctx.beginPath(); ctx.moveTo(mx - rw / 2, cy - sm * 0.5); ctx.quadraticCurveTo(mx, cy - 8 - open * 4, mx + rw / 2, cy - sm * 0.5); ctx.quadraticCurveTo(mx + rw / 2 * (p.mw < -0.3 ? 1.05 : 0.7), cy + hgt + 8, mx, cy + hgt + 10); ctx.quadraticCurveTo(mx - rw / 2 * (p.mw < -0.3 ? 1.05 : 0.7), cy + hgt + 8, mx - rw / 2, cy - sm * 0.5); ctx.closePath();
    ctx.fillStyle = '#5A1C1C'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - rw / 2, cy - 14, rw, 8 + open * 14 + p.mt * 8); ctx.fillStyle = '#C8605E'; ctx.beginPath(); ctx.ellipse(mx, cy + hgt + 12, rw * 0.32, 14 + open * 8, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
  }
}
function hair(ctx, look, front) {
  ctx.fillStyle = look.hair; ctx.strokeStyle = OUT; ctx.lineWidth = 6;
  if (look.hairStyle === 'curly') {
    if (!front) { for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; ctx.beginPath(); ctx.arc(Math.cos(a) * 118, -10 + Math.sin(a) * 134, 46, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(0, -30, 118, 120, 0, 0, 7); ctx.fill(); }
    else { for (let i = 0; i < 9; i++) { const a = Math.PI * 1.08 + (i / 8) * Math.PI * 0.84; ctx.beginPath(); ctx.arc(Math.cos(a) * 96, -34 + Math.sin(a) * 100, 40, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.moveTo(-108, -50); ctx.quadraticCurveTo(0, -150, 108, -50); ctx.lineTo(108, -92); ctx.quadraticCurveTo(0, -190, -108, -92); ctx.fill(); }
  } else {
    if (!front) { ctx.beginPath(); ctx.arc(54, -170, 56, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -30, 120, 140, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-112, -20); ctx.bezierCurveTo(-118, -150, 80, -170, 112, -40); ctx.bezierCurveTo(60, -100, -10, -96, -50, -62); ctx.bezierCurveTo(-76, -50, -96, -30, -112, -20); ctx.fill(); }
  }
}
function drawHost(ctx, p, look, H, th) {
  if (th.name === 'black') look = { ...look, top: '#4A5573', topShade: '#363F58' };
  ctx.save(); ctx.translate(H.x + p.sway * 0.4, H.y); ctx.scale(H.scale, H.scale * (1 + p.breathe));
  const nodY = p.nod * 22, tilt = p.tilt;
  ctx.fillStyle = look.topShade; ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, -338, 128, 52, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-300, 0); ctx.lineTo(-262, -230); ctx.bezierCurveTo(-250, -300, -150, -332, -62, -340); ctx.lineTo(62, -340); ctx.bezierCurveTo(150, -332, 250, -300, 262, -230); ctx.lineTo(300, 0); ctx.closePath();
  const g = ctx.createLinearGradient(0, -340, 0, 0); g.addColorStop(0, look.top); g.addColorStop(1, look.topShade); ctx.fillStyle = g; ctx.fill(); ctx.stroke();
  ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(-118, -170, 20, 0, 7); ctx.fill();
  ctx.fillStyle = look.shade; ctx.beginPath(); ctx.roundRect(-40, -392, 80, 70, 16); ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = look.top; ctx.beginPath(); ctx.moveTo(-96, -346); ctx.quadraticCurveTo(0, -270, 96, -346); ctx.quadraticCurveTo(0, -312, -96, -346); ctx.fill(); ctx.stroke();
  for (const s of [-1, 1]) { ctx.strokeStyle = '#EDE9E0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s * 34, -312); ctx.lineTo(s * 38, -200); ctx.stroke(); }
  ctx.save(); ctx.translate(p.turn * 6, -482 + nodY); ctx.rotate(tilt + p.nod * 0.05); hair(ctx, look, false); face(ctx, look, p); hair(ctx, look, true); ctx.restore();
  arm(ctx, 'l', look, p); arm(ctx, 'r', look, p);
  ctx.restore();
}
