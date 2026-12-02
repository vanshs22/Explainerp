#!/usr/bin/env node
// node tools/peeps_sheet.mjs <out_dir>  -> one sheet per Open Peeps host: six presenter poses with matching faces
import fs from 'node:fs'; import path from 'node:path'; import { createCanvas } from '@napi-rs/canvas';
import { registerFonts, theme } from '../engine/theme.mjs'; import { PEEPS, drawPeep } from '../engine/peeps.mjs';
registerFonts(); const out = path.resolve(process.argv[2] || 'cast'); fs.mkdirSync(out, { recursive: true });
const POSES = [['talking', { body: 'Hoodie', face: 'SmileTeeth' }], ['explain', { body: 'Explaining', face: 'Explaining' }], ['point up at card', { body: 'PointingUp', face: 'Driven' }],
  ['holding the idea', { body: 'Paper', face: 'Smile' }], ['thinking', { body: 'TeeArmsCrossed', face: 'Suspicious', tilt: -0.05 }], ['wow / free!', { body: 'Whatever', face: 'Awe' }]];
for (const n of Object.keys(PEEPS)) {
  const C = PEEPS[n]; const W = 1800, H = 1340; const cv = createCanvas(W, H); const x = cv.getContext('2d');
  x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, W, H); x.fillStyle = '#141413'; x.font = '900 64px Inter'; x.fillText(C.name, 40, 84); x.fillStyle = '#6E695F'; x.font = '600 32px Inter'; x.fillText(C.blurb, 40, 132);
  POSES.forEach(([label, p], i) => {
    const col = i % 3, row = Math.floor(i / 3), bx = 30 + col * 590, by = 170 + row * 585, bw = 570, bh = 565; const dark = i === 2 || i === 5; const th = theme(dark ? 'black' : 'white', '#6B4EFF', '#FF5ACD');
    x.save(); x.beginPath(); x.roundRect(bx, by, bw, bh, 28); x.clip(); x.fillStyle = th.bg; x.fillRect(bx, by, bw, bh); x.fillStyle = th.dot; for (let yy = by + 20; yy < by + bh; yy += 40) for (let xx = bx + 20; xx < bx + bw; xx += 40) x.fillRect(xx, yy, 3, 3);
    drawPeep(x, n, th, p, { x: bx + bw / 2, y: by + bh + 8, scale: 0.44, h: 1100 }); x.restore();
    x.fillStyle = dark ? '#F4F2EC' : '#141413'; x.font = '800 30px Inter'; x.fillText(label, bx + 22, by + 46);
  });
  fs.writeFileSync(path.join(out, `cast_${n}.png`), cv.toBuffer('image/png')); console.log('wrote', `cast_${n}.png`);
}
