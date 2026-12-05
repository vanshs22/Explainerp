#!/usr/bin/env node
// node tools/autoboard.mjs projects/<n>      script.json (+ research.json) -> storyboard.json + direction.v1.json
// script.json: { style: "host"|"board", preset: "auto"|cream_editorial|dark_editorial|colourful_host|minimal_product, hostLook, voice, music, sections, pronounce,
//   assets: {key: "assets/x.png"}, commands: ["..."], chat: {user, reply?}, author, scenes: [{id, sec, say, gap?, pattern?, comp?}] }
// The concept planner (engine/concepts.mjs) chooses what each scene shows; the style (engine/style.mjs) chooses colours that pass WCAG for the topic.
import fs from 'node:fs'; import path from 'node:path';
import { registerFonts, PALETTES } from '../engine/theme.mjs'; import { directScenes } from '../engine/concepts.mjs'; import { chooseStyle, auditStyle } from '../engine/style.mjs';
const proj = path.resolve(process.argv[2]); registerFonts();
const script = JSON.parse(fs.readFileSync(path.join(proj, 'script.json'))), rp = path.join(proj, 'research.json'), research = fs.existsSync(rp) ? JSON.parse(fs.readFileSync(rp)) : null;
const topic = [script.title, research && research.description, research && research.readme_excerpt, ...script.scenes.map((s) => s.say)].filter(Boolean).join(' ');
const st = chooseStyle(topic, { host: script.style === 'host', prefer: script.preset && script.preset !== 'auto' ? script.preset : undefined });
script.theme = script.theme || st.theme; script.palette = script.palette || st.palette;
const audit = auditStyle(script.theme, script.palette); if (!audit.ok) console.warn('style audit failing pairs:', audit.failing.join(', '));
const assets = Object.fromEntries(Object.keys(script.assets || {}).map((k) => [k, true]));
const dirs = directScenes(script, { research, assets, commands: script.commands || [], chat: script.chat, author: script.author, assetTag: script.assetTag });
const scenes = dirs.map((d, i) => { const sc = script.scenes[i]; return { id: sc.id, sec: sc.sec, label: `// ${String(i).padStart(2, '0')} · ${d.narrative.beat}`, say: sc.say, comp: d.comp, ...(sc.gap ? { gap: sc.gap } : {}), ...(sc.in ? { in: sc.in } : {}), blocks: d.blocks, key: d.key }; });
const sb = { style: script.style, theme: script.theme, palette: script.palette, stylePreset: st.key, ...(script.style === 'host' ? { hostLook: script.hostLook || 'ravi' } : {}), direct: true, voice: script.voice, ...(script.music ? { music: script.music } : {}), sections: script.sections, pronounce: script.pronounce || {}, assets: script.assets || {}, claims: script.claims || [], scenes };
fs.writeFileSync(path.join(proj, 'storyboard.json'), JSON.stringify(sb, null, 1));
fs.writeFileSync(path.join(proj, 'direction.v1.json'), JSON.stringify({ schema: 'scene-direction/1', style: { preset: st.key, why: st.why, theme: script.theme, palette: script.palette, note: st.note, audit }, scenes: dirs.map(({ blocks, ...d }) => d) }, null, 1));
console.log(`${scenes.length} scenes, preset ${st.key} (${st.why.slice(0, 60)}), theme ${script.theme}/${script.palette}, audit ${audit.ok ? 'ok' : 'FAIL'}`);
for (const d of dirs) console.log(`  ${d.id.padEnd(4)} ${d.narrative.beat.padEnd(14)} ${d.comp.padEnd(10)} ${d.concept.pattern.padEnd(16)} ${d.concept.alternatives.slice(1, 3).map((a) => a.id + ':' + a.score).join(' ')}`);
