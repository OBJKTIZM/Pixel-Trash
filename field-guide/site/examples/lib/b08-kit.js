/* Shared by the b08 cards: a mesh builder, texture baking and one studio scene per tile.
   Lengths are in metres, Y up, base at y = 0. */
import * as THREE from "three";
import { aim, backdrop, contactPatch, disposeScene, el, noise, sun } from "./pilotb-booth.js";

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
export const num = (v) => Math.round(v).toLocaleString("en-US");
export const size = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`);

/* ---------- Meshes ---------- */
/* Faces that share a key at a point are shaded as one surface. build() then joins vertices that are identical in
   position, normal and UV, so the counts are what a game would store. */
export class Mesher {
  constructor() { this.pos = []; this.uv = []; this.keys = []; this.index = []; this.run = 0; }
  v(p, uv = [0, 0], key = null) { this.pos.push(p[0], p[1], p[2]); this.uv.push(uv[0], uv[1]); this.keys.push(key ?? `_${this.run++}`); return this.keys.length - 1; }
  tri(a, b, c) { this.index.push(a, b, c); }
  // Flat polygon, counterclockwise from outside.
  poly(points, uvs, key = `f${this.run++}`) {
    const ids = points.map((p, i) => this.v(p, uvs?.[i], `${key}:${i}`));
    for (let i = 2; i < ids.length; i++) this.tri(ids[0], ids[i - 1], ids[i]);
    return ids;
  }
  build({ weld = true } = {}) {
    const { pos, uv, keys, index } = this, sum = new Map(), at = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const clean = [];
    for (let t = 0; t < index.length; t += 3) {
      const ids = [index[t], index[t + 1], index[t + 2]], p = ids.map(at), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      if (n.lengthSq() < 1e-20) continue;
      clean.push(...ids);
      n.normalize();
      for (let k = 0; k < 3; k++) {
        const w = p[(k + 1) % 3].clone().sub(p[k]).angleTo(p[(k + 2) % 3].clone().sub(p[k]));
        if (!sum.has(keys[ids[k]])) sum.set(keys[ids[k]], new THREE.Vector3());
        sum.get(keys[ids[k]]).addScaledVector(n, w);
      }
    }
    for (const n of sum.values()) n.normalize();
    const P = [], N = [], U = [], map = new Map(), from = [];
    const remap = keys.map((k, i) => {
      const n = sum.get(k);
      if (!n) return -1;
      const id = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], n.x, n.y, n.z, uv[i * 2], uv[i * 2 + 1]].map((v) => Math.round(v * 1e5)).join();
      if (weld && map.has(id)) return map.get(id);
      const to = P.length / 3;
      map.set(id, to);
      from.push(i);
      P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); N.push(n.x, n.y, n.z); U.push(uv[i * 2], uv[i * 2 + 1]);
      return to;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(clean.map((i) => remap[i]));
    g.userData.from = from;
    return g;
  }
}
export const counts = (g) => ({ tris: g.index.count / 3, verts: g.attributes.position.count });

/* ---------- Textures ---------- */
export function canvas(w, h = w) { return Object.assign(document.createElement("canvas"), { width: w, height: h }); }
export function texture(c, { srgb = false, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// Memory on the graphics card for an uncompressed texture: four bytes a pixel, plus every smaller mip level.
export function textureBytes(w, h) {
  let n = 0;
  for (;;) { n += w * h * 4; if (w === 1 && h === 1) return n; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
}
export const geometryBytes = (g) => ["position", "normal", "uv"].reduce((n, k) => n + g.attributes[k].array.byteLength, 0) + g.index.array.byteLength;

// Noise that tiles along u. fu and fv are how many bumps fit across.
export function tiled(u, v, fu, fv, seed = 0) { const a = u * TAU, r = fu / TAU; return noise(Math.cos(a) * r + seed * 7.1 + 40, Math.sin(a) * r + seed * 3.3 + 40, v * fv + seed * 1.7); }
export function tiledFbm(u, v, fu, fv, seed = 0, octaves = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < octaves; i++) { s += a * tiled(u, v, fu, fv, seed + i * 5); n += a; a *= 0.5; fu *= 2; fv *= 2; }
  return s / n;
}
/* Fills color, roughness and metalness, and height, one pixel at a time. paint(x, y, out) sets out.c, rough, metal, h.
   region limits it to [x, y, w, h]. */
export class Bake {
  constructor(w, h = w) {
    this.w = w; this.h = h;
    this.color = new ImageData(w, h); this.orm = new ImageData(w, h); this.height = new Float32Array(w * h);
    for (let i = 3; i < w * h * 4; i += 4) this.color.data[i] = this.orm.data[i] = 255;
    this.out = { c: [0, 0, 0], rough: 0.5, metal: 0, h: 0 };
  }
  fill([x0, y0, w, h], paint) {
    const { out, color, orm } = this;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      out.h = 0; out.metal = 0; out.ao = 1;
      paint(x, y, out);
      const i = y * this.w + x, q = i * 4;
      for (let k = 0; k < 3; k++) color.data[q + k] = clamp(out.c[k]) * 255;
      orm.data[q] = out.ao * 255; orm.data[q + 1] = clamp(out.rough) * 255; orm.data[q + 2] = clamp(out.metal) * 255;
      this.height[i] = out.h;
    }
    return this;
  }
  // Normal map from height in metres. Each region is worked out on its own, so neighbors don't leak. wrap joins left to right.
  normals(regions, pxPerM, wrap = true) {
    const n = new ImageData(this.w, this.h), { w, height } = this;
    for (let i = 0; i < n.data.length; i += 4) { n.data[i] = n.data[i + 1] = 128; n.data[i + 2] = n.data[i + 3] = 255; }
    for (const [x0, y0, rw, rh] of regions) for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) {
      const l = wrap ? x0 + ((x - x0 + rw - 1) % rw) : Math.max(x0, x - 1), r = wrap ? x0 + ((x - x0 + 1) % rw) : Math.min(x0 + rw - 1, x + 1);
      const u = Math.max(y0, y - 1), d = Math.min(y0 + rh - 1, y + 1);
      const dx = (height[y * w + l] - height[y * w + r]) * pxPerM / 2, dy = (height[d * w + x] - height[u * w + x]) * pxPerM / Math.max(1, d - u);
      const k = 1 / Math.hypot(dx, dy, 1), q = (y * w + x) * 4;
      n.data[q] = (dx * k * 0.5 + 0.5) * 255; n.data[q + 1] = (dy * k * 0.5 + 0.5) * 255; n.data[q + 2] = (k * 0.5 + 0.5) * 255;
    }
    return n;
  }
}
export function imageCanvas(data) { const c = canvas(data.width, data.height); c.getContext("2d").putImageData(data, 0, 0); return c; }

/* ---------- One tile ---------- */
/* One object in a studio. frame: { y, reach, rise } in metres, or { focus, reach, rise } to look at one point; worked out from the object if left out.
   room: smallest backdrop scale, for views from far away. */
export function makeView(booth, object, { frame, floor = 0xb5b1a9, pad = 1.08, sunPower = 2, env = 0.8, shadow = 0.55, fov = 24, patch = true, sunFrom = [-1.2, 1.9, 1.5], lift = 0, room = 0 } = {}) {
  const scene = new THREE.Scene(), table = new THREE.Group(), box = new THREE.Box3().setFromObject(object, true), dims = box.getSize(new THREE.Vector3());
  const f = frame ?? { y: box.getCenter(new THREE.Vector3()).y + lift * dims.y, reach: Math.hypot(dims.x, dims.z) / 2, rise: dims.y / 2 };
  const span = Math.max(f.reach, f.rise) * 1.5;
  scene.environment = booth.env;
  scene.environmentIntensity = env;
  const light = sun(scene, { span, position: sunFrom.map((v) => v * span * 2), intensity: sunPower });
  if (floor !== null) scene.add(backdrop({ size: Math.max(room, span * 1.4), color: floor, back: -2.4 }));
  if (patch) { const c = contactPatch(dims.x * 1.4, dims.z * 1.5, shadow); c.position.x = (box.min.x + box.max.x) / 2; c.position.z = (box.min.z + box.max.z) / 2; table.add(c); }
  object.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial && !o.userData.noShadow) o.castShadow = o.receiveShadow = true; });
  table.add(object);
  scene.add(table);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 50);
  const half = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  return {
    scene, table, light, camera, frame: f,
    place(aspect, { yaw = 0, pitch = 0.2, distance = null } = {}) {
      table.rotation.y = yaw;
      const p = Math.abs(pitch), rise = f.rise * Math.cos(p) + f.reach * Math.sin(p) * 0.8;
      if (distance) {
        camera.position.set(0, f.y + Math.sin(pitch) * distance, Math.cos(pitch) * distance);
        camera.near = distance / 40; camera.far = distance * 20; camera.aspect = aspect; camera.lookAt(0, f.y, 0); camera.updateProjectionMatrix();
      } else aim(camera, { target: f.focus ? new THREE.Vector3(...f.focus).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).toArray() : [0, f.y, 0], reach: f.reach * pad, rise: rise * pad, pitch }, aspect);
      return half;
    },
    draw(c, look = {}) { this.place(c.width / c.height, look); booth.shoot(scene, camera, c); },
    free() { disposeScene(scene); },
  };
}
export const turner = (look, lo = -0.05, hi = 1.15) => (dx, dy) => { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, lo, hi); };

export const STYLE = `.b8{display:grid;gap:12px;min-width:0}
.b8-tiles{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:20px 16px;border-radius:10px}
.b8-tiles:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b8 figure{margin:0;min-width:0}
:where(.b8 figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.b8-tiles canvas{display:block;width:100%;height:var(--h,clamp(200px,45vh,510px))}
.b8 figcaption{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint)}
.b8 figcaption b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.b8 figcaption span{display:block}
.b8 strong{color:var(--ink);font-variant-numeric:tabular-nums}
.b8 h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0 0 6px;color:var(--ink)}
.b8-side{display:grid;grid-template-columns:var(--cols,minmax(0,1.6fr) minmax(0,1fr));gap:12px;align-items:start}
.b8 .pt-card p{margin:6px 0 0;font-size:13px;line-height:1.45}
.b8 .pt-table{font-size:13px}.b8 .pt-table th,.b8 .pt-table td{padding:5px 6px}
.b8-key{display:inline-block;width:11px;height:11px;border-radius:3px;border:1px solid var(--line);vertical-align:-1px;margin-right:6px}
.b8-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--mute);margin-top:8px}
@media(max-width:700px){.b8-tiles{grid-template-columns:repeat(var(--m,2),minmax(0,1fr))}.b8-tiles canvas{height:var(--hm,200px)}.b8-side{grid-template-columns:minmax(0,1fr)}}`;

export function tile(name, ...lines) {
  const c = el("canvas"), info = el("div"), title = el("b", { textContent: name }), fig = el("figure", {}, c, el("figcaption", {}, title, info));
  const say = (...list) => info.replaceChildren(...list.map((t) => (typeof t === "string" ? el("span", { textContent: t }) : t)));
  say(...lines);
  return { canvas: c, fig, say, title };
}
export function table(head, rows, foot) {
  const cell = (tag, v, i) => el(tag, { className: i ? "num" : "" }, v);
  const t = el("table", { className: "pt-table" }, el("thead", {}, el("tr", {}, ...head.map((h, i) => cell("th", h, i)))), el("tbody", {}, ...rows.map((r) => el("tr", {}, ...r.map((v, i) => cell("td", v, i))))));
  if (foot) t.append(el("tfoot", {}, el("tr", {}, ...foot.map((v, i) => cell("th", v, i)))));
  return t;
}
export const pages = (booth, views, look, w, h, columns) => {
  // A contact sheet for card thumbnails
  const out = canvas(w, h), x = out.getContext("2d"), rows = Math.ceil(views.length / columns), cw = Math.floor(w / columns), ch = Math.floor(h / rows);
  views.forEach((v, i) => { const c = canvas(cw, ch); v.draw(c, look); x.drawImage(c, (i % columns) * cw, Math.floor(i / columns) * ch); });
  return out;
};
