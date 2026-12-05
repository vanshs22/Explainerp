#!/usr/bin/env node
// node tools/autoboard.mjs projects/<n>      script.json (+ research.json, project.json) -> storyboard.json + direction.v1.json
// V7: project.json holds presentation (host | plain) and background (light | dark | auto) as independent settings, plus the edit overrides. The visual identity
// (palette, theme, font pair, colour grade, lighting, music character) is chosen from the topic by engine/identity.mjs and audited for contrast.
// V6 projects (no project.json) keep their script.json "style" / "preset" behaviour.
import fs from 'node:fs'; import path from 'node:path';
import { registerFonts } from '../engine/theme.mjs'; import { directScenes, cameraFor } from '../engine/concepts.mjs'; import { chooseStyle, auditStyle } from '../engine/style.mjs'; import { chooseIdentity } from '../engine/identity.mjs'; import { loadProject, emptyOverrides } from '../engine/config.mjs';
const proj = path.resolve(process.argv[2]); registerFonts();
const script = JSON.parse(fs.readFileSync(path.join(proj, 'script.json'))), rp = path.join(proj, 'research.json'), research = fs.existsSync(rp) ? JSON.parse(fs.readFileSync(rp)) : null, P = loadProject(proj), O = P ? P.overrides : emptyOverrides(), G = O.global || {};
const topic = [P && P.topic, script.title, research && research.description, research && research.readme_excerpt, ...script.scenes.map((s) => s.say)].filter(Boolean).join(' ');
let sbx = {}; // fields the engine reads
if (P) { // ---- V7
  script.style = P.presentation === 'host' ? 'host' : 'board'; const bg = G.background || P.background, I = chooseIdentity({ text: topic, background: bg, research, assets: script.assets });
  if (G.palette) { const a = auditStyle(I.theme, G.palette); I.palette = G.palette; I.audit = { ok: a.ok, failing: a.failing }; }
  const fonts = G.fonts || I.fonts, grade = { ...I.grade, ...(G.grade || {}) }, lighting = { ...I.lighting, ...(G.lighting || {}) };
  if (G.cinematic) { grade.c = Math.min(0.34, (grade.c || 0.2) + 0.07); grade.cool = (grade.cool || 0.01) + 0.01; grade.lift = (grade.lift || 0) + 0.008; lighting.softness = 0.8; lighting.contact = Math.min(0.5, lighting.contact + 0.12); grade.name += '-cine'; }
  if (G.palette) grade.name += '-' + G.palette;
  script.theme = I.theme; script.palette = I.palette; sbx = { identity: { domain: I.domain, tone: I.tone, background: I.background, palette: I.palette, fonts, music: I.music, why: I.why, audit: I.audit }, fonts, grade, lighting, depth: true, shadow: G.shadow || I.shadow, presentation: P.presentation, background: I.background, captions: G.captions || {}, audioOverrides: G.audio || {}, musicIdentity: I.music };
} else { // ---- V6 compatibility
  const st = chooseStyle(topic, { host: script.style === 'host', prefer: script.preset && script.preset !== 'auto' ? script.preset : undefined }); script.theme = script.theme || st.theme; script.palette = script.palette || st.palette; sbx = { stylePreset: st.key };
}
const audit = auditStyle(script.theme, script.palette); if (!audit.ok) console.warn('style audit failing pairs:', audit.failing.join(', '));
// ---- per-scene overrides (edits): a forced pattern, text scale, removed blocks, a transition, enrichment
script.scenes.forEach((sc) => { const so = (O.scenes || {})[sc.id]; if (so && so.pattern) sc.pattern = so.pattern; if (so && so.in) sc.in = so.in === 'cut' ? 'cut' : so.in; });
import { loadImage, createCanvas } from '@napi-rs/canvas';
async function diffRegions() { // where the "after" picture differs most from the "before" picture, as fractions of the image: where a ring belongs
  const A = script.assets || {}; if (!A.before || !A.after) return []; const g = async (f) => { const im = await loadImage(path.resolve(proj, f)), c = createCanvas(48, 48), x = c.getContext('2d'); x.drawImage(im, 0, 0, 48, 48); return x.getImageData(0, 0, 48, 48).data; };
  const a = await g(A.before), b = await g(A.after), cell = []; for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) { const k = (j * 48 + i) * 4; cell.push({ i, j, d: Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) }); }
  const out = []; for (const c of cell.sort((p, q) => q.d - p.d)) { if (out.length >= 3) break; if (out.every((o) => Math.hypot(o[0] - c.i / 48, o[1] - c.j / 48) > 0.24)) out.push([c.i / 48 + 0.02, c.j / 48 + 0.02]); } return out.sort((p, q) => p[1] - q[1]); }
