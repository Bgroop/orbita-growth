import React from "react";
import "./globals.js";
import "./ds_bundle.js";
import { ORBITA } from "./data.js";
window.ORBITA = ORBITA;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (!location.hash) { window.scrollTo(0, 0); window.addEventListener("load", () => window.scrollTo(0, 0), { once: true }); }
const ORBITA_SHAPES = [
    { name: "Osa Mayor", pts: [[8, 22], [26, 30], [42, 46], [68, 40], [74, 72], [46, 78]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]] },
    { name: "Orión", pts: [[26, 16], [74, 20], [50, 50], [28, 88], [76, 84], [50, 4]], edges: [[5, 0], [5, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]] },
    { name: "Casiopea", pts: [[8, 30], [28, 70], [50, 42], [72, 74], [92, 28]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { name: "Cruz del Sur", pts: [[50, 6], [26, 44], [76, 52], [50, 94]], edges: [[0, 3], [1, 2]] },
    { name: "Osa Menor", pts: [[10, 16], [30, 30], [46, 50], [70, 42], [76, 76]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2]] },
    { name: "Escorpión", pts: [[88, 8], [80, 30], [66, 50], [48, 70], [26, 84], [10, 64]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
    { name: "Lira", pts: [[50, 6], [34, 40], [64, 44], [40, 84], [72, 88]], edges: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] },
  ];
function fitShape(sh, n) {
  const pts = (Array.isArray(sh && sh.pts) ? sh.pts : []).filter((p) => Array.isArray(p) && p.length >= 2 && isFinite(p[0]) && isFinite(p[1])).slice(0, n).map((p) => [p[0], p[1]]);
  const edges = (Array.isArray(sh && sh.edges) ? sh.edges : []).filter((e) => Array.isArray(e) && e[0] < pts.length && e[1] < pts.length);
  while (pts.length < n) {
    let best = null, bd = -1;
    for (let gx = 10; gx <= 90; gx += 8) for (let gy = 8; gy <= 92; gy += 8) {
      const d = pts.length ? Math.min(...pts.map(([x, y]) => (x - gx) ** 2 + (y - gy) ** 2)) : 1;
      if (d > bd) { bd = d; best = [gx, gy]; }
    }
    if (pts.length) { let j = 0, jd = Infinity; pts.forEach(([x, y], k) => { const d = (x - best[0]) ** 2 + (y - best[1]) ** 2; if (d < jd) { jd = d; j = k; } }); edges.push([j, pts.length]); }
    pts.push(best);
  }
  return { pts, edges };
}
function applyShapes() {
  const C = window.ORBITA && window.ORBITA.CASES; if (!C || C.__shaped) return;
  C.forEach((c, i) => { if (!Array.isArray(c.stats)) c.stats = []; const sh = ORBITA_SHAPES[i % ORBITA_SHAPES.length]; const f = fitShape(sh, c.stats.length); c.shape = f.pts; c.edges = f.edges; c.constellation = sh.name; });
  C.__shaped = true;
}
applyShapes();

const isSolid = (t) => !!(t && t.closest && t.closest("a,button,input,textarea,select,label,header,[data-solid]"));

function starPath(ctx, x, y, r) {
  const k = r * 0.276;
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + k, y - k); ctx.lineTo(x + r, y); ctx.lineTo(x + k, y + k);
  ctx.lineTo(x, y + r); ctx.lineTo(x - k, y + k); ctx.lineTo(x - r, y); ctx.lineTo(x - k, y - k);
  ctx.closePath();
}

function buildSky() {
  applyShapes();
  const { CASES, fmtStat } = window.ORBITA;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sph = () => { const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u); return [s * Math.cos(t), u, s * Math.sin(t)]; };
  const far = [];
  for (let i = 0; i < 1200; i++) far.push({ p: sph(), m: rnd() * rnd(), tw: rnd() * 6.28 });
  const dust = [];
  for (let i = 0; i < 200; i++) dust.push({ x: (rnd() * 2 - 1) * 3, y: (rnd() * 2 - 1) * 2, z: rnd() * 3.8 });
  const data = [];
  CASES.forEach((c, ci) => {
    const t0 = ci / CASES.length * Math.PI * 2 + 0.4, y0 = Math.sin(ci * 2.1) * 0.5;
    c.stats.forEach((s, si) => {
      if (!c.shape[si]) return;
      const [tx, ty] = c.shape[si];
      const t = t0 + (tx - 50) / 100 * 0.6, y = Math.max(-0.9, Math.min(0.9, y0 + (ty - 50) / 100 * 0.55)), r = Math.sqrt(1 - y * y);
      data.push({ ci, si, p: [r * Math.cos(t), y, r * Math.sin(t)], label: fmtStat(s), sub: s.label + (s.sub ? " · " + s.sub : ""), clinic: c.name, big: si === 0 });
    });
  });
  return { far, dust, data };
}

function Universe({ speed = 1, video = false }) {
  const ref = React.useRef(null), vref = React.useRef(null);
  const videoOn = React.useRef(video); videoOn.current = video;
  React.useEffect(() => {
    const cv = ref.current, ctx = cv.getContext("2d");
    const sky = buildSky();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cam = (window.__orbitaCam = { yaw: 0, pitch: -0.15, lx: 0, ly: 0, w: 0, h: 0, hover: null, count: sky.data.length });
    let W = 0, H = 0, dpr = 1, raf, soft = false;
    let mx = -1, my = -1, sky_ok = false, drag = null, lastScroll = window.scrollY, scrollV = 0;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5) * (soft ? 0.5 : 1); W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; cam.w = W; cam.h = H;
    };
    size();
    const onMove = (e) => {
      mx = e.clientX; my = e.clientY; sky_ok = !isSolid(e.target);
      if (drag) { cam.yaw = drag.yaw + (e.clientX - drag.x) * 0.004; cam.pitch = Math.max(-1.2, Math.min(1.2, drag.pitch + (e.clientY - drag.y) * 0.004)); }
    };
    const onDown = (e) => {
      if (e.button !== 0 || isSolid(e.target)) return;
      const hit = cam.hover && cam.hoverXY && Math.hypot(e.clientX - cam.hoverXY[0], e.clientY - cam.hoverXY[1]) < 32 ? cam.hover : null;
      if (e.pointerType !== "mouse") { mx = e.clientX; my = e.clientY; sky_ok = true; }
      drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, hit }; document.body.classList.add("is-dragging"); if (e.pointerType === "mouse") e.preventDefault();
    };
    const onUp = (e) => {
      const d = drag; drag = null; document.body.classList.remove("is-dragging");
      if (d && e && e.type === "pointerup" && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6 && d.hit) {
        window.dispatchEvent(new CustomEvent("orbita:case", { detail: { ci: d.hit.ci } }));
      }
    };
    const onLeave = () => { mx = my = -1; };
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.addEventListener("pointerleave", onLeave);

    let lastF = 0; const txt = {};
    const frame = (now) => {
      if (now - lastF < 32 || document.hidden) { raf = requestAnimationFrame(frame); return; }
      lastF = now;
      const t = now / 1000;
      const sc = window.scrollY; scrollV = scrollV * 0.85 + (sc - lastScroll) * 0.15; lastScroll = sc;
      if (!drag && !reduce && !cam.hover) cam.yaw += 0.0009 * speed + scrollV * 0.00012;
      const tx = mx < 0 ? 0 : (mx / W - 0.5) * 0.25, ty = my < 0 ? 0 : (my / H - 0.5) * 0.18;
      cam.lx += (tx - cam.lx) * 0.1; cam.ly += (ty - cam.ly) * 0.1;
      const pitch = cam.pitch + cam.ly - Math.min(0.35, sc * 0.00006);
      const cy = Math.cos(cam.yaw + cam.lx), sy = Math.sin(cam.yaw + cam.lx), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const f = Math.max(W, H) * 0.55, cx = W / 2, cyy = H / 2;
      const proj = (p) => {
        const [x, y, z] = p; const x1 = x * cy - z * sy, z1 = x * sy + z * cy; const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        const depth = z2 + 1.6; if (depth < 0.35) return null;
        const px = cx + x1 * f / depth, py = cyy + y1 * f / depth;
        if (px < -40 || px > W + 40 || py < -40 || py > H + 40) return null;
        return [px, py, Math.min(1, 1.2 / depth)];
      };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (videoOn.current) {
        ctx.clearRect(0, 0, W, H);
        const v = vref.current;
        if (v && !window.__heroReveal && (v.currentTime >= 1 || v.ended || performance.now() > 2500)) heroReveal();
        if (v) { const vo = Math.max(0, Math.min(1, 1 - sc / (H * 0.9))); if (vo === 0 && !v.paused && !v.ended) v.pause(); else if (vo > 0 && v.paused && !v.ended && !v._pending && now - (v._tried || 0) > 500) { v._tried = now; v._pending = true; v.muted = true; v.play().catch(() => {}).finally(() => { v._pending = false; }); }
          if (v._o !== vo) { v._o = vo; v.style.opacity = vo; v.style.transform = `translateY(${(-sc * 0.15).toFixed(1)}px) scale(${(1 + sc * 0.00018).toFixed(4)})`; } }
      } else { ctx.fillStyle = "#050D0F"; ctx.fillRect(0, 0, W, H); if (!window.__heroReveal) heroReveal(); }
      ctx.fillStyle = "#E6F4F5";
      for (const s of sky.far) {
        const q = proj(s.p); if (!q) continue;
        ctx.globalAlpha = Math.min(1, (0.35 + s.m * 0.9) * q[2]) * (0.8 + 0.2 * Math.sin(t * 1.3 + s.tw));
        const r = (0.4 + s.m * 1.3) * q[2] + 0.2; ctx.fillRect(q[0] - r / 2, q[1] - r / 2, r, r);
      }
      const camZ = sc * 0.0035;
      ctx.strokeStyle = "rgba(111,231,244,.5)";
      for (const d of sky.dust) {
        const zr = (((d.z - camZ) % 3.8) + 3.8) % 3.8 + 0.25;
        const sx = cx + f * d.x / zr, sy2 = cyy + f * d.y / zr;
        if (sx < -20 || sx > W + 20 || sy2 < -20 || sy2 > H + 20) continue;
        const zt = zr + Math.min(0.6, Math.abs(scrollV) * 0.004);
        ctx.globalAlpha = Math.min(1, (4 - zr) / 2) * Math.min(1, (zr - 0.25) / 0.5) * 0.45; ctx.lineWidth = Math.max(0.6, 1.3 / zr);
        ctx.beginPath(); ctx.moveTo(cx + f * d.x / zt, cyy + f * d.y / zt); ctx.lineTo(sx + 0.01, sy2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const heroFade = Math.max(0.14, 1 - sc / (H * 1.1));
      const depthK = Math.max(0, Math.min(1, (sc - H * 0.55) / (H * 0.6)));
      const wantSoft = depthK > 0.5;
      if (wantSoft !== soft) { soft = wantSoft; size(); }
      const rv = window.__heroReveal ? Math.max(0, Math.min(1, (performance.now() - window.__heroReveal - 1000) / 2200)) : 0;
      const op = +((1 - depthK * 0.3) * (rv * rv * (3 - 2 * rv))).toFixed(2);
      if (cv._o !== op) { cv._o = op; cv.style.opacity = op; }
      const skyInteractive = depthK < 0.5;
      const pts = []; let hov = null, best = 28 * 28;
      if (!txt.t || now - txt.t > 400) { txt.t = now; const els = document.querySelectorAll("#inicio .in > *"); let l = 1e9, tp = 1e9, r = -1e9, b = -1e9; els.forEach((el) => { const q = el.getBoundingClientRect(); if (q.width && q.height) { l = Math.min(l, q.left); tp = Math.min(tp, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); } }); txt.r = r > l ? [l - 28, tp - 28, r + 28, b + 28] : null; }
      const R = txt.r, tf = (x, y) => { if (!R) return 1; const dx = Math.max(R[0] - x, 0, x - R[2]), dy = Math.max(R[1] - y, 0, y - R[3]); return Math.min(1, Math.hypot(dx, dy) / 70); };
      for (const d of sky.data) { const q0 = proj(d.p); if (!q0) continue; const k = tf(q0[0], q0[1]); if (k <= 0) continue; const q = [q0[0], q0[1], q0[2], k]; pts.push({ d, q }); if (k > 0.6 && mx >= 0 && sky_ok && !drag && skyInteractive) { const dd = (q[0] - mx) ** 2 + (q[1] - my) ** 2; if (dd < best) { best = dd; hov = { d, q }; } } }
      cam.hover = hov ? hov.d : null; cam.hoverXY = hov ? hov.q : null;
      document.body.classList.toggle("sky-hover", !!hov);
      const at = {}; for (const o of pts) at[o.d.ci + ":" + o.d.si] = o;
      const CS = window.ORBITA.CASES;
      for (let ci = 0; ci < CS.length; ci++) for (const [ea, eb] of (CS[ci].edges || [])) {
        const A = at[ci + ":" + ea], B = at[ci + ":" + eb]; if (!A || !B) continue;
        const pi = A, pj = B;
        const on = hov && hov.d.ci === ci;
        ctx.strokeStyle = on ? "rgba(111,231,244,.85)" : `rgba(111,231,244,${(0.1 * heroFade).toFixed(3)})`; ctx.lineWidth = on ? 1.2 : 1;
        ctx.globalAlpha = Math.min(pi.q[3], pj.q[3]);
        ctx.beginPath(); ctx.moveTo(pi.q[0], pi.q[1]); ctx.lineTo(pj.q[0], pj.q[1]); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.textBaseline = "middle";
      for (const { d, q } of pts) {
        const [x, y, near] = q, me = hov && hov.d === d, clin = hov && hov.d.ci === d.ci, g = me ? 1 : 0.55 + 0.45 * near;
        const r = (me ? 4.5 : d.big ? 3 : 2.4) * near * (0.85 + 0.15 * Math.sin(t * 2 + d.si));
        ctx.fillStyle = me ? "#FFFFFF" : `rgba(111,231,244,${(0.8 * g).toFixed(3)})`;
        ctx.globalAlpha = 0.25 * q[3]; ctx.beginPath(); ctx.arc(x, y, r + (me ? 5 : 2), 0, 7); ctx.fill();
        ctx.globalAlpha = (me || clin ? 1 : heroFade) * q[3];
        ctx.beginPath(); starPath(ctx, x, y, r * 2.2); ctx.fill();
        ctx.fillStyle = `rgba(230,244,245,${me ? 1 : (0.9 * g).toFixed(3)})`;
        ctx.font = (me ? "700 15px" : `400 ${Math.round(9 + 3 * near)}px`) + " 'Space Mono', monospace";
        if (me || clin) ctx.fillText(d.label, x + r * 2.2 + 6, y);
        ctx.globalAlpha = 1;
      }
      if (hov) {
        const [x, y] = hov.q;
        ctx.font = "700 20px 'Space Mono', monospace"; const w1 = ctx.measureText(hov.d.label).width;
        ctx.font = "400 11px 'Space Mono', monospace"; const w2 = Math.max(ctx.measureText(hov.d.sub.toUpperCase()).width, ctx.measureText(hov.d.clinic.toUpperCase()).width);
        const bw = Math.max(w1, w2) + 30, bh = 80;
        let bx = Math.min(x + 16, W - bw - 12), by = Math.max(96, y - bh - 12);
        ctx.fillStyle = "rgba(5,13,15,.9)"; ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = "#6FE7F4"; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#6FE7F4"; ctx.font = "700 20px 'Space Mono', monospace"; ctx.fillText(hov.d.label, bx + 14, by + 30);
        ctx.fillStyle = "#E6F4F5"; ctx.font = "400 11px 'Space Mono', monospace"; ctx.fillText(hov.d.clinic.toUpperCase(), bx + 14, by + 50);
        ctx.fillStyle = "rgba(149,163,179,1)"; ctx.fillText(hov.d.sub.toUpperCase(), bx + 14, by + 67);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size); window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [speed]);
  return (
    <>
      <div aria-hidden="true" className="fixed inset-0 z-0 bg-[#050D0F] pointer-events-none">
        {video && <div className="absolute inset-0 origin-[50%_45%] [transition:transform_14s_cubic-bezier(.16,1,.3,1),_filter_6s_ease]" ref={(el) => { if (el) vref.wrap = el; }}><video ref={(el) => { vref.current = el; if (el) { el.muted = true; el.setAttribute("muted", ""); } }} onEnded={() => { const w = vref.wrap; if (w) { w.style.transform = "scale(1.045)"; w.style.filter = "brightness(.82)"; } heroReveal(); }} src="assets/video/portada.mp4" autoPlay muted playsInline preload="auto" className="absolute inset-0 w-full h-full object-cover block origin-[50%_60%]" /></div>}
      </div>
      <canvas ref={ref} aria-hidden="true" className="fixed inset-0 z-0 block" />
    </>
  );
}

function SkyHud({ style }) {
  const r = React.useRef(null);
  React.useEffect(() => {
    let raf; const tick = () => { const c = window.__orbitaCam; if (c && r.current) { const deg = ((c.yaw * 180 / Math.PI) % 360 + 360) % 360; r.current.textContent = deg.toFixed(1).padStart(5, "0") + "°"; } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);
  const n = window.ORBITA.CASES.reduce((a, c) => a + Math.min(3, c.stats.length), 0);
  return <div style={{ font: "400 10.5px/1.8 var(--font-mono)", letterSpacing: ".08em", color: "var(--slate-400)", whiteSpace: "nowrap", ...style }}>RUMBO <span ref={r} className="text-cyan-400">000.0°</span> · ESTRELLAS-DATO <span className="text-cyan-400">{n}</span><br />ÓRBITA GROWTH / SISTEMA DE CASOS</div>;
}

function ExplorerCursor() {
  const { Icon } = window.OrbitaDesignSystem;
  const h = React.useRef(null), v = React.useRef(null), st = React.useRef(null), lb = React.useRef(null);
  const [enabled] = React.useState(() => window.matchMedia && window.matchMedia("(pointer:fine)").matches);
  React.useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("explorer-cursor");
    let x = -100, y = -100, raf, solid = false, field = false;
    const mv = (e) => { x = e.clientX; y = e.clientY; solid = isSolid(e.target); field = !!(e.target && e.target.closest && e.target.closest("input,textarea,select,form")); };
    const tick = () => {
      const c = window.__orbitaCam;
      h.current.style.transform = `translateY(${y}px)`;
      v.current.style.transform = `translateX(${x}px)`;
      const lo = field ? 0 : Math.max(0, 1 - window.scrollY / (window.innerHeight * 0.5)) * 0.12;
      h.current.style.opacity = lo; v.current.style.opacity = lo;
      st.current.style.opacity = field ? 0 : 1;
      const big = document.body.classList.contains("sky-hover");
      st.current.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${big ? 1.4 : solid ? 0.55 : 0.8}) rotate(${big ? 45 : 0}deg)`;
      if (c && c.w) {
        const deg = ((c.yaw * 180 / Math.PI) % 360 + 360) % 360;
        const az = ((deg + (x / c.w - 0.5) * 90) % 360 + 360) % 360, el = -(c.pitch * 180 / Math.PI) - (y / c.h - 0.5) * 60;
        lb.current.textContent = c.hover ? "CLIC · VER CASO ↗" : "";
      }
      lb.current.style.transform = `translate(${x + 18}px,${y + 16}px)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", mv, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", mv); document.documentElement.classList.remove("explorer-cursor"); };
  }, [enabled]);
  if (!enabled) return null;
  const line = { position: "fixed", background: "var(--cyan-400)", opacity: 0.12, transition: "opacity .3s", pointerEvents: "none", zIndex: 1000, left: 0, top: 0 };
  return (
    <>
      <div ref={h} style={{ ...line, width: "100vw", height: 0.5 }} />
      <div ref={v} style={{ ...line, height: "100vh", width: 0.5 }} />
      <div ref={st} className="fixed z-1001 pointer-events-none leading-[0] text-cyan-400 [filter:drop-shadow(0_0_4px_rgba(111,231,244,.55))] [transition:opacity_.25s]" style={{ left: 0, top: 0 }}><Icon name="star-4pt" size={20} /></div>
      <div ref={lb} className="fixed z-1001 pointer-events-none font-normal text-[11px] leading-none font-mono tracking-[.08em] text-cyan-400 whitespace-pre [text-shadow:0_0_6px_#050D0F]" style={{ left: 0, top: 0 }} />
    </>
  );
}

