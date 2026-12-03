#!/usr/bin/env node
// node tools/critic/export.mjs <project>  ->  <project>/review/model.json : everything the critics need, with absolute times
// (scenes, blocks with rects and events, transitions, host plan + rig metrics). The critics read this, not the engine.
import fs from 'node:fs'; import path from 'node:path';
import { PALETTES } from '../../engine/theme.mjs'; import { compile } from '../../engine/compile.mjs'; import { hostFor } from '../../engine/hosts.mjs'; import { buildHost } from '../../engine/host.mjs'; import { buildLeo } from '../../engine/leo.mjs'; import { blocks as DEV } from '../../engine/devices.mjs';
const proj = path.resolve(process.argv[2]); fs.mkdirSync(path.join(proj, 'review'), { recursive: true });
const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'))); const tm = JSON.parse(fs.readFileSync(path.join(proj, 'timing.json')));
const tl = compile(sb, tm); const T = tm.scenes[tm.scenes.length - 1].speech_t1;
const strings = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (Array.isArray(o)) o.forEach((x) => strings(x, out)); else if (o && typeof o === 'object') Object.values(o).forEach((x) => strings(x, out)); return out; };
const numbers = (o, out = []) => { if (typeof o === 'number') out.push(o); else if (Array.isArray(o)) o.forEach((x) => numbers(x, out)); else if (o && typeof o === 'object') Object.values(o).forEach((x) => numbers(x, out)); return out; };
const model = {
  style: sb.style, theme: sb.theme, accent: sb.accent || (PALETTES[sb.palette] || [])[0] || '#E8481C', palette: sb.palette || null, duration: T, voice: sb.voice, sections: sb.sections || [],
  scenes: tl.scenes.map((s) => ({ id: s.id, sec: s.sec, say: s.say, t0: s.t0, t1: s.t1, speech_t1: tm.scenes[s.i].speech_t1, nwords: s.words.length, in: s.in || null, tone: s.tone || null, key: s.key || [], host: s.host || null, label: s.label })),
  blocks: tl.blocks.map((b) => ({ id: b.id, type: b.type, t0: b.t0, t1: b.t1, rect: b.rect, text: strings(b.props).join(' | '), numbers: numbers(b.props), assets: [b.props.src, b.props.avatar].filter(Boolean), ev: b.ev.map((e) => ({ op: e.op, t: e.t, i: e.i })), real: ['shot', 'clip', 'repo', 'avatars', 'chart', 'photo'].includes(b.type) || (b.type === 'stat' && /api|github/i.test(strings(b.props).join(' '))) })),
  punches: tl.punches, sfx: tl.sfx.length, unknownBlocks: tl.blocks.filter((b) => !DEV[b.type]).map((b) => b.type),
};
if (sb.style === 'host') {
  const host = hostFor(sb)(sb, tl, tm, 30); const F = host.frames; let rest = 0, rev = 0, vmax = 0; const sp = (a, b) => (b - a) * 30;
  for (let i = 2; i < F.length; i++) { if (F[i].wmax < 0.02) rest++; for (const k of ['lx', 'ly', 'rx', 'ry'].filter((k) => F[i][k] !== undefined)) { const v1 = sp(F[i - 1][k], F[i][k]), v0 = sp(F[i - 2][k], F[i - 1][k]); vmax = Math.max(vmax, Math.abs(v1)); if (Math.abs(v1) > 60 && Math.abs(v0) > 60 && Math.sign(v1) !== Math.sign(v0)) rev++; } }
  const o = tm.env.open, m = F.map((f) => f.mo); const n = Math.min(o.length, m.length, Math.floor(T * 30)); let best = [-9, 0];
  for (let lag = -6; lag <= 6; lag++) { let sa = 0, sb2 = 0, sab = 0, saa = 0, sbb = 0, c = 0; for (let i = 6; i < n - 6; i++) { const a = o[i], b = m[i + lag]; sa += a; sb2 += b; sab += a * b; saa += a * a; sbb += b * b; c++; } const r = (sab - sa * sb2 / c) / Math.sqrt((saa - sa * sa / c) * (sbb - sb2 * sb2 / c)); if (r > best[0]) best = [r, lag]; }
  let sil = 0, open = 0; for (let i = 0; i < n; i++) if (o[i] < 0.02) { sil++; if (m[i] > 0.2) open++; }
  const vis = new Set(); for (const f of F) vis.add(Math.round(f.mo * 4) + ':' + Math.round(f.mw * 2) + ':' + Math.round(f.mt));
  model.host = { plan: host.plan.map((g) => ({ t: g.t, g: g.g, why: g.why })), gestures_per_min: host.plan.length / T * 60, min_gap: Math.min(99, ...host.plan.slice(1).map((g, i) => g.t - host.plan[i].t)), rest_frac: rest / F.length, zigzag_per10s: rev / T * 10, vmax, lip_corr: best[0], lip_lag: best[1], mouth_open_in_silence: open / Math.max(1, sil), mouth_shapes: vis.size, look: sb.hostLook || 'kai' };
}
fs.writeFileSync(path.join(proj, 'review', 'model.json'), JSON.stringify(model, null, 1)); console.log('review/model.json', model.scenes.length, 'scenes', model.blocks.length, 'blocks');
