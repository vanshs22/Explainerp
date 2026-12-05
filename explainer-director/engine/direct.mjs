// The visual director. Rule based (lexical cues on the spoken words), but it decides what a person directing this film would decide:
//   planScenes(): before layout. Transitions between scenes, camera move per scene, entrance style per block (with variety).
//   direct():     after layout. Splits each sentence into beats, then per beat: what is being communicated, the emotion, the gesture (and what it
//                 points at), where the host looks, when he reacts to something arriving or leaving. Writes tl.direction (also saved as direction.json).
import { clamp } from './core.mjs';
import { ENTER_BY_TYPE } from './motion.mjs';
import { G } from './rig.mjs';

const ALT = { swing: ['drop', 'float', 'unfold'], unfold: ['slide', 'float'], slide: ['unfold', 'float'], drop: ['swing', 'float'], pop: ['float', 'swing'], float: ['pop', 'wipe'], wipe: ['float', 'swing'], rise: ['zoom', 'float'], zoom: ['rise', 'drop'] };
const PAIR = { zoom: 'zoomIn', whip: 'whipIn' };
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9']/g, '');

export function planScenes(sb, scenes) {
  let last = -9, prev = null, prev2 = null; const used = [];
  scenes.forEach((s, i) => {
    const types = new Set((s.blocks || []).map((b) => b.type)), ids = new Set((s.blocks || []).map((b) => b.id).filter(Boolean));
    if (i > 0) {
      const p = scenes[i - 1];
      if (s.in === 'cut') s.in = undefined;
      else if (s.in === undefined && p.compD && p.compD.color && !(s.compD && s.compD.color)) { s.in = 'wipe'; last = s.t0; prev2 = prev; prev = 'wipe'; } // leaving a colour block: the accent sweeps off the page, so the paper never flashes
      else if (s.in === undefined) {
        const shared = (p.blocks || []).some((b) => b.id && ids.has(b.id)); let pick = null;
        if (shared || (s.compD && s.compD.color)) pick = null; // an object that continues, or a colour block (the paper itself turns accent): no extra transition                                           // the same object continues: the move itself is the transition
        else if (s.sec !== p.sec) pick = ['iris', 'dots', 'wipe'].find((x) => x !== prev && x !== prev2);
        else if (types.has('stat') || types.has('kinetic')) pick = ['zoom', 'whip', 'dots'].find((x) => x !== prev && x !== prev2);
        else if (types.has('tiles') || types.has('timeline') || types.has('table')) pick = ['whip', 'zoom'].find((x) => x !== prev);
        if (pick && s.t0 - last < 4.5) pick = null;                         // budget: a transition is for a reason, at most one per 4.5 s
        if (pick) { s.in = pick; last = s.t0; prev2 = prev; prev = pick; }
      }
    }
    (s.blocks || []).forEach((b, bi) => {
      if (b.enter) { used.push(b.enter); return; }
      let st = ENTER_BY_TYPE[b.type] || 'float';
      if (bi === 0 && i > 0 && PAIR[s.in] && b.at === undefined) st = PAIR[s.in];
      else if (used.slice(-2).includes(st)) st = (ALT[st] || []).find((x) => !used.slice(-2).includes(x)) || st; // never the same entrance three times in a row
      b.enter = st; b._auto = true; used.push(st);
    });
    const together = (s.blocks || []).filter((b) => b.at === undefined); if (together.length >= 2) together.forEach((b, k) => { if (b.delay === undefined) b.delay = Math.min(0.45, k * 0.14); }); // choreography: blocks that arrive together arrive one after another
    if (!s.cam) s.cam = (sb.style === 'host' ? [[1, 1.05], [1.045, 1], [1, 1.03]] : [[1, 1.08], [1.07, 1], [1, 1.05]])[i % 3]; // a plain film has no host to carry movement: the camera moves a little more // push in, pull out, gentle drift
  });
}

