/* Units and orientation: the drinks can as it should arrive in a game, beside the same can with three export mistakes. */
import * as THREE from "three";
import { loadTestModel } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { disposeScene, el, makeBooth, makeTiles, rng, sun } from "./lib/pilotb-booth.js";
import { STYLE, canvasTexture, say, table, tarmac, tile, tiles, toScreen } from "./lib/b06-kit.js";

/* ---------- The scene ---------- */
// Lines on the ground: every meter strong, every 10 cm faint. The middle of one square is at the origin.
function grid(half) {
  const minor = [], group = new THREE.Group();
  for (let i = -15; i <= 15; i++) if ((i + 5) % 10) minor.push(i / 10, 0, -1.5, i / 10, 0, 1.5, -1.5, 0, i / 10, 1.5, 0, i / 10);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(minor, 3));
  group.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, toneMapped: false })));
  // Meter lines as thin strips, so they keep their width
  const strip = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.8 });
  for (let i = -half; i < half; i++) for (const turn of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, half * 2), strip); m.rotation.set(-Math.PI / 2, 0, turn * Math.PI / 2); m.position.set(turn ? 0 : i + 0.5, 0.0006, turn ? i + 0.5 : 0); group.add(m); }
  group.position.y = 0.001;
  return group;
}
// A row of shops across the street, 7.4 m tall, painted on a flat wall.
function shops() {
  const W = 1024, H = 256, c = el("canvas", { width: W, height: H }), x = c.getContext("2d"), k = H / 7.4;
  const r = rng(6), box = (px, py, w, h, color) => { x.fillStyle = color; x.fillRect(px * k, H - (py + h) * k, w * k, h * k); };
  ["#8a5a48", "#a08c74", "#7c6a64", "#94705a", "#8a8678", "#85533f"].forEach((wall, i) => {
    const at = i * 4.94;
    box(at, 0, 4.94, 7.4, wall);
    for (let j = 0; j < 260; j++) box(at + r() * 4.9, r() * 7.4, 0.22, 0.07, `rgba(${r() > 0.5 ? "255,240,220" : "20,10,5"},.1)`);
    box(at + 0.25, 0.4, 2.9, 2.2, "#1b242b"); box(at + 0.4, 0.5, 2.6, 2, "#3b4c57"); box(at + 3.5, 0, 1.1, 2.4, ["#2f4a3a", "#5a2e2a", "#2b3b5c"][i % 3]);
    box(at + 0.1, 2.75, 4.7, 0.6, ["#283c57", "#5d2a28", "#2d4b3c", "#3a3a3c"][i % 4]);
    for (const w of [0.7, 2.9]) { box(at + w, 4.2, 1.2, 1.7, "#e6e1d4"); box(at + w + 0.1, 4.3, 1, 1.5, "#33424d"); box(at + w + 0.1, 5, 1, 0.07, "#e6e1d4"); box(at + w - 0.1, 4.05, 1.4, 0.15, "#cfc8b8"); }
    box(at, 7.05, 4.94, 0.35, "#d8d0bf"); box(at, 0, 0.06, 7.4, "rgba(0,0,0,.35)");
  });
  const map = canvasTexture(c, { repeat: true });
  map.repeat.set(3, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry((3 * W) / k, 7.4), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
  m.position.set(0, 3.7, -9);
  return m;
}
// A flat standing figure, 1.75 m tall, like the cutouts used for scale in buildings.
function figure() {
  const s = new THREE.Shape(), right = [[0.05, 1.75], [0.085, 1.7], [0.09, 1.62], [0.06, 1.54], [0.06, 1.5], [0.2, 1.44], [0.245, 1.38], [0.27, 1.12], [0.28, 0.86], [0.25, 0.8], [0.22, 0.86], [0.2, 1.1], [0.175, 1.2], [0.17, 0.95], [0.175, 0.5], [0.16, 0.1], [0.2, 0.0], [0.05, 0.0], [0.06, 0.1], [0.04, 0.5], [0.015, 0.82]];
  s.moveTo(-0.05, 1.75);
  for (const [x, y] of right) s.lineTo(x, y);
  for (const [x, y] of [...right].reverse().slice(0, -1)) s.lineTo(-x, y);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: 0x2c5b8a, roughness: 0.8, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}
// What each mistake does to the numbers in the file.
const MISTAKES = {
  units: new THREE.Matrix4().makeScale(100, 100, 100),
  zup: new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1),      // up written as z, read as y
  pivot: (height) => new THREE.Matrix4().makeTranslation(0, -height / 2, 0),
};
function wrong(state, height) {
  const m = new THREE.Matrix4();
  if (state.pivot) m.premultiply(MISTAKES.pivot(height));
  if (state.zup) m.premultiply(MISTAKES.zup);
  if (state.units) m.premultiply(MISTAKES.units);
  return m;
}

