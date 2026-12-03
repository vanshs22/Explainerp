import { GlobalFonts } from '@napi-rs/canvas';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fonts');
let done = false;
export function registerFonts() {
  if (done) return; done = true;
  for (const w of [400, 600, 700, 800, 900]) GlobalFonts.registerFromPath(path.join(dir, `Inter-${w}.woff2`), 'Inter');
  GlobalFonts.registerFromPath(path.join(dir, 'Serif-italic.woff2'), 'Serif');
  for (const w of [500, 700]) GlobalFonts.registerFromPath(path.join(dir, `Mono-${w}.woff2`), 'Mono');
  GlobalFonts.registerFromPath(path.join(dir, 'Hand-700.woff2'), 'Hand');
  GlobalFonts.registerFromPath(path.join(dir, 'ArchivoBlack.ttf'), 'Display'); // headlines, numbers, highlighted words
  GlobalFonts.registerFromPath(path.join(dir, 'Bricolage.ttf'), 'Body'); // the spoken line
}

// One accent per film. Two boards. Everything else is derived so a new accent never breaks contrast.
const mix = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
export const PALETTES = { ember: ['#E8481C', '#FFB020'], ocean: ['#2F6BFF', '#38D5FF'], forest: ['#16A06B', '#C8F848'], violet: ['#6B4EFF', '#FF5ACD'], amber: ['#E89A0C', '#E8481C'], rose: ['#E5486E', '#FFB020'], teal: ['#0E9F8E', '#2F6BFF'] };
export function theme(name = 'white', accent = '#E8481C', accent2) {
  if (name === 'black') { accent = mix(accent, 0.28); if (accent2) accent2 = mix(accent2, 0.1); } // the same accent, lifted so it keeps contrast on a black board
  accent2 = accent2 || accent;
  const white = {
    name, accent, accent2, bg: '#FAF7F2', dot: '#E7E1D6', ink: '#141413', muted: '#7D786E', card: '#FFFFFF', border: '#ECE6DA',
    shadow: 'rgba(60,40,20,0.16)', good: '#2F9E5B', bad: '#D8432F', soft: accent + '1F', onAccent: '#FFFFFF', glow: accent + '14', code: '#16161A', codeInk: '#E9E7E1',
  };
  const black = {
    name, accent, accent2, bg: '#0B0B0F', dot: '#1A1B22', ink: '#F4F2EC', muted: '#8E9099', card: '#15161D', border: '#262833',
    shadow: 'rgba(0,0,0,0.55)', good: '#4ADE80', bad: '#FF5A4E', soft: accent + '26', onAccent: '#0B0B0F', glow: accent + '30', code: '#0E0F14', codeInk: '#E9E7E1',
  };
  // warm paper, like the reference reels: greige base, near-black ink, the accent used sparingly
  const cream = { ...white, bg: '#E8E4D9', dot: '#D9D4C6', muted: '#77726A', card: '#FBFAF5', border: '#D5CFC0', shadow: 'rgba(40,30,15,0.20)' };
  return name === 'black' ? black : name === 'cream' ? cream : white;
}

// Layout slots (1080x1920). Host style leaves the lower 30% to the host; board style gives the stage the room.
export function layout(style) {
  const host = style === 'host';
  return {
    W: 1080, H: 1920,
    stage: host ? { x: 60, y: 410, w: 960, h: 880 } : { x: 60, y: 330, w: 960, h: 1130 },
    caption: host ? { x: 60, y: 180, w: 960, h: 210, pos: 'top' } : { x: 60, y: 1500, w: 960, h: 260, pos: 'bottom' },
    host: { x: 690, y: 1985, scale: 0.8 },
  };
}
