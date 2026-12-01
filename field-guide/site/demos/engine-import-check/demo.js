/* Engine import check: one GLB really opened in three.js and read back, beside labeled simulations of import mistakes. Other engines are not run. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { toLinear } from "../../examples/lib/b14-kit.js";
import { RAD, canvasOf, frameAngle, makeSet, num, pointsOf, save, shadowed, size } from "../../examples/lib/b16-kit.js";
import { boxOf, freeScene, meshesOf, openGlb, pixels } from "../../examples/lib/b16-glb.js";
import { MAP, loadBucket, mikk } from "../../examples/lib/b16-bucket.js";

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
      draw(c, { yaw, pitch }) { set.ground.rotation.y = -yaw; frameAngle(camera, frame, -yaw, pitch, c.width / c.height, 0.92); booth.shoot(set.scene, camera, c); },
      free() { if (shown) { set.table.remove(shown); freeScene(shown); } set.free(); },
    };
  });
}

export default {
  title: "Engine import check",
  intro: "One bucket exported as a GLB and really opened in three.js, with what came back measured. Godot, Unity and Unreal are not on this page, so they are marked not run. Pick a mistake below to simulate it on a copy.",
  sample: "Simulations are made in three.js. Other engines: not run",
  about: "Engines differ in which way is up, how long a unit is and how maps are read, so a model that is right in one can arrive turned over, giant or wrongly lit in another. An automatic import check compares what came back with the spec. Some mistakes are plain in a picture, and others show only in a number.",
  notes: `The blue box stands on the ground. The spec's values are measured from the model and its pictures before they were written to the file, three.js's after opening it. A simulation is the opened model changed in three.js, then measured again: those engines may fail in other ways. What an engine should show is in the units it is documented to use. Nobody has run them, so check the conventions against the version in use. ${ENGINES.map(([n, how]) => `${n}: ${how}`).join(". ").replaceAll("..", ".")}. Colors and surface values are read at a typical pixel of the plastic and the most metallic pixel of the wire.`,
  tools: [{ key: "get", label: "Download the GLB", type: "action" }],
  async start(state, kit) {
    const booth = makeBooth(), bucket = await loadBucket(), probes = findProbes(bucket.maps);
    // What the spec asks for: worked out from the model and maps before they went into the file.
    const tex = (c, srgb) => Object.assign(new THREE.Texture(c), { colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
    const source = new THREE.Mesh(bucket.geometry, Object.assign(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), { map: tex(bucket.maps.color, true), normalMap: tex(bucket.maps.normal), roughnessMap: tex(bucket.maps.orm), metalnessMap: tex(bucket.maps.orm) }));
    const want = inspect(source, probes), real = await openGlb(bucket.glb), rows = sheet(want, inspect(real, probes)), [view, other] = makeViews(booth, want.s);
    let picked = "zup", shown = "", sim = rows, chosen = "Up", asked = 0;
    async function simulate() {
      const mine = ++asked, key = picked, copy = await openGlb(bucket.glb);
      if (mine !== asked) return freeScene(copy);
      const inner = new THREE.Group();
      inner.add(copy);
      MISTAKES[key][1](inner, want.s.y);
      sim = sheet(want, inspect(inner, probes));
      other.show(inner);
      shown = key;
      // Start on a check that notices it, if the chosen one doesn't
      if (sim.find((r) => r[0] === chosen)[3]) chosen = sim.find((r) => !r[3])?.[0] ?? chosen;
      kit.refresh();
    }
    const title = () => `Simulation: ${MISTAKES[shown][0].toLowerCase().replace(/^z-up read as y-up/, "Z-up read as Y-up")}`, missed = () => sim.filter((r) => !r[3]).length, notice = () => (missed() ? `${missed()} of ${sim.length} checks notice it.` : "No check notices it.");
    view.show(real);
    await simulate();
    return {
      look: { yaw: 3.4, pitch: 0.3 }, lo: 0.03, hi: 1.3,
      windows: [
        { label: `three.js r${THREE.REVISION}: opened here`, lines: [`${rows.filter((r) => r[3]).length} of ${rows.length} checks match the spec`, "Blue box: spec size. Grid: 10 cm"], aspect: 1.25, draw: (c, look) => view.draw(c, look) },
        { label: title, lines: () => [`${missed()} of ${sim.length} checks notice it`, "Not output from any engine"], aspect: 1.25, draw: (c, look) => other.draw(c, look) },
      ],
      heading: () => `${title()}. ${notice()}`,
      // The checks that notice it come first
      details: () => sim.map((r, i) => ({ r, real: rows[i] })).sort((a, b) => a.r[3] - b.r[3]).map(({ r, real: q }) => ({ id: r[0], label: r[0], value: r[2], limit: q[2] === r[1] && q[3] ? `Spec and three.js: ${r[1]}` : `Spec: ${r[1]}. three.js: ${q[2]}${q[3] ? "" : ", off"}`, ok: r[3] })),
      chosen: () => chosen, choose(id) { chosen = id; kit.refresh(); },
      itemsTitle: () => "Mistakes to simulate in three.js. Godot 4, Unity and Unreal 5: not run.",
      items: Object.entries(MISTAKES).map(([id, [label]]) => ({ id, label })),
      picked: () => picked, pick(id) { picked = id; simulate(); },
      numbers: () => { const r = rows.find((q) => q[0] === chosen); return [["Chosen check", r[0]], ["Spec expects", r[1]], ...ENGINES.map(([n], k) => [`${n}, not run`, `should show: ${r[4][k]}`]), ["File", `bucket-12l.glb, ${size(bucket.glb.length)}`]]; },
      table: () => ({ head: ["Check", "Spec expects", "three.js, run here", title(), ...ENGINES.map(([n]) => `${n}, not run, should show`)], rows: rows.map((r, i) => [r[0], r[1], r[3] ? r[2] : { mark: r[2] }, sim[i][3] ? sim[i][2] : { mark: sim[i][2] }, ...r[4]]) }),
      update(key) { if (key === "get") { save("bucket-12l.glb", new Blob([bucket.glb], { type: "model/gltf-binary" })); kit.say(`bucket-12l.glb, ${size(bucket.glb.length)}`); } },
    };
  },
};
