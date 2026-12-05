// Visual identity: decided from what the film is about, how it feels, who it is for and which background was asked for. Presentation (host / plain) is a
// separate choice and is never an input here. Output: palette, theme, font pair, colour grade, lighting and shadow, music character, all audited for contrast.
import { theme, PALETTES } from './theme.mjs'; import { auditStyle } from './style.mjs';

const LEX = {
  domain: {
    tech: /\b(code|coding|developer|software|api|cli|terminal|github|repo|plugin|agent|llm|ai|database|server|app|bug|deploy|open source|framework|skill|claude|codex)\b/gi,
    finance: /\b(money|price|pay|payment|bank|invest|stock|market|tax|cost|revenue|profit|budget|loan|checkout|customers?|sales?|pricing)\b/gi,
    health: /\b(health|doctor|body|sleep|brain|cell|disease|medicine|diet|fitness|stress|heart|virus|biolog\w*)\b/gi,
    science: /\b(science|space|physics|energy|climate|planet|atom|research|experiment|chemistry|data|study)\b/gi,
    education: /\b(learn|learning|school|teach|student|lesson|course|skill|study|guide|beginner|tutorial)\b/gi,
    creative: /\b(design|designer|ui|ux|typography|color|colour|brand|art|story|writing|creative|photo|video|music|film|layout)\b/gi,
    security: /\b(security|hack|hacker|breach|privacy|attack|malware|scam|fraud|risk|threat|password|leak)\b/gi,
    consumer: /\b(food|travel|home|shopping|phone|game|gaming|fashion|pet|family|fun|free|gift)\b/gi,
    news: /\b(history|war|election|law|news|city|country|economy|crisis|policy|report|documentary)\b/gi,
  },
  tone: {
    playful: /\b(fun|free|easy|cool|wow|amazing|love|play|simple|quick|tiny|cute)\b|!/gi,
    serious: /\b(risk|warn|warning|danger|problem|catch|law|crisis|loss|fail|fails|broken|unsigned|never|threat)\b/gi,
    energetic: /\b(fast|faster|instant|new|launch|viral|boost|power|massive|thousand|million|stars|days)\b/gi,
    calm: /\b(guide|learn|steady|simple|gentle|clear|basics|understand|explain)\b/gi,
    cinematic: /\b(history|future|world|story|journey|rise|fall|empire|universe|century)\b/gi,
    suspense: /\b(secret|hidden|mystery|expose|exposes|truth|nobody|reveal|behind)\b/gi,
  },
};
const count = (re, t) => (t.match(re) || []).length;
const top = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]);

// domain -> candidate palettes, best first (the first one that passes the contrast audit on the chosen theme wins)
const PAL = { tech: { light: ['ember', 'indigo', 'teal'], dark: ['violet', 'indigo', 'ocean', 'teal'] }, finance: ['forest', 'gold', 'teal', 'indigo'], health: ['teal', 'rose', 'forest'], science: ['indigo', 'ocean', 'teal'], education: ['amber', 'ocean', 'forest'], creative: ['ember', 'rose', 'violet'], security: ['crimson', 'ember', 'graphite'], consumer: ['rose', 'ember', 'amber'], news: ['graphite', 'crimson', 'gold'] };
const FONTS = { tech: 'editorial', finance: 'grotesque', science: 'grotesque', security: 'grotesque', health: 'editorial', education: 'editorial', creative: 'editorial', consumer: 'editorial', news: 'documentary' };
const GRADE = { // contrast c, warm, cool, saturation, lift (see tools/make_lut.py); strength k is fixed there
  playful: { c: 0.18, warm: 0.012, cool: 0.006, sat: 1.12, lift: 0.0 }, serious: { c: 0.22, warm: 0.004, cool: 0.02, sat: 0.96, lift: 0.01 }, energetic: { c: 0.2, warm: 0.008, cool: 0.012, sat: 1.14, lift: 0.0 },
  calm: { c: 0.12, warm: 0.01, cool: 0.01, sat: 1.0, lift: 0.006 }, cinematic: { c: 0.26, warm: 0.014, cool: 0.024, sat: 1.04, lift: 0.014 }, suspense: { c: 0.24, warm: 0.002, cool: 0.026, sat: 0.94, lift: 0.012 },
};
const MUSIC = { playful: { mood: 'playful', energy: 0.62 }, serious: { mood: 'suspenseful', energy: 0.4 }, energetic: { mood: 'energetic', energy: 0.8 }, calm: { mood: 'calm', energy: 0.28 }, cinematic: { mood: 'cinematic', energy: 0.6 }, suspense: { mood: 'suspenseful', energy: 0.45 } };

export function chooseIdentity({ text, background = 'auto', research = null, assets = {} }) {
  const t = [text, research && research.description, research && research.readme_excerpt].filter(Boolean).join(' ');
  const dom = Object.fromEntries(Object.entries(LEX.domain).map(([k, re]) => [k, count(re, t)])), ton = Object.fromEntries(Object.entries(LEX.tone).map(([k, re]) => [k, count(re, t)]));
  const domain = top(dom)[0][1] ? top(dom)[0][0] : 'consumer', tone = top(ton)[0][1] ? top(ton)[0][0] : 'calm', second = top(ton)[1] && top(ton)[1][1] ? top(ton)[1][0] : null;
  // background: light / dark when asked; auto = dark for technical, tense or cinematic subjects, light otherwise. Host or plain is not consulted.
  let bg = background; if (bg === 'auto') bg = (['tech', 'security'].includes(domain) && tone !== 'playful' && tone !== 'calm') || ['suspense', 'cinematic'].includes(tone) ? 'dark' : 'light';
  const paper = bg === 'light' && !['finance', 'science', 'security'].includes(domain); // the cream paper is the reference look: every light film gets it unless the subject asks for a colder, cleaner page
  const themeName = bg === 'dark' ? 'black' : paper ? 'cream' : 'white';
  let palette = null, audit = null; const cands = Array.isArray(PAL[domain]) ? PAL[domain] : PAL[domain][bg === 'dark' ? 'dark' : 'light']; for (const name of cands) { const a = auditStyle(themeName, name); if (a.ok) { palette = name; audit = a; break; } }
  if (!palette) { palette = cands[0]; audit = auditStyle(themeName, palette); }
  const g = { ...GRADE[tone] }, name = `v7-${themeName}-${tone}`; if (themeName === 'cream') g.warm = Math.min(g.warm, 0.01); // paper stays paper
  const T = theme(themeName, PALETTES[palette][0], PALETTES[palette][1]);
  return { schema: 'identity/1', domain, tone, secondaryTone: second, background: bg, theme: themeName, palette, accent: T.accent, accent2: T.accent2, fonts: FONTS[domain],
    grade: { name, ...g }, lighting: { key: [-0.5, -0.7], ambient: bg === 'dark' ? 0.18 : 0.3, contact: bg === 'dark' ? 0.5 : 0.28, softness: tone === 'serious' || tone === 'suspense' ? 0.8 : 1.0, rim: bg === 'dark' },
    shadow: themeName === 'cream' ? 'halftone+ambient' : 'soft', music: { ...MUSIC[tone], brightness: bg === 'dark' ? 'dark' : 'bright' }, audit: { ok: audit.ok, failing: audit.failing },
    why: { domain: top(dom).slice(0, 2), tone: top(ton).slice(0, 2), background: `${background} -> ${bg}` } };
}
