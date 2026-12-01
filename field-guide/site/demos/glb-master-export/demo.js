/* GLB master export: one asset's three files, made in the page from a spec, then the GLB is opened again and compared. */
import * as THREE from "three";
import { countMesh } from "../../app/viewer.js";
import { makeBooth } from "../../app/booth.js";
import { PRESETS, buildCan, canParams, compareGeometry, fingerprint, sizeOf } from "../../examples/lib/pilota-can.js";
import { codeOf } from "../../examples/lib/b05-kit.js";
import { RAD, canvasOf, frameAngle, makeSet, num, patchFor, pngOf, pointsOf, save, shadowed, size } from "../../examples/lib/b16-kit.js";
import { bytesBy, differing, freeScene, jsonOf, makeGlb, meshesOf, openGlb, pixels } from "../../examples/lib/b16-glb.js";

const THUMB = 512;
const ASSETS = {
  food: { id: "food-tin-0007", name: "Food tin", params: canParams(PRESETS.food, { seed: 7, dents: 3, crush: 0.1 }), heroAngle: { turn: 328, tilt: 22 }, budget: 900 },
  drink: { id: "drinks-can-0012", name: "Drinks can", params: canParams(PRESETS.drink, { seed: 12, dents: 2, crush: 0.08, hue: 190 }), heroAngle: { turn: 15, tilt: 28 }, budget: 900 },
  fish: { id: "fish-tin-0003", name: "Fish tin", params: canParams(PRESETS.fish, { seed: 3, dents: 1 }), heroAngle: { turn: 30, tilt: 48 }, budget: 900 },
};
const specCode = (params) => codeOf(JSON.stringify(params));
const edited = (p) => ({ ...p, dents: p.dents + 4, crush: p.crush + 0.35, hue: (p.hue + 120) % 360 });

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

const sets = {};
let camera = null, kept = null;
async function makeFiles() {
  camera = makeCamera(makeBooth());
  for (const k of Object.keys(ASSETS)) sets[k] = await exportSet(ASSETS[k], camera);
}
const specOf = (s) => { const { a, spec } = sets[s.asset]; return s.spec === "edited" ? { ...spec, params: edited(a.params), specCode: specCode(edited(a.params)) } : spec; };
const pretty = (o, n = 2) => JSON.stringify(o, null, n).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)(?:,\s+(-?[\d.]+))?\s+\]/g, (_, ...v) => `[${v.slice(0, 3).filter((x) => x !== undefined).join(", ")}]`);
const textOf = (s) => pretty(specOf(s)), bytesOf = (s) => new TextEncoder().encode(textOf(s));

// What the spec builds now, compared with what is in the files. Kept until the asset or the spec changes.
function compare(s) {
  const key = `${s.asset} ${s.spec}`;
  if (kept?.key === key) return kept.rows;
  const set = sets[s.asset], spec = specOf(s), made = buildCan(spec.params);
  camera.show(made);
  const g = meshesOf(made)[0].geometry, c = countMesh(made), z = sizeOf(made), n = (v) => num(v), mm = (v) => `${v.join(" × ")} mm`, rows = [];
  const row = (what, want, got, ok) => rows.push([what, want, got, ok]);
  row("Triangles", n(c.tris), n(set.read.tris), c.tris === set.read.tris);
  row("Vertices", n(c.verts), n(set.read.verts), c.verts === set.read.verts);
  row("Size", mm(z), mm(set.read.size), z.join() === set.read.size.join());
  const now = compareGeometry(g, meshesOf(set.back)[0].geometry);
  row("Every shape number", `${n(now.checked)} numbers`, now.different ? `${n(now.different)} differ` : "0 differ", !now.different);
  row("Shape code", fingerprint(g), set.read.code, fingerprint(g) === set.read.code);
  row("Spec code", spec.specCode, set.extras.specCode ?? "none", spec.specCode === set.extras.specCode);
  const mat = meshesOf(made)[0].material, inFile = meshesOf(set.back)[0].material;
  for (const [what, k, channels] of [["Color picture", "map", [0, 1, 2]], ["Roughness and metal picture", "roughnessMap", [1, 2]]]) {
    const p = mat[k].image, q = inFile[k].image, off = p.width === q.width && p.height === q.height ? differing(pixels(p, p.width, p.height, true), pixels(q), channels) : p.width * p.height;
    row(what, `${p.width} × ${p.height} pixels`, `${n(off)} differ`, !off);
  }
  const now2 = canvasOf(THUMB);
  camera.draw(now2, set.a.heroAngle);
  const pic = differing(pixels(now2), pixels(set.shot), [0, 1, 2, 3], 2);
  row("Thumbnail", `${THUMB} × ${THUMB} pixels`, `${n(pic)} differ`, !pic);
  camera.show(set.back);
  freeScene(made);
  kept = { key, rows };
  return rows;
}

