/* Detail split rule: a food tin colored by where each detail lives, and the finished tin, with each layer on a switch.
   The normal map is worked out from a height for every pixel. Which pixels count as "bump" comes from that map's tilt. */
import * as THREE from "three";
import { el, makeBooth } from "../../app/booth.js";
import { raster, spread } from "../../examples/lib/b07-bake.js";
import { canvasOf, inBands, lowGeometry, makeScene, num, once, stitch, texture, work } from "../../examples/lib/b07-view.js";
import { tinDent } from "../../examples/lib/b07-props.js";

const W = 1024, BUMP = 22;                                // BUMP: degrees of tilt that count as a bump
const COLORS = { mesh: "#2f6fd6", normal: "#e0a012", print: "#c53b7c", left: "#1f9a6c", none: "#b9b7b0" };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Label art, in the label's own layout: the front is the middle.
function labels() {
  const size = [1024, 408], make = () => { const c = el("canvas", { width: size[0], height: size[1] }); return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const [a, x] = make(), [b, y] = make();
  x.fillStyle = "#8c1f1a"; x.fillRect(0, 0, 1024, 64); x.fillRect(0, 344, 1024, 64);
  x.fillStyle = "#e0b23c"; x.fillRect(0, 64, 1024, 10); x.fillRect(0, 334, 1024, 10);
  for (const cx of [512, 0, 1024]) {
    x.textAlign = "center"; x.fillStyle = "#8c1f1a"; x.font = '800 84px Archivo, "Arial Black", Arial, sans-serif';
    x.fillText("TORVAL", cx, 158, 330);
    // Three beans and a leaf.
    for (const [bx, by, t, s] of [[-64, 238, -0.5, 1], [6, 258, 0.2, 1.1], [76, 232, 0.7, 0.95]]) {
      x.save(); x.translate(cx + bx, by); x.rotate(t); x.scale(s, s);
      x.fillStyle = "#b4532a"; x.beginPath(); x.ellipse(0, 0, 46, 27, 0, 0, 7); x.fill();
      x.fillStyle = "#dd8450"; x.beginPath(); x.ellipse(-8, -9, 28, 8, -0.2, 0, 7); x.fill();
      x.restore();
    }
    x.fillStyle = "#fdf3dc"; x.font = "700 36px Arial, sans-serif"; x.fillText("BAKED BEANS", cx, 390); x.fillText("IN TOMATO SAUCE", cx, 46, 330);
  }
  x.fillStyle = "#3c3a36"; for (let i = 0, at = 232; at < 306; i++) { const w = 2 + ((i * 7) % 5); x.fillRect(at, 232, w, 62); at += w + 3 + ((i * 3) % 4); }
  x.textAlign = "left"; x.font = "700 28px Arial, sans-serif"; x.fillText("400 g e", 696, 130);
  // Small print, recycling marks and a nutrition table: left out of the texture.
  y.fillStyle = "#3c3a36"; y.font = "7px Arial, sans-serif";
  for (let l = 0; l < 20; l++) y.fillText("Beans (51%), tomatoes (34%), water, sugar, spirit vinegar, salt, spices.".slice((l * 5) % 22, ((l * 5) % 22) + 44), 692, 150 + l * 9);
  for (let l = 0; l < 9; l++) { y.fillRect(232, 100 + l * 13, 120, 1); y.fillText(["Energy 331 kJ", "Fat 0.2 g", "of which saturates", "Carbohydrate", "Sugars 4.7 g", "Fiber 3.7 g", "Protein 4.7 g", "Salt 0.6 g", "Per 100 g"][l], 234, 109 + l * 13); }
  const data = (ctx) => ({ w: size[0], h: size[1], data: ctx.getImageData(0, 0, ...size).data });
  return { label: data(x), fine: data(y) };
}

// Heights to a tangent-space normal map, and how far each pixel tilts from flat.
function normals(h, on, density) {
  const img = new ImageData(W, W), tilt = new Float32Array(W * W), full = new Float32Array(h);
  spread(full, 1, on, W, 3);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const o = j * W + i, l = j * W + Math.max(0, i - 1), r = j * W + Math.min(W - 1, i + 1), u = Math.max(0, j - 1) * W + i, d = Math.min(W - 1, j + 1) * W + i;
    const x = on[o] ? (full[l] - full[r]) * density / 2 : 0, y = on[o] ? (full[d] - full[u]) * density / 2 : 0, k = 1 / Math.hypot(x, y, 1);
    img.data.set([(x * k * 0.5 + 0.5) * 255, (y * k * 0.5 + 0.5) * 255, (k * 0.5 + 0.5) * 255, 255], o * 4);
    tilt[o] = Math.acos(k) * 180 / Math.PI;
  }
  return { canvas: canvasOf(img, W), tilt };
}

