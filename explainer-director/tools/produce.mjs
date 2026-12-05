#!/usr/bin/env node
// The production workflow with two human gates. Everything between the gates is automatic.
//   init <name> --presentation host|plain --background light|dark|auto [--topic "..."] [--script file.json|file.txt]
//   plan <name>                 autonomous creative direction -> storyboard, contact sheet, direction notes         ==> GATE 1: approve the storyboard
//   approve-storyboard <name>
//   render <name> [--jobs 4] [--no-fix]   assets, scene-level render, audio, QA, automatic fixes, new version      ==> GATE 2: review the film
//   edit <name> "<instruction>" | --ops file.json     natural-language (or structured) edit, incremental re-render, new version
//   approve-final <name> --by "<who>"     only a person does this; a critic pass never does
//   versions <name> | compare <name> v1 v2 | revert <name> v1 | status <name>
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { registerFonts } from '../engine/theme.mjs'; import { compile } from '../engine/compile.mjs'; import { loadProject, saveProject, newProject, sha1 } from '../engine/config.mjs'; import { parseInstruction, applyOps } from '../engine/edits.mjs'; import { renderSegments } from './segments.mjs'; import { autofix } from './autofix.mjs'; import { depthOf } from '../engine/depth.mjs';
const here = path.resolve(path.dirname(new URL(import.meta.url).pathname)), root = path.resolve(here, '..'), PY = process.env.PY || 'python3', FF = process.env.FFMPEG || 'ffmpeg';
const [cmd, name, ...rest] = process.argv.slice(2), opt = (k, d) => (rest.includes(k) ? rest[rest.indexOf(k) + 1] : d), flag = (k) => rest.includes(k);
const dir = name ? path.join(root, 'projects', name) : null, rd = (f) => JSON.parse(fs.readFileSync(f)), wr = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1));
const run = (c, a, o = {}) => { const r = spawnSync(c, a, { stdio: o.quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit', env: process.env, encoding: 'utf8', cwd: root }); if (r.status !== 0 && !o.soft) { console.error((r.stderr || '').slice(-600)); throw new Error(`${c} ${a.slice(0, 2).join(' ')} failed`); } return r; };
const say = (m) => console.log(m);

function ctxOf(d) { const sb = rd(path.join(d, 'storyboard.json')), tm = rd(path.join(d, 'timing.json')); registerFonts(sb.fonts); const tl = compile(sb, tm);
  return { scenes: tm.scenes.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1 })), identity: sb.identity ? { palette: sb.identity.palette, theme: sb.theme, fonts: sb.fonts, domain: sb.identity.domain } : { palette: sb.palette, theme: sb.theme, fonts: sb.fonts || 'editorial' }, blocksAt: (t) => tl.blocks.filter((b) => t >= b.t0 && t < b.t1).sort((a, b) => depthOf(a) - depthOf(b)).map((b) => ({ type: b.type, scene: sb.scenes[b.si].id })), transitionOf: (id) => (sb.scenes.find((s) => s.id === id) || {}).in || null, sb, tl }; }
const sayHash = (d) => sha1(rd(path.join(d, 'script.json')).scenes.map((s) => s.say).join('\n') + JSON.stringify((rd(path.join(d, 'script.json')).pronounce) || {}));

