/* Isometric presets: one item under common flat cameras, and a tile grid built from one floor sprite per camera. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { fbm, makeBooth, makeTiles, noise, rng } from "./lib/pilotb-booth.js";
import { canvasTexture } from "./lib/b06-kit.js";
import { RAD, STYLE, axes, canvasOf, copyOf, el, loadProp, loadProps, makeSet, nameOf, num, nums, patchFor, shadowed } from "./lib/b16-kit.js";

const EXACT = Math.atan(Math.SQRT1_2) / RAD, EDGE = Math.atan(0.5) / RAD;
const PRESETS = [
  { id: "two", name: "2:1", sub: "Tilt 30°", tilt: 30, yaw: 45 },
  { id: "true", name: "True isometric", sub: `Tilt ${EXACT.toFixed(3)}°`, tilt: EXACT, yaw: 45 },
  { id: "edge", name: "26.565° used as the tilt", sub: `Tilt ${EDGE.toFixed(3)}°`, tilt: EDGE, yaw: 45 },
  { id: "steep", name: "Steep", sub: "Tilt 45°", tilt: 45, yaw: 45 },
  { id: "front", name: "Straight on", sub: "Tilt 45°, no turn", tilt: 45, yaw: 0 },
];
const IDS = ["parcel", "paint", "tv", "pizza", "bag"], ZOOM = 3;

/* ---------- The floor: one concrete slab, repeated ---------- */
const S = 256;
let slabs = null;
function slab() {
  return (slabs ??= [0, 1].map((k) => {
    const c = canvasOf(S), x = c.getContext("2d"), img = x.createImageData(S, S), r = rng(4 + k);
    const spots = Array.from({ length: 5 }, () => [r() * S, r() * S, 10 + r() * 26]);
    for (let j = 0, i = 0; j < S; j++) for (let q = 0; q < S; q++, i += 4) {
      const edge = Math.min(q, j, S - 1 - q, S - 1 - j), joint = edge < 5 ? 0.62 : edge < 9 ? 0.86 : 1;
      let v = (k ? 148 : 172) * (0.84 + 0.3 * fbm(q * 0.022, j * 0.022, k * 9, 4)) * (0.95 + 0.1 * noise(q * 0.5, j * 0.5, k)) * joint;
      for (const [a, b, R] of spots) { const d = Math.hypot(q - a, j - b); if (d < R) v *= 0.9 + 0.1 * (d / R); }
      img.data.set([v, v * 0.985, v * 0.955, 255], i);
    }
    x.putImageData(img, 0, 0);
    return { canvas: c, data: img.data };
  }));
}
function floorMesh(tile) {
  const N = 7, c = canvasOf(S * 2), x = c.getContext("2d"), [a, b] = slab();
  for (const [i, j] of [[0, 0], [1, 1]]) x.drawImage(a.canvas, i * S, j * S);
  for (const [i, j] of [[1, 0], [0, 1]]) x.drawImage(b.canvas, i * S, j * S);
  const map = canvasTexture(c, { repeat: true });
  map.repeat.set(N / 2, N / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(tile * N, tile * N).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  m.receiveShadow = true;
  return m;
}

/* ---------- The sprite test ---------- */
// One floor tile, W pixels wide, drawn once with no smoothing: a pixel is filled when its center is inside the tile.
function tileSprite(preset, W, data) {
  const sin = Math.sin(preset.tilt * RAD), diamond = preset.yaw !== 0, H = W * sin, h = Math.ceil(H), out = new ImageData(W, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const a = (x + 0.5) / W, b = (y + 0.5) / H, u = diamond ? a + b - 0.5 : a, v = diamond ? b - a + 0.5 : b;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const i = (Math.floor(v * S) * S + Math.floor(u * S)) * 4;
    out.data.set([data[i], data[i + 1], data[i + 2], 255], (y * W + x) * 4);
  }
  return { img: out, W, H, h, diamond };
}
// How many pixels across each row of the tile's upper left edge moves. Read from the sprite.
function steps({ img, W, h, diamond }) {
  if (!diamond) return null;
  const first = [];
  for (let y = 0; y < h; y++) { let x = 0; while (x < W && !img.data[(y * W + x) * 4 + 3]) x++; first.push(x); }
  const out = [];
  for (let y = 1; y < h && first[y] < first[y - 1]; y++) out.push(first[y - 1] - first[y]);
  return out;
}
// Places copies on a grid, rounding each to whole pixels, and counts how often each pixel was painted.
function paste(sprites, w, h) {
  const s = sprites[0], px = new Uint8ClampedArray(w * h * 4), times = new Uint8Array(w * h), stepX = s.diamond ? s.W / 2 : s.W, stepY = s.diamond ? s.H / 2 : s.H, n = Math.ceil(Math.max(w / stepX, h / stepY)) + 4;
  for (let i = 0; i < w * h; i++) px.set([255, 0, 200, 255], i * 4);
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const cx = w / 2 + (s.diamond ? (i - j) * stepX : i * stepX), cy = h / 2 + (s.diamond ? (i + j) * stepY : j * stepY), x0 = Math.round(cx - s.W / 2), y0 = Math.round(cy - s.H / 2), img = sprites[(i + j) & 1].img;
    if (x0 >= w || y0 >= h || x0 + s.W <= 0 || y0 + s.h <= 0) continue;
    for (let y = Math.max(0, -y0); y < s.h && y + y0 < h; y++) for (let x = Math.max(0, -x0); x < s.W && x + x0 < w; x++) {
      const q = (y * s.W + x) * 4;
      if (!img.data[q + 3]) continue;
      const t = (y + y0) * w + x + x0;
      times[t]++;
      px.set([img.data[q], img.data[q + 1], img.data[q + 2], 255], t * 4);
    }
  }
  return { img: new ImageData(px, w, h), times };
}
// Gaps and doubles over an area with nothing cut off, per 100 tiles.
function seams(sprites) {
  const s = sprites[0], w = Math.round(s.W * 8), h = Math.round(s.H * 8), { times } = paste(sprites, w, h), tiles = (w * h) / (s.diamond ? (s.W * s.H) / 2 : s.W * s.H);
  let gap = 0, twice = 0;
  for (const t of times) { if (!t) gap++; else if (t > 1) twice++; }
  return { gap, twice, tiles: Math.round(tiles) };
}

