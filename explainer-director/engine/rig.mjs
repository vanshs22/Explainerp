// Ravi's rig as data: arm kinematics, hand shapes, the gesture library and the expression table. No drawing here, so the director and the critics can import it.
// Coordinates are Ravi space (head near the origin, shoulders at (+-330, 360), y down). "L" is the arm on the viewer's left; R is drawn mirrored.

// Arm: the upper arm hangs from the shoulder, down and a little outward, leaning toward the wrist; the sleeve is cloth, so the forearm stretches to reach the
// wrist. (A strict two-bone solve folds into a chicken wing when the hand is near the shoulder; this cannot flip and is continuous in the wrist target.)
export const SH = [-330, 360], L1 = 330;
export function ik2(wx, wy) {
  const dx = wx - SH[0], dy = wy - SH[1], d = Math.hypot(dx, dy) || 1; let ex = -0.3 + 0.28 * (dx / d), ey = 1; const n = Math.hypot(ex, ey); ex /= n; ey /= n;
  return { E: [SH[0] + ex * L1, SH[1] + ey * L1], W: [wx, wy] };
}

// finger extension [thumb, index, middle, ring, pinky], 0 curled .. 1 straight
export const HANDS = {
  point: { ext: [0.25, 1, 0, 0, 0], spread: 0 }, open: { ext: [0.85, 1, 1, 1, 1], spread: 0.1 }, palm: { ext: [0.9, 1, 1, 1, 1], spread: 0.38 }, stop: { ext: [0.7, 1, 1, 1, 1], spread: 0.02 },
  thumbs: { ext: [1, 0, 0, 0, 0], spread: 0 }, fist: { ext: [0.2, 0, 0, 0, 0], spread: 0 }, claw: { ext: [0.6, 0.7, 0.75, 0.7, 0.6], spread: 0.7 }, chin: { ext: [0.15, 0.9, 0, 0, 0], spread: 0 },
  grip: { ext: [0.45, 0.28, 0.28, 0.28, 0.3], spread: 0 }, pinch: { ext: [0.7, 0.55, 0.12, 0.12, 0.12], spread: 0.05 },
  c1: { ext: [0.2, 1, 0, 0, 0], spread: 0 }, c2: { ext: [0.1, 1, 1, 0, 0], spread: 0.25 }, c3: { ext: [0.1, 1, 1, 1, 0], spread: 0.2 }, c4: { ext: [0.1, 1, 1, 1, 1], spread: 0.15 }, c5: { ext: [1, 1, 1, 1, 1], spread: 0.3 },
};
export const REST = { L: { x: -320, y: 900, a: -0.1, hand: 'open' }, R: { x: 320, y: 900, a: 0.1, hand: 'open' } };

