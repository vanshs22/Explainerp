// Draws one frame: background, stage blocks (swap in/out), captions, furniture, host, transitions, camera.
import { clamp, lerp, ease, P, rr, rng, dotShadow } from './core.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { theme, FONT } from './theme.mjs';
import { card } from './devices.mjs';
import { allBlocks as DEV } from './blocks.mjs';
import { enterState, exitState, idle } from './motion.mjs';
import { drawSlab } from './solid.mjs';
import { depthOf, SHADOWED, applyPlane, panFrom, focusAt, capture, shadowFor, blit, blitTilt } from './depth.mjs';

const F = (w, s) => `${w} ${s}px Inter`;

let GRAIN = null;
function grain(ctx, W, H, strength) { // static film grain: the same pattern every frame, so it never reads as motion
  if (!GRAIN) { GRAIN = createCanvas(270, 480); const g = GRAIN.getContext('2d'); const id = g.createImageData(270, 480); const r = rng(5); for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
  ctx.save(); ctx.globalAlpha = strength; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(GRAIN, 0, 0, W, H); ctx.restore();
}
function bg(ctx, th, t, W, H, px = 0, colorK = 0) {
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H); if (colorK > 0) { ctx.globalAlpha = colorK; ctx.fillStyle = th.accent; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  // five layers: base, drifting colour mesh, dot grid, (content), grade + grain + vignette on top (see the end of draw())
  const dark = th.name === 'black', paper = th.name === 'cream'; const blobs = [[0.18, 0.22, th.accent, dark ? '33' : paper ? '08' : '26', 0.9], [0.88, 0.5, th.accent2, dark ? '2B' : paper ? '06' : '20', 1.1], [0.35, 0.92, th.accent, dark ? '22' : paper ? '05' : '18', 0.8]];
  blobs.forEach(([x, y, c, a, sp], i) => { const cx = W * (x + 0.05 * Math.sin(t * 0.25 * sp + i * 2)), cy = H * (y + 0.035 * Math.cos(t * 0.21 * sp + i)); const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, H * 0.5); g.addColorStop(0, c + a); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); });
  ctx.fillStyle = colorK > 0.5 ? 'rgba(0,0,0,0.12)' : th.dot; const off = (t * 6) % 54, ox = ((px % 54) + 54) % 54; for (let y = -54 + off; y < H; y += 54) for (let x = 27 - ox; x < W + 54; x += 54) ctx.fillRect(x, y, 4, 4);
}
function finish(ctx, th, W, H) {
  const dark = th.name === 'black'; const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.5, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, dark ? 'rgba(0,0,0,0.5)' : 'rgba(60,40,20,0.14)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); grain(ctx, W, H, dark ? 0.07 : th.name === 'cream' ? 0.075 : 0.05);
}