// ---- beats -----------------------------------------------------------------------------------------------------------------------------
const CONJ = /^(and|then|but|so|because|while)$/;
function beatsOf(s) {
  const W = s.words, out = []; let cur = [];
  W.forEach((w, k) => {
    if (cur.length >= 3 && CONJ.test(norm(w.w))) { out.push(cur); cur = []; }
    cur.push(k); if (/[,.;:!?]$/.test(w.w)) { out.push(cur); cur = []; }
  }); if (cur.length) out.push(cur);
  for (let k = out.length - 1; k > 0; k--) if (out[k].length < 2) { out[k - 1].push(...out[k]); out.splice(k, 1); } // never a one-word beat
  return out.map((ix) => ({ ix, w0: W[ix[0]], words: ix.map((k) => W[k]), t0: W[ix[0]].t0, t1: (W[ix[ix.length - 1] + 1] || { t0: s.t1 }).t0, text: ix.map((k) => W[k].w).join(' ') }));
}
const LEX = {
  big: /^(thousand|million|billion|hundred|\d{3,})$/, num: /^(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|forty|fifty)$/,
  neg: /^(catch|but|only|not|never|problem|unsigned|warn|warning|expose|exposes|slop|hate|ugly|without|nothing|fails?|broken|bad|risk|scary|wrong|experimental)$/,
  frus: /^(slop|hate|ugly|expose|exposes|broken|wrong|annoying|ugliest)$/, pos: /^(free|fix|fixes|works|easy|clean|designed|ready|best|great|better|love|cleaning|nice|fast|simple|star)$/,
  instr: /^(install|type|paste|run|point|plug|open|click|use|enter|download|select)$/, cta: /^(star|tell|credit|remix|try|follow|share)$/, look: /^(watch|look|see|notice|audits?|spot)$/,
  fun: /^(ugliest|ridiculous|funny|crazy|wild|lol|joke|money)$/, wait: /^(watch|disappear|disappears)$/,
};
const has = (b, re) => b.words.find((w) => re.test(norm(w.w)));

function classify(b, s, bi, nb) {
  const t = b.text;
  if (/\?/.test(t) || (bi === nb - 1 && /^(what|which|why|how)/i.test(t))) return 'question';
  if (has(b, LEX.fun)) return 'fun';
  if (has(b, LEX.big) || (has(b, LEX.num) && /(stars|days|percent)/i.test(t))) return 'bignum';
  if (has(b, LEX.frus)) return 'frustration';
  if (has(b, LEX.neg)) return 'negation';
  if (has(b, LEX.look)) return 'look';
  if (has(b, LEX.instr)) return 'instruction';
  if (has(b, LEX.cta)) return 'cta';
  if (has(b, LEX.pos)) return 'positive';
  if (s.i === 0 && bi === 0) return 'intro';
  return 'explain';
}
const EMO = { question: ['curious', 'thinking'], fun: ['laughing', 'excited'], bignum: ['surprised', 'excited'], frustration: ['frustrated', 'serious'], negation: ['serious', 'skeptical'], look: ['curious', 'thinking'], instruction: ['smiling', 'happy'], cta: ['happy', 'smiling'], positive: ['happy', 'excited'], intro: ['excited', 'happy'], explain: ['smiling', 'neutral', 'happy'] };
const GES = { question: ['think', 'pointUp', 'shrug'], fun: ['excited', 'explainBoth', 'thumbs'], bignum: ['wow', 'point', 'bothUp', 'surprised'], frustration: ['frustrated', 'stop', 'shrug'], negation: ['stop', 'together', 'shrug', 'frustrated'], look: ['magnify', 'point', 'pointUp'], instruction: ['point', 'pointDown', 'confident'], cta: ['present', 'thumbs', 'pointDown'], positive: ['thumbs', 'spread', 'confident', 'explainR'], intro: ['explainBoth', 'bothUp', 'spread'], explain: ['explain', 'explainR', 'spread', 'explainBoth', 'confident', 'together'] };
const MIX = { question: ['thinking', 0.45], fun: ['curious', 0.3], bignum: ['excited', 0.45], frustration: ['serious', 0.35], negation: ['skeptical', 0.5], look: ['thinking', 0.35], positive: ['excited', 0.25], intro: ['surprised', 0.3], explain: ['curious', 0.2], cta: ['excited', 0.2], instruction: ['curious', 0.25] }; // combined expressions per beat kind
const FOCUS = ['shot', 'slider', 'collage', 'window', 'phone', 'repo', 'chat', 'code', 'receipt', 'stat', 'table', 'timeline', 'tiles', 'notify', 'chips', 'hero', 'kinetic'];