function direct(d, P) { // autonomous creative direction
  run('node', [path.join(here, 'autoboard.mjs'), d]);
  if (!fs.existsSync(path.join(d, 'timing.json')) || P.voiceHash !== sayHash(d)) { say('narration: generating (Kokoro) ...'); run(PY, [path.join(here, 'voice.py'), d]); P.voiceHash = sayHash(d); }
  run('node', [path.join(here, 'audio_plan.mjs'), d]);
}
function preview(d, P) {
  fs.mkdirSync(path.join(d, 'preview'), { recursive: true }); const sb = rd(path.join(d, 'storyboard.json')), tm = rd(path.join(d, 'timing.json')), times = tm.scenes.map((s) => (s.t0 + 0.85 * (s.t1 - s.t0)).toFixed(2));
  run('node', [path.join(here, 'render.mjs'), d, '--scale', '0.4', '--blur', '1', '--still', times.join(',')], { quiet: true });
  const per = 7, files = times.map((t) => path.join(d, 'stills', `t${(+t).toFixed(2)}.png`)); const rows = []; for (let i = 0; i < files.length; i += per) rows.push(files.slice(i, i + per));
  rows.forEach((r, k) => run(FF, ['-y', '-loglevel', 'error', ...r.flatMap((f) => ['-i', f]), '-filter_complex', r.length > 1 ? `${r.map((_, i) => `[${i}]`).join('')}hstack=${r.length}` : 'null', '-q:v', '3', path.join(d, 'preview', `row${k}.jpg`)], { quiet: true })); // hstack needs two inputs or more
  run(FF, ['-y', '-loglevel', 'error', ...rows.flatMap((_, k) => ['-i', path.join(d, 'preview', `row${k}.jpg`)]), '-filter_complex', `${rows.map((_, i) => `[${i}]pad=${432 * per}:768:0:0:gray[r${i}]`).join(';')};${rows.map((_, i) => `[r${i}]`).join('')}vstack=inputs=${rows.length}`, '-q:v', '3', path.join(d, 'preview', 'contact.jpg')], { quiet: true });
  const dir_ = rd(path.join(d, 'direction.v1.json')), au = rd(path.join(d, 'audio.json')), id = sb.identity || {}, L = [`# Storyboard: ${P.name}`, '', `Presentation **${P.presentation}**, background **${P.background}** (resolved: ${sb.background || sb.theme}).`, '',
    '## Overall visual direction', `- Identity: ${id.domain || '-'} / ${id.tone || '-'}; theme **${sb.theme}**, palette **${sb.palette}**, fonts **${sb.fonts}**, grade **${sb.grade && sb.grade.name}**, depth planes and soft shadows on.`, `- Contrast audit: ${id.audit && id.audit.ok ? 'all pairs pass' : 'FAILING ' + JSON.stringify(id.audit)}`,
    `- Music: **${au.music.track}** (wanted ${au.music.want.mood}, energy ${au.music.want.energy}); ${au.sfx.length} sound effects (${au.stats.sfxPer10s} per 10 s)`, '', '## Scenes', '', '| scene | time | narration | beat | visual concept | composition | camera | transition | captions |', '|---|---|---|---|---|---|---|---|---|'];
  dir_.scenes.forEach((s, i) => { const sc = sb.scenes[i], t = tm.scenes[i]; L.push(`| ${s.id} | ${t.t0.toFixed(1)}-${t.t1.toFixed(1)} s | ${sc.say.replace(/\|/g, '/')} | ${s.narrative.beat} | **${s.concept.pattern}**: ${s.concept.why} (alternatives: ${s.concept.alternatives.slice(1).map((a) => a.id).join(', ') || 'none'}) | ${sc.comp} | ${s.camera.move} | ${sc.in || 'swap'} | ${sc.caps || 'full'} |`); });
  fs.writeFileSync(path.join(d, 'preview', 'storyboard.md'), L.join('\n') + '\n'); return path.join(d, 'preview');
}
function qa(d) {
  run('node', [path.join(here, 'critic', 'export.mjs'), d], { quiet: true }); const r = run(PY, [path.join(here, 'critic', 'critic.py'), d, '--all'], { quiet: true, soft: true }), sc = rd(path.join(d, 'review', 'scores.json')); const tm = rd(path.join(d, 'review', 'history.json')).slice(-1)[0] || {};
  return { pass: r.status === 0, overall: tm.overall, stages: Object.fromEntries(Object.entries(sc).map(([k, v]) => [k, v.score])), out: (r.stdout || '').split('\n').filter((l) => /^\s+\d\./.test(l)).slice(0, 5) };
}
async function build(d, P, note) { // render + audio + QA + fixes
  const jobs = +opt('--jobs', 4); let q = null, fixes = [];
  for (let round = 0; round < (flag('--no-fix') ? 1 : 3); round++) {
    direct(d, P); fs.mkdirSync(path.join(d, 'review'), { recursive: true }); const st = await renderSegments(d, { jobs, log: say }); say(`video: ${st.rendered.length}/${st.total} scenes rendered (${st.rendered.join(', ') || 'none'}), ${st.reused} reused, ${st.seconds} s`);
    run(PY, [path.join(here, 'mix.py'), d], { quiet: true }); run(PY, [path.join(here, 'loud.py'), path.join(d, 'mix.wav'), path.join(d, 'mix_norm.wav')], { quiet: true });
    run(FF, ['-y', '-loglevel', 'error', '-i', path.join(d, 'video_silent.mp4'), '-i', path.join(d, 'mix_norm.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', path.join(d, 'final.mp4')], { quiet: true });
    q = qa(d); say(`QA round ${round}: ${q.pass ? 'PASS' : 'FAIL'} overall ${q.overall}  ${JSON.stringify(q.stages)}`); if (flag('--no-fix')) break;
    const ops = autofix(d, ctxOf(d), P, round); if (!ops.length) break; saveProject(d, P); fixes.push(...ops.map((o) => `${o.op}${o.t !== undefined ? '@' + o.t : ''} ${o.scenes[0]}: ${o.text.replace('autofix: ', '')}`)); say(`autofix: ${ops.length} change(s): ${ops.map((o) => o.op).join(', ')}`);
  }
  // snapshot a version
  const vdir = path.join(d, 'versions'); fs.mkdirSync(vdir, { recursive: true }); const hist = fs.existsSync(path.join(vdir, 'history.json')) ? rd(path.join(vdir, 'history.json')) : [], n = hist.length + 1, vd = path.join(vdir, `v${n}`); fs.mkdirSync(vd, { recursive: true });
  for (const f of ['final.mp4']) fs.copyFileSync(path.join(d, f), path.join(vd, f)); for (const f of ['storyboard.json', 'script.json', 'audio.json', 'direction.v1.json']) fs.copyFileSync(path.join(d, f), path.join(vd, f)); wr(path.join(vd, 'overrides.json'), P.overrides);
  const man = { n, label: `v${n}`, note, at: new Date().toISOString(), stage: 'rendered', qa: { pass: q.pass, overall: q.overall, stages: q.stages }, autofix: fixes, rendered: rd(path.join(d, 'review', 'render_stats.json')), storyboard_sha1: sha1(fs.readFileSync(path.join(d, 'storyboard.json'))), overrides_sha1: sha1(P.overrides), final_sha1: sha1(fs.readFileSync(path.join(d, 'final.mp4'))) };
  wr(path.join(vd, 'manifest.json'), man); hist.push({ n, note, at: man.at, overall: q.overall, pass: q.pass, final_sha1: man.final_sha1 }); wr(path.join(vdir, 'history.json'), hist);
  P.stage = 'rendered'; P.version = n; saveProject(d, P); const ap = path.join(d, 'review', 'approved.json'); if (fs.existsSync(ap)) fs.unlinkSync(ap); // a new render is never inherits an old approval
  say(`\nGATE 2: v${n} is ready: ${path.join(vd, 'final.mp4')}\n  QA ${q.pass ? 'PASS' : 'FAIL'} (technical only; NOT approved). ${fixes.length ? 'Automatic fixes applied: ' + fixes.join('; ') : 'No automatic fixes were needed.'}\n  Next: edit "<what to change>", or approve-final --by "<name>".`);
}

const P = dir && fs.existsSync(path.join(dir, 'project.json')) ? loadProject(dir) : null;
try {
  if (cmd === 'init') { fs.mkdirSync(dir, { recursive: true }); const p = newProject(name, { presentation: opt('--presentation', 'host'), background: opt('--background', 'auto'), topic: opt('--topic', '') }); saveProject(dir, p); const sf = opt('--script'); if (sf) { const raw = fs.readFileSync(sf, 'utf8'); let sc; if (sf.endsWith('.json')) sc = JSON.parse(raw); else { const lines = raw.split(/\n+/).map((l) => l.trim()).filter(Boolean), secs = ['hook', 'build', 'proof', 'close']; sc = { scenes: lines.map((l, i) => ({ id: 's' + (i + 1), sec: secs[Math.min(3, Math.floor((i / lines.length) * 4))], say: l })), sections: secs, assets: {}, voice: p.voice }; } fs.writeFileSync(path.join(dir, 'script.json'), JSON.stringify(sc, null, 1)); } say(`project ${name}: ${p.presentation} / ${p.background}${sf ? '' : ' (no script yet: add script.json, or ask the coding agent to write one from the topic)'}`); }
  else if (cmd === 'plan') { direct(dir, P); const pv = preview(dir, P); P.stage = 'planned'; saveProject(dir, P); say(`\nGATE 1: storyboard ready.\n  contact sheet: ${path.join(pv, 'contact.jpg')}\n  scene notes:   ${path.join(pv, 'storyboard.md')}\n  Approve with: approve-storyboard ${name}   (or ask for scene or global changes with: edit ${name} "...")`); }
  else if (cmd === 'approve-storyboard') { P.stage = 'storyboard-approved'; P.storyboardSha1 = sha1(fs.readFileSync(path.join(dir, 'storyboard.json'))); saveProject(dir, P); say('storyboard approved: rendering can start (render ' + name + ')'); }
  else if (cmd === 'render') { if (!['storyboard-approved', 'rendered', 'approved'].includes(P.stage) && !flag('--force')) throw new Error(`stage is "${P.stage}": run plan, then approve-storyboard (or --force)`); await build(dir, P, opt('--note', P.version ? 're-render' : 'initial render')); }
  else if (cmd === 'edit') { let ops, notes = []; const ctx = ctxOf(dir); if (opt('--ops')) ops = rd(opt('--ops')); else ({ ops, notes } = parseInstruction(rest.filter((x) => !x.startsWith('--')).join(' '), ctx)); notes.forEach((n) => say('note: ' + n)); if (!ops.length) process.exit(2); const { affected } = applyOps(P, ops, ctx); saveProject(dir, P); say(`edit: ${ops.map((o) => o.op).join(', ')}; scenes touched: ${affected.length === ctx.scenes.length ? 'all' : affected.join(', ')}`); if (!flag('--no-render')) await build(dir, P, rest.filter((x) => !x.startsWith('--')).join(' ') || 'structured edit'); }
  else if (cmd === 'approve-final') { const by = opt('--by'); if (!by) throw new Error('--by "<name>" is required: approval is a person\'s decision'); const f = path.join(dir, 'final.mp4'); wr(path.join(dir, 'review', 'approved.json'), { approved_by: by, at: new Date().toISOString(), final_sha1: sha1(fs.readFileSync(f)), version: P.version }); P.stage = 'approved'; saveProject(dir, P); say(`approved by ${by}: v${P.version}`); }
  else if (cmd === 'versions') { const h = rd(path.join(dir, 'versions', 'history.json')); h.forEach((v) => say(`v${v.n}  ${v.at.slice(0, 16)}  QA ${v.pass ? 'pass' : 'fail'} ${v.overall}  ${v.note}`)); }
  else if (cmd === 'compare') { const [a, b] = rest; const A = rd(path.join(dir, 'versions', a, 'manifest.json')), B = rd(path.join(dir, 'versions', b, 'manifest.json')), sa = rd(path.join(dir, 'versions', a, 'storyboard.json')), sb2 = rd(path.join(dir, 'versions', b, 'storyboard.json')); const changed = sb2.scenes.filter((s, i) => JSON.stringify(s) !== JSON.stringify(sa.scenes[i])).map((s) => s.id);
    say(`${a} -> ${b}: ${B.note}\n  scenes changed: ${changed.join(', ') || 'none (film-wide or audio)'}\n  film-wide: ${['theme', 'palette', 'fonts', 'depth'].filter((k) => JSON.stringify(sa[k]) !== JSON.stringify(sb2[k])).join(', ') || 'same'}, grade ${JSON.stringify(sa.grade) === JSON.stringify(sb2.grade) ? 'same' : 'changed'}\n  QA: ${A.qa.overall} -> ${B.qa.overall}; stages ${JSON.stringify(Object.fromEntries(Object.keys(B.qa.stages).map((k) => [k, `${A.qa.stages[k] ?? '-'}->${B.qa.stages[k]}`])))}`);
    const tm = rd(path.join(dir, 'timing.json')), pick = (changed.length ? changed : [tm.scenes[0].id]).slice(0, 4).map((id) => tm.scenes.find((s) => s.id === id)), ims = []; for (const s of pick) for (const v of [a, b]) { const f = path.join(dir, 'versions', `cmp_${v}_${s.id}.png`); run(FF, ['-y', '-loglevel', 'error', '-ss', String(s.t0 + 0.85 * (s.t1 - s.t0)), '-i', path.join(dir, 'versions', v, 'final.mp4'), '-frames:v', '1', '-vf', 'scale=270:-1', f], { quiet: true }); ims.push(f); }
    run(FF, ['-y', '-loglevel', 'error', ...ims.flatMap((f) => ['-i', f]), '-filter_complex', ims.length > 1 ? `${ims.map((_, i) => `[${i}]`).join('')}hstack=${ims.length}` : 'null', '-q:v', '3', path.join(dir, 'versions', `compare_${a}_${b}.jpg`)], { quiet: true }); say(`  side by side: versions/compare_${a}_${b}.jpg (before | after per changed scene)`); }
  else if (cmd === 'revert') { const v = rest[0], vd = path.join(dir, 'versions', v); P.overrides = rd(path.join(vd, 'overrides.json')); fs.copyFileSync(path.join(vd, 'script.json'), path.join(dir, 'script.json')); saveProject(dir, P); say(`reverted settings to ${v}; re-rendering (unchanged scenes come from the cache)`); await build(dir, P, `revert to ${v}`); }
  else if (cmd === 'status') { say(JSON.stringify({ name: P.name, presentation: P.presentation, background: P.background, stage: P.stage, version: P.version, approved: fs.existsSync(path.join(dir, 'review', 'approved.json')) }, null, 1)); }
  else say(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 12).join('\n'));
} catch (e) { console.error('error:', e.message); process.exit(1); }
