// A rigged vector host. Not swapped sprites: every joint is a damped spring, arms are two-bone IK to a wrist target,
// each hand has 5 independent finger extensions, the mouth follows the voice envelope, blinks and brow/head motion
// follow the sentence. Gestures are chosen from the words (autoCues) and can be overridden per scene in the storyboard.
import { clamp, lerp, rng, rr } from './core.mjs';

export const LOOKS = {
  kai:  { skin: '#D8A06E', shade: '#BE8452', hair: '#1D1815', hairStyle: 'curly', beard: '#2B211B', glasses: false, top: '#272B35', topShade: '#1B1E26', eye: '#2A1C13', lip: '#A5593F' },
  mira: { skin: '#EFC3A0', shade: '#D9A47F', hair: '#5B2D1E', hairStyle: 'bun', beard: null, glasses: '#1d1d22', top: '#E7633C', topShade: '#C94F2B', eye: '#3B2418', lip: '#C2584A' },
};
const OUT = '#17120F';

// ---- gestures: wrist targets (local px, origin = torso bottom centre, y up is negative), fingers [thumb,index,mid,ring,pinky] -----------
const OPEN = [0.9, 1, 1, 1, 1], FIST = [0, 0, 0, 0, 0], PT = [0.25, 1, 0, 0, 0], THUMB = [1, 0, 0, 0, 0];
const N = (n) => [n === 5 ? 1 : 0.1, ...[0, 1, 2, 3].map((i) => (i < Math.min(n, 4) ? 1 : 0))];
const CURL = [0.2, 0.3, 0.3, 0.3, 0.3];
const REST = { l: { x: -225, y: 110, f: CURL, r: 0 }, r: { x: 225, y: 110, f: CURL, r: 0 } }; // arms hang at the sides, hands below the frame edge
const G = {
  rest:     { ...REST, head: { tilt: 0, nod: 0, turn: 0 }, brow: 0, smile: 0.25, gaze: [-0.35, -0.2] },
  explain:  { l: { x: -285, y: -215, f: OPEN, r: 0.5 }, r: { x: 285, y: -230, f: OPEN, r: -0.5 }, head: { tilt: 0.03, nod: 0, turn: -0.2 }, brow: 0.2, smile: 0.4, gaze: [-0.3, -0.15] },
  explainL: { l: { x: -300, y: -320, f: OPEN, r: 0.45 }, r: REST.r, head: { tilt: -0.04, nod: 0, turn: -0.2 }, brow: 0.15, smile: 0.35, gaze: [-0.4, -0.2] },
  explainR: { r: { x: 305, y: -330, f: OPEN, r: -0.45 }, l: REST.l, head: { tilt: 0.05, nod: 0, turn: -0.1 }, brow: 0.15, smile: 0.35, gaze: [-0.2, -0.1] },
  present:  { l: { x: -310, y: -190, f: [0.7, 1, 1, 1, 1], r: 1.0 }, r: { x: 310, y: -190, f: [0.7, 1, 1, 1, 1], r: -1.0 }, head: { tilt: 0, nod: 0.02, turn: 0 }, brow: 0.3, smile: 0.55, gaze: [0, 0] },
  point:    { l: { x: -400, y: -660, f: PT, r: -0.55 }, r: REST.r, head: { tilt: -0.05, nod: 0, turn: -0.4 }, brow: 0.25, smile: 0.35, gaze: [-0.9, -0.5] },
  pointL:   { l: { x: -330, y: -700, f: PT, r: -0.4 }, r: REST.r, head: { tilt: -0.05, nod: 0, turn: -0.4 }, brow: 0.25, smile: 0.35, gaze: [-0.9, -0.5] },
  count1:   { r: { x: 250, y: -610, f: N(1), r: 0.05 }, l: REST.l, head: { tilt: 0.05, nod: 0, turn: 0 }, brow: 0.35, smile: 0.35, gaze: [0.1, -0.2] },
  count2:   { r: { x: 250, y: -610, f: N(2), r: 0.05 }, l: REST.l, head: { tilt: 0.05, nod: 0, turn: 0 }, brow: 0.35, smile: 0.35, gaze: [0.1, -0.2] },
  count3:   { r: { x: 250, y: -610, f: N(3), r: 0.05 }, l: REST.l, head: { tilt: 0.05, nod: 0, turn: 0 }, brow: 0.35, smile: 0.35, gaze: [0.1, -0.2] },
  count4:   { r: { x: 250, y: -610, f: N(4), r: 0.05 }, l: REST.l, head: { tilt: 0.05, nod: 0, turn: 0 }, brow: 0.35, smile: 0.35, gaze: [0.1, -0.2] },
  count5:   { r: { x: 250, y: -610, f: N(5), r: 0.05 }, l: REST.l, head: { tilt: 0.05, nod: 0, turn: 0 }, brow: 0.35, smile: 0.35, gaze: [0.1, -0.2] },
  shrug:    { l: { x: -330, y: -400, f: OPEN, r: -0.9 }, r: { x: 330, y: -400, f: OPEN, r: 0.9 }, head: { tilt: 0.1, nod: 0, turn: 0 }, brow: 0.7, smile: 0.1, gaze: [0, -0.1], lift: 14 },
  think:    { r: { x: 300, y: -470, f: OPEN, r: 0.75 }, l: REST.l, head: { tilt: -0.12, nod: 0.02, turn: -0.3 }, brow: -0.15, smile: 0.0, gaze: [-0.7, -0.8] },
  wow:      { l: { x: -260, y: -590, f: OPEN, r: -0.35 }, r: { x: 260, y: -590, f: OPEN, r: 0.35 }, head: { tilt: 0, nod: -0.04, turn: 0 }, brow: 1, smile: 0.7, gaze: [0, -0.1], lean: -10 },
  thumbs:   { r: { x: 270, y: -500, f: THUMB, r: 0.1 }, l: REST.l, head: { tilt: 0.06, nod: 0.02, turn: 0 }, brow: 0.5, smile: 0.9, gaze: [0, 0] },
  stop:     { r: { x: 215, y: -560, f: OPEN, r: 0.02 }, l: REST.l, head: { tilt: -0.04, nod: 0.03, turn: 0 }, brow: -0.35, smile: -0.1, gaze: [0, 0] },
  balance:  { l: { x: -300, y: -340, f: OPEN, r: 0.9 }, r: { x: 300, y: -200, f: OPEN, r: -0.9 }, head: { tilt: -0.05, nod: 0, turn: 0 }, brow: 0.2, smile: 0.2, gaze: [0, -0.1] },
};

