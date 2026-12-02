#!/usr/bin/env node
// node render.mjs <project> [--scale 0.5] [--still 1.2,5.5] [--out video.mp4] [--from s --to s]
// Draws every frame with @napi-rs/canvas (no browser) and pipes raw RGBA to ffmpeg. Needs FFMPEG env or ffmpeg in PATH.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { createCanvas } from '@napi-rs/canvas';
import { registerFonts } from '../engine/theme.mjs'; import { img } from '../engine/core.mjs'; import { compile } from '../engine/compile.mjs'; import { makeFrame } from '../engine/frame.mjs';
import { buildHost } from '../engine/host.mjs';

const args = process.argv.slice(2); const proj = path.resolve(args[0]); const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const scale = +opt('--scale', 1); const FPS = 30;
registerFonts();
const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'))); const timing = JSON.parse(fs.readFileSync(path.join(proj, 'timing.json')));
import { blocks as DEV } from '../engine/devices.mjs';
const tl = compile(sb, timing); for (const b of tl.blocks) if (!DEV[b.type]) throw new Error(`unknown block type "${b.type}" (have: ${Object.keys(DEV).join(', ')})`); fs.writeFileSync(path.join(proj, 'sfx.json'), JSON.stringify(tl.sfx));
const A = {}; for (const [k, p] of Object.entries(sb.assets || {})) { A[k] = await img(path.resolve(proj, p)); if (!A[k]) console.warn('missing asset', k, p); }
const host = sb.style === 'host' ? buildHost(sb, tl, timing, FPS) : null;
const draw = makeFrame(tl, sb, A, host && host.draw);
const W = Math.round(1080 * scale), H = Math.round(1920 * scale); const canvas = createCanvas(W, H); const ctx = canvas.getContext('2d');
const frame = (f) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.scale(scale, scale); ctx.filter = 'none'; ctx.globalAlpha = 1; draw(ctx, f / FPS, f); };
const total = Math.ceil(tl.duration * FPS) + 12; // short tail so the last word never gets cut

const still = opt('--still', null);
if (still) { fs.mkdirSync(path.join(proj, 'stills'), { recursive: true }); for (const s of still.split(',')) { frame(Math.round(+s * FPS)); fs.writeFileSync(path.join(proj, 'stills', `t${(+s).toFixed(2)}.png`), canvas.toBuffer('image/png')); } console.log('stills written'); process.exit(0); }

const out = path.resolve(proj, opt('--out', 'video_silent.mp4')); const ff = process.env.FFMPEG || 'ffmpeg';
const f0 = Math.round(+opt('--from', 0) * FPS), f1 = Math.min(total, Math.round(+opt('--to', total / FPS) * FPS));
const p = spawn(ff, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', process.env.CRF || '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = f0; f < f1; f++) { frame(f); if (!p.stdin.write(canvas.data())) await new Promise((r) => p.stdin.once('drain', r)); if (f % 150 === 0) process.stdout.write(`\r${f}/${f1} ${(((Date.now() - t0) / 1000) | 0)}s`); }
p.stdin.end(); await new Promise((r) => p.on('close', r)); console.log(`\nwrote ${out} (${f1 - f0} frames, ${((Date.now() - t0) / 1000) | 0}s)`);
