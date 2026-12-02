// Shared math + drawing helpers. All coordinates are in a 1080x1920 design space; the renderer scales.
import { loadImage } from '@napi-rs/canvas';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  lin: (t) => t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t, s = 0.8) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2), // overshoot ~1.5%: settles, does not bounce
  in: (t) => t * t * t,
};
// progress of t inside [t0, t0+d], eased, clamped 0..1
export const P = (t, t0, d, e = ease.out) => e(clamp((t - t0) / d));
export const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const imgCache = new Map();
export async function img(path) {
  if (!imgCache.has(path)) imgCache.set(path, loadImage(path).catch(() => null));
  return imgCache.get(path);
}

export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// cover-fit an image into a rounded rect
export function drawCover(ctx, im, x, y, w, h, r = 0, focus = [0.5, 0.5], zoom = 1) {
  if (!im) return;
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  const s = Math.max(w / im.width, h / im.height) * zoom;
  const dw = im.width * s, dh = im.height * s;
  ctx.drawImage(im, x - (dw - w) * focus[0], y - (dh - h) * focus[1], dw, dh);
  ctx.restore();
}

export function wrap(ctx, text, maxW) {
  const lines = []; let cur = '';
  for (const w of String(text).split(/\s+/)) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

// hand-drawn stroke: polyline that draws itself (p 0..1) with a slight wobble. pts = [[x,y],...]
export function pen(ctx, pts, p, { w = 8, color = '#e33', seed = 1, wob = 2.2 } = {}) {
  if (p <= 0) return;
  const r = rng(seed * 977);
  let total = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
  let left = total * clamp(p);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const f = Math.min(1, left / seg[i - 1]); left -= seg[i - 1];
    const x = lerp(pts[i - 1][0], pts[i][0], f) + (r() - 0.5) * wob, y = lerp(pts[i - 1][1], pts[i][1], f) + (r() - 0.5) * wob;
    ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.restore();
}
export const ellipsePts = (cx, cy, rx, ry, a0 = -2.2, turns = 1.08, n = 40) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (i / n) * turns * Math.PI * 2; return [cx + Math.cos(a) * rx * (1 + 0.04 * Math.sin(a * 2)), cy + Math.sin(a) * ry]; });
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const compact = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(Math.round(n)));
