/* Engine import check: one GLB really opened in three.js and read back, beside labeled simulations of import mistakes. Other engines are not run. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { toLinear } from "./lib/b14-kit.js";
import { RAD, STYLE, canvasOf, el, frameAngle, makeSet, mark, num, pointsOf, save, shadowed, size, table } from "./lib/b16-kit.js";
import { boxOf, freeScene, meshesOf, openGlb, pixels } from "./lib/b16-glb.js";
import { MAP, bucketShape, loadBucket, mikk } from "./lib/b16-bucket.js";

const mm = (v) => `${num(v * 1000)} mm`, cm = (v) => `${num(v * 100, 1)} cm`, f2 = (v) => v.toFixed(2);
const WIRE = [476, 792, 360, 60], OUTER = [0, 0, 1024, 400], BASE = [240, 792, 228, 228];
const within = (u, v, [x, y, w, h]) => u * 1024 >= x && u * 1024 <= x + w && v * 1024 >= y && v * 1024 <= y + h;

// Two places on the texture: the most metallic pixel of the wire, and the outside pixel whose color and roughness are most typical.
function findProbes(maps) {
  const o = pixels(maps.orm), k = MAP / 1024;
  let best = -1, wire = 0;
  const list = [];
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
    const i = y * MAP + x;
    if (within(x / MAP, y / MAP, WIRE) && o[i * 4 + 2] > best) { best = o[i * 4 + 2]; wire = i; }
    if (y > 60 * k && y < 250 * k && x > 620 * k && x < 900 * k && o[i * 4 + 2] === 0) list.push(i);
  }
  list.sort((a, b) => o[a * 4 + 1] - o[b * 4 + 1]);
  return { wire, plastic: list[list.length >> 1] };
}

/* Everything an import can change, measured from a three.js scene. */
function inspect(scene, probes) {
  scene.updateMatrixWorld(true);
  const list = meshesOf(scene), mesh = list[0], g = mesh.geometry, { position, normal, uv, tangent } = g.attributes, m = mesh.material, { box, size: s, mid } = boxOf(scene);
  const P = (i) => new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld), turn = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld), N = (i) => new THREE.Vector3().fromBufferAttribute(normal, i).applyMatrix3(turn).normalize();
  // Up: from the base to the handle
  const top = new THREE.Vector3(), low = new THREE.Vector3();
  let nt = 0, nl = 0, unit = 0;
  for (let i = 0; i < position.count; i++) {
    if (within(uv.getX(i), uv.getY(i), WIRE)) { top.add(P(i)); nt++; } else if (within(uv.getX(i), uv.getY(i), BASE)) { low.add(P(i)); nl++; }
    if (Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 0.01) unit++;
  }
  const up = top.divideScalar(nt).sub(low.divideScalar(nl)), axis = ["x", "y", "z"].reduce((a, b) => (Math.abs(up[a]) > Math.abs(up[b]) ? a : b));
  // Faces: do normals point the way the triangles do, are they flat, and does the print read left to right?
  const count = g.index ? g.index.count : position.count, at = (i) => (g.index ? g.index.getX(i) : i), flip = mesh.matrixWorld.determinant() < 0 ? -1 : 1;
  let agree = 0, flat = 0, right = 0, print = 0;
  for (let i = 0; i < count; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)], p = P(a), e1 = P(b).sub(p), e2 = P(c).sub(p), face = e1.clone().cross(e2).multiplyScalar(flip).normalize(), ns = [N(a), N(b), N(c)];
    if (face.dot(ns[0].clone().add(ns[1]).add(ns[2])) > 0) agree++;
    if (ns.every((n) => n.dot(face) > 0.9999)) flat++;
    if (!within((uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3, (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3, OUTER)) continue;
    const du1 = uv.getX(b) - uv.getX(a), dv1 = uv.getY(b) - uv.getY(a), du2 = uv.getX(c) - uv.getX(a), dv2 = uv.getY(c) - uv.getY(a), det = du1 * dv2 - du2 * dv1;
    if (Math.abs(det) < 1e-9) continue;
    const U = e1.clone().multiplyScalar(dv2 / det).addScaledVector(e2, -dv1 / det), V = e2.clone().multiplyScalar(du1 / det).addScaledVector(e1, -du2 / det);
    print++;
    if (U.cross(V).dot(ns[0]) < 0) right++;       // v runs down, so this is negative when print reads left to right
  }
  // Tangents, against the same ones worked out again
  let turned = null;
  if (tangent) {
    const flatG = g.index ? g.toNonIndexed() : g.clone(), was = flatG.attributes.tangent.clone(), now = mikk(flatG).attributes.tangent;
    turned = 0;
    for (let i = 0; i < was.count; i++) turned = Math.max(turned, was.getW(i) * now.getW(i) < 0 ? 180 : Math.acos(Math.min(1, was.getX(i) * now.getX(i) + was.getY(i) * now.getY(i) + was.getZ(i) * now.getZ(i))) / RAD);
    flatG.dispose();
  }
  const color = pixels(m.map.image), orm = pixels(m.roughnessMap.image), met = pixels(m.metalnessMap.image), read = (d, i, k) => d[i * 4 + k] / 255;
  const linear = (i) => [0, 1, 2].map((k) => (m.map.colorSpace === THREE.SRGBColorSpace ? toLinear[color[i * 4 + k]] : read(color, i, k)));
  return {
    s, low: box.min.y, off: Math.hypot(mid.x, mid.z), up: `${up[axis] < 0 ? "−" : "+"}${axis.toUpperCase()}`, tris: count / 3, verts: position.count, meshes: list.length,
    unit: unit / position.count, agree: agree / (count / 3), flat: flat / (count / 3), left: right / print, tangents: tangent?.count ?? 0, turned,
    rough: read(orm, probes.plastic, 1) * m.roughness, metal: read(met, probes.plastic, 2) * m.metalness, wireRough: read(orm, probes.wire, 1) * m.roughness, wireMetal: read(met, probes.wire, 2) * m.metalness,
    color: linear(probes.plastic), space: m.map.colorSpace, data: [m.normalMap.colorSpace, m.roughnessMap.colorSpace], green: m.normalScale.y,
  };
}

