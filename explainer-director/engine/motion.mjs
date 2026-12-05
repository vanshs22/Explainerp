// Motion primitives. Entrances and exits are chosen by ROLE (a notification pops, a headline is unmasked, a window swings in, a heavy card drops),
// never one curve for everything. A state is {a alpha, s scale, dx, dy (px), rot (rad), clip (0..1 mask) , clipDir}.
import { clamp, ease } from './core.mjs';

// step response of a damped spring, 0 -> 1 with overshoot. f = frequency in Hz, z = damping ratio (0.3 bouncy, 0.5 lively, 0.8 calm)
export const spr = (t, f = 3, z = 0.5) => {
  if (t <= 0) return 0; const w = 2 * Math.PI * f;
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
const q = (t, d) => clamp(t / d);

export const ENTER = {
  pop:    { d: 0.55, f: (t) => { const k = spr(t, 3.4, 0.42); return { a: clamp(t / 0.07), s: 0.55 + 0.45 * k, dy: (1 - k) * 26, rot: (1 - k) * 0.06 }; } },       // notification, chip, badge
  rise:   { d: 0.6,  f: (t) => { const k = ease.expo(q(t, 0.6)); return { a: 1, dy: (1 - k) * 90, clip: 1, mask: 'rect' }; } },                                      // headline: text rises out of a mask
  drop:   { d: 0.9,  f: (t) => { const k = spr(t, 2.1, 0.34); return { a: clamp(t / 0.08), dy: (1 - k) * -260, rot: (1 - k) * -0.05 }; } },                          // heavy card falls in and settles
  swing:  { d: 0.8,  f: (t) => { const k = spr(t, 2.4, 0.5), m = ease.expo(q(t, 0.5)); return { a: clamp(t / 0.1), dx: (1 - m) * 200, rot: (1 - k) * 0.16, s: 0.9 + 0.1 * m }; } }, // window: arrives tilted from the side, straightens
  zoom:   { d: 0.55, f: (t) => { const k = ease.expo(q(t, 0.55)); return { a: clamp(t / 0.12), s: 1.4 - 0.4 * k }; } },                                                // number / object arrives from the camera
  wipe:   { d: 0.6,  f: (t) => { const k = ease.snap(q(t, 0.55)); return { a: 1, dx: (1 - k) * -30, clip: k, mask: 'left' }; } },                                      // terminal / table: revealed left to right
  float:  { d: 0.9,  f: (t) => { const k = ease.soft(q(t, 0.9)); return { a: clamp(t / 0.35), dy: (1 - k) * 44, s: 0.96 + 0.04 * k }; } },                              // calm
  unfold: { d: 0.7,  f: (t) => { const k = ease.expo(q(t, 0.65)); return { a: clamp(t / 0.1), s: 0.93 + 0.07 * k, dy: (1 - k) * 36, clip: k, mask: 'top' }; } },                                      // a panel opens downward from its top edge
  slide:  { d: 0.7,  f: (t) => { const k = ease.expo(q(t, 0.6)), r = spr(t, 2.2, 0.62); return { a: clamp(t / 0.08), dx: (1 - k) * -330, rot: (1 - r) * -0.03 }; } },                      // slides in from the left and settles with a small turn
  zoomIn: { d: 0.5,  f: (t) => { const k = ease.expo(q(t, 0.5)); return { a: clamp(t / 0.1), s: 1.35 - 0.35 * k }; } },                                               // transition: push through
  whipIn: { d: 0.5,  f: (t) => { const k = ease.expo(q(t, 0.5)); return { a: clamp(t / 0.06), dx: (1 - k) * 760 }; } },                                               // transition: whip pan
};
export const EXIT = {
  fade:    { d: 0.1,  f: (k) => ({ a: 1 - k, s: 1 - 0.03 * k }) },
  pop:     { d: 0.16, f: (k) => ({ a: 1 - k, s: 1 - 0.2 * ease.in(k) }) },
  drop:    { d: 0.2,  f: (k) => ({ a: 1 - k, dy: 90 * ease.in(k) }) },
  zoomOut: { d: 0.26, f: (k) => { const e = ease.in(k); return { a: 1 - clamp((k - 0.2) / 0.8), s: 1 + 0.4 * e }; } },
  whipOut: { d: 0.28, f: (k) => ({ a: 1 - clamp((k - 0.5) / 0.5), dx: -ease.in(k) * 900 }) },
};
export const ENTER_BY_TYPE = { hero: 'rise', kinetic: 'rise', shot: 'swing', collage: 'swing', window: 'swing', phone: 'drop', repo: 'drop', receipt: 'drop', stat: 'zoom', slider: 'swing', code: 'wipe', table: 'wipe', chat: 'float', chips: 'pop', tiles: 'pop', notify: 'pop', callout: 'pop', steps: 'float', checklist: 'float', timeline: 'wipe' };

const ID = { a: 1, s: 1, dx: 0, dy: 0, rot: 0, clip: 1, mask: null };
export const enterState = (style, t) => { const E = ENTER[style] || ENTER.float; return { ...ID, ...E.f(Math.max(0, t)) }; };
export const exitState = (style, k) => (k <= 0 ? ID : { ...ID, ...(EXIT[style] || EXIT.fade).f(clamp(k)) });
export const exitDur = (style) => (EXIT[style] || EXIT.fade).d;
// idle life for floating objects: tiny sway so a card is never frozen paper
export const idle = (t, seed) => ({ dy: Math.sin(t * 0.9 + seed * 2.1) * 3, rot: Math.sin(t * 0.55 + seed) * 0.0035 });