// ---- gesture director: words -> cues [{t, g}] ---------------------------------------------------------------------
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, first: 1, second: 2, third: 3, fourth: 4 };
const RULES = [
  [/^(free|apache|license|licensed|open|source|star|stars)$/, 'thumbs'],
  [/^(but|however|warning|careful|alpha|early|never|only|caveat)$/, 'stop'],
  [/^(how|why|what|really|imagine|wonder)$/, 'think'],
  [/^(insane|crazy|wow|viral|thousand|million|fast|days|per)$/, 'wow'],
  [/^(this|here|look|repo|card|check|compares|compare)$/, 'point'],
  [/^(you|your|try|tell|follow|comment)$/, 'present'],
  [/^(or|versus|while|instead|both)$/, 'balance'],
  [/^(maybe|might|if|whether)$/, 'shrug'],
];
export function autoCues(scenes) {
  const cues = []; const cycle = ['explain', 'explainR', 'present', 'explainL', 'balance']; let ci = 0;
  const push = (t, g, pr) => { const l = cues[cues.length - 1]; if (l && t - l.t < 0.6) { if (pr > l.pr && g !== l.g) { l.g = g; l.pr = pr; } return; } if (l && l.g === g) return; cues.push({ t: +t.toFixed(2), g, pr }); };
  scenes.forEach((s) => {
    const manual = new Map((s.host || []).map(([w, g]) => [w.toLowerCase(), g]));
    const w0 = s.words[0].w.toLowerCase().replace(/[^a-z]/g, '');
    if (manual.has('start')) push(s.t0, manual.get('start'), 3); else if (NUMW[w0] && /^(one|two|three|four|five)$/.test(w0)) push(s.t0, 'count' + NUMW[w0], 3); else push(s.t0, s.say.includes('?') ? 'think' : cycle[ci++ % cycle.length], 1);
    s.words.forEach((w) => {
      const k = w.w.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (manual.has(k)) return push(w.t0, manual.get(k), 3);
      for (const [re, g] of RULES) if (re.test(k)) return push(w.t0, g, 2);
    });
    for (let t = s.t0 + 1.3; t < s.t1 - 0.5; t += 1.3) { const near = cues.some((c) => Math.abs(c.t - t) < 0.9); if (!near) push(t, cycle[ci++ % cycle.length], 1); }
  });
  return cues;
}

