/* A beach and nine things that could be found on it, for the b17 cards. Sizes are real sizes in metres, read from the models. */
import * as THREE from "three";
import { finish, lathe, merge, moved, plain, tube, Paint } from "./b04-kit.js";
import { ITEMS as PARTS, part } from "./b04-parts.js";
import { groundMaterial, makeGround, TILE } from "./b11-grounds.js";
import { PRESETS, buildCan } from "./pilota-can.js";
import { fbm, noise, rng, smooth, sun } from "./pilotb-booth.js";
import { MM, TAU, V, asset, matte, measure, upright } from "./b17-kit.js";

/* ---------- Things made here ---------- */
// Three strands laid together: the outline has three bumps that turn along the length.
function strand(points, radius, { segments = 200, sides = 9, turns = 60, lay = 0.2 } = {}) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, "centripetal"), f = path.computeFrenetFrames(segments), pos = [], uv = [], keys = [], index = [], p = V();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    path.getPointAt(t, p);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * TAU, r = radius * (1 - lay + lay * Math.cos(3 * a - t * turns * TAU));
      const c = Math.cos(a) * r, s = Math.sin(a) * r;
      pos.push(p.x + f.normals[i].x * c + f.binormals[i].x * s, p.y + f.normals[i].y * c + f.binormals[i].y * s, p.z + f.normals[i].z * c + f.binormals[i].z * s);
      uv.push((3 * a - t * turns * TAU) / TAU, t * 30); keys.push(`${i}:${k % sides}`);
    }
  }
  const n = sides + 1;
  for (let i = 0; i < segments; i++) for (let k = 0; k < sides; k++) { const a = i * n + k; index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  return finish(pos, uv, keys, index);
}
function rope() {
  const g = new THREE.Group(), P = new Paint(256), r = rng(3);
  P.rect(0, 0, 256, 256, "#2f7f86", 0.8, 0);
  for (let i = 0; i < 700; i++) P.rect(r() * 256, r() * 256, 1 + r(), 8 + r() * 24, r() > 0.5 ? `rgba(150,200,196,${r() * 0.3})` : `rgba(14,50,54,${r() * 0.35})`);
  for (let i = 0; i < 14; i++) P.path((c) => c.arc(r() * 256, r() * 256, 6 + r() * 16, 0, 7), `rgba(206,184,140,${r() * 0.2})`);
  for (const x of [0, 85.3, 170.6, 256]) P.rect(x - 9, 0, 18, 256, "rgba(4,24,28,.4)");
  const m = P.material(), pts = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * TAU * 2.1 + 0.4, q = 0.095 - t * 0.035; pts.push([Math.cos(a) * q * 1.25, 0.008 + 0.012 * smooth(0.5, 0.75, t) * (0.6 + 0.4 * Math.sin(i * 1.4)), Math.sin(a) * q]); }
  pts.unshift([0.17, 0.008, 0.075], [0.145, 0.008, 0.045]);
  g.add(new THREE.Mesh(strand(pts, 0.0075, { segments: 210, sides: 6, turns: 46 }), m));
  // The frayed end
  const ends = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, s = 0.5 + r() * 0.7; ends.push(tube([[170, 8 + Math.sin(a) * 3, 75 + Math.cos(a) * 3], [181 + 4 * r(), 9 + Math.sin(a) * 8 * s, 87 + Math.cos(a) * 8], [190 + 10 * r(), 6 + Math.sin(a) * 5 * s + 3, 101 + Math.cos(a) * 16 * s]], 1.1, { segments: 3, sides: 3 })); }
  g.add(new THREE.Mesh(merge(...ends), m));
  return g;
}
function float() {
  const R = 56, o = [];
  o.push([11, -R * 0.99, true], [14, -R - 4], [19, -R - 5], [22, -R + 2, true]);
  for (let i = 2; i <= 14; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI; o.push([Math.cos(a) * R, Math.sin(a) * R * 1.06]); if (i === 8) o.push([R + 2.4, 2.5], [R + 2.4, 5], [R, 7]); }
  o.push([22, R - 2, true], [19, R + 5], [14, R + 4], [11, R * 0.99, true], [11, -R * 0.99]);
  const P = new Paint(512), r = rng(6);
  P.rect(0, 0, 512, 512, "#e8642a", 0.5, 0);
  for (let i = 0; i < 60; i++) P.path((c) => c.ellipse(r() * 512, r() * 512, 8 + r() * 40, 4 + r() * 16, r() * 3, 0, 7), `rgba(255,208,170,${r() * 0.13})`);
  for (let i = 0; i < 120; i++) { const x = r() * 512, y = r() * 512; P.path((c) => c.arc(x, y, 1 + r() * 3.4, 0, 7), r() > 0.5 ? "rgba(236,230,216,.8)" : "rgba(60,46,30,.45)", 0.9, 0); }
  P.path((c) => { for (let i = 0; i < 40; i++) { const x = 300 + r() * 130, y = 60 + r() * 150; c.moveTo(x, y); c.arc(x, y, 3 + r() * 10, 0, 7); } }, "rgba(66,84,44,.5)", 0.9, 0);
  P.wear(r, 1);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(moved(lathe(o, { sides: 20 }), 0, R + 5, 0), P.material()));
  return g;
}
function flipFlop() {
  // Sole: a closed outline, x across, y along the foot
  const half = [[0, -134], [22, -130], [33, -112], [35, -84], [31, -40], [33, 10], [42, 60], [46, 92], [40, 122], [22, 138], [0, 141]], outline = [...half.slice(0, -1).map(([x, y]) => [x * (y > 0 ? 1.0 : 0.96), y]), ...half.slice(1).reverse().map(([x, y]) => [-x * (y > 0 ? 0.9 : 1), y + (x && y > 60 ? -6 : 0)])];
  const s = new THREE.Shape(); s.setFromPoints(new THREE.CatmullRomCurve3(outline.map(([x, y]) => V(x, y, 0)), true, "centripetal").getPoints(34).slice(0, -1).map((p) => new THREE.Vector2(p.x * MM, p.y * MM)));
  const g = new THREE.Group(), sole = new THREE.ExtrudeGeometry(s, { depth: 0.011, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1, curveSegments: 1 });
  const P = new Paint(512), r = rng(8);
  P.rect(0, 0, 512, 512, "#2c8f9c", 0.78, 0);
  for (let i = 0; i < 512; i += 9) P.rect(0, i, 512, 3.2, "rgba(6,60,70,.22)");
  P.path((c) => c.ellipse(256, 412, 86, 62, 0, 0, 7), "rgba(20,44,46,.3)"); P.path((c) => c.ellipse(256, 124, 104, 74, 0, 0, 7), "rgba(20,44,46,.26)");
  for (const [x, y, q] of [[190, 60, 15], [226, 44, 17], [262, 42, 19], [300, 56, 21]]) P.path((c) => c.arc(x, y, q, 0, 7), "rgba(16,38,40,.26)");
  P.text("SEABRAY", 256, 420, 54, 130, "rgba(240,236,220,.6)", { weight: 900 });
  for (let i = 0; i < 40; i++) P.path((c) => c.ellipse(r() * 512, r() * 512, 6 + r() * 34, 4 + r() * 14, r() * 3, 0, 7), `rgba(214,190,142,${r() * 0.28})`);
  P.wear(r, 1);
  const { position: p, uv } = sole.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.18, 0.5 + p.getY(i) / 0.3);
  sole.rotateX(-Math.PI / 2);
  // Curls up a little at the toe and heel
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, p.getY(i) + 0.0015 + 0.7 * Math.max(0, Math.abs(z + 0.01) - 0.05) ** 2); }
  sole.computeVertexNormals();
  const m = P.material(), under = matte(0x17191b, 0.85);
  g.add(new THREE.Mesh(sole, [m, under]));
  const strap = plain("#1d2a30", 0.6, 0, r);
  for (const k of [1, -1]) g.add(new THREE.Mesh(tube([[-3, 18, -80], [k * 12, 34, -68], [k * 30, 40, -34], [k * 38, 30, 2], [k * 37, 14, 30]], 5, { segments: 14, sides: 6, flat: 1 }), strap));
  g.add(new THREE.Mesh(tube([[-3, 11, -86], [-3, 22, -83], [-3, 30, -78]], 4, { segments: 4, sides: 6 }), strap));
  return g;
}
const water = () => PARTS.find((p) => p.name === "Water bottle").build();
const can = () => buildCan({ ...PRESETS.drink, sides: 14, rings: 4, brand: "ZINDARO", hue: 350, crush: 0.32, dents: 3, seed: 12 });

