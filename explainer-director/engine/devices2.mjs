// V5 motion-graphics devices. Same contract as devices.mjs: draw(ctx, S), S = { lt, ltf, R, th, p, ev (local), A, t, b }.
// Each one has its own entrance, active state and (through the frame's exit styles) exit; objects that arrive late have their own timing from events.
import { clamp, lerp, ease, rr, drawCover, wrap, pen, ellipsePts, dotShadow, rng } from './core.mjs';
import { icon } from './icons.mjs';
import { spr, enterState } from './motion.mjs';
import { FONT } from './theme.mjs';
import { shape, morphPts } from './shapes.mjs';
import { card, shadowBox, pill, mark, ring, evs, when, F, DISP, MONO } from './devices.mjs';

const BODY = (s) => `600 ${s}px ${FONT.body}`, HAND = (s) => `700 ${s}px Hand`;
const evT = (S, op, i) => { const e = evs(S, op).find((x) => (i === undefined ? true : x.i === i)); return e ? e.t : Infinity; };
const P = (lt, t0, d, e = ease.out) => e(clamp((lt - t0) / d));
const place = (ctx, S, cx, cy, st) => { ctx.translate(cx + st.dx, cy + st.dy); ctx.rotate(st.rot); ctx.scale(st.s, st.s); ctx.translate(-cx, -cy); ctx.globalAlpha *= st.a; };

