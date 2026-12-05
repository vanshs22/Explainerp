import { GlobalFonts } from '@napi-rs/canvas';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fonts');
let done = false;
// Font pairs. Family names stay 'Display' and 'Body' so the devices never change; a pair decides which files they point at (set once, before the first frame).
export const FONT_PAIRS = {
  editorial:   { dw: 400, display: ['ArchivoBlack.ttf'], body: ['BricolageText.ttf'], note: 'heavy editorial display + a warm grotesque body' },
  grotesque:   { dw: 400, display: ['Bricolage.ttf'], body: ['Inter-600.woff2'], note: 'a heavy rounded grotesque for headlines + a neutral body' },
  documentary: { dw: 400, display: ['Serif-italic.woff2'], body: ['Inter-600.woff2'], note: 'serif italic headlines + a neutral body' },
};
export const FONT = { display: 'Display', body: 'Body', pair: 'editorial', dw: 400 }; // dw: the CSS weight to ask for on 'Display' (Inter is one variable file, so it needs 900; the static display fonts need 400)
export function registerFonts(pair = 'editorial') {
  if (done) return FONT; done = true; if (!FONT_PAIRS[pair]) pair = 'editorial'; FONT.pair = pair; FONT.dw = FONT_PAIRS[pair].dw; FONT.display = 'Display'; FONT.body = pair === 'editorial' ? 'Body' : 'Inter';
  for (const w of [400, 600, 700, 800, 900]) GlobalFonts.registerFromPath(path.join(dir, `Inter-${w}.woff2`), 'Inter');
  GlobalFonts.registerFromPath(path.join(dir, 'Serif-italic.woff2'), 'Serif');
  for (const w of [500, 700]) GlobalFonts.registerFromPath(path.join(dir, `Mono-${w}.woff2`), 'Mono');
  GlobalFonts.registerFromPath(path.join(dir, 'Hand-700.woff2'), 'Hand');
  for (const [fam, key] of [['Display', 'display'], ['Body', 'body']]) { const f = FONT_PAIRS[pair][key][0]; if (/^Inter-/.test(f)) for (const w of [400, 600, 700, 800, 900]) GlobalFonts.registerFromPath(path.join(dir, `Inter-${w}.woff2`), fam); else GlobalFonts.registerFromPath(path.join(dir, f), fam); } // Inter ships as one variable file per weight name: register every weight so a request for 900 finds it
  GlobalFonts.registerFromPath(path.join(dir, 'Bricolage.ttf'), 'BodyHeavy');
  return FONT;
}

// WCAG contrast. Text colours are derived from the fill colours so a new accent can never fail 4.5:1 on its board.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const toHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
// move fg toward black (light board) or white (dark board) in small steps until it reaches `min`; hue is kept
export function ensure(fg, bg, min = 4.5) {
  const to = lum(bg) > 0.4 ? [10, 10, 10] : [255, 255, 255]; let c = rgb(fg), k = 0;
  while (contrast(toHex(c), bg) < min && k < 1) { k += 0.02; c = rgb(fg).map((v, i) => v + (to[i] - v) * k); }
  return toHex(c);
}

