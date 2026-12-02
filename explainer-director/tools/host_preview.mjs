#!/usr/bin/env node
// node tools/host_preview.mjs [kai|mira] [out.png]  -> contact sheet of every gesture (checks the rig without rendering a film)
import fs from 'node:fs'; import { createCanvas } from '@napi-rs/canvas';
import { registerFonts, theme } from '../engine/theme.mjs'; import { buildHost, LOOKS } from '../engine/host.mjs';
registerFonts(); const look = process.argv[2] || 'kai'; const out = process.argv[3] || 'host_sheet.png';
const names = process.env.NAMES ? process.env.NAMES.split(',') : ['rest', 'explain', 'explainL', 'explainR', 'present', 'point', 'pointL', 'count1', 'count2', 'count3', 'count5', 'shrug', 'think', 'wow', 'thumbs', 'stop', 'balance'];
const FPS = 30, per = 1.2, dur = names.length * per; const n = Math.ceil(dur * FPS) + 20;
const env = { open: Array.from({ length: n }, (_, i) => Math.max(0, Math.sin(i * 0.9) * 0.5 + 0.4)), wide: Array.from({ length: n }, (_, i) => (Math.sin(i * 0.37) + 1) / 2) };
const tl = { scenes: [], duration: dur, L: { host: { x: 360, y: 760, scale: 0.72 } } };
const h = buildHost({ hostLook: look, hostCues: names.map((g, i) => ({ t: i * per, g })) }, tl, { env, duration: dur }, FPS);
const th = theme('white', '#E8481C'); const C = Math.min(6, names.length), R = Math.ceil(names.length / C), W = 720, H = 760; const cv = createCanvas(C * W / 2, R * H / 2); const x = cv.getContext('2d');
x.fillStyle = '#FAF7F2'; x.fillRect(0, 0, cv.width, cv.height);
names.forEach((g, i) => { x.save(); x.translate((i % C) * W / 2, Math.floor(i / C) * H / 2); x.scale(0.5, 0.5); x.beginPath(); x.rect(0, 0, W, H); x.clip(); h.draw(x, Math.round((i * per + 1.0) * FPS), th); x.restore(); x.fillStyle = '#c00'; x.font = '700 22px Inter'; x.fillText(g, (i % C) * W / 2 + 8, Math.floor(i / C) * H / 2 + 24); });
fs.writeFileSync(out, cv.toBuffer('image/png')); console.log('wrote', out);