// Caption fit: at most two lines, balanced, inside the caption zone. Size stays at 74 unless a long word forces it down (never below 54).
const CAPFIT = new WeakMap(); let CAPSCALE = 1, CAPY = 0;
function fitCaption(ctx, ch, L) {
  if (CAPFIT.has(ch)) return CAPFIT.get(ch); const maxW = L.caption.w - 24; let out = null;
  for (const size of [74, 70, 66, 62, 58, 54].map((x) => Math.round(x * CAPSCALE))) {
    const fontOf = (w) => (w.key ? `${FONT.dw} ${Math.round(size * 1.08)}px ${FONT.display}` : `600 ${size}px ${FONT.body}`); const sp = size * 0.27;
    const ms = ch.words.map((w) => { ctx.font = fontOf(w); ctx.letterSpacing = `${(-0.012 * size).toFixed(2)}px`; return { w, m: ctx.measureText(w.w).width + (w.key ? 16 : 0) }; }); ctx.letterSpacing = '0px';
    const sum = (a, b) => ms.slice(a, b).reduce((t, o) => t + o.m + sp, -sp);
    if (sum(0, ms.length) <= maxW) { out = { size, fontOf, sp, lines: [ms] }; break; }
    let bi = -1, bw = 1e9; for (let i = 1; i < ms.length; i++) { const x = sum(0, i), y = sum(i, ms.length); if (x <= maxW && y <= maxW && Math.max(x, y) < bw) { bw = Math.max(x, y); bi = i; } }
    if (bi > 0) { out = { size, fontOf, sp, lines: [ms.slice(0, bi), ms.slice(bi)] }; break; }
  }
  if (!out) { const size = 54, fontOf = (w) => (w.key ? `${FONT.dw} 58px ${FONT.display}` : `600 ${size}px ${FONT.body}`); out = { size, fontOf, sp: 15, lines: [ch.words.map((w) => ({ w, m: 200 }))] }; }
  CAPFIT.set(ch, out); return out;
}
function captions(ctx, s, t, th, L, style) {
  const ch = s.chunks.find((c) => t >= c.t0 && t < c.t1); if (!ch) return;
  const { size, fontOf, sp, lines } = fitCaption(ctx, ch, L); const lh = size * 1.2; const yb = L.caption.y + L.caption.h - 62 + CAPY; // the last line always sits on the same baseline
  ctx.textBaseline = 'alphabetic';
  lines.forEach((ln, li) => {
    const tw = ln.reduce((a, o) => a + o.m + sp, -sp); let x = L.caption.x + (L.caption.w - tw) / 2; const y = yb - (lines.length - 1 - li) * lh;
    ln.forEach(({ w, m }) => {
      const t0 = w.t0 - 0.07, k = clamp((t - t0) / 0.1), r = ease.expo(clamp((t - t0) / 0.26)); // a quick fade, a longer rise
      if (k > 0) {
        ctx.save(); ctx.translate(x + m / 2, y + (1 - r) * 16); ctx.globalAlpha = k; ctx.font = fontOf(w); ctx.letterSpacing = `${(-0.012 * size).toFixed(2)}px`; const fs = w.key ? Math.round(size * 1.08) : size;
        if (w.key) {
          dotShadow(ctx, w.w, fontOf(w), -m / 2 + 8, 0, th.name === 'black' ? 'rgba(244,242,236,0.42)' : 'rgba(20,20,19,0.6)', 5, 6);
          ctx.fillStyle = th.accentDisplay; ctx.fillText(w.w, -m / 2 + 8, 0);
          for (let dx = -m / 2 + 10; dx < m / 2 - 6; dx += 9) { ctx.beginPath(); ctx.arc(dx, fs * 0.2, 2.8, 0, 7); ctx.fill(); }
        } else { ctx.fillStyle = th.ink; ctx.fillText(w.w, -m / 2, 0); }
        ctx.restore();
      }
      x += m + sp;
    });
  });
}

function furniture(ctx, s, t, th, sb, W) {
  ctx.textBaseline = 'alphabetic'; ctx.font = `700 34px Mono`; ctx.fillStyle = th.muted; ctx.fillText(s.label || '', 60, 104);
  const secs = sb.sections || []; if (!secs.length) return; const cur = secs.indexOf(s.sec); const n = secs.length;
  if (th.name === 'cream') { ctx.textAlign = 'right'; ctx.font = '700 34px Mono'; ctx.fillStyle = th.muted; const lab = 'STEP '; const num = `${cur + 1}/${n}`; const nw = ctx.measureText(num).width; ctx.fillText(num, W - 60, 104); ctx.fillStyle = th.accentText; ctx.fillText(num, W - 60, 104); ctx.fillStyle = th.muted; ctx.fillText(lab, W - 60 - nw, 104); ctx.textAlign = 'left'; return; }
  const gap = 10; const w = Math.min(70, (360 - gap * (n - 1)) / n);
  secs.forEach((_, i) => { ctx.fillStyle = i < cur ? th.ink : i === cur ? th.accent : th.border; rr(ctx, W - 60 - (n - i) * (w + gap) + gap, 90, w, 10, 5); ctx.fill(); });
}

function halftone(ctx, T, t, W, H, dur = 0.7) {
  const k = 1 - Math.abs((t - T) / (dur / 2)); if (k <= 0) return; const cell = 42; ctx.fillStyle = '#111';
  const diag = (x, y) => (x / W + y / H) / 2; const grow = t < T;
  for (let y = cell / 2; y < H; y += cell) for (let x = cell / 2; x < W; x += cell) {
    const d = diag(x, y); const local = clamp((k - (grow ? d * 0.45 : (1 - d) * 0.45)) / 0.55); const r = cell * 0.74 * ease.inOut(local); if (r > 0.5) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  }
}


