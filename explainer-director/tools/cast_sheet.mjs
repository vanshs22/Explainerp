#!/usr/bin/env node
// node tools/cast_sheet.mjs <out_dir> [names]  -> one picture per host design: six poses with matching expressions, on both boards
import fs from 'node:fs'; import path from 'node:path'; import { createCanvas } from '@napi-rs/canvas';
import { registerFonts, theme } from '../engine/theme.mjs'; import { CAST, drawCast } from '../engine/cast.mjs';
registerFonts(); const out = path.resolve(process.argv[2] || 'cast'); fs.mkdirSync(out, { recursive: true });
const names = (process.argv[3] || Object.keys(CAST).join(',')).split(',');
const CURL = [0.15, 0.25, 0.25, 0.25, 0.25], OPEN = [0.9, 1, 1, 1, 1], PT = [0.2, 1, 0, 0, 0], N3 = [0.1, 1, 1, 1, 0], TH = [1, 0, 0, 0, 0];
const REST = { lx: -200, ly: 150, rx: 200, ry: 150, lf: CURL, rf: CURL }; // hands rest below the frame edge, as the reference hosts do
const POSES = [
  ['talking', { ...REST, mo: 0.55, mw: 0.2, smile: 0.35, brow: 0.15 }],
  ['explain', { ...REST, lx: -270, ly: -190, lf: OPEN, lr: 0.5, rx: 270, ry: -200, rf: OPEN, rr: -0.5, mo: 0.35, mw: 0.5, smile: 0.45, brow: 0.3, tilt: 0.03 }],
  ['point at card', { ...REST, lx: -350, ly: -440, lf: PT, lr: -0.9, mo: 0.1, smile: 0.4, brow: 0.35, turn: -0.35, gx: -0.9, gy: -0.6, tilt: -0.05 }],
  ['count three', { ...REST, rx: 260, ry: -520, rf: N3, rr: -0.45, mo: 0.45, mw: 0.6, smile: 0.4, brow: 0.4, tilt: 0.04 }],
  ['hmm, a question', { ...REST, rx: 250, ry: -330, rf: OPEN, rr: -1.1, mo: 0, smile: 0.05, worry: 0.5, brow: -0.1, gx: -0.6, gy: -0.8, tilt: -0.1, turn: -0.2 }],
  ['free! (thumbs up)', { ...REST, rx: 270, ry: -430, rf: TH, rr: -0.35, mo: 0.3, mw: 0.8, mt: 0, smile: 0.95, squint: 0.35, brow: 0.5, tilt: 0.06 }],
];
for (const n of names) {
  const C = CAST[n]; const W = 1800, H = 1340; const cv = createCanvas(W, H); const x = cv.getContext('2d');
  x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, W, H); x.fillStyle = '#141413'; x.font = '900 64px Inter'; x.fillText(C.name, 40, 84); x.fillStyle = '#6E695F'; x.font = '600 32px Inter'; x.fillText(C.blurb, 40, 132);
  POSES.forEach(([label, p], i) => {
    const col = i % 3, row = Math.floor(i / 3), bx = 30 + col * 590, by = 170 + row * 585, bw = 570, bh = 565; const th = theme(i === 2 || i === 5 ? 'black' : 'white', '#6B4EFF', '#FF5ACD');
    x.save(); x.beginPath(); x.roundRect(bx, by, bw, bh, 28); x.clip(); x.fillStyle = th.bg; x.fillRect(bx, by, bw, bh);
    x.fillStyle = th.dot; for (let yy = by + 20; yy < by + bh; yy += 40) for (let xx = bx + 20; xx < bx + bw; xx += 40) x.fillRect(xx, yy, 3, 3);
    drawCast(x, C, th, { blink: 0, ...p }, { x: bx + bw / 2, y: by + bh + 6, scale: 0.68 });
    x.restore(); x.fillStyle = i === 2 || i === 5 ? '#F4F2EC' : '#141413'; x.font = '800 30px Inter'; x.fillText(label, bx + 22, by + 46);
  });
  fs.writeFileSync(path.join(out, `cast_${n}.png`), cv.toBuffer('image/png')); console.log('wrote', path.join(out, `cast_${n}.png`));
}
