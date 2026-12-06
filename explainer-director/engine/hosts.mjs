// which host drawing a storyboard asks for: sb.hostLook = 'ravi' | 'leo' | (anything else = the original rigged hosts)
import { buildHost } from './host.mjs'; import { buildLeo } from './leo.mjs'; import { buildRavi } from './ravi.mjs';
export const hostFor = (sb) => ({ ravi: buildRavi, leo: buildLeo })[sb.hostLook] || buildHost;