/* ---------- The item, drawn smoothly ---------- */
async function makeScene(booth, id) {
  const object = shadowed(copyOf(await loadProp(id))), box = new THREE.Box3().setFromObject(object, true).getSize(new THREE.Vector3()), tile = Math.max(0.1, Math.ceil((Math.max(box.x, box.z) * 1.12) / 0.05) * 0.05);
  const set = makeSet(booth, { span: tile * 2.4, floor: null, env: 0.6, power: 2.3, from: [-0.9, 1.5, 0.35] }), floor = floorMesh(tile), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100), item = new THREE.Group();
  item.add(object, patchFor(object, 0.4));
  // The item's own tile, marked on the ground
  const line = new THREE.MeshBasicMaterial({ color: 0xffd400, toneMapped: false });
  for (const [x, z] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x ? tile * 0.022 : tile * 1.022, x ? tile * 1.022 : tile * 0.022).rotateX(-Math.PI / 2), line); m.position.set((x * tile) / 2, tile * 0.003, (z * tile) / 2); set.table.add(m); }
  set.scene.background = new THREE.Color(0x6e7276);
  set.table.add(floor, item);
  const v = new THREE.Vector3();
  return {
    tile, box,
    draw(canvas, p, turn) {
      const w = canvas.width, h = canvas.height, yaw = p.yaw * RAD, tilt = p.tilt * RAD, half = tile * 0.98, d = tile * 12, { f } = axes(yaw, tilt), mid = box.y * 0.36;
      Object.assign(camera, { left: -half, right: half, top: (half * h) / w, bottom: (-half * h) / w, far: d * 3 });
      camera.position.set(f[0] * d, f[1] * d + mid, f[2] * d);
      camera.lookAt(0, mid, 0);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      item.rotation.y = turn * RAD;
      booth.shoot(set.scene, camera, canvas);
      // The tile's corners, as they land in the picture
      camera.updateMatrixWorld();
      const at = (x, z) => { v.set(x * tile / 2, 0.0005, z * tile / 2).project(camera); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; };
      const q = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
      const xs = q.map((c) => c[0]), ys = q.map((c) => c[1]), dx = q[2][0] - q[3][0], dy = q[2][1] - q[3][1];
      return { ratio: (Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys)), edge: Math.abs(Math.atan2(dy, dx) / RAD) };
    },
    free() { set.table.remove(item); set.free(); },
  };
}