/* ---------- The set ---------- */
const H = Math.PI / 2;
/* lie: how it rests. sink: how far it goes into the sand when found, as a share of its height. Places, dates and people are sample data. */
export const FINDS = [
  { id: "bottle", name: "Water bottle", material: "PET plastic, polypropylene cap", group: "Plastic", where: "Strandline, post 2", when: "14 Mar, 09:12", sink: 0.4, load: water, lie: [H, 0, 0], roll: 0.5, yaw: 1.2 },
  { id: "can", name: "Crushed drinks can", material: "Aluminum", group: "Metal", where: "Dune foot, post 3", when: "14 Mar, 09:20", sink: 0.35, load: can, lie: [H, 0.2, 0.25], roll: 2.4, yaw: -0.8 },
  { id: "shoe", name: "Canvas shoe", material: "Cotton canvas, rubber sole", group: "Fabric", where: "Strandline, post 3", when: "14 Mar, 09:26", sink: 0.25, load: () => asset("extra/old-shoe_01"), yaw: 0.35 },
  { id: "rope", name: "Rope end", material: "Polypropylene", group: "Plastic", where: "Strandline, post 4", when: "14 Mar, 09:31", sink: 0.2, load: rope, yaw: 0.4 },
  { id: "glass", name: "Glass bottle", material: "Glass, paper label", group: "Glass", where: "Rocks, post 5", when: "14 Mar, 09:44", sink: 0.3, load: () => asset("extra/glass-bottle_02"), lie: [H, 0, 0], roll: 0.3, yaw: 1.1 },
  { id: "float", name: "Fishing float", material: "Hard plastic", group: "Plastic", where: "Rocks, post 5", when: "14 Mar, 09:47", sink: 0.22, load: float, lie: [0.7, 0, 0.5], yaw: 0.3 },
  { id: "flop", name: "Flip-flop", material: "Foam rubber", group: "Rubber", where: "Dune foot, post 6", when: "14 Mar, 09:58", sink: 0.12, load: flipFlop, yaw: 1.05 },
  { id: "packet", name: "Crisp packet", material: "Metallized film", group: "Plastic", where: "Dune foot, post 7", when: "14 Mar, 10:05", sink: 0.3, load: () => asset("test/c-crisp-packet"), yaw: 0.3 },
  { id: "cap", name: "Bottle cap", material: "Polypropylene", group: "Plastic", where: "Strandline, post 8", when: "14 Mar, 10:11", sink: 0.3, load: () => part("cap", "#d43a2c"), yaw: 0, lie: [0.12, 0, 0.1] },
];
/* Loads every find as { ...item, object, size, facts }, lying as it would on sand, base at y = 0. */
export async function loadFinds() {
  return Promise.all(FINDS.map(async (it) => {
    const raw = await it.load(), facts = measure(raw), rolled = new THREE.Group();
    rolled.add(raw);
    if (it.roll) raw.rotation.y = it.roll;
    const object = upright(rolled, it.lie, it.yaw), b = new THREE.Box3().setFromObject(object, true), size = b.getSize(V());
    return { ...it, object, size, facts };
  }));
}

