/* Shared by the b12 cards: background work, scenes with ground and shadows, playback of recorded motion, and layout. */
import * as THREE from "three";
import { aim, disposeScene, el, rng, sun } from "./pilotb-booth.js";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const num = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const once = (fn) => { let v; return (...a) => (v ??= fn(...a)); };
export const PALETTE = { box: 0xd8452e, hull: 0xe0a010, parts: 0x2f7de0, good: 0x1f9d57, bad: 0xd8452e };

/* ---------- Background work ---------- */
let worker = null, quiet = 0, next = 0;
const waiting = new Map();
// timed: answers { result, ms }, with the time the work itself took.
export function work(name, args, timed = false) {
  clearTimeout(quiet);
  if (!worker) {
    worker = new Worker(new URL("./b12-worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data: { id, result, ms, error } }) => {
      const w = waiting.get(id);
      waiting.delete(id);
      if (error) w.no(new Error(error)); else w.ok(w.timed ? { result, ms } : result);
      if (!waiting.size) quiet = setTimeout(() => { worker?.terminate(); worker = null; }, 1500);
    };
    worker.onerror = (e) => { e.preventDefault?.(); for (const w of waiting.values()) w.no(new Error(e.message || "worker failed")); waiting.clear(); worker.terminate(); worker = null; };
  }
  return new Promise((ok, no) => { waiting.set(++next, { ok, no, timed }); worker.postMessage({ id: next, name, args }); });
}

/* ---------- Recorded motion ---------- */
// Sets objects to frame `f` (may be fractional) of a settle() result.
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
export function pose(objects, run, f) {
  const n = run.moving, last = run.count - 1, a = Math.min(last, Math.floor(f)), b = Math.min(last, a + 1), t = Math.min(1, Math.max(0, f - a)), F = run.frames;
  objects.forEach((o, i) => {
    const p = (a * n + i) * 7, q = (b * n + i) * 7;
    o.position.set(F[p] + (F[q] - F[p]) * t, F[p + 1] + (F[q + 1] - F[p + 1]) * t, F[p + 2] + (F[q + 2] - F[p + 2]) * t);
    q0.set(F[p + 3], F[p + 4], F[p + 5], F[p + 6]); q1.set(F[q + 3], F[q + 4], F[q + 5], F[q + 6]);
    o.quaternion.slerpQuaternions(q0, q1, t);
  });
}
/* Runs step(seconds) every frame until it returns false, then stops for good. */
export function makeClock(step) {
  let frame = 0, start = 0;
  const tick = (t) => { start ||= t; frame = 0; if (step((t - start) / 1000) !== false) frame = requestAnimationFrame(tick); };
  return { play() { cancelAnimationFrame(frame); start = 0; frame = requestAnimationFrame(tick); }, stop() { cancelAnimationFrame(frame); frame = 0; }, get on() { return !!frame; } };
}

/* ---------- Scenes ---------- */
const GROUNDS = {
  asphalt: { base: "#57554f", dark: "24,23,21", light: "182,178,168", grit: 15000, big: 3.2, blot: 0.07, rough: 0.93, tile: 1 },
  concrete: { base: "#97928a", dark: "52,48,42", light: "226,220,208", grit: 9000, big: 1.6, blot: 0.09, rough: 0.9, tile: 1.6, joints: true },
  wood: { base: "#8a6a48", dark: "40,26,14", light: "214,180,132", grit: 800, big: 1.2, blot: 0.05, rough: 0.75, tile: 1.2, boards: 8 },
};
const grounds = new Map();
// Color and bump, tiling. Everything drawn over one edge continues at the opposite edge.
function paintGround(kind, S) {
  const g = GROUNDS[kind], r = rng(17), cv = el("canvas", { width: S, height: S }), bm = el("canvas", { width: S, height: S }), c = cv.getContext("2d"), b = bm.getContext("2d"), k = S / 1024;
  c.fillStyle = g.base; c.fillRect(0, 0, S, S); b.fillStyle = "#808080"; b.fillRect(0, 0, S, S);
  const wrap = (x, y, s, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -s && x + dx < S + s && y + dy > -s && y + dy < S + s) fn(x + dx, y + dy); };
  for (let i = 0; i < 160; i++) {
    const s = (40 + r() * 170) * k, tone = `${r() > 0.5 ? g.dark : g.light},${g.blot * r()}`;
    wrap(r() * S, r() * S, s, (x, y) => { const f = c.createRadialGradient(x, y, 0, x, y, s); f.addColorStop(0, `rgba(${tone})`); f.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = f; c.fillRect(x - s, y - s, s * 2, s * 2); });
  }
  if (g.boards) for (let i = 0; i < g.boards; i++) {
    const y = (i / g.boards) * S, h = S / g.boards;
    c.fillStyle = `rgba(${r() > 0.5 ? g.dark : g.light},${0.05 + r() * 0.16})`; c.fillRect(0, y, S, h);
    for (let n = 0; n < 60; n++) { const yy = y + r() * h, w = r() * 2; c.strokeStyle = `rgba(${g.dark},${r() * 0.22})`; c.lineWidth = 0.5 + w; c.beginPath(); c.moveTo(0, yy); c.bezierCurveTo(S * 0.3, yy + (r() - 0.5) * 10, S * 0.7, yy + (r() - 0.5) * 10, S, yy); c.stroke(); }
    c.fillStyle = "rgba(14,8,4,.85)"; c.fillRect(0, y, S, 4 * k); b.fillStyle = "#101010"; b.fillRect(0, y, S, 5 * k);
  }
  for (let i = 0; i < g.grit * k; i++) {
    const s = (0.6 + r() * r() * g.big) * k, dark = r() > 0.5, a = 0.12 + r() * 0.4, t = r() * 3, w = 0.55 + r() * 0.45;
    wrap(r() * S, r() * S, s, (x, y) => { for (const [ctx, style] of [[c, `rgba(${dark ? g.dark : g.light},${a})`], [b, dark ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.8})`]]) { ctx.fillStyle = style; ctx.beginPath(); ctx.ellipse(x, y, s, s * w, t, 0, 7); ctx.fill(); } });
  }
  if (g.joints) for (const [ctx, style] of [[c, "rgba(40,36,30,.75)"], [b, "#000"]]) { ctx.fillStyle = style; ctx.fillRect(0, 0, S, 7 * k); ctx.fillRect(0, 0, 7 * k, S); }
  return [cv, bm];
}
// A wide floor laid out in metres. Its textures are painted once and kept as canvases.
export function floorOf(kind, { size = 1024, half = 14, tint = 0xffffff, shift = [0.31, 0.43] } = {}) {
  const key = kind + size, g = GROUNDS[kind];
  if (!grounds.has(key)) grounds.set(key, paintGround(kind, size));
  const [map, bumpMap] = grounds.get(key).map((cv, i) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t; });
  const geo = new THREE.PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2), { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / g.tile + shift[0], -position.getZ(i) / g.tile + shift[1]);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.2, color: tint, roughness: g.rough }));
  mesh.receiveShadow = true;
  return mesh;
}
/* One tile's scene. reach and rise: half width and half height to fit, around `target`.
   Pass dark: true for the second color scheme's background. */
export function makeSet(booth, { span = 0.8, target = [0, 0.2, 0], reach = 0.5, rise = 0.35, floor = "asphalt", size = 1024, tint, sky = 0xb9bec4, power = 2.5, env = 0.55, from = [-1.2, 2.1, 1.4], fov = 28, mapSize = 2048, fog = true, studio = false } = {}) {
  const scene = new THREE.Scene(), table = new THREE.Group(), camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 40);
  scene.environment = studio ? booth.env : booth.roomEnv;
  scene.environmentIntensity = env;
  scene.background = new THREE.Color(sky);
  if (fog) scene.fog = new THREE.Fog(sky, reach * 9, reach * 24);
  const light = sun(scene, { intensity: power, span, position: from.map((v) => v * span * 1.6), mapSize });
  light.shadow.normalBias = span * 0.004; light.shadow.bias = -0.0004;
  light.target.position.set(...target);
  light.position.add(light.target.position);
  scene.add(table, light.target);
  if (floor) scene.add(floorOf(floor, { size, tint }));
  const view = { target, reach, rise };
  return {
    scene, table, camera, light, view,
    aim(w, h, look) { aim(camera, { ...view, yaw: -look.yaw, pitch: look.pitch }, w / h); },
    draw(canvas, look, w = canvas.width, h = canvas.height, dx = 0, dy = 0) { this.aim(w, h, look); booth.shoot(scene, camera, canvas, w, h, dx, dy); },
    // keep: objects whose geometry and materials are shared, so they are only taken out
    free(...keep) { for (const o of keep) o.removeFromParent(); disposeScene(scene); },
  };
}
export const turner = (look, lo = 0.03, hi = 1.4) => (dx, dy) => { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, lo, hi); };

/* A see-through shell with bright edges, for a collision shape. polygons: [[[x, y, z], ...], ...] */
export function shell(polygons, color, { opacity = 0.26, edges = true, both = true, width = 0 } = {}) {
  const pos = [], line = [];
  for (const p of polygons) {
    for (let i = 2; i < p.length; i++) pos.push(...p[0], ...p[i - 1], ...p[i]);
    p.forEach((a, i) => line.push(...a, ...p[(i + 1) % p.length]));
  }
  const g = new THREE.BufferGeometry(), group = new THREE.Group();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const fill = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: both ? THREE.DoubleSide : THREE.FrontSide, depthWrite: false, toneMapped: false, fog: false }));
  fill.userData.noShadow = true;
  group.add(fill);
  if (edges) {
    const l = new THREE.BufferGeometry();
    l.setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
    group.add(new THREE.LineSegments(l, new THREE.LineBasicMaterial({ color, toneMapped: false, fog: false })));
  }
  if (width) {                         // edges as thin bars, so they stay visible on a dense screen
    const bar = new THREE.CylinderGeometry(width, width, 1, 5, 1).translate(0, 0.5, 0), seen = new Set(), list = [];
    for (let i = 0; i < line.length; i += 6) {
      const a = line.slice(i, i + 3), b = line.slice(i + 3, i + 6), k = [a, b].map((p) => p.map((v) => Math.round(v * 1e5)).join()).sort().join("|");
      if (!seen.has(k)) { seen.add(k); list.push([new THREE.Vector3(...a), new THREE.Vector3(...b)]); }
    }
    const bars = new THREE.InstancedMesh(bar, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false }), list.length), m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    list.forEach(([a, b], i) => { const d = b.clone().sub(a), l = d.length(); m.compose(a, q0.setFromUnitVectors(up, d.divideScalar(l || 1)), new THREE.Vector3(1, l, 1)); bars.setMatrixAt(i, m); });
    group.add(bars);
  }
  return group;
}
export const facesOf = (hull) => hull.faces.map((f) => f.loop.map((v) => hull.verts[v]));
// A solid line between points, in metres.
export function rod(points, radius, color, { depthTest = true, dash = 0 } = {}) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest, transparent: !depthTest, fog: false });
  for (let i = 1; i < points.length; i++) {
    const a = new THREE.Vector3(...points[i - 1]), d = new THREE.Vector3(...points[i]).sub(a), l = d.length(), n = dash ? Math.max(1, Math.round(l / dash)) : 1;
    for (let k = 0; k < n; k++) {
      const piece = dash ? (l / n) * 0.6 : l, o = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, piece, 8), m);
      o.position.copy(a).addScaledVector(d.clone().normalize(), dash ? (l / n) * k + piece / 2 : l / 2);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      o.renderOrder = depthTest ? 0 : 20;
      g.add(o);
    }
  }
  return g;
}
// The usual center-of-mass mark: a ball in black and white quarters.
export function massMark(radius, { depthTest = false } = {}) {
  const c = el("canvas", { width: 64, height: 32 }), x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, 64, 32); x.fillStyle = "#111";
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), new THREE.MeshBasicMaterial({ map: t, depthTest, transparent: true, toneMapped: false, fog: false }));
  const rim = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 24, 16), new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide, depthTest, transparent: true, toneMapped: false, fog: false }));
  rim.renderOrder = 30; m.renderOrder = 31;
  const g = new THREE.Group();
  g.add(rim, m);
  return g;
}

/* ---------- Layout ---------- */
export const STYLE = `.b12{display:grid;gap:10px;min-width:0}
.b12-tiles{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:20px 16px;border-radius:10px;min-width:0}
.b12-tiles:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b12 figure{margin:0;min-width:0}
:where(.b12 figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.b12-tiles canvas{display:block;width:100%;height:var(--h,300px)}
.b12 figcaption{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.b12 figcaption b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.b12 figcaption span{display:block}
.b12 strong{color:var(--ink);font-variant-numeric:tabular-nums}
.b12 h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0 0 6px;color:var(--ink)}
.b12 .pt-card p,.b12-note{margin:6px 0 0;font-size:13px;line-height:1.45;color:var(--mute)}
.b12 .pt-table{font-size:14px}.b12 .pt-table th,.b12 .pt-table td{padding:4px 8px}
.b12 .pt-table th{font-weight:400;color:var(--ink)}
.b12-key{display:inline-block;width:11px;height:11px;border-radius:3px;vertical-align:-1px;margin-right:5px}
.b12-legend{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:13px;color:var(--mute)}
.b12 figcaption .b12-legend span{display:inline}
@media(max-width:700px){.b12-tiles{grid-template-columns:repeat(var(--m,1),minmax(0,1fr))}.b12-tiles canvas{height:var(--hm,220px)}}`;

export function tile(name, ...lines) {
  const canvas = el("canvas"), info = el("div"), title = el("b", { textContent: name }), fig = el("figure", {}, canvas, el("figcaption", {}, title, info));
  const say = (...list) => info.replaceChildren(...list.map((t) => (typeof t === "string" ? el("span", { textContent: t }) : t)));
  say(...lines);
  return { canvas, fig, say, title };
}
export const tilesOf = (list, { columns = list.length, phone = 1, height = "300px", phoneHeight = "220px" } = {}) => el("div", { className: "b12-tiles", style: `--n:${columns};--m:${phone};--h:${height};--hm:${phoneHeight}` }, ...list.map((t) => t.fig));
export function table(head, rows, caption) {
  const cell = (tag, v, i) => el(tag, { className: i ? "num" : "", ...(tag === "th" ? { scope: i ? "col" : "row" } : {}) }, v);
  const t = el("table", { className: "pt-table" }, el("thead", {}, el("tr", {}, ...head.map((h, i) => cell("th", h, i)))), el("tbody", {}, ...rows.map((r) => el("tr", {}, ...r.map((v, i) => cell(i ? "td" : "th", v, i))))));
  if (caption) t.prepend(el("caption", { textContent: caption }));
  return el("div", { className: "pt-scroll" }, t);
}
export const sample = (text = "Sample data") => el("span", { className: "pt-sample", textContent: text });

// Frees the graphics memory of things that are kept for the next opening. They upload again when they are drawn.
export function release(...objects) {
  for (const x of objects) x.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
  });
}
