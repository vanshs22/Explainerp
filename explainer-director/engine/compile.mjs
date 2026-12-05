// storyboard.json + timing.json -> an absolute-time timeline: scenes, caption chunks, blocks with resolved events, sfx cues.
import { layout, compsFor } from './theme.mjs';
import { planScenes, direct } from './direct.mjs';
import { exitDur } from './motion.mjs';

export const LEAD = 0.08; // seconds. ITU-R BT.1359: viewers notice video LATE by > 45 ms but video early by up to 125 ms, so visuals lead the word
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const SFX = { count: 'tick', ring: 'pen', slam: 'thud', check: 'ding', step: 'pop', pop: 'pop', node: 'pop', free: 'pop', rate: 'pop', stars: 'tick', line: 'key', punch: 'thud', zoom: 'whoosh', left: 'pop', right: 'pop', meter: 'tick' };

export function compile(sb, timing) {
  const L = layout(sb.style); const sc = timing.scenes;
  const byId = Object.fromEntries(sc.map((s, i) => [s.id, i]));
  // resolve a word reference against a scene: "word", "word#2", "sN:word", "+0.4" (seconds after scene start), "start", "end"
  const at = (ref, si) => {
    if (typeof ref === 'number') return sc[si].t0 + ref;
    let s = String(ref); if (/^s\w+:/.test(s)) { const [id, rest] = s.split(/:(.+)/); si = byId[id]; s = rest; if (si === undefined) throw new Error('unknown scene in ref ' + ref); }
    if (s === 'start') return si === 0 ? sc[0].t0 - 0.35 : sc[si].t0; // scene 1: on screen at frame 0 if (s === 'end') return sc[si].t1;
    if (/^[+-][\d.]+$/.test(s)) return sc[si].t0 + parseFloat(s);
    const [w, nth = 1] = s.split('#'); const key = norm(w); let seen = 0;
    for (const x of sc[si].words) if (norm(x.w) === key && ++seen === +nth) return x.t0 - LEAD;
    // multi-word phrase "forty seven"
    const parts = s.split(/\s+/).map(norm); if (parts.length > 1) { for (let i = 0; i + parts.length <= sc[si].words.length; i++) if (parts.every((p, j) => norm(sc[si].words[i + j].w) === p)) return sc[si].words[i].t0 - LEAD; }
    throw new Error(`word "${ref}" not found in scene ${sc[si].id}: "${sc[si].words.map((x) => x.w).join(' ')}"`);
  };
  const scenes = sb.scenes.map((s, i) => ({ ...s, i, t0: sc[i].t0, t1: sc[i].t1, words: sc[i].words }));
  for (const s of scenes) { const CS = compsFor(sb.style); s.compD = CS[s.comp || 'stack'] || CS.stack; s.hostAt = sb.style !== 'host' ? null : { ...s.compD.host, ...((s.comp || 'stack') === 'stack' ? sb.hostAt || {} : {}), ...(s.hostPos || {}) }; }
  if (sb.direct) planScenes(sb, scenes); // V5: transitions, camera and entrance styles the author did not set
  // captions: chunk on punctuation or 4 words; keywords = scene.key + words that trigger a visual
  for (const s of scenes) {
    const keys = new Set((s.key || []).map(norm));
    for (const b of s.blocks || []) for (const e of b.ev || []) if (typeof e.at === 'string' && !/^s\w+:/.test(e.at) && !/^[+-]?[\d.]+$/.test(e.at) && e.at !== 'start' && e.at !== 'end') keys.add(norm(e.at.split('#')[0].split(/\s+/)[0]));
    const chunks = []; let cur = [];
    s.words.forEach((w, k) => { cur.push({ ...w, key: keys.has(norm(w.w)) }); const last = k === s.words.length - 1; if (/[,.?!:;]$/.test(w.w) || cur.length >= 4 || last) { chunks.push(cur); cur = []; } });
    for (let k = chunks.length - 1; k > 0; k--) if (chunks[k].length === 1 && chunks[k - 1].length <= 4) { chunks[k - 1].push(...chunks[k]); chunks.splice(k, 1); } // never a one-word caption
    s.chunks = chunks.map((c, k) => ({ words: c, t0: c[0].t0, t1: k + 1 < chunks.length ? chunks[k + 1][0].t0 : s.t1 }));
    const cm = (sb.captions && sb.captions.mode) || s.caps; if (cm === 'keywords') s.chunks = s.chunks.map((c) => ({ ...c, words: c.words.filter((w) => w.key) })).filter((c) => c.words.length); else if (cm === 'off') s.chunks = []; // V7: the director decides how much of the sentence to print
  }
  const slotRect = (slot, stage) => {
    const S = stage || L.stage; if (Array.isArray(slot)) return { x: S.x + slot[0], y: S.y + slot[1] + (S.h > 1000 && !stage ? (S.h - 880) / 2 : 0), w: slot[2], h: slot[3] }; // board style: centre the 880 px composition
    const g = 24; const half = (S.h - g) / 2;
    return { main: { ...S }, top: { x: S.x, y: S.y, w: S.w, h: half }, bottom: { x: S.x, y: S.y + half + g, w: S.w, h: half }, upper: { x: S.x, y: S.y, w: S.w, h: S.h * 0.62 }, lower: { x: S.x, y: S.y + S.h * 0.66, w: S.w, h: S.h * 0.34 } }[slot || 'main'];
  };
  const blocks = []; const sfx = [];
  scenes.forEach((s, si) => (s.blocks || []).forEach((b, bi) => {
    const t0 = b.at !== undefined ? at(b.at, si) : s.t0; const last = scenes[Math.min(scenes.length - 1, si + (b.span || 1) - 1)];
    const t1 = b.until !== undefined ? at(b.until, si) : last.t1;
    const ev = (b.ev || []).map((e, k) => ({ ...e, t: at(e.at, si), i: e.i })).sort((a, b) => a.t - b.t);
    const stage = sb.style === 'host' || sb.direct ? s.compD.stage : undefined; const moves = (b.move || []).map((m) => ({ t: at(m.at, si), rect: m.rect ? { ...m.rect } : slotRect(m.slot, stage), rot: (m.rot ?? b.rot ?? 0) * Math.PI / 180, dur: m.dur || 0.55 })).sort((x, y) => x.t - y.t);
    blocks.push({ id: b.id || `${s.id}_${bi}`, type: b.type, rect: slotRect(b.slot, stage), props: b.props || {}, t0, t1, ev, z: b.z ?? bi, rot: (b.rot || 0) * Math.PI / 180, over: !!b.over, moves, enter: b.enter, exit: b.exit, si, float: b.float, delay: b.delay, depth: b.depth, persp: b.persp, solid: b.solid });
    if (t0 > s.t0 + 0.05 || bi === 0) sfx.push({ t: t0, kind: 'pop', gain: 0.5 });
    ev.forEach((e) => SFX[e.op] && sfx.push({ t: e.t, kind: SFX[e.op], gain: 0.45 }));
  }));
  scenes.forEach((s) => { if (/^(dots|iris|whip|zoom)$/.test(s.in)) sfx.push({ t: s.t0 - 0.3, kind: 'whoosh', gain: 0.5 }); if (s.in === 'flash') sfx.push({ t: s.t0, kind: 'thud', gain: 0.4 }); });
  // a transition is a pair: the outgoing blocks leave one way and the incoming blocks arrive the same way (zoom through, whip pan)
  const pairs = { zoom: ['zoomOut', 'zoomIn'], whip: ['whipOut', 'whipIn'] };
  for (const b of blocks) {
    const s = scenes[b.si], nx = scenes[Math.min(scenes.length - 1, b.si + 1)]; const last = scenes.find((q) => q.t1 >= b.t1 - 0.01 && q.t0 < b.t1) || s;
    if (!b.enter && pairs[s.in] && Math.abs(b.t0 - s.t0) < 0.01 && s.i > 0) b.enter = pairs[s.in][1];
    const nn = scenes[last.i + 1]; if (!b.exit && nn && pairs[nn.in] && Math.abs(b.t1 - nn.t0) < 0.02) b.exit = pairs[nn.in][0];
    b.exitD = exitDur(b.exit);
  }
  if (sb.direct) { const lastT1 = scenes[scenes.length - 1].t1; for (const b of blocks) if (Math.abs(b.t1 - lastT1) < 0.02 && b.si === scenes.length - 1) { b.t1 = lastT1 + 2; b.exitD = 0.1; } } // V7: the closing scene stays on screen to the last frame
  const punches = scenes.flatMap((s, si) => (s.punch || []).map((r) => at(r, si)));
  // no auto-punches: a camera thrust on every quiet second is exactly what distracts. tools/lint.mjs reports quiet stretches instead.
  const tl = { L, scenes, blocks, sfx: sfx.sort((a, b) => a.t - b.t), punches, duration: timing.duration };
  if (sb.direct) tl.direction = direct(sb, tl, timing);
  return tl;
}
