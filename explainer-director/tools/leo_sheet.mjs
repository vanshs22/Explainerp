#!/usr/bin/env node
// node tools/leo_sheet.mjs <out_dir> -> leo_poses.png (4 body poses x matching faces), leo_faces.png (expressions + 8 mouth shapes, close-up)
import fs from 'node:fs'; import path from 'node:path'; import { createCanvas } from '@napi-rs/canvas';
import { registerFonts, theme } from '../engine/theme.mjs'; import { drawLeo } from '../engine/leo.mjs';
registerFonts(); const out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const base = { pose: 'Tee', prev: 'Tee', mix: 1, brow: 0.1, smile: 0.3, worry: 0, frown: 0, surprise: 0, squint: 0, think: 0, gx: 0, gy: 0, tilt: 0, turn: 0, headDy: 0, nod: 0, mo: 0, mw: 0, mt: 0, blink: 0, breathe: 0, sway: 0, pop: 0 };
const panel = (x, th, bx, by, bw, bh, label, F, at) => { x.save(); x.beginPath(); x.roundRect(bx, by, bw, bh, 24); x.clip(); x.fillStyle = th.bg; x.fillRect(bx, by, bw, bh); x.fillStyle = th.dot; for (let yy = by + 18; yy < by + bh; yy += 36) for (let xx = bx + 18; xx < bx + bw; xx += 36) x.fillRect(xx, yy, 3, 3); drawLeo(x, th, { ...base, ...F }, at); x.restore(); x.fillStyle = th.name === 'black' ? '#F4F2EC' : '#141413'; x.font = '800 28px Inter'; x.fillText(label, bx + 20, by + 42); };
{ // 1 poses
  const P = [['rest, talking', { pose: 'Tee', mo: 0.5, mw: 0.2 }], ['explaining', { pose: 'Explaining', headDy: 30, mo: 0.35, mw: 0.5, smile: 0.4, brow: 0.3 }], ['"free!" (open palms)', { pose: 'Whatever', smile: 0.95, squint: 0.55, brow: 0.45, mo: 0.25, mw: 0.8 }], ['"wow" (surprised)', { pose: 'Whatever', surprise: 1, brow: 0.9, mo: 0.6, mw: -0.6 }], ['"the catch" (arms crossed)', { pose: 'TeeArmsCrossed', frown: 0.45, brow: -0.2, smile: -0.1 }], ['thinking (a question)', { pose: 'TeeArmsCrossed', worry: 0.35, think: 1, gx: -0.7, gy: -0.9, tilt: -0.07 }]];
  const W = 1800, H = 1360, cv = createCanvas(W, H), x = cv.getContext('2d'); x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, W, H); x.fillStyle = '#141413'; x.font = '900 60px Inter'; x.fillText('Leo, new face', 40, 80); x.fillStyle = '#6E695F'; x.font = '600 30px Inter'; x.fillText('Hand-drawn body + hair + goatee (Open Peeps, CC0). Face drawn by us, so it can lip-sync and change expression.', 40, 126);
  P.forEach(([l, F], i) => { const c = i % 3, r = Math.floor(i / 3), bx = 30 + c * 590, by = 160 + r * 595, th = theme(i === 2 || i === 5 ? 'black' : 'white', '#6B4EFF', '#FF5ACD'); panel(x, th, bx, by, 570, 575, l, F, { x: bx + 285, y: by + 585, scale: 0.46 }); });
  fs.writeFileSync(path.join(out, 'leo_poses.png'), cv.toBuffer('image/png'));
}
{ // 2 face close-ups
  const E = [['neutral', {}], ['happy', { smile: 0.95, squint: 0.55, brow: 0.4 }], ['surprised', { surprise: 1, brow: 0.9, mo: 0.55, mw: -0.6 }], ['worried', { worry: 0.8, brow: 0.3, smile: -0.1 }], ['serious / "but"', { frown: 0.6, brow: -0.25, smile: -0.15 }], ['thinking', { think: 1, worry: 0.3, gx: -0.7, gy: -0.9, tilt: -0.07 }], ['looks at the card', { gx: -0.9, gy: -0.7, turn: -0.5, brow: 0.3 }], ['blink', { blink: 1 }]];
  const M = [['M B P (closed)', { mo: 0 }], ['F V (teeth on lip)', { mo: 0.02, mt: 1 }], ['S Z SH (teeth)', { mo: 0.02, mt: 0.9, mw: 0.55 }], ['T D N L', { mo: 0.3, mw: 0.1, mt: 0.2 }], ['EE / IH (wide)', { mo: 0.32, mw: 0.9, mt: 0.3 }], ['AH (open)', { mo: 0.95, mw: 0.15 }], ['OO / W (round)', { mo: 0.42, mw: -0.9 }], ['UH (schwa)', { mo: 0.5, mw: 0.1 }]];
  const T = 300, W = 8 * (T + 16) + 16, H = 2 * (T + 60) + 120, cv = createCanvas(W, H), x = cv.getContext('2d'); x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, W, H); x.fillStyle = '#141413'; x.font = '900 44px Inter'; x.fillText('Expressions (top) and mouth shapes from the voice (bottom)', 16, 56);
  const th = theme('white', '#6B4EFF');
  [E, M].forEach((row, r) => row.forEach(([l, F], i) => { const bx = 16 + i * (T + 16), by = 90 + r * (T + 60); panel(x, th, bx, by, T, T, '', F, { x: bx + T / 2 + 14, y: by + T / 2 + 610, scale: 0.72 }); x.fillStyle = '#141413'; x.font = '700 22px Inter'; x.fillText(l, bx + 4, by + T + 30); }));
  fs.writeFileSync(path.join(out, 'leo_faces.png'), cv.toBuffer('image/png'));
}
console.log('wrote leo_poses.png, leo_faces.png in', out);