/* Simulated mistakes. Each changes a fresh copy of the opened model in three.js. */
const channels = (image, change) => { const c = canvasOf(image.width, image.height), x = c.getContext("2d"), d = pixels(image); for (let i = 0; i < d.length; i += 4) change(d, i); x.putImageData(new ImageData(d, image.width, image.height), 0, 0); return c; };
const retexture = (t, image) => { const n = new THREE.CanvasTexture(image); n.flipY = t.flipY; n.wrapS = n.wrapT = THREE.RepeatWrapping; n.colorSpace = t.colorSpace; n.anisotropy = 8; return n; };
const surface = (change) => (root) => { const m = meshesOf(root)[0].material, t = m.roughnessMap; m.roughnessMap = m.metalnessMap = retexture(t, channels(t.image, change)); t.dispose(); };
const MISTAKES = {
  zup: ["Z-up read as Y-up", (r) => { r.rotation.x = Math.PI / 2; }],
  units: ["Meters read as centimeters", (r) => { r.scale.setScalar(0.01); }],
  pivot: ["Pivot moved to the middle", (r, h) => { r.position.y = -h / 2; }],
  mirror: ["Mirrored", (r) => { r.scale.x = -1; }],
  swap: ["Roughness and metal swapped", surface((d, i) => { [d[i + 1], d[i + 2]] = [d[i + 2], d[i + 1]]; })],
  smooth: ["Roughness read as smoothness", surface((d, i) => { d[i + 1] = 255 - d[i + 1]; })],
  linear: ["Color read as linear", (r) => { const m = meshesOf(r)[0].material, t = m.map; m.map = retexture(t, t.image); m.map.colorSpace = THREE.NoColorSpace; }],
  facets: ["Normals made again, flat", (r) => { const o = meshesOf(r)[0], g = o.geometry.toNonIndexed(); g.computeVertexNormals(); o.geometry.dispose(); o.geometry = g; }],
  green: ["Normal map green flipped", (r) => { meshesOf(r)[0].material.normalScale.y = -1; }],
};

