#!/usr/bin/env node
// node tools/audio_plan.mjs projects/<n>  ->  audio.json (schema audio-plan/1): which music, how loud in each scene, how deep it ducks, and which sound effect for which
// visual event. Decisions come from the film's identity (mood, energy, brightness), the scene directions (beat, pattern) and the compiled events, not from scene names.
import fs from 'node:fs'; import path from 'node:path';
import { registerFonts } from '../engine/theme.mjs'; import { compile } from '../engine/compile.mjs'; import { assertValid } from '../engine/schemas.mjs'; import { depthOf } from '../engine/depth.mjs';
const proj = path.resolve(process.argv[2]), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'))), tm = JSON.parse(fs.readFileSync(path.join(proj, 'timing.json'))); registerFonts(sb.fonts); const tl = compile(sb, tm), O = sb.audioOverrides || {}, T = tm.scenes[tm.scenes.length - 1].speech_t1, dur = T + 1.2;
const libp = path.join(root, 'assets/music/library.json'), lib = fs.existsSync(libp) ? JSON.parse(fs.readFileSync(libp)) : {};

// ---- music: the track whose measured character is closest to what the film wants -----------------------------------------------------------------
const want = { mood: O.mood || (sb.musicIdentity && sb.musicIdentity.mood) || 'calm', energy: Math.max(0.1, Math.min(1, ((sb.musicIdentity && sb.musicIdentity.energy) ?? 0.5) + (O.energyDelta || 0))), brightness: (sb.musicIdentity && sb.musicIdentity.brightness) || 'mid' };
const wps = tl.scenes.reduce((a, s) => a + s.words.length, 0) / T; // narration pace in words per second
const scored = Object.entries(lib).map(([f, m]) => { let s = (m.moods[want.mood] || 0) * 1.0 + (m.brightness === want.brightness ? 0.12 : 0) - m.lra * 0.008 - (m.duration < dur ? 0.1 : 0) - Math.abs(m.bpm - (want.energy > 0.6 ? 118 : want.energy < 0.4 ? 88 : 102)) / 400 - (Math.abs(m.curve.length ? 0 : 0)); if (wps > 3.2 && m.onset_density > 2.6) s -= 0.12; return { file: f, score: +s.toFixed(3), mood: m.moods[want.mood], bpm: m.bpm, brightness: m.brightness, lra: m.lra }; }).sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
// library when a track is a close fit (score >= 0.42), otherwise an original composed bed (tools/compose.py); an edit can force either
const source = O.source || (scored[0] && scored[0].score >= 0.42 ? 'library' : 'composed'), pick = source === 'library' ? scored[0] || null : null;
// ---- energy per scene from the narrative beat, then a gain in dB around the bed's base level; leaving a tense beat the music lifts, entering one it sinks --------------
const BEAT = { hook: 1.15, proof: 1.05, transformation: 1.1, conflict: 0.8, demonstration: 0.9, discovery: 1.0, explanation: 0.9, cta: 1.15, resolution: 1.0, conclusion: 0.95, comparison: 0.95, introduction: 1.0, surprise: 1.1 };
const beats = tl.direction ? tl.direction.scenes.map((d) => (d.beats[0] ? d.beats[0].kind : 'explanation')) : [];
const nar = (sb.scenes || []).map((s, i) => (fs.existsSync(path.join(proj, 'direction.v1.json')) ? JSON.parse(fs.readFileSync(path.join(proj, 'direction.v1.json'))).scenes[i].narrative.beat : 'explanation'));
const sections = tl.scenes.map((s, i) => { const e = Math.max(0.1, Math.min(1, want.energy * (BEAT[nar[i]] || 1))), dense = s.words.length / Math.max(1, s.t1 - s.t0); return { id: s.id, t0: +s.t0.toFixed(2), t1: +s.t1.toFixed(2), beat: nar[i], energy: +e.toFixed(2), gainDb: +Math.max(-6, Math.min(3, -2.5 + 7 * (e - 0.5))).toFixed(1), duckExtraDb: dense > 3.5 ? 1.5 : 0 }; });
// ---- sound effects: one per meaningful visual event, by what it is --------------------------------------------------------------------------------
const ENTER = { pop: ['pop', 2], drop: ['thud', 4], wipe: ['key', 2], unfold: ['pop', 2] }, HEAVY = new Set(['phone', 'repo', 'collage', 'slider']); // swings, slides and zooms are silent: a transition or a reveal carries the whoosh
const OP = { ring: ['pen', 2], line: ['key', 1], node: ['pop', 1], row: ['tick', 1], check: ['ding', 3], tap: ['click', 3], item: ['thud', 3], credit: ['ding', 3], reveal: ['whoosh', 3], run: ['whoosh', 2], look: ['tick', 1], free: ['ding', 3], rate: ['pop', 2], left: ['pop', 2], right: ['pop', 2], grow: ['tick', 2] };
const raw = [];
for (const b of tl.blocks) {
  const dep = depthOf(b); if (b.t0 > 0.3 && b.enter && ENTER[b.enter]) { const [k, imp] = ENTER[b.enter]; raw.push({ t: b.t0 + (b.delay || 0), kind: k === 'thud' && !HEAVY.has(b.type) ? 'pop' : k, imp, dep, why: `${b.type} enters (${b.enter})` }); }
  let ticks = 0;
  for (const e of b.ev) {
    if (e.op === 'pop' && (b.type === 'tiles' || b.type === 'chips')) raw.push({ t: e.t, kind: 'pop', imp: 1, dep, why: `${b.type} item ${e.i}` });
    else if (e.op === 'pop' && b.type === 'notify') raw.push({ t: e.t, kind: 'ding', imp: 3, dep: 0.95, why: 'notification' });
    else if (e.op === 'tick') { if (ticks++ % 2 === 0) raw.push({ t: e.t, kind: 'tick', imp: 1, dep, why: 'counter step' }); }
    else if (e.op === 'msg') raw.push({ t: e.t, kind: e.i % 2 ? 'pop' : 'key', imp: 2, dep, why: e.i % 2 ? 'reply' : 'typing' });
    else if (e.op === 'part') { const q = (b.props.parts || [])[e.i] || {}, style = q.style || ({ headline: 'slam', keyword: 'box', number: 'count' }[q.role] || ''); if (style === 'slam') raw.push({ t: e.t, kind: 'thud', imp: 3, dep, why: 'headline lands' }); else if (style === 'box') raw.push({ t: e.t + 0.1, kind: 'pop', imp: 2, dep, why: 'keyword box' }); else if (style === 'count') raw.push({ t: e.t, kind: 'tick', imp: 2, dep, why: 'number counts' }); }
    else if (OP[e.op] && !['stars', 'count'].includes(e.op)) raw.push({ t: e.t, kind: OP[e.op][0], imp: OP[e.op][1], dep, why: `${b.type}.${e.op}` });
    else if (e.op === 'stars' || e.op === 'count') raw.push({ t: e.t, kind: 'tick', imp: 2, dep, why: 'counter starts' });
  }
}
for (const s of tl.scenes) { if (/^(zoom|whip|iris|wipe|dots)$/.test(s.in || '')) raw.push({ t: s.t0 - 0.3, kind: { zoom: 'whoosh:0', whip: 'whoosh:1', iris: 'whoosh:2', wipe: 'whoosh:3', dots: 'whoosh:2' }[s.in], imp: 4, dep: 0.9, why: `transition ${s.in}` }); if (s.compD && s.compD.color && s.i) raw.push({ t: s.t0, kind: 'thud', imp: 3, dep: 0.8, why: 'colour block' }); }
// budget: a hit within 0.22 s of a stronger one is dropped; the same kind is not repeated inside 0.09 s; at most 8 per sliding 10 s (weakest go first)
raw.sort((a, b) => a.t - b.t); let kept = raw.filter((a, i) => !raw.some((b, j) => j !== i && Math.abs(b.t - a.t) < 0.22 && (b.imp > a.imp || (b.imp === a.imp && j < i))));
for (let guard = 0; guard < 400; guard++) { const bad = kept.find((a) => kept.filter((b) => b.t >= a.t && b.t < a.t + 10).length > 8); if (!bad) break; const win = kept.filter((b) => b.t >= bad.t && b.t < bad.t + 10), weakest = win.reduce((m, x) => (x.imp < m.imp ? x : m)); kept = kept.filter((x) => x !== weakest); }
const sg = O.sfxGainDb || 0, loc = (t) => (O.sfxLocal || []).reduce((a, l) => a + (Math.abs(t - l.t) <= (l.within || 0.5) ? l.db : 0), 0), sfx = kept.map((e) => ({ t: +Math.max(0, e.t).toFixed(3), kind: e.kind, gain: +(({ 1: 0.3, 2: 0.42, 3: 0.55, 4: 0.62 })[e.imp] * (0.8 + 0.4 * e.dep) * 10 ** ((sg + loc(e.t)) / 20)).toFixed(3), imp: e.imp, why: e.why }));
const plan = { schema: 'audio-plan/1', duration: +dur.toFixed(2), music: { auto: true, want, source: pick ? 'library' : 'composed', seed: O.seed || 1, track: pick ? pick.file : null, why: pick ? `closest to ${want.mood} / energy ${want.energy.toFixed(2)} / ${want.brightness}: score ${pick.score}` : `composed original bed (${want.mood}, energy ${want.energy.toFixed(2)}, ${want.brightness}); best library score ${scored[0] ? scored[0].score : 'n/a'}`, alternatives: scored.slice(1, 4), start: 0, bedLU: source === 'composed' ? 14 : 13, baseGainDb: O.musicGainDb || 0, sections, fadeIn: 0.8, fadeOut: O.fadeOut || 2.6, endAt: +dur.toFixed(2) }, ducking: { depthDb: source === 'composed' ? 11 : 7, attack: 0.04, release: 0.45 }, sfx, stats: { sfxPer10s: +(sfx.length / T * 10).toFixed(1), kinds: Object.fromEntries([...new Set(sfx.map((e) => e.kind))].map((k) => [k, sfx.filter((e) => e.kind === k).length])) } };
assertValid('audio-plan/1', plan); fs.writeFileSync(path.join(proj, 'audio.json'), JSON.stringify(plan, null, 1));
console.log(`audio.json: music ${plan.music.track} (${want.mood}, energy ${want.energy.toFixed(2)}), ${sfx.length} sfx (${plan.stats.sfxPer10s}/10 s) ${JSON.stringify(plan.stats.kinds)}`);
