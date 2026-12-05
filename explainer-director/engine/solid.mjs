// A real 3D object on a CPU canvas: a slab (the captured device as its front face, a lit metal rim for its thickness) seen through a perspective camera.
// WebGL is not available here (headless gl cannot create a context), so the front face is a textured grid drawn as small affine triangles; at 6 x 8 cells the error is under a pixel.
const rot = (p, a, b) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); let [x, y, z] = p; [x, z] = [x * ca + z * sa, -x * sa + z * ca]; [y, z] = [y * cb - z * sb, y * sb + z * cb]; return [x, y, z]; };
function tri(ctx, img, s, d) { // draw img's triangle s (source px) onto triangle d, affine
  const [[x0, y0], [x1, y1], [x2, y2]] = s, [[u0, v0], [u1, v1], [u2, v2]] = d, det = (x0 - x2) * (y1 - y2) - (x1 - x2) * (y0 - y2); if (Math.abs(det) < 1e-6) return;
  const a = ((u0 - u2) * (y1 - y2) - (u1 - u2) * (y0 - y2)) / det, c = ((x0 - x2) * (u1 - u2) - (x1 - x2) * (u0 - u2)) / det, b = ((v0 - v2) * (y1 - y2) - (v1 - v2) * (y0 - y2)) / det, dd = ((x0 - x2) * (v1 - v2) - (x1 - x2) * (v0 - v2)) / det, e = u2 - a * x2 - c * y2, f = v2 - b * x2 - dd * y2;
  const cx = (u0 + u1 + u2) / 3, cy = (v0 + v1 + v2) / 3, g = (p) => [p[0] + (p[0] - cx) * 0.012 + Math.sign(p[0] - cx) * 0.5, p[1] + (p[1] - cy) * 0.012 + Math.sign(p[1] - cy) * 0.5]; // grow 0.5 px: no seams
  ctx.save(); ctx.beginPath(); const A = g(d[0]), B = g(d[1]), C = g(d[2]); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.closePath(); ctx.clip(); ctx.transform(a, b, c, dd, e, f); ctx.drawImage(img, 0, 0); ctx.restore();
}
// cap = {cv, ox, oy} from depth.capture; R = the block's rect; o = {rotY, rotX (degrees), thick (px), F (camera distance)}; key = light direction
export function drawSlab(ctx, cap, R, o, th, key = [-0.5, -0.7]) {
  const a = (o.rotY * Math.PI) / 180, b = (o.rotX * Math.PI) / 180, F = o.F || 1700, hw = R.w / 2, hh = R.h / 2, cx = R.x + hw, cy = R.y + hh, T = o.thick || 36, GX = 6, GY = 8;
  const P = (x, y, z) => { const [X, Y, Z] = rot([x, y, z], a, b), s = F / (F + Z); return [cx + X * s, cy + Y * s, Z]; };
  const L = (() => { const l = [key[0] * -1, key[1] * -1, -0.6], n = Math.hypot(...l); return l.map((v) => v / n); })();
  // soft contact shadow on the page under the object
  const sp = P(0, hh * 0.98, 0); ctx.save(); const g = ctx.createRadialGradient(sp[0], sp[1] + 30, 10, sp[0], sp[1] + 30, hw * 1.15); g.addColorStop(0, th.name === 'black' ? 'rgba(0,0,0,0.5)' : 'rgba(40,25,10,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.translate(0, 0); ctx.scale(1, 1); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sp[0], sp[1] + 40, hw * 1.05, 46, 0, 0, 7); ctx.fill(); ctx.restore();
  // the rim: four side faces, drawn when they face the camera, shaded by the key light
  const front = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], faces = [{ n: [0, -1, 0], e: [0, 1] }, { n: [1, 0, 0], e: [1, 2] }, { n: [0, 1, 0], e: [2, 3] }, { n: [-1, 0, 0], e: [3, 0] }];
  for (const f of faces) { const nn = rot(f.n, a, b); if (nn[2] >= -0.02) continue; const [i, j] = f.e, p = [P(front[i][0], front[i][1], 0), P(front[j][0], front[j][1], 0), P(front[j][0], front[j][1], T), P(front[i][0], front[i][1], T)], lit = Math.max(0, nn[0] * L[0] + nn[1] * L[1] + nn[2] * L[2]) * 0.5 + 0.28, c = Math.round(26 + 70 * lit);
    ctx.fillStyle = `rgb(${c},${c},${c + 8})`; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let k = 1; k < 4; k++) ctx.lineTo(p[k][0], p[k][1]); ctx.closePath(); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${0.1 + 0.2 * lit})`; ctx.lineWidth = 1.4; ctx.stroke(); }
  // the front face: a textured grid
  const grid = []; for (let j = 0; j <= GY; j++) { grid.push([]); for (let i = 0; i <= GX; i++) grid[j].push(P(-hw + (i / GX) * R.w, -hh + (j / GY) * R.h, 0)); }
  const sx = (i) => R.x - cap.ox + (i / GX) * R.w, sy = (j) => R.y - cap.oy + (j / GY) * R.h;
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]; tri(ctx, cap.cv, [[sx(i), sy(j)], [sx(i + 1), sy(j)], [sx(i + 1), sy(j + 1)]], [q[0], q[1], q[2]]); tri(ctx, cap.cv, [[sx(i), sy(j)], [sx(i + 1), sy(j + 1)], [sx(i), sy(j + 1)]], [q[0], q[2], q[3]]); }
  // glass: a sheen that slides across the front as the object turns
  const c0 = grid[0][0], c1 = grid[GY][GX]; ctx.save(); ctx.beginPath(); ctx.moveTo(grid[0][0][0], grid[0][0][1]); ctx.lineTo(grid[0][GX][0], grid[0][GX][1]); ctx.lineTo(grid[GY][GX][0], grid[GY][GX][1]); ctx.lineTo(grid[GY][0][0], grid[GY][0][1]); ctx.closePath(); ctx.clip();
  const sh = ctx.createLinearGradient(c0[0], c0[1], c1[0], c1[1]), pos = 0.5 + Math.sin(a) * 0.9; sh.addColorStop(Math.max(0, Math.min(1, pos - 0.22)), 'rgba(255,255,255,0)'); sh.addColorStop(Math.max(0, Math.min(1, pos)), `rgba(255,255,255,${0.12 + 0.1 * Math.abs(Math.sin(a))})`); sh.addColorStop(Math.max(0, Math.min(1, pos + 0.22)), 'rgba(255,255,255,0)'); ctx.fillStyle = sh; ctx.fillRect(R.x - 200, R.y - 200, R.w + 400, R.h + 400); ctx.restore();
}
