// Small vector icon set (props). Each draws inside a box of half-size s centred on (x,y), stroke-based so it follows the theme.
// Generic shapes only: no brand logos.
export const ICONS = {
  star: (c, s) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.45 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); },
  code: (c, s) => { c.moveTo(-s * 0.35, -s * 0.6); c.lineTo(-s * 0.9, 0); c.lineTo(-s * 0.35, s * 0.6); c.moveTo(s * 0.35, -s * 0.6); c.lineTo(s * 0.9, 0); c.lineTo(s * 0.35, s * 0.6); c.moveTo(s * 0.12, -s * 0.75); c.lineTo(-s * 0.12, s * 0.75); },
  check: (c, s) => { c.moveTo(-s * 0.8, 0); c.lineTo(-s * 0.2, s * 0.6); c.lineTo(s * 0.8, -s * 0.6); },
  search: (c, s) => { c.arc(-s * 0.15, -s * 0.15, s * 0.6, 0, 7); c.moveTo(s * 0.3, s * 0.3); c.lineTo(s * 0.9, s * 0.9); },
  play: (c, s) => { c.moveTo(-s * 0.55, -s * 0.8); c.lineTo(s * 0.8, 0); c.lineTo(-s * 0.55, s * 0.8); c.closePath(); },
  lock: (c, s) => { c.roundRect(-s * 0.7, -s * 0.1, s * 1.4, s * 0.9, s * 0.15); c.moveTo(-s * 0.4, -s * 0.1); c.arc(0, -s * 0.1, s * 0.4, Math.PI, 0); },
  globe: (c, s) => { c.arc(0, 0, s * 0.85, 0, 7); c.moveTo(-s * 0.85, 0); c.lineTo(s * 0.85, 0); c.moveTo(0, -s * 0.85); c.ellipse(0, 0, s * 0.4, s * 0.85, 0, -Math.PI / 2, Math.PI * 1.5); },
  laptop: (c, s) => { c.roundRect(-s * 0.7, -s * 0.65, s * 1.4, s * 0.95, s * 0.1); c.moveTo(-s * 0.95, s * 0.55); c.lineTo(s * 0.95, s * 0.55); },
  window: (c, s) => { c.roundRect(-s * 0.85, -s * 0.7, s * 1.7, s * 1.4, s * 0.12); c.moveTo(-s * 0.85, -s * 0.3); c.lineTo(s * 0.85, -s * 0.3); c.moveTo(-s * 0.55, -s * 0.5); c.lineTo(-s * 0.5, -s * 0.5); },
  terminal: (c, s) => { c.roundRect(-s * 0.85, -s * 0.7, s * 1.7, s * 1.4, s * 0.12); c.moveTo(-s * 0.5, -s * 0.2); c.lineTo(-s * 0.1, s * 0.1); c.lineTo(-s * 0.5, s * 0.4); c.moveTo(0, s * 0.4); c.lineTo(s * 0.45, s * 0.4); },
  server: (c, s) => { c.roundRect(-s * 0.8, -s * 0.8, s * 1.6, s * 0.7, s * 0.1); c.roundRect(-s * 0.8, s * 0.1, s * 1.6, s * 0.7, s * 0.1); c.moveTo(-s * 0.5, -s * 0.45); c.lineTo(-s * 0.4, -s * 0.45); c.moveTo(-s * 0.5, s * 0.45); c.lineTo(-s * 0.4, s * 0.45); },
  bolt: (c, s) => { c.moveTo(s * 0.2, -s * 0.9); c.lineTo(-s * 0.55, s * 0.1); c.lineTo(0, s * 0.1); c.lineTo(-s * 0.2, s * 0.9); c.lineTo(s * 0.55, -s * 0.15); c.lineTo(0, -s * 0.15); c.closePath(); },
  gear: (c, s) => { c.arc(0, 0, s * 0.35, 0, 7); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.moveTo(Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6); c.lineTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9); } c.moveTo(s * 0.6, 0); c.arc(0, 0, s * 0.6, 0, 7); },
  user: (c, s) => { c.arc(0, -s * 0.35, s * 0.35, 0, 7); c.moveTo(-s * 0.75, s * 0.85); c.quadraticCurveTo(0, -s * 0.2, s * 0.75, s * 0.85); },
  file: (c, s) => { c.moveTo(-s * 0.6, -s * 0.9); c.lineTo(s * 0.2, -s * 0.9); c.lineTo(s * 0.6, -s * 0.5); c.lineTo(s * 0.6, s * 0.9); c.lineTo(-s * 0.6, s * 0.9); c.closePath(); c.moveTo(-s * 0.3, s * 0.2); c.lineTo(s * 0.3, s * 0.2); },
  eye: (c, s) => { c.moveTo(-s * 0.95, 0); c.quadraticCurveTo(0, -s * 0.9, s * 0.95, 0); c.quadraticCurveTo(0, s * 0.9, -s * 0.95, 0); c.moveTo(s * 0.3, 0); c.arc(0, 0, s * 0.3, 0, 7); },
  shield: (c, s) => { c.moveTo(0, -s * 0.95); c.lineTo(s * 0.75, -s * 0.6); c.lineTo(s * 0.7, s * 0.2); c.quadraticCurveTo(s * 0.5, s * 0.7, 0, s * 0.95); c.quadraticCurveTo(-s * 0.5, s * 0.7, -s * 0.7, s * 0.2); c.lineTo(-s * 0.75, -s * 0.6); c.closePath(); },
};
export function icon(ctx, name, x, y, s, color, w = 6, fill = false) {
  const f = ICONS[name]; if (!f) return; ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); f(ctx, s); if (fill || name === 'star' || name === 'bolt') ctx.fill(); else ctx.stroke(); ctx.restore();
}
