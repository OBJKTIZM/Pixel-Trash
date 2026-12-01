/* GLB master export: one asset's three files, made in the page from a spec, then the GLB is opened again and compared. */
import * as THREE from "three";
import { countMesh } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { PRESETS, buildCan, canParams, compareGeometry, fingerprint, sizeOf } from "./lib/pilota-can.js";
import { codeOf } from "./lib/b05-kit.js";
import { RAD, STYLE, canvasOf, el, frameAngle, makeSet, mark, num, patchFor, pngOf, pointsOf, save, shadowed, size, table } from "./lib/b16-kit.js";
import { bytesBy, differing, freeScene, jsonOf, makeGlb, meshesOf, openGlb, pixels } from "./lib/b16-glb.js";

const THUMB = 512;
const ASSETS = {
  food: { id: "food-tin-0007", name: "Food tin", params: canParams(PRESETS.food, { seed: 7, dents: 3, crush: 0.1 }), heroAngle: { turn: 328, tilt: 22 }, budget: 900 },
  drink: { id: "drinks-can-0012", name: "Drinks can", params: canParams(PRESETS.drink, { seed: 12, dents: 2, crush: 0.08, hue: 190 }), heroAngle: { turn: 15, tilt: 28 }, budget: 900 },
  fish: { id: "fish-tin-0003", name: "Fish tin", params: canParams(PRESETS.fish, { seed: 3, dents: 1 }), heroAngle: { turn: 30, tilt: 48 }, budget: 900 },
};
const specCode = (params) => codeOf(JSON.stringify(params));
const edited = (p) => ({ ...p, dents: p.dents + 4, crush: p.crush + 0.35, hue: (p.hue + 120) % 360 });
const COLORS = { Positions: "#2a6fdb", Normals: "#5aa0f0", UVs: "#8fc3f7", "Triangle list": "#1c4587", Pictures: "#e0a010", JSON: "#4f9d69", "Headers and padding": "#8a8d90" };

// One picture of a model, on a see-through ground.
function makeCamera(booth) {
  const set = makeSet(booth, { span: 0.11, floor: null }), camera = new THREE.PerspectiveCamera(24, 1);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 }));
  shade.receiveShadow = true;
  set.scene.add(shade);
  let points = null, shown = null, patch = null;
  return {
    show(object) {
      if (shown) { set.table.remove(shown, patch); patch.geometry.dispose(); patch.material.map.dispose(); patch.material.dispose(); }
      shown = shadowed(object); patch = patchFor(object, 0.4); points = pointsOf(object);
      set.table.add(shown, patch);
    },
    draw(canvas, { turn, tilt }) { frameAngle(camera, points, turn * RAD, tilt * RAD, canvas.width / canvas.height, 0.7); booth.shoot(set.scene, camera, canvas); },
    free() { if (shown) set.table.remove(shown); set.free(); },
  };
}

async function exportSet(a, camera) {
  const can = buildCan(a.params), mesh = meshesOf(can)[0], count = countMesh(can);
  can.name = a.id;
  can.userData = { asset: a.id, specCode: specCode(a.params) };
  const glb = await makeGlb(can);
  const shot = canvasOf(THUMB);
  camera.show(can);
  camera.draw(shot, a.heroAngle);
  const thumb = new Uint8Array(await (await pngOf(shot)).arrayBuffer());
  const spec = {
    asset: a.id, name: a.name, generator: "can", params: a.params, specCode: specCode(a.params), heroAngle: a.heroAngle,
    units: "meters", up: "Y", pivot: "bottom center", triangleBudget: a.budget,
    built: { triangles: count.tris, vertices: count.verts, sizeMm: sizeOf(can), shapeCode: fingerprint(mesh.geometry) },
    files: { model: `${a.id}.glb`, spec: `${a.id}.json`, thumbnail: `${a.id}.png` },
  };
  // Open the GLB again, and compare it with what went in.
  const back = await openGlb(glb), got = meshesOf(back)[0];
  const again = canvasOf(THUMB);
  camera.show(back);
  camera.draw(again, a.heroAngle);
  const extras = jsonOf(glb).json.nodes?.map((n) => n.extras).find((e) => e?.asset) ?? {};
  const result = {
    a, glb, thumb, spec, count, shot, back, extras,
    read: { ...countMesh(back), size: sizeOf(back), materials: meshesOf(back).length, code: fingerprint(got.geometry) },
    picture: differing(pixels(shot), pixels(again), [0, 1, 2, 3], 2),
  };
  freeScene(can);
  return result;
}