// the persistent stopwatch card (bottom left): an alarm-clock face that sweeps once a minute and the elapsed reel time, like the reference reels
function clockCard(ctx, th, t, a) {
  const x = 60, y = 1668, w = 262, h = 196; ctx.save(); ctx.globalAlpha *= a; const bob = Math.sin(t * 0.8) * 2; ctx.translate(0, bob);
  ctx.fillStyle = th.accent; for (const bx of [x + 36, x + w - 36]) { ctx.beginPath(); ctx.arc(bx, y - 4, 20, Math.PI, 0); ctx.fill(); }
  card(ctx, x, y, w, h, th, 30); const cx = x + 82, cy = y + h / 2 + 2;
  ctx.strokeStyle = th.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, 56, 0, 7); ctx.stroke(); ctx.lineWidth = 3; for (let k = 0; k < 12; k++) { const an = (k / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.sin(an) * 46, cy - Math.cos(an) * 46); ctx.lineTo(cx + Math.sin(an) * 52, cy - Math.cos(an) * 52); ctx.stroke(); }
  const an = (t % 60) / 60 * Math.PI * 2, an2 = (t / 600) * Math.PI * 2; ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(an2) * 28, cy - Math.cos(an2) * 28); ctx.stroke();
  ctx.strokeStyle = th.accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(an) * 46, cy - Math.cos(an) * 46); ctx.stroke(); ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
  const m = Math.floor(t / 60), sec = Math.floor(t % 60); ctx.fillStyle = th.ink; ctx.font = '500 44px Mono'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(`${m}:${String(sec).padStart(2, '0')}`, x + 150, cy + 14);
  ctx.restore();
}
const lerpRect = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });
// a block's rectangle at time t: its slot, then each `move` tweens it to a new slot (shared-element move: the same object grows into the next scene)
function rectAt(b, t) { let r = b.rect, rot = b.rot; for (const m of b.moves) { if (t < m.t) break; const k = ease.snap(clamp((t - m.t) / m.dur)); r = lerpRect(r, m.rect, k); rot = lerp(rot, m.rot, k); } return { r, rot }; }