const source = once(async () => {
  await document.fonts?.ready;
  const shapes = await work("low", { shape: "tin", size: W }), bands = await inBands("paint", W, { name: "tin", low: shapes.flat, ...labels() });
  const all = (k, T) => stitch(bands.map((b) => b[k]), T), r = raster(shapes.flat, W), on = new Uint8Array(W * W);
  for (let o = 0; o < W * W; o++) on[o] = r.tri[o] >= 0 ? 1 : 0;
  const image = (k) => { const d = all(k, Uint8ClampedArray); spread(d, 4, on, W, 3); return canvasOf(d, W); };
  const part = all("part", Uint8Array), inked = all("inked", Uint8Array), left = all("left", Uint8Array);
  const n0 = normals(all("h0", Float32Array), on, shapes.density), n1 = normals(all("h1", Float32Array), on, shapes.density);
  // Where each pixel's detail lives: 1 mesh, 2 normal map, 3 print, 4 left out.
  const where = new Uint8Array(W * W), count = [0, 0, 0, 0, 0], p = [0, 0, 0];
  let total = 0;
  for (let o = 0; o < W * W; o++) {
    if (!on[o]) continue;
    total++;
    const f = r.tri[o], w = 1 - r.b1[o] - r.b2[o];
    for (let k = 0; k < 3; k++) p[k] = shapes.flat.pos[f * 9 + k] * w + shapes.flat.pos[f * 9 + 3 + k] * r.b1[o] + shapes.flat.pos[f * 9 + 6 + k] * r.b2[o];
    const dented = part[o] === 0 && tinDent(Math.atan2(p[0], p[2]), p[1]) > 0.003;
    where[o] = part[o] === 1 || part[o] === 4 || dented ? 1 : left[o] ? 4 : n0.tilt[o] > BUMP ? 2 : inked[o] ? 3 : 0;
    count[where[o]]++;
  }
  return { shapes, where, on, share: count.map((c) => c / total), bare: image("bare"), print: image("print"), all: image("all"), orm: image("orm"), n0: n0.canvas, n1: n1.canvas };
});

function codeMap(src, state, img) {
  const keys = ["none", "mesh", "normal", "print", "left"], on = [true, state.mesh, state.normal, state.print, true], c = keys.map((k) => rgb(COLORS[k]));
  for (let o = 0; o < W * W; o++) { const k = src.where[o], q = on[k] ? c[k] : c[0]; img.data.set([q[0], q[1], q[2], 255], o * 4); }
  return img;
}

function buildScenes(booth, src) {
  const g = { full: lowGeometry(src.shapes.full), plain: lowGeometry(src.shapes.plain), extra: lowGeometry(src.shapes.extra, { tangents: null }) };
  const tex = { bare: texture(src.bare, true), print: texture(src.print, true), all: texture(src.all, true), orm: texture(src.orm), n0: texture(src.n0), n1: texture(src.n1) };
  const img = new ImageData(W, W), codeCanvas = el("canvas", { width: W, height: W }), code = texture(codeCanvas, true);
  const coded = new THREE.Mesh(g.full, new THREE.MeshStandardMaterial({ map: code, roughness: 0.75 }));
  const final = new THREE.Mesh(g.full, new THREE.MeshStandardMaterial({ map: tex.print, normalMap: tex.n0, roughnessMap: tex.orm, metalnessMap: tex.orm, roughness: 1, metalness: 1 }));
  const extras = [new THREE.Mesh(g.extra, new THREE.MeshStandardMaterial({ color: COLORS.left, roughness: 0.75 })), new THREE.Mesh(g.extra, new THREE.MeshStandardMaterial({ color: 0xa5a29c, roughness: 0.35, metalness: 1 }))];
  const scenes = [coded, final].map((m, i) => {
    const group = new THREE.Group();
    group.add(m, extras[i]);
    m.castShadow = m.receiveShadow = true;
    return makeScene(booth, group, { span: 0.1, patch: [0.14, 0.14], frame: { target: [0, 0.052, 0], reach: 0.046, rise: 0.072 }, envPower: i ? 0.85 : 0.7, floor: i ? 0xb3aea6 : 0xc6c5c1 });
  });
  return {
    scenes,
    set(state) {
      coded.geometry = final.geometry = state.mesh ? g.full : g.plain;
      extras[0].visible = extras[1].visible = state.left && state.mesh;
      codeCanvas.getContext("2d").putImageData(codeMap(src, state, img), 0, 0);
      code.needsUpdate = true;
      final.material.normalMap = state.normal ? (state.left ? tex.n1 : tex.n0) : null;
      final.material.map = state.print ? (state.left ? tex.all : tex.print) : tex.bare;
      final.material.needsUpdate = true;
    },
  };
}