export const NEW = {
  // ---- a shape that turns into another: a messy form that settles into the thing the scene is about --------------------------------------------------
  morph(ctx, S) {
    const { R, th, p, lt } = S; const a = shape(p.from || 'blob'), b = shape(p.to || 'star'), t0 = isFinite(evT(S, 'morph')) ? evT(S, 'morph') : 0.6, k = ease.snap(clamp((lt - t0) / 0.95)), wob = (1 - k) * 0.06;
    const pts = morphPts(a, b, k).map(([x, y], i) => [x + Math.sin(lt * 2.3 + i * 0.27) * wob, y + Math.cos(lt * 1.9 + i * 0.33) * wob]), r = Math.min(R.w, R.h) * 0.4, cx = R.x + R.w / 2, cy = R.y + R.h / 2, rt = (1 - k) * -0.45 + Math.sin(lt * 0.7) * 0.03;
    const path = (dx, dy) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const X = cx + dx + (x * Math.cos(rt) - y * Math.sin(rt)) * r, Y = cy + dy + (x * Math.sin(rt) + y * Math.cos(rt)) * r; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); };
    ctx.save(); ctx.lineJoin = 'round'; path(r * 0.07, r * 0.09); ctx.fillStyle = th.name === 'black' ? 'rgba(0,0,0,0.45)' : 'rgba(20,20,19,0.22)'; ctx.fill(); path(0, 0); ctx.fillStyle = th.accentDisplay; ctx.fill(); ctx.strokeStyle = th.ink; ctx.lineWidth = 7; ctx.stroke();
    const u = clamp((lt - t0 - 0.95) / 0.8); if (u > 0 && u < 1) { ctx.globalAlpha = 1 - u; ctx.strokeStyle = th.accentDisplay; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, r * (1.05 + 0.5 * ease.out(u)), 0, 7); ctx.stroke(); } ctx.restore();
  },

  // ---- overlapping tilted picture cards, each arriving its own way -------------------------------------------------------------------------
  collage(ctx, S) {
    const { R, th, p, lt, A } = S; const ST = ['swing', 'drop', 'pop', 'float'];
    [...p.items.map((it, i) => ({ ...it, i }))].sort((a, b) => (a.z || 0) - (b.z || 0)).forEach((it) => {
      const evd = isFinite(evT(S, 'item', it.i)), t0 = evd ? evT(S, 'item', it.i) : it.delay ?? 0.05 + it.i * 0.25, ll = evd ? lt : lt + (S.pre || 0); if (ll < t0) return; const st = enterState(it.enter || ST[it.i % ST.length], ll - t0);
      const pz = ((it.z ?? 0) - 0.5) * 2, w = R.w * it.w, h = R.h * it.h, x = R.x + R.w * it.x + (S.par ? S.par[0] * pz * 0.6 : 0), y = R.y + R.h * it.y + (S.par ? S.par[1] * pz * 0.6 : 0), cx = x + w / 2, cy = y + h / 2;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((it.rot || 0) * Math.PI / 180); ctx.translate(-cx, -cy); place(ctx, S, cx, cy, st);
      card(ctx, x, y, w, h, th, 30, '#fff'); drawCover(ctx, A[it.src], x + 12, y + 12, w - 24, h - 24, 20, it.focus || [0.5, 0.5], it.zoom || 1);
      if (it.label) { ctx.save(); ctx.translate(x + w - 18, y + 8); ctx.rotate(0.05); ctx.font = F(800, 30); const lw = ctx.measureText(it.label).width + 44; pill(ctx, it.label, -lw, 0, th, { bg: it.bg || th.accent, fg: th.onAccent, size: 30, h: 56, padX: 22 }); ctx.restore(); }
      for (const e of evs(S, 'ring').filter((e) => e.item === it.i)) ring(ctx, x + w * e.x, y + h * e.y, w * e.rx, h * e.ry, P(lt, e.t, 0.45, ease.inOut), th, 4 + it.i);
      ctx.restore();
    });
  },

  // ---- timeline: a line that draws itself, nodes that pop on words, a counter riding the head ------------------------------------------------
  timeline(ctx, S) {
    const { R, th, p, lt } = S; const y = R.y + R.h * 0.56, x0 = R.x + 50, x1 = R.x + R.w - 50; const t0 = isFinite(evT(S, 'run')) ? Math.max(evT(S, 'run'), isFinite(evT(S, 'node', 0)) ? evT(S, 'node', 0) : 0) : 0.2, // the line starts as the first node lands
     dur = p.dur || 2.4; const k = P(lt, t0, dur, ease.inOut);
    ctx.lineCap = 'round'; ctx.strokeStyle = th.border; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.strokeStyle = th.accent; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, k), y); ctx.stroke();
    p.nodes.forEach((n, i) => { const nx = lerp(x0, x1, n.k), pt = isFinite(evT(S, 'node', i)) ? evT(S, 'node', i) : t0 + n.k * dur, q = ease.back(clamp((lt - pt) / 0.3)); if (q <= 0) return;
      ctx.save(); ctx.translate(nx, y); ctx.scale(q, q); ctx.fillStyle = th.card; ctx.strokeStyle = th.accent; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.globalAlpha = clamp(q); ctx.textAlign = i === p.nodes.length - 1 ? 'right' : i === 0 ? 'left' : 'center'; const up = true, ty = y + 84; ctx.fillStyle = th.ink; ctx.font = DISP(46); ctx.fillText(n.t, nx + (i === 0 ? -20 : i === p.nodes.length - 1 ? 20 : 0), ty + (up ? 0 : 0)); ctx.fillStyle = th.muted; ctx.font = MONO(28); ctx.fillText(n.sub || '', nx + (i === 0 ? -20 : i === p.nodes.length - 1 ? 20 : 0), ty + 40 * (up ? 1 : -1) * 0 + (up ? 38 : -44)); ctx.restore(); });
    if (p.counter) { const v = lerp(p.counter.from, p.counter.to, k), hx = lerp(x0, x1, k); ctx.save(); ctx.translate(hx, y - 92 - Math.sin(k * Math.PI) * 18); ctx.font = F(900, 54); const txt = Math.round(v).toLocaleString('en-US') + (p.counter.suffix || ''); const w = ctx.measureText(txt).width + 56; ctx.fillStyle = th.accent; rr(ctx, -Math.min(w - 20, hx - R.x + 30), -40, w, 80, 40); ctx.fill(); ctx.fillStyle = th.onAccent; ctx.textBaseline = 'middle'; ctx.fillText(txt, -Math.min(w - 20, hx - R.x + 30) + 28, 3); ctx.textBaseline = 'alphabetic'; ctx.restore(); }
    ctx.textAlign = 'left';
  },

  // ---- segmented progress: "pass 4 of 9" ---------------------------------------------------------------------------------------------------
  progress(ctx, S) {
    const { R, th, p, lt } = S; const n = p.n, done = evs(S, 'tick').filter((e) => e.t <= lt).length, gap = 10, w = (R.w - gap * (n - 1)) / n, y = R.y + R.h - 70;
    for (let i = 0; i < n; i++) { const on = i < done, pt = on ? (evs(S, 'tick')[i] || { t: 0 }).t : 0, q = on ? ease.back(clamp((lt - pt) / 0.3)) : 0; ctx.fillStyle = th.border; rr(ctx, R.x + i * (w + gap), y, w, 26, 13); ctx.fill(); if (on) { ctx.fillStyle = th.accent; rr(ctx, R.x + i * (w + gap), y - 6 * q, w, 26 + 6 * q, 13); ctx.fill(); } }
    ctx.font = DISP(110); ctx.fillStyle = th.ink; ctx.textAlign = 'center'; ctx.fillText(`${done}`, R.x + R.w / 2 - 70, y - 40); ctx.fillStyle = th.muted; ctx.font = MONO(44); ctx.textAlign = 'left'; ctx.fillText(`/ ${n} ${p.unit || 'passes'}`, R.x + R.w / 2 - 20, y - 46);
  },

  // ---- a lens that travels over a screenshot and shows it 2.3x -----------------------------------------------------------------------------
  magnify(ctx, S) {
    const { R, th, p, lt, A } = S; const im = A[p.src]; if (!im) return; const h = Math.min(R.h - 20, R.w * im.height / im.width), w = h * im.width / im.height, x = R.x + (R.w - w) / 2, y = R.y + (R.h - h) / 2;
    shadowBox(ctx, th, x, y, w, h, 28, '#fff'); ctx.save(); rr(ctx, x, y, w, h, 28); ctx.clip(); ctx.drawImage(im, x, y, w, h); ctx.restore(); ctx.strokeStyle = th.border; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 28); ctx.stroke();
    const L = evs(S, 'look'); if (!L.length || lt < L[0].t - 0.2) return; let i = 0; while (i + 1 < L.length && lt >= L[i + 1].t) i++; const c = L[i], pv = L[Math.max(0, i - 1)], k = i ? spr(lt - c.t, 2.6, 0.62) : ease.back(clamp((lt - c.t + 0.2) / 0.4));
    const u = lerp(i ? pv.fx : c.fx, c.fx, k), v = lerp(i ? pv.fy : c.fy, c.fy, k), r = p.r || 150, Z = p.zoom || 2.4, lx = x + u * w, ly = y + v * h, sc = w / im.width, sw = (2 * r) / (sc * Z), q = clamp(k + (i ? 1 : 0));
    ctx.save(); ctx.translate(lx, ly); ctx.scale(i ? 1 : q, i ? 1 : q); ctx.translate(-lx, -ly); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lx, ly, r + 8, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, r, 0, 7); ctx.clip(); ctx.drawImage(im, u * im.width - sw / 2, v * im.height - sw / 2, sw, sw, lx - r, ly - r, 2 * r, 2 * r); ctx.restore();
    ctx.strokeStyle = th.ink; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(lx, ly, r + 8, 0, 7); ctx.stroke(); ctx.strokeStyle = '#3B2A1E'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lx + (r + 14) * 0.707, ly + (r + 14) * 0.707); ctx.lineTo(lx + (r + 100) * 0.707, ly + (r + 100) * 0.707); ctx.stroke();
    const lab = (p.labels || [])[i]; if (lab) { ctx.font = F(800, 38); const lw = ctx.measureText(lab).width + 52, px = clamp(lx - lw / 2, R.x, R.x + R.w - lw), py = ly + r + 28 > y + h - 40 ? ly - r - 84 : ly + r + 26; pill(ctx, lab, px, py, th, { bg: th.ink, fg: th.card, size: 38, h: 64, padX: 26 }); }
    ctx.restore();
  },

  // ---- kinetic typography: every part has a role and its own reveal ------------------------------------------------------------------------
  // part: { t, role: headline|support|keyword|note|number, style?: slam|mask|box|type|under|count, size?, swap?: [..] }
  kinetic(ctx, S) {
    const { R, th, p, lt } = S; const ROLE = { headline: { size: 124, font: DISP, style: 'slam' }, support: { size: 64, font: BODY, style: 'mask' }, keyword: { size: 112, font: DISP, style: 'box' }, note: { size: 34, font: MONO, style: 'type' }, number: { size: 230, font: DISP, style: 'count' } };
    const parts = p.parts.map((q, i) => { const r = { ...ROLE[q.role || 'headline'], ...q }; r.size = q.size || r.size; r.t0 = isFinite(evT(S, 'part', i)) ? evT(S, 'part', i) : 0.1 + i * 0.22 - (S.pre || 0); return r; });
    const lhs = parts.map((q) => q.size * 1.18), total = lhs.reduce((a, b) => a + b, 0) + (parts.length - 1) * (p.gap ?? 14); let y = R.y + (R.h - total) / 2; const cx = R.x + R.w / 2;
    parts.forEach((q, i) => {
      const base = y + q.size * 0.9; y += lhs[i] + (p.gap ?? 14); const lt0 = lt - q.t0; if (lt0 < 0) return; let txt = q.swap ? q.swap[Math.min(q.swap.length - 1, evs(S, 'swap').filter((e) => e.t <= lt && (e.i ?? 0) === i).length)] : q.t;
      ctx.save(); ctx.font = q.font(q.size); let size = q.size; while (ctx.measureText(txt).width > R.w - 40 && size > 30) { size -= 6; ctx.font = q.font(size); } const tw = ctx.measureText(txt).width; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      if (q.style === 'slam') { const k = spr(lt0, 2.6, 0.5), s = 1 + (1 - k) * 0.7; ctx.translate(cx, base - size * 0.3); ctx.scale(s, s); ctx.translate(-cx, -(base - size * 0.3)); ctx.globalAlpha *= clamp(lt0 / 0.06); dotShadow(ctx, txt, q.font(size), cx - tw / 2, base, th.name === 'black' ? 'rgba(244,242,236,0.4)' : 'rgba(20,20,19,0.55)', size * 0.05, size * 0.06, Math.max(4, size / 20)); ctx.fillStyle = q.accent ? th.accentDisplay : th.ink; ctx.fillText(txt, cx - tw / 2, base); }
      else if (q.style === 'mask') { const k = ease.expo(clamp(lt0 / 0.5)); ctx.beginPath(); ctx.rect(cx - R.w / 2, base - size * 1.05, R.w, size * 1.4); ctx.clip(); ctx.fillStyle = q.accent ? th.accentText : th.ink; ctx.fillText(txt, cx - tw / 2, base + (1 - k) * size * 1.1); }
      else if (q.style === 'box') { const k = ease.snap(clamp(lt0 / 0.32)), bw = tw + 56, bh = size * 1.12; ctx.translate(cx, base - size * 0.35); ctx.rotate(-0.02); ctx.translate(-cx, -(base - size * 0.35)); ctx.fillStyle = th.accent; ctx.shadowColor = th.name === 'black' ? 'rgba(244,242,236,0.3)' : 'rgba(20,20,19,0.5)'; ctx.shadowOffsetX = 8; ctx.shadowOffsetY = 9; rr(ctx, cx - bw / 2, base - size * 0.9, bw * k, bh, 18); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.beginPath(); ctx.rect(cx - bw / 2, base - size, bw * k, size * 1.4); ctx.clip(); ctx.fillStyle = th.onAccent; ctx.fillText(txt, cx - tw / 2, base); }
      else if (q.style === 'type') { const n = Math.floor(clamp(lt0 / Math.max(0.3, txt.length * 0.035)) * txt.length); ctx.fillStyle = q.accent ? th.accentText : th.muted; ctx.fillText(txt.slice(0, n), cx - tw / 2, base); if (n < txt.length) ctx.fillRect(cx - tw / 2 + ctx.measureText(txt.slice(0, n)).width + 4, base - size * 0.8, 3, size); }
      else if (q.style === 'under') { ctx.fillStyle = th.ink; ctx.fillText(txt, cx - tw / 2, base); pen(ctx, [[cx - tw / 2, base + size * 0.14], [cx, base + size * 0.2], [cx + tw / 2, base + size * 0.12]], P(lt0, 0.25, 0.4, ease.inOut), { w: 9, color: th.accent, seed: 5 + i, wob: 2 }); }
      else if (q.style === 'count') { const v = lerp(q.from || 0, +q.t, ease.out(clamp(lt0 / (q.dur || 1.1)))); txt = (q.prefix || '') + Math.round(v).toLocaleString('en-US') + (q.suffix || ''); const w2 = ctx.measureText(txt).width; dotShadow(ctx, txt, q.font(size), cx - w2 / 2, base, th.name === 'black' ? 'rgba(244,242,236,0.35)' : 'rgba(20,20,19,0.5)', 9, 10, 8); ctx.fillStyle = th.ink; ctx.fillText(txt, cx - w2 / 2, base); }
      ctx.restore();
    });
  },

  // ---- chat window: typed user lines, AI lines with typing dots ----------------------------------------------------------------------------
  chat(ctx, S) {
    const { R, th, p, lt } = S; const w = R.w; ctx.save(); let need = 118 + 36; p.messages.forEach((m, i) => { const t0 = isFinite(evT(S, 'msg', i)) ? evT(S, 'msg', i) : 0.2 + i * 0.8; if (lt < t0) return; ctx.font = m.from === 'user' ? MONO(42) : BODY(46); const n = wrap(ctx, m.text, w - 200).length, k = ease.out(clamp((lt - t0) / 0.4)); need += (n * 62 + 44 + 26) * k; }); ctx.restore();
    const h = Math.min(R.h, Math.max(440, need)); const x = R.x, y = R.y + (R.h - h) / 2; card(ctx, x, y, w, h, th, 36); // the window grows with the conversation, so it is never an empty box
    ctx.fillStyle = th.border; ctx.fillRect(x + 2, y + 84, w - 4, 2); for (const [i, c] of ['#FF5F57', '#FEBC2E', '#28C840'].entries()) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 40 + i * 30, y + 42, 9, 0, 7); ctx.fill(); } ctx.fillStyle = th.muted; ctx.font = MONO(28); ctx.fillText(p.title || 'chat', x + 150, y + 51);
    let cy = y + 118; p.messages.forEach((m, i) => {
      const t0 = isFinite(evT(S, 'msg', i)) ? evT(S, 'msg', i) : 0.2 + i * 0.8; if (lt < t0) return; const user = m.from === 'user'; const sz = 46; ctx.font = user ? MONO(sz - 4) : BODY(sz);
      const typed = user ? clamp((lt - t0) / Math.max(0.5, m.text.length * 0.04)) : 1, thinking = !user && lt - t0 < 0.55, text = user ? m.text.slice(0, Math.ceil(m.text.length * typed)) : m.text;
      const lines = wrap(ctx, thinking ? '...' : m.text, w - 200), bh = lines.length * 62 + 44, bw = thinking ? 120 : Math.min(w - 120, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 56); const k = ease.back(clamp((lt - t0) / 0.25)); const bx = user ? x + w - 40 - bw : x + 40;
      ctx.save(); ctx.translate(bx + (user ? bw : 0), cy + bh / 2); ctx.scale(k, k); ctx.translate(-(bx + (user ? bw : 0)), -(cy + bh / 2)); ctx.fillStyle = user ? th.accent : th.bg; rr(ctx, bx, cy, bw, bh, 28); ctx.fill();
      ctx.fillStyle = user ? th.onAccent : th.ink; if (thinking) { for (let d = 0; d < 3; d++) { ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(lt * 9 - d * 1.1)); ctx.beginPath(); ctx.arc(bx + 36 + d * 24, cy + bh / 2, 7, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; } else (user ? wrap(ctx, text || ' ', w - 200) : lines).forEach((l, j) => ctx.fillText(l, bx + 28, cy + 62 + j * 62 - 8));
      ctx.restore(); cy += bh + 26;
    });
  },

  // ---- phone mockup with a slowly moving screen -------------------------------------------------------------------------------------------
  phone(ctx, S) {
    const { R, th, p, lt, A } = S; const im = A[p.src]; const ph = Math.min(R.h, p.h || 760), pw = Math.min(R.w, ph * 0.5), x = R.x + (R.w - pw) / 2, y = R.y + (R.h - ph) / 2, r = pw * 0.14;
    shadowBox(ctx, th, x, y, pw, ph, r, '#111'); ctx.fillStyle = '#111114'; rr(ctx, x, y, pw, ph, r); ctx.fill(); ctx.strokeStyle = '#3A3A44'; ctx.lineWidth = 4; ctx.stroke();
    const sx = x + 14, sy = y + 14, sw = pw - 28, sh = ph - 28; ctx.save(); rr(ctx, sx, sy, sw, sh, r - 10); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(sx, sy, sw, sh);
    if (im) { const z = 1.15 + 0.05 * Math.sin(lt * 0.6); drawCover(ctx, im, sx, sy + 50, sw, sh - 50, 0, [0.5 + 0.1 * Math.sin(lt * 0.5), 0.5], z); } ctx.fillStyle = 'rgba(0,0,0,0.04)'; ctx.fillRect(sx, sy + 46, sw, 4); ctx.restore();
    ctx.fillStyle = '#111114'; rr(ctx, x + pw / 2 - 52, y + 22, 104, 30, 15); ctx.fill(); ctx.fillStyle = th.ink; ctx.font = F(700, 22); ctx.textAlign = 'left'; ctx.fillText('9:41', sx + 26, sy + 32); ctx.textAlign = 'left';
    if (p.caption) { ctx.fillStyle = th.muted; ctx.font = MONO(28); ctx.textAlign = 'center'; ctx.fillText(p.caption, x + pw / 2, y + ph + 50); ctx.textAlign = 'left'; }
  },

  // ---- notification banners / permission prompts, popping in from the top with a spring ---------------------------------------------------
  notify(ctx, S) {
    const { R, th, p, lt } = S; let y = R.y; p.items.forEach((it, i) => {
      const t0 = isFinite(evT(S, 'pop', i)) ? evT(S, 'pop', i) : 0.2 + i * 0.5; if (lt < t0) return; const k = spr(lt - t0, 2.8, 0.45), h = it.actions ? 230 : 150, w = R.w;
      ctx.save(); ctx.globalAlpha *= clamp((lt - t0) / 0.08); ctx.translate(0, (1 - k) * -180); card(ctx, R.x, y, w, h, th, 40);
      ctx.fillStyle = it.bg || th.accent; rr(ctx, R.x + 28, y + 28, 78, 78, 22); ctx.fill(); icon(ctx, it.icon || 'bell', R.x + 67, y + 67, 24, th.onAccent, 6);
      let ts = 40; ctx.font = F(800, ts); while (ctx.measureText(it.title).width > w - 160 && ts > 31) { ts -= 2; ctx.font = F(800, ts); } ctx.fillStyle = th.ink; ctx.fillText(it.title, R.x + 130, y + 62); ctx.fillStyle = th.muted; ctx.font = F(600, 32); wrap(ctx, it.text || '', w - 160).slice(0, 2).forEach((l, j) => ctx.fillText(l, R.x + 130, y + 106 + j * 38));
            if (it.actions) it.actions.forEach((a, j) => { const bw = (w - 84) / 2, bx = R.x + 28 + j * (bw + 28), by = y + h - 84, tap = j === (it.tap ?? 0) && isFinite(evT(S, 'tap', i)) ? ease.out(clamp((lt - evT(S, 'tap', i)) / 0.35)) : 0, press = tap > 0 && tap < 0.5 ? 0.96 : 1; ctx.save(); ctx.translate(bx + bw / 2, by + 28); ctx.scale(press, press); ctx.translate(-(bx + bw / 2), -(by + 28));
        ctx.fillStyle = j === (it.tap ?? 0) ? th.accent : th.bg; rr(ctx, bx, by, bw, 56, 28); ctx.fill(); ctx.fillStyle = j === (it.tap ?? 0) ? th.onAccent : th.ink; ctx.font = F(800, 30); ctx.textAlign = 'center'; ctx.fillText(a, bx + bw / 2, by + 38); ctx.textAlign = 'left';
        if (tap > 0 && tap < 1 && j === (it.tap ?? 0)) { ctx.strokeStyle = th.accent; ctx.globalAlpha = 1 - tap; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx + bw / 2, by + 28, 30 + 70 * tap, 0, 7); ctx.stroke(); } ctx.restore(); });
      ctx.restore(); y += h + 24;
    });
  },

  // ---- comparison table: rows slide in, marks pop ---------------------------------------------------------------------------------------
  table(ctx, S) {
    const { R, th, p, lt } = S; const n = p.rows.length, rh = Math.min(150, (R.h - 110) / n), h = 110 + n * rh, y = R.y + (R.h - h) / 2, x = R.x, w = R.w; card(ctx, x, y, w, h, th, 36);
    ctx.fillStyle = th.muted; ctx.font = MONO(30); ctx.fillText(p.head[0], x + 44, y + 68); ctx.textAlign = 'right'; ctx.fillText(p.head[1], x + w - 44, y + 68); ctx.textAlign = 'left';
    p.rows.forEach((r, i) => { const t0 = isFinite(evT(S, 'row', i)) ? evT(S, 'row', i) : 0.2 + i * 0.5, k = ease.expo(clamp((lt - t0) / 0.45)); if (k <= 0) return; const ry = y + 110 + i * rh; ctx.save(); ctx.globalAlpha *= clamp(k * 1.6); ctx.translate((1 - k) * -80, 0);
      ctx.fillStyle = th.border; ctx.fillRect(x + 30, ry, w - 60, 2); ctx.fillStyle = th.ink; ctx.font = F(800, 46); ctx.fillText(r.k, x + 44, ry + rh * 0.62);
      const mk = ease.back(clamp((lt - t0 - 0.2) / 0.3)); ctx.save(); ctx.translate(x + w - 70, ry + rh / 2); ctx.scale(mk, mk); ctx.fillStyle = r.ok ? th.good : th.bad; ctx.beginPath(); ctx.arc(0, 0, 36, 0, 7); ctx.fill(); mark(ctx, 0, 2, 15, r.ok ? 'ok' : 'no', '#fff', 8); ctx.restore();
      ctx.fillStyle = r.ok ? th.good : th.bad; ctx.font = F(800, 38); ctx.textAlign = 'right'; ctx.fillText(r.v, x + w - 130, ry + rh * 0.62); ctx.textAlign = 'left'; ctx.restore(); });
  },

  // ---- a hand-lettered note with an arrow that draws itself to its target ---------------------------------------------------------------------
  callout(ctx, S) {
    const { R, th, p, lt } = S; const t0 = isFinite(evT(S, 'show')) ? evT(S, 'show') : 0.1, q = ease.back(clamp((lt - t0) / 0.3)); if (q <= 0) return;
    const lx = R.x + R.w * p.from[0], ly = R.y + R.h * p.from[1], tx = R.x + R.w * p.to[0], ty = R.y + R.h * p.to[1]; ctx.save(); ctx.font = HAND(p.size || 54); const w = ctx.measureText(p.text).width;
    ctx.translate(lx, ly); ctx.rotate(p.rot ?? -0.04); ctx.scale(q, q); ctx.fillStyle = th.name === 'black' ? th.card : '#FFF4B8'; ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowOffsetY = 8; ctx.shadowBlur = 0; ctx.shadowOffsetX = 6; rr(ctx, -w / 2 - 28, -48, w + 56, 92, 14); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#141413'; ctx.textAlign = 'center'; ctx.fillText(p.text, 0, 18); ctx.restore();
    const sy0 = ty < ly ? ly - 52 : ly + 52, a = P(lt, t0 + 0.2, 0.5, ease.inOut), mx = (lx + tx) / 2 + (p.bend ?? 60), my = (ly + ty) / 2 - 40, pts = Array.from({ length: 21 }, (_, i) => { const u = i / 20; return [(1 - u) ** 2 * lx + 2 * (1 - u) * u * mx + u * u * tx, (1 - u) ** 2 * sy0 + 2 * (1 - u) * u * my + u * u * ty]; });
    pen(ctx, pts, a, { w: 7, color: th.name === 'black' ? th.ink : '#141413', seed: 3, wob: 1.2 }); if (a > 0.98) { const [x1, y1] = pts[20], [x0, y0] = pts[17], an = Math.atan2(y1 - y0, x1 - x0); pen(ctx, [[x1 - Math.cos(an - 0.5) * 34, y1 - Math.sin(an - 0.5) * 34], [x1, y1], [x1 - Math.cos(an + 0.5) * 34, y1 - Math.sin(an + 0.5) * 34]], 1, { w: 7, color: th.name === 'black' ? th.ink : '#141413', seed: 4, wob: 0.6 }); }
  },

  // ---- a person card (credit, author) -------------------------------------------------------------------------------------------------------
  profile(ctx, S) {
    const { R, th, p, lt, A } = S; const h = 250, y = R.y + (R.h - h) / 2; card(ctx, R.x, y, R.w, h, th, 40); const av = A[p.avatar], as = 150, ax = R.x + 44, ay = y + 50;
    if (av) { ctx.save(); ctx.beginPath(); ctx.arc(ax + as / 2, ay + as / 2, as / 2, 0, 7); ctx.clip(); ctx.drawImage(av, ax, ay, as, as); ctx.restore(); ctx.strokeStyle = th.accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(ax + as / 2, ay + as / 2, as / 2 + 6, 0, 7); ctx.stroke(); }
    ctx.fillStyle = th.ink; ctx.font = F(900, 54); ctx.fillText(p.name, ax + as + 36, y + 106); ctx.fillStyle = th.muted; ctx.font = MONO(34); ctx.fillText(p.handle, ax + as + 36, y + 154);
    const t0 = isFinite(evT(S, 'credit')) ? evT(S, 'credit') : 0.6, k = ease.back(clamp((lt - t0) / 0.3)); if (k > 0) { ctx.save(); ctx.translate(R.x + R.w - 120, y + 20); ctx.rotate(0.1); ctx.scale(k, k); pill(ctx, 'credit', -110, -34, th, { size: 36, h: 68, padX: 32 }); ctx.restore(); }
  },
};
