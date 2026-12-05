#!/usr/bin/env node
// Scene-level incremental rendering. Every scene is its own frame range; its cache key covers everything that can change a pixel in that range: the engine code, the film-wide
// settings, the scene and its neighbours (transitions reach across the cut), the resolved blocks and events, the host rig frames in the range, and the assets. A scene whose key
// is unchanged is not rendered again. Segments render in parallel and are joined without re-encoding.
//   node tools/segments.mjs plan <proj>      print the plan        node tools/segments.mjs render <proj> [--jobs 4] [--force]   render missing segments and assemble video_silent.mp4
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
import { registerFonts } from '../engine/theme.mjs'; import { compile } from '../engine/compile.mjs'; import { hostFor } from '../engine/hosts.mjs'; import { sha1 } from '../engine/config.mjs';
const here = path.resolve(path.dirname(new URL(import.meta.url).pathname)), root = path.resolve(here, '..'), FPS = 30;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [] : [path.join(d, e.name)]));
const PLANNING = /(concepts|identity|edits|config|schemas|style)\.mjs$/; // planning modules change the storyboard, which is in the key; they do not draw
export const engineHash = () => sha1([...walk(path.join(root, 'engine')).filter((f) => !PLANNING.test(f)), path.join(here, 'render.mjs'), path.join(here, 'make_lut.py')].sort().map((f) => f + sha1(fs.readFileSync(f))).join('|') + fs.readdirSync(path.join(root, 'fonts')).join(','));
const num = (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v);

export function planSegments(proj) {
  const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'))), tm = JSON.parse(fs.readFileSync(path.join(proj, 'timing.json'))); registerFonts(sb.fonts); const tl = compile(sb, tm), total = Math.ceil(tl.duration * FPS) + 12;
  const host = sb.style === 'host' ? hostFor(sb)(sb, tl, tm, FPS) : null, eh = engineHash(), { scenes: _s, audioOverrides: _a, musicIdentity: _m, music: _mu, voice: _v, claims: _c, pronounce: _p, actingOverrides: _ao, ...film } = sb; delete film.identity; // audio, voice and facts do not change a pixel
  const assets = Object.entries(sb.assets || {}).map(([k, p]) => { const f = path.resolve(proj, p), st = fs.existsSync(f) ? fs.statSync(f) : { size: 0, mtimeMs: 0 }; return [k, st.size, Math.round(st.mtimeMs)]; });
  const slim = (s) => ({ id: s.id, t0: s.t0, t1: s.t1, in: s.in, comp: s.comp, cam: s.cam, life: s.life, words: s.words.map((w) => [w.w, +w.t0.toFixed(3)]), chunks: s.chunks.map((c) => [c.t0, c.words.map((w) => w.w + (w.key ? '*' : ''))]) });
  const segs = tl.scenes.map((s, i) => {
    const f0 = Math.round(s.t0 * FPS), f1 = i === tl.scenes.length - 1 ? total : Math.round(tl.scenes[i + 1].t0 * FPS), t0 = f0 / FPS - 0.6, t1 = f1 / FPS + 0.6;
    const blocks = tl.blocks.filter((b) => b.t1 > t0 && b.t0 < t1).map((b) => ({ ...b, ev: b.ev.map((e) => ({ ...e, t: +e.t.toFixed(3) })) })), neigh = tl.scenes.slice(Math.max(0, i - 1), i + 2).map(slim);
    const rig = host ? JSON.stringify(host.frames.slice(f0, f1), (k, v) => num(k, v)) : '', dir = tl.direction ? JSON.stringify(tl.direction.scenes[i], (k, v) => num(k, v)) : '';
    return { i, id: s.id, f0, f1, key: sha1(JSON.stringify({ eh, film, assets, neigh, blocks, rig: sha1(rig), dir, punches: tl.punches }, (k, v) => num(k, v))).slice(0, 20) };
  });
  return { FPS, total, segments: segs, engine: eh.slice(0, 12) };
}

export async function renderSegments(proj, { jobs = 4, force = false, log = console.log } = {}) {
  const plan = planSegments(proj), dir = path.join(proj, '.cache', 'seg'); fs.mkdirSync(dir, { recursive: true });
  const todo = plan.segments.filter((s) => force || !fs.existsSync(path.join(dir, `${s.key}.mp4`)) || fs.statSync(path.join(dir, `${s.key}.mp4`)).size < 2000), t0 = Date.now(); let next = 0, done = 0;
  const run = (s) => new Promise((res, rej) => { const out = path.join(dir, `${s.key}.partial.mp4`), p = spawn('node', [path.join(here, 'render.mjs'), proj, '--from', String(s.f0 / FPS), '--to', String(s.f1 / FPS), '--out', out], { stdio: ['ignore', 'ignore', 'inherit'], env: process.env }); p.on('close', (c) => { if (c !== 0) return rej(new Error(`segment ${s.id} failed (${c})`)); fs.renameSync(out, path.join(dir, `${s.key}.mp4`)); done++; log(`  rendered ${s.id} (${done}/${todo.length})`); res(); }); });
  await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => { while (next < todo.length) await run(todo[next++]); }));
  const list = path.join(dir, 'concat.txt'); fs.writeFileSync(list, plan.segments.map((s) => `file '${path.join(dir, `${s.key}.mp4`)}'`).join('\n'));
  const ff = process.env.FFMPEG || 'ffmpeg', r = spawnSync(ff, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', path.join(proj, 'video_silent.mp4')]); if (r.status !== 0) throw new Error('concat failed: ' + r.stderr);
  const stat = { total: plan.segments.length, rendered: todo.map((s) => s.id), reused: plan.segments.length - todo.length, seconds: +((Date.now() - t0) / 1000).toFixed(1) }; fs.writeFileSync(path.join(proj, 'review', 'render_stats.json'), JSON.stringify(stat)); return stat;
}
if (process.argv[1] && process.argv[1].endsWith('segments.mjs')) {
  const [cmd, projArg, ...rest] = process.argv.slice(2), proj = path.resolve(projArg); fs.mkdirSync(path.join(proj, 'review'), { recursive: true });
  if (cmd === 'plan') console.log(JSON.stringify(planSegments(proj), null, 1)); else if (cmd === 'render') { const j = rest.indexOf('--jobs'); renderSegments(proj, { jobs: j >= 0 ? +rest[j + 1] : 4, force: rest.includes('--force') }).then((s) => console.log(JSON.stringify(s))); }
}