// ---- spring state --------------------------------------------------------------------------------------------------
class Spring { constructor(x, k = 120, z = 0.78) { this.x = x; this.v = 0; this.k = k; this.c = 2 * Math.sqrt(k) * z; }
  step(target, dt) { const a = this.k * (target - this.x) - this.c * this.v; this.v += a * dt; this.x += this.v * dt; return this.x; } }

const L1 = 215, L2 = 205, SH = { l: [-190, -300], r: [190, -300] };
function ik(side, wx, wy) {
  const [sx, sy] = SH[side]; let dx = wx - sx, dy = wy - sy; let d = Math.hypot(dx, dy); const reach = L1 + L2 - 2; if (d > reach) { dx *= reach / d; dy *= reach / d; d = reach; } d = Math.max(d, 60);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d); const h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); const ux = dx / d, uy = dy / d;
  const cands = [[sx + ux * a - uy * h, sy + uy * a + ux * h], [sx + ux * a + uy * h, sy + uy * a - ux * h]]; // choose the elbow that sits lower and outward
  const out = side === 'l' ? -1 : 1; cands.sort((p, q) => (out * q[0] + 0.5 * q[1]) - (out * p[0] + 0.5 * p[1]));
  return { s: [sx, sy], e: cands[0], w: [sx + dx, sy + dy] };
}

