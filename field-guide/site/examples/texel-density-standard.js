/* Texel density standard: one checker across three assets, with matched and unmatched texture sizes.
   Density is measured from each model's own UVs, triangle by triangle. */
import * as THREE from "three";
import { loadTestModel } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { contactPatch, disposeScene, el, makeBooth, makeTiles, rng, sun } from "./lib/pilotb-booth.js";

const ASSETS = [["Drinks can", "a-drinks-can"], ["Aerosol can", "e-aerosol-can"], ["Parcel", "b-parcel"]];
const SQUARE = 16;                  // texture pixels per checker square
const fmt = (n) => Math.round(n).toLocaleString();

/* For every triangle: how much UV one metre covers, along U and along V. */
function measure(mesh) {
  const { position, uv } = mesh.geometry.attributes, index = mesh.geometry.index, list = [];
  const p = [0, 1, 2].map(() => new THREE.Vector3()), t = [0, 1, 2].map(() => new THREE.Vector2());
  const a = new THREE.Vector3(), b = new THREE.Vector3(), du = new THREE.Vector3(), dv = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    for (let k = 0; k < 3; k++) { const v = index.getX(i + k); p[k].fromBufferAttribute(position, v).applyMatrix4(mesh.matrixWorld); t[k].fromBufferAttribute(uv, v); }
    a.subVectors(p[1], p[0]); b.subVectors(p[2], p[0]);
    const u1 = t[1].x - t[0].x, v1 = t[1].y - t[0].y, u2 = t[2].x - t[0].x, v2 = t[2].y - t[0].y, det = u1 * v2 - u2 * v1;
    const area = new THREE.Vector3().crossVectors(a, b).length() / 2;
    if (Math.abs(det) < 1e-12 || area < 1e-12) continue;
    du.copy(a).multiplyScalar(v2 / det).addScaledVector(b, -v1 / det);      // metres per whole U
    dv.copy(a).multiplyScalar(-u2 / det).addScaledVector(b, u1 / det);
    list.push({ u: 1 / du.length(), v: 1 / dv.length(), area });
  }
  return list;
}
const average = (list, key) => list.reduce((s, x) => s + x[key] * x.area, 0) / list.reduce((s, x) => s + x.area, 0);

async function loadAsset([label, file]) {
  const model = await loadTestModel(file), parts = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const { map } = o.material;
    if (!o.geometry.attributes.uv || !map) return;
    const tris = measure(o);
    parts.push({ mesh: o, tris, u: average(tris, "u"), v: average(tris, "v"), own: [map.image.width, map.image.height], maps: map });
  });
  const box = new THREE.Box3().setFromObject(model);
  return { label, model, parts, box, size: box.getSize(new THREE.Vector3()) };
}

/* Texture sizes for one asset. An asset with several materials shares one 512 × 512 sheet, split by area. */
const SHEET = 512;
function sizes(asset, mode, density) {
  if (mode === "own") return asset.parts.map((p) => p.own);
  if (mode === "match") return asset.parts.map((p) => [Math.max(1, Math.round(density / p.u)), Math.max(1, Math.round(density / p.v))]);
  if (asset.parts.length === 1) return [[SHEET, SHEET]];
  const k = SHEET / Math.sqrt(asset.parts.reduce((s, p) => s + 1 / (p.u * p.v), 0));
  return asset.parts.map((p) => [Math.max(1, Math.round(k / p.u)), Math.max(1, Math.round(k / p.v))]);
}
function results(asset, list) {
  const all = asset.parts.flatMap((p, i) => p.tris.map((t) => ({ u: t.u * list[i][0], v: t.v * list[i][1], area: t.area })));
  const values = all.flatMap((t) => [[t.u, t.area], [t.v, t.area]]).sort((x, y) => x[0] - y[0]), total = values.reduce((s, x) => s + x[1], 0);
  // The middle 98% of the surface, so a few slivers in rounded edges don't set the range.
  const at = (f) => { let s = 0; for (const [v, a] of values) { s += a; if (s >= f * total) return v; } return values.at(-1)[0]; };
  const mean = Math.sqrt(list.reduce((s, [w, h], i) => s + w * h * asset.parts[i].tris.reduce((q, t) => q + t.u * t.v * t.area, 0), 0) / asset.parts.reduce((s, p) => s + p.tris.reduce((q, t) => q + t.area, 0), 0));
  return { mean, low: at(0.01), high: at(0.99), pixels: list.reduce((s, [w, h]) => s + w * h, 0) };
}

