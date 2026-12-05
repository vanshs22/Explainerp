#!/usr/bin/env node
// node render.mjs <project> [--scale 0.5] [--still 1.2,5.5] [--out video.mp4] [--from s --to s]
// Draws every frame with @napi-rs/canvas (no browser) and pipes raw RGBA to ffmpeg. Needs FFMPEG env or ffmpeg in PATH.
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
import { createCanvas } from '@napi-rs/canvas';
import { registerFonts, PALETTES } from '../engine/theme.mjs'; import { img } from '../engine/core.mjs'; import { compile } from '../engine/compile.mjs'; import { makeFrame } from '../engine/frame.mjs';
import { hostFor } from '../engine/hosts.mjs'; import { buildHost } from '../engine/host.mjs'; import { buildLeo } from '../engine/leo.mjs';

const args = process.argv.slice(2); const proj = path.resolve(args[0]); const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const scale = +opt('--scale', 1); const FPS = 30;
const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'))); registerFonts(sb.fonts); const timing = JSON.parse(fs.readFileSync(path.join(proj, 'timing.json')));
import { allBlocks as DEV } from '../engine/blocks.mjs';
const tl = compile(sb, timing); for (const b of tl.blocks) if (!DEV[b.type]) throw new Error(`unknown block type "${b.type}" (have: ${Object.keys(DEV).join(', ')})`); fs.writeFileSync(path.join(proj, 'sfx.json'), JSON.stringify(tl.sfx));
const FFM = process.env.FFMPEG || (() => { try { return spawnSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '.venv', 'bin', 'python'), ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).stdout.trim() || 'ffmpeg'; } catch { return 'ffmpeg'; } })(); const A = {};
for (const [k, p] of Object.entries(sb.assets || {})) {
  if (/\.(gif|mp4|webm)$/i.test(p)) { // animated picture: frames are extracted once, then drawn by time (pixel art stays crisp)
    const dir = path.join(proj, '.cache', k); const gif = path.resolve(proj, p);
    if (!fs.existsSync(dir) || !fs.readdirSync(dir).length) { fs.mkdirSync(dir, { recursive: true }); spawnSync(FFM, ['-y', '-loglevel', 'error', '-i', gif, '-fps_mode', 'passthrough', path.join(dir, '%04d.png')]); }
    const info = spawnSync(FFM, ['-i', gif], { encoding: 'utf8' }).stderr; const fps = +(info.match(/([\d.]+) fps/) || [0, 20])[1];
    const names = fs.readdirSync(dir).filter((n) => n.endsWith('.png')).sort(); A[k] = { fps, frames: await Promise.all(names.map((n) => img(path.join(dir, n)))) }; continue;
  }
  A[k] = await img(path.resolve(proj, p)); if (!A[k]) console.warn('missing asset', k, p);
}
if (sb.palette) { const pal = PALETTES[sb.palette]; if (pal) { sb.accent = sb.accent || pal[0]; sb.accent2 = sb.accent2 || pal[1]; } }
const host = sb.style === 'host' ? hostFor(sb)(sb, tl, timing, FPS) : null;
const draw = makeFrame(tl, sb, A, host && host.draw, host && host.state);
const W = Math.round(1080 * scale), H = Math.round(1920 * scale); const canvas = createCanvas(W, H); const ctx = canvas.getContext('2d');
const BLUR = +opt('--blur', scale >= 1 ? 3 : 1); const acc = createCanvas(W, H), actx = acc.getContext('2d'); // temporal supersampling: N sub-frames over a half-frame shutter, averaged
const one = (t, f) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.scale(scale, scale); ctx.filter = 'none'; ctx.globalAlpha = 1; draw(ctx, t, f); };
const frame = (f) => { if (BLUR <= 1) return one(f / FPS, f); for (let k = 0; k < BLUR; k++) { one((f + (k / (BLUR - 1) - 0.5) * 0.5) / FPS, f); actx.globalAlpha = 1 / (k + 1); actx.drawImage(canvas, 0, 0); } actx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(acc, 0, 0); };
const total = Math.ceil(tl.duration * FPS) + 12; // short tail so the last word never gets cut

const still = opt('--still', null);
if (still) { fs.mkdirSync(path.join(proj, 'stills'), { recursive: true }); for (const s of still.split(',')) { frame(Math.round(+s * FPS)); fs.writeFileSync(path.join(proj, 'stills', `t${(+s).toFixed(2)}.png`), canvas.toBuffer('image/png')); } console.log('stills written'); process.exit(0); }

const out = path.resolve(proj, opt('--out', 'video_silent.mp4')); const ff = FFM;
const f0 = Math.round(+opt('--from', 0) * FPS), f1 = Math.min(total, Math.round(+opt('--to', total / FPS) * FPS));
// grade: a small per-theme 3D LUT (tools/make_lut.py), then an explicit BT.709 limited-range conversion and tags, so every player shows the same colours
const lutDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'grades'); const gname = opt('--grade', typeof sb.grade === 'object' && sb.grade ? sb.grade.name : sb.grade || sb.theme || 'white'); const lut = path.join(lutDir, `${gname}.cube`);
if (typeof sb.grade === 'object' && sb.grade && !fs.existsSync(lut)) spawnSync(process.env.PY || 'python3', [path.resolve(path.dirname(new URL(import.meta.url).pathname), 'make_lut.py'), lutDir, JSON.stringify(sb.grade)], { stdio: 'inherit' }); // V7: a grade made for this film's identity
if (gname !== 'none' && !fs.existsSync(lut)) spawnSync(process.env.PY || 'python3', [path.resolve(path.dirname(new URL(import.meta.url).pathname), 'make_lut.py'), lutDir], { stdio: 'inherit' });
const vf = [...(gname !== 'none' && fs.existsSync(lut) ? ['format=rgb24', `lut3d=file=${lut}:interp=tetrahedral`] : []), 'scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int', 'format=yuv420p'].join(',');
const p = spawn(ff, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', process.env.CRF || '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = f0; f < f1; f++) { frame(f); if (!p.stdin.write(canvas.data())) await new Promise((r) => p.stdin.once('drain', r)); if (f % 150 === 0) process.stdout.write(`\r${f}/${f1} ${(((Date.now() - t0) / 1000) | 0)}s`); }
p.stdin.end(); await new Promise((r) => p.on('close', r)); console.log(`\nwrote ${out} (${f1 - f0} frames, ${((Date.now() - t0) / 1000) | 0}s)`);