// A copy of the model read from the GLB, for a window to show and free.
function copyOf(scene) {
  const copy = scene.clone(true);
  copy.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone(); o.material = o.material.clone();
    for (const [k, v] of Object.entries(o.material)) if (v?.isTexture) o.material[k] = v.clone();
  });
  return copy;
}
// The thumbnail, flat on and facing you at any turn. Checks show where it is see-through.
function pictureOf(shot) {
  const c = canvasOf(THUMB), x = c.getContext("2d");
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.fillStyle = (i + j) % 2 ? "#d9d9d4" : "#f1f1ec"; x.fillRect(i * 32, j * 32, 32, 32); }
  x.drawImage(shot, 0, 0);
  const map = new THREE.CanvasTexture(c), sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false }));
  map.colorSpace = THREE.SRGBColorSpace;
  return { object: sprite, setup: () => ({ dispose() { map.dispose(); sprite.material.dispose(); } }) };
}
function windows(s) {
  const set = sets[s.asset], f = set.spec.files, made = buildCan(specOf(s).params), png = new DataView(set.thumb.buffer), p = pictureOf(set.shot);
  const side = 0.1, was = set.a.params, now = specOf(s).params, f2 = (v) => num(v, 2).replace(/\.?0+$/, "") || "0";
  p.object.scale.setScalar(side);
  return [
    { label: "Opened from the GLB", object: copyOf(set.back), note: `${f.model}, ${size(set.glb.length)}` },
    { label: "Built now from the spec", object: made, note: s.spec === "edited" ? `Edited since: ${["dents", "crush", "hue"].map((k) => `${k} ${f2(was[k])} → ${f2(now[k])}`).join(", ")}` : "Same spec as the files" },
    { label: "Thumbnail", ...p, frame: { reach: side * 0.43, rise: side * 0.43 }, count: false, note: `${f.thumbnail}, ${size(set.thumb.length)}, ${png.getUint32(16)} × ${png.getUint32(20)}` },
  ];
}
const download = (key, label, name, bytes) => ({ key, label, type: "action", run(s, say) { const file = sets[s.asset].spec.files[name]; save(file, new Blob([bytes(s)])); say(`${file} is downloading.`); } });

export default {
  title: "GLB master export",
  intro: "One asset's three files: the model as a GLB, the spec it was built from, and a thumbnail. The GLB is opened again and compared with what the spec builds now.",
  about: "Keeping the spec and a thumbnail beside the GLB means a model can be rebuilt, checked and shown. The spec can rebuild the other two, but they can't fully rebuild the spec. If the spec changes and nothing is exported again, the files disagree, and only a comparison shows it.",
  notes: "The generator builds the model from the spec, three.js writes the GLB, and the thumbnail is drawn at the spec's hero angle on a see-through background. The GLB is then opened with three.js and compared number by number. three.js writes these textures flipped top to bottom, because glTF counts from the top, so they are flipped back first. How sharp a texture stays at a slant is a drawing setting, not part of a GLB, so the page sets it again after opening. Picture pixels differ when a channel is off by more than 2 of 255.",
  viewer: { pitch: 0.38, fit: "each" },
  tools: [
    { key: "asset", label: "Asset", type: "choice", value: "food", options: Object.entries(ASSETS).map(([k, a]) => [k, a.name]) },
    { key: "spec", label: "Spec", type: "choice", value: "same", options: [["same", "As exported"], ["edited", "Edited, not exported again"]] },
    { key: "file", label: "Text beside the models", type: "choice", value: "spec", options: [["spec", "The spec"], ["glb", "JSON inside the GLB"]] },
    download("glb", "Download the GLB", "model", (s) => sets[s.asset].glb),
    download("json", "Download the JSON", "spec", bytesOf),
    download("png", "Download the PNG", "thumbnail", (s) => sets[s.asset].thumb),
  ],
  spec(s) {
    const set = sets[s.asset];
    if (s.file === "spec") return [[set.spec.files.spec], [""], ...textOf(s).split("\n").map((l) => [l, s.spec === "edited" && /"(dents|crush|hue|specCode)"/.test(l)])];
    const { json: o, version } = jsonOf(set.glb);
    return [[set.spec.files.model], [`glTF ${version}.0 binary`], [""], ...JSON.stringify({ asset: o.asset, nodes: o.nodes, meshes: o.meshes, materials: o.materials, images: o.images, textures: o.textures, accessors: o.accessors }, null, 1).split("\n").map((l) => [l])];
  },
  // The first call waits for the files to be made.
  views: (s) => (camera && sets.fish ? windows(s) : makeFiles().then(() => windows(s))),
  numbers(s) {
    const set = sets[s.asset];
    return [...compare(s).map(([what, , , ok]) => [what, ok ? "match" : "differs"]), ["Three files", size(set.glb.length + bytesOf(s).length + set.thumb.length)]];
  },
  table(s) {
    const set = sets[s.asset], spec = bytesOf(s);
    return { head: ["", "Spec, built now", "Read from the files", ""], rows: [
      ...compare(s).map(([what, want, got, ok]) => [what, want, got, ok ? "match" : { mark: "differs" }]),
      ["GLB, drawn again", "the model it was made from", `${num(set.picture)} of ${num(THUMB * THUMB)} pixels differ`, set.picture ? { mark: "differs" } : "match"],
      ...bytesBy(set.glb).map(([k, n]) => [`In the GLB: ${k.toLowerCase().replace("uvs", "UVs").replace("json", "JSON")}`, "", n < 1024 ? `${n} B` : size(n), `${num((n / set.glb.length) * 100)}%`]),
      ["GLB", "", size(set.glb.length), ""], ["JSON", "", size(spec.length), ""], ["PNG", "", size(set.thumb.length), `turn ${set.a.heroAngle.turn}°, tilt ${set.a.heroAngle.tilt}°`],
    ] };
  },
};
