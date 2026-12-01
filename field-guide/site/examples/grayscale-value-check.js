/* Grayscale value check: five items in color and as luminance, before and after two of them are given different light and dark. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { contactPatch, disposeScene, el, makeBooth, makeTiles, sun } from "./lib/pilotb-booth.js";
import { STYLE, canvasOf, chip, contrast, luminance, pct, readable, toByte, toLinear } from "./lib/b14-kit.js";
import { AT, NAMES, buildSet } from "./lib/b14-values.js";
import { brickMaterial, floorOf, wallOf } from "./lib/b14-yard.js";

const WALLS = { green: "#6f9a70", pale: "#d8d4c6", dark: "#45484c" }, VERSIONS = ["first", "fixed"];

function makeScene(booth, version) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 12), items = buildSet(version), brick = brickMaterial("white");
  scene.environment = booth.env; scene.environmentIntensity = 0.6;
  const wall = wallOf(brick, 3.4, 1.8, -0.17), floor = floorOf("asphalt", 3.4, 1.6, { z: 0.62, tint: 0xd8d2c8 });
  scene.add(wall, floor, ...items);
  const light = sun(scene, { intensity: 2.1, span: 0.55, position: [-0.5, 1.1, 1.7], mapSize: 2048 });
  light.shadow.normalBias = 0.002; light.shadow.radius = 5;
  items.forEach((it, i) => { const p = contactPatch(0.15, 0.13, 0.6); p.position.set(AT[i], 0.001, 0); scene.add(p); it.userData.patch = p; });
  return {
    scene, items, camera,
    paint(color) { brick.color.set(color); },
    aim(aspect, look) {
      const half = Math.tan((camera.fov * Math.PI) / 360), d = Math.max(0.135 / half, 0.375 / (half * aspect)) + 0.06;
      camera.position.set(Math.sin(look.yaw) * Math.cos(look.pitch) * d, 0.112 + Math.sin(look.pitch) * d, Math.cos(look.yaw) * Math.cos(look.pitch) * d);
      camera.lookAt(0, 0.112, 0); camera.aspect = aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
    draw(canvas) { booth.shoot(scene, camera, canvas); },
    // Which item and which part of its label each pixel shows: red is base, green is mark, blue holds the item's number.
    ids(canvas) {
      const keep = [], bg = scene.background, env = scene.environment;
      wall.visible = floor.visible = false;
      items.forEach((it, i) => { it.userData.patch.visible = false; it.traverse((o) => { if (!o.isMesh) return; keep.push([o, o.material]); o.material = new THREE.MeshBasicMaterial({ map: o.userData.ids ?? null, color: o.userData.ids ? 0xffffff : 0, toneMapped: false }); o.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <colorspace_fragment>", `gl_FragColor = vec4(step(.5, gl_FragColor.r), step(.5, gl_FragColor.g), ${((i + 1) * 40 / 255).toFixed(6)}, 1.);`); }; o.material.customProgramCacheKey = () => `b14-id-${i}`; }); });
      booth.shoot(scene, camera, canvas);
      for (const [o, m] of keep) { o.material.map = null; o.material.dispose(); o.material = m; }
      for (const it of items) it.userData.patch.visible = true;
      wall.visible = floor.visible = true; scene.background = bg; scene.environment = env;
    },
    free() { scene.traverse((o) => o.userData.ids?.dispose?.()); disposeScene(scene); },
  };
}

/* Everything here is read from the finished picture.
   label  contrast between the average luminance of a label's base and of its mark
   edge   share of the item's outline where 3 pixels inside and 3 pixels outside differ by at least `need` */