// Three fixed cameras: position, target, and the near limit.
const CAMERAS = {
  near: { from: [0.31, 0.22, 0.35], to: [0.01, 0.06, 0.025] },
  meter: { from: [0.78, 0.6, 1.1], to: [0, 0.02, 0.03] },
  street: { from: [8, 3.2, 25], to: [1.2, 5, 0] },
};
function makeScene(booth, model) {
  const scene = new THREE.Scene(), can = new THREE.Group();
  scene.environment = booth.env;
  scene.environmentIntensity = 0.75;
  scene.background = new THREE.Color(0xc4ccd2);
  scene.fog = new THREE.Fog(0xc4ccd2, 24, 70);
  can.matrixAutoUpdate = false;
  can.add(model);
  model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; } });
  const person = figure();
  person.position.set(5.6, 0, 0.6);
  person.rotation.y = 0.45;
  scene.add(tarmac(90, { color: "#5f6062" }), shops(), grid(8), can, person);
  const light = sun(scene, { span: 9, position: [-9, 16, 10], intensity: 2.2, mapSize: 1024 });
  light.shadow.camera.far = 60;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  return { scene, can, camera, light };
}

const X = "#ff6b5e", Y = "#7be07b", Z = "#6fb1ff", MARK = "#ffd400", TOP = "#ff8adf";
// Draws the axes, the pivot and the size on top of a finished tile.
function marks(c, camera, canvas, { place, box, scale, dims, high, thin = 1 }) {
  const k = canvas.width / canvas.clientWidth || 1, at = (p) => toScreen(camera, canvas, p);
  const line = (a, b, color, w) => { const p = at(a), q = at(b); if (!p || !q) return null; c.lineCap = "round"; for (const [style, wide] of [["rgba(0,0,0,.6)", w + 2.5], [color, w]]) { c.strokeStyle = style; c.lineWidth = wide * k; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); } return [p, q]; };
  const origin = [0, 0, 0], axes = [];
  for (const [i, [name, color]] of [["X", X], ["Y", Y], ["Z", Z]].entries()) {
    const d = [0, 0, 0]; d[i] = scale;
    axes.push([name, color, line(origin, d, color, 2.4 * thin)]);
  }
  if (dims) {                                       // an arrow out of the can's own top
    const up = new THREE.Vector3(0, 1, 0).transformDirection(place), top = new THREE.Vector3(0, high, 0).applyMatrix4(place), tip = top.clone().addScaledVector(up, 0.035), got = line(top.toArray(), tip.toArray(), TOP, 2.4);
    if (got) {
      const [a, b] = got, d = Math.atan2(b[1] - a[1], b[0] - a[0]);
      c.fillStyle = TOP; c.beginPath(); c.moveTo(b[0] + Math.cos(d) * 8 * k, b[1] + Math.sin(d) * 8 * k); c.lineTo(b[0] + Math.cos(d + 2.2) * 6 * k, b[1] + Math.sin(d + 2.2) * 6 * k); c.lineTo(b[0] + Math.cos(d - 2.2) * 6 * k, b[1] + Math.sin(d - 2.2) * 6 * k); c.fill();
      say(c, "Can's top", b[0] + 10 * k, b[1], { size: 13 * k, align: "left", color: TOP });
    }
  }
  const p = at(origin);
  if (p) {
    c.strokeStyle = "#000"; c.lineWidth = 5 * k * thin; c.beginPath(); c.arc(...p, 6.5 * k * thin, 0, 7); c.stroke();
    c.strokeStyle = MARK; c.lineWidth = 2.6 * k * thin; c.beginPath(); c.arc(...p, 6.5 * k * thin, 0, 7); c.stroke();
    c.fillStyle = MARK; c.beginPath(); c.arc(...p, 2.4 * k * thin, 0, 7); c.fill();
  }
  if (dims) {
    const x = box.min.x - 0.012, z = box.max.z, a = [x, box.min.y, z], b = [x, box.max.y, z], got = line(a, b, "#fff", 1.6);
    if (got) say(c, `${((box.max.y - box.min.y) * 100).toFixed(1)} cm`, Math.min(got[0][0], got[1][0]) - 7 * k, (got[0][1] + got[1][1]) / 2, { size: 13 * k, align: "right" });
    const lying = Math.abs(place.elements[5]) < 0.01, y1 = box.max.y + 0.004, z1 = box.max.z, wide = line([box.min.x, y1, z1], [box.max.x, y1, z1], "#fff", 1.6);
    if (wide) say(c, `${((box.max.x - box.min.x) * 100).toFixed(1)} cm`, ...(lying ? [(wide[0][0] + wide[1][0]) / 2, (wide[0][1] + wide[1][1]) / 2 - 15 * k] : [wide[1][0] + 8 * k, wide[1][1]]), { size: 13 * k, align: lying ? "center" : "left" });
  }
  for (const [name, color, got] of axes) if (got && Math.hypot(got[1][0] - got[0][0], got[1][1] - got[0][1]) > 8 * k) say(c, name, got[1][0] + (got[1][0] - got[0][0]) * 0.12, got[1][1] + (got[1][1] - got[0][1]) * 0.12, { size: 14 * k, color, weight: 800 });
}

