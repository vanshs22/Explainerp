// Style presets as data, an automatic pick for a topic, and a contrast audit. A film keeps ONE preset. Tokens beyond colour (spacing, camera and
// transition rules, character treatment) are carried here so they travel with the preset and are not scattered in the engine.
import { theme, PALETTES, contrast } from './theme.mjs';

export const STYLES = {
  cream_editorial: { theme: 'cream', palette: 'ember', fonts: { display: 'Archivo Black', body: 'Bricolage Grotesque' }, camera: ['push', 'pull', 'drift'], transitions: ['zoom', 'whip', 'iris', 'wipe', 'dots'], character: 'ravi, warm key light, accent rim', motion: 'calm, springs by role', paper: true, note: 'warm paper, halftone shadows, heavy editorial type, one orange accent' },
  dark_editorial:  { theme: 'black', palette: 'violet', fonts: { display: 'Archivo Black', body: 'Bricolage Grotesque' }, camera: ['push', 'drift'], transitions: ['zoom', 'iris', 'whip'], character: 'ravi, soft back light', motion: 'calm, glow only on the accent', paper: false, note: 'near-black, warm highlights, controlled glow' },
  colourful_host:  { theme: 'white', palette: 'ocean', fonts: { display: 'Archivo Black', body: 'Bricolage Grotesque' }, camera: ['push', 'pull'], transitions: ['whip', 'zoom', 'dots', 'iris'], character: 'ravi, cool rim', motion: 'bolder, larger colour blocks', paper: false, note: 'large colour sections, strong contrast' },
  minimal_product: { theme: 'white', palette: 'teal', fonts: { display: 'Archivo Black', body: 'Bricolage Grotesque' }, camera: ['drift', 'push'], transitions: ['zoom', 'wipe'], character: 'ravi, neutral', motion: 'few transitions, large UI', paper: false, note: 'product-centred, big readable interfaces' },
};

const KW = {
  dark_editorial: /\b(code|coding|developer|dev|cli|terminal|api|security|hack|ai|llm|agent|claude|codex|plugin|open source|github|repo|software|engineer|database|server|linux)\b/gi,
  cream_editorial: /\b(design|designer|ui|ux|typography|writing|story|book|craft|art|editorial|brand|creative|magazine|food|travel|photo)\b/gi,
  colourful_host: /\b(money|finance|invest|health|fitness|learn|school|kids|news|sport|game|music|shopping|travel)\b/gi,
  minimal_product: /\b(product|app|phone|device|saas|dashboard|startup|launch|feature|pricing|tool)\b/gi,
};
// topic text -> {key, ...preset, why}. host films default to cream (the benchmark), plain films to the preset whose words match best.
export function chooseStyle(text, { host = true, prefer } = {}) {
  if (prefer && STYLES[prefer]) return { key: prefer, ...STYLES[prefer], why: 'requested' };
  const score = Object.fromEntries(Object.entries(KW).map(([k, re]) => [k, (text.match(re) || []).length]));
  let best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  if (!best[1]) best = [host ? 'cream_editorial' : 'minimal_product', 0];
  if (host && best[0] === 'minimal_product') best = ['colourful_host', best[1]];
  return { key: best[0], ...STYLES[best[0]], why: best[1] ? `topic words: ${JSON.stringify(score)}` : 'default' };
}

// WCAG audit of the pairs the engine actually draws. min = what the pair needs (small text 4.5, large display 3.0-3.6, bold text on an accent fill 3.0).
export function auditStyle(themeName, palette) {
  const [a1, a2] = PALETTES[palette] || PALETTES.ember, T = theme(themeName, a1, a2);
  const pairs = [['ink on paper', T.ink, T.bg, 7], ['ink on card', T.ink, T.card, 7], ['muted on paper', T.muted, T.bg, 4.5], ['muted on card', T.muted, T.card, 4.5], ['accent text on paper', T.accentText, T.bg, 4.5], ['accent display on paper', T.accentDisplay, T.bg, 3.6], ['text on accent fill', T.onAccent, T.accent, 3.0], ['good on card', T.good, T.card, 3.0], ['bad on card', T.bad, T.card, 3.0]];
  const rows = pairs.map(([n, f, b, min]) => ({ pair: n, ratio: +contrast(f, b).toFixed(2), min, ok: contrast(f, b) >= min }));
  return { theme: themeName, palette, accent: T.accent, rows, ok: rows.every((r) => r.ok), failing: rows.filter((r) => !r.ok).map((r) => r.pair) };
}
