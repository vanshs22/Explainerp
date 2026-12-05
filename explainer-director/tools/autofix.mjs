// Turns the critics' findings into edit ops that are safe to apply without asking: quieter effects where the voice is masked, an enriched camera in a static stretch, a gesture
// where the host is still, another concept where a scene is unbalanced or a twin of its neighbour, a softer transition where frames go blank, a longer fade at the end.
// It never touches the script, the narration or the quality thresholds. Returns the ops it applied (an empty list means nothing safe was left to fix).
import fs from 'node:fs'; import path from 'node:path'; import { applyOps } from '../engine/edits.mjs';
const rd = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : []);
export function autofix(proj, ctx, project, round = 0) {
  const R = path.join(proj, 'review'), ops = [], seen = new Set((project.autofix || []).map((x) => x.key)), sceneAt = (t) => (ctx.scenes.find((s) => t >= s.t0 && t < s.t1) || ctx.scenes[ctx.scenes.length - 1]).id;
  const dirs = fs.existsSync(path.join(proj, 'direction.v1.json')) ? JSON.parse(fs.readFileSync(path.join(proj, 'direction.v1.json'))).scenes : [];
  const push = (key, op, why) => { if (seen.has(key) || ops.length >= 8) return; seen.add(key); ops.push({ schema: 'edit-op/1', op: op.op, scope: op.t !== undefined ? 'time' : 'scene', scenes: [op.scene], ...(op.t !== undefined ? { t: op.t } : {}), args: op.args || {}, text: `autofix: ${why}`, key }); };
  for (const f of rd(path.join(R, 'audio_findings.json'))) {
    if (/masked|nearly as loud/.test(f.problem)) push(`sfx@${Math.round(f.t * 2) / 2}`, { op: 'audio.sfx_local', t: f.t, scene: f.scene, args: { db: -5, within: 0.7 } }, `${f.problem} at ${f.t}s`);
    if (/ending does not fade/.test(f.problem)) push('fade', { op: 'audio.fade_out', scene: f.scene, args: { seconds: 4 } }, f.problem);
  }
  for (const f of rd(path.join(R, 'engagement_findings.json'))) {
    if (/static stretch/.test(f.problem)) push(`enrich:${f.scene}`, { op: 'animation.enrich', scene: f.scene }, `${f.problem} in ${f.scene}`);
    if (/look alike/.test(f.problem)) { const i = ctx.scenes.findIndex((s) => s.id === f.scene), alt = dirs[i] && dirs[i].concept.alternatives.find((a) => a.id !== dirs[i].concept.pattern && a.id !== 'kinetic_plain'); if (alt) push(`pat:${f.scene}`, { op: 'scene.pattern', scene: f.scene, args: { pattern: alt.id } }, `${f.scene} repeats its neighbour: try ${alt.id}`); }
  }
  for (const f of rd(path.join(R, 'render_findings.json'))) {
    if (/nearly still/.test(f.problem)) push(`gest@${Math.round(f.t)}`, { op: 'gesture.add', t: f.t + 0.4, scene: f.scene, args: { g: 'explain' } }, f.problem);
    if (/blank frames/.test(f.problem)) push(`soft:${sceneAt(f.t)}`, { op: 'transition.soften', scene: sceneAt(f.t) }, `${f.problem} at ${f.t}s`);
    if (/hangs from one edge|is thin/.test(f.problem)) { const i = ctx.scenes.findIndex((s) => s.id === f.scene), alt = dirs[i] && dirs[i].concept.alternatives.find((a) => a.id !== dirs[i].concept.pattern); if (alt && round === 0) push(`pat:${f.scene}`, { op: 'scene.pattern', scene: f.scene, args: { pattern: alt.id } }, `${f.scene} unbalanced: try ${alt.id}`); else push(`scale:${f.scene}`, { op: 'text.scale', scene: f.scene, args: { factor: 1.2 } }, `${f.scene} thin: enlarge its type`); }
  }
  if (ops.length) applyOps(project, ops, ctx); project.autofix = [...(project.autofix || []), ...ops.map((o) => ({ key: o.key, op: o.op, t: o.t, scene: o.scenes[0], why: o.text, round }))]; return ops;
}