export function buildHost(sb, tl, timing, FPS) {
  const look = LOOKS[sb.hostLook || 'kai']; const total = Math.ceil(tl.duration * FPS) + 14; const dt = 1 / FPS; const R = rng(7);
  const cues = (sb.hostCues || autoCues(tl.scenes)).slice().sort((a, b) => a.t - b.t);
  const key = tl.scenes.flatMap((s) => s.words.filter((w) => w.key || /\d/.test(w.w)).map((w) => w.t0));
  const keyAll = tl.scenes.flatMap((s) => s.chunks.flatMap((c) => c.words.filter((w) => w.key).map((w) => w.t0)));
  const nods = [...new Set([...key, ...keyAll])].map((t) => Math.round(t * FPS));
  const env = timing.env; const sp = {};
  const mk = (n, v, k, z) => (sp[n] = new Spring(v, k, z));
  mk('lx', REST.l.x, 110); mk('ly', REST.l.y, 110); mk('rx', REST.r.x, 110); mk('ry', REST.r.y, 110);
  for (let i = 0; i < 5; i++) { mk('lf' + i, 0.2, 200, 0.9); mk('rf' + i, 0.2, 200, 0.9); }
  mk('lr', 0, 120); mk('rr', 0, 120); mk('tilt', 0, 70); mk('nod', 0, 160, 0.5); mk('turn', 0, 70); mk('brow', 0, 200, 0.6); mk('smile', 0.25, 120); mk('gx', -0.3, 90, 0.9); mk('gy', -0.2, 90, 0.9); mk('lean', 0, 60); mk('lift', 0, 100);
  const frames = []; let gi = -1; let mouth = 0, wide = 0.5; let blinkAt = 40, blink = -1; let sway = 0;
  for (let f = 0; f < total; f++) {
    const t = f * dt; while (gi + 1 < cues.length && cues[gi + 1].t <= t) gi++;
    const g = G[(gi >= 0 && cues[gi].g) || 'rest'] || G.rest; const L = g.l || REST.l, Rr = g.r || REST.r;
    const sinceCue = gi >= 0 ? t - cues[gi].t : 9; const tw = Math.sin(t * 2.3) * 4; // tiny hand drift keeps held gestures alive
    const beat = (env.open[f] ?? 0) * -26, held = (L === REST.l ? 0 : 1), heldR = (Rr === REST.r ? 0 : 1);
    sp.lx.step(L.x + tw * held, dt); sp.ly.step(L.y + (Math.cos(t * 1.9) * 5 + beat) * held, dt); sp.rx.step(Rr.x - tw * heldR, dt); sp.ry.step(Rr.y + (Math.sin(t * 2.1) * 5 + beat) * heldR, dt);
    for (let i = 0; i < 5; i++) { sp['lf' + i].step(L.f[i], dt); sp['rf' + i].step(Rr.f[i], dt); }
    sp.lr.step(L.r, dt); sp.rr.step(Rr.r, dt);
    const h = g.head; sp.tilt.step(h.tilt + Math.sin(t * 0.9) * 0.012, dt); sp.turn.step(h.turn, dt);
    if (nods.includes(f)) sp.nod.v += 3.2; sp.nod.step(h.nod, dt);
    sp.brow.step(g.brow + (nods.includes(f) ? 0.15 : 0), dt); sp.smile.step(g.smile, dt);
    const spk = env.open[f] > 0.04; const lookCam = (t < 1.2 || t > timing.duration - 3.5) ? 1 : 0;
    sp.gx.step(lookCam ? 0 : g.gaze[0] + Math.sin(t * 0.7) * 0.08, dt); sp.gy.step(lookCam ? 0 : g.gaze[1] + Math.sin(t * 0.5 + 1) * 0.06, dt);
    sp.lean.step(g.lean || 0, dt); sp.lift.step(g.lift || 0, dt);
    // mouth: fast attack, slower release; wide/round from spectral centroid
    const eo = Math.pow(env.open[f] ?? 0, 0.8); mouth += (eo - mouth) * (eo > mouth ? 0.7 : 0.35); wide += ((env.wide[f] ?? 0.5) - wide) * 0.4;
    if (f === blinkAt) { blink = 0; blinkAt = f + 70 + Math.floor(R() * 90); } let bl = 0; if (blink >= 0) { bl = Math.sin((blink / 6) * Math.PI); blink++; if (blink > 6) blink = -1; }
    sway = Math.sin(t * 1.1) * 5;
    frames.push({ ...Object.fromEntries(Object.entries(sp).map(([k, s]) => [k, s.x])), mouth, wide, blink: bl, breathe: Math.sin(t * 1.6) * 0.008, sway, spk, sinceCue });
  }
  return { cues, draw: (ctx, f, th) => drawHost(ctx, frames[Math.min(f, frames.length - 1)], look, tl.L.host, th) };
}

