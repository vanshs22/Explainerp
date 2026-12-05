// Natural-language editing. parseInstruction(text, ctx) turns a sentence into structured edit ops (schema edit-op/1); applyOps(project, ops, ctx) writes them into
// project.overrides, which tools/autoboard.mjs and tools/audio_plan.mjs read. The coding agent may skip the parser and hand over ops directly (tools/produce.mjs edit --ops file).
// ctx = { scenes: [{id, t0, t1}], identity: {palette, theme, domain, fonts}, blocksAt: (t) => [{type, scene}] }
import { assertValid } from './schemas.mjs'; import { PALETTES } from './theme.mjs'; import { auditStyle } from './style.mjs';

const FONT_ORDER = ['editorial', 'grotesque', 'documentary'];
const PAL_ORDER = Object.keys(PALETTES);
const EXPRS = ['surprised', 'shocked', 'happy', 'serious', 'confused', 'excited', 'skeptical', 'curious', 'thinking', 'laughing', 'sad', 'frustrated', 'smiling'];
const MOODS = ['cinematic', 'minimal', 'calm', 'suspenseful', 'playful', 'energetic'];
const clock = (m) => (+m[1]) * 60 + (+m[2]);

export function timesIn(text) { const out = []; for (const m of text.matchAll(/(?:^|\s|@)(\d{1,2}):(\d{2})(?:\.(\d+))?/g)) out.push(clock(m) + (m[3] ? +('0.' + m[3]) : 0)); for (const m of text.matchAll(/\b(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds)\b/g)) out.push(+m[1]); return out; }
const sceneAt = (ctx, t) => (ctx.scenes.find((s) => t >= s.t0 && t < s.t1) || ctx.scenes[ctx.scenes.length - 1]).id;
const sceneNamed = (ctx, text) => { const m = text.match(/\bscene\s+(s?\w+)/i); if (!m) return null; const id = m[1].toLowerCase(); return ctx.scenes.find((s) => s.id === id || s.id === 's' + id) ? (ctx.scenes.find((s) => s.id === id) || ctx.scenes.find((s) => s.id === 's' + id)).id : (ctx.scenes[+id - 1] ? ctx.scenes[+id - 1].id : null); };