const diff = await diffRegions();
const assets = Object.fromEntries(Object.keys(script.assets || {}).map((k) => [k, true]));
const dirs = directScenes(script, { research, assets, diff, commands: script.commands || [], chat: script.chat, author: script.author, assetTag: script.assetTag });
const scenes = dirs.map((d, i) => { const sc = script.scenes[i], so = (O.scenes || {})[sc.id] || {}; let blocks = d.blocks;
  if (so.textScale) blocks.forEach((b) => b.type === 'kinetic' && b.props.parts.forEach((p) => p.size && (p.size = Math.round(p.size * so.textScale))));
  if (so.removeTypes) blocks = blocks.filter((b) => !so.removeTypes.includes(b.type)); if (so.hideKinetic) blocks = blocks.filter((b) => b.type !== 'kinetic');
  const cam = so.enrich ? [d.camera.z[0], d.camera.z[1] + (d.camera.z[1] >= d.camera.z[0] ? 0.045 : -0.045)] : d.camera.z;
  return { id: sc.id, sec: sc.sec, label: `// ${String(i).padStart(2, '0')} · ${d.narrative.beat}`, say: sc.say, comp: d.comp, ...(sc.gap ? { gap: sc.gap } : {}), ...(sc.in ? { in: sc.in } : {}), ...(P ? { cam } : {}), ...(so.enrich ? { life: true } : {}), ...(P && blocks.some((b) => b.type === 'kinetic' && b.props.parts.length >= 2 && b.props.parts.reduce((a, q) => a + q.t.split(' ').length, 0) >= 4) ? { caps: 'keywords' } : {}), blocks, key: d.key }; });
const sb = { style: script.style, theme: script.theme, palette: script.palette, ...sbx, ...(script.style === 'host' ? { hostLook: script.hostLook || 'ravi' } : {}), direct: true, voice: (P && P.voice) || script.voice, ...(script.music ? { music: script.music } : {}), sections: script.sections, pronounce: script.pronounce || {}, assets: script.assets || {}, claims: script.claims || [], scenes };
// host acting overrides (expression / gesture at a time) travel in the storyboard; engine/direct.mjs merges them into the plan
if (O.time && O.time.length) sb.actingOverrides = O.time.filter((x) => x.expr || x.gesture).map((x) => ({ t: x.t, ...(x.expr ? { e: x.expr } : {}), ...(x.gesture ? { g: x.gesture } : {}) }));
fs.writeFileSync(path.join(proj, 'storyboard.json'), JSON.stringify(sb, null, 1));
fs.writeFileSync(path.join(proj, 'direction.v1.json'), JSON.stringify({ schema: 'scene-direction/1', identity: sbx.identity || { preset: sbx.stylePreset }, audit, scenes: dirs.map(({ blocks, ...d }) => d) }, null, 1));
console.log(`${scenes.length} scenes, ${P ? `${P.presentation}/${sb.background} -> theme ${script.theme}, palette ${script.palette}, fonts ${sb.fonts}, grade ${sb.grade.name}` : 'V6 style ' + sbx.stylePreset}, audit ${audit.ok ? 'ok' : 'FAIL'}`);
for (const d of dirs) console.log(`  ${d.id.padEnd(4)} ${d.narrative.beat.padEnd(14)} ${d.comp.padEnd(10)} ${d.concept.pattern.padEnd(16)} cam ${d.camera.move} ${d.concept.alternatives.slice(1, 3).map((a) => a.id + ':' + a.score).join(' ')}`);
