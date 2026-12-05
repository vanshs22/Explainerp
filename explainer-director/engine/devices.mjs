// Infographic blocks. draw(ctx, S): S = { lt (local seconds), R {x,y,w,h}, th, p (props), ev (local events [{t,op,...}]), A (loaded images) }
// A block that is on screen changes state on spoken words (ev) instead of cutting away: that is the whole style.
import { createCanvas } from '@napi-rs/canvas';
import { clamp, lerp, ease, P, rr, drawCover, wrap, pen, ellipsePts, fmt, compact, rng, dotShadow } from './core.mjs';
import { icon, logo, brandHex, lum } from './icons.mjs';
import { FONT } from './theme.mjs';

const F = (w, s) => `${w} ${s}px Inter`;
const SERIF = (s) => `italic ${s}px Serif`;
const DISP = (s) => `${FONT.dw} ${s}px ${FONT.display}`;
const MONO = (s) => `500 ${s}px Mono`;
const evs = (S, op) => S.ev.filter((e) => e.op === op);
const when = (S, op, i = 0) => { const e = evs(S, op)[i]; return e ? e.t : Infinity; };
const lastIdx = (S, op) => { let k = -1; for (const e of evs(S, op)) if (e.t <= S.lt) k = e.i ?? k + 1; return k; };

// the lift under a card. Cream paper gets the printed halftone-dot shadow of the reference reels; other themes keep the soft blur.
const HALF = new Map();
export function shadowBox(ctx, th, x, y, w, h, r, fill) {
  if (th.name === 'cream') {
    const dx = 12, dy = 14, reach = 30, step = 7, W = Math.round(w), H = Math.round(h), key = W + 'x' + H; let c = HALF.get(key);
    if (!c) {
      if (HALF.size > 80) HALF.clear();
      // dots are drawn once per card size into a small canvas; thousands of arcs per frame were 7x slower than everything else together
      c = createCanvas(W + 2 * reach + dx + 2, H + 2 * reach + dy + 2); const g = c.getContext('2d'); g.translate(reach, reach); g.fillStyle = 'rgba(20,20,19,0.58)'; g.beginPath();
      for (let py = -reach; py < H + dy + reach; py += step) for (let px = -reach; px < W + dx + reach; px += step) {
        if (px > 6 && px < W - 6 && py > 6 && py < H - 6) continue;
        const ex = Math.max(dx - px, 0, px - (dx + W)), ey = Math.max(dy - py, 0, py - (dy + H)), d = Math.hypot(ex, ey); if (d >= reach) continue;
        const rad = 2.7 * (1 - d / reach) ** 0.9; if (rad < 0.5) continue; g.moveTo(px + rad, py); g.arc(px, py, rad, 0, 7);
      }
      g.fill(); HALF.set(key, c);
    }
    ctx.drawImage(c, x - reach, y - reach);
  } else { ctx.save(); ctx.shadowColor = th.shadow; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18; ctx.fillStyle = fill || th.card; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.fillStyle = fill || th.card; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.restore();
}
export function card(ctx, x, y, w, h, th, r = 40, fill) {
  shadowBox(ctx, th, x, y, w, h, r, fill);
  ctx.save(); ctx.strokeStyle = th.border; ctx.lineWidth = 2; rr(ctx, x, y, w, h, r); ctx.stroke(); ctx.restore();
  if (th.name === 'black') { const g = ctx.createLinearGradient(x, y, x, y + h * 0.5); g.addColorStop(0, 'rgba(255,255,255,0.075)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(x, y, w, h * 0.5); ctx.restore(); } // key light on the top edge of a dark card
}
function pill(ctx, text, x, y, th, { bg, fg, size = 34, padX = 26, h = 66, font } = {}) {
  ctx.font = font || F(800, size); const w = ctx.measureText(text).width + padX * 2;
  ctx.fillStyle = bg || th.accent; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg || th.onAccent; ctx.textBaseline = 'middle'; ctx.fillText(text, x + padX, y + h / 2 + 2);
  return w;
}
// headline text in Archivo Black; *accent* words in the accent colour with a halftone-dot shadow. Shrinks to fit maxW.
function rich(ctx, str, cx, y, size, th, a = 1, align = 'center', maxW = 0) {
  const toks = str.split(/(\*[^*]+\*)/).filter(Boolean).map((s) => (s[0] === '*' ? { t: s.slice(1, -1), acc: true } : { t: s }));
  const track = (sz) => `${(-0.015 * sz).toFixed(2)}px`; // tight tracking on display type
  const wd = (k, sz) => { ctx.font = DISP(sz); ctx.letterSpacing = track(sz); const w = ctx.measureText(k.t).width; ctx.letterSpacing = '0px'; return w; };
  let total = toks.reduce((s, k) => s + wd(k, size), 0); if (maxW && total > maxW) { size *= maxW / total; total = maxW; }
  let x = align === 'center' ? cx - total / 2 : cx;
  ctx.globalAlpha *= a; ctx.textBaseline = 'alphabetic';
  const acc = []; acc.w = total; acc.size = size;
  for (const k of toks) { const w = wd(k, size); ctx.font = DISP(size); ctx.letterSpacing = track(size); if (k.acc) dotShadow(ctx, k.t, DISP(size), x, y, th.name === 'black' ? 'rgba(244,242,236,0.4)' : 'rgba(20,20,19,0.55)', size * 0.05, size * 0.06, Math.max(4, size / 20)); ctx.fillStyle = k.acc ? th.accentDisplay : th.ink; ctx.fillText(k.t, x, y); ctx.letterSpacing = '0px'; if (k.acc) acc.push([x, w]); x += w; }
  ctx.globalAlpha /= a || 1;
  return acc;
}
export function ring(ctx, cx, cy, rx, ry, p, th, seed = 3) { pen(ctx, ellipsePts(cx, cy, rx, ry), p, { w: 9, color: th.bad === '#D8432F' ? '#E23B2E' : th.bad, seed }); }
function star(ctx, cx, cy, r, col) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } ctx.closePath(); ctx.fill(); }
// drawn marks (the fonts have no check/cross glyphs): kind 'ok' or 'no', centre x,y, half-size s
function mark(ctx, x, y, s, kind, col, w = 9) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); if (kind === 'ok') { ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y + s * 0.7); ctx.lineTo(x + s, y - s * 0.7); } else { ctx.moveTo(x - s * 0.8, y - s * 0.8); ctx.lineTo(x + s * 0.8, y + s * 0.8); ctx.moveTo(x + s * 0.8, y - s * 0.8); ctx.lineTo(x - s * 0.8, y + s * 0.8); } ctx.stroke(); ctx.restore(); }
const tagPill = (ctx, th, text, x, y, a = 1) => { ctx.save(); ctx.globalAlpha *= a; ctx.font = MONO(30); const w = ctx.measureText(text).width; ctx.fillStyle = th.bg; ctx.fillRect(x - 8, y - 30, w + 16, 42); ctx.fillStyle = th.muted; ctx.textBaseline = 'alphabetic'; ctx.fillText(text, x, y); ctx.restore(); }; // a plain strip under the halftone shadow keeps small text readable
const pop = (lt, t0, d = 0.28) => ease.back(clamp((lt - t0) / d));

