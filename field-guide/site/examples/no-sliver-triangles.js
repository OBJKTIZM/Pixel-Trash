/* No sliver triangles: slivers found by their smallest corner angle, and drawn in red.
   The parcel is the owner's. Its rebuilt version and the steel sheet are made here. */
import * as THREE from "three";
import { loadTestModel, renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { nameSliders } from "./lib/pilotc-labels.js";
import { buildBox, PARCEL } from "../shapes.js";

const LIMIT = 10, BEVEL = 0.004;

// The parcel's box again, wearing the parcel's own textures. Each face's texture spans the whole face.
async function rebuilt(bevel) {
  const parcel = await loadTestModel("b-parcel");
  const own = new Map(), mid = new THREE.Vector3();
  const sides = ["x", "y", "z"];
  parcel.traverse((o) => {
    if (!o.isMesh) return;
    const box = new THREE.Box3().setFromObject(o);
    box.getCenter(mid);
    const name = mid.y > 0.1 ? "y+" : mid.y < 0.01 ? "y-" : mid.z > 0.1 ? "z+" : mid.z < -0.1 ? "z-" : "x";
    own.set(name, o.material);
    o.geometry.dispose();
  });
  const g = buildBox(null, { bevel }).children[0].geometry.clone();
  const { position: p, normal: n } = g.attributes, uv = [], parts = new Map();
  const v = new THREE.Vector3(), half = PARCEL.map((s) => s / 2);
  for (let t = 0; t < g.index.count; t += 3) {
    const ids = [0, 1, 2].map((k) => g.index.getX(t + k));
    v.fromBufferAttribute(n, ids[0]);
    const abs = v.toArray().map(Math.abs);
    const axis = abs.indexOf(Math.max(...abs)), sign = v.toArray()[axis] > 0 ? 1 : -1;
    const name = axis === 0 ? "x" : sides[axis] + (sign > 0 ? "+" : "-");
    parts.set(name, [...(parts.get(name) || []), ...ids]);
    for (const i of ids) {
      const [x, y, z] = [0, 1, 2].map((k) => p.getComponent(i, k) / half[k]);
      const [a, b] = axis === 0 ? [-sign * z, y] : axis === 1 ? [x, -sign * z] : [sign * x, y];
      uv[i * 2] = (a + 1) / 2; uv[i * 2 + 1] = (b + 1) / 2;
    }
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const index = [], list = [];
  for (const [name, ids] of parts) { g.addGroup(index.length, ids.length, list.length); list.push(own.get(name)); index.push(...ids); }
  g.setIndex(index);
  return new THREE.Mesh(g, list);
}

/* A dented painted steel sheet. Both versions use the same vertices and normals, and the same number of triangles.
   skew  how many columns each diagonal slides sideways. 0 gives even triangles. */
const COLS = 14, ROWS = 10, WIDE = 0.5, TALL = 0.36;
function dent(x, y) {
  const bump = (cx, cy, r, d) => d * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
  return -bump(-0.07, 0.2, 0.085, 0.05) - bump(0.12, 0.13, 0.06, 0.03) + bump(0.02, 0.1, 0.05, 0.014);
}
function steel(skew, material) {
  const pos = [], nrm = [], uv = [], index = [], id = (i, j) => j * (COLS + 1) + i;
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const x = (i / COLS - 0.5) * WIDE, y = (j / ROWS) * TALL, e = 0.001;
    pos.push(x, y, dent(x, y));
    nrm.push(...new THREE.Vector3(-(dent(x + e, y) - dent(x - e, y)) / (2 * e), -(dent(x, y + e) - dent(x, y - e)) / (2 * e), 1).normalize().toArray());
    uv.push(i / COLS, j / ROWS);
  }
  for (let j = 0; j < ROWS; j++) {
    // Walk along both edges of the row at once. The top edge gets a head start of `skew` columns.
    let low = 0, high = 0;
    while (low < COLS || high < COLS) {
      if (high < COLS && (high - low < skew || low === COLS || (skew === 0 && high <= low && (low + j) % 2))) { index.push(id(low, j), id(high + 1, j + 1), id(high, j + 1)); high++; }
      else if (low < COLS && (low <= high - skew || high === COLS)) { index.push(id(low, j), id(low + 1, j), id(high, j + 1)); low++; }
      else { index.push(id(low, j), id(high + 1, j + 1), id(high, j + 1)); high++; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return new THREE.Mesh(g, material);
}
function paint() {
  const el = Object.assign(document.createElement("canvas"), { width: 1024, height: 737 }), c = el.getContext("2d");
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = "#3f6a72"; c.fillRect(0, 0, 1024, 737);
  for (let i = 0; i < 260; i++) {                             // rust creeping in from the edges
    const edge = rnd() * 4 | 0, along = rnd(), into = rnd() ** 3 * 70, r = 3 + rnd() * 22;
    const [x, y] = [[along * 1024, into], [along * 1024, 737 - into], [into, along * 737], [1024 - into, along * 737]][edge];
    const k = c.createRadialGradient(x, y, 0, x, y, r);
    k.addColorStop(0, "rgba(94,48,22,.9)"); k.addColorStop(0.6, "rgba(120,66,32,.5)"); k.addColorStop(1, "rgba(120,66,32,0)");
    c.fillStyle = k; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(200,215,215,${0.08 + rnd() * 0.2})`; c.lineWidth = 0.7 + rnd(); const x = rnd() * 1024, y = rnd() * 737; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 120, y + (rnd() - 0.5) * 60); c.stroke(); }
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.34, metalness: 0.25, side: THREE.DoubleSide });
}

// Every triangle's corners in the model's own space, and its smallest angle in degrees.
function measure(object) {
  object.updateMatrixWorld(true);
  const back = object.matrixWorld.clone().invert(), list = [];
  object.traverse((o) => {
    if (!o.isMesh) return;
    const { index, attributes: { position } } = o.geometry;
    const m = back.clone().multiply(o.matrixWorld);
    for (let t = 0; t < index.count; t += 3) {
      const c = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(position, index.getX(t + k)).applyMatrix4(m));
      const angle = Math.min(...c.map((a, k) => new THREE.Vector3().subVectors(c[(k + 1) % 3], a).angleTo(new THREE.Vector3().subVectors(c[(k + 2) % 3], a))));
      list.push({ c, angle: THREE.MathUtils.radToDeg(angle) });
    }
  });
  return list;
}

/* GPUs shade pixels in 2 by 2 blocks, so a triangle that only clips a block still pays for four pixels.
   Counts those blocks for the front of the model at a set distance, on a 1080-pixel-high screen with a 60 degree view. */
const VIEW = { metres: 3, yaw: 0.5, pitch: 0.32 };
function shadingCost(tris, doubleSided) {
  const focal = 540 / Math.tan(Math.PI / 6);
  const box = new THREE.Box3().setFromPoints(tris.flatMap((t) => t.c)), mid = box.getCenter(new THREE.Vector3());
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)).multiplyScalar(VIEW.metres);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const m = camera.matrixWorldInverse.clone().multiply(new THREE.Matrix4().makeRotationY(VIEW.yaw)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
  let blocks = 0, pixels = 0;
  for (const { c } of tris) {
    let q = c.map((p) => { const v = p.clone().applyMatrix4(m); return [960 + (v.x * focal) / -v.z, 540 - (v.y * focal) / -v.z]; });
    const cross = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    const area = cross(q[0], q[1], ...q[2]);
    if (area > 0) { if (!doubleSided) continue; q = [q[0], q[2], q[1]]; }
    const inside = (x, y) => q.every((a, k) => cross(a, q[(k + 1) % 3], x, y) <= 0);
    const [xs, ys] = [0, 1].map((k) => q.map((p) => p[k]));
    const even = (v) => Math.floor(v / 2) * 2;
    for (let y = even(Math.min(...ys)); y <= Math.max(...ys); y += 2) for (let x = even(Math.min(...xs)); x <= Math.max(...xs); x += 2) {
      const n = inside(x + 0.5, y + 0.5) + inside(x + 1.5, y + 0.5) + inside(x + 0.5, y + 1.5) + inside(x + 1.5, y + 1.5);
      if (n) { blocks++; pixels += n; }
    }
  }
  return (blocks * 4) / pixels;
}

// A panel that paints its own slivers.
function entry(label, object, state, frame, doubleSided = false) {
  const tris = measure(object);
  const cost = shadingCost(tris, doubleSided);
  let group = null;
  const clear = () => { for (const o of group.children) o.geometry.dispose(); group.clear(); };
  const fill = new THREE.MeshBasicMaterial({ color: 0xe5132b, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, toneMapped: false });
  const line = new THREE.LineBasicMaterial({ color: 0xe5132b, toneMapped: false });
  const count = () => tris.filter((t) => t.angle < state.limit).length;
  const self = {
    label, object, frame,
    get note() { const n = count(); return `${n} slivers (${Math.round((n / tris.length) * 100)}%). At ${VIEW.metres} m, ${cost.toFixed(2)} pixels shaded for each one drawn`; },
    mark() {
      if (!group) return;
      clear();
      const bad = tris.filter((t) => t.angle < state.limit);
      if (!state.red || !bad.length) return;
      group.add(new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(bad.flatMap((t) => t.c)), fill),
        new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bad.flatMap(({ c: [a, b, d] }) => [a, b, b, d, d, a])), line));
    },
    setup({ table, object: o }) {
      group = new THREE.Group();
      group.position.copy(o.position);                        // beside the model, so the red isn't counted as its triangles
      table.add(group);
      self.mark();
      return { dispose() { clear(); group = null; fill.dispose(); line.dispose(); } };
    },
  };
  return self;
}

const BOX = { reach: 0.19, rise: 0.06 }, SHEET = { reach: 0.14, rise: 0.17 };
const START = { limit: LIMIT, red: true, edges: 0 };
let shown = [];
async function panels(state) {
  return [
    entry("Your parcel", await loadTestModel("b-parcel"), state, BOX),
    entry("Parcel, rebuilt", await rebuilt(state.edges), state, BOX),
    entry("Dented sheet, slivers", steel(5, paint()), state, SHEET, true),
    entry("Dented sheet, rebuilt", steel(0, paint()), state, SHEET, true),
  ];
}

const lesson = {
  id: "no-sliver-triangles",
  title: "No sliver triangles",
  intro: "Slivers in red, here any triangle whose smallest corner is under the angle you set. Both sheets have the same vertices and normals, joined up differently.",
  look: "Turn the red off and compare the shading on the two sheets. Where do the parcel's slivers come from, and what happens if it keeps a small bevel? Move the limit: how thin is too thin? Pixel costs are counted in code, assuming the GPU shades in 2 by 2 blocks from the starting angle. They are not timings. The rebuilt parcel also has far fewer triangles, so only the sheets change shape alone.",
  viewer: { wide: true, fit: "each" },
  distances: [3, 5, 10],
  spin: false,
  controls: [
    { key: "limit", label: "Sliver if under", type: "range", min: 1, max: 30, value: START.limit, format: (v) => `${v}°` },
    { key: "red", label: "Show slivers in red", type: "toggle", value: START.red },
    { key: "edges", label: "Rebuilt parcel's edges", type: "choice", value: 0, options: [[0, "Sharp"], [BEVEL, `${BEVEL * 1000} mm bevel`]] },
  ],
  update(state, { key, viewer }) {
    Object.assign(shown.state, state);
    if (key === "edges") {
      const list = shown, wanted = state.edges;
      rebuilt(wanted).then((object) => {
        if (shown !== list || list.state.edges !== wanted) return;
        list[1] = entry("Parcel, rebuilt", object, list.state, BOX);
        viewer.replace(1, { object, setup: list[1].setup, note: list[1].note });
      });
      return;
    }
    shown.forEach((p, i) => { p.mark(); viewer.replace(i, { note: p.note }); });
  },
  panels: async () => {
    nameSliders();
    const state = { ...START }, list = await panels(state);
    list.state = state;
    return (shown = list);
  },
};

let still = null;
export async function mount(stage) {
  still ??= panels({ ...START }).then((list) => renderStill(list.slice(0, 2), { fit: "each" }));
  mountCard(stage, await still, lesson);
}