const START = { units: false, zup: false, pivot: true };
const length = (m) => (Math.abs(m) >= 1 ? `${m.toFixed(2)} m` : `${(m * 100).toFixed(1)} cm`);
const NAMES = { units: "100× too big", zup: "Z-up read as Y-up", pivot: "centered pivot" };

function makeSet(booth, model) {
  model.rotation.y = Math.PI / 5;      // label toward the camera
  const s = makeScene(booth, model), box0 = new THREE.Box3().setFromObject(model, true), height = box0.max.y - box0.min.y;
  const place = new THREE.Matrix4(), box = new THREE.Box3();
  return {
    set(state) {
      place.copy(state ? wrong(state, height) : new THREE.Matrix4());
      s.can.matrix.copy(place);
      s.can.matrixWorldNeedsUpdate = true;
      s.can.updateMatrixWorld(true);
      box.setFromObject(model, true);
      // The can's own up direction, and how far its base sits from the pivot
      const up = new THREE.Vector3(0, 1, 0).transformDirection(place), best = [["X", up.x], ["Y", up.y], ["Z", up.z]].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
      return { size: box.getSize(new THREE.Vector3()), low: box.min.y, up: best[0] };
    },
    draw(canvas, view, overlay = true) {
      const { from, to } = CAMERAS[view], { camera } = s, narrow = canvas.width / canvas.height;
      camera.position.set(...from);
      if (narrow < 1.25) camera.position.sub(new THREE.Vector3(...to)).multiplyScalar(Math.min(1.5, 1.25 / narrow)).add(new THREE.Vector3(...to));
      camera.near = view === "street" ? 0.5 : 0.02; camera.far = 100; camera.aspect = canvas.width / canvas.height;
      camera.lookAt(...to);
      camera.updateProjectionMatrix();
      // A tight shadow for a can, a wide one for a tower
      const span = box.max.y > 1 ? 14 : 0.6, cam = s.light.shadow.camera;
      Object.assign(cam, { left: -span, right: span, top: span, bottom: -span });
      cam.updateProjectionMatrix();
      s.light.shadow.normalBias = span * 0.004;
      booth.shoot(s.scene, camera, canvas);
      if (!overlay) return;
      const c = canvas.getContext("2d"), k = canvas.width / canvas.clientWidth || 1, text = (t, x, y, o) => say(c, t, x, y, { size: 13 * k, ...o });
      if (box.containsPoint(camera.position)) text("The camera is inside the can", canvas.width / 2, canvas.height / 2, { size: 15 * k });
      else if (view === "near") marks(c, camera, canvas, { place, box, scale: 0.07, dims: box.max.y < 0.5, high: height });
      if (view === "meter" && box.max.y < 1) {
        marks(c, camera, canvas, { place, box, scale: 0.2, dims: false, thin: 0.6 });
        const a = toScreen(camera, canvas, [-0.5, 0, 0.5]), b = toScreen(camera, canvas, [0.5, 0, 0.5]);
        if (a && b) { c.strokeStyle = MARK; c.lineWidth = 2.5 * k; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); text("1 m", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 12 * k, { color: MARK }); }
        text("Faint lines every 10 cm", canvas.width - 8 * k, 14 * k, { align: "right" });
      }
      if (view === "street") {
        const p = toScreen(camera, canvas, [5.6, 1.75, 0.6]), q = toScreen(camera, canvas, [0, Math.max(0.12, box.max.y), 0]);
        text("1.75 m", p[0], p[1] - 10 * k);
        if (box.max.y < 1) { c.strokeStyle = MARK; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(q[0], q[1] - 34 * k); c.lineTo(q[0], q[1] - 6 * k); c.stroke(); c.beginPath(); c.moveTo(q[0] - 5 * k, q[1] - 12 * k); c.lineTo(q[0], q[1] - 4 * k); c.lineTo(q[0] + 5 * k, q[1] - 12 * k); c.stroke(); text("The can", q[0], q[1] - 44 * k, { color: MARK }); }
      }
    },
    free() { disposeScene(s.scene); },
  };
}