async function body(root, { state }) {
  const booth = makeBooth();
  let scene = await makeScene(booth, state.item), dead = false, asked = 0;
  root.append(el("style", { textContent: STYLE + `
.iso{display:grid;grid-template-columns:repeat(${PRESETS.length},minmax(0,1fr));gap:8px}
.iso .view{width:100%;height:clamp(180px,38vh,380px)}
.iso .tiles{width:100%;height:150px;border-top:2px solid var(--bg)}
.iso .cap b{min-height:2.6em;line-height:1.3}
.iso .cap b small{display:block;font-weight:500;font-size:13px;color:var(--mute)}
.iso .run{display:block;margin-top:6px;font:400 12px ui-monospace,Menlo,monospace;color:var(--ink);overflow-wrap:anywhere;min-height:3em}
.iso .run em{font-style:normal;background:light-dark(#fadbd5,#6a2a1e);border-radius:3px}
.pinkkey{display:inline-block;width:11px;height:11px;border-radius:3px;background:#ff00c8;vertical-align:-1px;margin-right:4px}
@media(max-width:900px){.iso{grid-template-columns:1fr 1fr}.iso .view{height:170px}.iso .tiles{height:120px}}` }));
  const T = PRESETS.map((p) => {
    const view = canvasOf(8), tiles = canvasOf(8), info = el("div");
    view.className = "view"; tiles.className = "tiles pix";
    return { p, view, tiles, info, fig: el("figure", { className: "fig" }, view, tiles, el("figcaption", { className: "cap" }, el("b", {}, p.name, el("small", { textContent: p.sub })), info)) };
  });
  const grid = el("div", { className: "iso" }, ...T.map((t) => t.fig)), note = el("span");
  root.append(el("div", { className: "b16" }, grid, el("p", { className: "note" }, note,
    " Below each picture: one floor tile drawn once with no smoothing at that camera, then copied onto a grid with every copy moved to the nearest whole pixel, shown ", `${ZOOM} times enlarged. `, el("i", { className: "pinkkey" }), "Pink is a gap where no copy landed. Gaps and overlaps are counted over a patch 8 tiles wide and 8 tiles high in the picture. Steps are how many pixels the tile's upper left edge moves across for each row down, read from the tile; the ones that differ from the first are marked.",
    ` All cameras are orthographic. The two numbers for 2:1 are often mixed up: 26.565° is the slope of the tile's edge on the screen, measured here, and 30° is the camera's tilt that makes it.`)));
  const results = new Map();
  function measure() {
    const [a, b] = slab();
    for (const { p } of T) { const list = [tileSprite(p, state.width, a.data), tileSprite(p, state.width, b.data)]; results.set(p.id, { list, seam: seams(list), run: steps(list[0]) }); }
  }
  const tiles = makeTiles(grid, T.flatMap((t) => [
    { canvas: t.view, draw(c) {
      const m = scene.draw(c, t.p, state.turn), { list: [s], seam, run } = results.get(t.p.id);
      t.info.replaceChildren(nums([["Edge slope on screen", `${m.edge.toFixed(2)}°`], ["Tile, wide to high", `${m.ratio.toFixed(3)}:1`], ["Tile in pixels", `${s.W} × ${num(s.H, Math.abs(s.H - Math.round(s.H)) > 1e-6 ? 2 : 0)}`], ["Gaps", `${num(seam.gap)} pixels`], ["Overlaps", `${num(seam.twice)} pixels`]]),
        el("span", { className: "run" }, run ? "Steps " : "Edges follow the pixel rows", ...(run ?? []).slice(0, 24).map((n) => el(n === run[0] ? "span" : "em", { textContent: n, style: "display:inline;margin-right:4px" }))));
    } },
    { canvas: t.tiles, draw(c) {
      const z = Math.max(1, Math.round((ZOOM * c.width) / c.clientWidth)), w = Math.ceil(c.width / z), h = Math.ceil(c.height / z), { img } = paste(results.get(t.p.id).list, w, h), small = canvasOf(w, h), x = c.getContext("2d");
      small.getContext("2d").putImageData(img, 0, 0);
      x.imageSmoothingEnabled = false;
      x.drawImage(small, 0, 0, w * z, h * z);
    } },
  ]));
  const say = () => { note.textContent = `The ${nameOf(state.item).toLowerCase()} stands on floor tiles ${num(scene.tile * 100)} cm wide, drawn smoothly. The yellow line is its tile.`; };
  measure(); say();
  return {
    async update(s, k) {
      if (k === "item") { const mine = ++asked, next = await makeScene(booth, s.item); if (dead || mine !== asked) { next.free(); return; } scene.free(); scene = next; say(); }
      if (k === "width") measure();
      tiles.schedule();
    },
    dispose() { dead = true; tiles.dispose(); scene.free(); booth.free(); },
  };
}

const lesson = {
  id: "isometric-presets",
  title: "Isometric presets",
  intro: "The same item under five common flat cameras. Under each one, a floor tile drawn at that camera is copied onto a pixel grid.",
  look: "Look along the tile edges and for pink: at which cameras do the copies fit, and does that change with the tile size? Which camera shows the item best, and is that the one whose tiles line up? If the game blends its tiles or uses real 3D, does any of this still matter?",
  controls: [
    { key: "item", label: "Item", type: "choice", value: "parcel", options: IDS.map((id) => [id, nameOf(id)]) },
    { key: "turn", label: "Item turned", type: "choice", value: 0, options: [[0, "0°"], [90, "90°"], [180, "180°"], [270, "270°"]] },
    { key: "width", label: "Tile width in pixels", type: "choice", value: 32, options: [24, 32, 48, 64] },
  ],
  body,
};

async function picture() {
  await loadProps(["parcel"]);
  const booth = makeBooth(), scene = await makeScene(booth, "parcel"), out = canvasOf(640, 400), x = out.getContext("2d"), a = canvasOf(318, 400);
  [PRESETS[0], PRESETS[1]].forEach((p, i) => { scene.draw(a, p, 0); x.drawImage(a, i * 322, 0); });
  scene.free(); booth.free();
  return out.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
