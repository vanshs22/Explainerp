// Draws one frame: background, stage blocks (swap in/out), captions, furniture, host, transitions, camera.
import { clamp, lerp, ease, P, rr, rng } from './core.mjs';
import { theme } from './theme.mjs';
import { blocks as DEV } from './devices.mjs';

const F = (w, s) => `${w} ${s}px Inter`;

function bg(ctx, th, t, W, H) {
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, H * 0.7); g.addColorStop(0, th.glow); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = th.dot; const off = (t * 6) % 54; for (let y = -54 + off; y < H; y += 54) for (let x = 27; x < W; x += 54) ctx.fillRect(x, y, 4, 4);
}

function captions(ctx, s, t, th, L, style) {
  const ch = s.chunks.find((c) => t >= c.t0 && t < c.t1) || (t >= s.t0 ? null : null); if (!ch) return;
  const host = style === 'host'; const size = host ? 76 : 84; const maxW = L.caption.w;
  ctx.textBaseline = 'alphabetic';
  const words = ch.words.filter((w) => t >= w.t0 - 0.02); // appears as spoken
  const meas = (w) => { ctx.font = w.key && !host ? `italic ${size * 1.16}px Serif` : F(800, size); return ctx.measureText(w.w).width + (w.key && host ? 44 : 0); };
  const sp = size * 0.3; const lines = [[]]; let lw = 0;
  ch.words.forEach((w) => { const m = meas(w); if (lw + m > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push({ w, m }); lw += m + sp; });
  const lh = size * 1.32; const y0 = L.caption.y + (host ? 80 : 120) + (lines.length > 1 ? 14 : 0);
  lines.forEach((ln, li) => {
    const tw = ln.reduce((a, o) => a + o.m + sp, -sp); let x = L.caption.x + (L.caption.w - tw) / 2; const y = y0 + li * lh;
    ln.forEach(({ w, m }) => {
      const k = ease.back(clamp((t - w.t0) / 0.16)); if (t >= w.t0 - 0.02 && k > 0) {
        ctx.save(); ctx.translate(x + m / 2, y - size * 0.3); ctx.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); ctx.globalAlpha = clamp(k * 2); ctx.translate(0, (1 - k) * 14);
        if (w.key && host) { ctx.fillStyle = th.accent; rr(ctx, -m / 2, -size * 0.74, m, size * 1.18, 22); ctx.fill(); ctx.fillStyle = th.onAccent; ctx.font = F(800, size); ctx.fillText(w.w, -m / 2 + 22, size * 0.3); }
        else { ctx.fillStyle = w.key ? th.accent : th.ink; ctx.font = w.key && !host ? `italic ${size * 1.16}px Serif` : F(800, size); ctx.fillText(w.w, -m / 2, size * 0.3); }
        ctx.restore();
      }
      x += m + sp;
    });
  });
}

function furniture(ctx, s, t, th, sb, W) {
  ctx.textBaseline = 'alphabetic'; ctx.font = `700 34px Mono`; ctx.fillStyle = th.muted; ctx.fillText(s.label || '', 60, 104);
  const secs = sb.sections || []; if (!secs.length) return; const cur = secs.indexOf(s.sec); const n = secs.length; const gap = 10; const w = Math.min(70, (360 - gap * (n - 1)) / n);
  secs.forEach((_, i) => { ctx.fillStyle = i < cur ? th.ink : i === cur ? th.accent : th.border; rr(ctx, W - 60 - (n - i) * (w + gap) + gap, 90, w, 10, 5); ctx.fill(); });
}

function halftone(ctx, T, t, W, H, dur = 0.7) {
  const k = 1 - Math.abs((t - T) / (dur / 2)); if (k <= 0) return; const cell = 42; ctx.fillStyle = '#111';
  const diag = (x, y) => (x / W + y / H) / 2; const grow = t < T;
  for (let y = cell / 2; y < H; y += cell) for (let x = cell / 2; x < W; x += cell) {
    const d = diag(x, y); const local = clamp((k - (grow ? d * 0.45 : (1 - d) * 0.45)) / 0.55); const r = cell * 0.74 * ease.inOut(local); if (r > 0.5) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  }
}

export function makeFrame(tl, sb, A, hostDraw) {
  const { L, scenes, blocks } = tl; const W = L.W, H = L.H;
  const ths = { white: theme('white', sb.accent), black: theme('black', sb.accent) };
  return function draw(ctx, t, fi) {
    let si = scenes.findIndex((s) => t >= s.t0 && t < s.t1); if (si < 0) si = t >= scenes[scenes.length - 1].t0 ? scenes.length - 1 : 0; const s = scenes[si];
    const th = ths[s.tone || sb.theme];
    bg(ctx, th, t, W, H);
    // camera: slow push + punches
    let cam = 1 + 0.02 * clamp((t - s.t0) / Math.max(1, s.t1 - s.t0));
    for (const p of tl.punches) if (t >= p && t < p + 0.4) cam += (sb.style === 'board' ? 0.07 : 0.045) * (1 - ease.out((t - p) / 0.4));
    ctx.save(); ctx.translate(W / 2, L.stage.y + L.stage.h / 2); ctx.scale(cam, cam); ctx.translate(-W / 2, -(L.stage.y + L.stage.h / 2));
    for (const b of blocks.filter((b) => t >= b.t0 - 0.001 && t < b.t1 + 0.09).sort((a, b) => a.z - b.z)) {
      const lt = t - b.t0 + (b.t0 < 0.01 ? 0.45 : 0); const fl = Math.sin(t * 1.5 + b.z * 1.7); const inK = ease.back(clamp(lt / 0.3, 0, 1), 1.5); const outK = t > b.t1 ? ease.in(clamp((t - b.t1) / 0.08)) : 0;
      const a = clamp(lt / 0.16) * (1 - outK); if (a <= 0) continue;
      ctx.save(); const cx = b.rect.x + b.rect.w / 2, cy = b.rect.y + b.rect.h / 2; ctx.translate(cx, cy + (1 - inK) * 34 - outK * 14 + fl * 5); ctx.rotate(fl * 0.004); const sc = (0.9 + 0.1 * inK) * (1 - 0.04 * outK); ctx.scale(sc, sc); ctx.translate(-cx, -cy); ctx.globalAlpha = a;
      if (lt < 0.1) ctx.filter = `blur(${(1 - lt / 0.1) * 6}px)`;
      DEV[b.type](ctx, { lt, R: b.rect, th, p: b.props, ev: b.ev.map((e) => ({ ...e, t: e.t - b.t0 })), A });
      ctx.restore();
    }
    ctx.restore();
    captions(ctx, s, t, th, L, sb.style);
    furniture(ctx, s, t, th, sb, W);
    if (hostDraw) hostDraw(ctx, fi, th);
    // transitions: dots wipe is centred on the scene boundary; flash is a white blink
    for (const sc of scenes) { if (sc.in === 'dots') halftone(ctx, sc.t0, t, W, H); if (sc.in === 'flash' && t >= sc.t0 && t < sc.t0 + 0.14) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - (t - sc.t0) / 0.14)})`; ctx.fillRect(0, 0, W, H); } }
  };
}
