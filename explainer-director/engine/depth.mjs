// Depth system. Every block lives on a plane (0 far .. 1 near). One camera (zoom + pan, following the points the scene is about) moves every plane by its own
// amount, which is parallax; a block's shadow comes from its real silhouette (contact + ambient), sized by its plane; a block may be tilted in depth
// (perspective warp). It is 2.5D by design: the renderer is a CPU canvas, so there is no GL and no Three.js; this gives the same cues without it.
import { createCanvas } from '@napi-rs/canvas';
import { clamp, lerp, ease } from './core.mjs';

export const DEPTH = { bigicon: 0.6, hero: 0.45, kinetic: 0.45, stat: 0.5, timeline: 0.5, progress: 0.5, repo: 0.65, table: 0.6, chat: 0.6, profile: 0.65, code: 0.6, tiles: 0.6, steps: 0.6, checklist: 0.6, versus: 0.6, chart: 0.6, flow: 0.6, hub: 0.6, shot: 0.7, slider: 0.7, magnify: 0.7, collage: 0.75, phone: 0.8, notify: 0.9, callout: 0.95 };
export const depthOf = (b) => (b.depth ?? DEPTH[b.type] ?? 0.6);
// types whose device draws a card-like silhouette that should cast a shadow
export const SHADOWED = new Set(['repo', 'table', 'chat', 'profile', 'code', 'phone', 'collage', 'shot', 'slider', 'magnify', 'notify', 'tiles', 'chart', 'versus', 'steps', 'checklist', 'flow', 'hub', 'bigicon']);

// scene camera at time t: zoom z, and the focus point f it is looking at. focus path = [[t, x, y], ...] (arrive at each point on its time, ease between)
export function focusAt(path, t, fallback) {
  if (!path || !path.length) return fallback; let j = 0; while (j + 1 < path.length && t >= path[j + 1][0] - 0.1) j++; // the move to a point starts 0.1 s before its word and settles over 0.7 s: the camera lands with the event, not ahead of it
  if (j === 0) return [path[0][1], path[0][2]]; const a = path[j - 1], b = path[j], k = ease.soft(clamp((t - (b[0] - 0.1)) / 0.7)); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}
// per-plane camera transform: nearer planes zoom and pan more
export function applyPlane(ctx, cam, depth, mid, R, W = 1080, margin = 44) {
  const kz = 0.55 + 0.9 * depth, kp = 0.4 + 1.2 * depth; let z = 1 + (cam.z - 1) * kz, px = cam.pan[0] * kp, py = cam.pan[1] * kp;
  if (R) for (let i = 0; i < 4; i++) { // safe zone: a near plane zooms and pans more, so shrink both until the block's edges stay inside the margins
    const l = (R.x - mid[0] - px) * z, r = (R.x + R.w - mid[0] - px) * z, out = Math.max(Math.abs(l), Math.abs(r)) - (W / 2 - margin); if (out <= 0) break; z = Math.max(1, z - out / Math.max(Math.abs(l), Math.abs(r)) * z); px *= 0.6;
  }
  ctx.translate(mid[0], mid[1]); ctx.scale(z, z); ctx.translate(-mid[0] - px, -mid[1] - py);
}
export const panFrom = (f, mid, z) => { const k = clamp((z - 1) * 3.5, 0, 0.45); return [(f[0] - mid[0]) * k, (f[1] - mid[1]) * k]; };

let SCR = null; const scratch = (w, h) => { if (!SCR || SCR.width < w || SCR.height < h) SCR = createCanvas(Math.max(w, SCR ? SCR.width : 0, 1300), Math.max(h, SCR ? SCR.height : 0, 1600)); return SCR; };
// Draw `fn(ctx)` (absolute coordinates) into a scratch canvas covering rect R + margin m, then hand back {cv, ox, oy, w, h}.
export function capture(R, m, fn) { const w = Math.ceil(R.w + 2 * m), h = Math.ceil(R.h + 2 * m), cv = scratch(w, h), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); const ox = R.x - m, oy = R.y - m; g.save(); g.translate(-ox, -oy); fn(g); g.restore(); return { cv, ox, oy, w, h }; }

// the shadow of what was drawn: ambient (soft, large, offset away from the key light) + contact (tight). Drawn alone via the far-offset trick, then the image.
export function shadowFor(ctx, cap, depth, th, lighting, alpha = 1) {
  const dark = th.name === 'black', L = lighting || { key: [-0.5, -0.7], contact: 0.28, ambient: 0.3, softness: 1 }, halftone = th.name === 'cream';
  const amb = (dark ? 0.34 : 0.16) * (0.5 + depth) * (halftone ? 0.5 : 1) * (L.softness || 1), con = halftone ? 0 : (dark ? 0.5 : 0.26) * (0.6 + 0.5 * depth) * (L.contact / 0.28);
  const col = dark ? '0,0,0' : '48,30,12', far = 4000, kx = -L.key[0], ky = -L.key[1];
  ctx.save(); ctx.globalAlpha *= alpha; ctx.shadowColor = `rgba(${col},${amb})`; ctx.shadowBlur = 26 + 60 * depth; ctx.shadowOffsetX = far + kx * (10 + 26 * depth); ctx.shadowOffsetY = ky * (16 + 40 * depth); ctx.drawImage(cap.cv, 0, 0, cap.w, cap.h, cap.ox - far, cap.oy, cap.w, cap.h);
  if (con > 0) { ctx.shadowColor = `rgba(${col},${con})`; ctx.shadowBlur = 5 + 8 * depth; ctx.shadowOffsetX = far + kx * 3; ctx.shadowOffsetY = ky * (3 + 5 * depth); ctx.drawImage(cap.cv, 0, 0, cap.w, cap.h, cap.ox - far, cap.oy, cap.w, cap.h); }
  ctx.restore();
}
export function blit(ctx, cap, alpha = 1) { ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(cap.cv, 0, 0, cap.w, cap.h, cap.ox, cap.oy, cap.w, cap.h); ctx.restore(); }

// perspective: tilt the captured block about its vertical axis by `deg` (positive: the right edge recedes). Strips of 3 px, each scaled by its distance.
export function blitTilt(ctx, cap, R, deg, alpha = 1) {
  const th = (deg * Math.PI) / 180, k = Math.sin(th) * 0.55, c = Math.max(0.55, Math.cos(th)), cx = R.x + R.w / 2, cy = R.y + R.h / 2, x0 = R.x - 140, x1 = R.x + R.w + 140; ctx.save(); ctx.globalAlpha *= alpha;
  for (let x = x0; x < x1; x += 3) { const u = (x - cx), f = 1 / (1 + (u / R.w) * k * 2), dx = cx + u * c * (0.5 + 0.5 * f), sh = (cap.h) * f; ctx.drawImage(cap.cv, x - cap.ox, 0, 3, cap.h, dx, cy - ((cy - cap.oy) * f), 3.2, sh); }
  ctx.restore();
}
