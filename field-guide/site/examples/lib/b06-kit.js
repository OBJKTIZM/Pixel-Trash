/* Shared by the b06 cards: tiles, layout, text over 3D, and numbers read from the renderer. */
import * as THREE from "three";
import { el, rng } from "./pilotb-booth.js";

export const TAU = Math.PI * 2;
export const num = (v) => Math.round(v).toLocaleString("en-US");

export const STYLE = `.b6{display:grid;gap:12px;min-width:0}
.b6-tiles{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:20px 16px;border-radius:10px;min-width:0}
.b6-tiles:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b6 figure{margin:0;min-width:0}
:where(.b6 figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.b6-tiles canvas{display:block;width:100%;height:var(--h,260px)}
.b6 figcaption{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.b6 figcaption b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.b6 figcaption span{display:block}
.b6 strong{color:var(--ink);font-variant-numeric:tabular-nums}
.b6 h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0 0 6px;color:var(--ink)}
.b6 p{margin:0;font-size:13px;line-height:1.45}
.b6 .pt-table{font-size:14px}.b6 .pt-table th,.b6 .pt-table td{padding:5px 8px}
.b6-key{display:inline-block;width:11px;height:11px;border-radius:3px;vertical-align:-1px;margin-right:5px}
.b6-legend{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:4px}
.b6 figcaption .b6-legend span{display:inline}
@media(max-width:700px){.b6-tiles{grid-template-columns:repeat(var(--m,2),minmax(0,1fr))}.b6-tiles canvas{height:var(--hm,200px)}}`;

export function tile(name, ...lines) {
  const canvas = el("canvas"), info = el("div"), title = el("b", { textContent: name }), fig = el("figure", {}, canvas, el("figcaption", {}, title, info));
  const say = (...list) => info.replaceChildren(...list.map((t) => (typeof t === "string" ? el("span", { textContent: t }) : t)));
  say(...lines);
  return { canvas, fig, say, title };
}
export function tiles(list, { columns = list.length, phone = 2, height = "260px", phoneHeight = "200px" } = {}) {
  return el("div", { className: "b6-tiles", style: `--n:${columns};--m:${phone};--h:${height};--hm:${phoneHeight}` }, ...list.map((t) => t.fig));
}
// Rows of [name, value, ...]. A value can be text or an element.
export function table(head, rows) {
  const cell = (tag, v, i) => el(tag, { className: i ? "num" : "" }, v);
  return el("div", { className: "pt-scroll" }, el("table", { className: "pt-table" },
    el("thead", {}, el("tr", {}, ...head.map((h, i) => cell("th", h, i)))),
    el("tbody", {}, ...rows.map((r) => el("tr", {}, ...r.map((v, i) => cell("td", v, i)))))));
}
export const legend = (list) => el("div", { className: "b6-legend" }, ...list.map(([color, text]) => el("span", {}, el("i", { className: "b6-key", style: `background:${color}` }), text)));
export const turner = (look, lo = -0.05, hi = 1.2) => (dx, dy) => { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, lo, hi); };

// Many clearly different colors, in order.
export const hue = (i) => new THREE.Color().setHSL((i * 0.754878 + 0.02) % 1, [0.85, 0.65, 0.9][i % 3], [0.45, 0.3, 0.58][(i >> 1) % 3]);

/* Renders one frame and reads what the renderer did:
   calls and triangles from renderer.info, materials from its list of drawn things (renderer.renderLists).
   Shadow passes are counted when the scene has a shadow-casting light. */
export function measureFrame(renderer, scene, camera) {
  const { info } = renderer, auto = info.autoReset;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, 64, 64);
  info.autoReset = false;
  info.reset();
  renderer.render(scene, camera);
  info.autoReset = auto;
  const { calls, triangles } = info.render, list = renderer.renderLists.get(scene, 0);
  const drawn = [...list.opaque, ...list.transmissive, ...list.transparent];
  let switches = 0;
  drawn.forEach((d, i) => { if (!i || d.material !== drawn[i - 1].material) switches++; });
  const materials = [...new Set(drawn.map((d) => d.material))], textures = new Set();
  for (const m of materials) for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
  return { calls, triangles, materials: materials.length, switches, textures: textures.size, pixels: [...textures].reduce((s, t) => s + t.image.width * t.image.height, 0) };
}

// Text with a halo, readable over any picture. size is in canvas pixels.
export function say(c, text, x, y, { size = 13, color = "#fff", halo = "rgba(0,0,0,.75)", align = "center", weight = 600, base = "middle" } = {}) {
  c.font = `${weight} ${size}px "IBM Plex Sans", Arial, sans-serif`;
  c.textAlign = align; c.textBaseline = base; c.lineJoin = "round";
  c.lineWidth = size * 0.28; c.strokeStyle = halo; c.strokeText(text, x, y);
  c.fillStyle = color; c.fillText(text, x, y);
}
// Where a world point lands on a canvas, in pixels. Returns null behind the camera.
export function toScreen(camera, canvas, p) {
  const v = new THREE.Vector3(...p);
  if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -camera.near) return null;
  v.project(camera);
  return [((v.x + 1) / 2) * canvas.width, ((1 - v.y) / 2) * canvas.height];
}
export function canvasTexture(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Gritty tarmac that repeats every meter. A flat plane at y = 0, `size` meters across.
export function tarmac(size, { color = "#6d6b68", seed = 3 } = {}) {
  const S = 512, c = el("canvas", { width: S, height: S }), x = c.getContext("2d"), r = rng(seed);
  x.fillStyle = color; x.fillRect(0, 0, S, S);
  const dot = (px, py, s, style) => { x.fillStyle = style; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const X = px + dx, Y = py + dy; if (X < -s || Y < -s || X > S + s || Y > S + s) continue; x.beginPath(); x.ellipse(X, Y, s, s * 0.8, px, 0, 7); x.fill(); } };
  for (let i = 0; i < 60; i++) dot(r() * S, r() * S, 20 + r() * 50, `rgba(${r() > 0.5 ? "20,20,20" : "190,186,178"},.03)`);
  for (let i = 0; i < 7000; i++) dot(r() * S, r() * S, 0.6 + r() * r() * 2.6, `rgba(${r() > 0.5 ? "24,23,22" : "188,184,176"},${0.1 + r() * 0.35})`);
  const map = canvasTexture(c, { repeat: true });
  map.repeat.set(size, size);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}