function measure(picture, idCanvas, need) {
  const w = picture.width, h = picture.height, p = readable(picture).getImageData(0, 0, w, h).data, d = readable(idCanvas).getImageData(0, 0, w, h).data, n = NAMES.length;
  const sums = Array.from({ length: n }, () => ({ base: [0, 0], mark: [0, 0], x: [w, 0], y: 0, edge: 0, clear: 0 })), owner = new Uint8Array(w * h), lum = new Float32Array(w * h), add = (s, v) => { s[0] += v; s[1]++; };
  for (let i = 0; i < w * h; i++) {
    const k = i * 4, l = (lum[i] = luminance(p[k], p[k + 1], p[k + 2])), id = d[k + 2] / 40, q = Math.round(id);
    if (!d[k + 3]) continue;
    if (d[k + 3] < 250 || Math.abs(id - q) > 0.06 || !q || q > n) { owner[i] = 99; continue; }
    owner[i] = q;
    const s = sums[q - 1], x = i % w;
    s.x[0] = Math.min(s.x[0], x); s.x[1] = Math.max(s.x[1], x); s.y = Math.max(s.y, Math.floor(i / w));
    if (d[k] > 250 && d[k + 1] < 5) add(s.base, l); else if (d[k + 1] > 250 && d[k] < 5) add(s.mark, l);
  }
  // Average of a 3 × 3 patch, so one speck on the ground doesn't count
  const patch = (x, y) => { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += lum[(y + b) * w + x + a]; return s / 9; };
  for (let y = 5; y < h - 5; y++) for (let x = 5; x < w - 5; x++) {
    const o = owner[y * w + x];
    if (!o || o === 99) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = owner[(y + b) * w + x + a];
      if (next === o || owner[(y + 4 * b) * w + x + 4 * a] || owner[(y - 3 * b) * w + x - 3 * a] !== o) continue;
      sums[o - 1].edge++;
      if (contrast(patch(x - 3 * a, y - 3 * b), patch(x + 4 * a, y + 4 * b)) >= need) sums[o - 1].clear++;
      break;
    }
  }
  const mean = ([s, c]) => (c ? s / c : 0);
  return sums.map((s) => ({ label: contrast(mean(s.base), mean(s.mark)), edge: s.edge ? s.clear / s.edge : 0, x: (s.x[0] + s.x[1]) / 2 / w, y: s.y / h }));
}
function toGray(from, to) {
  const x = from.width, y = from.height, img = readable(from).getImageData(0, 0, x, y), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const g = toByte(0.2126 * toLinear[d[i]] + 0.7152 * toLinear[d[i + 1]] + 0.0722 * toLinear[d[i + 2]]); d[i] = d[i + 1] = d[i + 2] = g; }
  to.getContext("2d").putImageData(img, 0, 0);
}
const ratio = (v) => `${v.toFixed(2)}:1`;