// Checker with scuffed squares and a stronger line every four squares, so the pixel grid stays readable.
function checker(w, h, [a, b]) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d"), r = rng(5);
  for (let j = 0; j * SQUARE < h; j++) for (let i = 0; i * SQUARE < w; i++) {
    x.fillStyle = (i + j) % 2 ? a : b;
    x.fillRect(i * SQUARE, j * SQUARE, SQUARE, SQUARE);
    x.fillStyle = `rgba(0,0,0,${r() * 0.07})`;
    x.fillRect(i * SQUARE, j * SQUARE, SQUARE, SQUARE);
  }
  x.fillStyle = "#d8452b";
  for (let i = 0; i < w; i += SQUARE * 4) x.fillRect(i, 0, 2, h);
  for (let j = 0; j < h; j += SQUARE * 4) x.fillRect(0, h - 2 - j, w, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const TINTS = { left: ["#f1efe8", "#4c5560"], match: ["#f1efe8", "#2f6f6a"] };

/* One asset on its own canvas. Every canvas uses the same camera, so a metre is the same size in all of them. */
const VIEW = 0.27;                  // metres of height shown
function makeTile(booth, source, tint) {
  const scene = new THREE.Scene(), table = new THREE.Group(), model = source.model.clone(true), made = [];
  scene.environment = booth.roomEnv;
  scene.environmentIntensity = 0.55;
  sun(scene, { span: 0.32, position: [-0.5, 0.9, 0.8], intensity: 1.9 });
  const center = source.box.getCenter(new THREE.Vector3());
  model.position.x -= center.x; model.position.z -= center.z;
  table.add(model);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShadowMaterial({ opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const patch = contactPatch(source.size.x * 1.35, source.size.z * 1.35, 0.5);
  table.add(patch);
  scene.add(table, floor);
  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const originals = [];
  source.model.traverse((o) => { if (o.isMesh) originals.push(o); });
  const painted = source.parts.map((p) => {
    const mesh = meshes[originals.indexOf(p.mesh)];
    mesh.material = new THREE.MeshStandardMaterial({ roughness: 0.75 });
    made.push(mesh.material);
    return mesh;
  });
  for (const m of meshes) if (!painted.includes(m)) { m.material = new THREE.MeshStandardMaterial({ color: 0x9b9d9f, roughness: 0.6 }); made.push(m.material); }
  const camera = new THREE.PerspectiveCamera(5, 1, 0.5, 30);
  return {
    source, box: source.size,
    paint(list) { painted.forEach((m, i) => { m.material.map?.dispose(); m.material.map = checker(list[i][0], list[i][1], tint); m.material.needsUpdate = true; }); },
    draw(canvas, { yaw, pitch, view = VIEW }) {
      table.rotation.y = yaw;
      const d = view / 2 / Math.tan(THREE.MathUtils.degToRad(2.5));
      camera.position.set(0, 0.074 + Math.sin(pitch) * d, Math.cos(pitch) * d);
      camera.lookAt(0, 0.074, 0);
      booth.shoot(scene, camera, canvas);
    },
    free() { for (const m of made) m.map?.dispose(); disposeScene(scene); },
  };
}

const STYLE = `.pb-density{display:grid;gap:12px;border-radius:12px}
.pb-density:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.pb-density h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0 0 5px}
.pb-density .pb-line{display:grid;grid-template-columns:1fr 1fr 2.1fr;gap:8px}
.pb-density figure{margin:0;min-width:0}
:where(.pb-density figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.pb-density canvas{display:block;width:100%;height:clamp(180px,27vh,320px)}
.pb-density figcaption{padding:8px 2px 0;font-size:13px;line-height:1.4;color:var(--faint);border-top:1px solid var(--line)}
.pb-density figcaption b{color:var(--ink);font-size:15px}
.pb-density figcaption span{display:block}
.pb-density strong{color:var(--ink);font-variant-numeric:tabular-nums}
@media(max-width:700px){.pb-density .pb-line{grid-template-columns:1fr 1fr}.pb-density figure:last-child{grid-column:1/-1}}`;

const START = { scheme: "sheet", density: 1024 };
const lesson = {
  id: "texel-density-standard",
  title: "Texel density standard",
  intro: "The same checker on three of your models, all drawn to the same scale. One square is always 16 texture pixels. Drag to turn them.",
  look: "Compare the squares across each row. Where would a label look sharp on one object and blurred on its neighbor? Are the squares still square everywhere? Try your models' own texture sizes, then find a density that would suit the whole set. Plain gray parts have no UVs, so they aren't measured. In the one-sheet row the parcel's five materials share the sheet by area: that split is worked out here, not how the file is packed. Matched textures use exact sizes: real ones are often rounded to powers of two.",
  controls: [
    { key: "scheme", label: "Top row", type: "choice", value: START.scheme, options: [["sheet", "One 512 × 512 sheet each"], ["own", "Your models' own textures"]] },
    { key: "density", label: "Bottom row", type: "range", min: 256, max: 2048, step: 64, value: START.density, format: (v) => `${fmt(v)} px per meter` },
  ],
  async body(root, { state }) {
    const assets = await Promise.all(ASSETS.map(loadAsset));
    const booth = makeBooth(), look = { yaw: 0.45, pitch: 0.26 }, tiles = [];
    const wrap = el("div", { className: "pb-density" });
    const row = (tint) => {
      const title = el("h3"), line = el("div", { className: "pb-line" });
      const items = assets.map((a) => {
        const t = Object.assign(makeTile(booth, a, tint), { canvas: el("canvas"), cap: el("figcaption") });
        line.append(el("figure", {}, t.canvas, t.cap));
        tiles.push(t);
        return t;
      });
      wrap.append(el("div", {}, title, line));
      return { title, items };
    };
    const top = row(TINTS.left), bottom = row(TINTS.match);
    root.append(el("style", { textContent: STYLE }), wrap);
    const fill = ({ title, items }, mode, text) => {
      const means = items.map((t) => {
        const list = sizes(t.source, mode, state.density), r = results(t.source, list);
        t.paint(list);
        const dims = [...new Set(list.map(([w, h]) => `${w} × ${h}`))];
        const note = mode === "sheet" && list.length > 1 ? "One 512 × 512 sheet, split by area" : `${list.length > 1 ? `${list.length} textures: ` : "Texture "}${dims.slice(0, 3).join(", ")}${dims.length > 3 ? " and more" : ""}`;
        const varies = r.high / r.low > 1.05;
        t.cap.replaceChildren(el("b", { textContent: t.source.label }), el("span", {}, el("strong", { textContent: `${fmt(r.mean)} px per meter` }), varies ? `, from ${fmt(r.low)} to ${fmt(r.high)}` : ", even"), el("span", { textContent: `${note} · ${fmt(r.pixels / 1000)}k pixels` }));
        return r.mean;
      });
      title.textContent = `${text}: densest is ${(Math.max(...means) / Math.min(...means)).toFixed(1)}× the sparsest`;
    };
    const apply = (key) => {
      if (key !== "density") fill(top, state.scheme, state.scheme === "own" ? "Your models' own textures" : "One 512 × 512 sheet each");
      if (key !== "scheme") fill(bottom, "match", `Matched to ${fmt(state.density)} px per meter`);
    };
    apply();
    // Narrow screens show more meters, in every canvas at once, so the parcel still fits.
    const view = () => Math.max(VIEW, 0.49 * top.items[2].canvas.height / top.items[2].canvas.width);
    const run = makeTiles(wrap, tiles.map((t) => ({ canvas: t.canvas, draw: (c) => t.draw(c, { ...look, view: view() }) })), {
      turn(dx, dy) { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, 0.02, 1.2); },
    });
    return {
      update(_, key) { apply(key); run.schedule(); },
      dispose() { run.dispose(); for (const t of tiles) t.free(); for (const a of assets) { for (const p of a.parts) p.maps.dispose(); disposeScene(a.model); } booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const assets = await Promise.all(ASSETS.map(loadAsset)), booth = makeBooth();
  const sheet = el("canvas", { width: 640, height: 400 }), x = sheet.getContext("2d");
  ["sheet", "match"].forEach((mode, j) => {
    let at = 0;
    assets.forEach((a, i) => {
      const w = [140, 140, 360][i], cell = el("canvas", { width: w, height: 200 }), t = makeTile(booth, a, mode === "sheet" ? TINTS.left : TINTS.match);
      t.paint(sizes(a, mode, START.density));
      t.draw(cell, { yaw: 0.45, pitch: 0.26 });
      x.drawImage(cell, at, j * 200);
      at += w;
      t.free();
    });
  });
  for (const a of assets) { for (const p of a.parts) p.maps.dispose(); disposeScene(a.model); }
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= await makeStill();
  mountCard(stage, still, lesson);
}