Object.assign(window, { Universe, ExplorerCursor, SkyHud, starPath });

const POSES = {
  saludo: { eyes: [{ x: 44.3, y: 39.1, w: 5.8, h: 11.2, r: 0 }, { x: 68, y: 39.5, w: 5.6, h: 11, r: 0 }], star: [54.2, 65.2] },
  presenta: { eyes: [{ x: 36, y: 37.6, w: 7, h: 10.5, r: 18 }, { x: 56.7, y: 46.9, w: 7, h: 10, r: 18 }], star: [40.3, 65.2] },
};
const POSE_OF = { hero: "saludo", servicios: "presenta", casos: "presenta", enfoque: "presenta", clientes: "saludo", hablemos: "presenta", encuesta: "presenta" };
const RW2 = "clamp(120px,10vw,170px)";
function TypeLine({ text }) {
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (!text) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(text.length); return; }
    setN(0);
    let raf, t0 = performance.now() + 120;
    const cps = 70;
    const tick = (now) => { const k = Math.max(0, Math.floor((now - t0) / 1000 * cps)); setN(Math.min(text.length, k)); if (k < text.length) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text]);
  const typing = n < (text || "").length;
  return (
    <div className="grid" aria-label={text}>
      <span aria-hidden="true" className="[grid-area:1/1] invisible">{text}</span>
      <span aria-hidden="true" className="[grid-area:1/1]">
        {(text || "").slice(0, n)}
        <i className="inline-block w-[0.5em] h-[1em] ml-0.5 align-[-0.12em] bg-cyan-400 [box-shadow:0_0_6px_rgba(111,231,244,.8)]" style={{ animation: typing ? "none" : "caret 1s steps(1) 3 forwards" }} />
      </span>
    </div>
  );
}

