#!/usr/bin/env node
// node tools/lint.mjs <project>  : checks the DIRECTION (storyboard + timing + host rig) before any pixel is rendered.
// Overlays that pop in constantly are the most common complaint, so they are counted here. Exit 1 on FAIL.
import { hostFor } from '../engine/hosts.mjs';
import fs from 'node:fs'; import path from 'node:path';
import { compile } from '../engine/compile.mjs'; import { buildHost, planGestures } from '../engine/host.mjs'; import { buildLeo } from '../engine/leo.mjs';
const proj = path.resolve(process.argv[2]); const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'))); const tm = JSON.parse(fs.readFileSync(path.join(proj, 'timing.json')));
const tl = compile(sb, tm); const T = tm.scenes[tm.scenes.length - 1].speech_t1; const rows = [];
const check = (name, value, ok, note = '') => rows.push([ok ? 'ok  ' : 'FAIL', name, value, note]);

// 1. overlay appearances: a block entering, a chip/stamp/ring/cursor/line/node/check landing. Counters, zooms and typing are state changes, not appearances.
const APPEAR = new Set(['pop', 'slam', 'ring', 'line', 'node', 'check', 'free', 'rate', 'left', 'right']);
const ap = []; tl.blocks.forEach((b) => { if (b.type !== 'stamp') ap.push({ t: b.t0, w: 2 }); b.ev.forEach((e) => APPEAR.has(e.op) && Math.abs(e.t - b.t0) > 0.2 && ap.push({ t: e.t, w: e.op === 'slam' ? 2 : ['pop', 'node', 'line'].includes(e.op) ? 0.75 : 1 })); if (b.type === 'stamp' && !b.ev.length) ap.push({ t: b.t0, w: 2 }); });
ap.sort((a, b) => a.t - b.t);
const per10 = (ap.reduce((s, a) => s + a.w, 0) / T) * 10; check('overlay appearances / 10 s (weighted)', per10.toFixed(1), per10 <= 14, 'blocks and stamps count 2, rings/chips/ticks 1; calm explainers sit at 7-13');
let burst = 0; const bursts = []; for (let i = 0; i < ap.length; i++) { let w = 0; for (let j = i; j < ap.length && ap[j].t - ap[i].t < 1.2; j++) w += ap[j].w; if (w >= 6) { burst++; bursts.push(ap[i].t.toFixed(1)); i += 2; } }
check('bursts (weight >= 6 within 1.2 s)', burst, burst <= 1, bursts.length ? 'at ' + bursts.join(', ') + ' s: spread them or cut one' : '');
const stamps = tl.blocks.filter((b) => b.type === 'stamp').length; check('stamps (slams)', stamps, stamps <= 3, 'a slam is loud; three per film at most');
check('camera punches', tl.punches.length, tl.punches.length <= 4, 'a punch is a camera thrust; use sparingly');
// 2. dead air: stretches with no appearance AND no block state event
const clipT = tl.blocks.filter((b) => b.type === 'clip').flatMap((b) => Array.from({ length: Math.max(0, Math.floor(b.t1 - b.t0)) }, (_, k) => b.t0 + k + 1)); // a playing clip is motion
  const all = [0, ...tl.blocks.flatMap((b) => [b.t0, ...b.ev.map((e) => e.t)]), ...clipT, T].sort((a, b) => a - b); let gmax = 0, gat = 0; for (let i = 0; i + 1 < all.length; i++) if (all[i + 1] - all[i] > gmax) { gmax = all[i + 1] - all[i]; gat = all[i]; }