// the point on screen a gesture or a glance should land on: an event's own target inside the block (a ring, a zoom), the pop-in item, or the block's centre
function anchorFor(blocks, t, hint) {
  const vis = blocks.filter((b) => t >= b.t0 - 0.2 && t < b.t1 && b.type !== 'hero' && b.type !== 'kinetic'); const pool = vis.length ? vis : blocks.filter((b) => t >= b.t0 - 0.2 && t < b.t1);
  const b = pool.sort((x, y) => FOCUS.indexOf(x.type) - FOCUS.indexOf(y.type))[0]; if (!b) return null; const R = b.rect;
  const e = b.ev.filter((v) => Math.abs(v.t - t) < 0.9).sort((x, y) => Math.abs(x.t - t) - Math.abs(y.t - t))[0];
  if (e && e.x !== undefined && e.op === 'ring') return { x: R.x + R.w * e.x, y: R.y + R.h * (0.15 + 0.7 * e.y), b: b.id };
  if (e && e.fx !== undefined) return { x: R.x + R.w * (0.1 + 0.8 * e.fx), y: R.y + R.h * (0.15 + 0.7 * e.fy), b: b.id };
  if (e && e.op === 'pop' && e.i !== undefined && (b.type === 'tiles' || b.type === 'chips')) {
    const n = (b.props.items || []).length || 1, cols = b.props.cols || 1, i = e.i, rows = Math.ceil(n / cols), c = i % cols, r = Math.floor(i / cols);
    return { x: R.x + (R.w * (c + 0.5)) / cols, y: R.y + (R.h * (r + 0.5)) / rows, b: b.id };
  }
  return { x: R.x + R.w / 2, y: R.y + R.h * 0.5, b: b.id };
}

