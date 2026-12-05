// Closed outlines with the same number of points, so one can turn into another. Every outline is resampled by arc length and starts at the top, clockwise.
const N = 120, TAU = Math.PI * 2;
const norm = (pts) => { const m = Math.max(...pts.map(([x, y]) => Math.hypot(x, y))) || 1; return pts.map(([x, y]) => [x / m, y / m]); };
function resample(poly) {
  const P = poly.concat([poly[0]]), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const tot = L[L.length - 1], out = []; let j = 1;
  for (let k = 0; k < N; k++) { const d = (k / N) * tot; while (j < L.length - 1 && L[j] < d) j++; const f = (d - L[j - 1]) / Math.max(1e-9, L[j] - L[j - 1]); out.push([P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f]); }
  let area = 0; for (let i = 0; i < N; i++) { const a = out[i], b = out[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) out.reverse(); // clockwise on screen (y down)
  let s = 0, best = 1e9; out.forEach(([x, y], i) => { const a = Math.atan2(x, -y); const d = Math.abs(((a + Math.PI * 2) % TAU)); if (d < best) { best = d; s = i; } }); return norm(out.slice(s).concat(out.slice(0, s)));
}
const ring = (f, n = 240) => Array.from({ length: n }, (_, i) => f((i / n) * TAU));
const RAW = {
  circle: () => ring((t) => [Math.sin(t), -Math.cos(t)]),
  square: () => ring((t) => { const x = Math.sin(t), y = -Math.cos(t), k = Math.pow(Math.pow(Math.abs(x), 8) + Math.pow(Math.abs(y), 8), 1 / 8); return [x / k, y / k]; }),
  star: () => ring((t) => { const r = 0.5 + 0.5 * Math.pow(Math.abs(Math.cos(2.5 * t)), 0.6); return [Math.sin(t) * r, -Math.cos(t) * r]; }),
  heart: () => ring((t) => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]),
  blob: () => ring((t) => { const r = 1 + 0.26 * Math.sin(3 * t + 0.6) + 0.17 * Math.sin(5 * t + 2.1) + 0.09 * Math.sin(9 * t); return [Math.sin(t) * r, -Math.cos(t) * r]; }),
  bolt: () => [[-0.1, -1], [0.55, -1], [0.15, -0.15], [0.7, -0.15], [-0.35, 1], [-0.05, 0.12], [-0.6, 0.12]],
  tick: () => [[-0.95, 0.05], [-0.62, -0.28], [-0.25, 0.1], [0.62, -0.78], [0.95, -0.45], [-0.25, 0.78]],
  arrow: () => [[-1, -0.3], [0.1, -0.3], [0.1, -0.75], [1, 0], [0.1, 0.75], [0.1, 0.3], [-1, 0.3]],
  bars: () => [[-1, 1], [-1, 0.1], [-0.55, 0.1], [-0.55, 1], [-0.35, 1], [-0.35, -0.35], [0.1, -0.35], [0.1, 1], [0.3, 1], [0.3, -0.85], [0.75, -0.85], [0.75, 1]],
  funnel: () => [[-1, -0.85], [1, -0.85], [0.18, 0.1], [0.18, 0.9], [-0.18, 0.9], [-0.18, 0.1]],
};
const CACHE = {}; export const shape = (name) => (CACHE[name] = CACHE[name] || resample((RAW[name] || RAW.star)())); export const SHAPES = Object.keys(RAW);
export const morphPts = (a, b, k) => a.map(([x, y], i) => [x + (b[i][0] - x) * k, y + (b[i][1] - y) * k]);
// a word that names what the scene is about -> the shape it settles into
const MAP = [[/direction|path|toward|next|forward|route/, 'arrow'], [/fix|clean|done|ready|solved|works|correct|check/, 'tick'], [/grow|growth|stars|rise|up|more|chart|data|numbers?/, 'bars'], [/filter|narrow|funnel|sort|pick|picks|select/, 'funnel'], [/love|favorite|care|human/, 'heart'], [/fast|speed|instant|power|energy|spark/, 'bolt'], [/box|container|block|app|product|screen/, 'square']];
export const shapeFor = (words) => { for (const w of words) for (const [re, s] of MAP) if (re.test(String(w).toLowerCase())) return s; return null; }; // null: nothing in the sentence maps to a shape, so the scene stays typographic
