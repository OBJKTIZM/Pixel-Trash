/* Compressed meshes: real models packed several ways in the browser, with every size measured and every result unpacked again. */
import * as THREE from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { canvas, makeView, tile, turner } from "./lib/b08-kit.js";
import { kb, model, num, packSize, readGlb } from "./lib/b13-glb.js";
import { deltaIndex, deltaVertices, equal, indexBytes, join, meshoptTriangles, meshoptVertices, misses, quantize, rawVertices, reorder, sameTriangles, undeltaIndex, undeltaVertices } from "./lib/b13-pack.js";
import { STYLE, chip, freeScene, sceneOf } from "./lib/b13-view.js";

const IDS = ["jar", "bear", "drum", "bag", "shoe", "can"], START = { id: "jar", bits: 6, view: "model" };
const take = (a, wide, from) => { if (!a) return null; const out = new Float32Array(from.length * wide); from.forEach((v, i) => { for (let k = 0; k < wide; k++) out[i * wide + k] = a[v * wide + k]; }); return out; };

// Everything measured for one model. Bytes are real: each method makes the bytes, and each is turned back and compared.
async function measure(id, bits) {
  await MeshoptDecoder.ready;
  const glb = await readGlb(model(id).url), raw = [], plain = [], delta = [], meshV = [], meshI = [], parts = [];
  let deltaOk = true, meshOk = true, before = 0, after = 0, tris = 0, verts = 0, worst = 0, turn = 0;
  for (const p of glb.prims) {
    const n = p.pos.length / 3, r = reorder(p.index, n), g = { pos: take(p.pos, 3, r.from), nrm: take(p.nrm, 3, r.from), uv: take(p.uv, 2, r.from) }, q = quantize(g, bits), wide = n > 65535, size = wide ? 4 : 2;
    raw.push(rawVertices(p).bytes, indexBytes(p.index, wide));
    plain.push(q.bytes, indexBytes(r.index, wide));
    const dv = deltaVertices(q.bytes, q.stride), di = deltaIndex(r.index);
    delta.push(dv, di);
    deltaOk &&= equal(undeltaVertices(dv, q.stride), q.bytes) && equal(undeltaIndex(di), r.index);
    const mv = meshoptVertices(q.bytes, q.stride), mi = meshoptTriangles(r.index), backV = new Uint8Array(q.bytes.length), backI = new Uint8Array(r.index.length * size);
    meshV.push(mv); meshI.push(mi);
    try {
      MeshoptDecoder.decodeVertexBuffer(backV, backV.length / q.stride, q.stride, mv);
      MeshoptDecoder.decodeIndexBuffer(backI, r.index.length, size, mi);
      meshOk &&= equal(backV, q.bytes) && sameTriangles(wide ? new Uint32Array(backI.buffer) : new Uint16Array(backI.buffer), r.index);
    } catch { meshOk = false; }
    const t = p.index.length / 3;
    before += misses(p.index) * t; after += misses(r.index) * t; tris += t; verts += n;
    worst = Math.max(worst, q.worst); turn = Math.max(turn, q.turn);
    parts.push({ ...q, from: r.from, index: r.index, uv: g.uv });
  }
  const all = { raw: join(...raw), plain: join(...plain), delta: join(...delta), mesh: join(...meshV, ...meshI) };
  const zip = Object.fromEntries(await Promise.all(Object.entries(all).map(async ([k, b]) => [k, await packSize(b)])));
  return { all, zip, parts, deltaOk, meshOk, before: before / tris, after: after / tris, tris, verts, worst, turn, file: glb.bytes.length, pictures: glb.images.reduce((n, i) => n + i.bytes.length, 0) };
}

const CSS = `${STYLE}
.b13-mesh .b8-tiles{--n:2;--m:2;--h:clamp(220px,47vh,540px);--hm:180px}
.b13-mesh .row{display:grid;grid-template-columns:minmax(0,250px) minmax(0,1fr) 92px;gap:4px 12px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px;color:var(--ink)}
.b13-mesh .row small{display:block;font-size:12.5px;line-height:1.35;color:var(--mute)}
.b13-mesh .row b{text-align:right;font-variant-numeric:tabular-nums}.b13-mesh .row b small{font-weight:400}
.b13-mesh .bar{display:grid;gap:2px}.b13-mesh .bar i{display:block;height:13px;border-radius:4px;background:var(--mute)}.b13-mesh .bar i.z{background:var(--blue)}
.b13-mesh .none{font-size:13px;color:var(--mute);border:1px dashed var(--mute);border-radius:4px;padding:2px 8px;line-height:1.35}
.b13-mesh .legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--mute);margin-bottom:4px}
@media(max-width:700px){.b13-mesh .row{grid-template-columns:minmax(0,1fr) auto}.b13-mesh .row .bar,.b13-mesh .row .none{grid-column:1/-1;grid-row:2}}`;

