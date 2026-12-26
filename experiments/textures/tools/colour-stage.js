// The colour stage: builds one model and reads the colours on its surface. Nothing is lit or drawn, so light can't change
// the answer. Driven by colour.mjs.
//
// It drops thousands of points on the model, spread evenly by area, and looks up each point's colour in the texture. So a
// big panel counts for more than a small knob, and texture that no face uses doesn't count at all.
import * as THREE from "three";

const POINTS = 6000;
const pixels = new Map();
function read(image) {
  if (pixels.has(image)) return pixels.get(image);
  let got;
  if (image.data) got = { w: image.width, h: image.height, d: image.data };
  else {
    const c = document.createElement("canvas"); c.width = image.width; c.height = image.height;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(image, 0, 0);
    got = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
  }
  pixels.set(image, got); return got;
}
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const enc = (v) => { v = Math.min(1, Math.max(0, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); };
const wrap = (t, mode) => (mode === THREE.RepeatWrapping ? t - Math.floor(t) : mode === THREE.MirroredRepeatWrapping ? 1 - Math.abs(((t % 2) + 2) % 2 - 1) : Math.min(1, Math.max(0, t)));
function look(tex, uv) {
  const { w, h, d } = read(tex.image), p = uv.clone();
  if (tex.matrixAutoUpdate) tex.updateMatrix();
  p.applyMatrix3(tex.matrix);
  const x = Math.min(w - 1, Math.floor(wrap(p.x, tex.wrapS) * w)); let y = wrap(p.y, tex.wrapT); if (tex.flipY) y = 1 - y;
  const i = 4 * (Math.min(h - 1, Math.floor(y * h)) * w + x);
  return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, d[i + 3] / 255];
}

// samePoints: start the points afresh after the model is built (building uses up random numbers), so two builds of one shape can be compared.
// "kept" then says which points of the walk were not in a see-through part of the texture.
async function measure(module, args = [], samePoints = false) {
  pixels.clear(); reseed();
  const mod = await import(module); reseed();
  const made = await mod.default(...args), group = made?.isObject3D ? made : made?.group || made?.model || made?.scene;
  if (!group?.isObject3D) throw new Error("the module didn't return a model");
  if (samePoints) reseed();
  group.updateMatrixWorld(true);
  const faces = [], v = (o, i) => o.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(o.matrixWorld);
  let total = 0, triangles = 0; const maps = new Set(), notes = new Set();
  group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry, idx = g.index, n = idx ? idx.count : g.attributes.position.count, copies = o.isInstancedMesh ? o.count : 1;
    const groups = Array.isArray(o.material) ? g.groups : [{ start: 0, count: n, materialIndex: 0 }], mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const r of groups) { const m = mats[r.materialIndex || 0]; if (!m || m.visible === false) continue;
      if (m.map) { maps.add(`${m.map.image.width}x${m.map.image.height}`); if (m.map.colorSpace !== "srgb") notes.add("texture not marked as sRGB"); } else notes.add("a material without a texture");
      if (m.emissive?.getHex() && !m.map) notes.add("glows");
      for (let k = r.start; k < Math.min(n, r.start + r.count); k += 3) {
        const i = [k, k + 1, k + 2].map((j) => (idx ? idx.getX(j) : j)), [a, b, c] = i.map((j) => v(o, j));
        const area = b.sub(a).cross(c.sub(a)).length() / 2 * copies; if (!(area > 0)) continue;
        triangles++; total += area; faces.push({ o, m, i, area });
      } }
  });
  if (!faces.length) throw new Error("no faces");
  // Points spread by area: walk along the faces laid end to end, one point every total / POINTS.
  const out = new Uint8Array(POINTS * 3); let n = 0, at = 0, next = Math.random(), metal = 0, clear = 0, walked = 0; const kept = [], step = total / POINTS; next *= step;
  for (const f of faces) {
    const g = f.o.geometry, uvs = g.attributes.uv, cols = f.m.vertexColors ? g.attributes.color : null;
    for (; next < at + f.area; next += step) { walked++;
      let s = Math.random(), t = Math.random(); if (s + t > 1) { s = 1 - s; t = 1 - t; } const w = [1 - s - t, s, t];
      let c = [f.m.color?.r ?? 1, f.m.color?.g ?? 1, f.m.color?.b ?? 1], alpha = f.m.transparent ? f.m.opacity : 1;
      if (f.m.map && uvs) {
        const uv = new THREE.Vector2(); for (let k = 0; k < 3; k++) { uv.x += uvs.getX(f.i[k]) * w[k]; uv.y += uvs.getY(f.i[k]) * w[k]; }
        const p = look(f.m.map, uv), srgb = f.m.map.colorSpace === "srgb";
        c = c.map((q, k) => q * (srgb ? lin(p[k]) : p[k]));
        if (f.m.transparent || f.m.alphaTest > 0) { if (p[3] < Math.max(f.m.alphaTest, 0.02)) continue; if (f.m.transparent) alpha *= p[3]; }
      }
      if (cols) c = c.map((q, k) => q * [0, 1, 2].reduce((a, j) => a + cols.getComponent(f.i[j], k) * w[j], 0));
      if (alpha < 0.5 || f.m.transmission > 0.3) clear++;
      metal += f.m.metalness ?? 0;
      if (n < POINTS) { out.set(c.map(enc), n * 3); kept.push(walked); n++; }
    }
    at += f.area;
  }
  if (!n) throw new Error("no solid points");
  group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  let s = ""; for (let i = 0; i < n * 3; i++) s += String.fromCharCode(out[i]);
  return { points: n, triangles, clear: +(clear / n).toFixed(3), metal: +(metal / n).toFixed(2), textures: [...maps], notes: [...notes], rgb: btoa(s), ...(samePoints && { kept }) };
}
window.colour = { ready: true, measure };