// A gesture: per arm a wrist target {x,y,a (hand angle, rad, 0 = fingers up), hand, prop?, aim? (angle follows the anchor), mv? (motion during the hold)}, a body pose, a default expression.
//   mv: {k:'lin', dx, dy, da} ramps over the hold; {k:'osc', ax, ay, f} oscillates. hold/prep in seconds. front: arms are drawn over the face.
const both = (l, r, o = {}) => ({ L: l, R: r, ...o });
export const G = {
  // explaining
  explain:    { L: { x: -255, y: 310, a: -0.4, hand: 'open' }, body: { lean: -0.01 }, expr: 'smiling', hold: 1.3, prep: 0.45 },
  explainL:   { L: { x: -255, y: 310, a: -0.4, hand: 'open' }, body: { lean: -0.01 }, expr: 'smiling', hold: 1.3, prep: 0.45 },
  explainR:   { R: { x: 265, y: 320, a: 0.45, hand: 'open' }, body: { lean: 0.012 }, expr: 'smiling', hold: 1.3, prep: 0.45 },
  explainBoth: both({ x: -290, y: 305, a: -0.5, hand: 'open' }, { x: 290, y: 305, a: 0.5, hand: 'open' }, { body: { lean: 0 }, expr: 'smiling', hold: 1.5, prep: 0.5 }),
  present:    both({ x: -310, y: 330, a: -1.05, hand: 'palm' }, { x: 310, y: 330, a: 1.05, hand: 'palm' }, { body: { lean: -0.02 }, expr: 'smiling', hold: 1.2, prep: 0.5 }),
  confident:  { L: { x: -300, y: 330, a: -1.1, hand: 'palm' }, body: { lean: -0.035 }, expr: 'happy', hold: 1.2, prep: 0.45 },
  // pointing
  point:      { L: { x: -300, y: 250, a: -0.95, hand: 'point', aim: true }, body: { lean: -0.03, aim: true }, expr: 'curious', hold: 1.5, prep: 0.5 },
  pointR:     { R: { x: 300, y: 250, a: 0.95, hand: 'point', aim: true }, body: { lean: 0.03, aim: true }, expr: 'curious', hold: 1.5, prep: 0.5 },
  pointUp:    { R: { x: 235, y: 190, a: 0.08, hand: 'point' }, body: { lean: 0.01 }, expr: 'curious', hold: 1.3, prep: 0.5 },
  pointDown:  { L: { x: -210, y: 340, a: 2.95, hand: 'point' }, body: { lean: -0.02 }, expr: 'smiling', hold: 1.2, prep: 0.45 },
  // counting
  count1: { R: { x: 225, y: 250, a: 0.1, hand: 'c1' }, expr: 'smiling', hold: 1.4, prep: 0.5 }, count2: { R: { x: 225, y: 250, a: 0.1, hand: 'c2' }, expr: 'smiling', hold: 1.4, prep: 0.35 },
  count3: { R: { x: 225, y: 250, a: 0.1, hand: 'c3' }, expr: 'smiling', hold: 1.4, prep: 0.35 }, count4: { R: { x: 225, y: 250, a: 0.1, hand: 'c4' }, expr: 'smiling', hold: 1.4, prep: 0.35 }, count5: { R: { x: 225, y: 250, a: 0.1, hand: 'c5' }, expr: 'smiling', hold: 1.4, prep: 0.35 },
  // two hands
  bothUp:     both({ x: -300, y: 150, a: -0.3, hand: 'open' }, { x: 300, y: 150, a: 0.3, hand: 'open' }, { body: { lean: 0, shrug: 0.1 }, expr: 'excited', hold: 1.0, prep: 0.45 }),
  wow:        both({ x: -300, y: 150, a: -0.3, hand: 'open' }, { x: 300, y: 150, a: 0.3, hand: 'open' }, { body: { lean: 0.03, shrug: 0.1 }, expr: 'surprised', hold: 1.0, prep: 0.4 }),
  spread:     both({ x: -170, y: 290, a: -0.55, hand: 'palm', mv: { k: 'lin', dx: -190, dy: 0, da: -0.25 } }, { x: 170, y: 290, a: 0.55, hand: 'palm', mv: { k: 'lin', dx: 190, dy: 0, da: 0.25 } }, { body: { lean: 0 }, expr: 'happy', hold: 1.3, prep: 0.5 }),
  together:   both({ x: -380, y: 300, a: -0.8, hand: 'open', mv: { k: 'lin', dx: 250, dy: 10, da: 0.3 } }, { x: 380, y: 300, a: 0.8, hand: 'open', mv: { k: 'lin', dx: -250, dy: 10, da: -0.3 } }, { body: { lean: 0.01 }, expr: 'serious', hold: 1.1, prep: 0.5 }),
  shrug:      both({ x: -340, y: 345, a: -1.0, hand: 'palm' }, { x: 340, y: 345, a: 1.0, hand: 'palm' }, { body: { shrug: 1, lean: 0.01 }, expr: 'confused', hold: 1.0, prep: 0.4 }),
  frustrated: both({ x: -285, y: 265, a: -0.45, hand: 'claw', mv: { k: 'osc', ax: 8, ay: 14, f: 4.2 } }, { x: 285, y: 265, a: 0.45, hand: 'claw', mv: { k: 'osc', ax: 8, ay: 14, f: 4.2 } }, { body: { lean: 0.02 }, expr: 'frustrated', hold: 1.2, prep: 0.4, front: false }),
  surprised:  both({ x: -250, y: 215, a: -0.35, hand: 'open' }, { x: 250, y: 215, a: 0.35, hand: 'open' }, { body: { lean: 0.03, shrug: 0.25 }, expr: 'shocked', hold: 1.1, prep: 0.3, front: true }),
  excited:    { R: { x: 250, y: 190, a: 0.15, hand: 'fist', mv: { k: 'osc', ax: 0, ay: 22, f: 2.6 } }, L: { x: -250, y: 215, a: -0.15, hand: 'fist', mv: { k: 'osc', ax: 0, ay: 22, f: 2.6 } }, body: { shrug: 0.15 }, expr: 'excited', hold: 1.0, prep: 0.4 },
  // single-hand reactions
  thumbs:     { R: { x: 250, y: 285, a: 0.1, hand: 'thumbs' }, expr: 'happy', hold: 1.2, prep: 0.45 },
  stop:       { L: { x: -235, y: 250, a: -0.08, hand: 'stop' }, expr: 'serious', hold: 1.3, prep: 0.45 },
  think:      { L: { x: -190, y: 345, a: 0.62, hand: 'chin' }, body: { lean: 0.02 }, expr: 'thinking', hold: 1.7, prep: 0.55, front: true, gaze: [-0.7, -0.8] },
  magnify:    { L: { x: -290, y: 290, a: -0.9, hand: 'fist', prop: 'magnifier', aim: true }, body: { lean: -0.04, aim: true }, expr: 'curious', hold: 1.9, prep: 0.55 },
  hold:       { L: { x: -255, y: 215, a: -0.2, hand: 'grip' }, body: { lean: -0.02 }, expr: 'smiling', hold: 2.8, prep: 0.6, holds: true },
  holdCard:   { L: { x: -285, y: 300, a: -0.35, hand: 'palm', prop: 'card' }, body: { lean: -0.02 }, expr: 'smiling', hold: 1.7, prep: 0.55 },
  none:       { body: {}, expr: null, hold: 0.8, prep: 0.2 },
};
// legacy names the V3/V4 planner emits

