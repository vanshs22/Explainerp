#!/usr/bin/env node
// node tests/run.mjs : regression tests that need no video and no GPU (about 20 s). Every project must compile; every style preset must pass its WCAG audit;
// the concept planner must be deterministic and produce renderable blocks for host and plain films; one still per project must render without throwing.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { registerFonts } from '../engine/theme.mjs'; import { compile } from '../engine/compile.mjs'; import { allBlocks } from '../engine/blocks.mjs'; import { STYLES, auditStyle, chooseStyle } from '../engine/style.mjs'; import { analyze, atWord, directScenes, PATTERNS } from '../engine/concepts.mjs';
registerFonts(); const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, '\n    ', e.message); process.exitCode = 1; } };

for (const [k, v] of Object.entries(STYLES)) t(`style ${k} passes the contrast audit`, () => { const a = auditStyle(v.theme, v.palette); assert.ok(a.ok, 'failing: ' + a.failing.join(', ')); });
t('style chooser: developer topic on a plain film is dark', () => assert.equal(chooseStyle('a CLI plugin for coding agents on github', { host: false }).key, 'dark_editorial'));
t('style chooser: a host film defaults to cream', () => assert.equal(chooseStyle('hello there', { host: true }).key, 'cream_editorial'));
t('atWord disambiguates repeated words', () => { const tk = 'the cat and the dog'.split(' '); assert.equal(atWord(tk, 0), 'the'); assert.equal(atWord(tk, 3), 'the#2'); assert.equal(atWord(['start'], 0), 'start#1'); });
t('number parsing: twenty five thousand', () => { const f = analyze({ say: 'It has twenty five thousand stars.' }, 1, 3, {}); assert.equal(f.nums[0].value, 25000); assert.ok(f.hasStars); });
t('list detection: three short items in one sentence', () => { const f = analyze({ say: 'It checks color, icons, copy, and type.' }, 1, 3, {}); assert.equal(f.lists[0].length, 4); });
t('list detection: two sentences are not one list', () => { const f = analyze({ say: 'Same dashboard, same data. Watch the purple, the glow, and the exclamation marks disappear.' }, 1, 3, {}); assert.equal(f.lists.length, 0); });

const projects = fs.readdirSync(path.join(root, 'projects')).filter((p) => fs.existsSync(path.join(root, 'projects', p, 'storyboard.json')) && fs.existsSync(path.join(root, 'projects', p, 'timing.json')));
for (const p of projects) t(`project ${p} compiles and every block type exists`, () => { const d = path.join(root, 'projects', p), sb = JSON.parse(fs.readFileSync(path.join(d, 'storyboard.json'))), tm = JSON.parse(fs.readFileSync(path.join(d, 'timing.json'))), tl = compile(sb, tm); for (const b of tl.blocks) assert.ok(allBlocks[b.type], `${p}: unknown block ${b.type}`); assert.ok(tl.duration > 5); });

const script = JSON.parse(fs.readFileSync(path.join(root, 'projects/unslop6/script.json'))), research = JSON.parse(fs.readFileSync(path.join(root, 'projects/unslop6/research.json')));
for (const style of ['host', 'board']) t(`concept planner (${style}) is deterministic and every scene has a concept, a comp and blocks`, () => {
  const run = () => directScenes({ ...script, style, theme: 'cream', palette: 'ember' }, { research, assets: Object.fromEntries(Object.keys(script.assets).map((k) => [k, true])), commands: script.commands, chat: script.chat });
  const a = run(), b = run(); assert.deepEqual(JSON.stringify(a), JSON.stringify(b)); for (const d of a) { assert.equal(d.schema, 'scene-direction/1'); assert.ok(PATTERNS[d.concept.pattern]); assert.ok(d.blocks.length > 0); assert.ok(d.concept.alternatives.length >= 0); for (const bl of d.blocks) assert.ok(allBlocks[bl.type], 'block ' + bl.type); } });

// one still per project (scale 0.2) to prove the renderer still runs end to end
for (const p of projects) t(`project ${p} renders a still`, () => { const r = spawnSync('node', [path.join(root, 'tools/render.mjs'), path.join(root, 'projects', p), '--scale', '0.2', '--still', '3'], { encoding: 'utf8' }); assert.equal(r.status, 0, (r.stderr || '').slice(-300)); });
console.log(`${n} passed${process.exitCode ? ', some FAILED' : ''}`);
