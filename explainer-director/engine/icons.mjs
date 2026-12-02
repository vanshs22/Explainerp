// Icons and logos from real libraries: lucide (2,487 line icons, ISC) and simple-icons (3,476 brand logos, CC0).
// icon(ctx, 'flame', x, y, halfSize, colour, strokePx)   logo(ctx, 'rust', x, y, size, colour?)
import { Path2D } from '@napi-rs/canvas';
import { icons as LUCIDE } from 'lucide';
import * as SI from 'simple-icons';

const ALIAS = { bolt: 'zap', gear: 'settings', window: 'app-window', shield: 'shield', eye: 'eye', laptop: 'laptop', server: 'server', file: 'file', user: 'user', branch: 'git-branch' };
const pascal = (s) => s.replace(/(^|[-_ ])(\w)/g, (_, __, c) => c.toUpperCase());
const SIIDX = new Map(); for (const k of Object.keys(SI)) if (k.startsWith('si')) SIIDX.set(k.slice(2).toLowerCase(), SI[k]);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export const hasIcon = (n) => !!LUCIDE[pascal(ALIAS[n] || n)];
const BALIAS = { godot: 'godotengine', node: 'nodedotjs', nodejs: 'nodedotjs', js: 'javascript', vscode: 'visualstudiocode', unreal: 'unrealengine', gamemaker: 'gamemaker', ae: 'adobeaftereffects' };
export const brand = (n) => { const k = norm(n); return SIIDX.get(BALIAS[k] || k) || SIIDX.get(k.replace(/js$/, 'dotjs')); };

export function icon(ctx, name, x, y, s, color, w = 6, fill = false) {
  const node = LUCIDE[pascal(ALIAS[name] || name)]; if (!node) return false;
  const k = s / 12; ctx.save(); ctx.translate(x - s, y - s); ctx.scale(k, k); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.4, w / k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [tag, a] of node) {
    ctx.beginPath();
    if (tag === 'path') { const p = new Path2D(a.d); if (fill) ctx.fill(p); ctx.stroke(p); continue; }
    if (tag === 'circle') ctx.arc(+a.cx, +a.cy, +a.r, 0, 7);
    else if (tag === 'ellipse') ctx.ellipse(+a.cx, +a.cy, +a.rx, +a.ry, 0, 0, 7);
    else if (tag === 'rect') ctx.roundRect(+a.x, +a.y, +a.width, +a.height, +(a.rx || 0));
    else if (tag === 'line') { ctx.moveTo(+a.x1, +a.y1); ctx.lineTo(+a.x2, +a.y2); }
    else if (tag === 'polyline' || tag === 'polygon') { const p = a.points.trim().split(/[\s,]+/).map(Number); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); if (tag === 'polygon') ctx.closePath(); }
    if (fill) ctx.fill(); ctx.stroke();
  }
  ctx.restore(); return true;
}

// brand logo, centred, `size` px tall; colour defaults to the brand colour (dark brands are lifted by the caller via `fallback`)
export function logo(ctx, name, x, y, size, color) {
  const b = brand(name); if (!b) return false; ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24); ctx.fillStyle = color || '#' + b.hex; ctx.fill(new Path2D(b.path)); ctx.restore(); return b;
}
export const brandHex = (name) => { const b = brand(name); return b ? '#' + b.hex : null; };
export const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