export function direct(sb, tl, timing) {
  const cues = [], expr = [], gaze = [], scenes = []; const hist = []; let lastG = -9, lastE = '', lastEt = -9, nexp = 0;
  const cnt = {}; const pick = (opts, kind) => { const c = opts.filter((g) => !hist.slice(-4).includes(g)), l = c.length ? c : opts; return l[(cnt[kind] = (cnt[kind] || 0) + 1) % l.length]; }; // rotate through the options, never one used in the last four
  tl.scenes.forEach((s) => {
    const bl = tl.blocks.filter((b) => b.t0 < s.t1 && b.t1 > s.t0), beats = beatsOf(s), nb = beats.length; const info = { id: s.id, comp: s.comp || 'stack', cam: s.cam, in: s.in || null, beats: [] };
    // lists: comma separated runs of 3+ short items inside ONE sentence ("purple gradients, glows, emoji icons, and uneven spacing"). Up to five items are
    // counted on the fingers; a longer list gets a pointing gesture at the first, middle and last item.
    const W = s.words, segs = []; { let cur = []; W.forEach((w, k) => { cur.push(k); if (/[,.;:!?]$/.test(w.w) || k === W.length - 1) { segs.push({ ix: cur, end: w.w.slice(-1) }); cur = []; } }); }
    const lists = []; { let run = []; const flush = () => { if (run.length >= 3) lists.push(run); run = []; };
      segs.forEach((g) => { const n = g.ix.filter((k) => !/^and$/i.test(W[k].w)).length, ok = n <= 3 && /[,.]/.test(g.end); if (ok) { run.push(g); if (g.end === '.') flush(); } else flush(); }); flush(); }
    const inList = (t) => lists.some((r) => t >= W[r[0].ix[0]].t0 - 0.05 && t <= W[r[r.length - 1].ix.slice(-1)[0]].t1 + 0.4);
    lists.forEach((r) => r.forEach((g, i) => { const k = g.ix.find((q) => !/^and$/i.test(W[q].w)), t = W[k].t0 - 0.05, n = r.length;
      if (n <= 5) { cues.push({ t, g: 'count' + (i + 1), why: `list item ${i + 1}/${n}` }); hist.push('count' + (i + 1)); }
      else if (i === 0 || i === Math.floor(n / 2) || i === n - 1) { const gg = pick(['point', 'explainBoth', 'spread'], 'list'), an = /^point$/.test(gg) ? anchorFor(bl, t, 'list') : null; const use = an || !/^point$/.test(gg) ? gg : 'explainBoth'; cues.push({ t, g: use, why: 'list item (long list)', ...(an ? { anchor: { x: an.x, y: an.y }, on: an.b } : {}) }); hist.push(use); } }));
    beats.forEach((b, k) => {
      const kind = classify(b, s, k, nb); const em = EMO[kind]; const e = em[(info.beats.length + s.i) % em.length];
      // expression: changes on the beat, never twice inside 0.9 s, never the same one twice in a row
      if (b.t0 - lastEt > 0.9 || k === 0) { const ee = e === lastE ? em[(em.indexOf(e) + 1) % em.length] : e, mx = MIX[kind]; expr.push({ t: Math.max(0, b.t0 - 0.12), e: ee, ...(mx && mx[0] !== ee ? { mix: { name: mx[0], w: mx[1] } } : {}) }); lastE = ee; lastEt = b.t0; nexp++; }
      const list = inList(b.t0); let g = null, why = kind, anchor = null;
      const stress = b.words.find((w) => w.key) || has(b, LEX.big) || has(b, LEX.neg) || has(b, LEX.instr) || b.w0, ts = Math.max(b.t0, (stress.t0 ?? b.t0) - 0.05);
      if (list) g = null;
      else if (ts - lastG >= 2.3 && b.words.length >= 3 && b.t1 - b.t0 >= 1.0) g = pick(GES[kind], kind);
      if (g) { const d = G[g]; if (d && ((d.L && d.L.aim) || (d.R && d.R.aim) || /^(point|magnify)$/.test(g))) anchor = anchorFor(bl, ts, kind); if (!anchor && /^(point|magnify)$/.test(g)) { g = 'explain'; } cues.push({ t: ts, g, why, ...(anchor ? { anchor: { x: anchor.x, y: anchor.y }, on: anchor.b } : {}) }); hist.push(g); lastG = ts; }
      info.beats.push({ t0: +b.t0.toFixed(2), t1: +b.t1.toFixed(2), text: b.text, kind, expr: lastE, gesture: g, on: anchor ? anchor.b : null });
    });
    // reactions: a card that arrives mid-scene draws his eyes; one that leaves mid-scene gets a small surprise
    bl.filter((b) => b.t0 > s.t0 + 0.35 && !/^(hero|kinetic|chips)$/.test(b.type)).forEach((b) => { const R = b.rect; gaze.push({ t0: b.t0 + 0.05, t1: b.t0 + 1.1, x: R.x + R.w / 2, y: R.y + R.h / 2, why: 'looks at ' + b.type }); });
    bl.filter((b) => b.t1 < s.t1 - 0.4 && b.t1 > s.t0 + 0.4 && !/^(hero|kinetic)$/.test(b.type)).forEach((b) => { expr.push({ t: b.t1, e: 'surprised' }); expr.push({ t: b.t1 + 0.6, e: lastE }); });
    const fb = anchorFor(bl, (s.t0 + s.t1) / 2, null); info.focus = fb ? { x: Math.round(fb.x), y: Math.round(fb.y) } : null;
    // camera path: the points the scene's own events are about, in time order (the camera arrives at each on its word)
    const pts = [[s.t0, info.focus ? info.focus.x : 540, info.focus ? info.focus.y : 860]]; bl.flatMap((b) => b.ev.filter((e) => /^(zoom|ring|look|node|row|pop|msg|tap)$/.test(e.op) && e.t > s.t0 + 0.3 && e.t < s.t1 - 0.2).map((e) => e.t)).sort((a, b) => a - b).forEach((et) => { const a = anchorFor(bl, et, null); const l = pts[pts.length - 1]; if (a && et - l[0] > 0.9 && Math.hypot(a.x - l[1], a.y - l[2]) > 90) pts.push([et, Math.round(a.x), Math.round(a.y)]); });
    info.path = pts.length > 1 ? pts : null; scenes.push(info);
  });
  for (const o of sb.actingOverrides || []) { if (o.g) cues.push({ t: o.t, g: o.g, why: 'edit' }); if (o.e) expr.push({ t: o.t, e: o.e }); } // edits: 'make Ravi look surprised at 00:18'
  const holds = []; for (const b of tl.blocks) if (b.type === 'phone' && b.over) { const t0 = Math.max(b.t0 + 1.0, tl.scenes[b.si].t1 - 3.0); for (let i = cues.length - 1; i >= 0; i--) if (cues[i].t > t0 - 0.8 && cues[i].t < t0 + 3.4) cues.splice(i, 1); cues.push({ t: t0, g: 'hold', hold: 3.2, holds: b.id, why: 'holds the phone up' }); holds.push({ id: b.id, t0, t1: t0 + 3.2 }); } // he picks the phone up and shows it
  if (sb.style !== 'host') { cues.length = 0; expr.length = 0; gaze.length = 0; } // a plain film has nobody to act
  expr.sort((a, b) => a.t - b.t); gaze.sort((a, b) => a.t0 - b.t0); cues.sort((a, b) => a.t - b.t);
  return { cues, expr, gaze, scenes, holds, stats: { cues: cues.length, expressions: new Set(expr.map((x) => x.e)).size, gestures: new Set(cues.map((c) => c.g)).size } };
}