const LAYERS = [
  ["mesh", "Mesh", "Rims, sunken lid, ring pull and the big dent. Anything that changes the outline."],
  ["normal", "Normal map", "Beads around the wall, lid rings, stamped code and small dings."],
  ["print", "Printed color", "Brand, bands, beans, barcode and the date on the lid."],
  ["left", "Left out", "Small print, hair scratches, the rivet and the rolled edge under each seam."],
];
// What the colors mean, along the bottom of the picture. A layer that is off has no color on the tin.
function drawKey(canvas, state) {
  if (canvas.clientHeight < 200) return;                   // too small to read in the strip
  const c = canvas.getContext("2d"), k = canvas.width / canvas.clientWidth, font = (v) => { c.font = `400 ${v}px "IBM Plex Sans", sans-serif`; };
  const wide = (v) => { font(v); return LAYERS.reduce((s, [, name]) => s + c.measureText(name).width + v * 2.6, -v); };
  let size = 13 * k;
  size *= Math.min(1, (canvas.width - 24 * k) / wide(size));
  let x = (canvas.width - wide(size)) / 2;
  const y = canvas.height - 18 * k;
  c.textAlign = "left"; c.textBaseline = "middle";
  for (const [key, name] of LAYERS) {
    c.globalAlpha = state[key] || key === "left" ? 1 : 0.4;
    c.fillStyle = COLORS[key]; c.fillRect(x, y - size * 0.45, size * 0.9, size * 0.9);
    c.fillStyle = "#1d1c1a"; c.fillText(name, x + size * 1.35, y + size * 0.06);
    x += c.measureText(name).width + size * 2.6;
  }
  c.globalAlpha = 1;
}

export default {
  title: "Detail split rule",
  intro: "One invented food tin. On the left, each color shows where a detail lives. On the right, the finished tin, and you can switch layers off to see what each one carries.",
  about: "Detail can live in three places. Shapes that change the outline belong in the mesh, small bumps in the normal map, and print in the color texture. Putting each detail in the cheapest layer that still shows it keeps a model light. Switching layers off shows what each one carries.",
  notes: `The split here is one answer, not a measurement: mesh areas were chosen by hand, and normal map areas are pixels tilted more than ${BUMP}°. ${LAYERS.map(([, name, text]) => `${name}: ${text[0].toLowerCase()}${text.slice(1)}`).join(" ")}`,
  tools: [
    { key: "mesh", label: "Mesh shape", type: "switch", value: true },
    { key: "normal", label: "Normal map", type: "switch", value: true },
    { key: "print", label: "Printed color", type: "switch", value: true },
    { key: "left", label: "Add what was left out", type: "switch", value: false },
  ],
  async start(state) {
    const src = await source(), model = buildScenes(makeBooth(), src);
    const { full, plain, extra } = src.shapes, mapKB = num((W * W * 4 * 4) / 3 / 1024), map = `${W} × ${W} texture, ${mapKB} KB`;
    const apply = () => model.set(state), tris = () => (state.mesh ? full : plain).count + (state.left && state.mesh ? extra.count : 0);
    apply();
    const cost = { mesh: `${num(full.count)} triangles. Off: a ${num(plain.count)}-triangle cylinder`, normal: `${map} uncompressed`, print: `${map} uncompressed`, left: `Adds ${num(extra.count)} triangles while the mesh is on. Same textures` };
    const covers = (i) => `${(src.share[i + 1] * 100).toFixed(0)}%`;
    return {
      look: { yaw: -0.2, pitch: 0.42, angle: 0 }, lo: -0.1, hi: 1.3,
      windows: [
        { label: "Where each detail lives", lines: "Gray has no detail of its own", draw(c, look) { model.scenes[0].draw(c, look); drawKey(c, state); } },
        { label: "The finished tin", lines: () => `${num(tris())} triangles`, draw: (c, look) => model.scenes[1].draw(c, look) },
      ],
      numbers: () => [["Mesh, on", `${num(full.count)} triangles`], ["Mesh, off", `${num(plain.count)} triangles`], ["Normal map", `${mapKB} KB`], ["Printed color", `${mapKB} KB`], ["Left out", `+${num(extra.count)} triangles`]],
      table: () => ({ head: ["Layer", "What it holds", "Cost", "Covers, of the sheet"], rows: LAYERS.map(([key, name, text], i) => [name, text, cost[key], covers(i)]) }),
      update: apply,
    };
  },
};
