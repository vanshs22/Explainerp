// Creative director, part 1: understand the sentence, propose several visual concepts for it, pick one, and write a renderer-independent scene
// direction (schema "scene-direction/1"). tools/autoboard.mjs turns the chosen concept into storyboard blocks.
// Deterministic and local (no model call at runtime). A script scene can force a concept with "pattern": "<id>". The coding agent can also
// write the scene directions by hand; everything downstream reads only the schema.
import { hasIcon, brand } from './icons.mjs'; import { iconFor, isThing } from './lexicon.mjs';
import { compsFor } from './theme.mjs';
import { shapeFor } from './shapes.mjs';

export const SCHEMA = 'scene-direction/1';
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9']/g, '');
const STOP = new Set('a an the of to in on at for from with and or but so it its it\'s is are was were be been this that these those you your i we they he she as by into than then just also even only very more most can could will would should may might do does did has have had not no all any each every there here when what which who how why about over under up down out off'.split(' '));
const NW = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SC = { hundred: 100, thousand: 1000, million: 1e6, billion: 1e9 };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---- language analysis ---------------------------------------------------------------------------------------------------------------
function numbers(tk) { // spoken or digit numbers -> [{k0,k1,value}]
  const out = []; for (let i = 0; i < tk.length; i++) { const w = norm(tk[i]);
    if (/^\d[\d,.]*$/.test(w.replace(/,/g, ''))) { out.push({ k0: i, k1: i, value: parseFloat(tk[i].replace(/[^\d.]/g, '')) }); continue; }
    if (w in NW || w in SC) { let j = i, cur = 0, tot = 0; while (j < tk.length && (norm(tk[j]) in NW || norm(tk[j]) in SC)) { const x = norm(tk[j]); if (x in NW) cur += NW[x]; else if (x === 'hundred') cur = Math.max(1, cur) * 100; else { tot += Math.max(1, cur) * SC[x]; cur = 0; } j++; } out.push({ k0: i, k1: j - 1, value: tot + cur }); i = j - 1; } }
  return out;
}
function segments(tk) { const segs = []; let cur = []; tk.forEach((w, k) => { cur.push(k); if (/[,.;:!?]$/.test(w) || k === tk.length - 1) { segs.push({ ix: cur, end: w.slice(-1) }); cur = []; } }); return segs; }
function lists(tk) { // comma runs of 3+ short items inside one sentence
  const out = []; let run = []; const flush = () => { if (run.length >= 3) out.push(run); run = []; };
  for (const g of segments(tk)) { const n = g.ix.filter((k) => norm(tk[k]) !== 'and').length; if (n <= 3 && /[,.]/.test(g.end)) { run.push(g); if (g.end === '.') flush(); } else flush(); } flush(); return out;
}
const itemOf = (tk, g) => g.ix.filter((k) => norm(tk[k]) !== 'and').map((k) => tk[k].replace(/[,.;:!?]+$/, ''));
export function atWord(tk, k) { const n = norm(tk[k]); let c = 0; for (let i = 0; i <= k; i++) if (norm(tk[i]) === n) c++; return c > 1 || n === 'start' || n === 'end' || !n ? `${n || 'x'}#${c}` : n; }
const find = (tk, re, from = 0) => { for (let i = from; i < tk.length; i++) if (re.test(norm(tk[i]))) return i; return -1; };
const content = (tk) => tk.map((w, k) => ({ w: w.replace(/[,.;:!?"]+$/g, ''), k })).filter(({ w }) => !STOP.has(norm(w)) && norm(w).length > 2);
const ICON = { spacing: 'ruler', color: 'palette', colour: 'palette', icons: 'shapes', copy: 'message-square', type: 'type', layout: 'layout-dashboard', details: 'zoom-in', visuals: 'image', motion: 'play', video: 'video', code: 'code', link: 'link', terminal: 'terminal', user: 'user', star: 'star', clock: 'clock', send: 'send', shield: 'shield', speed: 'zap', fast: 'zap', free: 'badge-check', files: 'file', security: 'lock', search: 'search', settings: 'settings', data: 'database', web: 'globe', site: 'globe', live: 'radio', mobile: 'smartphone' };
const tileItem = (words) => { const t = words.join(' '); const b = [...words, t].find((w) => brand(norm(w))); if (b) return { t: cap(t), logo: norm(b) }; const key = words.map(norm).find((w) => ICON[w] && hasIcon(ICON[w])) || words.map(norm).find((w) => hasIcon(w)); return key ? { t: cap(t), icon: ICON[key] || key } : { t: cap(t), mono: cap(words[0]).charAt(0) }; }; // no logo and no fitting icon: a monogram, not a generic sparkle

export function analyze(sc, i, n, ctx) {
  const text = sc.say, tk = text.split(/\s+/), low = text.toLowerCase(), nums = numbers(tk), ls = lists(tk), cs = content(tk);
  const f = { tk, low, nums, lists: ls.map((r) => r.map((g) => ({ words: itemOf(tk, g), k: g.ix.find((q) => norm(tk[q]) !== 'and') }))), content: cs, question: /\?/.test(text), words: tk.length,
    entities: tk.map((w, k) => ({ w: w.replace(/[^A-Za-z]/g, ''), k })).filter(({ w, k }) => k > 0 && /^[A-Z]/.test(w) && !STOP.has(norm(w))), hasStars: /\b(stars?|forks?|users?|downloads?|followers?)\b/.test(low), cmd: /\b(install|run|paste|plugin|command|terminal|line)\b/.test(low), slash: /\b(type\s+(slash|a|the|\/)|slash|ask\s+it|prompt)\b/.test(low),
    ba: /\b(same|watch|disappear|disappears|transform|compare)\b|\bbefore and after\b/.test(low), lic: /\b(license|credit|remix|attribution)\b/.test(low), cta: /\b(star|follow|subscribe|share|tell me|comment|try|remix)\b/.test(low),
    audit: /\b(audit|audits|sign|signs|check|checks|spot|find|detect|scan|list|listing)\b/.test(low), conflict: /\b(catch|but|problem|unsigned|warn|risk|fails?|broken|only|not|never|without)\b/.test(low), phone: /\b(video|app|phone|mobile|story|reel|post|screen)\b/.test(low), intro: /\b(called|meet|introduc|this is|it's)\b/.test(low) };
  // narrative beat (13 classes) from position and wording
  let beat = 'explanation'; const has = (re) => re.test(low);
  if (i === 0) beat = 'hook'; else if (i === n - 1) beat = f.cta ? 'cta' : 'conclusion'; else if (f.intro && i <= 2) beat = 'introduction'; else if (f.conflict && has(/\b(catch|but|problem|warn|risk|unsigned)\b/)) beat = 'conflict';
  else if (nums.length && f.hasStars) beat = 'proof'; else if (f.ba) beat = 'transformation'; else if (has(/\b(vs|versus|than|compared|instead)\b/)) beat = 'comparison'; else if (f.cmd || f.slash) beat = 'demonstration';
  else if (has(/\b(picks|finds|spots|audits|detects|reveals|scans|discovers)\b/)) beat = 'discovery'; else if (f.lic || has(/\b(works|anywhere|ready|free)\b/)) beat = 'resolution'; else if (has(/\b(even|surpris|suddenly|wow)\b/)) beat = 'surprise';
  const claim = cs.slice(0, 6).map((c) => c.w).join(' '); const tone = beat === 'conflict' ? 'serious' : beat === 'hook' || beat === 'surprise' ? 'excited' : beat === 'cta' ? 'warm' : beat === 'resolution' ? 'confident' : 'neutral';
  const reaction = { hook: 'curiosity', proof: 'trust', conflict: 'caution', transformation: 'satisfaction', cta: 'action', demonstration: 'I could do that', discovery: 'oh, that is how', resolution: 'relief' }[beat] || 'understanding';
  return { ...f, beat, claim, tone, reaction, purpose: { hook: 'earn the next five seconds', introduction: 'name the thing', proof: 'make the claim believable', conflict: 'be honest about limits', transformation: 'show the change', demonstration: 'show how', cta: 'ask for one action', resolution: 'remove doubt', discovery: 'reveal the mechanism', explanation: 'carry the idea', comparison: 'contrast two things', surprise: 'break expectation', conclusion: 'close the loop' }[beat] };
}

// the longest content word with its article ("a direction") as the headline; the rest of the sentence, in order, as the support line
function headline(f) { const cs = f.content; if (!cs.length) return { head: f.tk.slice(0, 2).join(' '), rest: f.tk.slice(2).join(' '), k: 0 }; const w = keyWord(cs), art = w.k > 0 && /^(a|an|the)$/i.test(norm(f.tk[w.k - 1])) ? w.k - 1 : w.k;
  return { head: f.tk.slice(art, w.k + 1).join(' ').replace(/[,.;:!?]+$/, ''), rest: clause(f.tk), k: w.k }; }
// the sentence as a support line: whole if short, else cut at a comma inside nine words, else at nine words minus any dangling "the / so / of", with an ellipsis
function clause(tk) { const at = tk.findIndex((w, k) => k >= 2 && k < 14 && /[,;:]$/.test(w)); let n = at >= 0 ? at + 1 : tk.length <= 14 ? tk.length : 14, cut = n < tk.length; while (n > 3 && STOP.has(norm(tk[n - 1]))) { n--; cut = true; } return tk.slice(0, n).join(' ').replace(/[,.;:!?]+$/, '') + (cut && !/[.!?]$/.test(tk[n - 1] || '') ? '…' : ''); }
// centre a scene's blocks vertically in its stage so a short composition does not hang from the top
export function centre(blocks, S) { const sl = blocks.filter((b) => Array.isArray(b.slot)); if (!sl.length) return blocks; const y0 = Math.min(...sl.map((b) => b.slot[1])), y1 = Math.max(...sl.map((b) => b.slot[1] + b.slot[3])), sh = Math.round((S.h - (y1 - y0)) / 2 - y0); if (sh < 24) return blocks; const d = Math.min(sh, Math.round(S.h * 0.3)); sl.forEach((b) => (b.slot = [b.slot[0], b.slot[1] + d, b.slot[2], b.slot[3]])); return blocks; }

// ---- layout helpers: slots are [x, y, w, h] relative to the comp's stage ---------------------------------------------------------------------
const colSlots = (S, spec, gap = 28) => { const fixed = spec.reduce((a, s) => a + (s.h || 0), 0), fl = spec.reduce((a, s) => a + (s.f || 0), 0), free = Math.max(0, S.h - fixed - gap * (spec.length - 1)); let y = 0; return spec.map((s) => { const h = s.h || (free * s.f) / fl; const r = [0, Math.round(y), S.w, Math.round(h)]; y += h + gap; return r; }); };
const K = (slot, parts, ev, extra = {}) => ({ type: 'kinetic', slot, props: { parts, ...extra }, ev });
const part = (ev, tk, k, i) => ev.push({ at: atWord(tk, Math.max(0, Math.min(tk.length - 1, k))), op: 'part', i });
const pickComp = (style, want, wantH, prev) => { const C = compsFor(style); const ok = want.filter((c) => C[c] && C[c].stage.h >= wantH); const alt = ok.filter((c) => c !== prev); return (alt[0] || ok[0] || Object.keys(C).sort((a, b) => C[b].stage.h - C[a].stage.h)[0]); };
const sz = (S, base) => Math.round(base * Math.min(1.35, Math.max(1, S.h / 900))); // type grows with the stage so a plain film does not look thin
const imageAsset = (ctx, pref) => pref.find((k) => ctx.assets[k]) || null;

const bigNum = (f) => f.nums.find((q) => q.value >= 100) || f.nums.find((q) => q.value >= 10 && q.value < 1000000); // 26 degrees carries a sentence as much as 25,000 stars
// the word a scene is about: the first thing that has a picture, else the longest word that is not a verb or adjective form (-ly, -ed, -ing, common verbs), else the longest
const nounish = (w) => isThing(w) && !/(ly|ed|ing)$/i.test(w);
const keyWord = (cs, skip = new Set()) => { const c = cs.filter((x) => !skip.has(x.k)); return c.find((x) => nounish(x.w) && iconFor(x.w)) || c.filter((x) => nounish(x.w)).sort((a, b) => b.w.length - a.w.length)[0] || c.slice().sort((a, b) => b.w.length - a.w.length)[0]; };
// distinct picturable words in a sentence, in order: [{w, k, icon}]
const iconsIn = (f) => { const seen = new Set(), out = []; for (const { w, k } of f.content) { const ic = isThing(w) ? iconFor(w) : null; if (ic && !seen.has(ic)) { seen.add(ic); out.push({ w, k, icon: ic }); } } return out; };
// "A, so B" / "A because B" / "A which B" -> the clauses, each with at least two content words
const CAUSE = /^(so|because|which|therefore|causing|making|leading|giving|meaning|then)$/i;
function causal(f) { const k = f.tk.findIndex((w, i) => i > 1 && CAUSE.test(norm(w))); if (k < 0) return null; const a = f.tk.map((_, i) => i).filter((i) => i < k), b = f.tk.map((_, i) => i).filter((i) => i > k); return content(a.map((i) => f.tk[i])).length >= 2 && content(b.map((i) => f.tk[i])).length >= 2 ? { cut: k, parts: /^because$/i.test(norm(f.tk[k])) ? [b, a] : [a, b] } : null; }
// ---- the concept library: every pattern proposes {rel, why} for a scene and can build its blocks ---------------------------------------------------
export const PATTERNS = {
  repo_proof: { cost: 1, evidence: 1, comps: ['hero', 'stack'], h: 1000,
    rel: (f, c) => (c.research && c.research.repo && (f.hasStars || f.intro) && !c.used.has('repo_proof') ? 7.5 + (f.intro ? 1 : 0) + (f.hasStars ? 1 : 0) : 0), why: 'the claim is about a real repository, so show its real card and age',
    build(f, c, S, sc) { const r = c.research, tk = f.tk, ev = [{ at: atWord(tk, Math.max(0, find(tk, /called|its|it's/) < 0 ? 0 : find(tk, /called|its|it's/))), op: 'stars', dur: 3 }], num = f.nums[0], k0 = num ? num.k0 : tk.length - 2;
      ev.push({ at: atWord(tk, Math.min(tk.length - 1, find(tk, /there|reach|got/) < 0 ? tk.length - 2 : find(tk, /there|reach|got/))), op: 'ring' }); if (num) ev.push({ at: atWord(tk, k0), op: 'rate' });
      const [a, b] = colSlots(S, [{ h: 720 }, { h: Math.max(200, Math.min(290, S.h - 720 - 40)) }], 40); const days = r.age_days;
      return [{ type: 'repo', slot: a, props: { avatar: 'avatar', owner: r.owner, name: r.repo.split('/')[1], desc: (r.description || '').replace(/\.$/, '') + '.', stars: r.stars, forks: r.forks, lang: r.language, license: (r.license || '').replace(/\s*[\d.]+$/, ''), age: `${days} days old`, rate: r.stars_per_day }, ev },
        ...(S.h >= 1000 ? [{ type: 'timeline', at: atWord(tk, 0), slot: b, props: { dur: 2.2, nodes: [{ k: 0.06, t: 'day 0', sub: 'repo created' }, { k: 0.94, t: `day ${days}`, sub: 'today' }], counter: { from: 0, to: days, suffix: ' days' } }, ev: [{ at: atWord(tk, tk.length > 6 ? 6 : 0), op: 'run' }, { at: atWord(tk, 0), op: 'node', i: 0 }, { at: atWord(tk, tk.length - 1), op: 'node', i: 1 }] }] : [])]; } },
  stat_focus: { cost: 0, evidence: 0, comps: ['stack', 'hero'], h: 500,
    rel: (f) => (bigNum(f) ? 6.5 + (f.hasStars ? 0.5 : 0) : 0), why: 'one number carries the sentence, so it gets most of the stage',
    build(f, c, S) { const n = bigNum(f), after = content(f.tk).find((q) => q.k > n.k1), ev = []; const parts = [{ t: String(n.value), role: 'number', size: Math.min(250, Math.floor(S.w / (String(n.value).length * 0.62))), dur: 1.4 }]; part(ev, f.tk, n.k0, 0);
      if (after) { parts.push({ t: after.w, role: 'support', size: 76 }); part(ev, f.tk, after.k, 1); }
      const pic = iconsIn(f).find((q) => q.k < n.k0) || iconsIn(f)[0]; // the number carries the sentence; the thing it measures fills the wait before it lands
      if (!pic || n.k0 < 2) return [K([0, 0, S.w, Math.min(S.h, 620)], parts, ev)];
      const [a, b] = colSlots(S, [{ f: 1 }, { h: 430 }], 20); parts[0].size = Math.min(200, parts[0].size); return [{ type: 'bigicon', slot: a, props: { items: [{ t: cap(pic.w), icon: pic.icon }], ghost: 0.3 }, ev: [{ at: atWord(f.tk, pic.k), op: 'item', i: 0 }] }, K(b, parts, ev)]; } },
  hook_collage: { cost: 1, evidence: 1, comps: ['stack', 'hero'], h: 800,
    rel: (f, c) => (c.assets.before && c.assets.after && (c.i === 0 || f.ba) && !c.used.has('hook_collage') && c.i === 0 ? 8.6 : 0), why: 'the promise is a visible change: put the two states in one tilted pile',
    build(f, c, S) { const n = f.nums.filter((q) => q.value >= 100)[0], [a, b] = colSlots(S, [{ f: 1 }, { h: n ? 150 : 0.01 }], 20), ev = []; const items = [{ src: 'before', x: 0, y: 0.03, w: 0.78, h: 0.94, rot: -3, z: 1, label: 'before', bg: '#D8432F', enter: 'swing', delay: 0.05, focus: [0.2, 0.3] }, { src: 'after', x: 0.22, y: 0, w: 0.78, h: 0.94, rot: 4, z: 0, label: 'after', bg: '#2F9E5B', enter: 'drop', focus: [0.2, 0.3] }];
      const fx = find(f.tk, /fix|fixes|clean|better|designed/); const evs = [{ at: atWord(f.tk, fx < 0 ? Math.min(3, f.tk.length - 1) : fx), op: 'item', i: 1 }]; const bl = [{ type: 'collage', slot: a, props: { items }, ev: evs }];
      if (n) { const e2 = []; part(e2, f.tk, n.k0, 0); bl.push(K(b, [{ t: String(n.value), role: 'number', size: 130, dur: 1.5 }], e2)); } return bl; } },
  list_tiles: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 950,
    rel: (f) => { const L = f.lists.find((l) => l.length >= 3 && l.length <= 9); return L ? 6.5 + Math.min(2, L.length / 5) : 0; }, why: 'a list is a set of things: tiles light up one by one with the word',
    build(f, c, S) { const L = f.lists.find((l) => l.length >= 3 && l.length <= 9), n = L.length, cols = n === 4 ? 2 : 3, rows = Math.ceil(n / cols), prog = n > 5, head = L[0].k > 2, tk = f.tk;
      const spec = [...(head ? [{ h: 200 }] : []), { f: 1 }, ...(prog ? [{ h: 200 }] : [])], sl = colSlots(S, spec, 30); let q = 0; const bl = []; if (head) { const ev = []; part(ev, tk, 0, 0); const hw = content(tk.slice(0, L[0].k)); const hl = hw.length ? hw.slice(-2).map((x) => cap(x.w)).join(' ') : cap(tk[0]); bl.push(K(sl[q++], [{ t: hl, role: 'keyword', size: 96 }], ev)); }
      bl.push({ type: 'tiles', slot: sl[q++], props: { cols, ghost: true, items: L.map((it) => tileItem(it.words)) }, ev: L.map((it, i) => ({ at: atWord(tk, it.k), op: 'pop', i })) });
      if (prog) bl.push({ type: 'progress', slot: sl[q++], props: { n, unit: 'items' }, ev: L.map((it, i) => ({ at: atWord(tk, it.k), op: 'tick', i })) }); return bl; } },
  lens_audit: { cost: 2, evidence: 1, comps: ['stack', 'hero'], h: 800,
    rel: (f, c) => (f.lists.some((l) => l.length >= 3) && f.audit && imageAsset(c, ['before', 'shot', 'hero', 'readme0']) ? 8.4 : 0), why: 'inspecting a list of faults: a lens travels over the real screenshot and names each one',
    build(f, c, S) { const L = f.lists.find((l) => l.length >= 3), src = imageAsset(c, ['before', 'shot', 'hero', 'readme0']), spots = [[0.74, 0.2], [0.62, 0.36], [0.12, 0.6], [0.78, 0.12], [0.4, 0.5], [0.3, 0.3], [0.55, 0.7]];
      const [a, b] = colSlots(S, [{ f: 1 }, { h: 150 }], 20), ev = [], e2 = []; part(e2, f.tk, Math.max(0, find(f.tk, /audit|check|scan|spot|find/)), 0); const w = find(f.tk, /audit|check|scan|spot|find/), stem = w >= 0 ? norm(f.tk[w]).replace(/(es|s|ing)$/, '') : 'check';
      L.forEach((it, i) => ev.push({ at: atWord(f.tk, it.k), op: 'look', fx: spots[i % spots.length][0], fy: spots[i % spots.length][1] }));
      return [{ type: 'magnify', slot: a, props: { src, r: 150, zoom: 2.3, labels: L.map((it) => it.words.join(' ')) }, ev }, K(b, [{ t: `The ${stem}`, role: 'keyword', size: 100 }], e2)]; } },
  before_after: { cost: 1, evidence: 1, comps: ['full', 'hero', 'stack'], h: 900,
    rel: (f, c) => (c.assets.before && c.assets.after && f.ba && c.i > 0 ? 8 : 0), why: 'a change is best shown as the same picture before and after',
    build(f, c, S) { const rv = find(f.tk, /glow|disappear|fixes|watch|clean/), ev = [{ at: atWord(f.tk, rv < 0 ? Math.floor(f.tk.length / 2) : rv), op: 'reveal' }]; (c.diff || []).slice(0, 3).forEach((d, i) => { const w = f.content[i]; if (w) ev.push({ at: atWord(f.tk, w.k), op: 'ring', x: +d[0].toFixed(2), y: +d[1].toFixed(2), rx: 0.17, ry: 0.06 }); }); return [{ type: 'slider', slot: [0, 0, S.w, Math.min(S.h, 1100)], props: { before: 'before', after: 'after', labelA: 'before', labelB: 'after', fx: 0.2, fy: 0.3, tag: c.assetTag || '' }, ev }]; } },
  terminal: { cost: 1, evidence: 0, comps: ['stack', 'hero'], h: 700,
    rel: (f, c) => (c.commands.length && f.cmd && !f.slash ? 8 : 0), why: 'a command is read off a terminal',
    build(f, c, S) { const [a, b] = colSlots(S, [{ h: 270 }, { h: Math.min(470, S.h - 290) }], 20), ev = [], oneLine = /\bone line\b/.test(f.low), k = find(f.tk, oneLine ? /^one$/ : /install|run|paste/); part(ev, f.tk, Math.max(0, k), 0);
      return [K(a, [{ t: oneLine ? 'ONE LINE' : cap(norm(f.tk[Math.max(0, k)])), role: 'keyword', size: 130 }], ev), { type: 'code', at: atWord(f.tk, Math.max(0, find(f.tk, /install|run|paste/))), slot: b, props: { title: 'terminal', size: 38, lines: c.commands }, ev: c.commands.map((_, i) => ({ at: atWord(f.tk, Math.min(f.tk.length - 1, i ? find(f.tk, /line|then|and/, 1) : Math.max(0, find(f.tk, /install|run|paste/)))), op: 'line', i })) }]; } },
  chat_prompt: { cost: 1, evidence: 0, comps: ['left', 'stack'], h: 600,
    rel: (f, c) => (c.chat && f.slash ? 8 : 0), why: 'typing a command to an assistant is a chat window',
    build(f, c, S) { const k = find(f.tk, /type|slash|ask|prompt/); return [{ type: 'chat', slot: [0, 0, S.w, Math.min(S.h, 700)], props: { title: c.chat.title || 'assistant', h: Math.min(660, S.h - 40), messages: [{ from: 'user', text: c.chat.user }, ...(c.chat.reply ? [{ from: 'ai', text: c.chat.reply }] : [])] }, ev: [{ at: atWord(f.tk, Math.max(0, k)), op: 'msg', i: 0 }, ...(c.chat.reply ? [{ at: atWord(f.tk, Math.min(f.tk.length - 1, Math.max(k + 2, Math.floor(f.tk.length * 0.62)))), op: 'msg', i: 1 }] : [])] }]; } }, // the reply arrives while the scene is still on, so the window is never an empty box
  compare_table: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 800,
    rel: (f) => { const cl = f.low.split(/,\s*(?:and\s+)?|:\s*/).filter(Boolean); return f.conflict && cl.length >= 3 ? (/\bcatch\b|:/.test(f.low) ? 8.8 : 7.8) : 0; }, why: 'a limit is clearer as a short table of what changes and what does not',
    build(f, c, S) { const tk = f.tk; const head = /^the\s+\w+:/i.test(f.say || f.low) ? null : null; const colon = tk.findIndex((w) => /:$/.test(w)); const body = tk.slice(colon + 1), rows = []; let cur = []; const flush = (end) => { if (cur.length) rows.push({ words: cur, end }); cur = []; };
      body.forEach((w, i) => { cur.push({ w, k: colon + 1 + i }); if (/,$/.test(w) || i === body.length - 1) flush(); }); const R = rows.filter((r) => r.words.length >= 2).slice(0, 4).map((r) => { const ws = r.words.map((x) => x.w.replace(/[,.]+$/, '')), neg = ws.some((x) => /^(not|no|never|without)$/i.test(x)); let core = ws.slice(); while (core.length > 2 && /^(it|and|not|no|never|without|but)$/i.test(core[0])) core.shift(); if (core.length > 3 && /^(how|what|why|when|where|that|your|its|a|the)$/i.test(core[1])) core.shift(); return { k: core.slice(0, 5).join(' '), v: neg ? 'no' : 'yes', ok: !neg, at: r.words.find((x) => !/^(it|and|but)$/i.test(x.w)).k }; });
      const [a, b] = colSlots(S, [{ h: 200 }, { f: 1 }], 24), ev = []; part(ev, tk, 0, 0); const hd = colon > 0 ? tk.slice(0, colon + 1).map((w) => w.replace(/[:,.]/g, '')).slice(-2).map(cap).join(' ') : 'The catch';
      return [K(a, [{ t: hd, role: 'headline', size: 120 }], ev), { type: 'table', slot: b, props: { head: ['', 'result'], rows: R.map((r) => ({ k: cap(r.k), v: r.v, ok: r.ok })) }, ev: R.map((r, i) => ({ at: atWord(tk, r.at), op: 'row', i })) }]; } },
  license_profile: { cost: 1, evidence: 1, comps: ['stack', 'hero'], h: 750,
    rel: (f, c) => (f.lic && c.assets.avatar && c.research ? 8 : 0), why: 'a licence is a name and a rule: show the licence big and the person to credit',
    build(f, c, S) { const [a, b] = colSlots(S, [{ h: 400 }, { h: 300 }], 40), ev = [], k = find(f.tk, /license|licence/); part(ev, f.tk, Math.max(0, k), 0); part(ev, f.tk, Math.max(0, find(f.tk, /remix/)), 1); const lic = c.research.license || 'Licence';
      return [K(a, [{ t: lic.toUpperCase(), role: 'headline', size: 150 }, { t: 'free to remix, with credit', role: 'note' }], ev), { type: 'profile', slot: b, props: { avatar: 'avatar', name: c.author || c.research.owner, handle: '@' + c.research.owner }, ev: [{ at: atWord(f.tk, Math.max(0, find(f.tk, /credit/))), op: 'credit' }] }]; } },
  phone_demo: { cost: 2, evidence: 1, comps: ['stack', 'hero'], h: 800,
    rel: (f, c) => (c.assets.frames && f.phone && !f.lists.length ? 7.6 : 0), why: 'something that ends up on a phone is shown on a phone',
    build(f, c, S) { const cl = f.tk.join(' ').split(/,\s*/).map((x) => cap(x.split(/\s+/).slice(-4).join(' ').replace(/[.!?]+$/, ''))).filter((x) => x.split(' ').length >= 2).slice(0, 2); const items = cl.map((t) => ({ icon: 'send', title: t, text: '' }));
      return [{ type: 'phone', over: true, solid: { rotY: -24, rotX: 5, thick: 40, sway: 8 }, slot: [20, 0, 420, Math.min(S.h, 880)], rot: -3, props: { src: 'frames', caption: 'preview' }, ev: [] }, { type: 'notify', at: atWord(f.tk, Math.min(f.tk.length - 1, Math.floor(f.tk.length / 2))), slot: [450, 150, 510, 420], props: { items }, ev: items.map((_, i) => ({ at: atWord(f.tk, Math.min(f.tk.length - 1, i ? f.tk.length - 2 : Math.floor(f.tk.length / 2))), op: 'pop', i })) }]; } },
  cta_close: { cost: 0, evidence: 0, comps: ['close', 'statement'], h: 600,
    rel: (f, c) => (c.i === c.n - 1 && f.cta ? 9 : 0), why: 'the last scene asks for one action, so the host or the words fill the frame',
    build(f, c, S) { const tk = f.tk, cl = tk.join(' ').split(/,\s*(?:and\s+)?/).filter(Boolean), ev = [], parts = []; let pos = 0;
      cl.slice(0, 3).forEach((s, i) => { const w = s.split(/\s+/), t = w.slice(0, 2).map((x) => x.replace(/[,.?!]+$/, '')).join(' '); const k = tk.indexOf(w[0], pos); pos = Math.max(pos, k + 1); parts.push({ t: cap(t) + (i < 2 ? '.' : '.'), role: i % 2 ? 'headline' : 'keyword', size: sz(S, 104) }); part(ev, tk, k < 0 ? 0 : k, i); });
      const q = tk.findIndex((w) => /^(which|what|why|how)$/i.test(w)); if (q >= 0) { parts.push({ t: tk.slice(q).join(' ').replace(/[.]+$/, ''), role: 'note', size: sz(S, 34), accent: true }); part(ev, tk, q, parts.length - 1); } return [K([0, 0, S.w, Math.min(S.h, 690)], parts, ev, { gap: 18 })]; } },
  statement_idea: { cost: 0, evidence: 0, comps: ['statement'], h: 600,
    rel: (f, c) => (f.words <= 12 && !f.lists.length && !f.nums.length && c.i > 0 && c.i < c.n - 1 && ['discovery', 'explanation', 'transformation', 'surprise'].includes(f.beat) && c.sinceColor >= 4 ? (iconsIn(f).length ? 5.4 : 6.8) : 0), why: 'a short idea with nothing to show is a full-screen statement',
    build(f, c, S) { const h = headline(f), ev = []; part(ev, f.tk, h.k, 0); part(ev, f.tk, 0, 1); const kh = Math.min(560, Math.round(S.h * 0.56)), sh = shapeFor([h.head, ...f.content.map((x) => x.w)]); // the empty half carries the idea as a shape that forms on the headline word
      if (!sh) return [K([0, 0, S.w, Math.min(S.h, 900)], [{ t: cap(h.head), role: 'headline', size: sz(S, 190) }, { t: cap(h.rest), role: 'support', size: sz(S, 72) }], ev)];
      return [K([0, 0, S.w, kh], [{ t: cap(h.head), role: 'headline', size: sz(S, 150) }, { t: cap(h.rest), role: 'support', size: sz(S, 72) }], ev), { type: 'morph', slot: [0, kh + 20, S.w, Math.max(300, S.h - kh - 20)], props: { from: 'blob', to: sh }, ev: [{ at: atWord(f.tk, h.k), op: 'morph' }] }]; } },
  entity_tiles: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 800,
    rel: (f) => (f.entities.length >= 2 && !f.lists.length ? 7.4 : 0), why: 'named things are a set: one tile each, then the open-ended case',
    build(f, c, S) { const tk = f.tk, E = f.entities.slice(0, 4), lastC = content(tk.slice(Math.max(...E.map((e) => e.k)) + 1)).slice(-2), items = E.map((e) => tileItem([e.w])), at = E.map((e) => e.k);
      if (lastC.length) { items.push(tileItem(lastC.map((x) => x.w))); at.push(lastC[0].k + Math.max(...E.map((e) => e.k)) + 1); } const hd = content(tk.slice(0, E[0].k)).slice(-1)[0]; const [a, b] = colSlots(S, [{ h: 260 }, { f: 1 }], 30), ev = []; part(ev, tk, hd ? hd.k : 0, 0);
      return [K(a, [{ t: hd ? cap(hd.w) : 'Works', role: 'support', size: 70 }, { t: items.length > 3 ? 'anywhere' : 'with', role: 'keyword', size: 112 }], ev), { type: 'tiles', slot: b, props: { cols: items.length === 3 || items.length > 4 ? 3 : 2, ghost: true, items }, ev: at.map((k, i) => ({ at: atWord(tk, Math.min(tk.length - 1, k)), op: 'pop', i })) }]; } },
  process_flow: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 800,
    rel: (f) => { const cues = (f.low.match(/\b(first|then|next|finally|after that|once|step)\b/g) || []).length; return cues >= 2 && f.low.split(/,|\bthen\b|\bnext\b|\bfinally\b/).filter((x) => x.trim().split(/\s+/).length >= 2).length >= 3 ? 7.8 : 0; }, why: 'a sequence of steps is a flow: each step lights in order and a line connects them',
    build(f, c, S) { const tk = f.tk, cl = []; let cur = []; tk.forEach((w, k) => { if (/^(then|next|finally)$/i.test(norm(w)) && cur.length) { cl.push(cur); cur = []; } cur.push(k); if (/[,;.]$/.test(w) && cur.length >= 2) { cl.push(cur); cur = []; } }); if (cur.length) cl.push(cur);
      const nodes = cl.filter((q) => q.length >= 2).slice(0, 5).map((ix) => { const ws = content(ix.map((k) => tk[k])), key = ws.map((x) => norm(x.w)).find((w) => ICON[w] && hasIcon(ICON[w])); return { ix, t: cap(ws.slice(0, 3).map((x) => x.w).join(' ') || tk[ix[0]]), icon: key ? ICON[key] : 'circle-dot' }; });
      return [{ type: 'flow', slot: [0, 0, S.w, Math.min(S.h, 1000)], props: { nodes: nodes.map(({ t, icon }) => ({ t, icon })) }, ev: nodes.map((n, i) => ({ at: atWord(tk, n.ix[0]), op: 'node', i })) }]; } },
  versus_split: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 750,
    rel: (f) => (/\b(instead of|rather than|compared (to|with)|versus|vs|than|while|whereas)\b/.test(f.low) && f.content.length >= 4 ? 7.7 : 0), why: 'two things set against each other get two equal panels',
    build(f, c, S) { const tk = f.tk, k = tk.findIndex((w, i) => /^(instead|rather|compared|versus|vs\.?|than|while|whereas)$/i.test(norm(w)) || (/^(vs)$/i.test(norm(w)))), cut = k < 1 ? Math.floor(tk.length / 2) : k, L = content(tk.slice(0, cut)), Rr = content(tk.slice(cut + 1)), pick = (arr) => arr.slice(0, 3).map((x) => cap(x.w));
      const side = (arr, col) => ({ title: cap(arr.slice(-1)[0] ? arr.slice(-1)[0].w : '...'), col, items: [arr.slice(-2).map((x) => x.w).join(' ') || '...', ...pick(arr.slice(0, 2)).filter((_, i) => i < 1).map((x) => x.toLowerCase())].slice(0, 2) });
      return [{ type: 'versus', slot: [0, 0, S.w, Math.min(S.h, 800)], props: { left: side(L, 'bad'), right: side(Rr, 'good') }, ev: [{ at: atWord(tk, 0), op: 'left' }, { at: atWord(tk, Math.min(tk.length - 1, cut + 1)), op: 'right' }] }]; } },
  chart_growth: { cost: 1, evidence: 0, comps: ['stack', 'hero'], h: 700,
    rel: (f) => (f.nums.length >= 2 && new Set(f.nums.map((n) => n.value)).size >= 2 && /\b(from|to|grew|rose|up|doubled|jumped|dropped|fell|than)\b/.test(f.low) ? 7.9 : 0), why: 'numbers that change are bars that grow',
    build(f, c, S) { const tk = f.tk, N = f.nums.slice(0, 5), bars = N.map((n, i) => ({ l: cap(content(tk.slice(n.k1 + 1, n.k1 + 3))[0] ? content(tk.slice(n.k1 + 1, n.k1 + 3))[0].w : i ? 'now' : 'before'), v: n.value })), unit = content(tk.slice(N[N.length - 1].k1 + 1))[0];
      return [{ type: 'chart', slot: [0, 0, S.w, Math.min(S.h, 700)], props: { title: f.content.slice(0, 3).map((x) => x.w).join(' '), bars, total: unit ? unit.w : '', dur: 1.6 }, ev: [{ at: atWord(tk, N[0].k0), op: 'grow' }] }]; } },
  entity_hub: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 800,
    rel: (f) => (f.entities.length >= 2 && !f.lists.length ? 7.6 : 0), why: 'one thing that connects to several: a hub with the named things around it',
    build(f, c, S) { const tk = f.tk, E = f.entities.slice(0, 4), lastC = content(tk.slice(Math.max(...E.map((e) => e.k)) + 1)).slice(-2), nodes = E.map((e) => cap(e.w)), at = E.map((e) => e.k); if (lastC.length) { nodes.push(cap(lastC.map((x) => x.w).join(' '))); at.push(lastC[0].k + Math.max(...E.map((e) => e.k)) + 1); }
      const center = (c.research && c.research.repo ? c.research.repo.split('/')[1] : f.content[0] ? f.content[0].w : 'it'); return [{ type: 'hub', slot: [0, 0, S.w, Math.min(S.h, 940)], props: { center, nodes }, ev: at.map((k, i) => ({ at: atWord(tk, Math.min(tk.length - 1, k)), op: 'node', i })) }]; } },
  concept_icons: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 700,
    rel: (f) => { const I = iconsIn(f); return I.length >= 2 ? 6.1 : I.length === 1 ? 5.6 : 0; }, why: 'the sentence names things, so each one gets a real picture that pops on its word',
    build(f, c, S) { const I = iconsIn(f).slice(0, 3), ev = I.map((q, i) => ({ at: atWord(f.tk, q.k), op: 'item', i })), used = new Set(I.map((q) => q.k)), hw = keyWord(f.content, used);
      if (!hw) return [{ type: 'bigicon', slot: [0, 0, S.w, Math.min(S.h, 900)], props: { items: I.map((q) => ({ t: cap(q.w), icon: q.icon })) }, ev }];
      const [a, b] = colSlots(S, [{ h: 250 }, { f: 1 }], 30), hev = []; part(hev, f.tk, c.i === 0 ? 0 : hw.k, 0); return [K(a, [{ t: cap(hw.w), role: 'keyword', size: sz(S, 150) }], hev), { type: 'bigicon', slot: b, props: { items: I.map((q) => ({ t: cap(q.w), icon: q.icon })) }, ev }]; } },
  cause_effect: { cost: 1, evidence: 0, comps: ['hero', 'stack'], h: 800,
    rel: (f) => (causal(f) ? 7.3 : 0), why: 'a cause and what it leads to: two linked steps that light in order',
    build(f, c, S) { const { cut, parts } = causal(f), tk = f.tk, nodes = parts.map((ix) => { const ws = content(ix.map((k) => tk[k])), ic = ws.map((x) => iconFor(x.w)).find(Boolean); return { ix, t: cap(ws.slice(0, 4).map((x) => x.w).join(' ') || tk[ix[0]]), icon: ic || 'circle-dot' }; });
      const used = new Set(nodes.flatMap((n) => n.ix)), kw = keyWord(f.content.filter((x) => x.w.length > 3)), fl = { type: 'flow', props: { nodes: nodes.map(({ t, icon }) => ({ t, icon })) }, ev: nodes.map((n, i) => ({ at: atWord(tk, n.ix[0]), op: 'node', i })) };
      if (!kw) return [{ ...fl, slot: [0, 0, S.w, Math.min(S.h, 1000)] }];
      const [a, b] = colSlots(S, [{ h: 250 }, { f: 1 }], 30), hev = []; part(hev, tk, c.i === 0 ? 0 : kw.k, 0); return [K(a, [{ t: cap(kw.w), role: 'keyword', size: sz(S, 150) }], hev), { ...fl, slot: b }]; } },
  evidence_shot: { cost: 1, evidence: 1, comps: ['stack', 'hero'], h: 700,
    rel: (f, c) => (imageAsset(c, ['shot', 'hero', 'readme0', 'before']) && !c.used.has('evidence_shot') ? 5 : 0), why: 'show the real thing',
    build(f, c, S) { const src = imageAsset(c, ['shot', 'hero', 'readme0', 'before']), cs = f.content, ev = cs.slice(0, 3).map((x, i) => ({ at: atWord(f.tk, x.k), op: 'zoom', z: 1.5 + i * 0.2, fx: [0.3, 0.7, 0.5][i], fy: [0.4, 0.3, 0.7][i] })); return [{ type: 'shot', slot: [0, 0, S.w, Math.min(S.h, 900)], props: { src, badge: cap(cs[0] ? cs[0].w : 'Look'), tag: c.assetTag || '' }, ev }]; } },
  kinetic_plain: { cost: 0, evidence: 0, comps: ['stack', 'hero', 'statement'], h: 500,
    rel: () => 3, why: 'fallback: the sentence\'s own key words, typeset',
    build(f, c, S) { const h = headline(f), ev = []; part(ev, f.tk, h.k, 0); if (h.rest) part(ev, f.tk, 0, 1);
      return [K([0, 0, S.w, Math.min(S.h, 560)], [{ t: cap(h.head), role: 'keyword', size: sz(S, 112) }, ...(h.rest ? [{ t: cap(h.rest), role: 'support', size: sz(S, 64) }] : [])], ev)]; } },
};

