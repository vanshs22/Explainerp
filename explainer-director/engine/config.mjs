// project.json: the film's settings and its history. Presentation (host / plain) and background (light / dark / auto) are two independent fields.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { validate } from './schemas.mjs';
export const sha1 = (x) => crypto.createHash('sha1').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x)).digest('hex');
export const emptyOverrides = () => ({ global: {}, scenes: {}, time: [] });
export const projectPath = (dir) => path.join(dir, 'project.json');
export function loadProject(dir) { const f = projectPath(dir); if (!fs.existsSync(f)) return null; const p = JSON.parse(fs.readFileSync(f)); const e = validate('project/1', p); if (e.length) throw new Error(`${f}: ${e.join('; ')}`); p.overrides = { ...emptyOverrides(), ...(p.overrides || {}) }; return p; }
export function saveProject(dir, p) { const e = validate('project/1', p); if (e.length) throw new Error(`project.json: ${e.join('; ')}`); fs.writeFileSync(projectPath(dir), JSON.stringify(p, null, 1)); return p; }
export const newProject = (name, o = {}) => ({ schema: 'project/1', name, presentation: o.presentation || 'host', background: o.background || 'auto', topic: o.topic || '', stage: 'init', version: 0, overrides: emptyOverrides(), voice: o.voice || { name: 'am_michael', speed: 1.3 }, music: o.music || { auto: true } });