async function body(root, { state }) {
  const booth = makeBooth(), camera = makeCamera(booth), specCamera = makeCamera(booth);
  let set = null, made = null, dead = false, turn = 0, asked = 0;
  root.append(el("style", { textContent: STYLE + `
.gm{display:grid;grid-template-columns:1.1fr 1fr .85fr;gap:10px}
.gm>.pt-card{display:grid;gap:8px;grid-template-rows:auto auto minmax(0,1fr) auto;align-content:start}
.gm h3{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gm h3 b{font-variant-numeric:tabular-nums}
.gm pre{max-height:210px;overflow:auto;font-size:12px;line-height:1.45;background:var(--card)}
.gm>:nth-child(2) pre{max-height:336px}
.gm-bar{display:flex;height:18px;border-radius:5px;overflow:hidden}
.gm-key{display:grid;grid-template-columns:1fr 1fr;gap:1px 14px;font-size:12px;color:var(--mute)}
.gm-key span{display:flex;gap:6px;align-items:center}.gm-key b{margin-left:auto;color:var(--ink);font-variant-numeric:tabular-nums}
.gm-key i{width:10px;height:10px;border-radius:3px;flex:none}
.gm-thumb{width:100%;max-width:256px;aspect-ratio:1;object-fit:contain;justify-self:center;border-radius:8px;background:repeating-conic-gradient(var(--g1) 0 25%,var(--card) 0 50%) 0 0/20px 20px}
.gm-back{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,2fr);gap:10px;align-items:start}
.gm-back canvas{width:100%;height:250px}
@media(max-width:900px){.gm{grid-template-columns:minmax(0,1fr)}.gm-back{grid-template-columns:1fr 1fr}.gm-back>:last-child{grid-column:1/-1}.gm-back canvas{height:190px}}` }));
  const wait = el("p", { className: "pt-status", textContent: "Loading: making the files…" });
  const files = el("div", { className: "gm" }), checks = el("div"), total = el("p", { className: "note" });
  const tile = (name) => { const canvas = canvasOf(8), info = el("span"); return { canvas, info, fig: el("figure", { className: "fig" }, canvas, el("figcaption", { className: "cap" }, el("b", { textContent: name }), info)) }; };
  const fromGlb = tile("Opened from the GLB"), fromSpec = tile("Built now from the spec");
  const pair = el("div", { className: "gm-back" }, fromGlb.fig, fromSpec.fig, checks);
  root.append(el("div", { className: "b16" }, wait, files, total, pair, el("p", { className: "note", textContent: "The three files are made in this page: the generator builds the model from the spec, three.js writes the GLB, and the thumbnail is drawn at the spec's hero angle on a see-through background. The GLB is then opened with three.js and compared number by number with what went in. three.js writes these textures flipped top to bottom, because glTF counts from the top, so they are flipped back before comparing. How sharp a texture stays at a slant is a drawing setting, not part of a GLB, so the page sets it again after opening. Picture pixels count as different when a channel is off by more than 2 of 255." })));

  const button = (name, blob) => { const b = el("button", { type: "button", className: "solid", textContent: `Download ${name.split(".").pop().toUpperCase()}` }); b.addEventListener("click", () => save(name, blob())); return b; };
  function card(name, bytes, what, view) {
    return el("div", { className: "pt-card" }, el("h3", {}, name, el("b", { textContent: size(bytes.length) })), el("p", { className: "note", textContent: what }), view, el("div", {}, button(name, () => new Blob([bytes]))));
  }
  function show() {
    const s = state.spec === "edited" ? { ...set.spec, params: edited(set.a.params), specCode: specCode(edited(set.a.params)) } : set.spec;
    const text = JSON.stringify(s, null, 2).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)(?:,\s+(-?[\d.]+))?\s+\]/g, (_, ...n) => `[${n.slice(0, 3).filter((v) => v !== undefined).join(", ")}]`), specBytes = new TextEncoder().encode(text), parts = bytesBy(set.glb), { json, version } = jsonOf(set.glb), f = set.spec.files;
    const bar = el("div", { className: "gm-bar", role: "img", ariaLabel: parts.map(([k, n]) => `${k} ${size(n)}`).join(", ") }, ...parts.map(([k, n]) => el("span", { style: `flex:${n};background:${COLORS[k]}`, title: `${k}: ${size(n)}` })));
    const keys = el("div", { className: "gm-key" }, ...parts.map(([k, n]) => el("span", {}, el("i", { style: `background:${COLORS[k]}` }), k, el("b", { textContent: n < 1024 ? `${n} B` : size(n) }))));
    const short = (o) => JSON.stringify({ asset: o.asset, nodes: o.nodes, meshes: o.meshes, materials: o.materials, images: o.images, textures: o.textures, accessors: o.accessors }, null, 1);
    const lines = text.split("\n").map((l) => (state.spec === "edited" && /"(dents|crush|hue|specCode)"/.test(l) ? el("mark", { textContent: `${l}\n` }) : `${l}\n`));
    const pre = (...c) => el("pre", { className: "pt-code", tabIndex: 0, role: "region", ariaLabel: "File contents" }, ...c);
    const url = URL.createObjectURL(new Blob([set.thumb], { type: "image/png" })), img = el("img", { className: "gm-thumb", alt: `Thumbnail of the ${set.a.name.toLowerCase()}`, src: url, onload: () => URL.revokeObjectURL(url) });
    const png = new DataView(set.thumb.buffer);
    files.replaceChildren(
      card(f.model, set.glb, `glTF ${version}.0 binary, ${num(set.read.tris)} triangles, ${json.images.length} pictures inside. Its JSON part:`, el("div", { style: "display:grid;gap:8px;align-content:start" }, bar, keys, pre(short(json)))),
      card(f.spec, specBytes, "The recipe the model is built from, and where its files are.", pre(...lines)),
      card(f.thumbnail, set.thumb, `PNG, ${png.getUint32(16)} × ${png.getUint32(20)} pixels, drawn at turn ${set.a.heroAngle.turn}°, tilt ${set.a.heroAngle.tilt}°.`, img));
    total.replaceChildren("The set: ", el("strong", { textContent: size(set.glb.length + specBytes.length + set.thumb.length) }), ` in three files, all named ${set.a.id}.`);

    if (made) freeScene(made);
    made = buildCan(s.params);
    specCamera.show(made);
    const g = meshesOf(made)[0].geometry, c = countMesh(made), z = sizeOf(made), n = (v) => num(v), mm = (v) => `${v.join(" × ")} mm`, rows = [];
    const row = (what, want, got, ok) => rows.push([what, want, got, mark(ok)]);
    row("Triangles", n(c.tris), n(set.read.tris), c.tris === set.read.tris);
    row("Vertices", n(c.verts), n(set.read.verts), c.verts === set.read.verts);
    row("Size", mm(z), mm(set.read.size), z.join() === set.read.size.join());
    const now = compareGeometry(g, meshesOf(set.back)[0].geometry);
    row("Every shape number", `${n(now.checked)} numbers`, now.different ? `${n(now.different)} differ` : "0 differ", !now.different);
    row("Shape code", fingerprint(g), set.read.code, fingerprint(g) === set.read.code);
    row("Spec code", s.specCode, set.extras.specCode ?? "none", s.specCode === set.extras.specCode);
    const mat = meshesOf(made)[0].material, inFile = meshesOf(set.back)[0].material;
    for (const [what, key, channels] of [["Color picture", "map", [0, 1, 2]], ["Roughness and metal picture", "roughnessMap", [1, 2]]]) {
      const p = mat[key].image, q = inFile[key].image, off = p.width === q.width && p.height === q.height ? differing(pixels(p, p.width, p.height, true), pixels(q), channels) : p.width * p.height;
      row(what, `${p.width} × ${p.height} pixels`, `${n(off)} differ`, !off);
    }
    const now2 = canvasOf(THUMB);
    specCamera.draw(now2, set.a.heroAngle);
    const pic = differing(pixels(now2), pixels(set.shot), [0, 1, 2, 3], 2);
    row("Thumbnail", `${THUMB} × ${THUMB} pixels`, `${n(pic)} differ`, !pic);
    checks.replaceChildren(table(["What", "Spec, built now", "Read from the files", ""], rows));
    fromGlb.info.textContent = `${f.model}. The GLB drew ${n(set.picture)} of ${n(THUMB * THUMB)} pixels differently from the model it was made from.`;
    fromSpec.info.textContent = state.spec === "edited" ? "The spec's dents, crush and hue were changed after the files were made." : "Same spec as the files.";
    camera.show(set.back);
    tiles.schedule();
  }
  const tiles = makeTiles(pair, [[fromGlb, camera], [fromSpec, specCamera]].map(([t, cam]) => ({ canvas: t.canvas, draw: (c) => { if (set && made) cam.draw(c, { turn: set.a.heroAngle.turn - turn, tilt: set.a.heroAngle.tilt }); } })), { label: "The GLB and the spec. Drag, or use the arrow keys, to turn both.", turn(dx) { turn += dx / RAD; } });
  async function load() {
    const mine = ++asked;
    if (!set) await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));      // lets the panel appear first
    if (dead) return;
    const next = await exportSet(ASSETS[state.asset], camera);
    if (dead || mine !== asked) { if (dead) freeScene(next.back); return; }
    if (set) freeScene(set.back);
    set = next; turn = 0;
    wait.remove();
    show();
  }
  await load();
  return {
    async update(s, k) { if (k === "asset") await load(); else if (set) show(); },
    dispose() { dead = true; tiles.dispose(); if (set) freeScene(set.back); if (made) freeScene(made); camera.free(); specCamera.free(); booth.free(); },
  };
}