export function makeFrame(tl, sb, A, hostDraw, hostState) {
  const { L, scenes, blocks } = tl; const W = L.W, H = L.H; const V5 = !!sb.direct; CAPSCALE = (sb.captions && sb.captions.sizeScale) || 1; CAPY = (sb.captions && sb.captions.yOffset) || 0;
  const ths = { white: theme('white', sb.accent, sb.accent2), black: theme('black', sb.accent, sb.accent2), cream: theme('cream', sb.accent, sb.accent2) }; const pushT = scenes.filter((s) => s.in === 'push').map((s) => s.t0);
  const onColor = (th) => ({ ...th, ink: '#FFF8EE', accentDisplay: '#141413', accentText: '#141413', muted: 'rgba(255,248,238,0.82)' });
  const colorOf = (s) => !!(s.compD && s.compD.color);
  const whipT = scenes.filter((s) => s.in === 'whip').map((s) => s.t0);
  const dirScene = (s) => (tl.direction ? tl.direction.scenes[s.i] : null);
  return function draw(ctx, t, fi) {
    if (V5) { const tEnd = tl.duration - 0.15; if (t > tEnd) { t = tEnd; fi = Math.round(tEnd * 30); } } // V7: the film ends on a held frame, not on things still moving
    let si = scenes.findIndex((s) => t >= s.t0 && t < s.t1); if (si < 0) si = t >= scenes[scenes.length - 1].t0 ? scenes.length - 1 : 0; const s = scenes[si];
    // colour-block scenes: the paper turns into the accent colour over 0.35 s
    const prevC = si > 0 && colorOf(scenes[si - 1]), curC = colorOf(s); const ck = V5 ? (curC ? (prevC ? 1 : ease.snap(clamp((t - s.t0 + 0.12) / 0.35))) : (prevC ? 1 - ease.snap(clamp((t - s.t0 + 0.12) / 0.35)) : 0)) : 0;
    const base = ths[s.tone || sb.theme], th = ck > 0.5 ? onColor(base) : base;
    const px = whipT.reduce((a, w) => a + 190 * ease.whip(clamp((t - (w - 0.2)) / 0.5)), 0); // the paper slides at a third of the speed of the cards: parallax
    bg(ctx, base, t, W, H, px, ck);
    // camera: zoom per scene; with sb.depth the focus follows the points the scene is about and every depth plane moves by its own amount (parallax)
    const d = dirScene(s), u = ease.soft(clamp((t - s.t0) / Math.max(1, s.t1 - s.t0))); let zc = V5 && s.cam ? lerp(s.cam[0], s.cam[1], u) : 1 + 0.015 * clamp((t - s.t0) / Math.max(1, s.t1 - s.t0));
    for (const p of tl.punches) if (t >= p && t < p + 0.4) zc += 0.02 * (1 - ease.out((t - p) / 0.5));
    const useDepth = V5 && !!sb.depth, mid = [W / 2, L.stage.y + L.stage.h / 2], fo0 = V5 && d && d.focus ? [d.focus.x, d.focus.y] : mid, fo = useDepth && d ? focusAt(d.path, t, fo0) : fo0, cam = { z: zc, pan: useDepth ? panFrom(fo, mid, zc) : [0, 0] }; if (useDepth && s.life) { cam.pan = [cam.pan[0] + Math.sin(t * 0.55) * 11, cam.pan[1] + Math.cos(t * 0.42) * 7]; } // an enriched scene keeps drifting
    const drawBlocks = (over) => {
      for (const b of blocks.filter((b) => !!b.over === over && t >= b.t0 - 0.001 && t < b.t1 + 0.3).sort((a, b) => a.z - b.z)) {
        const lt = t - b.t0, e0 = b.t0 < 0.01 ? 0.45 : 0, dl = b.delay || 0; const bth = ck > 0.5 && /^(hero|kinetic|morph)$/.test(b.type) ? th : base; let alpha, tf = null;
        if (b.enter || b.exit) { // V5 path: entrance and exit by role
          const en = enterState(b.enter || 'float', lt + e0 - dl), ed = b.exitD || 0.1, ek = clamp((t - (b.t1 - ed)) / ed); if (t > b.t1 + 0.02 && ek >= 1) continue; const ex = exitState(b.exit || 'fade', ek);
          alpha = lt + e0 < dl ? 0 : en.a * ex.a; tf = { dx: en.dx + ex.dx, dy: en.dy + ex.dy, rot: en.rot + ex.rot, s: en.s * ex.s, clip: en.clip, mask: en.mask };
        } else { const inK = ease.expo(clamp((lt + e0) / 0.42)); const outK = t > b.t1 - 0.08 ? clamp((t - (b.t1 - 0.08)) / 0.1) : 0; alpha = clamp((lt + e0) / 0.1) * (1 - outK); const px2 = pushT.some((p) => Math.abs(p - b.t0) < 0.01) ? (1 - inK) * 140 : pushT.some((p) => Math.abs(p - b.t1) < 0.01) ? -outK * 140 : 0; const sc = 0.97 + 0.03 * inK; tf = { dx: px2, dy: (1 - inK) * 16, rot: 0, s: sc, clip: 1, mask: null }; }
        if (alpha <= 0.002) continue;
        const { r: R, rot: br } = rectAt(b, t), id = idle(t, b.z + (b.id.length || 0)), sw = (b.float || ['collage', 'window', 'phone', 'shot'].includes(b.type)) && V5 ? id : { dy: 0, rot: 0 }, depth = depthOf(b);
        const hd = tl.direction && tl.direction.holds && tl.direction.holds.find((h) => h.id === b.id), hs = hd && hostState ? hostState(fi ?? Math.round(t * 30)) : null, held = hs && hs.k > 0.01;
        if (held) { const k = ease.snap(clamp(hs.k)), cx0 = R.x + R.w / 2, cy0 = R.y + R.h / 2; tf.dx += (hs.x - cx0) * k; tf.dy += (hs.y - R.h * 0.25 - 10 - cy0) * k; tf.s *= 1 + (0.5 - 1) * k; tf.rot += -0.1 * k; } // the object is in his hand: it follows the wrist, smaller, tilted
        ctx.save(); if (useDepth && !held) applyPlane(ctx, cam, depth, mid, R, W); else if (!held) { ctx.translate(fo[0], fo[1]); ctx.scale(zc, zc); ctx.translate(-fo[0], -fo[1]); }
        const cx = R.x + R.w / 2, cy = R.y + R.h / 2; ctx.translate(cx + tf.dx, cy + tf.dy + sw.dy); ctx.rotate(br + tf.rot + sw.rot); ctx.scale(tf.s, tf.s); ctx.translate(-cx, -cy);
        if (tf.clip < 1) { ctx.beginPath(); if (tf.mask === 'left') ctx.rect(R.x - 60, R.y - 80, (R.w + 120) * tf.clip, R.h + 160); else if (tf.mask === 'top') ctx.rect(R.x - 60, R.y - 60, R.w + 120, (R.h + 120) * tf.clip); else ctx.rect(R.x - 60, R.y - 60, R.w + 120, R.h + 120); ctx.clip(); }
        const mkS = () => ({ pre: e0, lt, ltf: (fi ?? t * 30) / 30 - b.t0, R, th: bth, p: b.props, ev: b.ev.map((e) => ({ ...e, t: e.t - b.t0 })), A, t, b, par: useDepth ? [cam.pan[0] * (depth - 0.5), cam.pan[1] * (depth - 0.5)] : [0, 0] });
        if (useDepth && b.solid) { const cap = capture(R, 150, (g) => DEV[b.type](g, mkS())), sw2 = b.solid.sway || 0, ek = ease.expo(clamp((lt + e0 - dl) / 0.9)); ctx.globalAlpha = alpha; drawSlab(ctx, cap, R, { ...b.solid, rotY: b.solid.rotY + Math.sin(t * 0.8) * sw2 + (1 - ek) * 38, rotX: (b.solid.rotX || 0) + Math.cos(t * 0.6) * sw2 * 0.25 }, bth, (sb.lighting || {}).key); } // a real 3D object (CPU rasteriser, engine/solid.mjs)
        else if (useDepth && SHADOWED.has(b.type)) { const cap = capture(R, 150, (g) => DEV[b.type](g, mkS())); shadowFor(ctx, cap, depth, bth, sb.lighting, alpha); if (b.persp) blitTilt(ctx, cap, R, b.persp, alpha); else blit(ctx, cap, alpha); }
        else { ctx.globalAlpha = alpha; DEV[b.type](ctx, mkS()); }
        ctx.restore();
      }
    };
    drawBlocks(false);
    finish(ctx, base, W, H);
    captions(ctx, s, t, th, L, sb.style);
    furniture(ctx, s, t, th, sb, W);
    if (V5 && sb.style === 'host' && s.compD && s.compD.furn && sb.clock !== false) clockCard(ctx, th, t, 1 - ck);
    for (const sc of scenes) if (sc.in === 'wipe' && Math.abs(t - sc.t0) < 0.25) { const p = ease.whip(clamp((t - (sc.t0 - 0.25)) / 0.5)), x0 = -W * 1.2 + p * W * 2.4; ctx.fillStyle = th.accent; ctx.beginPath(); ctx.moveTo(x0 + 140, 0); ctx.lineTo(x0 + W * 1.2 + 140, 0); ctx.lineTo(x0 + W * 1.2, H); ctx.lineTo(x0, H); ctx.closePath(); ctx.fill(); }
    // transitions: dots wipe is centred on the scene boundary; flash is a white blink; iris is an accent circle that closes over the old scene and opens on the new one
    for (const sc of scenes) {
      if (sc.in === 'dots') halftone(ctx, sc.t0, t, W, H); if (sc.in === 'flash' && t >= sc.t0 && t < sc.t0 + 0.14) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - (t - sc.t0) / 0.14)})`; ctx.fillRect(0, 0, W, H); }
      if (sc.in === 'iris' && Math.abs(t - sc.t0) < 0.34) { const dd = tl.direction && tl.direction.scenes[sc.i], f = dd && dd.focus ? [dd.focus.x, dd.focus.y] : [W / 2, H * 0.45], Rm = Math.hypot(W, H), closing = t < sc.t0, k = closing ? ease.snap(clamp((t - (sc.t0 - 0.34)) / 0.34)) : 1 - ease.snap(clamp((t - sc.t0) / 0.34));
        ctx.save(); ctx.fillStyle = th.accent; ctx.beginPath(); if (closing) { ctx.moveTo(f[0] + Rm * k, f[1]); ctx.arc(f[0], f[1], Rm * k, 0, 7); } else { ctx.rect(0, 0, W, H); ctx.moveTo(f[0] + Rm * (1 - k), f[1]); ctx.arc(f[0], f[1], Rm * (1 - k), 0, 7); } ctx.fill(closing ? 'nonzero' : 'evenodd'); ctx.restore(); }
    }
    if (hostDraw) hostDraw(ctx, fi, th); // the host stays on top of every transition
    drawBlocks(true);
    { const hs = hostDraw && hostState && tl.direction && tl.direction.holds && tl.direction.holds.length ? hostState(fi ?? Math.round(t * 30)) : null; // the hand closes over the object he holds: Ravi again, clipped to the hand
      if (hs && hs.k > 0.3) { ctx.save(); ctx.beginPath(); ctx.arc(hs.x, hs.y - hs.r * 0.1, hs.r, 0, 7); ctx.clip(); hostDraw(ctx, fi, th); ctx.restore(); } }
  };
}
