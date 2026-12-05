// Small structural validators (no dependency). A schema is {field: rule}; rules: 'string' | 'number' | 'boolean' | 'array' | 'object' | ['enum', ...] | {optional: rule} | (v) => string|null
// Used for project.json, edit operations, the audio plan and the scene direction, so a bad file fails with a sentence instead of a stack trace in the renderer.
const opt = (rule) => ({ optional: rule });
const check = (rule, v, path, errs) => {
  if (rule && rule.optional !== undefined) { if (v === undefined || v === null) return; return check(rule.optional, v, path, errs); }
  if (v === undefined || v === null) return errs.push(`${path}: missing`);
  if (typeof rule === 'function') { const e = rule(v); if (e) errs.push(`${path}: ${e}`); return; }
  if (Array.isArray(rule)) { if (rule[0] === 'enum') { if (!rule.slice(1).includes(v)) errs.push(`${path}: "${v}" is not one of ${rule.slice(1).join(', ')}`); } return; }
  if (rule === 'array') { if (!Array.isArray(v)) errs.push(`${path}: expected an array`); return; }
  if (rule === 'object') { if (typeof v !== 'object' || Array.isArray(v)) errs.push(`${path}: expected an object`); return; }
  if (typeof v !== rule) errs.push(`${path}: expected ${rule}, got ${typeof v}`);
};
export const SCHEMAS = {
  'project/1': { schema: ['enum', 'project/1'], name: 'string', presentation: ['enum', 'host', 'plain'], background: ['enum', 'light', 'dark', 'auto'], topic: opt('string'), stage: opt(['enum', 'init', 'planned', 'storyboard-approved', 'rendered', 'approved']), version: opt('number'), overrides: opt('object'), voice: opt('object'), music: opt('object') },
  'edit-op/1': { schema: ['enum', 'edit-op/1'], op: ['enum', 'style.font', 'style.palette', 'style.background', 'style.grade', 'style.shadow', 'style.cinematic', 'text.scale', 'text.hide', 'overlay.remove', 'caption.size', 'caption.mode', 'caption.position', 'expression.set', 'gesture.add', 'audio.music_gain', 'audio.music_energy', 'audio.music_mood', 'audio.music_source', 'audio.sfx_gain', 'audio.sfx_local', 'audio.fade_out', 'transition.set', 'transition.soften', 'animation.enrich', 'scene.pattern'], scope: ['enum', 'global', 'scene', 'time'], scenes: opt('array'), t: opt('number'), args: opt('object'), text: opt('string') },
  'audio-plan/1': { schema: ['enum', 'audio-plan/1'], music: 'object', sfx: 'array', duration: 'number', ducking: 'object' },
};
export function validate(name, obj) { const S = SCHEMAS[name]; if (!S) return [`unknown schema ${name}`]; const errs = []; for (const [k, rule] of Object.entries(S)) check(rule, obj ? obj[k] : undefined, k, errs); return errs; }
export const assertValid = (name, obj) => { const e = validate(name, obj); if (e.length) throw new Error(`${name}: ${e.join('; ')}`); return obj; };