const ENGINES = [["Godot 4", "Y up, meters, right-handed"], ["Unity", "Y up, meters, left-handed. glTF comes in through a package."], ["Unreal 5", "Z up, centimeters, left-handed"]];
const near = (a, b, e) => Math.abs(a - b) <= e, pct = (v) => `${num(v * 100, v < 1 && v > 0.99 ? 1 : 0)}%`;
// [check, expected, value as text, passes, what to compare in each engine]
function sheet(want, v) {
  const dims = (x) => `${[x.s.x, x.s.y, x.s.z].map((n) => num(n * 1000)).join(" × ")} mm`, rgb = (c) => c.map(f2).join(", "), w = want, same = (a) => [a, a, a];
  const m3 = [w.s.x, w.s.y, w.s.z].map((n) => num(n, 3)).join(" × ");
  return [
    ["Size, X × Y × Z", dims(w), dims(v), ["x", "y", "z"].every((k) => near(w.s[k], v.s[k], 0.0005)), [`${m3} m`, `${m3} m`, `${cm(w.s.y)} on Z`]],
    ["Up", w.up, v.up, w.up === v.up, ["+Y", "+Y", "+Z"]],
    ["Pivot: lowest point", mm(w.low), mm(v.low).replace("-", "−"), near(w.low, v.low, 0.0005), ["0 on Y", "0 on Y", "0 on Z"]],
    ["Pivot: off center", mm(w.off), mm(v.off), near(w.off, v.off, 0.0005), same("0")],
    ["Print reads left to right", pct(w.left), pct(v.left), near(w.left, v.left, 0.001), ["Not mirrored", "Not mirrored, though X flips", "Not mirrored, though Y flips"]],
    ["Triangles", num(w.tris), num(v.tris), w.tris === v.tris, same(num(w.tris))],
    ["Vertices", num(w.verts), num(v.verts), w.verts === v.verts, same(`${num(w.verts)}, or why not`)],
    ["Normals of length 1", pct(w.unit), pct(v.unit), near(w.unit, v.unit, 0.001), same(pct(w.unit))],
    ["Normals face outward", pct(w.agree), pct(v.agree), near(w.agree, v.agree, 0.001), same(pct(w.agree))],
    ["Flat triangles", pct(w.flat), pct(v.flat), near(w.flat, v.flat, 0.001), same(`${pct(w.flat)}: imported, not recalculated`)],
    ["Tangents", `${num(w.tangents)}`, `${num(v.tangents)}`, w.tangents === v.tangents, same("Imported, or made with MikkTSpace")],
    ["Tangents turned by at most", `${f2(w.turned)}°`, v.turned === null ? "none" : `${f2(v.turned)}°`, v.turned !== null && near(w.turned, v.turned, 0.1), same(`${f2(w.turned)}°`)],
    ["Plastic color, linear", rgb(w.color), rgb(v.color), w.color.every((c, k) => near(c, v.color[k], 0.005)), same(rgb(w.color))],
    ["Plastic: roughness, metal", `${f2(w.rough)}, ${f2(w.metal)}`, `${f2(v.rough)}, ${f2(v.metal)}`, near(w.rough, v.rough, 0.01) && near(w.metal, v.metal, 0.01), [`${f2(w.rough)}, ${f2(w.metal)}`, `Smoothness ${f2(1 - w.rough)} if it shows smoothness`, `${f2(w.rough)}, ${f2(w.metal)}`]],
    ["Wire: roughness, metal", `${f2(w.wireRough)}, ${f2(w.wireMetal)}`, `${f2(v.wireRough)}, ${f2(v.wireMetal)}`, near(w.wireRough, v.wireRough, 0.01) && near(w.wireMetal, v.wireMetal, 0.01), [`${f2(w.wireRough)}, ${f2(w.wireMetal)}`, `Smoothness ${f2(1 - w.wireRough)} if it shows smoothness`, `${f2(w.wireRough)}, ${f2(w.wireMetal)}`]],
    ["Color map space", "sRGB", v.space === THREE.SRGBColorSpace ? "sRGB" : "linear", v.space === w.space, ["sRGB", "sRGB on", "sRGB on"]],
    ["Normal and ORM space", "linear", v.data.every((x) => x === THREE.NoColorSpace) ? "linear" : "sRGB", v.data.join() === w.data.join(), ["Linear", "sRGB off", "sRGB off"]],
    ["Normal map green", "up", v.green > 0 ? "up" : "down", v.green === w.green, ["Up", "Up", "Down in the engine: must come in flipped"]],
  ];
}

function makeViews(booth, expected) {
  const camera = new THREE.PerspectiveCamera(26, 1);
  const bx = new THREE.Box3(new THREE.Vector3(-expected.x / 2, 0, -expected.z / 2), new THREE.Vector3(expected.x / 2, expected.y, expected.z / 2)), frame = pointsOf(new THREE.Mesh(new THREE.BoxGeometry(expected.x * 1.12, expected.y * 1.12, expected.z * 1.12).translate(0, expected.y * 0.5, 0)));
  return ["real", "sim"].map(() => {
    const set = makeSet(booth, { span: 0.36, floor: 0xa9a69f, env: 0.8, power: 2 });
    const lines = new THREE.Box3Helper(bx, 0x1a3fd0);
    lines.material.toneMapped = false;
    const grid = new THREE.GridHelper(2, 20, 0x6f6d68, 0x87847e);
    grid.position.y = 0.0012;
    set.scene.add(lines, grid);
    let shown = null;
    return {
      show(o) { if (shown) { set.table.remove(shown); freeScene(shown); } shown = o; if (o) set.table.add(shadowed(o)); },
      draw(c, { yaw, pitch }) { set.ground.rotation.y = yaw; frameAngle(camera, frame, yaw, pitch, c.width / c.height, 0.92); booth.shoot(set.scene, camera, c); },
      free() { if (shown) { set.table.remove(shown); freeScene(shown); } set.free(); },
    };
  });
}