// One accent per film. Two boards. Everything else is derived so a new accent never breaks contrast.
const mix = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
export const PALETTES = { crimson: ['#C62839', '#F59E0B'], indigo: ['#4F46E5', '#22D3EE'], graphite: ['#3F4C63', '#F2A93B'], gold: ['#B7791F', '#2F6BFF'], ember: ['#E8481C', '#FFB020'], ocean: ['#2F6BFF', '#38D5FF'], forest: ['#16A06B', '#C8F848'], violet: ['#6B4EFF', '#FF5ACD'], amber: ['#E89A0C', '#E8481C'], rose: ['#E5486E', '#FFB020'], teal: ['#0E9F8E', '#2F6BFF'] };
export function theme(name = 'white', accent = '#E8481C', accent2) {
  if (name === 'black') { accent = mix(accent, 0.28); if (accent2) accent2 = mix(accent2, 0.1); } // the same accent, lifted so it keeps contrast on a black board
  accent2 = accent2 || accent;
  const white = {
    name, accent, accent2, bg: '#FAF7F2', dot: '#E7E1D6', ink: '#141413', muted: '#7D786E', card: '#FFFFFF', border: '#ECE6DA',
    shadow: 'rgba(60,40,20,0.16)', good: '#2F9E5B', bad: '#D8432F', soft: accent + '1F', onAccent: '#FFFFFF', glow: accent + '14', code: '#16161A', codeInk: '#E9E7E1',
  };
  const black = {
    name, accent, accent2, bg: '#0B0B0F', dot: '#1A1B22', ink: '#F4F2EC', muted: '#9A9CA6', card: '#1D1F29', border: '#34374A',
    shadow: 'rgba(0,0,0,0.55)', good: '#4ADE80', bad: '#FF5A4E', soft: accent + '26', onAccent: '#0B0B0F', glow: accent + '30', code: '#0E0F14', codeInk: '#E9E7E1',
  };
  // warm paper, like the reference reels: greige base, near-black ink, the accent used sparingly
  const cream = { ...white, bg: '#E8E4D9', dot: '#D9D4C6', muted: '#77726A', card: '#FBFAF5', border: '#D5CFC0', shadow: 'rgba(40,30,15,0.20)' };
  const T = name === 'black' ? black : name === 'cream' ? cream : white;
  if (name !== 'black') T.onAccent = contrast('#FFFFFF', T.accent) >= 3.0 ? '#FFFFFF' : '#141413';
  T.accentText = ensure(T.accent, T.bg, 4.5); T.accentDisplay = ensure(T.accent, T.bg, 3.6); /* large display type needs 3:1; 3.6 keeps a margin and the colour */ T.accent2Text = ensure(T.accent2, T.bg, 4.5); T.muted = ensure(T.muted, T.bg, 4.5);
  return T;
}

// Scene compositions (host style). Each one is a stage rect for the blocks plus a host placement; slot arrays [x,y,w,h] are relative to the stage.
// flip mirrors the host so he sits on the left. furn=false hides the persistent widgets for that scene.
export const COMPS = {
  stack:     { stage: { x: 60, y: 430, w: 960, h: 880 }, host: { x: 770, y: 1566, scale: 0.72 }, furn: true },
  hero:      { stage: { x: 60, y: 430, w: 960, h: 1060 }, host: { x: 810, y: 1690, scale: 0.6 }, furn: true },
  left:      { stage: { x: 60, y: 430, w: 960, h: 880 }, host: { x: 300, y: 1566, scale: 0.72, flip: true }, furn: false },
  close:     { stage: { x: 60, y: 430, w: 960, h: 700 }, host: { x: 540, y: 1520, scale: 1.04 }, furn: false },
  full:      { stage: { x: 60, y: 430, w: 960, h: 1240 }, host: { x: 890, y: 1925, scale: 0.55 }, furn: false },
  statement: { stage: { x: 60, y: 430, w: 960, h: 1000 }, host: { x: 880, y: 1750, scale: 0.62 }, furn: false, color: true },
};

// Plain (board) films have no host: the stage runs from under the eyebrow to above the captions, which sit low (see layout()). Same names as the host comps where they make sense.
export const COMPS_BOARD = {
  stack:     { stage: { x: 60, y: 330, w: 960, h: 1130 }, furn: false },
  hero:      { stage: { x: 60, y: 300, w: 960, h: 1180 }, furn: false },
  full:      { stage: { x: 60, y: 260, w: 960, h: 1220 }, furn: false },
  statement: { stage: { x: 60, y: 330, w: 960, h: 1130 }, furn: false, color: true },
};
export const compsFor = (style) => (style === 'host' ? COMPS : COMPS_BOARD);

// Layout slots (1080x1920). Host style leaves the lower 30% to the host; board style gives the stage the room.
export function layout(style) {
  const host = style === 'host';
  return {
    W: 1080, H: 1920,
    stage: host ? { x: 60, y: 430, w: 960, h: 880 } : { x: 60, y: 330, w: 960, h: 1130 },
    caption: host ? { x: 60, y: 150, w: 960, h: 250, pos: 'top' } : { x: 60, y: 1500, w: 960, h: 260, pos: 'bottom' },
    host: { x: 690, y: 1985, scale: 0.8 },
  };
}