const lesson = {
  id: "compressed-meshes",
  title: "Compressed meshes",
  intro: "One real model, packed several ways in this browser. Every size shown is measured, and every packed version is unpacked again and compared. meshopt's and Draco's own encoders were not run, because neither is here.",
  look: "Which step saves the most on this model, and is it the same step on the drinks can and the rubbish bag? Turn position detail down: when do you first see it in the shape, and what does it do to each bar? Switch to triangle order: what changed, and which bars does that help? Compare the mesh with the pictures in the same file: where would you spend effort first? The meshopt format row is an encoder written for this card from the published format, so meshopt's own encoder may get smaller or larger results. Draco works differently, so nothing here stands in for it. Sizes leave out the few bytes of scale, offset and file header.",
  controls: [
    { key: "id", label: "Model", type: "choice", value: START.id, options: IDS.map((id) => [id, model(id).name]) },
    { key: "bits", label: "Position detail", type: "range", min: 5, max: 16, value: START.bits, format: (v) => `${v} bits` },
    { key: "view", label: "View", type: "choice", value: START.view, options: [["model", "Model"], ["wire", "Wireframe"], ["order", "Triangle order"]] },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b13 b13-mesh" }), tiles = [tile("As in the file"), tile("Quantized and reordered")], row = el("div", { className: "b8-tiles" }, ...tiles.map((t) => t.fig)), bars = el("div", { className: "pt-card" }), extra = el("div", { className: "pt-card" });
    root.append(el("style", { textContent: CSS }), wrap);
    const booth = makeBooth(), look = { yaw: 0.45, pitch: 0.25 }, views = [null, null];
    let dead = false, turnNo = 0;
    wrap.append(el("div", { className: "b8-side", style: "--cols:minmax(0,1fr) minmax(0,1.25fr)" }, el("div", { style: "display:grid;gap:12px;min-width:0" }, row, extra), bars));
    const run = makeTiles(row, tiles.map((t, k) => ({ canvas: t.canvas, draw: (c) => views[k]?.draw(c, look) })), { turn: turner(look, -0.3, 1.2) });

    // Triangles colored by the order they are drawn in
    const ordered = (pos, index, sofar, total) => {
      const p = new Float32Array(index.length * 3), c = new Float32Array(index.length * 3), color = new THREE.Color();
      for (let i = 0; i < index.length; i++) { p.set([pos[index[i] * 3], pos[index[i] * 3 + 1], pos[index[i] * 3 + 2]], i * 3); if (i % 3 === 0) color.setHSL(0.86 * (sofar + i / 3) / total, 0.85, 0.5); color.toArray(c, i * 3); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
      g.computeVertexNormals();
      return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
    };
    async function build(id, m, k, view) {
      const glb = await readGlb(model(id).url), group = new THREE.Group();
      if (view === "order") {
        let n = 0;
        glb.prims.forEach((p, i) => { const q = m.parts[i]; group.add(k ? ordered(q.pos, q.index, n, m.tris) : ordered(p.pos, p.index, n, m.tris)); n += p.index.length / 3; });
        return group;
      }
      const scene = await sceneOf(model(id).url), meshes = [];
      scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
      for (const o of meshes) {
        const pos = o.geometry.attributes.position, i = glb.prims.findIndex((p) => p.pos.length === pos.array.length && p.pos[0] === pos.array[0] && p.pos[1] === pos.array[1]);
        if (k) {
          const q = m.parts[i], g = new THREE.BufferGeometry();
          g.setAttribute("position", new THREE.BufferAttribute(q.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(q.nrm, 3));
          if (q.uv) g.setAttribute("uv", new THREE.BufferAttribute(q.uv, 2));
          g.setIndex([...q.index]);
          o.geometry.dispose(); o.geometry = g;
        }
        if (view === "wire") {
          o.add(new THREE.LineSegments(new THREE.WireframeGeometry(o.geometry), new THREE.LineBasicMaterial({ color: 0x1a3fd0 })));
          for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose();
          o.material = new THREE.MeshStandardMaterial({ color: 0xd2d0cb, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
        }
      }
      return scene;
    }
    const line = (name, note, parts, most) => el("div", { className: "row" }, el("span", {}, name, el("small", {}, note)),
      el("div", { className: "bar" }, ...parts.map(([v, z]) => el("i", { className: z ? "z" : "", style: `width:${Math.max(0.5, (100 * v) / most)}%` }))),
      el("b", {}, ...parts.map(([v, z]) => (z ? el("span", { style: "display:block;color:var(--blue)", textContent: kb(v) }) : el("span", { style: "display:block", textContent: kb(v) })))));
    const notRun = (name, why) => el("div", { className: "row" }, el("span", {}, name), el("div", { className: "none", textContent: why }), el("b", { textContent: "not run" }));
    function draw(m) {
      const A = m.all, Z = m.zip, most = A.raw.length, ok = (good) => chip(good ? "ok" : "no", good ? "unpacked and equal" : "does not match");
      bars.replaceChildren(el("h3", { textContent: `${model(state.id).name}: mesh only, ${num(m.tris)} triangles, ${num(m.verts)} vertices` }),
        el("div", { className: "legend" }, el("span", {}, el("i", { className: "b8-key", style: "background:var(--mute)" }), "as stored"), el("span", {}, el("i", { className: "b8-key", style: "background:var(--blue)" }), "then gzip, measured here")),
        line("Raw", "32 bit floats for position, normal, UV. 16 bit indices.", [[A.raw.length], [Z.raw, 1]], most),
        line("Quantized", `Position in ${state.bits} of 16 bits, normal 8, UV 16. Reordered.`, [[A.plain.length], [Z.plain, 1]], most),
        line("Quantized, then delta coded", ok(m.deltaOk), [[A.delta.length], [Z.delta, 1]], most),
        line("Quantized, in meshopt's format", el("span", {}, "A small encoder made for this card. meshopt's decoder: ", ok(m.meshOk)), [[A.mesh.length], [Z.mesh, 1]], most),
        notRun("meshopt's own encoder", "Only its decoder is here. No size is shown."),
        notRun("Draco encoder", "Not here. No size is shown."));
      const best = Math.min(Z.delta, Z.mesh);
      extra.replaceChildren(el("h3", { textContent: "In the same file" }),
        el("table", { className: "pt-table" }, el("tbody", {}, ...[["Whole GLB", kb(m.file)], ["Pictures inside it", kb(m.pictures)], ["Raw mesh", kb(A.raw.length)], ["Smallest mesh measured here", `${kb(best)}, ${Math.round((100 * best) / A.raw.length)}% of raw`], ["Vertices worked out per triangle", `${m.before.toFixed(2)} before, ${m.after.toFixed(2)} after reordering`]].map(([a, b]) => el("tr", {}, el("td", { textContent: a }), el("td", { className: "num", textContent: b }))))),
        el("p", { className: "fine", textContent: "The last line counts misses in a simple 16 entry cache, first in, first out." }));
      tiles[0].say(`${kb(A.raw.length)} raw`, state.view === "order" ? "Red is drawn first, pink last" : "The original");
      tiles[1].say(`${kb(A.plain.length)} before packing`, state.view === "order" ? "Red is drawn first, pink last" : `Moved up to ${(m.worst * 1000).toFixed(m.worst < 0.0001 ? 3 : 2)} mm, normals up to ${m.turn.toFixed(1)}°`);
    }
    async function apply() {
      const mine = ++turnNo, s = { ...state };
      bars.style.opacity = 0.6;
      const m = await measure(s.id, s.bits);
      if (dead || mine !== turnNo) return;
      draw(m);
      bars.style.opacity = 1;
      const objects = [await build(s.id, m, 0, s.view), await build(s.id, m, 1, s.view)];
      if (dead || mine !== turnNo) { objects.forEach(freeScene); return; }
      objects.forEach((o, k) => { views[k]?.free(); views[k] = makeView(booth, o, { pad: 1.04 }); });
      run.schedule();
    }
    await apply();
    return { update: apply, dispose() { dead = true; run.dispose(); for (const v of views) v?.free(); booth.free(); } };
  },
};

let still = null;
async function makeStill() {
  const booth = makeBooth(), out = canvas(640, 400), x = out.getContext("2d"), c = canvas(240, 400);
  const v = makeView(booth, await sceneOf(model("jar").url), { pad: 1.1 });
  v.draw(c, { yaw: 0.45, pitch: 0.25 }); v.free(); booth.free();
  x.fillStyle = "#17191b"; x.fillRect(0, 0, 640, 400);
  x.drawImage(c, 400, 0);
  const m = await measure("jar", 12);
  [["raw", m.all.raw.length], ["raw, gzip", m.zip.raw], ["quantized, gzip", m.zip.plain], ["reordered, delta, gzip", m.zip.delta]].forEach(([t, n], i) => {
    const y = 24 + i * 78;
    x.fillStyle = "#d8dad8"; x.font = "500 25px 'IBM Plex Sans', sans-serif"; x.textAlign = "left"; x.fillText(`${t}: ${kb(n)}`, 22, y + 22);
    x.fillStyle = i ? "#8aa6ff" : "#8c9094"; x.fillRect(22, y + 34, (356 * n) / m.all.raw.length, 24);
  });
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