async function body(root, { state }) {
  root.append(el("p", { className: "pt-status", textContent: "Loading: exporting the bucket…" }));
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
  const booth = makeBooth(), bucket = await loadBucket(), probes = findProbes(bucket.maps), look = { yaw: -3.4, pitch: 0.3 };
  // What the spec asks for: worked out from the model and maps before they went into the file.
  const tex = (c, srgb) => Object.assign(new THREE.Texture(c), { colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
  const source = new THREE.Mesh(bucket.geometry, Object.assign(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { map: tex(bucket.maps.color, true), normalMap: tex(bucket.maps.normal), roughnessMap: tex(bucket.maps.orm), metalnessMap: tex(bucket.maps.orm) }));
  const want = inspect(source, probes), real = await openGlb(bucket.glb), got = inspect(real, probes), [view, other] = makeViews(booth, want.s);
  let dead = false, asked = 0;
  root.replaceChildren(el("style", { textContent: STYLE + `
.ei{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.ei canvas{width:100%;height:clamp(240px,49vh,580px)}
.ei .off{display:grid;gap:8px;align-content:stretch;grid-auto-rows:1fr}
.ei .off>div{border:1.5px dashed var(--mute);border-radius:10px;padding:10px 12px;display:grid;align-content:center;gap:3px;font-size:13px;color:var(--mute)}
.ei .off b{font-size:15px;color:var(--ink);display:flex;justify-content:space-between;gap:8px;align-items:center}
.ei .simtag{display:inline-block;background:var(--yel);color:#1a1600;font-weight:400;font-size:12px;border-radius:4px;padding:2px 9px}
.ei figcaption .row2{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}
.ei-t .pt-table{min-width:960px}
.ei-t th{white-space:nowrap}.ei-t th small{display:block;font-weight:500;color:var(--mute)}
.ei-t td:nth-child(n+5){color:var(--mute)}
.ei-t td:nth-child(1){font-weight:400;white-space:nowrap}
.ei-t td:nth-child(2),.ei-t td:nth-child(3),.ei-t td:nth-child(4){white-space:nowrap;font-variant-numeric:tabular-nums}
.ei-t td .yes,.ei-t td .no{margin-right:6px}
.ei-t tr.hit td{background:color-mix(in srgb,var(--yel) 14%,transparent)}
@media(max-width:900px){.ei{grid-template-columns:1fr 1fr}.ei .off{grid-column:1/-1}.ei canvas{height:210px}}` }));
  const a = canvasOf(8), b = canvasOf(8), info = el("span"), simInfo = el("span"), simName = el("b"), results = el("div", { className: "ei-t" });
  const get = el("button", { type: "button", className: "solid", textContent: "Download the GLB" });
  get.addEventListener("click", () => save("bucket-12l.glb", new Blob([bucket.glb], { type: "model/gltf-binary" })));
  const off = el("div", { className: "off" }, ...ENGINES.map(([name, how]) => el("div", {}, el("b", {}, name, el("span", { className: "skip", textContent: "Not run" })), el("span", { textContent: how }))));
  const grid = el("div", { className: "ei" },
    el("figure", { className: "fig" }, a, el("figcaption", { className: "cap" }, el("b", { textContent: `three.js r${THREE.REVISION}: opened here` }), info)),
    el("figure", { className: "fig" }, b, el("figcaption", { className: "cap" }, el("div", { className: "row2" }, simName, el("span", { className: "simtag", textContent: "Simulation" })), simInfo)),
    off);
  root.append(el("div", { className: "b16" }, grid, el("div", { className: "bar" }, get, el("span", { className: "note", textContent: `bucket-12l.glb, ${size(bucket.glb.length)}. The blue box is the size the spec asks for, standing on the ground. Grid lines are 10 cm apart.` })), results,
    el("p", { className: "note" }, "The expected column is measured from the model and its pictures before they were written to the file. The three.js column is measured after opening the file. A mark shows whether they agree. The simulation is the opened model changed in three.js, then measured again: it is not a picture from Godot, Unity or Unreal, and those engines may fail in other ways. Their columns hold what to compare an import with, in the units each one is documented to use. Nobody has run them, so check the conventions against the version in use. Colors and surface values are read at two places: a typical pixel of the plastic, and the most metallic pixel of the wire.")));
  view.show(real);
  async function simulate() {
    const mine = ++asked, [name, change] = MISTAKES[state.mistake], copy = await openGlb(bucket.glb);
    if (dead || mine !== asked) { freeScene(copy); return; }
    const inner = new THREE.Group();
    inner.add(copy);
    change(inner, want.s.y);
    const bad = inspect(inner, probes), rows = sheet(want, got), sim = sheet(want, bad), missed = sim.filter((r) => !r[3]).length;
    other.show(inner);
    const passes = rows.filter((r) => r[3]).length;
    info.textContent = `${passes} of ${rows.length} checks match what went into the file.`;
    simName.textContent = name;
    simInfo.textContent = missed ? `${missed} of ${sim.length} checks notice it. Made in three.js, not output from any engine.` : "No check notices it. Made in three.js, not output from any engine.";
    const cell = (text, ok) => el("span", {}, mark(ok, "OK", "Off"), text);
    const t = table(["Check", "Spec expects", el("span", {}, "three.js", el("small", { textContent: "Run here" })), el("span", {}, "Simulation", el("small", { textContent: name })), ...ENGINES.map(([n]) => el("span", {}, `${n} `, el("small", {}, el("span", { className: "skip", textContent: "Not run" }), " should show")))],
      rows.map((r, i) => [r[0], r[1], cell(r[2], r[3]), cell(sim[i][2], sim[i][3]), ...r[4]]));
    [...t.querySelectorAll("tbody tr")].forEach((tr, i) => tr.classList.toggle("hit", !sim[i][3]));
    results.replaceChildren(t);
    tiles.schedule();
  }
  const tiles = makeTiles(grid, [[a, view], [b, other]].map(([canvas, v]) => ({ canvas, draw: (c) => v.draw(c, look) })), { label: "The opened model and the simulation. Drag, or use the arrow keys, to turn both.", turn(dx, dy) { look.yaw -= dx; look.pitch = Math.max(0.03, Math.min(1.3, look.pitch + dy)); } });
  await simulate();
  return {
    async update() { await simulate(); },
    dispose() { dead = true; tiles.dispose(); view.free(); other.free(); source.material.dispose(); booth.free(); },
  };
}

const lesson = {
  id: "engine-import-check",
  title: "Engine import check",
  intro: "One bucket exported as a GLB and really opened in three.js, with what came back measured. Godot, Unity and Unreal are not on this page, so they are marked not run. Pick a mistake to simulate it on a copy.",
  look: "For each mistake, look at the picture first and the sheet second. Which ones can you see straight away, which only with the two side by side, and which would you only catch from a number? If you could run just five of these checks in every engine, which five?",
  controls: [{ key: "mistake", label: "Simulated mistake", type: "choice", value: "zup", options: Object.entries(MISTAKES).map(([k, [n]]) => [k, n]) }],
  body,
};

// The card's picture: the same shape in plain colors, so no maps are painted before the example is opened.
function picture() {
  const booth = makeBooth(), g = bucketShape(), color = [], uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) color.push(...(within(uv.getX(i), uv.getY(i), WIRE) ? [0.5, 0.5, 0.5] : [0.55, 0.07, 0.05]));
  g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })), camera = new THREE.PerspectiveCamera(26, 1), set = makeSet(booth, { span: 0.3, floor: null }), c = canvasOf(300, 400);
  set.table.add(shadowed(o));
  frameAngle(camera, pointsOf(o), -3.4, 0.3, 0.75, 0.86);
  booth.shoot(set.scene, camera, c);
  const src = c.toDataURL("image/png");
  set.free(); booth.free();
  return src;
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  const src = still, row = (name, run) => el("div", { style: `display:flex;justify-content:space-between;gap:10px;font-size:13px;border-radius:7px;padding:5px 9px;${run ? "color:light-dark(#14592c,#9fe3b4)" : "color:var(--mute)"}` }, el("span", { textContent: name }), el("span", { textContent: run ? "Opened" : "Not run" }));
  mountCard(stage, el("div", { style: "display:grid;grid-template-columns:42% 1fr;width:100%;height:100%;align-items:center;gap:6px;padding-right:12px" }, el("img", { src, alt: "", style: "width:100%;height:100%;object-fit:contain;min-width:0" }), el("div", { style: "display:grid;gap:5px;padding-top:26px" }, row("three.js", true), row("Godot"), row("Unity"), row("Unreal"))), lesson);
}