const lesson = {
  id: "glb-master-export",
  title: "GLB master export",
  intro: "One asset's three files: the model as a GLB, the spec it was built from, and a thumbnail. Below, the GLB is opened again and compared with the spec.",
  look: "Which file could you rebuild if you lost it, and which could you not? Now edit the spec without exporting again: which checks notice, and would you have noticed from the file names or dates? What should happen automatically when a spec changes? Download the three and open the GLB in something else.",
  controls: [
    { key: "asset", label: "Asset", type: "choice", value: "food", options: Object.entries(ASSETS).map(([k, a]) => [k, a.name]) },
    { key: "spec", label: "Spec", type: "choice", value: "same", options: [["same", "As exported"], ["edited", "Edited, not exported again"]] },
  ],
  body,
};

let still = null;
function picture(src) {
  const line = (a, b) => { const d = el("div", { textContent: a, style: "font:400 13px ui-monospace,Menlo,monospace;background:var(--card);border:1px solid var(--line);border-radius:7px;padding:6px 8px;white-space:nowrap" }); if (b) d.style.borderLeft = `4px solid ${b}`; return d; };
  const img = el("img", { src, alt: "", style: "width:100%;height:100%;object-fit:contain;min-width:0" });
  return el("div", { style: "display:grid;grid-template-columns:1fr auto;width:100%;height:100%;align-items:center;gap:4px;padding-right:10px" }, img, el("div", { style: "display:grid;gap:6px" }, line("tin.glb", "#2a6fdb"), line("tin.json", "#4f9d69"), line("tin.png", "#e0a010")));
}
export async function mount(stage) {
  if (!still) {
    const booth = makeBooth(), camera = makeCamera(booth), can = buildCan(ASSETS.food.params), c = canvasOf(360, 400);
    camera.show(can);
    camera.draw(c, ASSETS.food.heroAngle);
    still = c.toDataURL("image/png");
    camera.free(); freeScene(can); booth.free();
  }
  mountCard(stage, picture(still), lesson);
}