/* ---------- Sand ---------- */
let sandArt = null;
const sand = () => (sandArt ??= makeGround("sand", { size: 512 }));
const lump = (x, z) => (fbm(x * 1.3 + 7, z * 1.3 + 3, 1, 3) - 0.5) * 0.09 + (fbm(x * 5 + 2, z * 5, 4, 2) - 0.5) * 0.014;
/* A beach: sand with gentle humps, a wet edge, foam, sea and sky. wide and deep in metres.
   shape(spots) reshapes the sand: spots are { x, z, rx, rz, yaw, up } heaps and hollows. */
export function makeBeach({ wide = 5, back = -2.2, front = 1.6, seed = 4, sea = true, weed = 26, shells = 60, power = 3, evening = false } = {}) {
  const scene = new THREE.Scene(), nx = 150, nz = 100, geo = new THREE.PlaneGeometry(wide, front - back, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, (front + back) / 2);
  const { position: p, uv } = geo.attributes, color = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / TILE / 1.15 + 0.13 * Math.sin(p.getZ(i) * 1.7), -p.getZ(i) / TILE / 1.15 + 0.1 * Math.sin(p.getX(i) * 1.3));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const mat = groundMaterial(sand(), { vertexColors: true, color: evening ? 0xf0d2b4 : 0xf7ecdc }), mesh = new THREE.Mesh(geo, mat);
  mat.normalScale.set(0.7, 0.7);
  mesh.receiveShadow = true;
  scene.add(mesh);
  const wetAt = back + 0.55;
  let spots = [];
  const height = (x, z) => {
    let y = lump(x, z) * smooth(wetAt - 0.1, wetAt + 0.9, z);
    if (z < wetAt + 0.5) y -= 0.05 * smooth(wetAt + 0.5, back, z);
    for (const s of spots) {
      const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw ?? 0), q = Math.sin(s.yaw ?? 0), u = (dx * c - dz * q) / s.rx, v = (dx * q + dz * c) / s.rz, d = Math.hypot(u, v);
      if (d < 2.2) { const flat = smooth(2.1, 1.0, d); y = y * (1 - flat) + (s.level ?? 0) * flat; if (s.up) y += s.up * Math.exp(-(((d - 1) / 0.3) ** 2)) * (0.65 + 0.7 * noise(x * 30, z * 30, 2)); }
    }
    return y;
  };
  function shape(list = []) {
    spots = list;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = height(x, z), w = smooth(wetAt + 0.35 + 0.16 * (fbm(x * 1.1, 3, 8, 3) - 0.5), wetAt - 0.25, z), t = (0.9 + 0.22 * fbm(x * 0.8 + 3, z * 0.8, 9, 3)) * (1 - 0.42 * w);
      p.setY(i, y);
      color[i * 3] = t; color[i * 3 + 1] = t * (1 - 0.03 * w); color[i * 3 + 2] = t * (1 + 0.05 * w);
    }
    p.needsUpdate = geo.attributes.color.needsUpdate = true;
    geo.computeVertexNormals();
    dress();
  }
  // Shells, pebbles, weed and bits of reed lie on the sand, away from the finds.
  const loose = new THREE.Group(); scene.add(loose);
  const shellGeo = (() => { const o = [], n = 10; for (let j = 0; j <= 4; j++) for (let i = 0; i <= n; i++) { const a = -1.15 + (2.3 * i) / n, r = (j / 4) * (1 + 0.04 * (i % 2)); o.push(Math.sin(a) * r, Math.sin(r * 1.5) * 0.34 * Math.cos(a * 0.8) * (j ? 1 : 0.2), -Math.cos(a) * r); } const g = new THREE.BufferGeometry(), ix = []; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } g.setAttribute("position", new THREE.Float32BufferAttribute(o, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const stoneGeo = new THREE.IcosahedronGeometry(1, 1), shellMat = matte(0xffffff, 0.55, 0, { side: THREE.DoubleSide }), stoneMat = matte(0xffffff, 0.75), weedMat = matte(0xffffff, 0.8, 0, { side: THREE.DoubleSide }), reedMat = matte(0xb59a6a, 0.9);
  function dress() {
    for (const c of [...loose.children]) { loose.remove(c); c.dispose?.(); if (c.geometry !== shellGeo && c.geometry !== stoneGeo) c.geometry.dispose(); }
    const r = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    const free = (x, z, gap) => spots.every((s) => Math.hypot((x - s.x) / (s.rx + gap), (z - s.z) / (s.rz + gap)) > 1.1);
    const put = (geo2, mat2, n, size, flat, tones) => {
      const inst = new THREE.InstancedMesh(geo2, mat2, n); let k = 0;
      for (let i = 0; i < n * 6 && k < n; i++) {
        const x = (r() - 0.5) * wide * 0.9, z = wetAt + 0.1 + r() * (front - wetAt - 0.2), s = size[0] + r() ** 3 * (size[1] - size[0]);
        if (!free(x, z, s)) continue;
        e.set(flat ? (r() - 0.5) * 0.5 : r() * 6, r() * 6, flat ? (r() - 0.5) * 0.5 + (r() > 0.6 ? Math.PI : 0) : r() * 6); q.setFromEuler(e);
        m.compose(V(x, height(x, z) + s * (flat ? 0.06 : 0.1), z), q, V(s, s * (flat ? 1 : 0.6), s));
        inst.setMatrixAt(k, m); inst.setColorAt(k, c.set(tones[Math.floor(r() * tones.length)]).multiplyScalar(0.85 + r() * 0.25)); k++;
      }
      inst.count = k; inst.castShadow = inst.receiveShadow = true; loose.add(inst);
    };
    put(shellGeo, shellMat, shells, [0.007, 0.02], true, ["#f2e6d4", "#e2c3a6", "#d9a98c", "#efe9df", "#b89a86"]);
    put(stoneGeo, stoneMat, shells * 2, [0.003, 0.014], false, ["#8b847a", "#a69a88", "#6f6b66", "#c0b4a0", "#7b6a58"]);
    // Dried weed, as flat ribbons along the strandline
    const pos = [], col = [], ix = [], tone = [V(0.13, 0.09, 0.035), V(0.2, 0.12, 0.04), V(0.07, 0.065, 0.03)];
    for (let i = 0; i < weed; i++) {
      let x = (r() - 0.5) * wide * 0.92, z = wetAt + 0.5 + (r() + r() - 1) * 0.34 + 0.12 * Math.sin(x * 2), a = (r() - 0.5) * 1.2; const n = 6 + Math.floor(r() * 9), w = 0.003 + r() * 0.006, t = tone[Math.floor(r() * 3)];
      if (!free(x, z, 0.06)) continue;
      for (let k = 0; k <= n; k++) { const y = height(x, z) + 0.003 + r() * 0.008, W = w * (0.6 + r() * 0.8) * (k === n ? 0.2 : 1), nx2 = Math.sin(a), nz2 = -Math.cos(a); pos.push(x + nx2 * W, y, z + nz2 * W, x - nx2 * W, y + (r() - 0.5) * 0.006, z - nz2 * W); for (let j = 0; j < 2; j++) col.push(t.x, t.y, t.z); if (k) { const b = pos.length / 3 - 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } x += Math.cos(a) * 0.02; z += Math.sin(a) * 0.02; a += (r() - 0.5) * 0.9; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
    weedMat.vertexColors = true;
    const wm = new THREE.Mesh(g, weedMat); wm.castShadow = wm.receiveShadow = true; loose.add(wm);
    const reeds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0016, 0.002, 1, 5).rotateZ(H), reedMat, 24);
    for (let i = 0, k = 0; i < 24; i++) { const x = (r() - 0.5) * wide * 0.9, z = wetAt + 0.3 + r() * (front - wetAt - 0.4), l = 0.04 + r() * 0.14; if (!free(x, z, l / 2)) { reeds.count = k; continue; } e.set(0, r() * 6, (r() - 0.5) * 0.1); m.compose(V(x, height(x, z) + 0.002, z), q.setFromEuler(e), V(l, 1, 1)); reeds.setMatrixAt(k++, m); reeds.count = k; }
    reeds.castShadow = true; loose.add(reeds);
  }
  // Sea, foam and sky
  const skyTop = new THREE.Color(evening ? 0x6f87b5 : 0x7fb0dc), skyLow = new THREE.Color(evening ? 0xf3c79a : 0xdfe9ee);
  if (sea) {
    const sw = new THREE.PlaneGeometry(60, 40, 1, 60).rotateX(-Math.PI / 2).translate(0, 0, back - 19.9), sp = sw.attributes.position, sc = [];
    const near = new THREE.Color(evening ? 0x8f8f8a : 0x9fb8b2), far = new THREE.Color(evening ? 0x6d7f95 : 0x4f86a3), k = new THREE.Color();
    for (let i = 0; i < sp.count; i++) { k.copy(near).lerp(far, Math.min(1, (back + 0.2 - sp.getZ(i)) / 5)); sc.push(k.r, k.g, k.b); }
    sw.setAttribute("color", new THREE.Float32BufferAttribute(sc, 3));
    const c = Object.assign(document.createElement("canvas"), { width: 512, height: 512 }), x = c.getContext("2d"), img = x.createImageData(512, 512);
    for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const a = fbm(i * 0.012, j * 0.07, 2, 3), b = fbm(i * 0.012, (j + 2) * 0.07, 2, 3); img.data.set([128, 128 + (a - b) * 900, 220, 255], (j * 512 + i) * 4); }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(26, 26); t.anisotropy = 8;
    const water = new THREE.Mesh(sw, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, normalMap: t, normalScale: new THREE.Vector2(0.4, 0.4) }));
    water.position.y = -0.028;
    scene.add(water);
    // Foam: a soft white line where the water ends
    const fc = Object.assign(document.createElement("canvas"), { width: 1024, height: 128 }), fx = fc.getContext("2d"), fi = fx.createImageData(1024, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 1024; i++) { const edge = 84 + 26 * (fbm(i * 0.012, 3, 5, 3) - 0.5) * 2, n = fbm(i * 0.05, j * 0.09, 7, 3), d = j - edge, a = Math.exp(-((d / 7) ** 2)) * 0.95 + (d < 0 ? smooth(0.5, 0.64, n) * Math.exp(d / 40) * 0.75 : 0); fi.data.set([250, 250, 246, 255 * Math.min(1, a) * smooth(0, 14, j)], (j * 1024 + i) * 4); }
    fx.putImageData(fi, 0, 0);
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.wrapS = THREE.MirroredRepeatWrapping; ft.repeat.set(wide / 2.6, 1); ft.anisotropy = 8;
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(wide * 1.2, 0.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ft, transparent: true, depthWrite: false, roughness: 0.9 }));
    foam.position.set(0, -0.02, back + 0.1); foam.renderOrder = 2;
    scene.add(foam);
    const two = foam.clone(); two.position.set(0.7, -0.018, back - 0.75); two.scale.set(1.6, 1, 0.8); scene.add(two);
  }
  const dg = new THREE.SphereGeometry(40, 32, 24), dp = dg.attributes.position, dc = [], dk = new THREE.Color();
  for (let i = 0; i < dp.count; i++) { const t = Math.max(0, dp.getY(i) / 40); dk.copy(skyLow).lerp(skyTop, smooth(0, 0.35, t)); dc.push(dk.r, dk.g, dk.b); }
  dg.setAttribute("color", new THREE.Float32BufferAttribute(dc, 3));
  scene.add(new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false })));
  scene.fog = new THREE.Fog(skyLow, 4, 30);
  const light = sun(scene, { intensity: power, span: wide * 0.45, position: evening ? [-2.6, 1.15, 1.2] : [-1.7, 2.2, 1.5], mapSize: 2048 });
  light.color.set(evening ? 0xffcf9a : 0xfff3df);
  light.shadow.normalBias = 0.003; light.shadow.bias = -0.0004; light.shadow.radius = 3;
  scene.add(light.target);
  shape([]);
  const kept = [shellGeo, stoneGeo, shellMat, stoneMat, weedMat, reedMat];
  return { scene, height, shape, light, sand: mesh, free() { for (const k of kept) k.dispose(); } };
}
