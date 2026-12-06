#!/usr/bin/env node
// node tools/ravi_sheet.mjs <out_dir> -> ravi_poses.png (6 poses on cream / white / black), ravi_faces.png (expressions + mouth shapes, close-up)
import fs from 'node:fs'; import path from 'node:path'; import { createCanvas } from '@napi-rs/canvas';
import { registerFonts, theme } from '../engine/theme.mjs'; import { drawRavi } from '../engine/ravi.mjs';
registerFonts(); const out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const base = { hand: 'open', handK: 0, handWob: 0, brow: 0.1, smile: 0.3, worry: 0, frown: 0, surprise: 0, squint: 0, think: 0, gx: 0, gy: 0, tilt: 0, nod: 0, mo: 0, mw: 0, mt: 0, blink: 0, breathe: 0, sway: 0 };
const panel = (x, th, bx, by, bw, bh, label, F, at) => { x.save(); x.beginPath(); x.roundRect(bx, by, bw, bh, 24); x.clip(); x.fillStyle = th.bg; x.fillRect(bx, by, bw, bh); drawRavi(x, th, { ...base, ...F }, at); x.restore(); x.fillStyle = th.ink; x.font = '800 28px Inter'; x.fillText(label, bx + 20, by + 42); };
{
  const P = [['cream · talking', 'cream', { mo: 0.5, mw: 0.2 }], ['cream · points at the card', 'cream', { hand: 'point', handK: 1, gx: -0.8, gy: -0.6, mo: 0.35, mw: 0.5, brow: 0.3 }], ['cream · "first" (finger up)', 'cream', { hand: 'up', handK: 1, brow: 0.3, mo: 0.3, mw: 0.4 }], ['black · open palm', 'black', { hand: 'open', handK: 1, smile: 0.6, mo: 0.25, mw: 0.7 }], ['white · thumbs up', 'white', { hand: 'thumbs', handK: 1, smile: 0.95, squint: 0.55, brow: 0.4 }], ['cream · "wow"', 'cream', { hand: 'open', handK: 1, surprise: 1, brow: 0.7, mo: 0.6, mw: -0.6 }]];
  const W = 1800, H = 1360, cv = createCanvas(W, H), x = cv.getContext('2d'); x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, W, H); x.fillStyle = '#141413'; x.font = '900 60px Inter'; x.fillText('Ravi', 40, 80);
  P.forEach(([l, tn, F], i) => { const c = i % 3, r = Math.floor(i / 3), bx = 30 + c * 590, by = 160 + r * 595; panel(x, theme(tn, '#E8481C', '#FFB020'), bx, by, 570, 575, l, F, { x: bx + 330, y: by + 270, scale: 0.5 }); });
  fs.writeFileSync(path.join(out, 'ravi_poses.png'), cv.toBuffer('image/png'));
}
{
  const E = [['neutral', {}], ['happy', { smile: 0.95, squint: 0.55, brow: 0.4 }], ['surprised', { surprise: 1, brow: 0.9, mo: 0.55, mw: -0.6 }], ['worried', { worry: 0.8, brow: 0.3, smile: -0.1 }], ['serious', { frown: 0.6, brow: -0.25, smile: -0.15 }], ['thinking', { think: 1, worry: 0.3, gx: -0.7, gy: -0.7, tilt: 0.05 }], ['looks at card', { gx: -0.9, gy: -0.6, brow: 0.3 }], ['blink', { blink: 1 }]];
  const M = [['M B P', { mo: 0 }], ['F V', { mo: 0.02, mt: 1 }], ['S Z SH', { mo: 0.02, mt: 0.9, mw: 0.55 }], ['T D N L', { mo: 0.3, mw: 0.1, mt: 0.2 }], ['EE / IH', { mo: 0.32, mw: 0.9, mt: 0.3 }], ['AH', { mo: 0.95, mw: 0.15 }], ['OO / W', { mo: 0.42, mw: -0.9 }], ['UH', { mo: 0.5, mw: 0.1 }]];
  const T = 300, W = 8 * (T + 16) + 16, H = 2 * (T + 60) + 120, cv = createCanvas(W, H), x = cv.getContext('2d'); x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, W, H); x.fillStyle = '#141413'; x.font = '900 44px Inter'; x.fillText('Ravi: expressions (top) and mouth shapes from the voice (bottom)', 16, 56);
  const th = theme('cream', '#E8481C');
  [E, M].forEach((row, r) => row.forEach(([l, F], i) => { const bx = 16 + i * (T + 16), by = 90 + r * (T + 60); panel(x, th, bx, by, T, T, '', F, { x: bx + T / 2, y: by + T / 2 + 20, scale: 0.78 }); x.fillStyle = '#141413'; x.font = '700 22px Inter'; x.fillText(l, bx + 4, by + T + 30); }));
  fs.writeFileSync(path.join(out, 'ravi_faces.png'), cv.toBuffer('image/png'));
}
console.log('wrote ravi_poses.png, ravi_faces.png in', out);