export function parseInstruction(text, ctx) {
  const low = text.toLowerCase(), ts = timesIn(low), sc = sceneNamed(ctx, low), global = /\b(throughout|whole|entire|every|all the|all of|overall|globally|everywhere)\b/.test(low) || (!ts.length && !sc), ops = [], notes = [];
  const where = (extra = {}) => (ts.length ? { scope: 'time', t: ts[0], scenes: [sceneAt(ctx, ts[0])], ...extra } : sc ? { scope: 'scene', scenes: [sc], ...extra } : { scope: 'global', scenes: ctx.scenes.map((s) => s.id), ...extra });
  const add = (op, a = {}, o = {}) => ops.push({ schema: 'edit-op/1', op, ...where(o), args: a, text });
  const rel = (up, down) => (up.test(low) ? 1 : down.test(low) ? -1 : 0);
  // ---- style
  if (/\bfont|typeface|typography\b/.test(low)) { const want = /serif|documentary|elegant/.test(low) ? 'documentary' : /clean|sans|modern|neutral/.test(low) ? 'grotesque' : /bold|editorial|heavy/.test(low) ? 'editorial' : null; add('style.font', want ? { pair: want } : { next: true }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); }
  if (/\bbackground\b/.test(low) && /(dark|black|night)/.test(low)) add('style.background', { value: 'dark' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/\bbackground\b/.test(low) && /(light|bright|cream|white|paper)/.test(low)) add('style.background', { value: 'light' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) });
  if (/cinematic/.test(low) && !/music|sound|audio/.test(low)) add('style.cinematic', { on: true }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) });
  else if (/colou?r (treatment|grad\w*|scheme|palette)|accent|palette/.test(low)) add('style.palette', { next: true }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) });
  if (/shadow/.test(low)) add('style.shadow', { strength: /(subtle|soft|light)/.test(low) ? 'subtle' : /(strong|deeper|heavier|more)/.test(low) ? 'strong' : 'subtle' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) });
  // ---- text, captions, overlays
  if (/(title|headline|heading|text|label)/.test(low) && !/caption|subtitle/.test(low) && rel(/(bigger|larger|enlarge|increase|big)/, /(smaller|reduce|shrink|less big)/)) add('text.scale', { factor: rel(/(bigger|larger|enlarge|increase|big)/, /(smaller|reduce|shrink)/) > 0 ? 1.3 : 0.8 });
  if (/caption|subtitle/.test(low)) { if (/(off|remove|no captions|hide)/.test(low)) add('caption.mode', { mode: 'off' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/(keyword|fewer|less|selective|minimal)/.test(low)) add('caption.mode', { mode: 'keywords' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/(up|higher)\b/.test(low)) add('caption.position', { dy: -90 }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/(down|lower)\b/.test(low)) add('caption.position', { dy: 70 }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/(readable|bigger|larger|clearer|legible|size)/.test(low)) add('caption.size', { factor: 1.18 }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); }
  if (/(remove|delete|hide|take out|get rid)/.test(low) && /(overlay|card|popup|pop-up|box|window|notification|label|callout|panel)/.test(low)) add('overlay.remove', {});
  // ---- the host
  const ex = EXPRS.find((e) => new RegExp(`\\b${e}\\b`).test(low)); if (ex && /(ravi|host|he |him|character|presenter|face|expression|look)/.test(low)) { if (ts.length) add('expression.set', { expr: ex }); else notes.push('which moment? an expression needs a time, e.g. "at 00:18"'); }
  if (/(gesture|point|pointing|hand|wave)/.test(low) && ts.length && /(add|more|make|use)/.test(low)) add('gesture.add', { g: /point/.test(low) ? 'point' : /both|spread/.test(low) ? 'spread' : 'explain' });
  // ---- audio
  if (/music|bgm|background music|soundtrack/.test(low) && /\b(original|composed|generated|custom|new)\b.*\b(music|track|bed|score)|\b(music|track|bed|score)\b.*\b(original|composed|generated)/.test(low)) add('audio.music_source', { source: 'composed' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) });
  else if (/music|bgm|background music|soundtrack/.test(low) && /\b(library|stock|existing|picked)\b/.test(low)) add('audio.music_source', { source: 'library' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) });
  else if (/music|bgm|background music|soundtrack/.test(low)) { const mood = MOODS.find((m) => new RegExp(`\\b${m}\\b`).test(low)); if (/(energetic|upbeat|more energy|faster|livelier|punchier)/.test(low)) add('audio.music_energy', { delta: 0.2, mood: 'energetic' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/(calmer|softer|chill|relaxed|slower)/.test(low)) add('audio.music_energy', { delta: -0.2, mood: 'calm' }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/(reduce|lower|quieter|less|too loud|down)/.test(low)) add('audio.music_gain', { db: -3 }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); else if (/(louder|more|raise|up)\b/.test(low)) add('audio.music_gain', { db: 3 }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); if (mood && !/energetic|calm/.test(JSON.stringify(ops))) add('audio.music_mood', { mood }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); }
  if (/(sound effects?|sfx|effects)/.test(low) && !/music/.test(low)) add('audio.sfx_gain', { db: /(less|fewer|quieter|reduce|lower|too loud)/.test(low) ? -4 : 3 }, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) });
  // ---- motion
  if (/transition/.test(low) && /(abrupt|harsh|jarring|too fast|smoother|softer|smooth)/.test(low)) { if (ts.length || sc) add('transition.soften', {}); else notes.push('which transition? give a time, e.g. "at 00:42"'); }
  if (/(more detailed|richer|enrich|more animation|more dynamic|more movement|livelier|add (an |some )?animation|more interesting)/.test(low) && !/music/.test(low)) { if (ts.length || sc) add('animation.enrich', {}); else add('animation.enrich', {}, { scope: 'global', scenes: ctx.scenes.map((s) => s.id) }); }
  const pat = low.match(/\b(?:use|show|make it|turn (?:it )?into) (?:a |an )?(chart|flow|flowchart|timeline|table|comparison|phone|diagram|lens|tiles)\b/); if (pat && (ts.length || sc)) add('scene.pattern', { pattern: { chart: 'chart_growth', flow: 'process_flow', flowchart: 'process_flow', timeline: 'repo_proof', table: 'compare_table', comparison: 'versus_split', phone: 'phone_demo', diagram: 'process_flow', lens: 'lens_audit', tiles: 'list_tiles' }[pat[1]] });
  if (!ops.length && !notes.length) notes.push('I could not map that to an edit. Say what to change (font, background, colour treatment, text size, captions, overlay, Ravi expression, music, effects, transition, animation) and where (a time like 00:24, a scene, or "throughout").');
  ops.forEach((o) => assertValid('edit-op/1', o)); return { ops, notes };
}

