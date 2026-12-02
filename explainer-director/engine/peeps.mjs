// Open Peeps hosts (art by Pablo Stanley, CC0; vector data from @opeepsfun/open-peeps, MIT). Real drawn arms and hands.
// Composition offsets copied from the package's Effigy.js so heads, faces, beards and glasses land where the artist put them.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Path2D } from '@napi-rs/canvas';
export const DATA = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'peeps.json')));
export const HAIR_OFF = { Bun: [-20, -30], LongCurly: [-50, -40], MediumBangs: [-50, 0], Pomp: [40, 0], ShortOne: [40, -10], Afro: [0, 0] };
export const HEAD_OFF = { Explaining: [0, 30], PointingUp: [0, 30] };
export const VB = [184.2162, 210.7875, 940.2703, 1130.5875];
const cache = new Map();
export function part(ctx, key, colors) {
  const p = DATA[key]; if (!p) return;
  for (const s of p.paths) {
    if (s.rect) { ctx.fillStyle = colors[s.fill] || s.fill || colors.__LINE__; ctx.fillRect(...s.rect); continue; }
    let P = cache.get(s.d); if (!P) { P = new Path2D(s.d); cache.set(s.d, P); }
    const f = s.fill ? colors[s.fill] || s.fill : s.stroke ? null : colors.__LINE__; if (f && f !== 'none') { ctx.fillStyle = f; ctx.fill(P); }
    if (s.stroke && s.stroke !== 'none') { ctx.strokeStyle = colors[s.stroke] || s.stroke; ctx.lineWidth = 4; ctx.stroke(P); }
  }
}
export const PEEPS = {
  leo: { name: 'Leo', blurb: 'Hand-drawn (Open Peeps): curly hair, short beard. Real drawn arms and hands.', hair: 'Afro', beard: 'Goatee', glasses: null, skin: '#C98E62', top: null },
  ana: { name: 'Ana', blurb: 'Hand-drawn (Open Peeps): bun, glasses. Calm, clear presenter.', hair: 'Bun', beard: null, glasses: 'GlassesTwo', skin: '#F0C7A6', top: null },
};
// pose: body (Explaining | PointingUp | Hoodie | Coffee | Paper | Computer | TeeArmsCrossed | Tee | Whatever), face (Explaining, Smile, SmileTeeth, BigSmile, Calm, Concerned, Awe, Driven, Cheeky, Suspicious, EyesClosed, Blank, Serious)
export function drawPeep(ctx, who, th, pose, at) {
  const C = PEEPS[who]; const colors = { __SKIN__: C.skin, __TOP__: C.top || th.accent, __LINE__: '#111111' }; // ink lines stay black on every board
  const s = at.scale * (at.h || 1100) / VB[3]; ctx.save(); ctx.translate(at.x, at.y); ctx.scale(s, s); ctx.translate(-(VB[0] + VB[2] / 2), -(VB[1] + VB[3]));
  // on a black board the black ink would vanish: a soft paper-coloured spotlight sits behind the host
  if (th.name === 'black') { ctx.save(); ctx.setTransform(ctx.getTransform()); const cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] * 0.58; const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, VB[2] * 0.62); g.addColorStop(0, 'rgba(244,240,232,0.95)'); g.addColorStop(0.72, 'rgba(244,240,232,0.85)'); g.addColorStop(1, 'rgba(244,240,232,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy + 60, VB[2] * 0.52, VB[3] * 0.62, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.translate(147, 639); part(ctx, 'effigy/' + pose.body, colors); ctx.restore();
  const ho = HEAD_OFF[pose.body] || [0, 0]; ctx.save(); ctx.translate(ho[0] + (pose.dx || 0), ho[1] + (pose.dy || 0)); ctx.translate(531 + 144, 366 + 220); ctx.rotate(pose.tilt || 0); ctx.translate(-(531 + 144), -(366 + 220));
  const hf = HAIR_OFF[C.hair] || [0, 0]; ctx.save(); ctx.translate(342 + hf[0], 190 + hf[1]); part(ctx, 'head/' + C.hair, colors); ctx.restore();
  ctx.save(); ctx.translate(531, 366); part(ctx, 'face/' + pose.face, colors); ctx.restore();
  if (C.beard) { ctx.save(); ctx.translate(495, 518); part(ctx, 'beard/' + C.beard, colors); ctx.restore(); }
  if (C.glasses) { ctx.save(); ctx.translate(419, 421); part(ctx, 'accessory/' + C.glasses, colors); ctx.restore(); }
  ctx.restore(); ctx.restore();
}
