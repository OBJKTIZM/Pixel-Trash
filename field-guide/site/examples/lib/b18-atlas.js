/* Joins many models into one material: every part's texture (or plain color) goes into one picture, and each model becomes one mesh.

   makeAtlas([{ id, object, cell }, ...], size) -> { geometries: { id: geometry }, material, used, dispose() }
     object  any group of meshes with standard materials. Its own transform counts.
     cell    largest side of its textures in the atlas, in pixels (256 unless given)
   Double-sided parts get real back faces, so one single-sided material is enough. */
import * as THREE from "three";
import { canvasOf } from "./b18-kit.js";

const PAD = 4, G = 8;
export function makeAtlas(list, W = 2048) {
  const cells = new Map(), v = new THREE.Vector3();
  for (const { object, cell = 256 } of list) {
    object.updateMatrixWorld(true);
    object.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material, u = o.geometry.attributes.uv, img = u ? m.map?.image : null, flip = m.map?.flipY, rep = m.map?.repeat ?? { x: 1, y: 1 };
      const at = (i) => [u.getX(i) * rep.x, flip ? 1 - u.getY(i) * rep.y : u.getY(i) * rep.y];
      let c = cells.get(m);
      if (!c) cells.set(m, (c = { m, img, at: [1e9, 1e9, -1e9, -1e9], cell }));
      o.userData.uvAt = img ? at : null;
      if (img) for (let i = 0; i < u.count; i++) { const [x, y] = at(i); c.at = [Math.min(c.at[0], x), Math.min(c.at[1], y), Math.max(c.at[2], x), Math.max(c.at[3], y)]; }
    });
  }
  const all = [...cells.values()];
  for (const c of all) {
    if (!c.img) { c.w = c.h = 8; continue; }
    const [u0, v0, u1, v1] = c.at, s = Math.min(1, c.cell / Math.max(c.img.width * Math.min(1, u1 - u0), c.img.height * Math.min(1, v1 - v0)));
    c.sx = c.img.width * s; c.sy = c.img.height * s;
    c.w = Math.max(8, Math.min(512, Math.ceil(c.sx * (u1 - u0)))); c.h = Math.max(8, Math.min(512, Math.ceil(c.sy * (v1 - v0))));
    c.sx = c.w / (u1 - u0 || 1); c.sy = c.h / (v1 - v0 || 1);
  }
  // Tallest first, each as low as it can go
  all.sort((a, b) => b.h - a.h);
  const sky = new Int32Array(W / G);
  for (const c of all) {
    const n = Math.ceil((c.w + PAD * 2) / G);
    let best = Infinity, x = 0;
    for (let i = 0; i + n <= sky.length; i++) { let y = 0; for (let k = 0; k < n; k++) y = Math.max(y, sky[i + k]); if (y < best) { best = y; x = i; } }
    c.x = x * G + PAD; c.y = best + PAD;
    sky.fill(best + c.h + PAD * 2, x, x + n);
  }
  const deep = Math.max(...sky), H = 2 ** Math.ceil(Math.log2(deep)), color = canvasOf(W, H), orm = canvasOf(W, H), C = color.getContext("2d"), O = orm.getContext("2d");
  for (const c of all) {
    const m = c.m, box = [c.x - PAD, c.y - PAD, c.w + PAD * 2, c.h + PAD * 2];
    C.fillStyle = `#${m.color.getHexString()}`; C.fillRect(...box);
    O.fillStyle = `rgb(255,${Math.round(m.roughness * 255)},${Math.round(m.metalness * 255)})`; O.fillRect(...box);
    if (!c.img) continue;
    for (const [ctx, img] of [[C, c.img], [O, m.roughnessMap?.image]]) {
      if (!img) continue;
      const [u0, v0, u1, v1] = c.at;
      ctx.save(); ctx.beginPath(); ctx.rect(...box); ctx.clip();
      for (let i = Math.floor(u0 - 0.1); i < u1 + 0.1; i++) for (let j = Math.floor(v0 - 0.1); j < v1 + 0.1; j++) ctx.drawImage(img, c.x + (i - u0) * c.sx, c.y + (j - v0) * c.sy, c.sx + 0.5, c.sy + 0.5);
      ctx.restore();
      if (ctx === C && m.color.getHex() !== 0xffffff) { ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = `#${m.color.getHexString()}`; ctx.fillRect(...box); ctx.globalCompositeOperation = "source-over"; }
    }
  }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = tex(color, true), rough = tex(orm), material = new THREE.MeshStandardMaterial({ map, roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: 1, vertexColors: true });

  const geometries = {}, N = new THREE.Matrix3();
  for (const { id, object } of list) {
    const pos = [], nrm = [], uv = [], col = [], index = [];
    object.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, P = g.attributes.position, Q = g.attributes.normal, K = o.material.vertexColors ? g.attributes.color : null, c = cells.get(o.material), at = o.userData.uvAt, count = g.index ? g.index.count : P.count;
      N.getNormalMatrix(o.matrixWorld);
      const turned = o.matrixWorld.determinant() < 0;
      for (let side = 0; side < (o.material.side === THREE.DoubleSide ? 2 : 1); side++) {
        const base = pos.length / 3;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize().multiplyScalar(side ? -1 : 1); nrm.push(v.x, v.y, v.z);
          const [a, b] = at ? at(i) : [0, 0], x = c.img ? (a - c.at[0]) * c.sx : c.w / 2, y = c.img ? (b - c.at[1]) * c.sy : c.h / 2;
          uv.push((c.x + x) / W, (c.y + y) / H);
          col.push(...(K ? [K.getX(i), K.getY(i), K.getZ(i)] : [1, 1, 1]));
        }
        for (let i = 0; i < count; i += 3) { const t = [0, 1, 2].map((k) => base + (g.index ? g.index.getX(i + k) : i + k)); if (!!side !== turned) t.reverse(); index.push(...t); }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(index);
    geometries[id] = g;
  }
  return { geometries, material, W, H, deep, parts: all.length, dispose() { map.dispose(); rough.dispose(); material.dispose(); for (const g of Object.values(geometries)) g.dispose(); } };
}