// camera intent per concept and beat: reveal = controlled push, transformation = pull then settle, comparison / process = track, tension = slow push
const CAM = { hook_collage: ['push', [1, 1.07]], repo_proof: ['push', [1, 1.06]], stat_focus: ['push', [1, 1.08]], list_tiles: ['track', [1, 1.04]], lens_audit: ['track', [1, 1.05]], before_after: ['pull', [1.07, 1]], terminal: ['push', [1, 1.05]], chat_prompt: ['push', [1, 1.05]],
  compare_table: ['track', [1, 1.04]], license_profile: ['drift', [1, 1.03]], phone_demo: ['dolly', [1.02, 1.08]], cta_close: ['push', [1, 1.05]], statement_idea: ['push', [1, 1.05]], entity_tiles: ['track', [1, 1.04]], process_flow: ['track', [1, 1.05]], versus_split: ['track', [1, 1.04]], chart_growth: ['push', [1, 1.07]], evidence_shot: ['push', [1, 1.06]], kinetic_plain: ['drift', [1, 1.03]] };
export const cameraFor = (id, beat) => { const [move, z] = CAM[id] || ['drift', [1, 1.03]]; return beat === 'conflict' ? { move: 'tension push', z: [1, 1.065] } : { move, z }; };

// ---- the director: analyse every scene, score every concept, keep continuity, write the scene directions ---------------------------------------------
export function directScenes(script, ctx0) {
  const style = script.style === 'host' ? 'host' : 'board', n = script.scenes.length, used = new Set(), recent = [], dirs = []; let prevComp = null, sinceColor = 9;
  script.scenes.forEach((sc, i) => {
    const ctx = { ...ctx0, i, n, used, sinceColor, commands: ctx0.commands || [], assets: ctx0.assets || {} }; const f = analyze(sc, i, n, ctx);
    const cands = Object.entries(PATTERNS).map(([id, P]) => { let r = 0; try { r = P.rel(f, ctx) || 0; } catch { r = 0; } if (!r) return null; let s = r + (P.evidence ? 0.4 : 0) - P.cost * 0.15; if (recent.slice(-2).includes(id)) s -= 3; if (!used.has(id)) s += 0.3; return { id, score: +s.toFixed(2), why: P.why }; }).filter(Boolean).sort((a, b) => b.score - a.score);
    const forced = sc.pattern && PATTERNS[sc.pattern] ? { id: sc.pattern, score: 99, why: 'forced by the script' } : null, pick = forced || cands[0]; const P = PATTERNS[pick.id];
    const comp = forced && sc.comp ? sc.comp : pickComp(style, P.comps, P.h, prevComp); const C = compsFor(style)[comp], S = { w: C.stage.w, h: C.stage.h - (style === 'host' && comp !== 'full' ? 70 : 0) }; // a host film keeps content clear of his head even when the camera zooms
    let blocks = []; try { blocks = centre(P.build(f, ctx, S, sc), S); if (i === 0) blocks.forEach((b) => { if (/^(flow|tiles|bigicon)$/.test(b.type)) b.props.ghost = 0.6; }); } catch (e) { const fb = PATTERNS.kinetic_plain; blocks = centre(fb.build(f, ctx, S, sc), S); pick.why += ` (built by fallback: ${e.message})`; }
    used.add(pick.id); recent.push(pick.id); prevComp = comp; sinceColor = C.color ? 0 : sinceColor + 1;
    const key = [...new Set([...f.nums.map((q) => norm(f.tk[q.k0])), ...f.lists.flat().map((it) => norm(f.tk[it.k])), ...f.content.slice(0, 2).map((q) => norm(q.w))])].filter(Boolean).slice(0, 5);
    dirs.push({ schema: SCHEMA, id: sc.id, narrative: { beat: f.beat, claim: f.claim, tone: f.tone, purpose: f.purpose, audience_reaction: f.reaction, numbers: f.nums.map((q) => q.value), entities: f.tk.filter((w, k) => k && /^[A-Z]/.test(w)).map((w) => w.replace(/[^A-Za-z]/g, '')), emphasis: key },
      concept: { pattern: pick.id, why: pick.why, alternatives: cands.slice(0, 3).map(({ id, score, why }) => ({ id, score, why })) }, environment: { style, comp, theme: script.theme, palette: script.palette }, objects: blocks.map((b) => b.type), assets: [...new Set(blocks.flatMap((b) => [b.props.src, b.props.avatar, b.props.before, b.props.after].filter(Boolean)))],
      text_hierarchy: blocks.filter((b) => b.type === 'kinetic').flatMap((b) => b.props.parts.map((p) => ({ role: p.role || 'headline', text: p.t }))), camera: cameraFor(pick.id, f.beat), character: style === 'host' ? { acting: 'planned by direct.mjs from the beats' } : null,
      transition: 'planned by direct.mjs planScenes (budgeted)', sound: 'pop on each block, tick on counters, whoosh on transitions (mix.py)', timing: 'word-anchored events (ev.at)', blocks, comp, key });
  });
  return dirs;
}