const pick = (arr, cur) => arr[(arr.indexOf(cur) + 1) % arr.length];
export function applyOps(project, ops, ctx) {
  const O = project.overrides, G = (O.global = O.global || {}), S = (O.scenes = O.scenes || {}), affected = new Set();
  for (const o of ops) {
    assertValid('edit-op/1', o); (o.scenes || []).forEach((s) => affected.add(s)); const a = o.args || {}, id = (o.scenes || [])[0], so = id ? (S[id] = S[id] || {}) : null;
    switch (o.op) {
      case 'style.font': G.fonts = a.pair || pick(FONT_ORDER, G.fonts || (ctx.identity && ctx.identity.fonts) || 'editorial'); break;
      case 'style.background': G.background = a.value; break;
      case 'style.palette': { const th = ctx.identity ? ctx.identity.theme : 'white'; let cur = G.palette || (ctx.identity && ctx.identity.palette); for (let i = 0; i < PAL_ORDER.length; i++) { cur = pick(PAL_ORDER, cur); if (auditStyle(th, cur).ok) break; } G.palette = cur; break; }
      case 'style.cinematic': G.cinematic = !!a.on; break;
      case 'style.grade': G.grade = { ...(G.grade || {}), ...a }; break;
      case 'style.shadow': G.lighting = { ...(G.lighting || {}), contact: a.strength === 'strong' ? 0.5 : 0.36, softness: a.strength === 'strong' ? 1.35 : 1.1 }; break;
      case 'text.scale': if (o.scope === 'global') G.textScale = (G.textScale || 1) * a.factor; else if (so) so.textScale = (so.textScale || 1) * a.factor; break;
      case 'overlay.remove': { const hit = ctx.blocksAt ? ctx.blocksAt(o.t ?? ctx.scenes.find((s) => s.id === id).t0 + 1) : []; const types = hit.filter((b) => !/^(kinetic|hero)$/.test(b.type)).map((b) => b.type); if (so) so.removeTypes = [...new Set([...(so.removeTypes || []), ...(types.length ? types.slice(-1) : [])])]; if (!types.length) o.note = 'nothing but headline text on screen there'; break; }
      case 'caption.size': G.captions = { ...(G.captions || {}), sizeScale: (((G.captions || {}).sizeScale) || 1) * a.factor }; break;
      case 'caption.mode': G.captions = { ...(G.captions || {}), mode: a.mode }; break;
      case 'caption.position': G.captions = { ...(G.captions || {}), yOffset: (((G.captions || {}).yOffset) || 0) + a.dy }; break;
      case 'expression.set': (O.time = O.time || []).push({ t: o.t, expr: a.expr }); break;
      case 'gesture.add': (O.time = O.time || []).push({ t: o.t, gesture: a.g }); break;
      case 'audio.music_gain': G.audio = { ...(G.audio || {}), musicGainDb: (((G.audio || {}).musicGainDb) || 0) + a.db }; break;
      case 'audio.music_energy': G.audio = { ...(G.audio || {}), energyDelta: (((G.audio || {}).energyDelta) || 0) + a.delta, ...(a.mood ? { mood: a.mood } : {}) }; break;
      case 'audio.music_source': G.audio = { ...(G.audio || {}), source: a.source }; break;
      case 'audio.music_mood': G.audio = { ...(G.audio || {}), mood: a.mood }; break;
      case 'audio.sfx_gain': G.audio = { ...(G.audio || {}), sfxGainDb: (((G.audio || {}).sfxGainDb) || 0) + a.db }; break;
      case 'audio.sfx_local': G.audio = { ...(G.audio || {}), sfxLocal: [...(((G.audio || {}).sfxLocal) || []), { t: o.t, db: a.db, within: a.within || 0.5 }] }; break;
      case 'audio.fade_out': G.audio = { ...(G.audio || {}), fadeOut: a.seconds }; break;
      case 'transition.set': if (so) so.in = a.type; break;
      case 'transition.soften': { const SOFT = { whip: 'zoom', dots: 'wipe', iris: 'zoom', zoom: 'wipe', flash: 'wipe', wipe: 'cut', push: 'zoom' }; const cur = ctx.transitionOf ? ctx.transitionOf(id) : null; if (so) so.in = SOFT[cur] || 'wipe'; break; }
      case 'animation.enrich': if (so) so.enrich = true; else for (const s of o.scenes || []) (S[s] = S[s] || {}).enrich = true; if (o.scope === 'global') for (const s of ctx.scenes) (S[s.id] = S[s.id] || {}).enrich = true; break;
      case 'scene.pattern': if (so) so.pattern = a.pattern; break;
    }
  }
  return { affected: [...affected] };
}