// ---- drawing --------------------------------------------------------------------------------------------------------
function capsule(ctx, a, b, w) { ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
function limb(ctx, pts, ws, look) {
  for (const pass of [0, 1]) { ctx.strokeStyle = pass ? look.top : OUT; for (let i = 0; i < pts.length - 1; i++) capsule(ctx, pts[i], pts[i + 1], ws[i] + (pass ? 0 : 12)); }
}
function hand(ctx, look, f, mirror) {
  ctx.save(); if (mirror) ctx.scale(-1, 1);
  const parts = []; // [kind,args]
  parts.push(['palm']);
  const bx = [-33, -11, 11, 33], len = [74, 86, 80, 62]; const spread = f.slice(1).reduce((a, b) => a + b, 0) / 4;
  bx.forEach((x, i) => { const e = f[i + 1]; const L = lerp(14, len[i], e); const ang = (i - 1.5) * 0.09 * spread; parts.push(['finger', x, -88, L, ang, e]); });
  const te = f[0]; parts.push(['thumb', te]);
  for (const pass of [0, 1]) {
    const ow = pass ? 0 : 11; ctx.fillStyle = pass ? look.skin : OUT; ctx.strokeStyle = pass ? look.skin : OUT; ctx.lineCap = 'round';
    for (const p of parts) {
      if (p[0] === 'palm') { rr(ctx, -48 - ow / 2, -104 - ow / 2, 96 + ow, 104 + ow, 34); ctx.fill(); }
      else if (p[0] === 'finger') { const [, x, y, L, ang, e] = p; ctx.lineWidth = 26 + ow; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ang) * L, y - Math.cos(ang) * L); ctx.stroke(); if (e < 0.5) { ctx.beginPath(); ctx.arc(x, y - 4, 13 + ow / 2, 0, 7); ctx.fill(); } }
      else { const e = p[1], up = f.slice(1).reduce((x, y) => x + y, 0) < 1; const L = lerp(26, 70, e); const dx = up ? -0.3 : -1, dy = up ? -1 : -0.55; const n = Math.hypot(dx, dy); ctx.lineWidth = 28 + ow; ctx.beginPath(); ctx.moveTo(-40, -36); ctx.lineTo(e < 0.5 ? -40 + 22 * (1 - e) : -40 + (dx / n) * L, e < 0.5 ? -50 : -36 + (dy / n) * L); ctx.stroke(); }
    }
  }
  // finger creases for curled fingers
  ctx.strokeStyle = look.shade; ctx.lineWidth = 3; ctx.lineCap = 'round';
  bx.forEach((x, i) => { if (f[i + 1] < 0.5) { ctx.beginPath(); ctx.moveTo(x - 9, -78); ctx.lineTo(x + 9, -78); ctx.stroke(); } });
  ctx.restore();
}
function arm(ctx, side, F, look, p) {
  const k = side === 'l' ? 'l' : 'r'; const wx = p[k + 'x'], wy = p[k + 'y'] + p.lift * -0.0; const { s, e, w } = ik(side, wx, wy);
  limb(ctx, [s, e, w], [92, 80], look);
  const ang = Math.atan2(w[1] - e[1], w[0] - e[0]) + Math.PI / 2; // 0 = pointing up
  ctx.save(); ctx.translate(...w); ctx.rotate(ang * 0.6 + p[k + 'r'] * (side === 'l' ? 1 : 1)); // hand follows the forearm, partly, plus gesture roll
  ctx.fillStyle = look.topShade; rr(ctx, -46, -16, 92, 34, 12); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; rr(ctx, -46, -16, 92, 34, 12); ctx.stroke();
  hand(ctx, look, [0, 1, 2, 3, 4].map((i) => clamp(p[k + 'f' + i], 0, 1)), side === 'r');
  ctx.restore();
}
function face(ctx, look, p, th) {
  // head origin = centre of face. features first, outline after.
  const fx = p.turn * 16, fy = 0;
  // ears
  ctx.fillStyle = look.skin; ctx.strokeStyle = OUT; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 106, 0, 22, 30, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  // head
  ctx.beginPath(); ctx.moveTo(0, -136); ctx.bezierCurveTo(86, -136, 112, -70, 108, -8); ctx.bezierCurveTo(104, 62, 62, 128, 0, 130); ctx.bezierCurveTo(-62, 128, -104, 62, -108, -8); ctx.bezierCurveTo(-112, -70, -86, -136, 0, -136); ctx.closePath();
  ctx.fillStyle = look.skin; ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.fillStyle = look.shade; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(70, 30, 70, 150, 0.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
  // beard
  if (look.beard) { ctx.fillStyle = look.beard; ctx.beginPath(); ctx.moveTo(-104, 0); ctx.bezierCurveTo(-110, 70, -64, 132, 0, 132); ctx.bezierCurveTo(64, 132, 110, 70, 104, 0); ctx.bezierCurveTo(96, 34, 70, 44, 52, 52); ctx.bezierCurveTo(30, 40, -30, 40, -52, 52); ctx.bezierCurveTo(-70, 44, -96, 34, -104, 0); ctx.fill(); ctx.stroke(); }
  // cheeks, nose
  ctx.fillStyle = '#E8756B'; ctx.globalAlpha = 0.16; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 62 + fx, 38, 22, 14, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  ctx.strokeStyle = look.shade; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx - 6, 4); ctx.quadraticCurveTo(fx + 12, 30, fx - 8, 32); ctx.stroke();
  // eyes
  const bl = p.blink; for (const s of [-1, 1]) {
    const ex = s * 42 + fx, ey = -22; const ry = 24 * (1 - bl * 0.92); ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(ex, ey, 19, ry * 0.88, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (bl < 0.8) { ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 19, ry * 0.88, 0, 0, 7); ctx.clip(); ctx.fillStyle = look.eye; ctx.beginPath(); ctx.arc(ex + p.gx * 8, ey + p.gy * 7, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ex + p.gx * 11, ey + p.gy * 9, 6.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + p.gx * 10 + 4, ey + p.gy * 8 - 5, 3.6, 0, 7); ctx.fill(); ctx.restore(); }
    // brow: raise with p.brow; furrow (inner end down) when negative
    const by = -68 - p.brow * 14, fr = Math.max(0, -p.brow), up = Math.max(0, p.brow); ctx.strokeStyle = look.beard || look.hair; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - s * 24, by - up * 5 + fr * 16); ctx.quadraticCurveTo(ex, by - 8, ex + s * 24, by + fr * -4 + up * 2); ctx.stroke();
  }
  if (look.glasses) { ctx.strokeStyle = look.glasses; ctx.lineWidth = 7; for (const s of [-1, 1]) { rr(ctx, s * 42 + fx - 36, -52, 72, 62, 22); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(fx - 6, -30); ctx.lineTo(fx + 6, -30); ctx.stroke(); }
  // mouth
  const open = clamp(p.mouth * 1.25), w = 56 + (p.wide - 0.45) * 38 * open + p.smile * 12, cy = 78, sm = p.smile * 15; const mx = fx;
  ctx.lineJoin = 'round';
  if (open < 0.06) { ctx.strokeStyle = look.beard ? '#d7a38a' : look.lip; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx - w / 2, cy - sm * 0.6); ctx.quadraticCurveTo(mx, cy + 6 + sm * 0.6, mx + w / 2, cy - sm * 0.6); ctx.stroke(); }
  else {
    const hgt = 10 + open * 46; ctx.beginPath(); ctx.moveTo(mx - w / 2, cy - sm * 0.5); ctx.quadraticCurveTo(mx, cy - 8 - open * 4, mx + w / 2, cy - sm * 0.5); ctx.quadraticCurveTo(mx + w / 2 * 0.7, cy + hgt + 8, mx, cy + hgt + 10); ctx.quadraticCurveTo(mx - w / 2 * 0.7, cy + hgt + 8, mx - w / 2, cy - sm * 0.5); ctx.closePath();
    ctx.fillStyle = '#5A1C1C'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - w / 2, cy - 14, w, 14 + open * 8); ctx.fillStyle = '#C8605E'; ctx.beginPath(); ctx.ellipse(mx, cy + hgt + 12, w * 0.32, 16 + open * 8, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
  }
}
function hair(ctx, look, front) {
  ctx.fillStyle = look.hair; ctx.strokeStyle = OUT; ctx.lineWidth = 6;
  if (look.hairStyle === 'curly') {
    if (!front) { for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; ctx.beginPath(); ctx.arc(Math.cos(a) * 118, -10 + Math.sin(a) * 134, 46, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(0, -30, 118, 120, 0, 0, 7); ctx.fill(); }
    else { for (let i = 0; i < 9; i++) { const a = Math.PI * 1.08 + (i / 8) * Math.PI * 0.84; ctx.beginPath(); ctx.arc(Math.cos(a) * 96, -34 + Math.sin(a) * 100, 40, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.moveTo(-108, -50); ctx.quadraticCurveTo(0, -150, 108, -50); ctx.lineTo(108, -92); ctx.quadraticCurveTo(0, -190, -108, -92); ctx.fill(); }
  } else { // bun + side fringe
    if (!front) { ctx.beginPath(); ctx.arc(54, -170, 56, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -30, 120, 140, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-112, -20); ctx.bezierCurveTo(-118, -150, 80, -170, 112, -40); ctx.bezierCurveTo(60, -100, -10, -96, -50, -62); ctx.bezierCurveTo(-76, -50, -96, -30, -112, -20); ctx.fill(); }
  }
}
function drawHost(ctx, p, look, H, th) {
  if (th.name === 'black') look = { ...look, top: '#4A5573', topShade: '#363F58', skin: look.skin };
  ctx.save(); ctx.translate(H.x + p.sway * 0.4 + p.lean, H.y); ctx.scale(H.scale, H.scale * (1 + p.breathe));
  // back hair / hood
  const nodY = p.nod * 22, tilt = p.tilt; const neck = [0, -352 + p.lift * -0.0];
  // torso
  ctx.fillStyle = look.topShade; ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, -338, 128, 52, 0, 0, 7); ctx.fill(); ctx.stroke(); // hood behind neck
  const lift = p.lift; ctx.beginPath(); ctx.moveTo(-300, 0); ctx.lineTo(-262, -230); ctx.bezierCurveTo(-250, -300 - lift, -150, -332 - lift, -62, -340 - lift); ctx.lineTo(62, -340 - lift); ctx.bezierCurveTo(150, -332 - lift, 250, -300 - lift, 262, -230); ctx.lineTo(300, 0); ctx.closePath();
  const g = ctx.createLinearGradient(0, -340, 0, 0); g.addColorStop(0, look.top); g.addColorStop(1, look.topShade); ctx.fillStyle = g; ctx.fill(); ctx.stroke();
  ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(-118, -170, 20, 0, 7); ctx.fill(); // chest mark = the one accent
  // neck + collar
  ctx.fillStyle = look.shade; ctx.beginPath(); ctx.roundRect(-40, -392, 80, 70, 16); ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = look.top; ctx.beginPath(); ctx.moveTo(-96, -346 - lift); ctx.quadraticCurveTo(0, -270, 96, -346 - lift); ctx.quadraticCurveTo(0, -312, -96, -346 - lift); ctx.fill(); ctx.stroke();
  for (const s of [-1, 1]) { ctx.strokeStyle = '#EDE9E0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s * 34, -312); ctx.lineTo(s * 38, -200); ctx.stroke(); }
  // head
  ctx.save(); ctx.translate(p.turn * 6, -482 + nodY - lift * 0.3); ctx.rotate(tilt + p.nod * 0.05); hair(ctx, look, false); face(ctx, look, p, th); hair(ctx, look, true); ctx.restore();
  // arms on top (they pass in front of the torso)
  const pr = { ...p, lift }; ctx.save(); ctx.translate(0, 0); arm(ctx, 'l', null, look, pr); arm(ctx, 'r', null, look, pr); ctx.restore();
  ctx.restore();
}
