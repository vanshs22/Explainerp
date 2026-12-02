// storyboard.json + timing.json -> an absolute-time timeline: scenes, caption chunks, blocks with resolved events, sfx cues.
import { layout } from './theme.mjs';

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const SFX = { count: 'tick', ring: 'pen', slam: 'thud', check: 'ding', step: 'pop', pop: 'pop', node: 'pop', free: 'pop', rate: 'pop', stars: 'tick', line: 'key', punch: 'thud', zoom: 'whoosh', left: 'pop', right: 'pop', meter: 'tick' };

export function compile(sb, timing) {
  const L = layout(sb.style); const sc = timing.scenes;
  const byId = Object.fromEntries(sc.map((s, i) => [s.id, i]));
  // resolve a word reference against a scene: "word", "word#2", "sN:word", "+0.4" (seconds after scene start), "start", "end"
  const at = (ref, si) => {
    if (typeof ref === 'number') return sc[si].t0 + ref;
    let s = String(ref); if (/^s\w+:/.test(s)) { const [id, rest] = s.split(/:(.+)/); si = byId[id]; s = rest; if (si === undefined) throw new Error('unknown scene in ref ' + ref); }
    if (s === 'start') return sc[si].t0; if (s === 'end') return sc[si].t1;
    if (/^[+-][\d.]+$/.test(s)) return sc[si].t0 + parseFloat(s);
    const [w, nth = 1] = s.split('#'); const key = norm(w); let seen = 0;
    for (const x of sc[si].words) if (norm(x.w) === key && ++seen === +nth) return x.t0;
    // multi-word phrase "forty seven"
    const parts = s.split(/\s+/).map(norm); if (parts.length > 1) { for (let i = 0; i + parts.length <= sc[si].words.length; i++) if (parts.every((p, j) => norm(sc[si].words[i + j].w) === p)) return sc[si].words[i].t0; }
    throw new Error(`word "${ref}" not found in scene ${sc[si].id}: "${sc[si].words.map((x) => x.w).join(' ')}"`);
  };
  const scenes = sb.scenes.map((s, i) => ({ ...s, i, t0: sc[i].t0, t1: sc[i].t1, words: sc[i].words }));
  // captions: chunk on punctuation or 4 words; keywords = scene.key + words that trigger a visual
  for (const s of scenes) {
    const keys = new Set((s.key || []).map(norm));
    for (const b of s.blocks || []) for (const e of b.ev || []) if (typeof e.at === 'string' && !/^s\w+:/.test(e.at) && !/^[+-]?[\d.]+$/.test(e.at) && e.at !== 'start' && e.at !== 'end') keys.add(norm(e.at.split('#')[0].split(/\s+/)[0]));
    const chunks = []; let cur = [];
    s.words.forEach((w, k) => { cur.push({ ...w, key: keys.has(norm(w.w)) }); const last = k === s.words.length - 1; if (/[,.?!:;]$/.test(w.w) || cur.length >= 4 || last) { chunks.push(cur); cur = []; } });
    for (let k = chunks.length - 1; k > 0; k--) if (chunks[k].length === 1 && chunks[k - 1].length <= 3) { chunks[k - 1].push(...chunks[k]); chunks.splice(k, 1); }
    s.chunks = chunks.map((c, k) => ({ words: c, t0: c[0].t0, t1: k + 1 < chunks.length ? chunks[k + 1][0].t0 : s.t1 }));
  }
  const slotRect = (slot) => {
    const S = L.stage; if (Array.isArray(slot)) return { x: S.x + slot[0], y: S.y + slot[1] + (S.h > 1000 ? (S.h - 880) / 2 : 0), w: slot[2], h: slot[3] }; // board style: centre the 880 px composition
    const g = 24; const half = (S.h - g) / 2;
    return { main: { ...S }, top: { x: S.x, y: S.y, w: S.w, h: half }, bottom: { x: S.x, y: S.y + half + g, w: S.w, h: half }, upper: { x: S.x, y: S.y, w: S.w, h: S.h * 0.62 }, lower: { x: S.x, y: S.y + S.h * 0.66, w: S.w, h: S.h * 0.34 } }[slot || 'main'];
  };
  const blocks = []; const sfx = [];
  scenes.forEach((s, si) => (s.blocks || []).forEach((b, bi) => {
    const t0 = b.at !== undefined ? at(b.at, si) : s.t0; const last = scenes[Math.min(scenes.length - 1, si + (b.span || 1) - 1)];
    const t1 = b.until !== undefined ? at(b.until, si) : last.t1;
    const ev = (b.ev || []).map((e, k) => ({ ...e, t: at(e.at, si), i: e.i })).sort((a, b) => a.t - b.t);
    blocks.push({ id: b.id || `${s.id}_${bi}`, type: b.type, rect: slotRect(b.slot), props: b.props || {}, t0, t1, ev, z: b.z ?? bi });
    if (t0 > s.t0 + 0.05 || bi === 0) sfx.push({ t: t0, kind: 'pop', gain: 0.5 });
    ev.forEach((e) => SFX[e.op] && sfx.push({ t: e.t, kind: SFX[e.op], gain: 0.45 }));
  }));
  scenes.forEach((s) => { if (s.in === 'dots') sfx.push({ t: s.t0 - 0.3, kind: 'whoosh', gain: 0.5 }); if (s.in === 'flash') sfx.push({ t: s.t0, kind: 'thud', gain: 0.5 }); });
  const punches = scenes.flatMap((s, si) => (s.punch || []).map((r) => at(r, si)));
  // self-heal: any stretch > 0.95 s inside a scene with no visual event gets a camera punch on the nearest spoken word
  scenes.forEach((s) => {
    const ts = [s.t0, s.t1, ...blocks.filter((b) => b.t0 >= s.t0 - 0.01 && b.t0 < s.t1).flatMap((b) => [b.t0, ...b.ev.map((e) => e.t)]), ...punches.filter((p) => p >= s.t0 && p < s.t1)].sort((a, b) => a - b);
    for (let i = 0; i + 1 < ts.length; i++) if (ts[i + 1] - ts[i] > 0.95) {
      const mid = (ts[i] + ts[i + 1]) / 2; const w = s.words.filter((x) => x.t0 > ts[i] + 0.3 && x.t0 < ts[i + 1] - 0.3).sort((a, b) => Math.abs(a.t0 - mid) - Math.abs(b.t0 - mid))[0];
      const tp = w ? w.t0 : mid; punches.push(tp); sfx.push({ t: tp, kind: 'tick', gain: 0.3 }); ts.splice(i + 1, 0, tp); if (w) i--;
    }
  });
  return { L, scenes, blocks, sfx: sfx.sort((a, b) => a.t - b.t), punches, duration: timing.duration };
}