const lesson = {
  id: "units-and-orientation",
  title: "Units and orientation",
  intro: "The drinks can, dropped at the center of a 1 m grid. The top row uses the file as it is. The bottom row applies the mistakes you switch on. A yellow ring marks the pivot, X, Y and Z are the game's axes, and the cameras never move.",
  look: "Switch each mistake on by itself. Which would you notice in a model viewer that frames whatever it is given, and which only next to something of known size? What would a player see if every item in a level had a centered pivot? Combine two: could you still tell which fixes are needed? The mistakes are applied to the can on this page. Nothing was exported or imported.",
  controls: [
    { key: "pivot", label: "Centered pivot", type: "toggle", value: START.pivot },
    { key: "zup", label: "Z-up", type: "toggle", value: START.zup },
    { key: "units", label: "Wrong units (100×)", type: "toggle", value: START.units },
  ],
  async body(root, { state }) {
    const model = await loadTestModel("a-drinks-can"), booth = makeBooth(), set = makeSet(booth, model);
    const right = set.set(null), views = ["near", "meter", "street"], titles = ["Close up", "On the grid", "Across the street"];
    const t = [0, 1, 2, 3, 4, 5].map((i) => tile(titles[i % 3])), out = el("div"), say1 = el("h3"), top = tiles(t.slice(0, 3), { phone: 1, height: "clamp(150px,29vh,320px)", phoneHeight: "210px" }), low = tiles(t.slice(3), { phone: 1, height: "clamp(150px,29vh,320px)", phoneHeight: "210px" });
    const wrap = el("div", { className: "b6" }, el("div", {}, el("h3", { textContent: "As the file is" }), top), el("div", {}, say1, low), out);
    root.append(el("style", { textContent: STYLE }), wrap);
    const apply = () => {
      const got = set.set(state), on = ["units", "zup", "pivot"].filter((k) => state[k]);
      say1.textContent = on.length ? `With mistakes: ${on.map((k) => NAMES[k]).join(", ")}` : "With no mistakes switched on";
      const rows = [
        ["Width × height × depth", (g) => [g.size.x, g.size.y, g.size.z].map(length).join(" × ")],
        ["Lowest point, measured from the pivot", (g) => length(Math.abs(g.low) < 5e-5 ? 0 : g.low)],
        ["The can's top points along", (g) => g.up],
      ];
      out.replaceChildren(table(["Measured in the game's axes", "As the file is", "Bottom row"], rows.map(([n, f]) => [n, f(right), f(got)])));
    };
    apply();
    const run = makeTiles(wrap, t.map((x, i) => ({ canvas: x.canvas, draw(c) { if (i % 3 === 0) set.set(i ? state : null); set.draw(c, views[i % 3]); } })));
    return { update() { apply(); run.schedule(); }, dispose() { run.dispose(); set.free(); booth.free(); } };
  },
};

let still = null;
async function makeStill() {
  const booth = makeBooth(), sheet = el("canvas", { width: 640, height: 400 }), c = sheet.getContext("2d"), cell = el("canvas", { width: 320, height: 200 });
  const list = [["Right", null], ["Z-up", { zup: true }], ["100×", { units: true }], ["Centered pivot", { pivot: true }]], s = makeSet(booth, await loadTestModel("a-drinks-can"));
  list.forEach(([name, state], i) => {
    const x = (i % 2) * 320, y = i < 2 ? 0 : 200;
    s.set(state);
    s.draw(cell, state?.units ? "street" : "near", false);
    c.drawImage(cell, x, y);
    say(c, name, x + 12, y + 24, { size: 25, align: "left" });
  });
  s.free();
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= await makeStill();
  mountCard(stage, still, lesson);
}