// expression table. brow -1..1 (px lift*11), asym = extra lift of the viewer-right brow, droop = upper lid lowered, mo0 = mouth held open
const E0 = { brow: 0.1, asym: 0, smile: 0.28, worry: 0, frown: 0, surprise: 0, squint: 0, droop: 0, mo0: 0, tilt: 0, laugh: 0 };
const X = (o) => ({ ...E0, ...o });
export const EXPR = {
  neutral: X({}), happy: X({ brow: 0.25, smile: 0.75, squint: 0.25 }), smiling: X({ brow: 0.15, smile: 0.55 }), excited: X({ brow: 0.6, smile: 0.95, surprise: 0.25, squint: 0.1, tilt: 0.03 }),
  surprised: X({ brow: 0.7, smile: 0.15, surprise: 0.85, mo0: 0.22 }), shocked: X({ brow: 1, smile: 0, surprise: 1, mo0: 0.4 }), confused: X({ brow: 0.2, worry: 0.8, asym: 0.5, smile: -0.1, tilt: -0.07 }),
  thinking: X({ brow: 0.35, asym: 0.6, smile: 0.05, tilt: -0.06 }), serious: X({ brow: -0.25, frown: 0.5, smile: 0, droop: 0.3 }), frustrated: X({ brow: -0.5, frown: 0.9, smile: -0.2, squint: 0.35, droop: 0.2 }),
  sad: X({ brow: 0.1, worry: 1, frown: 0.4, smile: -0.5 }), laughing: X({ brow: 0.4, smile: 1, squint: 0.8, mo0: 0.3, laugh: 1 }), skeptical: X({ brow: 0.1, asym: 0.8, smile: 0, droop: 0.45, frown: 0.15, tilt: 0.05 }),
  curious: X({ brow: 0.45, asym: 0.3, smile: 0.25, tilt: 0.08, surprise: 0.1 }),
};
export const EXPR_KEYS = Object.keys(E0);