export const blocks = {
  // ---- big kinetic title -------------------------------------------------------------
  hero(ctx, S) {
    const { R, th, p, lt } = S; const lines = p.lines; const size = p.size || 108; const lh = size * 1.22;
    const y0 = R.y + R.h / 2 - ((lines.length - 1) * lh) / 2 + size * 0.3;
    const BS = 104, GAP = 30, shift = p.badge ? (BS + GAP) / 2 : 0; let first = null; // the step sticker sits after the first line; text and sticker are centred as one group
    lines.forEach((ln, i) => { const le = evs(S, 'line').find((e) => e.i === i); const k = P(lt, le ? le.t : 0.05 + i * 0.16, 0.5, ease.back); ctx.save(); ctx.translate(0, (1 - k) * 22); const acc = rich(ctx, ln, R.x + R.w / 2 - (i === 0 ? shift : 0), y0 + i * lh, size, th, clamp(k * 1.4), 'center', R.w - 40 - (i === 0 ? shift * 2 : 0)); if (i === 0) first = acc; ctx.restore();
      const t0 = (le ? le.t : 0.05 + i * 0.16) + 0.45; acc.forEach(([ax, aw], j) => pen(ctx, [[ax, y0 + i * lh + acc.size * 0.2], [ax + aw * 0.5, y0 + i * lh + acc.size * 0.26], [ax + aw, y0 + i * lh + acc.size * 0.18]], P(lt, t0, 0.45, ease.inOut), { w: 9, color: th.accent, seed: 11 + i + j, wob: 2 })); });
    if (p.badge && first) { // tilted sticker with the step number, like the reference
      const bk = pop(lt, 0.45, 0.32), bx = R.x + R.w / 2 - shift + first.w / 2 + GAP + BS / 2, by = y0 - first.size * 0.3; ctx.save(); ctx.translate(bx, by); ctx.rotate(0.12); ctx.scale(bk, bk); ctx.fillStyle = th.accent; ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 6; rr(ctx, -BS / 2, -BS / 2, BS, BS, 26); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.fillStyle = th.onAccent; ctx.font = DISP(68); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(p.badge), 0, 5); ctx.restore(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
    if (p.sub) { ctx.font = MONO(34); ctx.fillStyle = th.muted; ctx.textAlign = 'center'; ctx.globalAlpha = P(lt, 0.6, 0.3); ctx.fillText(p.sub, R.x + R.w / 2, y0 + lines.length * lh + 20); ctx.globalAlpha = 1; ctx.textAlign = 'left'; }
  },

  // ---- repository card (real avatar, real numbers) -------------------------------------
  repo(ctx, S) {
    const { R, th, p, lt, A } = S; const h = 720, y = R.y + (R.h - h) / 2, x = R.x, w = R.w;
    card(ctx, x, y, w, h, th, 44);
    const av = A[p.avatar]; const ax = x + 56, ay = y + 56, as = 150;
    if (av) { ctx.save(); ctx.beginPath(); ctx.roundRect(ax, ay, as, as, 36); ctx.clip(); ctx.drawImage(av, ax, ay, as, as); ctx.restore(); }
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = th.muted; ctx.font = F(600, 38); ctx.fillText(p.owner + ' /', ax + as + 36, ay + 62);
    ctx.fillStyle = th.ink; ctx.font = F(900, 72); ctx.fillText(p.name, ax + as + 36, ay + 134);
    ctx.fillStyle = th.muted; ctx.font = F(600, 44); wrap(ctx, p.desc, w - 112).slice(0, 3).forEach((l, i) => ctx.fillText(l, x + 56, y + 282 + i * 58));
    // stats row
    const sy = y + h - 290;
    const t0 = when(S, 'stars'); const t1 = isFinite(t0) ? t0 : 0.3;
    const sd = (evs(S, 'stars')[0] || {}).dur || 1.1; const stars = p.stars * ease.out(clamp(((S.ltf ?? lt) - t1) / sd));
    ctx.font = F(900, 78); star(ctx, x + 88, sy + 50, 36, th.accent);
    ctx.fillStyle = th.accentDisplay; ctx.fillText(fmt(stars), x + 140, sy + 78);
    ctx.font = F(600, 36); ctx.fillStyle = th.muted; ctx.fillText('stars on GitHub', x + 140, sy + 128);
    if (p.forks) { ctx.font = F(800, 44); ctx.fillStyle = th.ink; ctx.fillText(compact(p.forks * ease.out(clamp(((S.ltf ?? lt) - t1) / sd))), x + 620, sy + 78); ctx.font = F(600, 36); ctx.fillStyle = th.muted; ctx.fillText('forks', x + 620, sy + 128); }
    // chips
    let cx = x + 56; const cy = y + h - 74;
    if (p.lang) { ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(cx + 16, cy + 33, 12, 0, 7); ctx.fill(); ctx.fillStyle = th.ink; ctx.font = F(700, 36); ctx.textBaseline = 'middle'; ctx.fillText(p.lang, cx + 42, cy + 35); cx += 42 + ctx.measureText(p.lang).width + 40; }
    if (p.age) { ctx.font = MONO(32); ctx.fillStyle = th.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(p.age, x + w - 40, cy + 35); ctx.textAlign = 'left'; }
    const kf = when(S, 'free');
    if (p.license && lt >= (isFinite(kf) ? kf : 0.8)) { const k = pop(lt, isFinite(kf) ? kf : 0.8); ctx.save(); ctx.translate(cx + 100, cy + 33); ctx.scale(k, k); ctx.translate(-cx - 100, -cy - 33); pill(ctx, 'FREE · ' + p.license, cx, cy, th, { bg: th.good, fg: '#fff', size: 32, h: 66 }); ctx.restore(); }
    const rg = when(S, 'ring'); if (isFinite(rg)) ring(ctx, x + 300, sy + 44, 250, 62, P(lt, rg, 0.45, ease.inOut), th);
    const rt = when(S, 'rate'); if (isFinite(rt)) { const k = pop(lt, rt); ctx.save(); ctx.translate(x + w - 56, y + 80); ctx.scale(k, k); pill(ctx, '+' + fmt(p.rate) + ' stars / day', -ctx.measureText('+' + fmt(p.rate) + ' stars / day').width - 56, -33, th, { size: 34 }); ctx.restore(); }
  },

  // ---- big number ----------------------------------------------------------------------
  stat(ctx, S) {
    const { R, th, p, lt } = S; const t0 = isFinite(when(S, 'count')) ? when(S, 'count') : 0.15; const v = lerp(p.from || 0, p.value, ease.out(clamp(((S.ltf ?? lt) - t0) / (p.dur || 1.0))));
    const cy = R.y + R.h / 2; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = MONO(38); ctx.fillStyle = th.muted; ctx.fillText(p.label || '', R.x + R.w / 2, cy - 170);
    const txt = (p.prefix || '') + (p.dec ? v.toFixed(p.dec) : p.compact ? compact(v) : fmt(v)) + (p.suffix || ''); let size = 250; ctx.font = DISP(size); while (ctx.measureText(txt).width > R.w - 60) { size -= 8; ctx.font = DISP(size); }
    dotShadow(ctx, txt, DISP(size), R.x + R.w / 2 - ctx.measureText(txt).width / 2, cy + 90, th.name === 'black' ? 'rgba(244,242,236,0.35)' : 'rgba(20,20,19,0.5)', 9, 10, 8);
    ctx.fillStyle = th.ink; ctx.fillText(txt, R.x + R.w / 2, cy + 90);
    ctx.fillStyle = th.accent; ctx.fillRect(R.x + R.w / 2 - 90, cy + 130, 180 * P(lt, t0, 0.5), 10);
    if (p.sub) { ctx.font = F(600, 44); ctx.fillStyle = th.muted; ctx.globalAlpha = P(lt, t0 + 0.5, 0.3); ctx.fillText(p.sub, R.x + R.w / 2, cy + 230); ctx.globalAlpha = 1; }
    const rg = when(S, 'ring'); if (isFinite(rg)) { ctx.font = DISP(size); const w = ctx.measureText(txt).width; ring(ctx, R.x + R.w / 2, cy + 90 - size * 0.34, w / 2 + 50, size * 0.62, P(lt, rg, 0.45, ease.inOut), th); }
    ctx.textAlign = 'left';
  },

  // ---- N steps; the active one lights on its word -----------------------------------------
  steps(ctx, S) {
    const { R, th, p, lt } = S; const n = p.items.length; const gap = 22; const h = Math.min(200, (R.h - gap * (n - 1)) / n); const total = n * h + (n - 1) * gap; const y0 = R.y + (R.h - total) / 2;
    const act = lastIdx(S, 'step');
    p.items.forEach((it, i) => {
      const k = P(lt, 0.06 + i * 0.09, 0.4, ease.back); const on = i === act, done = i < act; const sc = on ? 1.025 : 1;
      const y = y0 + i * (h + gap); ctx.save(); ctx.globalAlpha = clamp(k * 1.5) * (on || done || act < 0 ? 1 : 0.55); ctx.translate(R.x + R.w / 2, y + h / 2 + (1 - k) * 50); ctx.scale(sc * (0.92 + 0.08 * k), sc * (0.92 + 0.08 * k)); ctx.translate(-(R.x + R.w / 2), -(y + h / 2));
      card(ctx, R.x, y, R.w, h, th, 36); if (on) { ctx.strokeStyle = th.accent; ctx.lineWidth = 6; rr(ctx, R.x, y, R.w, h, 36); ctx.stroke(); }
      const bx = R.x + 36, by = y + h / 2 - 48; ctx.fillStyle = done ? th.good : on ? th.accent : th.border; rr(ctx, bx, by, 96, 96, 28); ctx.fill();
      ctx.fillStyle = on || done ? '#fff' : th.muted; ctx.font = F(900, 56); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (done) mark(ctx, bx + 48, by + 50, 22, 'ok', '#fff', 10); else ctx.fillText(String(i + 1), bx + 48, by + 52);
      ctx.textAlign = 'left'; ctx.fillStyle = th.ink; ctx.font = F(900, 66); ctx.fillText(it.title, R.x + 170, y + (it.sub ? h * 0.36 : h / 2));
      if (it.icon) icon(ctx, it.icon, R.x + R.w - 84, y + h / 2, 34, on ? th.accent : th.border, 7);
      if (it.sub) { ctx.fillStyle = th.muted; ctx.font = F(600, 42); wrap(ctx, it.sub, R.w - 300).slice(0, 2).forEach((l, j) => ctx.fillText(l, R.x + 170, y + h * 0.66 + j * 46)); }
      ctx.restore();
    });
  },

  // ---- real screenshot in a window, with zoom + pen circle ---------------------------------
  shot(ctx, S) {
    const { R, th, p, lt, A } = S; const im = A[p.src]; if (!im) return;
    const top = p.badge ? 120 : 0; const cw = R.w, ch = Math.min(R.h - (p.tag ? 100 : 60) - top, cw * (im.height / im.width) + 64); const x = R.x, y = R.y + top + (R.h - top - ch) / 2;
    if (p.badge) rich(ctx, p.badge, R.x + R.w / 2, R.y + 84, 80, th, P(lt, 0.02, 0.2), 'center', R.w - 30);
    card(ctx, x, y, cw, ch, th, 34, th.card);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 38 + i * 36, y + 32, 11, 0, 7); ctx.fill(); });
    const ix = x + 14, iy = y + 64, iw = cw - 28, ih = ch - 78;
    // zoom events: {fx,fy,z}; interpolate between consecutive
    let z = 1, fx = 0.5, fy = 0.5; const zs = evs(S, 'zoom');
    zs.forEach((e) => { const k = P(lt, e.t, 0.7, ease.inOut); z = lerp(z, e.z, k); fx = lerp(fx, e.fx, k); fy = lerp(fy, e.fy, k); });
    z *= 1 + 0.04 * clamp(lt / 6);
    ctx.save(); rr(ctx, ix, iy, iw, ih, 22); ctx.clip(); const s = Math.max(iw / im.width, ih / im.height) * z; const dw = im.width * s, dh = im.height * s;
    const ox = ix - (dw - iw) * fx, oy = iy - (dh - ih) * fy; ctx.drawImage(im, ox, oy, dw, dh);
    evs(S, 'ring').forEach((e, k) => ring(ctx, ox + e.x * dw, oy + e.y * dh, e.rx * dw, e.ry * dh, P(lt, e.t, 0.5, ease.inOut), th, 5 + k));
    // cursor glides to each target and clicks (the viewer's eye follows it)
    const cs = evs(S, 'cursor'); let ci = -1; cs.forEach((c, j) => { if (lt >= c.t - 0.5) ci = j; });
    if (ci >= 0) { const last = cs[ci], prv = ci ? cs[ci - 1] : { x: 0.6, y: 1.06 }, px = prv.x, py = prv.y, k = P(lt, last.t - 0.5, 0.5, ease.inOut);
      const cx = lerp(px, last.x, k), cy = lerp(py, last.y, k), X = ox + cx * dw, Y = oy + cy * dh; const rp = clamp((lt - last.t) / 0.45);
      if (rp > 0 && rp < 1) { ctx.strokeStyle = th.accent; ctx.lineWidth = 6 * (1 - rp); ctx.beginPath(); ctx.arc(X, Y, 14 + 60 * rp, 0, 7); ctx.stroke(); }
      ctx.save(); ctx.translate(X, Y); ctx.scale(1.5, 1.5); ctx.fillStyle = '#111'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 24); ctx.lineTo(7, 18); ctx.lineTo(12, 29); ctx.lineTo(17, 27); ctx.lineTo(12, 16); ctx.lineTo(21, 16); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    if (p.tag) tagPill(ctx, th, p.tag, x + 6, y + ch + 50, P(lt, 0.3, 0.3));
  },

  // ---- before / after: a wipe line sweeps across on the 'reveal' word and the second picture takes over ----------
  slider(ctx, S) {
    const { R, th, p, lt, A } = S; const a = A[p.before], b = A[p.after]; if (!a || !b) return;
    const ch = R.h - 56, x = R.x, y = R.y; card(ctx, x, y, R.w, ch, th, 34, th.card);
    const ix = x + 14, iy = y + 14, iw = R.w - 28, ih = ch - 28; const t0 = when(S, 'reveal'); const k = isFinite(t0) ? ease.inOut(clamp((lt - t0) / 1.3)) : 0; const wx = ix + iw * k;
    const gm = (im) => { const sc = Math.max(iw / im.width, ih / im.height), dw = im.width * sc, dh = im.height * sc; return { dw, dh, ox: ix - (dw - iw) * (p.fx ?? 0.5), oy: iy - (dh - ih) * (p.fy ?? 0.3) }; };
    const cover = (im) => { const g = gm(im); ctx.drawImage(im, g.ox, g.oy, g.dw, g.dh); };
    ctx.save(); rr(ctx, ix, iy, iw, ih, 22); ctx.clip(); cover(a);
    if (k > 0) { ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, wx - ix, ih); ctx.clip(); cover(b); ctx.restore(); }
    if (k < 0.6) { const g = gm(a); evs(S, 'ring').forEach((e, j) => ring(ctx, g.ox + e.x * g.dw, g.oy + e.y * g.dh, e.rx * g.dw, e.ry * g.dh, P(lt, e.t, 0.5, ease.inOut), th, 7 + j)); }
    if (k > 0 && k < 1) { ctx.fillStyle = '#fff'; ctx.fillRect(wx - 3, iy, 6, ih); ctx.beginPath(); ctx.arc(wx, iy + ih / 2, 26, 0, 7); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx - 9, iy + ih / 2 - 8); ctx.lineTo(wx - 15, iy + ih / 2); ctx.lineTo(wx - 9, iy + ih / 2 + 8); ctx.moveTo(wx + 9, iy + ih / 2 - 8); ctx.lineTo(wx + 15, iy + ih / 2); ctx.lineTo(wx + 9, iy + ih / 2 + 8); ctx.stroke(); }
    ctx.restore();
    ctx.textBaseline = 'middle'; if (k < 0.98) pill(ctx, p.labelA || 'before', ix + iw - 190, iy + 22, th, { bg: th.bad, fg: '#fff', size: 30, h: 54, padX: 22 }); if (k > 0.12) pill(ctx, p.labelB || 'after', ix + 22, iy + 22, th, { bg: th.good, fg: '#fff', size: 30, h: 54, padX: 22 });
    if (p.tag) tagPill(ctx, th, p.tag, x + 6, y + ch + 50, P(lt, 0.3, 0.3));
  },

  // ---- terminal ---------------------------------------------------------------------------
  terminal(ctx, S) {
    const { R, th, p, lt } = S; const h = Math.min(R.h, 120 + p.lines.length * 78); const y = R.y + (R.h - h) / 2; const x = R.x;
    shadowBox(ctx, th, x, y, R.w, h, 34, th.code);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 40 + i * 36, y + 38, 11, 0, 7); ctx.fill(); });
    ctx.font = MONO(40); ctx.textBaseline = 'alphabetic';
    p.lines.forEach((ln, i) => {
      const t0 = (() => { const e = evs(S, 'line').find((e) => e.i === i); return e ? e.t : 0.3 + i * 0.7; })(); if (lt < t0) return;
      const yy = y + 120 + i * 78; const kind = ln.k || 'out';
      if (kind === 'bar') { ctx.fillStyle = '#2A2C36'; rr(ctx, x + 40, yy - 34, R.w - 80, 30, 15); ctx.fill(); ctx.fillStyle = th.accent; rr(ctx, x + 40, yy - 34, (R.w - 80) * ease.out(clamp((lt - t0) / (ln.dur || 1.4))), 30, 15); ctx.fill(); return; }
      const col = kind === 'cmd' ? '#F4F2EC' : kind === 'ok' ? th.good : kind === 'dim' ? '#7B7F8C' : '#B9BCC6'; ctx.fillStyle = col;
      const pre = kind === 'cmd' ? '$ ' : ''; const full = pre + ln.t; const n = kind === 'cmd' ? Math.floor((lt - t0) / 0.045) : full.length; const shown = full.slice(0, Math.max(0, n));
      if (kind === 'cmd') { ctx.fillStyle = th.accent; ctx.fillText('$ ', x + 40, yy); ctx.fillStyle = col; ctx.fillText(shown.slice(2), x + 40 + ctx.measureText('$ ').width, yy); if (shown.length < full.length || Math.floor(lt * 2.2) % 2 === 0) { const cw = ctx.measureText('$ ' + shown.slice(2)).width; ctx.fillStyle = th.accent; ctx.fillRect(x + 40 + cw + 4, yy - 36, 18, 44); } }
      else { ctx.globalAlpha = P(lt, t0, 0.2); ctx.fillText(ln.t, x + 40, yy); ctx.globalAlpha = 1; }
    });
  },

  // ---- checklist with a similarity meter -------------------------------------------------
  checklist(ctx, S) {
    const { R, th, p, lt } = S; const n = p.items.length; const rowH = 150; const meterH = p.meter ? 190 : 0; const h = n * rowH + 80 + meterH; const y = R.y + (R.h - h) / 2;
    card(ctx, R.x, y, R.w, h, th, 40);
    if (p.title) { ctx.font = MONO(34); ctx.fillStyle = th.muted; ctx.textBaseline = 'alphabetic'; ctx.fillText(p.title, R.x + 48, y + 62); }
    p.items.forEach((it, i) => {
      const yy = y + 80 + i * rowH; const k = P(lt, 0.1 + i * 0.08, 0.35, ease.back); ctx.globalAlpha = clamp(k * 1.6);
      const ev = evs(S, 'check').find((e) => e.i === i); const ck = ev ? P(lt, ev.t, 0.3, ease.back) : 0; const bad = it.bad && !ev;
      ctx.strokeStyle = ck ? th.good : bad ? th.bad : th.border; ctx.lineWidth = 6; rr(ctx, R.x + 48, yy + 22, 76, 76, 22); ctx.stroke();
      if (ck) { ctx.fillStyle = th.good; rr(ctx, R.x + 48, yy + 22, 76, 76, 22); ctx.fill(); pen(ctx, [[R.x + 66, yy + 62], [R.x + 83, yy + 80], [R.x + 108, yy + 44]], clamp(ck * 1.2), { w: 10, color: '#fff', wob: 0 }); }
      ctx.font = F(800, 56); ctx.fillStyle = ck ? th.muted : th.ink; ctx.textBaseline = 'middle'; ctx.fillText(it.t, R.x + 170, yy + 64);
      if (ck) { const w = ctx.measureText(it.t).width; ctx.fillStyle = th.muted; ctx.fillRect(R.x + 170, yy + 64, w * clamp(ck), 5); }
      ctx.globalAlpha = 1;
    });
    if (p.meter) {
      const my = y + 80 + n * rowH + 30; const pct = p.meter.pct * ease.out(clamp((lt - when(S, 'meter')) / 1.2)); ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = th.border; rr(ctx, R.x + 48, my + 50, R.w - 96, 34, 17); ctx.fill(); ctx.fillStyle = th.accent; rr(ctx, R.x + 48, my + 50, Math.max(34, (R.w - 96) * pct / 100), 34, 17); ctx.fill();
      ctx.font = F(800, 44); ctx.fillStyle = th.muted; ctx.fillText(p.meter.label, R.x + 48, my + 30); ctx.textAlign = 'right'; ctx.fillStyle = th.ink; ctx.font = F(900, 56); ctx.fillText(Math.round(pct) + '%', R.x + R.w - 48, my + 32); ctx.textAlign = 'left';
    }
  },

  // ---- two columns: wrong vs right ---------------------------------------------------------
  versus(ctx, S) {
    const { R, th, p, lt } = S; const cw = (R.w - 36) / 2; const h = 190 + Math.max(p.left.items.length, p.right.items.length) * 130; const y = R.y + (R.h - h) / 2;
    [['left', 0], ['right', 1]].forEach(([key, i]) => {
      const side = p[key]; const col = { good: th.good, bad: th.bad, accent: th.accent, muted: th.muted }[side.col || (i ? 'good' : 'bad')]; const t0 = isFinite(when(S, key)) ? when(S, key) : 0.2 + i * 0.5; const k = P(lt, t0, 0.4, ease.back); const x = R.x + i * (cw + 36);
      if (k <= 0) { ctx.save(); ctx.setLineDash([14, 14]); ctx.strokeStyle = th.border; ctx.lineWidth = 4; rr(ctx, x, y, cw, h, 38); ctx.stroke(); ctx.font = F(900, 60); ctx.fillStyle = th.border; ctx.fillText(side.title, x + 36, y + 100); ctx.restore(); return; } ctx.save(); ctx.globalAlpha = clamp(k * 1.5); ctx.translate(x + cw / 2, y + h / 2 + (1 - k) * 40); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k); ctx.translate(-(x + cw / 2), -(y + h / 2));
      card(ctx, x, y, cw, h, th, 38); ctx.fillStyle = col; rr(ctx, x, y, cw, 14, 7); ctx.fill();
      ctx.font = F(900, 60); ctx.fillStyle = th.ink; ctx.textBaseline = 'alphabetic'; ctx.fillText(side.title, x + 36, y + 100);
      side.items.forEach((t, j) => { const ie = evs(S, key[0] + 'i').find((e) => e.i === j); const tj = P(lt, ie ? ie.t : t0 + 0.25 + j * 0.2, 0.3); ctx.globalAlpha = clamp(k * 1.5) * tj; ctx.font = F(700, 42); mark(ctx, x + 56, y + 190 + j * 130, 16, side.col === 'bad' ? 'no' : 'ok', col, 8); ctx.fillStyle = th.ink; wrap(ctx, t, cw - 140).forEach((ln, q) => ctx.fillText(ln, x + 100, y + 204 + j * 130 + q * 48)); });
      ctx.restore();
    });
  },

  // ---- labelled chips (platforms, tools, tags) ---------------------------------------------
  chips(ctx, S) {
    const { R, th, p, lt } = S; ctx.textBaseline = 'middle'; const size = p.size || 52; ctx.font = F(800, size);
    const rows = []; let row = [], rw = 0; const pad = 40, hh = size * 1.9, gap = 22;
    p.items.forEach((raw, i) => { const it = typeof raw === 'string' ? raw : raw.t; const w = ctx.measureText(it).width + pad * 2 + (raw.icon || raw.logo ? size * 0.8 : 0); if (rw + w > R.w && row.length) { rows.push(row); row = []; rw = 0; } row.push({ it, i, w, ic: raw.icon, lg: raw.logo }); rw += w + gap; }); rows.push(row);
    const y0 = R.y + (R.h - rows.length * (hh + gap)) / 2;
    rows.forEach((r, ri) => { const tw = r.reduce((s, c) => s + c.w + gap, -gap); let x = R.x + (R.w - tw) / 2; r.forEach((c) => {
      const e = evs(S, 'pop').find((e) => e.i === c.i); const t0 = e ? e.t : 0.15 + c.i * 0.18; const k = ease.out(clamp((lt - t0) / 0.26)); const y = y0 + ri * (hh + gap);
      if (k > 0) { ctx.save(); ctx.globalAlpha *= k; ctx.translate(x + c.w / 2, y + hh / 2 + (1 - k) * 16); ctx.scale(0.94 + 0.06 * k, 0.94 + 0.06 * k); ctx.translate(-c.w / 2, -hh / 2); card(ctx, 0, 0, c.w, hh, th, hh / 2); if (c.lg) { const hx = brandHex(c.lg); logo(ctx, c.lg, pad + size * 0.3, hh / 2, size * 0.72, hx && (lum(hx) < 0.18 && th.name === 'black' ? th.ink : hx)); } else if (c.ic) icon(ctx, c.ic, pad + size * 0.3, hh / 2, size * 0.36, th.accent, 6); else { ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(pad - 4, hh / 2, 9, 0, 7); ctx.fill(); } ctx.fillStyle = th.ink; ctx.font = F(800, size); ctx.fillText(c.it, c.ic || c.lg ? pad + size * 0.9 : pad + 14, hh / 2 + 3); ctx.restore(); }
      x += c.w + gap; }); });
  },

  // ---- bar chart of real numbers (weekly commits, releases...) --------------------------------------------------------------
  chart(ctx, S) {
    const { R, th, p, lt } = S; const n = p.bars.length, h = 640, y = R.y + (R.h - h) / 2; card(ctx, R.x, y, R.w, h, th, 44);
    ctx.textBaseline = 'alphabetic'; ctx.font = MONO(34); ctx.fillStyle = th.muted; ctx.fillText(p.title || '', R.x + 48, y + 64);
    const t0 = isFinite(when(S, 'grow')) ? when(S, 'grow') : 0.3, dur = p.dur || 1.6, max = Math.max(...p.bars.map((b) => b.v)), bw = (R.w - 96 - (n - 1) * 20) / n, base = y + h - 110, top = y + 230; let tot = 0;
    p.bars.forEach((b, i) => { const k = ease.out(clamp(((S.ltf ?? lt) - t0 - (i / n) * dur * 0.6) / (dur * 0.5))); const bh = (base - top) * (b.v / max) * k; const x = R.x + 48 + i * (bw + 20); tot += b.v * k;
      ctx.fillStyle = i === n - 1 ? th.accent : th.accent + '99'; rr(ctx, x, base - bh, bw, Math.max(0, bh), 14); ctx.fill();
      if (k > 0.3) { ctx.fillStyle = th.ink; ctx.font = F(800, 40); ctx.textAlign = 'center'; ctx.fillText(fmt(b.v * k), x + bw / 2, base - bh - 14); }
      ctx.fillStyle = th.muted; ctx.font = F(600, 32); ctx.textAlign = 'center'; ctx.fillText(b.l, x + bw / 2, base + 50); ctx.textAlign = 'left'; });
    if (p.total) { ctx.font = F(900, 64); ctx.fillStyle = th.ink; ctx.fillText(fmt(tot), R.x + 48, y + 140); const w = ctx.measureText(fmt(tot)).width; ctx.font = F(700, 40); ctx.fillStyle = th.muted; ctx.fillText(p.total, R.x + 48 + w + 18, y + 140); }
  },

  // ---- a real animated picture (GIF frames): pixel art stays crisp ---------------------------------------------------------------
  clip(ctx, S) {
    const { R, th, p, lt, A } = S; const c = A[p.src]; if (!c || !c.frames) return; const fr = c.frames; const f0 = fr[0]; const cr = p.crop || [0, 0, f0.width, f0.height]; const sc = p.scale || Math.min(1, (R.w - 28) / cr[2]); const w = cr[2] * sc, h = cr[3] * sc;
    const x = R.x + (R.w - w) / 2, y = R.y + (R.h - h - (p.tag ? 50 : 0)) / 2; const i = Math.max(0, Math.floor(lt * c.fps + (p.offset || 0) * c.fps)) % fr.length; // negative offset: hold the first frame, start later
    shadowBox(ctx, th, x - 14, y - 14, w + 28, h + 28, 34, '#0d0b14');
    ctx.save(); rr(ctx, x, y, w, h, 22); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(fr[i], cr[0], cr[1], cr[2], cr[3], x, y, w, h); ctx.restore();
    if (p.tag) { ctx.font = MONO(30); ctx.fillStyle = th.muted; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center'; let tg = p.tag; while (ctx.measureText(tg).width > R.w - 10 && tg.length > 8) tg = tg.slice(0, -2); ctx.fillText(tg, R.x + R.w / 2, y + h + 58); ctx.textAlign = 'left'; }
  },

  // ---- code window: lines type in on words, one line can be lit -----------------------------------------------------------------------
  code(ctx, S) {
    const { R, th, p, lt } = S; const size = p.size || 38, lh = size * 1.55, n = p.lines.length, h = 110 + n * lh + 30, y = R.y + (R.h - h) / 2; shadowBox(ctx, th, R.x, y, R.w, h, 34, '#12131A');
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(R.x + 40 + i * 36, y + 40, 11, 0, 7); ctx.fill(); });
    ctx.font = MONO(28); ctx.fillStyle = '#7B7F8C'; ctx.textBaseline = 'alphabetic'; ctx.fillText(p.title || '', R.x + 170, y + 50);
    const KW = /^(import|from|export|const|let|var|function|return|new|await|async|if|else|for|of|in)$/, TOK = /(\/\/.*$|"[^"]*"|'[^']*'|`[^`]*`|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*|\s+|.)/g;
    const hl = evs(S, 'hl'); const lit = hl.length ? (hl.filter((e) => e.t <= lt).pop() || {}).i : undefined; ctx.font = MONO(size);
    p.lines.forEach((ln, i) => { const e = evs(S, 'line').find((e) => e.i === i); const t0 = e ? e.t : 0.3 + i * 0.5; if (lt < t0) return; const yy = y + 110 + i * lh + size * 0.2; const k = (lt - t0) / (ln.length * 0.012 + 0.2); const shown = Math.min(ln.length, Math.floor(k * ln.length));
      if (lit === i) { ctx.fillStyle = th.accent + '30'; rr(ctx, R.x + 16, yy - size * 1.05, R.w - 32, lh * 0.95, 12); ctx.fill(); ctx.fillStyle = th.accent; ctx.fillRect(R.x + 16, yy - size * 1.05, 6, lh * 0.95); }
      let x = R.x + 44; const txt = ln.slice(0, shown); for (const m of txt.matchAll(TOK)) { const t = m[0]; ctx.fillStyle = /^\/\//.test(t) ? '#6B7080' : /^["'`]/.test(t) ? '#7EE787' : /^\d/.test(t) ? '#FFB86B' : KW.test(t) ? '#FF7AB6' : /^[A-Z]/.test(t) ? '#79C0FF' : '#E6E6EA'; ctx.fillText(t, x, yy); x += ctx.measureText(t).width; }
      if (shown < ln.length) { ctx.fillStyle = th.accent; ctx.fillRect(x + 2, yy - size * 0.85, 4, size); } });
  },

  // ---- grid of icon tiles with a label and a count ----------------------------------------------------------------------------------
  // ghost (tiles, flow): a slot shows dim before its word, so the stage is never empty
  tiles(ctx, S) {
    const { R, th, p, lt } = S; const n = p.items.length, cols = p.cols || 3, rows = Math.ceil(n / cols), g = 24, tw = (R.w - g * (cols - 1)) / cols, th2 = Math.min(250, (R.h - g * (rows - 1)) / rows); const y0 = R.y + (R.h - (rows * th2 + (rows - 1) * g)) / 2;
    p.items.forEach((it, i) => { const e = evs(S, 'pop').find((e) => e.i === i); const t0 = e ? e.t : 0.1 + i * 0.12; const k0 = ease.out(clamp((lt - t0) / 0.28)), k = p.ghost ? Math.max(typeof p.ghost === 'number' ? p.ghost : 0.22, k0) : k0; if (k <= 0) return; const x = R.x + (i % cols) * (tw + g), y = y0 + Math.floor(i / cols) * (th2 + g);
      ctx.save(); ctx.globalAlpha = k; ctx.translate(x + tw / 2, y + th2 / 2 + (1 - k0) * 14); ctx.translate(-tw / 2, -th2 / 2); card(ctx, 0, 0, tw, th2, th, 34); { const fl = clamp(1 - (lt - t0) / 0.7); if (lt >= t0 && fl > 0) { ctx.strokeStyle = th.accent; ctx.lineWidth = 3 + 7 * fl; ctx.globalAlpha = k * fl; rr(ctx, 0, 0, tw, th2, 34); ctx.stroke(); ctx.globalAlpha = k; } } // the tile that just lit gets an accent outline that fades: visible on dark boards too
      if (it.logo) logo(ctx, it.logo, tw / 2, th2 * 0.38, th2 * 0.34, brandHex(it.logo) && lum(brandHex(it.logo)) < 0.18 && th.name === 'black' ? th.ink : undefined); else if (it.mono) { const ms = th2 * 0.34; ctx.fillStyle = th.accent; rr(ctx, tw / 2 - ms / 2, th2 * 0.38 - ms / 2, ms, ms, ms * 0.28); ctx.fill(); ctx.fillStyle = th.onAccent; ctx.font = DISP(ms * 0.62); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.mono, tw / 2, th2 * 0.38 + ms * 0.04); ctx.textBaseline = 'alphabetic'; } else icon(ctx, it.icon, tw / 2, th2 * 0.38, th2 * 0.17, th.accent, 7);
      ctx.fillStyle = th.ink; ctx.font = F(800, 38); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(it.t, tw / 2, th2 * 0.74); if (it.n != null) { ctx.fillStyle = th.muted; ctx.font = MONO(30); ctx.fillText(String(it.n), tw / 2, th2 * 0.74 + 40); } ctx.restore(); });
    ctx.textAlign = 'left';
  },

  // ---- vertical flow with a return loop (draft -> render -> look -> refine) -------------------------------------------------------------
  flow(ctx, S) {
    const { R, th, p, lt } = S; if (p.title) { ctx.font = MONO(36); ctx.fillStyle = th.ink; ctx.globalAlpha *= 0.75; ctx.textBaseline = 'alphabetic'; ctx.fillText(p.title, R.x + 30, R.y + 40); ctx.globalAlpha /= 0.75; } const n = p.nodes.length, g = 56, nh = Math.min(p.title ? 148 : 170, (R.h - 60 - g * (n - 1)) / n), w = R.w - (evs(S, 'loop').length ? 200 : 40), x = R.x + 20, tot = n * nh + (n - 1) * g, y0 = R.y + (R.h - tot) / 2 + (p.title ? 34 : 0);
    const at = (i) => { const e = evs(S, 'node').find((e) => e.i === i); return e ? e.t : 0.2 + i * 0.5; };
    p.nodes.forEach((nd, i) => { const y = y0 + i * (nh + g), k0 = ease.out(clamp((lt - at(i)) / 0.3)), k = p.ghost ? Math.max(typeof p.ghost === 'number' ? p.ghost : 0.22, k0) : k0; if (i && k0 > 0) { const a = ease.out(clamp((lt - at(i) + 0.25) / 0.25)); ctx.strokeStyle = th.accent; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + w / 2, y - g + 8); ctx.lineTo(x + w / 2, y - g + 8 + (g - 26) * a); ctx.stroke(); if (a > 0.95) { ctx.beginPath(); ctx.moveTo(x + w / 2 - 12, y - 24); ctx.lineTo(x + w / 2, y - 10); ctx.lineTo(x + w / 2 + 12, y - 24); ctx.stroke(); } }
      if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.translate(0, (1 - k0) * 18); card(ctx, x, y, w, nh, th, 36); ctx.fillStyle = th.accent + '22'; rr(ctx, x + 28, y + nh / 2 - 48, 96, 96, 28); ctx.fill(); icon(ctx, nd.icon, x + 76, y + nh / 2, 30, th.accent, 7);
      ctx.fillStyle = th.ink; ctx.textBaseline = 'alphabetic'; let fs = 56; ctx.font = F(900, fs); while (ctx.measureText(nd.t).width > w - 186 && fs > 36) { fs -= 2; ctx.font = F(900, fs); } const L2 = ctx.measureText(nd.t).width > w - 186 ? wrap(ctx, nd.t, w - 186) : [nd.t]; L2.slice(0, 2).forEach((ln, q) => ctx.fillText(ln, x + 156, y + nh / 2 + (nd.sub ? -2 : L2.length > 1 ? 4 + q * 44 - 22 + 18 : 18))); if (nd.sub) { ctx.fillStyle = th.muted; ctx.font = F(600, 36); ctx.fillText(nd.sub, x + 156, y + nh / 2 + 44); } ctx.restore(); });
    const le = evs(S, 'loop')[0]; if (le && lt >= le.t) { const a = ease.inOut(clamp((lt - le.t) / 0.7)); const xr = x + w + 48, ya = y0 + nh / 2, yb = y0 + tot - nh / 2; ctx.strokeStyle = th.accent; ctx.lineWidth = 6; ctx.setLineDash([2, 16]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + w, yb); ctx.lineTo(xr, yb); ctx.lineTo(xr, lerp(yb, ya, a)); if (a > 0.98) ctx.lineTo(x + w + 6, ya); ctx.stroke(); ctx.setLineDash([]); ctx.font = MONO(28); ctx.fillStyle = th.accent; ctx.save(); ctx.translate(xr + 36, (ya + yb) / 2); ctx.rotate(Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(p.loop || 'repeat', 0, 0); ctx.restore(); }
  },

  // ---- slam stamp ----------------------------------------------------------------------------
  stamp(ctx, S) {
    const { R, th, p, lt } = S; const t0 = isFinite(when(S, 'slam')) ? when(S, 'slam') : 0.2; if (lt < t0) return; const k = clamp((lt - t0) / 0.18); const sc = lerp(1.3, 1, ease.out(k)); const col = p.color === 'good' ? th.good : p.color === 'bad' ? th.bad : th.accent;
    ctx.save(); ctx.translate(R.x + R.w / 2 + (p.dx || 0), R.y + R.h / 2 + (p.dy || 0)); ctx.rotate(((p.tilt ?? -6) * Math.PI) / 180); ctx.scale(sc, sc); ctx.globalAlpha = clamp(k * 3);
    ctx.font = F(900, p.size || 120); const w = ctx.measureText(p.text).width + 90, h = (p.size || 120) * 1.5;
    ctx.fillStyle = th.name === 'black' ? '#0B0B0F' : '#fff'; rr(ctx, -w / 2, -h / 2, w, h, 26); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 14; rr(ctx, -w / 2, -h / 2, w, h, 26); ctx.stroke();
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.text, 0, 6); ctx.restore(); ctx.textAlign = 'left';
  },

  // ---- avatars grid (real contributor photos) ----------------------------------------------
  avatars(ctx, S) {
    const { R, th, p, lt, A } = S; const n = p.files.length; const cols = Math.min(4, n), rows = Math.ceil(n / cols); const sz = Math.min(190, (R.w - (cols - 1) * 30) / cols); const gw = cols * sz + (cols - 1) * 30; const gh = rows * sz + (rows - 1) * 30;
    const x0 = R.x + (R.w - gw) / 2, y0 = R.y + (R.h - gh) / 2 - 40;
    p.files.forEach((f, i) => { const im = A[f]; const k = pop(lt, 0.1 + i * 0.1); if (!im || k <= 0) return; const x = x0 + (i % cols) * (sz + 30), y = y0 + Math.floor(i / cols) * (sz + 30);
      ctx.save(); ctx.translate(x + sz / 2, y + sz / 2); ctx.scale(k, k); ctx.shadowColor = th.shadow; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; ctx.beginPath(); ctx.arc(0, 0, sz / 2, 0, 7); ctx.fillStyle = th.card; ctx.fill(); ctx.shadowBlur = 0; ctx.clip(); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz); ctx.restore(); });
    ctx.textAlign = 'center'; ctx.font = F(800, 50); ctx.fillStyle = th.ink; ctx.globalAlpha = P(lt, 0.7, 0.3); ctx.fillText(p.label, R.x + R.w / 2, y0 + gh + 110); ctx.globalAlpha = 1; ctx.textAlign = 'left';
  },

  // ---- hub and spokes -----------------------------------------------------------------------
  hub(ctx, S) {
    const { R, th, p, lt, A } = S; const cx = R.x + R.w / 2, cy = R.y + R.h / 2; const n = p.nodes.length; const rad = Math.min(R.w * 0.36, R.h * 0.34);
    p.nodes.forEach((nd, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; const e = evs(S, 'node').find((e) => e.i === i); const t0 = e ? e.t : 0.4 + i * 0.25; const k = P(lt, t0, 0.45, ease.back); if (k <= 0) return;
      const nx = cx + Math.cos(a) * rad * 1.18, ny = cy + Math.sin(a) * rad; const pu = (lt - t0) / 0.7; if (pu > 0 && pu < 1) { ctx.save(); const gl = ctx.createRadialGradient(nx, ny, 0, nx, ny, 260); gl.addColorStop(0, th.accent + '66'); gl.addColorStop(1, th.accent + '00'); ctx.globalAlpha = 1 - pu; ctx.fillStyle = gl; ctx.fillRect(nx - 260, ny - 260, 520, 520); ctx.globalAlpha = 0.55 * (1 - pu); ctx.strokeStyle = th.accent; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(nx, ny, 60 + pu * 90, 0, 7); ctx.stroke(); ctx.restore(); } ctx.strokeStyle = th.accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 5; ctx.setLineDash([2, 14]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(lerp(cx, nx, k), lerp(cy, ny, k)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(nx, ny); ctx.scale(k, k); ctx.font = F(800, 40); const w = ctx.measureText(nd).width + 64; card(ctx, -w / 2, -48, w, 96, th, 48); ctx.fillStyle = th.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(nd, 0, 4); ctx.restore(); });
    const k = pop(lt, 0.05); ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); const r = 118; ctx.shadowColor = th.accent; ctx.shadowBlur = 60; ctx.fillStyle = th.accent; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    if (p.img && A[p.img]) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 12, 0, 7); ctx.clip(); ctx.drawImage(A[p.img], -r + 12, -r + 12, 2 * r - 24, 2 * r - 24); ctx.restore(); } else { ctx.fillStyle = th.onAccent; ctx.font = F(900, 46); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.center, 0, 3); }
    ctx.restore(); ctx.textAlign = 'left';
  },

  // ---- one to three large icon cards that pop on the words that name them (any concept) ---------------------------------------------------------
  bigicon(ctx, S) {
    const { R, th, p, lt } = S; const n = p.items.length, g = 28, cw = n === 1 ? Math.min(R.w, 600) : (R.w - g * (n - 1)) / n, ch = Math.min(R.h, n === 1 ? 600 : 520), y = R.y + (R.h - ch) / 2, x0 = R.x + (R.w - (cw * n + g * (n - 1))) / 2;
    p.items.forEach((it, i) => { const e = evs(S, 'item').find((q) => q.i === i), t0 = e ? e.t : 0.15 + i * 0.2, k1 = P(lt, t0, 0.45, ease.back), k = p.ghost ? Math.max(typeof p.ghost === 'number' ? p.ghost : 0.22, k1) : k1; if (k <= 0) return; const x = x0 + i * (cw + g), r = Math.min(cw * 0.3, 150);
      ctx.save(); ctx.globalAlpha = clamp(k * 1.6); ctx.translate(x + cw / 2, y + ch / 2); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.translate(-cw / 2, -ch / 2); card(ctx, 0, 0, cw, ch, th, 44);
      ctx.fillStyle = th.accent + '22'; ctx.beginPath(); ctx.arc(cw / 2, ch * 0.4, r * 1.25, 0, 7); ctx.fill(); icon(ctx, it.icon, cw / 2, ch * 0.4, r * 0.78, th.accent, 8);
      let fs = n === 1 ? 84 : 58; ctx.font = DISP(fs); while (ctx.measureText(it.t).width > cw - 48 && fs > 30) { fs -= 4; ctx.font = DISP(fs); } ctx.fillStyle = th.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(it.t, cw / 2, ch * 0.84); ctx.restore(); });
    ctx.textAlign = 'left';
  },

  // ---- call to action ------------------------------------------------------------------------
  cta(ctx, S) {
    const { R, th, p, lt } = S; const h = 520, y = R.y + (R.h - h) / 2; card(ctx, R.x, y, R.w, h, th, 44);
    ctx.textBaseline = 'alphabetic'; ctx.font = MONO(36); ctx.fillStyle = th.muted; ctx.fillText(p.kicker || '// your turn', R.x + 52, y + 80);
    ctx.font = F(900, 72); ctx.fillStyle = th.ink; wrap(ctx, p.text, R.w - 104).forEach((l, i) => ctx.fillText(l, R.x + 52, y + 180 + i * 84));
    const bx = R.x + 52, by = y + h - 160; ctx.fillStyle = th.bg; rr(ctx, bx, by, R.w - 104, 100, 50); ctx.fill(); ctx.strokeStyle = th.border; ctx.lineWidth = 3; rr(ctx, bx, by, R.w - 104, 100, 50); ctx.stroke();
    const ty = isFinite(when(S, 'type')) ? when(S, 'type') : 0.6; const n = Math.floor(Math.max(0, lt - ty) / 0.07); ctx.font = F(600, 42); ctx.fillStyle = th.ink; ctx.textBaseline = 'middle'; const typed = p.type.slice(0, n); ctx.fillText(typed, bx + 40, by + 52);
    if (typed.length < p.type.length || Math.floor(lt * 2) % 2 === 0) { ctx.fillStyle = th.accent; ctx.fillRect(bx + 44 + ctx.measureText(typed).width, by + 24, 4, 56); }
    const sent = lt > ty + p.type.length * 0.07 + 0.4; ctx.fillStyle = sent ? th.good : th.accent; const bw = 190; rr(ctx, bx + R.w - 104 - bw - 12, by + 12, bw, 76, 38); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = F(800, 36); ctx.textAlign = 'center'; ctx.fillText(sent ? 'Posted' : 'Post', bx + R.w - 104 - bw / 2 - 12, by + 52); ctx.textAlign = 'left';
  },
};
export { pill, rich, mark, tagPill, pop, evs, when, lastIdx, F, SERIF, DISP, MONO };