async function body(root, { state }) {
  const booth = makeBooth(), sets = VERSIONS.map((v) => makeScene(booth, v)), look = { yaw: 0, pitch: 0.12 };
  root.append(el("style", { textContent: STYLE + `
.gv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.gv canvas{width:100%;height:clamp(150px,29vh,320px)}
.gv .tile b{position:absolute;left:8px;top:8px;font-size:13px;background:var(--bg);color:var(--ink);border-radius:4px;padding:2px 10px}
.gv .tile{cursor:grab}
@media(max-width:700px){.gv canvas{height:150px}.gv{grid-template-columns:minmax(0,1fr)}}` }));
  const tile = (name) => { const canvas = canvasOf(8), box = el("div", { className: "tile" }, canvas, el("b", { textContent: name })); return { canvas, box }; };
  const T = [tile("First version, in color"), tile("First version, luminance only"), tile("Fixed version, in color"), tile("Fixed version, luminance only")];
  const grid = el("div", { className: "gv" }, ...T.map((t) => t.box)), tableBox = el("div", { className: "pt-scroll" }), info = el("p", { className: "note" });
  root.append(el("div", { className: "b14" }, grid, tableBox, info));
  const plain = canvasOf(8), ids = canvasOf(8), results = [null, null];
  function drawRow(k) {
    const color = T[k * 2].canvas, gray = T[k * 2 + 1].canvas, s = sets[k], w = color.width, h = color.height;
    for (const c of [plain, ids]) { c.width = w; c.height = h; }
    s.paint(WALLS[state.wall]);
    s.aim(w / h, look);
    s.draw(plain);
    s.ids(ids);
    color.getContext("2d").drawImage(plain, 0, 0);
    results[k] = measure(plain, ids, state.need);
    toGray(plain, plain);
    const x = gray.getContext("2d");
    x.drawImage(plain, 0, 0, gray.width, gray.height);
    if (state.tags) results[k].forEach((r) => {
      const size = Math.max(11, Math.round(gray.height * 0.066)), bad = Number(r.label.toFixed(2)) < state.need, X = r.x * gray.width, Y = Math.min(gray.height - size, r.y * gray.height + size * 1.1), t = ratio(r.label);
      x.font = `700 ${size}px "IBM Plex Sans", Arial`;
      const wide = x.measureText(t).width + size;
      x.fillStyle = bad ? "#8f2413" : "#14592c"; x.beginPath(); x.roundRect(X - wide / 2, Y - size * 0.75, wide, size * 1.5, size); x.fill();
      x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, X, Y + 1);
    });
  }
  function drawTable() {
    const label = (r) => el("td", { className: "num" }, ratio(r.label), " ", chip(Number(r.label.toFixed(2)) >= state.need)), edge = (r) => el("td", { className: "num" }, pct(r.edge), " ", chip(Math.round(r.edge * 100) >= 50));
    const th = (t) => el("th", { textContent: t, className: "num", scope: "col" });
    tableBox.replaceChildren(el("table", { className: "pt-table" },
      el("thead", {}, el("tr", {}, el("th", { textContent: "Measured", scope: "col" }), th("Mark on label, first"), th("Mark on label, fixed"), th("Outline clear, first"), th("Outline clear, fixed"))),
      el("tbody", {}, ...NAMES.map((n, i) => el("tr", {}, el("th", { textContent: n, scope: "row" }), label(results[0][i]), label(results[1][i]), edge(results[0][i]), edge(results[1][i]))))));
  }
  info.textContent = "Luminance is computed per pixel from linear light (0.2126 red, 0.7152 green, 0.0722 blue) and shown as gray. A ratio is (lighter + 0.05) / (darker + 0.05). Mark on label: the average of all its pixels in the picture above. Outline clear: the share of the item's outline where the two sides reach the contrast needed. It passes at 50%. Only the soda can and the laundry bottle change between versions.";
  const tiles = makeTiles(grid, T.map((t, i) => ({ canvas: t.canvas, draw() { if (i % 2) return; drawRow(i / 2); if (i === 2) drawTable(); } })), {
    label: "Five items against a wall. Drag, or use the arrow keys, to look around.",
    turn(dx, dy) { look.yaw = Math.max(-0.45, Math.min(0.45, look.yaw - dx)); look.pitch = Math.max(0.02, Math.min(0.5, look.pitch + dy)); },
  });
  return { update() { tiles.schedule(); }, dispose() { tiles.dispose(); for (const s of sets) s.free(); booth.free(); } };
}

const lesson = {
  id: "grayscale-value-check",
  title: "Grayscale value check",
  intro: "Five items in color on the left and as luminance alone on the right. Below them is a second version, where two items keep their hues but change light and dark. The tags are the measured contrast of each label's mark.",
  look: "Cover the left side. Which labels can you still read, and which item is hard to find at all? Change the wall: does the same item fail? An item can land on any ground, so is its outline a fair thing to test? How much contrast would you ask for?",
  controls: [
    { key: "need", label: "Contrast needed", type: "range", min: 1.1, max: 3, step: 0.1, value: 1.5, format: (v) => `${v.toFixed(1)}:1` },
    { key: "wall", label: "Wall", type: "choice", value: "green", options: [["green", "Green"], ["pale", "Pale"], ["dark", "Dark"]] },
    { key: "tags", label: "Tags", type: "toggle", value: true },
  ],
  body,
};

function picture() {
  const booth = makeBooth(), s = makeScene(booth, "first"), out = canvasOf(640, 400), x = out.getContext("2d"), c = canvasOf(640, 198), g = canvasOf(640, 198);
  s.paint(WALLS.green); s.aim(640 / 198, { yaw: 0, pitch: 0.12 }); s.draw(c); toGray(c, g);
  x.drawImage(c, 0, 0); x.drawImage(g, 0, 202);
  s.free(); booth.free();
  return out.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, still, lesson);
}