function RobotCompanion({ section = "hero", message, burst = 0, assetBase = "assets" }) {
  const pose = POSE_OF[section] || "saludo";
  const eyes = React.useRef([]);
  const [open, setOpen] = React.useState(true);
  const [shown, setShown] = React.useState(message);
  const [fade, setFade] = React.useState(false);
  const [blink, setBlink] = React.useState(false);
  const [signal, setSignal] = React.useState(0);
  const [tuck, setTuck] = React.useState(false);
  const revealed = useHeroReveal();
  const [robotIn, setRobotIn] = React.useState(false);
  const [guide, setGuide] = React.useState(false);
  React.useEffect(() => { if (!revealed) return; const t = setTimeout(() => setRobotIn(true), 3400); return () => clearTimeout(t); }, [revealed]);
  const [greet, setGreet] = React.useState(false);
  React.useEffect(() => {
    if (!robotIn || sessionStorage.getItem("orbitaGreeted")) return;
    sessionStorage.setItem("orbitaGreeted", "1");
    const a = setTimeout(() => setGreet(true), 1600), b = setTimeout(() => setGreet(false), 9600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [robotIn]);
  const greetOn = greet && !guide;
  const vis = robotIn && (guide || greet);
  const bubble = React.useRef(null), peek = React.useRef(0);
  React.useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const b = bubble.current; if (!b || Date.now() < peek.current) return;
      const r = b.getBoundingClientRect(), m = 8;
      let hit = false;
      document.querySelectorAll("[data-avoid], main form").forEach((el) => {
        if (hit || b.contains(el)) return;
        const q = el.getBoundingClientRect();
        if (q.width && q.right > r.left - m && q.left < r.right + m && q.bottom > r.top - m && q.top < r.bottom + m) hit = true;
      });
      setTuck((t) => (t === hit ? t : hit));
    };
    const req = () => { const n = Date.now(); if (raf || n - (req.t || 0) < 400) return; req.t = n; raf = requestAnimationFrame(check); };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    const iv = setInterval(req, 3000);
    req();
    return () => { window.removeEventListener("scroll", req); window.removeEventListener("resize", req); clearInterval(iv); cancelAnimationFrame(raf); };
  }, []);

  React.useEffect(() => {
    if (message === shown) return;
    setFade(true);
    const t = setTimeout(() => { setShown(message); setFade(false); }, 220);
    return () => clearTimeout(t);
  }, [message]);
  React.useEffect(() => { if (burst) setSignal((s) => s + 1); }, [burst]);
  React.useEffect(() => {
    let id;
    const loop = () => { id = setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 140); loop(); }, 2800 + Math.random() * 3200); };
    loop(); return () => clearTimeout(id);
  }, []);
  React.useEffect(() => {
    const mv = (e) => {
      eyes.current.forEach((el) => {
        if (!el) return;
        const r = el.parentElement.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const a = Math.atan2(e.clientY - cy, e.clientX - cx), d = Math.min(1, Math.hypot(e.clientX - cx, e.clientY - cy) / 300);
        const m = r.width * 0.6 * d;
        el.style.transform = `translate(${Math.cos(a) * m}px,${Math.sin(a) * m}px)`;
      });
    };
    window.addEventListener("pointermove", mv, { passive: true });
    return () => window.removeEventListener("pointermove", mv);
  }, []);

  const waving = section === "clientes" || greetOn;
  const signaling = section === "hablemos" || section === "encuesta";

  return (
    <div data-solid="" className="fixed z-60 flex items-end gap-0 pointer-events-none transform-none" style={{ right: "clamp(8px,1.6vw,28px)", bottom: 0, opacity: vis ? 1 : 0, transition: "opacity .9s var(--ease-orbit), visibility 0s linear " + (vis ? "0s" : "1s"), visibility: vis ? "visible" : "hidden" }}>
      {robotIn && <button data-no-sound="" onClick={() => { setGuide((g) => (greet ? true : !g)); setGreet(false); setOpen(true); }} aria-pressed={guide} aria-label={guide ? "Cerrar guía" : "Abrir guía"} className="pointer-events-auto visible fixed py-2.5 px-3.5 bg-[rgba(5,13,15,.72)] text-cyan-400 font-normal text-[11px] leading-none font-mono tracking-[.16em] cursor-pointer [backdrop-filter:blur(8px)] [transition:bottom_.6s_var(--ease-orbit),_border-color_.25s] [animation:fadeIn_.8s_both]" style={{ right: "clamp(16px,2vw,32px)", bottom: guide ? "calc(clamp(120px,10vw,170px) * 1.08 + 12px)" : "clamp(16px,2vw,28px)", border: "1px solid rgba(111,231,244,.5)", borderRadius: 0 }}
        onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#6FE7F4")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(111,231,244,.5)")}>{guide ? "CERRAR GUÍA ×" : "GUÍA ↗"}</button>}
      {open && shown && tuck && (
        <button onClick={() => { peek.current = Date.now() + 6000; setTuck(false); }} className="pointer-events-auto absolute py-1.75 px-2.5 bg-[rgba(5,13,15,.92)] [border:1px_solid_var(--cyan-400)] text-cyan-400 font-normal text-[10px] leading-none font-mono tracking-[.14em] [animation:fadeIn_.3s_both]" style={{ right: `calc(${RW2} * .7)`, bottom: `calc(${RW2} * .85)` }}>GUÍA ↗</button>
      )}
      {open && shown && (
        <div ref={bubble} aria-hidden={tuck} className="max-w-62.5 pt-3.5 px-4.5 pb-4 bg-[rgba(5,13,15,.9)] [border:1px_solid_var(--cyan-400)] [box-shadow:var(--glow-soft)] origin-[100%_100%] [transition:opacity_.22s_var(--ease-orbit),_transform_.22s_var(--ease-orbit)] relative [animation:bubbleIn_.5s_var(--ease-orbit)_both]" style={{ pointerEvents: tuck ? "none" : "auto", marginBottom: `calc(${RW2} * .78)`, marginRight: "-2%", opacity: fade || tuck ? 0 : 1, transform: fade || tuck ? "translateY(6px) scale(.98)" : "none" }}>
          <div className="flex justify-end gap-3 font-normal text-[10px] leading-none font-mono tracking-[.14em] text-cyan-400 mb-2.25">
            <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setOpen(false); }} aria-label="Cerrar mensaje" className="bg-none bg-transparent [border:0px] text-slate-400 tracking-[inherit] py-2.5 px-3 -my-2.5 -mx-3 cursor-pointer [transition:color_.2s]" style={{ font: "inherit" }} onMouseEnter={(e) => (e.currentTarget.style.color = "var(--cyan-400)")} onMouseLeave={(e) => (e.currentTarget.style.color = "var(--slate-400)")}>OCULTAR</button>
          </div>
          <div className="font-medium text-[14px] leading-[1.5] font-body text-mist-100 text-pretty"><TypeLine text={greetOn ? ((window.ORBITA.ROBOT || {}).saludo || "Hola, soy Cosmos. Si quieres, te acompaño en el recorrido.") : fade ? "" : shown} /></div>
          <i className="absolute w-3.5 h-3.5 bg-[rgba(5,13,15,.9)] [transform:rotate(45deg)]" style={{ right: 26, bottom: -8, borderRight: "1px solid var(--cyan-400)", borderBottom: "1px solid var(--cyan-400)" }} />
        </div>
      )}
      <div onClick={() => setOpen((o) => !o)} data-sound="" title="Robot guía" className="pointer-events-auto cursor-pointer relative w-[clamp(120px,10vw,170px)] [animation:robotFloat_5s_var(--ease-drift)_infinite]" style={{ marginRight: "-1%", marginBottom: "1%" }}>
        <div className="relative origin-[50%_90%]" style={{ animation: waving ? "robotWave 1.6s var(--ease-drift) infinite" : "none" }}>
          {Object.entries(POSES).map(([k, P]) => <img key={k} src={`${assetBase}/illustrations/robot-v2-${k}.webp`} alt={k === pose ? "Robot guía de Órbita" : ""} draggable="false" className="w-full block inset-0 [transition:opacity_.35s_var(--ease-orbit)]" style={{ position: k === "saludo" ? "relative" : "absolute", opacity: k === pose ? 1 : 0 }} />)}
          {POSES[pose].eyes.map((e, i) => (
            <div key={pose + i} className="absolute [animation:fadeIn_.35s_both]" style={{ left: e.x + "%", top: e.y + "%", width: e.w + "%", height: e.h + "%", transform: `translate(-50%,-50%) rotate(${e.r}deg)` }}>
              <div className="absolute [inset:-30%_-85%] rounded-[45%] bg-[#020408] [filter:blur(3px)]" />
              <div ref={(el) => (eyes.current[i] = el)} className="absolute inset-0 [transition:transform_.12s_linear]">
                <div className="absolute inset-0 rounded-[14%] [box-shadow:0_0_8px_1px_rgba(63,190,255,.75)] [transition:transform_.08s]" style={{ background: "repeating-linear-gradient(to bottom,#3FD3FF 0 62%,rgba(63,211,255,.25) 62% 100%)", backgroundSize: "100% 11%", transform: blink ? "scaleY(.08)" : "none" }} />
              </div>
            </div>
          ))}
          {(signaling || signal > 0) && [0, 1, 2].map((k) => (
            <i key={k + "-" + signal} className="absolute w-[12%] aspect-square [transform:translate(-50%,-50%)] opacity-0 pointer-events-none" style={{ left: POSES[pose].star[0] + "%", top: POSES[pose].star[1] + "%", borderRadius: "50%", border: "1.5px solid var(--cyan-400)", animation: `robotSignal ${signal > 0 && !signaling ? 1.4 : 2.4}s ${k * 0.6}s var(--ease-orbit) ${signaling ? "infinite" : "3"}` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

const DS = () => window.OrbitaDesignSystem;
const GUTTER = "clamp(20px,5vw,96px)";
const S = {
  section: { position: "relative", padding: `clamp(64px,8vh,104px) ${GUTTER}` },
  titleGap: 22,
  afterHead: "clamp(28px,3vw,44px)",
  h3: { font: "300 clamp(24px,2.2vw,34px)/1.15 var(--font-display)", letterSpacing: "var(--track-orbit)" },
  btn: { fontFamily: "var(--font-display)", fontWeight: 400, letterSpacing: ".1em" },
};

function Eyebrow({ children, style }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 12, font: "400 12px/1 var(--font-mono)", letterSpacing: ".18em", color: "var(--cyan-400)", textTransform: "uppercase", ...style }}>{children}</div>;
}

const TOUCH = typeof window !== "undefined" && window.matchMedia("(pointer:coarse)").matches;
const HINTS = TOUCH ? ["Desliza para girar 360°", "Toca las estrellas brillantes"] : ["Arrastra para girar 360°", "Pasa el cursor por las estrellas brillantes"];
function HeroHint() {
  const [i, setI] = React.useState(0);
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    let t, alive = true, k = 0;
    const show = () => { if (!alive) return; setI(k % HINTS.length); setOn(true); t = setTimeout(hide, 3600); };
    const hide = () => { if (!alive) return; setOn(false); k++; t = setTimeout(show, 1100); };
    t = setTimeout(show, 900);
    return () => { alive = false; clearTimeout(t); };
  }, []);
  return (
    <div aria-live="polite" className="relative h-[1.6em] mt-[1.1em] font-normal text-[12px] leading-[1.6] font-mono tracking-[.2em] text-slate-400 uppercase">
      <p className="m-0 [transition:opacity_.7s_var(--ease-orbit),_transform_.7s_var(--ease-orbit),_filter_.7s_var(--ease-orbit)]" style={{ opacity: on ? 1 : 0, transform: on ? "translateY(0)" : "translateY(8px)", filter: on ? "blur(0)" : "blur(2px)" }}>{HINTS[i]}</p>
    </div>
  );
}

function heroReveal() {
  if (window.__heroReveal) return;
  window.__heroReveal = performance.now();
  window.dispatchEvent(new Event("orbita:reveal"));
}
function useHeroReveal() {
  const [on, setOn] = React.useState(!!window.__heroReveal);
  React.useEffect(() => {
    if (window.__heroReveal) { setOn(true); return; }
    const f = () => setOn(true);
    window.addEventListener("orbita:reveal", f);
    const t = setTimeout(heroReveal, 2500);
    return () => { window.removeEventListener("orbita:reveal", f); clearTimeout(t); };
  }, []);
  return on;
}

function Hero({ onNext }) {
  const { Icon, SocialRail } = DS();
  const shown = useHeroReveal();
  const enter = (d, y = 14) => ({ opacity: shown ? 1 : 0, transform: shown ? "none" : `translateY(${y}px)`, filter: shown ? "blur(0)" : "blur(6px)", transition: `opacity 1.4s var(--ease-orbit) ${d}s, transform 1.6s var(--ease-orbit) ${d}s, filter 1.4s var(--ease-orbit) ${d}s` });
  const corner = (pos) => <i style={{ position: "absolute", width: 34, height: 34, borderColor: "var(--cyan-400)", borderStyle: "solid", borderWidth: 0, opacity: 0.8, ...pos }} />;
  return (
    <section id="inicio" data-robot="hero" className="relative min-h-screen overflow-hidden [touch-action:pan-y]">
      <div style={{ position: "absolute", inset: "108px clamp(12px,2vw,28px) 24px", pointerEvents: "none", ...enter(1.3, 0) }}>
        {false && corner({ top: 0, left: 0, borderTopWidth: 1.2, borderLeftWidth: 1.2 })}{false && corner({ top: 0, right: 0, borderTopWidth: 1.2, borderRightWidth: 1.2 })}
        {false && corner({ bottom: 0, left: 0, borderBottomWidth: 1.2, borderLeftWidth: 1.2 })}{false && corner({ bottom: 0, right: 0, borderBottomWidth: 1.2, borderRightWidth: 1.2 })}
        <div className="absolute font-normal text-[11px] leading-[1.6] font-mono tracking-[.14em] text-slate-400 whitespace-nowrap hidden" style={{ top: 18, left: 22 }}>33°24′S 70°34′O<br />SANTIAGO · CHILE</div>
        <SkyHud style={{ position: "absolute", bottom: 16, left: 22, display: "none" }} />
      </div>
      <div data-reveal="" className="absolute text-center py-0 px-5 [transform:translateY(calc(var(--sy,0)_*_-0.2px))]" style={{ left: 0, right: 0, top: "38vh" }}>
        <h1 style={{ margin: 0, font: "300 clamp(18px,3.5vw,62px)/1.2 var(--font-display)", whiteSpace: "nowrap", ...enter(0, 0), letterSpacing: shown ? "min(var(--track-orbit), 0.4vw)" : "min(calc(var(--track-orbit) * 2.2), 0.9vw)", transition: "opacity 1.8s var(--ease-orbit), filter 1.8s var(--ease-orbit), letter-spacing 2.6s cubic-bezier(.16,1,.3,1)" }}>
          <span className="text-gray-300">Ponemos tu</span> <span className="text-[#fff]">negocio en</span> <span className="text-slate-400">órbita.</span>
        </h1>
        <p style={{ margin: "clamp(24px,2.6vw,44px) auto 0", whiteSpace: "nowrap", font: "300 clamp(11px,1.6vw,26px)/1.45 var(--font-body)", letterSpacing: ".04em", color: "var(--mist-100)", textWrap: "pretty", ...enter(0.6), opacity: shown ? 0.85 : 0 }}>Estrategia, datos y tecnología para impulsar tu crecimiento.</p>
        <div style={{ paddingTop: "calc(clamp(24px,2.6vw,44px) - 13px)", ...enter(1.1) }}><HeroHint /></div>
      </div>
    </section>
  );
}

const ORBITS = [486, 383, 283, 183];
const ORB_ROLL = -18 * Math.PI / 180;
const PITCH0 = 28 * Math.PI / 180, PITCH_MIN = 12 * Math.PI / 180, PITCH_MAX = 58 * Math.PI / 180;
const ZMIN = 0.8, ZMAX = 1.3, ZSEL = 1.45;
const ORB_DRIFT = (2 * Math.PI) / 300;
const OVB_H = 720;

function ServiceOrbit({ value, onSelect, onBack }) {
  const { SERVICES } = window.ORBITA;
  const { Icon } = DS();
  const [hov, setHov] = React.useState(-1);
  const [zoomed, setZoomed] = React.useState(false);
  const [grab, setGrab] = React.useState(false);
  const refs = React.useRef([]), labs = React.useRef([]), box = React.useRef(null), core = React.useRef(null);
  const orbs = React.useRef([]), axes = React.useRef(null);
  const hoverRef = React.useRef(-1), zoomedRef = React.useRef(false);
  const valRef = React.useRef(value); valRef.current = value;
  const cam = React.useRef({ yaw: 0, pitch: PITCH0, z: 1, fx: 0, fy: 0, tYaw: 0, tPitch: PITCH0, vYaw: 0, vPitch: 0, userZ: null, ufx: 0, ufy: 0, drag: null, dragEnd: 0 });
  const clampP = (p) => Math.max(PITCH_MIN, Math.min(PITCH_MAX, p));
  React.useEffect(() => { const C = cam.current; C.userZ = null; C.ufx = C.ufy = 0; if (value < 0) { C.tPitch = PITCH0; C.vPitch = 0; } }, [value]);
  React.useEffect(() => {
    let raf, last = performance.now(), f = 1, t0 = null;
    const reduceM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && t0 == null) { t0 = performance.now(); io.disconnect(); } }), { threshold: 0.35 });
    box.current && io.observe(box.current);
    const speeds = [120, 110, 100, 92].map((T) => (2 * Math.PI) / T);
    const base = [0.6, 2.4, 4.1, 5.6], F = 2600, N = 72;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const C = cam.current, sel = valRef.current, dragging = !!(C.drag && C.drag.moved);
      const target = sel >= 0 ? 0 : hoverRef.current >= 0 ? 0.25 : dragging ? 0.4 : 1;
      f += (target - f) * Math.min(1, dt * 3);
      if (!C.drag) {
        const d = Math.exp(-dt * 3.2);
        C.tYaw += C.vYaw * dt + ORB_DRIFT * f * dt; C.tPitch += C.vPitch * dt; C.vYaw *= d; C.vPitch *= d;
      }
      C.tPitch = clampP(C.tPitch);
      const kc = 1 - Math.exp(-dt * 9);
      C.yaw += (C.tYaw - C.yaw) * kc; C.pitch += (C.tPitch - C.pitch) * kc;
      C.z += ((sel >= 0 ? 1 : C.userZ ?? 1) - C.z) * (1 - Math.exp(-dt * 3.2));
      const ip = reduceM ? 1 : t0 == null ? 0 : Math.min(1, (now - t0) / 2400), ie = 1 - Math.pow(1 - ip, 3);
      const RI = 0.12 + 0.88 * ie, SPIN = (1 - ie) * Math.PI * 1.6;
      if (box.current) box.current.style.opacity = (0.15 + 0.85 * Math.min(1, ip * 1.6)).toFixed(3);
      const sp = Math.sin(C.pitch), cp = Math.cos(C.pitch), cr = Math.cos(ORB_ROLL), sr = Math.sin(ORB_ROLL);
      const raw = (r0, a) => { const r = r0 * RI, x0 = r * Math.cos(a), z0 = r * Math.sin(a), dep = z0 * cp, p = F / (F - dep), x = x0 * p, y = z0 * sp * p; return [x * cr - y * sr, x * sr + y * cr, dep, p]; };
      let mx = 1, my = 1;
      for (let n = 0; n < 48; n++) { const q = raw(ORBITS[0] / RI, n / 48 * Math.PI * 2); mx = Math.max(mx, Math.abs(q[0])); my = Math.max(my, Math.abs(q[1])); }
      const fit = Math.min(1, 468 / mx, 318 / my);
      const P = (r, a) => { const q = raw(r, a); q[0] *= fit; q[1] *= fit; return q; };
      let tfx = sel >= 0 ? 0 : C.ufx, tfy = sel >= 0 ? 0 : C.ufy;
      ORBITS.forEach((r, i) => {
        const el = refs.current[i]; if (!el) return;
        el._a = (el._a ?? base[i]) + speeds[i] * f * dt;
        const q = P(r, el._a + C.yaw + SPIN * (1 + i * 0.25)); el._q = q;
        
      });
      const kf = 1 - Math.exp(-dt * 3.2);
      C.fx += (tfx - C.fx) * kf; C.fy += (tfy - C.fy) * kf;
      const S = (q) => [(q[0] - C.fx) * C.z, (q[1] - C.fy) * C.z];
      const pt = (q) => { const s = S(q); return s[0].toFixed(1) + " " + s[1].toFixed(1); };
      ORBITS.forEach((r, i) => {
        const o = orbs.current[i]; if (!o) return;
        let front = "", back = "", all = "";
        for (let n = 0; n <= N; n++) {
          const a = n / N * Math.PI * 2, q = P(r, a), s = pt(q), isF = Math.sin(a) >= 0;
          const a2 = (n + 1) / N * Math.PI * 2;
          all += (n ? "L" : "M") + s;
          if (n < N) { const s2 = pt(P(r, a2)); if (isF || Math.sin(a2) >= 0) front += "M" + s + "L" + s2; else back += "M" + s + "L" + s2; }
        }
        o.front && o.front.setAttribute("d", front); o.back && o.back.setAttribute("d", back); o.glow && o.glow.setAttribute("d", all); o.hit && o.hit.setAttribute("d", all);
      });
      if (axes.current) { const R = ORBITS[0] * 1.04; let d = ""; for (let k = 0; k < 2; k++) { const a = C.yaw + k * Math.PI / 2; d += "M" + pt(P(R, a)) + "L" + pt(P(R, a + Math.PI)); } axes.current.setAttribute("d", d); }
      const c0 = S([0, 0]);
      if (core.current) { core.current.style.left = (c0[0] + 500) / 10 + "%"; core.current.style.top = (c0[1] + OVB_H / 2) / OVB_H * 100 + "%"; }
      ORBITS.forEach((r, i) => {
        const el = refs.current[i]; if (!el || !el._q) return;
        const [x, y] = S(el._q), dep = el._q[2], on = i === sel;
        el.style.left = (x + 500) / 10 + "%"; el.style.top = (y + OVB_H / 2) / OVB_H * 100 + "%";
        el.style.zIndex = dep > 0 ? 3 : 1;
        const dot = el.firstChild;
        if (dot) { dot.style.transform = `scale(${(el._q[3] * Math.min(1.25, Math.sqrt(C.z))).toFixed(3)})`; dot.style.opacity = on ? 1 : (0.62 + 0.38 * (dep / r + 1) / 2).toFixed(2); }
        el._x = x; el._y = y;
      });
      const zb = C.z > 1.03; if (zb !== zoomedRef.current) { zoomedRef.current = zb; setZoomed(zb); }
      const B = box.current;
      if (B) {
        const W = B.clientWidth, H = B.clientHeight, L = [];
        ORBITS.forEach((_, i) => {
          const el = refs.current[i], lb = labs.current[i]; if (!el || !lb || el._x == null) return;
          const X = (el._x + 500) / 1000 * W, Y = (el._y + OVB_H / 2) / OVB_H * H;
          const k = Math.max(0, Math.min(1, (el._x - 80) / 220)), sk = k * k * (3 - 2 * k);
          const w = lb.offsetWidth, h = lb.offsetHeight;
          L.push({ lb, X, Y, w, h, l: X + 22 - sk * (w + 44), t: Y - h / 2 });
        });
        const off = L.map(() => 0);
        const cw = core.current ? core.current.offsetWidth + 12 : 0, ch = core.current ? core.current.offsetHeight + 8 : 0;
        const ccx = (c0[0] + 500) / 1000 * W, ccy = (c0[1] + OVB_H / 2) / OVB_H * H, cl = ccx - cw / 2, ct = ccy - ch / 2;
        for (let it = 0; it < 4; it++) {
          L.forEach((A, a) => {
            if (A.l < cl + cw && cl < A.l + A.w) {
              const ta = A.t + off[a];
              if (ta < ct + ch && ct < ta + A.h) off[a] += ta + A.h / 2 < ccy ? ct - (ta + A.h) : ct + ch - ta;
            }
          });
          for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
          const A = L[a], D = L[b];
          if (A.l < D.l + D.w + 8 && D.l < A.l + A.w + 8) {
            const ta = A.t + off[a], tc = D.t + off[b];
            const ov = Math.min(ta + A.h, tc + D.h) - Math.max(ta, tc) + 6;
            if (ov > 0) { const up = ta <= tc ? a : b, dn = up === a ? b : a; off[up] -= ov / 2; off[dn] += ov / 2; }
          }
          }
        }
        L.forEach((p, n) => {
          p.lb._dy = (p.lb._dy ?? 0) + (off[n] - (p.lb._dy ?? 0)) * 0.12;
          p.lb.style.transform = `translate(${(p.l - p.X).toFixed(1)}px,${(p.t + p.lb._dy - p.Y).toFixed(1)}px)`;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);
  const zoomTo = (z, cx, cy) => {
    if (valRef.current >= 0) return;
    const C = cam.current, z0 = curZ(), z1 = Math.max(ZMIN, Math.min(ZMAX, z));
    C.userZ = z1;
    if (z1 <= 1) { C.ufx = C.ufy = 0; return; }
    if (cx != null && box.current) {
      const r = box.current.getBoundingClientRect();
      const sx = (cx - r.left) / r.width * 1000 - 500, sy = (cy - r.top) / r.height * OVB_H - OVB_H / 2;
      C.ufx += sx * (1 / z0 - 1 / z1); C.ufy += sy * (1 / z0 - 1 / z1);
    }
    const lim = ORBITS[0] * 0.35; C.ufx = Math.max(-lim, Math.min(lim, C.ufx)); C.ufy = Math.max(-lim * 0.6, Math.min(lim * 0.6, C.ufy));
  };
  const curZ = () => cam.current.userZ ?? 1;
  const sm = window.innerWidth < 640;
  React.useEffect(() => {
    const B = box.current; if (!B) return;
    const wh = (e) => { if (valRef.current >= 0) return; const z = curZ(), k = e.ctrlKey || e.metaKey ? 0.01 : 0.0025; if (!(e.ctrlKey || e.metaKey) && ((e.deltaY > 0 && z <= ZMIN + 0.001) || (e.deltaY < 0 && z >= ZMAX - 0.001))) return; e.preventDefault(); zoomTo(z * Math.exp(-e.deltaY * k), e.clientX, e.clientY); };
    B.addEventListener("wheel", wh, { passive: false });
    return () => B.removeEventListener("wheel", wh);
  }, []);
  const touches = React.useRef(new Map()), pinch = React.useRef(null);
  const down = (e) => {
    if (e.target.closest("[data-orbit-ctl]")) return;
    if (e.pointerType === "touch") {
      touches.current.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.current.size === 2) {
        const [a, b] = [...touches.current.values()];
        pinch.current = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: curZ() };
        cam.current.drag = null; cam.current.dragEnd = performance.now() + 200;
        try { box.current.setPointerCapture(e.pointerId); } catch (_) {}
        return;
      }
    }
    if (e.button !== 0) return;
    cam.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false };
  };
  const move = (e) => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch.current && touches.current.size >= 2) {
      const [a, b] = [...touches.current.values()];
      zoomTo(pinch.current.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1, pinch.current.d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return;
    }
    const C = cam.current, D = C.drag; if (!D || D.id !== e.pointerId) return;
    if (!D.moved) {
      if (Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 6) return;
      D.moved = true; C.vYaw = C.vPitch = 0; setGrab(true);
      try { box.current.setPointerCapture(e.pointerId); } catch (_) {}
    }
    const now = performance.now(), dt = Math.max(0.008, (now - D.t) / 1000);
    const dy = (e.clientX - D.x) * 0.006, dp = (e.clientY - D.y) * 0.004;
    C.tYaw += dy; C.tPitch = clampP(C.tPitch + dp);
    C.vYaw += (dy / dt - C.vYaw) * 0.5; C.vPitch += (dp / dt - C.vPitch) * 0.5;
    D.x = e.clientX; D.y = e.clientY; D.t = now;
  };
  const up = (e) => {
    touches.current.delete(e.pointerId);
    if (pinch.current) { if (touches.current.size < 2) { pinch.current = null; cam.current.dragEnd = performance.now(); } return; }
    const C = cam.current, D = C.drag; if (!D || D.id !== e.pointerId) return;
    if (D.moved) {
      C.dragEnd = performance.now(); setGrab(false);
      if (performance.now() - D.t > 90) { C.vYaw = 0; C.vPitch = 0; }
      C.vYaw = Math.max(-3, Math.min(3, C.vYaw)); C.vPitch = Math.max(-1.5, Math.min(1.5, C.vPitch));
      try { box.current.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    C.drag = null;
  };
  const guard = (e) => { if (performance.now() - cam.current.dragEnd < 250) { e.stopPropagation(); e.preventDefault(); } };
  const zoomBy = (m) => zoomTo(curZ() * m);
  const reset = () => { const C = cam.current; C.userZ = null; C.ufx = C.ufy = 0; C.tPitch = PITCH0; C.vYaw = C.vPitch = 0; if (valRef.current >= 0) onBack && onBack(); };
  const ctl = { height: 34, minWidth: 34, padding: "0 10px", display: "grid", placeItems: "center", background: "rgba(5,13,15,.65)", border: "1px solid rgba(139,160,178,.32)", color: "var(--mist-100)", font: "400 11px/1 var(--font-mono)", letterSpacing: ".12em", whiteSpace: "nowrap", cursor: "pointer", transition: "color .25s, border-color .25s" };
  const hovOn = (e) => { e.currentTarget.style.color = "#6FE7F4"; e.currentTarget.style.borderColor = "rgba(111,231,244,.6)"; };
  const hovOff = (e) => { e.currentTarget.style.color = ""; e.currentTarget.style.borderColor = "rgba(139,160,178,.32)"; };
  return (
    <div ref={box} data-solid="" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={guard}
      className="relative w-full aspect-[1/0.72] [touch-action:pan-y] select-none overflow-visible" style={{ cursor: grab ? "grabbing" : "grab" }}>
      <svg viewBox="-500 -360 1000 720" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
        <defs><filter id="sog" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6" /></filter></defs>
        <path ref={axes} fill="none" stroke="var(--slate-500)" strokeWidth="0.75" strokeDasharray="2 7" opacity="0.45" />
        {ORBITS.map((rx, i) => {
          const on = i === value, hv = i === hov;
          const col = on || hv ? "var(--cyan-300)" : "var(--slate-500)", w = on || hv ? 1.8 : 1.1;
          const set = (k) => (el) => { (orbs.current[i] = orbs.current[i] || {})[k] = el; };
          return (
            <g key={i}>
              <path ref={set("glow")} fill="none" stroke="var(--cyan-400)" strokeWidth="7" opacity={on || hv ? 0.3 : 0} filter="url(#sog)" className="[transition:opacity_.4s]" />
              <path ref={set("back")} fill="none" stroke={col} strokeWidth={w} opacity={on || hv ? 0.7 : 0.42} className="[transition:stroke_.4s,_stroke-width_.4s,_opacity_.4s]" />
              <path ref={set("front")} fill="none" stroke={col} strokeWidth={w} opacity={on || hv ? 1 : 0.9} className="[transition:stroke_.4s,_stroke-width_.4s,_opacity_.4s]" />
              <path ref={set("hit")} fill="none" stroke="transparent" strokeWidth="20" className="[pointer-events:stroke] cursor-pointer"
                onMouseEnter={() => { hoverRef.current = i; setHov(i); }} onMouseLeave={() => { hoverRef.current = -1; setHov(-1); }} onClick={() => onSelect(i)} />
            </g>
          );
        })}
      </svg>
      <div ref={core} className="absolute [transform:translate(-50%,-50%)] z-2 flex flex-col items-center gap-1.25 text-cyan-400 [filter:drop-shadow(0_0_10px_rgba(111,231,244,.7))] pointer-events-none" style={{ left: "50%", top: "50%" }}>
        <div className="[animation:spin_40s_linear_infinite] leading-[0]"><Icon name="star-4pt" size={20} /></div>
        <span className="font-normal text-[10.5px] leading-none font-mono tracking-[.16em] text-mist-100 whitespace-nowrap">TU NEGOCIO</span>
      </div>
      {SERVICES.map((s, i) => {
        const on = i === value, hv = !on && i === hov;
        const words = s.name.split(" "), l1 = words.length > 2 ? words.slice(0, 2).join(" ") : words[0], l2 = words.length > 2 ? words.slice(2).join(" ") : words.slice(1).join(" ");
        return (
          <button key={s.id} ref={(el) => (refs.current[i] = el)} onClick={() => onSelect(i)}
            onMouseEnter={() => { hoverRef.current = i; setHov(i); }} onMouseLeave={() => { hoverRef.current = -1; setHov(-1); }}
            onFocus={() => setHov(i)} onBlur={() => setHov(-1)}
            aria-pressed={on} aria-label={s.name} className="orbit-planet absolute w-13 h-13 bg-none bg-transparent [border:0px] p-0 grid place-items-center cursor-pointer outline-none" data-sound=""
            style={{ marginLeft: -26, marginTop: -26 }}>
            <span className="rounded-[50%] [transition:width_.45s_var(--ease-orbit),_height_.45s_var(--ease-orbit),_background_.45s,_box-shadow_.45s]" style={{ width: on ? 19 : 12, height: on ? 19 : 12, background: on || hv ? "var(--cyan-300)" : "var(--slate-400)", boxShadow: on || hv ? "0 0 14px 2px rgba(111,231,244,.55)" : "none" }} />
            <span ref={(el) => (labs.current[i] = el)} className="orbit-label absolute text-left whitespace-nowrap tracking-[.04em] [transition:color_.45s_var(--ease-orbit),_text-shadow_.45s_var(--ease-orbit),_font-size_.45s_var(--ease-orbit)] cursor-pointer py-1 px-1.5" style={{ left: 26, top: 26, font: `400 ${sm ? (on ? 13 : 12) : on ? 17 : 15.5}px/1.35 var(--font-mono)`, color: on || hv ? "var(--cyan-300)" : "var(--gray-300)", textShadow: on || hv ? "0 0 10px rgba(111,231,244,.35)" : "0 0 8px rgba(4,13,15,.95), 0 0 2px rgba(4,13,15,.95)" }}>
              {l1}{l2 && <><br />{l2}</>}
            </span>
          </button>
        );
      })}
      <div data-orbit-ctl="" className="absolute z-5 flex gap-1.5 items-center cursor-default" style={{ right: 0, bottom: 0 }}>
      </div>
    </div>
  );
}

function ServiceModal({ service, index, onClose, onContact }) {
  const { HudFrame, Button, Icon } = DS();
  React.useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, []);
  return (
    <div data-solid="" role="dialog" aria-modal="true" aria-label={service.name} onClick={onClose} className="fixed inset-0 z-300 bg-[rgba(5,13,15,.9)] overflow-y-auto py-[clamp(16px,5vh,64px)] px-[clamp(12px,4vw,48px)] [animation:fadeIn_.3s_var(--ease-orbit)]">
      <div onClick={(e) => e.stopPropagation()} className="max-w-270 my-0 mx-auto bg-space-950 [animation:fadeUp_.45s_var(--ease-orbit)]">
        <HudFrame padding="clamp(24px,4vw,56px)">
          <div className="flex justify-between items-center gap-4">
            <Eyebrow>{service.tag}</Eyebrow>
            <Button variant="ghost" size="sm" arrow={false} onClick={onClose}>Cerrar ✕</Button>
          </div>
          <h3 className="font-light text-[clamp(24px,2.2vw,34px)] leading-[1.15] font-display tracking-(--track-orbit) mt-6 mx-0 mb-0 text-cyan-500">{service.name}</h3>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-y-7 gap-x-14 mt-8">
            <div>
              <div className="font-normal text-[11px] leading-none font-mono tracking-[.18em] text-slate-400 mb-3.5">CONTEXTO</div>
              <p className="font-light text-[clamp(16px,1.25vw,19px)] leading-[1.6] font-display text-mist-100 max-w-150 text-pretty m-0">{service.context}</p>
              <div className="mt-7"><Button onClick={onContact}>Quiero este servicio</Button></div>
            </div>
            <div>
              <div className="font-normal text-[11px] leading-[1.5] font-mono tracking-[.18em] text-slate-400 mb-3.5 uppercase">{service.includesIntro}</div>
              <ol className="list-none m-0 p-0 flex flex-col">
                {service.includes.map((it, i) => (
                  <li key={i} className="grid grid-cols-[34px_1fr] gap-2 py-2.5 px-0 [border-top:1px_solid_rgba(139,160,178,.18)] font-medium text-[15px] leading-[1.5] font-body text-mist-100">
                    <span className="font-normal text-[11px] leading-[1.9] font-mono text-cyan-400">{String(i + 1).padStart(2, "0")}</span>{it}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </HudFrame>
      </div>
    </div>
  );
}

function Services({ onContact }) {
  const { SERVICES } = window.ORBITA;
  const { HudFrame, Button, SectionTitle } = DS();
  const [sel, setSel] = React.useState(-1);
  const [shown, setShown] = React.useState(0);
  const [modal, setModal] = React.useState(false);
  const [dim, setDim] = React.useState({ w: 1200, vw: window.innerWidth, vh: window.innerHeight });
  const stage = React.useRef(null), pref = React.useRef(null);
  const [ph, setPh] = React.useState(0);
  const reduce = React.useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  React.useEffect(() => {
    const m = () => setDim({ w: stage.current ? stage.current.clientWidth : 1200, vw: window.innerWidth, vh: window.innerHeight });
    const mp = () => setPh(pref.current ? pref.current.offsetHeight : 0);
    m(); const ro = new ResizeObserver(() => { m(); mp(); }); stage.current && ro.observe(stage.current); window.addEventListener("resize", m);
    const t = setInterval(mp, 400); setTimeout(() => { clearInterval(t); }, 4000);
    return () => { ro.disconnect(); window.removeEventListener("resize", m); clearInterval(t); };
  }, []);
  React.useEffect(() => { if (!pref.current || !("ResizeObserver" in window)) return; const ro = new ResizeObserver(() => setPh(pref.current.offsetHeight)); ro.observe(pref.current); return () => ro.disconnect(); });
  React.useEffect(() => {
    const sec = stage.current && stage.current.closest("section"); if (!sec) return;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) { setSel(-1); setModal(false); } }, { threshold: 0 });
    io.observe(sec); return () => io.disconnect();
  }, []);
  const open = sel >= 0;
  const pick = (i) => { setSel(i); setShown(i); };
  const back = () => { setSel(-1); setTimeout(() => { const b = stage.current && stage.current.querySelectorAll(".orbit-planet")[shown]; b && b.focus({ preventScroll: true }); }, 30); };
  const GAP = Math.max(32, Math.min(72, dim.vw * 0.04));
  const ow = Math.max(400, Math.min(1040, (dim.vh - 230) / 0.72, dim.w));
  const PMIN = 520;
  const fit = (dim.w - GAP - PMIN) / ow;
  const wide = dim.vw >= 900 && (dim.w - GAP - 400) / 640 >= 0.82;
  const k = wide ? Math.min(0.78, fit) : 1;
  const pw = wide ? Math.min(720, dim.w - ow * k - GAP) : "100%";
  const T = reduce ? "none" : "650ms cubic-bezier(.22,.61,.36,1)";
  const s = SERVICES[shown];
  const panel = (
    <HudFrame padding="clamp(28px,3vw,48px)" style={{ background: "rgba(5,13,15,.72)" }}>
      <div key={shown} style={{ animation: reduce ? "none" : "fadeIn .45s var(--ease-orbit)" }}>
        <div className="flex flex-col items-start gap-3.5">
          <button onClick={back} tabIndex={open ? 0 : -1} className="bg-none bg-transparent [border:0px] py-2 px-0 cursor-pointer font-normal text-[11px] leading-none font-mono tracking-[.14em] text-[#95A3B3] whitespace-nowrap [transition:color_.25s]"
            onMouseEnter={(e) => (e.currentTarget.style.color = "#6FE7F4")} onMouseLeave={(e) => (e.currentTarget.style.color = "#95A3B3")}>← VOLVER A EXPLORAR</button>
          <Eyebrow>{s.tag}</Eyebrow>
        </div>
        <div className="flex flex-col w-full mt-5.5">
          <h3 style={{ ...S.h3, margin: 0, color: "var(--cyan-500)", ...(wide ? { whiteSpace: "nowrap", letterSpacing: "0.03em" } : { textWrap: "balance" }) }}>{s.name}</h3>
          <div aria-hidden="true" className="flex mt-3 h-6">
            <span className="flex-1 h-0.25 bg-[#fff]"></span>
            <svg width="24" height="24" viewBox="0 0 24 24" className="block flex-none -ml-0.25"><path d="M0 0.5H1L24 23.5" stroke="#fff" strokeWidth="1" fill="none" /></svg>
          </div>
        </div>
        <div className="grid mt-1.5">{SERVICES.map((x, i) => <p key={x.id} aria-hidden={i !== shown} className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-mist-100 text-pretty m-0 [grid-area:1/1]" style={{ visibility: i === shown ? "visible" : "hidden" }}>{x.short}</p>)}</div>
        <div className="flex gap-3 mt-7 flex-wrap items-center">
          <Button onClick={() => setModal(true)} tabIndex={open ? 0 : -1}>Ver más</Button>
        </div>
      </div>
    </HudFrame>
  );
  const hint = (
    <p aria-hidden={open && wide} className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-pretty m-0 text-center text-mist-100" style={{ opacity: open && wide ? 0 : 1, transition: reduce ? "none" : "opacity .4s var(--ease-orbit)" }}>{TOUCH ? "Desliza" : "Arrastra"} para girar el sistema. Elige un planeta y descubre cómo podemos impulsar tu negocio.</p>
  );
  return (
    <section id="que-hacemos" data-robot="servicios" style={{ ...S.section, ...(wide ? { minHeight: "100vh", boxSizing: "border-box", display: "flex", alignItems: "center", paddingTop: 96, paddingBottom: 48 } : null) }}>
      <div className="max-w-360 my-0 mx-auto w-full">
        <div data-reveal="">
          <Eyebrow>Qué hacemos</Eyebrow>
          <SectionTitle lines={wide ? ["Servicios en órbita"] : ["Servicios", "en órbita"]} size={44} style={{ marginTop: S.titleGap, ...(wide ? { "--track-orbit": "0.16em" } : null) }} />
        </div>
        <div ref={stage} data-reveal="" className="mt-6">
          {wide ? (
            <>
              <div className="relative" style={{ height: Math.max(ow * 0.72, ph) }}>
                <div className="absolute origin-[left_center]" style={{ top: "50%", marginTop: -ow * 0.36, width: ow, left: open ? 0 : (dim.w - ow) / 2, transform: `scale(${open ? k : 1})`, transition: reduce ? "none" : `left ${T}, transform ${T}` }}>
                  <ServiceOrbit value={sel} onSelect={pick} onBack={back} />
                </div>
                <div ref={pref} data-solid="" aria-hidden={!open} className="absolute" style={{ right: 0, top: "50%", width: pw, transform: `translate(${open ? 0 : 24}px,-50%)`, opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: reduce ? "none" : `opacity ${T}, transform ${T}`, transitionDelay: open && !reduce ? "120ms" : "0ms" }}>{panel}</div>
              </div>
              <div className="mt-7">{hint}</div>
            </>
          ) : (
            <div className="flex flex-col gap-7">
              <div className="w-full max-w-175 my-0 mx-auto"><ServiceOrbit value={sel} onSelect={pick} onBack={back} /></div>
              {open ? <div data-solid="" style={{ animation: reduce ? "none" : "fadeUp .5s var(--ease-orbit)" }}>{panel}</div> : hint}
            </div>
          )}
        </div>
      </div>
      {modal && <ServiceModal service={s} index={shown} onClose={() => setModal(false)} onContact={() => { setModal(false); onContact(); }} />}
    </section>
  );
}

Object.assign(window, { Eyebrow, Hero, Services });

function useInView(ref, threshold = 0.3) {
  const [v, setV] = React.useState(false);
  React.useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setV(true), { threshold });
    ref.current && io.observe(ref.current); return () => io.disconnect();
  }, []);
  return v;
}
function useCount(trigger, key, dur = 1700) {
  const [p, setP] = React.useState(0);
  React.useEffect(() => {
    if (!trigger) return;
    let raf, t0 = performance.now(); setP(0);
    const tick = (n) => { const k = Math.min(1, (n - t0) / dur); setP(1 - Math.pow(1 - k, 3)); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [trigger, key]);
  return p;
}
function useWidth(ref) {
  const [w, setW] = React.useState(1000);
  React.useEffect(() => { const ro = new ResizeObserver(([e]) => { const nw = Math.round(e.contentRect.width); setW((o) => (Math.abs(o - nw) < 2 ? o : nw)); }); ref.current && ro.observe(ref.current); return () => ro.disconnect(); }, []);
  return w;
}

function Constellation({ c, hov, setHov }) {
  const { Icon } = DS();
  const pts = c.shape;
  const d = (c.edges || pts.slice(1).map((_, i) => [i, i + 1])).filter(([a, b]) => pts[a] && pts[b]).map(([a, b]) => `M${pts[a][0] * 10} ${pts[a][1] * 6}L${pts[b][0] * 10} ${pts[b][1] * 6}`).join(" ");
  return (
    <div className="relative w-full aspect-[5/3]">
      <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true">
        <path key={c.id} d={d} fill="none" stroke="var(--cyan-400)" strokeWidth="1" vectorEffect="non-scaling-stroke" pathLength="1" className="[stroke-dasharray:1px] [animation:drawLine_1.6s_var(--ease-orbit)_forwards] opacity-55" />
      </svg>
      {c.stats.map((st, i) => {
        if (!pts[i]) return null;
        const [x, y] = pts[i], on = hov === i;
        return (
          <button key={c.id + i} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(-1)} onFocus={() => setHov(i)} onBlur={() => setHov(-1)} aria-label={st.label}
            className="absolute w-11 h-11 [transform:translate(-50%,-50%)] bg-none bg-transparent [border:0px] p-0 grid place-items-center" style={{ left: x + "%", top: y + "%", animation: `fadeIn .6s ${0.15 + i * 0.12}s both` }}>
            <span className="[transition:transform_.3s_var(--ease-orbit),_color_.2s] leading-[0]" style={{ color: on ? "#fff" : "var(--cyan-400)", filter: `drop-shadow(0 0 ${on ? 14 : 8}px rgba(111,231,244,.9))`, transform: `scale(${on ? 1.4 : 1})` }}>
              <Icon name="star-4pt" size={14} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

function StatGrid({ c, p, hov, setHov, cols = 3 }) {
  const { fmtStat } = window.ORBITA;
  const line = "1px solid rgba(139,160,178,.22)";
  return (
    <div data-avoid="" className="grid" style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))`, borderTop: line }}>
      {c.stats.map((st, i) => {
        const on = hov === i, first = i % cols === 0;
        return (
          <div key={c.id + i} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(-1)}
            className="min-w-0 [transition:background_.2s]" style={{ padding: cols < 3 ? `14px 8px 14px ${first ? 0 : 12}px` : `18px 16px 18px ${first ? 0 : 18}px`, borderBottom: line, borderLeft: first ? "none" : line, background: on ? "rgba(111,231,244,.06)" : "none", animation: `fadeUp .5s ${0.1 + i * 0.06}s both` }}>
            <div className="font-bold text-[clamp(22px,2.3vw,34px)] leading-none font-mono truncate [transition:color_.2s]" style={{ color: on ? "var(--cyan-300)" : "#fff" }}>{fmtStat(st, st.value * p)}</div>
            <div className="mt-2.5 font-light text-[15px] leading-[1.35] font-display tracking-[.06em] text-pretty" style={{ color: on ? "var(--cyan-400)" : "var(--mist-100)" }}>{st.label}</div>
            {st.sub && <div className="mt-1.5 font-normal text-[11px] leading-[1.45] font-mono tracking-[.06em] uppercase text-pretty" style={{ color: "var(--slate-300, #BBC0C5)" }}>{st.sub}</div>}
          </div>
        );
      })}
    </div>
  );
}

function CasePanel({ c, p, hov, setHov, split, cols, live }) {
  return (
    <div aria-hidden={!live} className="[grid-area:1_/_1] min-w-0" style={{ visibility: live ? "visible" : "hidden", pointerEvents: live ? "auto" : "none" }}>
      <div key={live ? c.id : undefined} style={{ animation: live ? "fadeUp .5s var(--ease-orbit)" : "none" }}>
        <div className="flex justify-between items-center gap-4 min-h-10">
          <div className="font-normal text-[11px] leading-none font-mono tracking-[.18em] text-cyan-400 uppercase">{c.period}</div>
          <div className="w-40 max-w-[50%] h-13 flex-none flex items-center justify-end">{c.logo && <img src={`assets/clients/${c.logo}.webp`} alt="" className="max-h-13 max-w-full w-auto h-auto object-contain opacity-90" />}</div>
        </div>
        <div className="mt-1 grid items-center" style={{ gridTemplateColumns: split ? "minmax(0,1.15fr) minmax(0,1fr)" : "minmax(0,1fr)", gap: split ? "0 clamp(24px,3vw,56px)" : 20 }}>
          <div className="min-w-0">
            <h3 className="font-light text-[clamp(24px,2.2vw,34px)] leading-[1.15] font-display tracking-(--track-orbit) m-0 text-balance">{c.name}</h3>
            <p className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-mist-100 text-pretty mt-5.5 mx-0 mb-0 max-w-155 text-left [word-spacing:normal]">{c.intro}</p>
          </div>
          <div className="min-w-0 w-full py-0 px-3.5" style={{ maxWidth: split ? 420 : 240, justifySelf: split ? "end" : "center" }}>{live ? <Constellation c={c} hov={hov} setHov={setHov} /> : <div className="aspect-[5/3]" />}</div>
        </div>
      </div>
      <div key={live ? c.id + "b" : undefined} style={{ marginTop: split ? 32 : 28 }}>
        <StatGrid c={c} p={live ? p : 1} hov={live ? hov : -1} setHov={live ? setHov : () => {}} cols={cols} />
      </div>
    </div>
  );
}

function Cases() {
  const { CASES } = window.ORBITA;
  const { SectionTitle, HudFrame } = DS();
  const ref = React.useRef(null), stage = React.useRef(null);
  const seen = useInView(ref, 0.25);
  const [sel, setSel] = React.useState(0);
  const [hov, setHov] = React.useState(-1);
  const [lh, setLh] = React.useState(-1);
  React.useEffect(() => {
    const on = (e) => {
      const ci = e.detail && e.detail.ci; if (ci == null) return;
      setSel(ci); setHov(-1);
      const el = document.getElementById("portafolio");
      el && window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
    };
    window.addEventListener("orbita:case", on);
    return () => window.removeEventListener("orbita:case", on);
  }, []);
  const p = useCount(seen, sel);
  const w = useWidth(stage);
  const [vw, setVw] = React.useState(window.innerWidth);
  React.useEffect(() => { const f = () => setVw(window.innerWidth); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const wide = vw >= 980;
  const split = w >= 640;
  const cols = w >= 560 ? 3 : 2;
  const sep = "1px solid rgba(139,160,178,.24)";
  return (
    <section id="portafolio" ref={ref} data-robot="casos" className="relative py-[clamp(64px,8vh,104px)] px-[clamp(20px,5vw,96px)]">
      <div className="max-w-360 my-0 mx-auto">
        <div data-reveal="" className="flex justify-between items-end gap-6 flex-wrap">
          <div><Eyebrow>Portafolio</Eyebrow><SectionTitle lines={["Casos", "de éxito"]} size={44} style={{ marginTop: S.titleGap }} /></div>
          <p className="font-light text-[clamp(16px,1.25vw,19px)] leading-[1.6] font-display text-mist-100 text-pretty m-0 max-w-105">Conoce los clientes que alcanzaron las estrellas con nosotros.</p>
        </div>
        <div data-solid="" data-avoid="" role="tablist" aria-label="Casos de éxito"
          style={wide
            ? { marginTop: S.afterHead, display: "grid", gridTemplateColumns: `repeat(${CASES.length},minmax(0,1fr))`, borderTop: sep, borderBottom: sep }
            : { marginTop: S.afterHead, display: "flex", overflowX: "auto", scrollbarWidth: "none", borderTop: sep, borderBottom: sep }}>
          {CASES.map((x, i) => {
            const on = i === sel, hv = lh === i && !on;
            return (
              <button key={x.id} role="tab" aria-selected={on} onClick={() => { setSel(i); setHov(-1); }} onMouseEnter={() => setLh(i)} onMouseLeave={() => setLh(-1)}
                className="min-w-0 h-16 flex items-center justify-center text-center [transition:background_.2s,_color_.2s]" style={{ flex: wide ? "none" : "0 0 auto", padding: wide ? "0 clamp(8px,1vw,16px)" : "0 18px", border: 0, borderLeft: i ? sep : "none", background: on ? "var(--cyan-400)" : hv ? "rgba(111,231,244,.08)" : "none", color: on ? "#050D0F" : "#fff" }}>
                <span style={{ font: `${on ? 500 : 300} clamp(13px,1vw,15px)/1.25 var(--font-display)`, letterSpacing: ".06em", ...(wide ? { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", textWrap: "balance" } : { whiteSpace: "nowrap" }) }}>{x.short}</span>
              </button>
            );
          })}
        </div>
        <div ref={stage} data-reveal="" className="mt-5 min-w-0">
          <HudFrame padding="clamp(20px,2.4vw,36px)" style={{ background: "rgba(5,13,15,.72)" }}>
            <div role="tabpanel" className="grid">
              {CASES.map((x, i) => <CasePanel key={x.id} c={x} p={p} hov={hov} setHov={setHov} split={split} cols={cols} live={i === sel} />)}
            </div>
          </HudFrame>
        </div>
      </div>
    </section>
  );
}

function Approach() {
  const { APPROACH, PHASES, TECH, METRICS } = window.ORBITA;
  const { SectionTitle, HudFrame, Icon } = DS();
  const track = React.useRef(null), path = React.useRef(null);
  const [prog, setProg] = React.useState(0);
  const [L, setL] = React.useState(1);
  const [more, setMore] = React.useState(false);
  React.useEffect(() => {
    if (path.current) { const tl = path.current.getTotalLength(); setL(Number.isFinite(tl) ? tl : 0); }
    const on = () => {
      const r = track.current.getBoundingClientRect(), vh = window.innerHeight;
      const span = r.height - vh, p = span > 0 ? -r.top / span : 0;
      setProg(Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0);
    };
    on(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  const [sp, setSp] = React.useState(0), [tk, setTk] = React.useState(0);
  const tgt = React.useRef(0); tgt.current = prog;
  React.useEffect(() => {
    let raf, cur = tgt.current, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(64, now - last); last = now;
      cur += (tgt.current - cur) * (1 - Math.exp(-dt / 260));
      if (Math.abs(tgt.current - cur) < 0.0002) cur = tgt.current;
      setSp(cur); setTk(now / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const F = [0.04, 0.27, 0.5, 0.73, 0.96];
  const f = F[0] + (F[4] - F[0]) * sp;
  const active = Math.min(4, Math.floor(prog * 5));
  React.useEffect(() => setMore(false), [active]);
  const LBL = [{ x: 0, y1: -54, y2: -32, a: "start" }, { x: 0, y1: -54, y2: -32, a: "middle" }, { x: 0, y1: 50, y2: 72, a: "middle" }, { x: 0, y1: -54, y2: -32, a: "middle" }, { x: -34, y1: 4, y2: 28, a: "end" }];
  const pt = (fr) => { const v = L * fr; return path.current && Number.isFinite(v) ? path.current.getPointAtLength(Math.max(0, v)) : { x: 0, y: 0 }; };
  const probe = pt(f);
  const ph = PHASES[active];
  return (
    <section id="enfoque" data-robot="enfoque" className="relative">
      <div className="max-w-360 my-0 mx-auto pt-[clamp(56px,8vh,104px)] px-[clamp(20px,5vw,96px)] pb-0">
        <div data-reveal=""><Eyebrow>Enfoque</Eyebrow><SectionTitle lines={["Enfoque y", "metodología"]} size={44} style={{ marginTop: S.titleGap }} /></div>
        <blockquote data-reveal="" className="font-light text-[clamp(16px,1.25vw,19px)] leading-[1.6] font-display text-mist-100 text-pretty mt-6 mx-0 mb-0 max-w-160">{APPROACH}</blockquote>
      </div>
      <Clients />
      <div ref={track} className="h-[320vh] relative">
        <div className="sticky top-0 flex items-start py-[clamp(96px,12vh,140px)] px-[clamp(20px,5vw,96px)] box-border">
          <div className="max-w-360 w-full my-0 mx-auto grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-y-4 gap-x-[clamp(24px,4vw,72px)] items-center">
            <div className="min-w-0">
              <svg viewBox="0 0 1000 560" className="w-full max-h-[calc(100vh_-_220px)] block overflow-visible" aria-hidden="true">
                <ellipse cx="520" cy="380" rx="470" ry="250" transform="rotate(-14 520 380)" fill="none" stroke="var(--slate-500)" strokeWidth=".8" strokeDasharray="3 7" opacity=".45" />
                <path ref={path} d="M 60 470 C 260 430, 330 140, 520 200 S 820 290, 950 90" fill="none" stroke="var(--slate-500)" strokeWidth="1" strokeDasharray="4 6" />
                <path d="M 60 470 C 260 430, 330 140, 520 200 S 820 290, 950 90" fill="none" stroke="var(--cyan-400)" strokeWidth="2" className="[filter:drop-shadow(0_0_6px_rgba(111,231,244,.8))]" style={{ strokeDasharray: L, strokeDashoffset: L * (1 - f) }} />
                {F.map((fr, i) => { const q = pt(fr); const on = i <= active; return (
                  <g key={i} transform={`translate(${q.x} ${q.y})`}>
                    <circle r={i === active ? 22 : 14} fill="none" stroke={on ? "var(--cyan-400)" : "var(--slate-500)"} strokeWidth="1" opacity={on ? 1 : 0.6} className="[transition:r_.4s]" />
                    <circle r="5" fill={on ? "var(--cyan-300)" : "var(--slate-500)"} />
                    
                    <text x={LBL[i].x} y={LBL[i].y2} textAnchor={LBL[i].a} className="font-light text-[19px] leading-[normal] font-display tracking-[.12em]" style={{ fill: on ? "#fff" : "var(--slate-400)" }}>{PHASES[i].name}</text>
                  </g>
                ); })}
                <g transform={`translate(${probe.x} ${probe.y}) rotate(${(tk * 9) % 360}) scale(${1 + Math.sin(tk * 1.6) * 0.06})`} className="[filter:drop-shadow(0_0_10px_rgba(111,231,244,1))]">
                  <path d="M0 -20 Q2.6 -2.6 20 0 Q2.6 2.6 0 20 Q-2.6 2.6 -20 0 Q-2.6 -2.6 0 -20Z" fill="#fff" />
                </g>
              </svg>
              <div className="h-0.5 bg-[rgba(139,160,178,.25)] mt-4.5 relative"><i className="absolute bg-cyan-400" style={{ left: 0, top: 0, bottom: 0, width: prog * 100 + "%" }} /></div>
              <div className="flex justify-between font-normal text-[10px] leading-none font-mono tracking-[.14em] text-slate-400 mt-2"><span>TRAYECTORIA</span><span>{Math.round(prog * 100)}%</span></div>
            </div>
            <div data-solid="">
              <HudFrame key={active} padding="clamp(28px,3vw,48px)" style={{ background: "rgba(5,13,15,.72)", animation: "fadeUp .5s var(--ease-orbit)" }}>
                <Eyebrow>{ph.eyebrow}</Eyebrow>
                <h3 className="font-light text-[clamp(24px,2.2vw,34px)] leading-[1.15] font-display tracking-(--track-orbit) mt-5.5 mx-0 mb-0 text-cyan-500">{ph.name}</h3>
                <p className="font-light text-[clamp(16px,1.25vw,19px)] leading-[1.6] font-display text-mist-100 max-w-150 text-pretty mt-4 mx-0 mb-0">{ph.intro}</p>
                {more && <p className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-mist-100 text-pretty mt-4 mx-0 mb-0 [animation:fadeUp_.4s_var(--ease-orbit)]">{ph.text}</p>}
                <button type="button" onClick={() => setMore(m => !m)} className="mt-5.5 bg-none bg-transparent [border:0px] p-0 cursor-pointer text-cyan-500 font-normal text-[13px] leading-none font-mono tracking-[.14em] uppercase flex items-center gap-2">{more ? "Ver menos" : "Ver más"} <span aria-hidden="true">{more ? "↖" : "↘"}</span></button>
              </HudFrame>
            </div>
          </div>
        </div>
      </div>
      <div data-solid="" className="relative overflow-hidden py-[clamp(72px,8vw,140px)] px-0 mb-[clamp(56px,6vw,96px)] bg-[#050D0F]">
        {TECH_BG && <img src={TECH_BG} alt="" aria-hidden="true" draggable="false" className="absolute inset-0 w-full h-full object-cover [object-position:100%_50%] opacity-40 pointer-events-none" />}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none [background:linear-gradient(90deg,_rgba(5,13,15,.92)_0%,_rgba(5,13,15,.55)_45%,_rgba(5,13,15,.75)_100%),_linear-gradient(180deg,_#050D0F_0%,_rgba(5,13,15,0)_22%,_rgba(5,13,15,0)_78%,_#050D0F_100%)]"></div>
        <div className="max-w-360 my-0 mx-auto py-0 px-[clamp(20px,5vw,96px)] relative"><TechBlock /></div>
      </div>
      <div className="max-w-360 my-0 mx-auto py-0 px-[clamp(20px,5vw,96px)] flex flex-col gap-[clamp(56px,6vw,96px)]">
        <MetricsBlock />
      </div>
    </section>
  );
}

const TECH_ROWS = [
  ["Medición", "Herramientas de medición que aseguran que cada interacción quede registrada correctamente, y análisis de comportamiento para entender cómo los usuarios navegan en el sitio."],
  ["CRM", "Conecta la pauta digital con la gestión comercial, evitando que se pierda algún lead en el camino y permitiendo una mayor trazabilidad de los resultados."],
  ["Automatización", "Automatizaciones y herramientas que agilizan la gestión de nuestras plataformas publicitarias."],
  ["Inteligencia artificial", "Integrada de forma transversal para ganar velocidad y precisión en cada etapa."],
];
const ED_RULE = "1px solid rgba(149,163,179,.22)";

function EdDetail({ full }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="bg-none bg-transparent py-1.5 px-0 whitespace-nowrap cursor-pointer font-normal text-[11px] leading-none font-mono tracking-[.14em] text-[#BBC0C5] [transition:color_.25s]" style={{ border: 0, borderBottom: "1px solid rgba(111,231,244,.45)" }}
        onMouseEnter={(e) => (e.currentTarget.style.color = "#6FE7F4")} onMouseLeave={(e) => (e.currentTarget.style.color = "#BBC0C5")}>{open ? "OCULTAR DETALLE" : "VER DETALLE ↘"}</button>
      {open && <p className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-mist-100 text-pretty mt-4 mx-0 mb-0 max-w-140 [animation:fadeIn_.4s_var(--ease-orbit)]">{full}</p>}
    </div>
  );
}

function EdRows({ rows, idp }) {
  const [open, setOpen] = React.useState(-1);
  return (
    <ul className="list-none m-0 p-0 [border-bottom:1px_solid_rgba(149,163,179,.22)]">
      {rows.map(([name, body], i) => {
        const on = open === i;
        return (
          <li key={name} className="[border-top:1px_solid_rgba(149,163,179,.22)]">
            <button onClick={() => setOpen(on ? -1 : i)} aria-expanded={on} aria-controls={idp + i} className="ed-row w-full grid grid-cols-[minmax(0,1fr)_20px] items-center gap-4 py-5.5 px-0 bg-none bg-transparent [border:0px] cursor-pointer text-left text-[#fff]"
              >
              <span className="font-light text-[clamp(18px,1.4vw,22px)] leading-[1.2] font-display tracking-(--track-orbit) [transition:color_.3s]" style={{ color: on ? "var(--cyan-300)" : "#fff" }}>{name}</span>
              <span aria-hidden="true" className="relative w-3 h-3 [justify-self:end]">
                <span className="absolute h-0.25 bg-cyan-400" style={{ left: 0, right: 0, top: 5.5 }}></span>
                <span className="absolute w-0.25 bg-cyan-400 [transition:transform_.3s_var(--ease-orbit)]" style={{ top: 0, bottom: 0, left: 5.5, transform: on ? "scaleY(0)" : "none" }}></span>
              </span>
            </button>
            <div id={idp + i} role="region" className="grid [transition:grid-template-rows_.4s_var(--ease-orbit)]" style={{ gridTemplateRows: on ? "1fr" : "0fr" }}>
              <div className="overflow-hidden">
                <div className="mt-0 mx-0 mb-6 max-w-130 [transition:opacity_.35s_var(--ease-orbit)]" style={{ opacity: on ? 1 : 0 }}>{body}</div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function EdBlock({ eyebrow, title, full, rows, idp }) {
  return (
    <div data-reveal="" data-solid="" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-y-8 gap-x-[clamp(40px,6vw,120px)] [align-items:start]">
      <div className="flex flex-col gap-5.5">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h3 className="m-0 font-light text-[clamp(28px,2.6vw,42px)] leading-[1.2] font-display tracking-[.03em] text-[#fff] text-balance">{title}</h3>
        {full && <EdDetail full={full} />}
      </div>
      <EdRows rows={rows} idp={idp} />
    </div>
  );
}

const TECH_BG = "assets/imagery/tech-orbitas.webp";
function TechBlock({ full }) {
  const rows = TECH_ROWS.map(([n, t]) => [n, <p className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-pretty m-0 text-[#BBC0C5]">{t}</p>]);
  return <EdBlock eyebrow="Tecnologías" title="Tecnología que conecta tu estrategia." full={full} rows={rows} idp="tech-" />;
}

const MF_RINGS = [[64, 288, 50, 1], [138, 240, 44, .85], [212, 196, 38, .8], [292, 148, 32, .5], [366, 110, 26, .55], [438, 70, 19, .9]];
const MF_CX = 300, MF_W = 600, MF_H = 500;
const MF_ZONES = [
  { title: "Desempeño de campañas", rings: [0, 1, 2], y: 64, text: "Evaluamos el comportamiento de tus campañas, sus costos y la eficiencia de la inversión.", items: [["Alcance", "Usuarios impactados por los anuncios."], ["Frecuencia", "Veces que se impactó a un usuario con los anuncios."], ["Impresiones", "Veces que se muestra el anuncio."], ["Clics", "Clics en el anuncio."], ["CTR", "% de clics respecto al volumen de impresiones."], ["Conversiones", "Leads, ventas, reservas, descargas de app."], ["Tasa de Conversión", "% de ventas respecto al volumen de clics."], ["CPC", "Costo por clic."], ["CPM", "Costo por mil impresiones."], ["CPA", "Costo por adquisición (Conversión)."]] },
  { title: "Resultados comerciales", rings: [3, 4, 5], y: 330, text: "Medimos los indicadores de tu negocio, como la tasa de cierre de los leads generados.", items: [["CAC", "Costo por adquisición de cliente."], ["Ticket promedio", "Valor medio de la venta."], ["Tasa de recompra", "% de recompra por cliente."], ["MQL", "Leads mínimamente calificados."], ["SQL", "Leads con intención de compra."], ["Tasa de conversión Leads", "% de conversión por lead."], ["Tiempo de respuesta", "Tiempo promedio de contacto por lead."], ["Touchpoints", "Puntos de contacto con prospectos."], ["Tasa de abandono", "% de abandono de compra o recompra."], ["ROAS", "Retorno de inversión publicitaria."], ["Tasa de cierre", "% de ventas por producto o servicio."], ["Porcentaje de No Show", "% de citas realizadas sobre las agendadas."]] },
];
const mfZoneOf = (i) => (i < 3 ? 0 : 1);
const MF_FLOOR = { "Alcance": 0, "Frecuencia": 0, "Impresiones": 0, "Clics": 1, "CTR": 1, "CPC": 1, "CPM": 0, "Conversiones": 2, "Tasa de Conversión": 2, "CPA": 2, "MQL": 3, "Tiempo de respuesta": 3, "Touchpoints": 3, "SQL": 4, "Tasa de conversión Leads": 4, "Tasa de cierre": 4, "Porcentaje de No Show": 4, "Tasa de abandono": 5, "Ticket promedio": 5, "Tasa de recompra": 5, "ROAS": 5 };
function MetricsFunnel({ seen, floor, onFloor, onHover, svgRef }) {
  const T0 = 0.2, STEP = 0.18;
  const tr = "opacity .45s var(--ease-orbit), stroke .45s var(--ease-orbit)";
  return (
    <svg ref={svgRef} viewBox={`0 0 ${MF_W} ${MF_H}`} className="block w-full h-auto overflow-visible" onMouseLeave={() => onHover(-1)}>
      <defs><filter id="mfBlur" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="3.5" /></filter></defs>
      {MF_RINGS.map(([cy, rx, ry, op], i) => {
        const on = floor === i, dim = floor >= 0 && !on, d = T0 + i * STEP;
        const enter = { opacity: seen ? 1 : 0, transform: seen ? "none" : "translateY(-10px) scale(.94)", transformBox: "fill-box", transformOrigin: "center", transition: `opacity 1.1s ease ${d}s, transform 1.4s var(--ease-orbit) ${d}s` };
        return (
          <g key={i} style={enter}>
            <ellipse cx={MF_CX} cy={cy} rx={rx} ry={ry} fill="none" stroke="var(--cyan-400)" strokeWidth="5" filter="url(#mfBlur)" style={{ opacity: on ? 0.45 : dim ? 0.03 : 0.1, transition: tr }} />
            <ellipse cx={MF_CX} cy={cy} rx={rx} ry={ry} fill="none" stroke={on ? "var(--cyan-300)" : "var(--cyan-400)"} strokeWidth={on ? 1.9 : 1.2} vectorEffect="non-scaling-stroke" style={{ opacity: on ? 1 : dim ? 0.28 : 0.42 + op * 0.2, transition: tr + ", stroke-width .45s" }} />
          </g>
        );
      })}
      {MF_RINGS.map(([cy, rx, ry], i) => {
        const top = i === 0 ? cy - ry - 16 : (MF_RINGS[i - 1][0] + cy) / 2;
        const bot = i === MF_RINGS.length - 1 ? cy + ry + 16 : (cy + MF_RINGS[i + 1][0]) / 2;
        return <rect key={"h" + i} x={MF_CX - rx - 14} y={top} width={(rx + 14) * 2} height={bot - top} fill="transparent" role="button" tabIndex={0} aria-label={"Piso " + (i + 1) + " del embudo"} aria-pressed={floor === i}
          className="cursor-pointer outline-none" data-sound="" onMouseEnter={(e) => { if (e.nativeEvent.pointerType !== "touch") onHover(i); }} onClick={() => onFloor(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onFloor(i); } }} />;
      })}
    </svg>
  );
}

function MetricsZone({ z, open, floor, onToggle, style, cols = 3 }) {
  const zn = MF_ZONES[z];
  const lit = floor >= 0 && zn.rings.includes(floor);
  return (
    <li style={{ borderTop: ED_RULE, ...style }}>
      <button onClick={onToggle} aria-expanded={open} aria-controls={"mf-z" + z} className="ed-row w-full grid grid-cols-[minmax(0,1fr)_20px] items-center gap-4 py-5.5 px-0 bg-none bg-transparent [border:0px] cursor-pointer text-left text-[#fff]" data-sound=""
        >
        <span className="font-light text-[clamp(18px,1.4vw,22px)] leading-[1.2] font-display tracking-(--track-orbit) [transition:color_.3s]" style={{ color: lit ? "var(--cyan-300)" : "#fff" }}>{zn.title}</span>
        <span aria-hidden="true" className="relative w-3 h-3 [justify-self:end]">
          <span className="absolute h-0.25 bg-cyan-400" style={{ left: 0, right: 0, top: 5.5 }}></span>
          <span className="absolute w-0.25 bg-cyan-400 [transition:transform_.3s_var(--ease-orbit)]" style={{ top: 0, bottom: 0, left: 5.5, transform: open ? "scaleY(0)" : "none" }}></span>
        </span>
      </button>
      <div id={"mf-z" + z} role="region" className="grid [transition:grid-template-rows_.4s_var(--ease-orbit)]" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
        <div className="overflow-hidden">
          <div className="mt-0 mx-0 mb-7 flex flex-col gap-6 [transition:opacity_.35s_var(--ease-orbit)]" style={{ opacity: open ? 1 : 0 }}>
            <p className="text-pretty m-0 text-[#BBC0C5] max-w-140" style={{ font: "500 clamp(15px,1.05vw,16.5px)/1.7 var(--font-body)", fontWeight: 400 }}>{zn.text}</p>
            {zn.items && <div className="grid gap-y-7 gap-x-[clamp(24px,3vw,48px)]" style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))` }}>
              {(lit ? [...zn.items.filter(([t]) => MF_FLOOR[t] === floor), ...zn.items.filter(([t]) => MF_FLOOR[t] !== floor)] : zn.items).map(([t, d]) => { const hi = floor >= 0 && MF_FLOOR[t] === floor, lo = floor >= 0 && !hi; return <div key={t} className="flex flex-col gap-1.5 min-w-0 [transition:opacity_.45s_var(--ease-orbit),_filter_.45s]" style={{ opacity: lo ? 0.18 : 1, filter: lo ? "saturate(0)" : "none" }}>
                <span className="[transition:color_.3s,_text-shadow_.3s]" style={{ font: `${hi ? 600 : 500} clamp(15px,1.1vw,17px)/1.3 var(--font-display)`, color: lo ? "var(--slate-400)" : "var(--cyan-300)", textShadow: hi ? "0 0 14px rgba(111,231,244,.45)" : "none" }}>{t}</span>
                <span className="font-normal text-[clamp(13px,.9vw,14px)] leading-[1.45] font-body text-pretty [transition:color_.3s]" style={{ color: hi ? "var(--mist-100)" : "#BBC0C5" }}>{d}</span>
              </div>; })}
            </div>}
          </div>
        </div>
      </div>
    </li>
  );
}

function MetricsBlock() {
  const box = React.useRef(null);
  const [seen, setSeen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const [hover, setHover] = React.useState(-1);
  const [pin, setPin] = React.useState(-1);
  const svgRef = React.useRef(null);
  const floor = hover >= 0 ? hover : pin;
  React.useEffect(() => {
    if (pin < 0) return;
    const off = (e) => { if (svgRef.current && !svgRef.current.contains(e.target) && !(box.current && box.current.querySelector("ul") && box.current.querySelector("ul").contains(e.target))) setPin(-1); };
    document.addEventListener("pointerdown", off); return () => document.removeEventListener("pointerdown", off);
  }, [pin]);
  const tapFloor = (i) => { setHover(-1); setPin((p) => (p === i ? -1 : i)); };
  const [vw, setVw] = React.useState(() => window.innerWidth);
  React.useEffect(() => { const r = () => setVw(window.innerWidth); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  React.useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const toggle = (z) => { setPin(-1); setActive((a) => (a === z ? -1 : z)); };
  const fade = (d) => ({ opacity: seen ? 1 : 0, transition: `opacity 1s ease ${d}s` });
  const openZ = pin >= 0 ? mfZoneOf(pin) : active;
  const zone = (z, style) => <MetricsZone key={z} z={z} open={openZ === z} floor={floor} onToggle={() => toggle(z)} style={style} cols={vw < 420 ? 2 : 3} />;
  return (
    <div ref={box} data-solid="" className="flex flex-col gap-[clamp(40px,4.5vw,72px)]">
      <div data-reveal="" className="flex flex-col gap-5.5 max-w-215">
        <Eyebrow>Métricas</Eyebrow>
        <h3 className="m-0 font-light text-[clamp(28px,2.6vw,42px)] leading-[1.2] font-display tracking-[.03em] text-[#fff] text-balance">Medimos lo que mueve tu negocio.</h3>
        <p className="font-light text-[clamp(16px,1.25vw,19px)] leading-[1.6] font-display text-pretty m-0 text-mist-100 max-w-140">Conectamos el desempeño de tus campañas con los resultados de tu negocio.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-y-8 gap-x-[clamp(40px,6vw,120px)] [align-items:start]">
        <div className="w-full max-w-110 justify-self-center pt-2.5">
          <MetricsFunnel seen={seen} floor={floor} onFloor={tapFloor} onHover={setHover} svgRef={svgRef} />
        </div>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, borderBottom: ED_RULE, ...fade(1.6) }}>
          {zone(0)}
          {zone(1)}
        </ul>
      </div>
    </div>
  );
}

Object.assign(window, { Cases, Approach });

const { CLIENTS } = ORBITA;
const CL_CELL = 96, CL_GAP = 60;
const CL_ROWS = [CLIENTS];
const CL_SPEED = [26];
function Clients() {
  const { SectionTitle } = DS();
  const box = React.useRef(null);
  const tracks = [React.useRef(null)];
  const hoverRef = React.useRef(false);
  const [wide, setWide] = React.useState(() => window.innerWidth >= 760);
  const [shown, setShown] = React.useState(false);
  const [hover, setHover] = React.useState("");
  React.useEffect(() => { const r = () => setWide(window.innerWidth >= 760); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  React.useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st = CL_ROWS.map(() => ({ off: 0, v: 0 }));
    let raf = 0, last = 0, vis = false;
    const tick = (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      tracks.forEach((r, k) => {
        const el = r.current; if (!el) return;
        const setW = el.scrollWidth / 3, s = st[k];
        const target = reduce ? 0 : CL_SPEED[k] * (hoverRef.current ? 0.12 : 1);
        s.v += (target - s.v) * Math.min(1, dt * 2.5);
        s.off -= s.v * dt;
        if (setW && s.off <= -setW) s.off += setW;
        el.style.transform = "translate3d(" + s.off.toFixed(2) + "px,0,0)";
      });
      raf = vis ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver((es) => {
      vis = es.some((e) => e.isIntersecting);
      if (vis) { setShown(true); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
    }, { threshold: 0.15 });
    box.current && io.observe(box.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  const ease = "var(--ease-orbit, cubic-bezier(.22,.61,.36,1))";
  const corner = (pos, show) => {
    const st = { position: "absolute", width: 10, height: 10, borderColor: "var(--cyan-400, #6FE7F4)", borderStyle: "solid", borderWidth: 0, opacity: show ? 1 : 0, transition: "opacity .3s " + ease, pointerEvents: "none" };
    if (pos[0] === "t") { st.top = 0; st.borderTopWidth = 1.5; } else { st.bottom = 0; st.borderBottomWidth = 1.5; }
    if (pos[1] === "l") { st.left = 0; st.borderLeftWidth = 1.5; } else { st.right = 0; st.borderRightWidth = 1.5; }
    return <span key={pos} aria-hidden="true" style={st} />;
  };
  const cellW = wide ? 220 : 150, cellH = wide ? CL_CELL : 72, k = wide ? 1.12 : 0.78;
  const mask = "linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%)";
  return (
    <section id="clientes" data-robot="clientes" className="relative" style={{ padding: "clamp(64px,8vh,104px) clamp(20px,5vw,96px)", paddingBottom: "clamp(48px,6vw,96px)" }}>
      <div className="max-w-360 my-0 mx-auto">
        <div data-reveal="" className="flex flex-col items-center text-center">
          <Eyebrow>Clientes</Eyebrow>
          <SectionTitle lines={["Confiaron en", "nuestro viaje"]} size={44} arrow="down-right" style={{ marginTop: 22 }} />
        </div>
        <div data-solid="" className="mt-[clamp(28px,3vw,44px)]">
          <div ref={box} onMouseEnter={() => { hoverRef.current = true; }} onMouseLeave={() => { hoverRef.current = false; setHover(""); }}
            className="relative max-w-330 my-0 mx-auto overflow-hidden flex flex-col" style={{ WebkitMaskImage: mask, maskImage: mask, gap: wide ? CL_GAP * 0.6 : 20 }}>
            {CL_ROWS.map((row, r) => (
              <div key={r} ref={tracks[r]} className="flex w-[max-content] [will-change:transform]" style={{ opacity: shown ? (r ? 0.72 : 1) : 0, transition: `opacity 1.4s ${ease} ${r * 0.35}s` }}>
                {[0, 1, 2].flatMap((rep) => row.map(([name, file, w], i) => {
                  const id = r + "-" + rep + "-" + i, lit = hover === id;
                  return (
                    <div key={id} aria-hidden={rep ? "true" : undefined} onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover("")}
                      className="relative flex-none flex items-center justify-center cursor-default" style={{ width: cellW, height: cellH }}>
                      {wide && ["tl", "tr", "bl", "br"].map((p) => corner(p, lit))}
                      <div className="flex" style={{ animation: `clFloat ${(5 + (i % 3) * 1.3).toFixed(1)}s ease-in-out ${(-i * 0.9).toFixed(1)}s infinite` }}>
                        <img src={`assets/clients/${file}`} alt={rep ? "" : name} draggable="false"
                          className="object-contain block" style={{ width: Math.round(w * k * (r ? 0.92 : 1)), maxHeight: cellH * 0.8, opacity: lit ? 1 : 0.8, filter: lit ? "brightness(0) invert(1)" : "none", transition: `opacity .35s ${ease}, filter .35s ${ease}` }} />
                      </div>
                    </div>
                  );
                }))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CommField({ label, name, type = "text", value, onChange, placeholder, multiline, rows = 6, options, inputMode, invalid }) {
  const [focus, setFocus] = React.useState(false);
  const ref = React.useRef(null);
  const id = "cf-" + name;
  const tr = "border-color .35s var(--ease-orbit), box-shadow .35s var(--ease-orbit), background .35s var(--ease-orbit), opacity .35s var(--ease-orbit)";
  const line = focus || invalid ? "var(--cyan-400)" : "rgba(149,163,179,.35)";
  const corner = focus ? "var(--cyan-400)" : "rgba(187,192,197,.55)";
  const glow = focus ? "0 0 8px rgba(111,231,244,.55)" : "none";
  const C = (pos) => {
    const s = { position: "absolute", width: 12, height: 12, borderColor: corner, borderStyle: "solid", borderWidth: 0, transition: tr, boxShadow: "none", filter: focus ? "drop-shadow(0 0 4px rgba(111,231,244,.7))" : "none", pointerEvents: "none" };
    if (pos.includes("t")) { s.top = -1; s.borderTopWidth = 1.5; } else { s.bottom = -1; s.borderBottomWidth = 1.5; }
    if (pos.includes("l")) { s.left = -1; s.borderLeftWidth = 1.5; } else { s.right = -1; s.borderRightWidth = 1.5; }
    return <span key={pos} aria-hidden="true" style={s} />;
  };
  const inputStyle = { display: "block", width: "100%", boxSizing: "border-box", background: "transparent", border: 0, outline: "none", color: "#fff", font: "400 16px/1.5 var(--font-display)", letterSpacing: ".02em", caretColor: "var(--cyan-400)", resize: "none" };
  return (
    <div className="flex flex-col gap-2.5 min-w-0">
      <label htmlFor={id} className="font-medium text-[12px] leading-[1.3] font-body tracking-[.16em] uppercase [transition:color_.35s_var(--ease-orbit)]" style={{ color: focus ? "var(--cyan-300)" : "#BBC0C5" }}>{label}</label>
      <div onClick={() => ref.current && ref.current.focus()} style={{ position: "relative", cursor: "text", background: focus ? "rgba(8,26,24,.55)" : "rgba(6,18,16,.4)", transition: tr,
        ...(multiline
          ? { border: "1px solid " + (focus ? "rgba(111,231,244,.45)" : "rgba(149,163,179,.18)"), boxShadow: focus ? "0 0 14px rgba(111,231,244,.12), inset 0 0 18px rgba(111,231,244,.05)" : "none", padding: "18px 20px" }
          : { borderBottom: "1px solid " + line, boxShadow: glow === "none" ? "none" : "0 1px 0 0 rgba(111,231,244,.25), 0 6px 10px -8px rgba(111,231,244,.55)", padding: "14px 18px 12px" }) }}>
        {multiline ? ["tl", "tr", "bl", "br"].map(C) : ["bl", "br"].map((p) => { const s = C(p); return React.cloneElement(s, { style: { ...s.props.style, height: 8, bottom: -1 } }); })}
        {multiline
          ? <textarea ref={ref} id={id} name={name} rows={rows} value={value} onChange={onChange} placeholder={placeholder} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={{ ...inputStyle, minHeight: rows * 24 }} />
          : options
          ? <>
              <select ref={ref} id={id} name={name} value={value} onChange={onChange} aria-invalid={invalid || undefined} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
                style={{ ...inputStyle, appearance: "none", WebkitAppearance: "none", cursor: "pointer", paddingRight: 28, color: value ? "#fff" : "#8593A1" }}>
                <option value="" disabled className="bg-[#050D0F] text-[#8593A1]">Selecciona</option>
                {options.map((o) => <option key={o} value={o} className="bg-[#050D0F] text-[#fff]">{o}</option>)}
              </select>
              <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8" className="absolute -mt-1 pointer-events-none" style={{ right: 18, top: "50%", color: focus ? "var(--cyan-400)" : "#BBC0C5" }}><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.25" /></svg>
            </>
          : <input inputMode={inputMode} ref={ref} id={id} name={name} type={type} value={value} onChange={onChange} placeholder={placeholder} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={inputStyle} />}
      </div>
    </div>
  );
}

const sendSignal = async (data) => {
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return new Promise((r) => setTimeout(r, 900));
  const res = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ "form-name": "contacto", ...data }).toString() });
  if (!res.ok) throw new Error(res.status);
};

function SignalModal({ open, name, onClose }) {
  const { Button } = DS();
  const box = React.useRef(null), vid = React.useRef(null), main = React.useRef(null);
  const [shown, setShown] = React.useState(false);
  const [narrow, setNarrow] = React.useState(() => window.innerWidth < 760);
  React.useEffect(() => { const r = () => setNarrow(window.innerWidth < 760); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  React.useEffect(() => {
    if (!open) { setShown(false); return; }
    const raf = requestAnimationFrame(() => setShown(true));
    const v = vid.current; if (v) { v.muted = true; v.setAttribute("muted", ""); try { v.currentTime = 0; } catch (e) {} v.play().catch(() => {}); }
    const prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";
    setTimeout(() => main.current && main.current.focus && main.current.focus(), 60);
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !box.current) return;
      const els = [...box.current.querySelectorAll("button,a[href],input,textarea,[tabindex]:not([tabindex='-1'])")].filter((x) => !x.disabled);
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (!box.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("keydown", key); document.documentElement.style.overflow = prevOverflow; };
  }, [open]);
  if (!open) return null;
  const cyan = "var(--cyan-400)";
  const corner = (pos) => {
    const st = { position: "absolute", width: 22, height: 22, borderColor: cyan, borderStyle: "solid", borderWidth: 0, pointerEvents: "none", zIndex: 3 };
    if (pos[0] === "t") { st.top = -1; st.borderTopWidth = 2; } else { st.bottom = -1; st.borderBottomWidth = 2; }
    if (pos[1] === "l") { st.left = -1; st.borderLeftWidth = 2; } else { st.right = -1; st.borderRightWidth = 2; }
    return <span key={pos} aria-hidden="true" style={st} />;
  };
  const first = (name || "").trim().split(/\s+/)[0];
  const node = (
    <div data-solid="" onClick={onClose} className="fixed inset-0 z-2000 grid place-items-center p-[clamp(16px,4vw,48px)] bg-[rgba(3,9,9,.62)] [backdrop-filter:blur(7px)] [-webkit--backdrop-filter:blur(7px)] [transition:opacity_.6s_var(--ease-orbit)] overflow-y-auto" style={{ opacity: shown ? 1 : 0 }}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="signal-title" aria-describedby="signal-desc" onClick={(e) => e.stopPropagation()}
        className="relative bg-[#040D0C] [border:1px_solid_rgba(111,231,244,.22)] [transition:transform_.6s_var(--ease-orbit)] flex-col" style={{ width: narrow ? "min(100%, 520px)" : "min(1120px, 100%, calc((100vh - 64px) * 16 / 9))", transform: shown ? "none" : "translateY(10px)", display: narrow ? "flex" : "block" }}>
        {["tl", "tr", "bl", "br"].map(corner)}
        <div className="relative w-full aspect-video overflow-hidden">
          <video ref={vid} src="assets/video/astronauta.mp4" muted loop playsInline preload="auto" aria-hidden="true" className="absolute inset-0 w-full h-full object-contain block bg-[#040D0C]"></video>
        </div>
        <div style={narrow
          ? { padding: "28px 24px 32px", display: "flex", flexDirection: "column", gap: 16 }
          : { position: "absolute", top: 0, bottom: 0, left: "64%", right: "5%", display: "flex", flexDirection: "column", justifyContent: "center", gap: "clamp(14px,1.4vw,20px)", zIndex: 2 }}>
          <div className="font-normal text-[12px] leading-none font-mono tracking-[.2em]" style={{ color: cyan }}>CONEXIÓN ESTABLECIDA</div>
          <h2 id="signal-title" className="m-0 font-light text-[clamp(26px,2.4vw,38px)] leading-[1.15] font-display tracking-[.02em] text-[#fff] text-balance">
            {first ? <>Señal recibida, <span style={{ color: cyan }}>{first}</span>.</> : "Señal recibida."}
          </h2>
          <p id="signal-desc" className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-pretty m-0 text-mist-100">Gracias por contarnos tu próximo desafío. Nuestro equipo se pondrá en contacto contigo para dar el siguiente paso.</p>
          <div ref={main} tabIndex={-1} className="mt-1.5 outline-none">
            <Button variant="soft" font="body" onClick={onClose} style={{ ...S.btn, whiteSpace: "nowrap" }}>SEGUIR EXPLORANDO</Button>
          </div>
        </div>
        <button onClick={onClose} aria-label="Cerrar" className="absolute z-4 w-11 h-11 grid place-items-center bg-[rgba(4,13,12,.55)] [border:0px] text-[#fff] cursor-pointer font-light text-[26px] leading-none font-display" style={{ top: 10, right: 10 }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#6FE7F4")} onMouseLeave={(e) => (e.currentTarget.style.color = "#fff")}>×</button>
      </div>
    </div>
  );
  return window.ReactDOM && window.ReactDOM.createPortal ? window.ReactDOM.createPortal(node, document.body) : node;
}

function Contact({ onSent }) {
  const { SectionTitle, Button, Icon } = DS();
  const [status, setStatus] = React.useState("idle");
  const [modal, setModal] = React.useState(false);
  const [f, setF] = React.useState({ nombre: "", email: "", empresa: "", foco: "", mensaje: "" });
  const [err, setErr] = React.useState("");
  const again = React.useRef(null);
  const bot = React.useRef(null);
  const submit = async (e) => {
    e && e.preventDefault();
    if (status === "sending") return;
    if (!f.nombre.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) { setErr("Necesitamos tu nombre y un email válido."); return; }
    setErr(""); setStatus("sending");
    try { await sendSignal({ nombre: f.nombre.trim(), email: f.email.trim(), empresa: f.empresa.trim(), foco: f.foco.trim(), mensaje: f.mensaje, "bot-field": bot.current ? bot.current.value : "" }); setStatus("sent"); setModal(true); onSent(); }
    catch (x) { setStatus("idle"); setErr("No pudimos enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo."); }
  };
  const close = () => { setModal(false); setTimeout(() => again.current && again.current.focus(), 30); };
  const reset = () => { setStatus("idle"); setF({ nombre: "", email: "", empresa: "", foco: "", mensaje: "" }); setTimeout(() => { const n = document.getElementById("cf-nombre"); n && n.focus(); }, 30); };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const [one, setOne] = React.useState(() => window.innerWidth < 640);
  React.useEffect(() => { const r = () => setOne(window.innerWidth < 640); window.addEventListener("resize", r); return () => window.removeEventListener("resize", r); }, []);
  const row = { display: "grid", gridTemplateColumns: one ? "minmax(0,1fr)" : "repeat(2,minmax(0,1fr))", gap: "22px 24px" };
  React.useEffect(() => { const h = (e) => { setStatus("idle"); setF((x) => ({ ...x, mensaje: e.detail })); }; window.addEventListener("orbita:prefill", h); return () => window.removeEventListener("orbita:prefill", h); }, []);
  const sending = status === "sending";
  return (
    <section id="hablemos" data-robot="hablemos" className="relative" style={{ padding: "clamp(64px,8vh,104px) clamp(20px,5vw,96px)", paddingTop: "clamp(24px,3vw,48px)", paddingBottom: "clamp(180px,20vw,360px)" }}>
      <div className="max-w-360 my-0 mx-auto grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-y-16 gap-x-[clamp(56px,8vw,160px)] [align-items:start]">
        <div data-reveal="">
          <SectionTitle lines={["Establezcamos", "contacto"]} size={56} style={{ maxWidth: 720 }} />
          <p className="font-light text-[clamp(16px,1.25vw,19px)] leading-[1.6] font-display max-w-150 text-pretty mt-7 mx-0 mb-0 text-[#fff]">Tu próxima gran misión empieza con una señal.</p>
          <div className="mt-7 font-light text-[clamp(14px,1vw,16px)] leading-[1.6] font-display tracking-(--track-meta) text-[#fff]">
            <div>Linkedin</div>
            <a href="https://www.linkedin.com/company/%C3%B3rbitagrowth/" target="_blank" rel="noopener noreferrer" className="text-cyan-300 [text-decoration:none]">Orbita Growth</a>
            <div>Oficina Santiago: San Crescente 452, Las Condes, Santiago.</div>
          </div>
        </div>
        <div data-solid="" data-reveal="">
          {status === "sent" ? (
            <div role="status" className="flex flex-col gap-4 pt-2 [animation:fadeIn_.5s_var(--ease-orbit)]">
              <div className="flex items-center gap-2.5 font-normal text-[12px] leading-none font-mono tracking-[.18em] text-cyan-400">
                <span className="leading-[0]"><Icon name="star-4pt" size={14} /></span>MENSAJE ENVIADO
              </div>
              <p className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-pretty m-0 text-[#BBC0C5]">Te escribiremos a {f.email}.</p>
              <div><button ref={again} onClick={reset} className="bg-none bg-transparent py-1.5 px-0 cursor-pointer text-[#fff] font-normal text-[13px] leading-none font-display tracking-[.1em]" style={{ border: 0, borderBottom: "1px solid rgba(111,231,244,.5)" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#6FE7F4")} onMouseLeave={(e) => (e.currentTarget.style.color = "#fff")}>Enviar otro mensaje</button></div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate aria-busy={sending} className="flex flex-col gap-5.5">
              <input ref={bot} name="bot-field" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
              <div style={row}>
                <CommField label="Nombre" name="nombre" value={f.nombre} onChange={set("nombre")} placeholder="Tu nombre y apellido" />
                <CommField label="Email" name="email" type="email" value={f.email} onChange={set("email")} placeholder="nombre@empresa.cl" />
                <CommField label="Nombre de la empresa" name="empresa" value={f.empresa} onChange={set("empresa")} placeholder="Tu empresa" />
                <CommField label="Productos o servicios foco" name="foco" value={f.foco} onChange={set("foco")} placeholder="¿Qué quieres impulsar?" />
              </div>
              <CommField label="Cuéntanos tu próximo desafío" name="mensaje" multiline rows={3} value={f.mensaje} onChange={set("mensaje")} placeholder="Qué quieres lograr, en qué plazo y con qué recursos cuentas." />
              <div className="flex items-center gap-5 flex-wrap mt-1">
                <Button variant="soft" font="body" onClick={submit} disabled={sending} aria-disabled={sending} style={{ ...S.btn, opacity: sending ? 0.6 : 1, pointerEvents: sending ? "none" : "auto" }}>{sending ? "ENVIANDO…" : "ENVIAR"}</Button>
                {err && <span role="alert" className="font-normal text-[12px] leading-[1.4] font-mono tracking-[.06em] text-cyan-300">{err}</span>}
              </div>
            </form>
          )}
        </div>
      </div>
      <div className="absolute max-w-360 my-0 mx-auto flex justify-end font-light text-[clamp(12px,.85vw,14px)] leading-none font-display tracking-(--track-meta)" style={{ left: GUTTER, right: GUTTER, bottom: "clamp(16px,2vw,28px)", color: "var(--slate-300, #BBC0C5)" }}>Todos los derechos reservados</div>
      <SignalModal open={modal} name={f.nombre} onClose={close} />
    </section>
  );
}

const SURVEY = [
  { q: "¿En qué tipo de industria está tu marca?", free: true },
  { q: "¿Qué quieres mover primero?", o: ["Visibilidad", "Tráfico", "Conversiones", "Seguimiento de leads"] },
  { q: "¿Hoy inviertes en publicidad pagada?", o: ["Todavía no", "Sí, en Meta", "Sí, en Google", "En ambas"] },
  { q: "¿Cómo gestionas tus leads?", o: ["No los gestiono", "Planilla o correo", "CRM sin automatizar", "CRM conectado"] },
];
function recommend(a) {
  if (a[2] === 0) return 0;
  if (a[1] === 3 || a[3] === 1 || a[3] === 2) return 3;
  if (a[1] === 2 || a[2] === 3) return 2;
  return 1;
}

const SKY_MASK = "linear-gradient(180deg, transparent 0, rgba(0,0,0,.03) calc(var(--fade) * .15), rgba(0,0,0,.12) calc(var(--fade) * .3), rgba(0,0,0,.3) calc(var(--fade) * .45), rgba(0,0,0,.55) calc(var(--fade) * .6), rgba(0,0,0,.8) calc(var(--fade) * .78), #000 var(--fade), #000 calc(100% - 48px), transparent 100%)";

function SkyDust() {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current, ctx = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seed = 41; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const stars = []; for (let i = 0; i < 170; i++) stars.push({ x: rnd(), y: rnd() * 0.66, m: rnd() * rnd(), tw: rnd() * 6.28 });
    let W = 0, H = 0, dpr = 1, raf, vis = false, last = 0;
    const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; };
    const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (!vis || document.hidden || now - last < 64) return; last = now;
      const t = reduce ? 0 : now / 1000, fadePx = Math.max(140, Math.min(260, window.innerWidth * 0.135));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#E6F4F5";
      const vTop = H - Math.max(W, 1400) * 9 / 16;
      for (const s of stars) {
        const x = s.x * W, y = vTop + s.y * (H - vTop);
        const ny = (y - vTop) / (H - vTop);
        const k = ss(vTop, vTop + fadePx, y) * (1 - ss(0.3, 0.6, ny));
        if (k <= 0.01 || y < 0) continue;
        ctx.globalAlpha = Math.min(1, 0.35 + s.m * 0.9) * (0.8 + 0.2 * Math.sin(t * 1.3 + s.tw)) * 0.55 * k;
        const r = 0.5 + s.m * 1.1; ctx.fillRect(x - r / 2, y - r / 2, r, r);
      }
      ctx.globalAlpha = 1;
    };
    size(); window.addEventListener("resize", size);
    const io = new IntersectionObserver((es) => es.forEach((e) => { vis = e.isIntersecting; if (vis) size(); })); io.observe(cv);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full block pointer-events-none" />;
}

function Survey() {
  const { HudFrame, Button, SectionTitle, Icon } = DS();
  const { SERVICES } = window.ORBITA;
  const [step, setStep] = React.useState(0);
  const [ans, setAns] = React.useState([]);
  const QS = ans[1] === 3 ? SURVEY : SURVEY.slice(0, 3);
  const done = step >= QS.length;
  const pick = (i) => { const a = ans.slice(0, step); a[step] = i; setAns(a); setTimeout(() => setStep(step + 1), 260); };
  const rec = done ? SERVICES[recommend(ans)] : null;
  const lab = (s, i) => s.free ? ans[i] : s.o[ans[i]];
  const [draft, setDraft] = React.useState("");
  const submitFree = () => { const v = draft.trim(); if (!v) return; const a = ans.slice(0, step); a[step] = v; setAns(a); setStep(step + 1); };
  const toContact = () => {
    const txt = "Encuesta Órbita:\n" + QS.map((s, i) => `· ${s.q} ${lab(s, i)}`).join("\n") + `\nServicio sugerido: ${rec.name}`;
    window.dispatchEvent(new CustomEvent("orbita:prefill", { detail: txt }));
    const el = document.getElementById("hablemos"); el && window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
  };
  const q = QS[Math.min(step, QS.length - 1)];
  return (
    <section id="encuesta" data-robot="encuesta" className="relative pt-0 px-[clamp(20px,5vw,96px)] pb-[clamp(64px,9vh,120px)]">
      <div data-solid="" data-reveal="" className="max-w-275 my-0 mx-auto">
        <HudFrame padding="clamp(28px,3vw,48px)" style={{ background: "transparent" }}>
          <div className="flex justify-between items-end gap-6 flex-wrap">
            <div>
              <Eyebrow>Encuesta</Eyebrow>
            </div>
            <div className="flex gap-2 items-center">
              {QS.map((_, i) => <i key={i} className="w-8.5 h-0.5 [transition:background_.3s]" style={{ background: i < step ? "var(--cyan-400)" : i === step && !done ? "var(--cyan-300)" : "rgba(139,160,178,.3)", opacity: i === step && !done ? 0.6 : 1 }} />)}
            </div>
          </div>
          {!done ? (
            <div key={step} className="mt-[clamp(28px,3vw,44px)] [animation:fadeUp_.45s_var(--ease-orbit)]">
              <div className="font-light text-[clamp(18px,1.4vw,22px)] leading-[1.2] font-display tracking-[.08em]">{q.q}</div>
              {q.free ? (
                <form onSubmit={(e) => { e.preventDefault(); submitFree(); }} className="flex flex-wrap gap-3 mt-6.5 items-stretch">
                  <input ref={(el) => { if (el && step > 0 && document.activeElement !== el) el.focus({ preventScroll: true }); }} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escribe tu industria" aria-label={q.q} className="[flex:1_1_280px] min-w-0 py-4.5 px-4.5 bg-[rgba(111,231,244,.04)] text-mist-100 outline-none font-light text-[16px] leading-[1.3] font-display tracking-[.06em]" style={{ border: "1px solid rgba(139,160,178,.35)", borderRadius: 0 }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = "var(--cyan-400)"; }} onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(139,160,178,.35)"; }} />
                  <button type="submit" disabled={!draft.trim()} className="py-0 px-7 min-h-14 bg-cyan-300 text-space-850 font-medium text-[13px] leading-none font-body tracking-[.18em] [transition:opacity_.2s]" style={{ border: 0, borderRadius: 0, cursor: draft.trim() ? "pointer" : "default", opacity: draft.trim() ? 1 : 0.45 }}>SIGUIENTE ↗</button>
                </form>
              ) : (
              <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-2.5 sm:gap-3 mt-6.5">
                {q.o.map((o, i) => {
                  const on = ans[step] === i;
                  return (
                    <button key={o} onClick={() => pick(i)} className="flex items-center gap-3.5 text-left py-3.5 px-3 sm:py-5 sm:px-4.5 font-light text-[14px] sm:text-[16px] leading-[1.3] font-display tracking-[.06em] [transition:background_.2s,_border-color_.2s]" style={{ background: on ? "var(--cyan-300)" : "rgba(111,231,244,.04)", color: on ? "var(--space-850)" : "var(--mist-100)", border: "1px solid " + (on ? "var(--cyan-300)" : "rgba(139,160,178,.35)"), borderRadius: 0 }}
                      onMouseEnter={(e) => { if (!on) e.currentTarget.style.borderColor = "var(--cyan-400)"; }} onMouseLeave={(e) => { if (!on) e.currentTarget.style.borderColor = "rgba(139,160,178,.35)"; }}>
{o}
                    </button>
                  );
                })}
              </div>
              )}
              {step > 0 && <button onClick={() => setStep(step - 1)} className="mt-5.5 bg-none bg-transparent [border:0px] p-0 font-normal text-[11px] leading-none font-mono tracking-[.14em] text-slate-400">← ANTERIOR</button>}
            </div>
          ) : (
            <div className="mt-[clamp(28px,3vw,44px)] grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-y-7 gap-x-14 items-center [animation:fadeUp_.5s_var(--ease-orbit)]">
              <div>
                <div className="flex items-center gap-2.5 font-normal text-[11px] leading-none font-mono tracking-[.16em] text-cyan-400 whitespace-nowrap"><Icon name="star-4pt" size={12} />TU PUNTO DE PARTIDA</div>
                <div className="font-light text-[clamp(24px,2.2vw,34px)] leading-[1.15] font-display tracking-(--track-orbit) mt-4 text-cyan-500">{rec.name}</div>
                <p className="font-medium text-[clamp(15px,1.05vw,16.5px)] leading-[1.7] font-body text-mist-100 text-pretty mt-4 mx-0 mb-0">{rec.short}</p>
              </div>
              <div className="flex flex-col gap-2.5">
                {QS.map((s, i) => (
                  <div key={i} className="grid grid-cols-[28px_1fr] gap-2 py-2.5 px-0 [border-top:1px_solid_rgba(139,160,178,.2)] font-light text-[14px] leading-[1.4] font-display text-mist-100">
                    <span className="font-normal text-[10px] leading-[1.9] font-mono text-cyan-400">{String(i + 1).padStart(2, "0")}</span>
                    <span><span className="text-slate-400">{s.q}</span> {lab(s, i)}</span>
                  </div>
                ))}
                <div className="flex gap-3.5 items-center flex-wrap mt-3.5">
                  <Button onClick={toContact} style={{ whiteSpace: "nowrap" }}>Enviar con mi mensaje</Button>
                  <Button variant="ghost" size="sm" arrow={false} onClick={() => { setAns([]); setStep(0); }}>Repetir</Button>
                </div>
              </div>
            </div>
          )}
        </HudFrame>
      </div>
    </section>
  );
}

function SiteFooter() {
  const { Logo } = DS();
  const brands = [["Órbita Growth", "../logo/orbita-final-white.webp", "#inicio"], ["bfloow", "bfloow-trim.webp", "https://bfloow.com/"], ["bbrand", "bbrand-w.svg", "https://bbrand.cl/"], ["aeroobrand", "aeroobrand-w.svg", null], ["Bigtoria", "bigtoria-trim.webp", "https://bigtoria.cl/"]];
  const lk = { display: "block", lineHeight: 0, opacity: 0.9, transition: "opacity .25s" };
  const LW = "clamp(90px,8vw,120px)";
  return (
    <footer className="relative z-1 bg-(--surface-footer) min-h-75 flex flex-wrap items-center gap-10 py-12 px-[clamp(20px,5vw,88px)] box-border">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,130px),1fr))] gap-y-8 gap-x-[clamp(16px,3vw,56px)] w-full" style={{ justifyItems: "center", alignItems: "center" }}>
        <a href="https://bgroop.com/" target="_blank" rel="noopener" title="Bgroop" className="flex items-baseline gap-2 text-(--text-primary) whitespace-nowrap [text-decoration:none] [transition:opacity_.25s]" onMouseEnter={(e) => (e.currentTarget.style.opacity = .75)} onMouseLeave={(e) => (e.currentTarget.style.opacity = 1)}><span className="font-normal text-[14px] leading-none font-mono tracking-[.14em] text-slate-400">by:</span><span className="font-medium text-[30px] leading-none font-body tracking-[.02em]">Bgroop</span></a>
        {brands.map(([n, file, url]) => { const img = <img alt={n} src={"assets/holding/" + file} className="max-h-11 h-auto object-contain block" style={{ width: LW }} />; return url ? <a key={n} href={url} {...(url[0] === "#" ? {} : { target: "_blank", rel: "noopener" })} aria-label={n} style={lk} onMouseEnter={(e) => (e.currentTarget.style.opacity = 1)} onMouseLeave={(e) => (e.currentTarget.style.opacity = .9)}>{img}</a> : <span key={n} style={lk}>{img}</span>; })}
      </div>
    </footer>
  );
}

Object.assign(window, { Clients, Contact, Survey });

const { NAV, NAV_IDS } = ORBITA;
const NAV_OF = { hero: -1, servicios: 0, casos: 1, enfoque: 2, clientes: 1, hablemos: 3, encuesta: 3 };

function SoundToggle() {
  const amb = React.useRef(null);
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    window.SonidoBoton && window.SonidoBoton.mute(true);
    if (!window.SpaceAmbience) { const sc = document.createElement("script"); sc.src = "landing/space-ambience.js"; document.head.appendChild(sc); }
    return () => { amb.current && amb.current.stop(); };
  }, []);
  const toggle = () => {
    const SA = window.SpaceAmbience; if (!SA) return;
    if (!amb.current) amb.current = new SA({ volume: 0.5, hum: 0.6, blips: 0.5, blipRate: 0.5 });
    const now = !!amb.current.toggle();
    setOn(now);
    if (window.SonidoBoton) { window.SonidoBoton.mute(!now); if (now) window.SonidoBoton.play(); }
  };
  const ink = "#E6F4F5", dim = "#95A3B3";
  return (
    <button onClick={toggle} aria-pressed={on} aria-label={on ? "Apagar sonido ambiente" : "Encender sonido ambiente"} className="orb-sound fixed h-21 z-51 flex items-center gap-2.25 bg-none bg-transparent [border:0px] py-0 px-1 cursor-pointer font-normal text-[12px] leading-none font-mono tracking-[.14em] whitespace-nowrap [transition:color_.25s]" data-no-sound=""
      style={{ top: 0, right: "clamp(16px,3vw,48px)", color: on ? ink : dim }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "#6FE7F4")} onMouseLeave={(e) => (e.currentTarget.style.color = on ? ink : dim)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9h3l5-4v14l-5-4H4z" />
        {on ? <><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5" /><path d="M18 7a7 7 0 0 1 0 10" /></> : <><path d="M16 9.5l5 5" /><path d="M21 9.5l-5 5" /></>}
      </svg>
      <span>{on ? "SONIDO ON" : "SONIDO OFF"}</span>
    </button>
  );
}

function OrbitaLanding() {
  applyShapes();
  const { NavBar } = DS();
  const [navSolid, setNavSolid] = React.useState(false);
  React.useEffect(() => { const f = () => setNavSolid(window.scrollY > 40); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  const [section, setSection] = React.useState("hero");
  const [sent, setSent] = React.useState(0);
  React.useEffect(() => {
    const onScroll = () => {
      document.documentElement.style.setProperty("--sy", String(Math.min(window.scrollY, 2000)));
      const mid = window.innerHeight * 0.45;
      let cur = "hero";
      document.querySelectorAll("[data-robot]").forEach((el) => { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = el.dataset.robot; });
      setSection(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    const t = setTimeout(() => document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el)), 60);
    return () => { window.removeEventListener("scroll", onScroll); io.disconnect(); clearTimeout(t); };
  }, []);
  React.useEffect(() => {
    const swap = () => {
      [["header a > span[role=img]", "white"], ["footer > span[role=img]", "white"]].forEach(([q, v]) => {
        document.querySelectorAll(q).forEach((el) => {
          if (el.querySelector("img[data-ap]")) return;
          el.innerHTML = `<img data-ap="1" src="${v === "navy" ? "assets/logo/orbita-final-navy.webp" : "assets/logo/orbita-final-white.webp"}" alt="Órbita Growth" style="height:100%;width:auto;display:block" draggable="false">`;
        });
      });
    };
    swap();
    const mo = new MutationObserver(swap); mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  const go = (id) => { const el = document.getElementById(id); el && window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" }); };
  const msg = window.ORBITA.ROBOT[section];
  return (
    <>
      <Universe video />
      <NavBar links={NAV} active={NAV_OF[section]} onNavigate={(i) => (i < 0 ? window.scrollTo({ top: 0, behavior: "smooth" }) : go(NAV_IDS[i]))} fixed height={84} style={{ padding: "0 calc(clamp(16px,3vw,48px) + 150px) 0 clamp(16px,3vw,48px)", "--bg-header": navSolid ? "rgba(5,13,15,.62)" : "transparent", "--navy-700": "#E6F4F5", "--navy-600": "#6FE7F4", "--space-850": "#6FE7F4", backdropFilter: navSolid ? "blur(14px) saturate(1.2)" : "none", WebkitBackdropFilter: navSolid ? "blur(14px) saturate(1.2)" : "none", borderBottom: "1px solid " + (navSolid ? "rgba(111,231,244,.12)" : "transparent"), transition: "background .5s var(--ease-orbit), backdrop-filter .5s, border-color .5s" }} />
      <SoundToggle />
      <main className="relative z-1">
        <Hero onNext={() => go("que-hacemos")} />
        <Services onContact={() => go("hablemos")} />
        <Cases />
        <Approach />
        <div className="relative pt-[clamp(16px,2vw,40px)]">
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            <div className="absolute w-[max(100%,_1400px)] aspect-video [--fade:clamp(140px,_13.5vw,_260px)]" style={{ left: 0, bottom: "clamp(-90px,-4.5vw,-40px)", WebkitMaskImage: SKY_MASK, maskImage: SKY_MASK }}>
            <video ref={(el) => { if (!el || el.__init) return; el.__init = 1; el.muted = true; el.setAttribute("muted", ""); el.load(); const p = () => el.play().catch(() => {}); p(); if ("IntersectionObserver" in window) new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? p() : el.pause())).observe(el); }} src="assets/imagery/contacto-antena.mp4" poster="assets/imagery/contacto-antena-v3.webp" autoPlay muted loop playsInline preload="auto" className="absolute inset-0 w-full h-full object-cover [object-position:left_bottom] block"></video>
            </div>
            <SkyDust />
          </div>
          <Survey />
          <Contact onSent={() => setSent((n) => n + 1)} />
        </div>
      </main>
      <SiteFooter />
      <RobotCompanion section={section} message={msg} burst={sent} assetBase="assets" />
      <ExplorerCursor />
    </>
  );
}
export { OrbitaLanding };
