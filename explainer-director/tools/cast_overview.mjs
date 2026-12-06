#!/usr/bin/env node
// node tools/cast_overview.mjs <out.png>  -> the host options side by side, each mid-explanation on the board it would live on
import fs from 'node:fs'; import { createCanvas } from '@napi-rs/canvas';
import { registerFonts, theme } from '../engine/theme.mjs'; import { CAST, drawCast } from '../engine/cast.mjs'; import { drawPeep } from '../engine/peeps.mjs';
registerFonts(); const OPEN = [0.9, 1, 1, 1, 1];
const opts = [
  ['A', 'Kai', 'rebuilt rig, hoodie', (x, th, cx, cy) => drawCast(x, CAST.kai, th, { lx: -270, ly: -200, lf: OPEN, lr: 0.5, rx: 270, ry: -210, rf: OPEN, rr: -0.5, mo: 0.4, mw: 0.4, smile: 0.45, brow: 0.3 }, { x: cx, y: cy, scale: 0.62 })],
  ['B', 'Mira', 'rebuilt rig, glasses + blazer', (x, th, cx, cy) => drawCast(x, CAST.mira, th, { lx: -200, ly: 150, rx: 260, ry: -520, rf: [0.1, 1, 1, 1, 0], rr: -0.45, lf: [0.15, 0.25, 0.25, 0.25, 0.25], mo: 0.45, mw: 0.6, smile: 0.4, brow: 0.4 }, { x: cx, y: cy, scale: 0.62 })],
  ['C', 'Bolt', 'robot mascot, screen face', (x, th, cx, cy) => drawCast(x, CAST.bolt, th, { lx: -350, ly: -440, lf: [0.2, 1, 0, 0, 0], lr: -0.9, rx: 200, ry: 150, rf: [0.15, 0.25, 0.25, 0.25, 0.25], mo: 0.2, smile: 0.6 }, { x: cx, y: cy, scale: 0.62 })],
  ['D', 'Bean', 'round mascot, mitten hands', (x, th, cx, cy) => drawCast(x, CAST.bean, th, { lx: -270, ly: -200, lf: OPEN, rx: 270, ry: -210, rf: OPEN, mo: 0.4, smile: 0.5, brow: 0.3 }, { x: cx, y: cy, scale: 0.62 })],
  ['E', 'Leo / Ana', 'hand-drawn Open Peeps art', (x, th, cx, cy) => drawPeep(x, 'ana', th, { body: 'Explaining', face: 'Explaining' }, { x: cx, y: cy, scale: 0.37, h: 1100 })],
];
const W = 360, H = 640, cv = createCanvas(W * opts.length + 20 * (opts.length + 1), H + 140), x = cv.getContext('2d'); x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, cv.width, cv.height);
opts.forEach(([k, name, sub, draw], i) => { const bx = 20 + i * (W + 20), by = 20; const th = theme(i % 2 ? 'black' : 'white', '#6B4EFF', '#FF5ACD');
  x.save(); x.beginPath(); x.roundRect(bx, by, W, H, 26); x.clip(); x.fillStyle = th.bg; x.fillRect(bx, by, W, H); x.fillStyle = th.dot; for (let yy = by + 20; yy < by + H; yy += 36) for (let xx = bx + 18; xx < bx + W; xx += 36) x.fillRect(xx, yy, 3, 3);
  x.fillStyle = th.card; x.beginPath(); x.roundRect(bx + 24, by + 40, W - 48, 150, 20); x.fill(); x.fillStyle = th.muted; x.font = '500 18px Mono'; x.fillText('// the card the host explains', bx + 40, by + 76); x.fillStyle = th.ink; x.font = '900 46px Inter'; x.fillText('244', bx + 40, by + 140); x.font = '700 22px Inter'; x.fillStyle = th.muted; x.fillText('pixel effects', bx + 140, by + 138);
  draw(x, th, bx + W / 2, by + H + 4); x.restore();
  x.fillStyle = '#141413'; x.font = '900 40px Inter'; x.fillText(k, bx + 4, by + H + 54); x.font = '800 28px Inter'; x.fillText(name, bx + 44, by + H + 50); x.fillStyle = '#6E695F'; x.font = '600 21px Inter'; x.fillText(sub, bx + 4, by + H + 86); });
fs.writeFileSync(process.argv[2], cv.toBuffer('image/png')); console.log('wrote', process.argv[2]);
