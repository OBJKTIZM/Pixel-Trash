/* Compressed meshes: real models packed several ways in the browser, with every size measured and every result unpacked again. */
import * as THREE from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { makeBooth } from "../../app/booth.js";
import { makeView } from "../../examples/lib/b08-kit.js";
import { kb, model, num, packSize, readGlb } from "../../examples/lib/b13-glb.js";
import { deltaIndex, deltaVertices, equal, indexBytes, join, meshoptTriangles, meshoptVertices, misses, quantize, rawVertices, reorder, sameTriangles, undeltaIndex, undeltaVertices } from "../../examples/lib/b13-pack.js";
import { freeScene, sceneOf } from "../../examples/lib/b13-view.js";

const IDS = ["jar", "bear", "drum", "bag", "shoe", "can"];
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

/* ---------- The chart ---------- */
const colorOf = (canvas, css) => { canvas.style.color = css; const c = getComputedStyle(canvas).color; canvas.style.color = ""; return c; };
function wrapped(x, text, wide) {
  const out = [""];
  for (const word of text.split(" ")) { const next = `${out.at(-1)} ${word}`.trim(); if (out.at(-1) && x.measureText(next).width > wide) out.push(word); else out[out.length - 1] = next; }
  return out;
}
// Each way of packing: name, what it is, bytes as stored, bytes after gzip, and whether it unpacked to the same numbers.
const methods = (m, bits) => [
  { name: "Raw", note: "32 bit floats for position, normal, UV. 16 bit indices.", size: m.all.raw.length, zip: m.zip.raw },
  { name: "Quantized", note: `Position in ${bits} of 16 bits, normal 8, UV 16. Reordered.`, size: m.all.plain.length, zip: m.zip.plain },
  { name: "Quantized, then delta coded", note: "Each number is stored as a step from the one before.", size: m.all.delta.length, zip: m.zip.delta, ok: m.deltaOk },
  { name: "Quantized, in meshopt's format", note: "A small encoder made for this card, read by meshopt's decoder.", size: m.all.mesh.length, zip: m.zip.mesh, ok: m.meshOk },
  { name: "meshopt's own encoder", none: "Only its decoder is here. No size is shown." },
  { name: "Draco encoder", none: "No Draco encoder is here. No size is shown." },
];
const same = (ok) => (ok ? "unpacked and equal" : "does not match");
function drawBars(canvas, list) {
  const x = canvas.getContext("2d"), W = canvas.clientWidth, H = canvas.clientHeight, k = canvas.width / W, font = getComputedStyle(canvas).fontFamily;
  const c = Object.fromEntries(["ink", "soft", "faint", "mute", "blue"].map((n) => [n, colorOf(canvas, `var(--${n})`)])), yes = colorOf(canvas, "light-dark(#11703f,#63d69c)"), no = colorOf(canvas, "light-dark(#b3301a,#ff9c84)");
  x.setTransform(k, 0, 0, k, 0, 0);
  x.clearRect(0, 0, W, H);
  const P = Math.min(16, W * 0.05), most = list[0].size, wide = W - P * 2, values = H > 260 ? 62 : 0, gap = 8, bar = H > 260 ? Math.min(14, Math.max(8, H / 48)) : Math.max(3, H / 26);
  const text = (t, px, py, color, size = 13, align = "left") => { x.font = `${size}px ${font}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = "alphabetic"; x.fillText(t, px, py); };
  const plan = (notes) => list.map((r) => { x.font = `12px ${font}`; const lines = !notes ? [] : wrapped(x, r.none ? "" : r.note, wide).filter(Boolean); return { ...r, lines, tall: (values ? 18 : 0) + lines.length * 15 + (notes && r.ok !== undefined ? 15 : 0) + (r.none ? (values ? (notes ? 44 : 30) : bar * 2 + 3) : bar * 2 + 3 + (lines.length ? 5 : 0)) }; });
  let rows = plan(true), sum = rows.reduce((n, r) => n + r.tall, 0);
  if (sum + gap * 7 > H) { rows = plan(false); sum = rows.reduce((n, r) => n + r.tall, 0); }
  const space = Math.min(44, Math.max(2, (H - sum) / (rows.length + 1)));
  let y = space;
  for (const r of rows) {
    let at = y;
    if (values) { text(r.name, P, at + 13, c.soft, 14); at += 18; }
    if (r.lines.length || (r.ok !== undefined && rows[0].lines.length)) {
      for (const l of r.lines) { text(l, P, at + 11, c.faint, 12); at += 15; }
      if (r.ok !== undefined) { text(same(r.ok), P, at + 11, r.ok ? yes : no, 12); at += 15; }
      at += 5;
    } else if (values && r.ok !== undefined && W > 300) text(same(r.ok), W - P, at + bar * 1.5 + 7.5, r.ok ? yes : no, 12, "right");
    if (r.none) {
      const two = values && rows[0].lines.length > 0, tall = two ? 40 : values ? 24 : bar * 2 + 3;
      x.strokeStyle = c.faint; x.lineWidth = 1; x.setLineDash([4, 4]); x.strokeRect(P + 0.5, at + 0.5 + (values ? 2 : 0), wide - 1, tall); x.setLineDash([]);
      if (two) { text("Not run. No size is shown.", P + 8, at + 18, c.faint, 12); text(r.none.replace(" No size is shown.", ""), P + 8, at + 34, c.faint, 12); } else if (values) { x.font = `12px ${font}`; const t = `Not run. ${r.none}`; text(x.measureText(t).width < wide - 14 ? t : "Not run. No size is shown.", P + 8, at + 18, c.faint, 12); }
    } else for (const [v, color, i] of [[r.size, c.mute, 0], [r.zip, c.blue, 1]]) {
      const w = Math.max(2, ((wide - values) * v) / most), py = at + i * (bar + 3);
      x.fillStyle = color; x.beginPath(); x.roundRect(P, py, w, bar, 3); x.fill();
      if (values) text(kb(v), P + w + 7, py + bar / 2 + 4.5, i ? c.blue : c.ink, 12);
    }
    y += r.tall + space;
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
}

export default {
  title: "Compressed meshes",
  intro: "One real model, packed several ways in this browser. Every size is measured, and every packed version is unpacked again and compared. meshopt's and Draco's own encoders are not here, so they were not run.",
  about: "Mesh data gets much smaller for download when positions use fewer bits, values are stored as steps from the one before, and the order repeats well. Fewer bits move the vertices a little. Meshopt and Draco are two common formats for this. The pictures in the same file can be larger than the mesh.",
  notes: "The meshopt format row is an encoder written for this card from the published format, so meshopt's own encoder may get smaller or larger results. Draco works differently, so nothing here stands in for it. Sizes leave out the few bytes of scale, offset and file header. Vertices worked out per triangle counts misses in a simple 16 entry cache, first in, first out.",
  tools: [
    { key: "id", label: "Model", type: "choice", value: "jar", options: IDS.map((id) => [id, model(id).name]) },
    { key: "bits", label: "Position detail", type: "slider", min: 5, max: 16, value: 6, format: (v) => `${v} bits` },
    { key: "view", label: "View", type: "choice", value: "model", options: [["model", "Model"], ["wire", "Wireframe"], ["order", "Triangle order"]] },
  ],
  async start(state, kit) {
    const booth = makeBooth(), look = { yaw: 0.45, pitch: 0.25 }, views = [null, null];
    let now = null, shown = null, turnNo = 0;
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
    async function apply() {
      const mine = ++turnNo, s = { ...state };
      if (now) kit.say("Packing");
      const m = await measure(s.id, s.bits);
      if (mine !== turnNo) return;
      const objects = [await build(s.id, m, 0, s.view), await build(s.id, m, 1, s.view)];
      if (mine !== turnNo) { objects.forEach(freeScene); return; }
      objects.forEach((o, k) => { views[k]?.free(); views[k] = makeView(booth, o, { pad: 1.04 }); });
      now = m; shown = s;
      kit.say("");
      kit.refresh();
    }
    await apply();
    const order = () => (shown.view === "order" ? "Red is drawn first, pink last" : "");
    return {
      look, lo: -0.3, hi: 1.2,
      windows: [
        { label: "As in the file", aspect: 0.75, lines: () => [`${kb(now.all.raw.length)} raw`, order() || "The original"], draw: (c, l) => views[0]?.draw(c, l) },
        { label: "Quantized and reordered", aspect: 0.75, lines: () => [`${kb(now.all.plain.length)} before packing`, order() || `Moved up to ${(now.worst * 1000).toFixed(now.worst < 0.0001 ? 3 : 2)} mm, normals up to ${now.turn.toFixed(1)}°`], draw: (c, l) => views[1]?.draw(c, l) },
        { label: () => `${model(shown.id).name}, mesh only`, aspect: 0.75, lines: () => ["Gray: as stored", "Blue: then gzip, measured here"], draw: (c) => drawBars(c, methods(now, shown.bits)) },
      ],
      numbers() {
        const best = Math.min(now.zip.delta, now.zip.mesh), raw = now.all.raw.length;
        return [["Triangles, vertices", `${num(now.tris)}, ${num(now.verts)}`], ["Whole GLB", kb(now.file)], ["Pictures inside it", kb(now.pictures)], ["Raw mesh", kb(raw)], ["Smallest measured", `${kb(best)}, ${Math.round((100 * best) / raw)}% of raw`], ["Vertices per triangle", `${now.before.toFixed(2)}, reordered ${now.after.toFixed(2)}`], ["meshopt's encoder", "not run"], ["Draco encoder", "not run"]];
      },
      table: () => ({ head: ["Mesh only", "As stored", "Then gzip", "Of raw", "Unpacked again"], rows: methods(now, shown.bits).map((r) => (r.none ? [r.name, "not run", "not run", "", r.none] : [r.name, kb(r.size), kb(r.zip), `${Math.round((100 * r.zip) / now.all.raw.length)}%`, r.ok === undefined ? "not packed" : same(r.ok)])) }),
      update: apply,
    };
  },
};
