/* Detail split rule: a food tin colored by where each detail lives, and the finished tin, with each layer on a switch.
   The normal map is worked out from a height for every pixel. Which pixels count as "bump" comes from that map's tilt. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { raster, spread } from "./lib/b07-bake.js";
import { STYLE, canvasOf, inBands, lowGeometry, makeScene, num, once, stitch, texture, tile, turner, work } from "./lib/b07-view.js";
import { tinDent } from "./lib/b07-props.js";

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
    free() { for (const t of Object.values(tex)) t.dispose(); for (const x of Object.values(g)) x.dispose(); for (const s of scenes) s.free(); },
  };
}

const START = { yaw: -0.2, pitch: 0.42, angle: 0 };
const LAYERS = [
  ["mesh", "Mesh", "Rims, sunken lid, ring pull and the big dent. Anything that changes the outline."],
  ["normal", "Normal map", "Beads around the wall, lid rings, stamped code and small dings."],
  ["print", "Printed color", "Brand, bands, beans, barcode and the date on the lid."],
  ["left", "Left out", "Small print, hair scratches, the rivet and the rolled edge under each seam."],
];
const lesson = {
  id: "detail-split-rule",
  title: "Detail split rule",
  intro: "One invented food tin. On the left, each color shows where a detail lives. On the right, the finished tin. Switch layers off to see what each one carries.",
  look: `Take the layers away one at a time. Which one changes the outline against the background? Which one could you lose at 5 m and never notice? Then add back what was left out and look for it: is it worth its cost? Where would you move a detail to another layer? The split here is one answer, not a measurement: mesh areas were chosen by hand, and normal map areas are pixels tilted more than ${BUMP}°.`,
  controls: [
    { key: "mesh", label: "Mesh shape", type: "toggle", value: true },
    { key: "normal", label: "Normal map", type: "toggle", value: true },
    { key: "print", label: "Printed color", type: "toggle", value: true },
    { key: "left", label: "Add what was left out", type: "toggle", value: false },
  ],
  async body(root, { state }) {
    const src = await source(), booth = makeBooth(), model = buildScenes(booth, src), look = { ...START };
    const tiles = [tile("Where each detail lives"), tile("The finished tin")], legend = el("div", { className: "b7d-key" });
    const grid = el("div", { className: "b7-tiles" }, ...tiles.map((t) => t.fig));
    grid.style.cssText = "--n:2;--m:2;--h:clamp(300px,66vh,830px);--hm:230px";
    root.append(el("style", { textContent: STYLE + `.b7d{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:10px;align-items:start}
.b7d-key{display:grid;gap:20px;align-content:start}.b7d-key .pt-card{border-width:0 0 0 2px;border-style:solid;padding:0 0 0 14px}.b7d-key p{margin:0;font-size:14px;line-height:1.4}.b7d-key .b7d-off{opacity:.5}
.b7d-key b{font-weight:400;color:var(--ink);font-size:13px}
@media(max-width:900px){.b7d{grid-template-columns:minmax(0,1fr)}}` }), el("div", { className: "b7 b7d" }, grid, legend));
    const { full, plain, extra } = src.shapes, mapKB = num((W * W * 4 * 4) / 3 / 1024);
    const apply = () => {
      model.set(state);
      const tris = (state.mesh ? full : plain).count + (state.left && state.mesh ? extra.count : 0);
      tiles[0].say("Gray has no detail of its own");
      tiles[1].say(`${num(tris)} triangles`);
      const facts = {
        mesh: `${num(full.count)} triangles. Off: a ${num(plain.count)}-triangle cylinder`,
        normal: `${W} × ${W} texture, ${mapKB} KB uncompressed`,
        print: `${W} × ${W} texture, ${mapKB} KB uncompressed`,
        left: `Adds ${num(extra.count)} triangles while the mesh is on. Same textures`,
      };
      legend.replaceChildren(...LAYERS.map(([key, name, text], i) => {
        const card = el("div", { className: "pt-card" + (state[key] || key === "left" ? "" : " b7d-off") }, el("h3", {}, name), el("p", { textContent: text }), el("b", { textContent: `${facts[key]}. Covers ${(src.share[i + 1] * 100).toFixed(0)}% of the sheet` }));
        card.style.borderLeftColor = COLORS[key];
        return card;
      }));
    };
    apply();
    const run = makeTiles(grid, tiles.map((t, i) => ({ canvas: t.canvas, draw: (c) => model.scenes[i].draw(c, look) })), { turn: turner(look, -0.1, 1.3) });
    return { update() { apply(); run.schedule(); }, dispose() { run.dispose(); model.free(); booth.free(); } };
  },
};

let still = null;
async function makeStill() {
  const src = await source(), booth = makeBooth(), model = buildScenes(booth, src), sheet = el("canvas", { width: 640, height: 400 });
  model.set({ mesh: true, normal: true, print: true, left: false });
  model.scenes.forEach((s, i) => s.draw(sheet, START, 320, 400, i * 320, 0));
  model.free(); booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