check('longest stretch with no card event', gmax.toFixed(1) + ' s', gmax <= 3.2, `from ${gat.toFixed(1)} s: give the card a state change on a word`);
// 3. voice
const words = tm.scenes.reduce((s, x) => s + x.words.length, 0); const wps = words / T; check('words / s', wps.toFixed(2), wps >= 2.8 && wps <= 3.9);
const mism = tm.scenes.filter((s) => !(s.ph && s.ph.length)).length; check('scenes with phoneme timing', tm.scenes.length - mism + '/' + tm.scenes.length, mism === 0, 'run tools/voice.py with the v1.1 Kokoro model');
// 4. host
if (sb.style === 'host') {
  const host = hostFor(sb)(sb, tl, tm, 30); const plan = host.plan; const V5 = !!sb.direct, per = plan.filter((g, i) => !(/^list item/.test(g.why) && i && /^list item/.test(plan[i - 1].why) && g.t - plan[i - 1].t < 3)).length / T * 60; check('host gestures / min', per.toFixed(1), per <= (V5 ? 24 : 14) && per >= 4, 'each one needs a reason (see plan below)'); // V5: lean, head, face and gaze move all the time, so more hand beats are fine
  
  const pl2 = V5 ? plan.filter((g) => !/^list item/.test(g.why)) : plan, gaps = pl2.slice(1).map((g, i) => g.t - pl2[i].t); check('min gap between gestures', Math.min(...gaps).toFixed(1) + ' s', Math.min(...gaps) >= (V5 ? 1.8 : 2.2), V5 ? 'counting runs are exempt' : '');
  const F = host.frames; let rest = 0, rev = 0, vmax = 0; const sp = (a, b) => (b - a) * 30;
  for (let i = 2; i < F.length; i++) { const w = F[i].wmax; if (w < 0.02) rest++; for (const k of ['lx', 'ly', 'rx', 'ry', 'w0', 'w1', 'w2', 'w3'].filter((k) => F[i][k] !== undefined)) { const v1 = sp(F[i - 1][k], F[i][k]), v0 = sp(F[i - 2][k], F[i - 1][k]); vmax = Math.max(vmax, Math.abs(v1)); if (Math.abs(v1) > 60 && Math.abs(v0) > 60 && Math.sign(v1) !== Math.sign(v0)) rev++; } }
  check('hands at rest', (rest / F.length * 100).toFixed(0) + ' %', rest / F.length >= (V5 ? 0.33 : 0.45), 'a presenter who gestures all the time looks nervous');
  check('zig-zag reversals / 10 s', (rev / T * 10).toFixed(1), rev / T * 10 <= 2, 'direction flips of a hand during a gesture');
  check('fastest wrist px/s', Math.round(vmax), vmax <= (V5 ? 3300 : 2300), V5 ? 'peak of a hand rising from below the frame' : '');
  // lip sync: mouth opening vs loudness, searched over +-6 frames; and mouth shut in silence
  const o = tm.env.open, m = F.map((f) => f.mo); const n = Math.min(o.length, m.length, Math.floor(T * 30)); let best = [-99, 0];
  for (let lag = -6; lag <= 6; lag++) { let sa = 0, sb2 = 0, sab = 0, saa = 0, sbb = 0, c = 0; for (let i = 6; i < n - 6; i++) { const a = o[i], b = m[i + lag]; sa += a; sb2 += b; sab += a * b; saa += a * a; sbb += b * b; c++; } const r = (sab - sa * sb2 / c) / Math.sqrt((saa - sa * sa / c) * (sbb - sb2 * sb2 / c)); if (r > best[0]) best = [r, lag]; }
  check('lip-sync: mouth vs voice correlation', best[0].toFixed(2), best[0] >= 0.3); check('lip-sync: best lag (frames)', best[1], Math.abs(best[1]) <= 1, 'positive = mouth late');
  let sil = 0, open = 0; for (let i = 0; i < n; i++) if (o[i] < 0.02) { sil++; if (m[i] > 0.2) open++; } check('mouth open while silent', (open / Math.max(1, sil) * 100).toFixed(1) + ' %', open / Math.max(1, sil) < (V5 ? 0.1 : 0.06), V5 ? 'held-open mouths are acting (surprise, laugh)' : '');
  console.log('gesture plan:\n' + plan.map((g) => `  ${g.t.toFixed(1).padStart(5)} s  ${g.g.padEnd(8)} ${g.why}`).join('\n') + '\n');
}
for (const r of rows) console.log(`${r[0]} ${String(r[1]).padEnd(46)} ${String(r[2]).padEnd(10)} ${r[3]}`);
process.exit(rows.some((r) => r[0] === 'FAIL') ? 1 : 0);
