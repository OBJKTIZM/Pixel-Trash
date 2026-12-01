/* Turntable thumbnails: eight models on looping turntables with one fixed setup, beside the same models each shot its own way. */
import * as THREE from "three";
import { aim, makeBooth } from "../../app/booth.js";
import { RAD, TAU, copyOf, loadProps, makeLoop, makeSet, nameOf, num, patchFor, pointsOf, shadowed, turnOf } from "../../examples/lib/b16-kit.js";

const IDS = ["paint", "shoe", "can", "wine", "sprayer", "jar", "coffee", "milk"];
const FIXED = { tilt: 16, lens: 24, start: 20, light: [-1.2, 1.9, 1.5], power: 2.1, color: 0xfff6ea, env: 0.75, floor: 0xb9b5ad, roll: 0, zoom: 1, shift: [0, 0], turns: 1 };
// One setup per model, the way shots drift when each is set up by hand. turns: turns per loop, minus is backward.
const OWN = [
  { tilt: 4, lens: 24, start: 205, light: [2, 0.5, 1.2], power: 3.4, color: 0xffd9a0, env: 0.45, floor: 0xd6c7a8, zoom: 1.28, shift: [0.1, 0.05] },
  { tilt: 47, lens: 24, start: 70, light: [-0.6, 2.4, -1.4], power: 1.6, color: 0xffffff, env: 0.9, floor: 0x8fa0ad, zoom: 0.66, turns: -1 },
  { tilt: -3, lens: 50, start: 130, light: [0.2, 2.6, 0.4], power: 4.4, color: 0xffffff, env: 1, floor: 0xf2f0ea, zoom: 0.8 },
  { tilt: 30, lens: 14, start: 0, light: [1.8, 1, -0.8], power: 1, color: 0x9fc0ff, env: 0.22, floor: 0x3e4650, zoom: 1.05, roll: 7 },
  { tilt: 12, lens: 36, start: 265, light: [-2, 1.2, 0.6], power: 2.6, color: 0xffe9cf, env: 0.6, floor: 0xb7a58e, zoom: 0.6, shift: [-0.18, -0.08], turns: -1 },
  { tilt: 62, lens: 24, start: 15, light: [-0.3, 1.8, 2], power: 2, color: 0xffffff, env: 0.8, floor: 0xa9b3a3, zoom: 0.9 },
  { tilt: 21, lens: 18, start: 160, light: [1, 0.35, -1.8], power: 5, color: 0xffb46b, env: 0.25, floor: 0x5a4a40, zoom: 1.2, shift: [0, -0.12], roll: -5 },
  { tilt: 8, lens: 60, start: 300, light: [1.6, 1.8, 1.4], power: 1.2, color: 0xe8ffe6, env: 1.25, floor: 0xcfd6cf, zoom: 0.72 },
].map((o) => ({ ...FIXED, ...o }));

/* One scene, reused for every picture: the model, the light, the floor and the camera are set just before each shot. */
async function makeTable(booth) {
  const set = makeSet(booth, { span: 0.3, mapSize: 512 }), camera = new THREE.PerspectiveCamera(24, 1);
  const models = (await loadProps(IDS)).map((o) => {
    const g = new THREE.Group(), copy = shadowed(copyOf(o)), points = pointsOf(o);
    let reach = 0, rise = 0;
    for (let i = 0; i < points.length; i += 3) { reach = Math.max(reach, Math.hypot(points[i], points[i + 2])); rise = Math.max(rise, points[i + 1]); }
    g.add(copy, patchFor(copy));
    g.visible = false;
    set.table.add(g);
    return { g, points, reach, rise: rise / 2 };
  });
  const most = { reach: Math.max(...models.map((m) => m.reach)), rise: Math.max(...models.map((m) => m.rise)) };
  const v = new THREE.Vector3();
  // Aims the camera, the light and the floor at one model. Returns the share of the picture's height it covers.
  function place(k, s, turn, w, h, scale) {
    const m = models[k], f = scale ? most : m, tilt = s.tilt * RAD, span = Math.max(f.reach, f.rise);
    models.forEach((x) => { x.g.visible = x === m; });
    m.g.rotation.y = s.start * RAD + turn * TAU * s.turns;
    set.light.color.set(s.color); set.light.intensity = s.power;
    set.light.position.set(...s.light).multiplyScalar(0.6);
    set.scene.environmentIntensity = s.env;
    set.ground.material.color.set(s.floor);
    camera.fov = s.lens;
    camera.zoom = s.zoom;
    if (camera.view?.enabled) camera.clearViewOffset();
    // The same framing rule at any tilt: the upright cylinder the model turns inside.
    aim(camera, { target: [0, m.rise, 0], reach: f.reach * 1.14, rise: (f.rise * Math.cos(tilt) + f.reach * Math.abs(Math.sin(tilt))) * 1.14, pitch: tilt }, w / h);
    camera.rotateZ(s.roll * RAD);
    camera.translateX(-s.shift[0] * span); camera.translateY(-s.shift[1] * span);
    if (camera.position.y < 0.004) camera.position.y = 0.004;
    camera.updateMatrixWorld(true);
    m.g.updateMatrixWorld(true);
    let lo = 1, hi = -1;
    for (let i = 0; i < m.points.length; i += 3) { v.fromArray(m.points, i).applyMatrix4(m.g.matrixWorld).project(camera); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    return (Math.min(1, hi) - Math.max(-1, lo)) / 2;
  }
  return {
    fill: place,
    // Draws one picture into a box on the canvas. x, y, w and h are whole pixels and may reach past its edges.
    draw(k, s, turn, canvas, x, y, w, h, scale) {
      const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(canvas.width, x + w), y1 = Math.min(canvas.height, y + h);
      if (x1 <= x0 || y1 <= y0) return;
      place(k, s, turn, w, h, scale);
      if (x0 !== x || y0 !== y || x1 !== x + w || y1 !== y + h) camera.setViewOffset(w, h, x0 - x, y0 - y, x1 - x0, y1 - y0);
      camera.aspect = (x1 - x0) / (y1 - y0);      // of the part that shows, so the booth leaves the projection alone
      booth.shoot(set.scene, camera, canvas, x1 - x0, y1 - y0, x0, y0);
    },
  };
}
// The shape of a panel's grid, whichever gives the biggest pictures.
function gridOf(W, H) {
  let best = null;
  for (let c = 1; c <= IDS.length; c++) { const r = Math.ceil(IDS.length / c), size = Math.min(W / c, H / r); if (!best || size > best.size) best = { c, r, size }; }
  return best;
}
const say = (v, d) => num(v, d).replace("-", "−");
const spread = (list, unit = "", d = 0) => { const a = Math.min(...list), b = Math.max(...list); return say(a, d) === say(b, d) ? `${say(a, d)}${unit}` : `${say(a, d)} to ${say(b, d)}${unit}`; };


export default {
  title: "Turntable thumbnails",
  intro: "Eight models on looping turntables, twice. The first set uses one camera, lens, light and floor for all of them. In the second, each model was set up separately.",
  about: "When every thumbnail uses the same camera, lights and floor, the differences between pictures are differences between items. Set up one by one, each may look better, but color, size and finish can no longer be compared. True scale adds honest sizes and makes small items tiny.",
  notes: `Both sets use the same ${IDS.length} models and materials: ${IDS.map((id) => nameOf(id).toLowerCase()).join(", ")}. The numbers are the settings used to draw each picture, and height is measured from the model's points in the picture on screen. The second set was made by hand for this example. It doesn't copy anyone's real shots. Every loop turns a whole number of times, so its last picture runs into its first.`,
  tools: [
    { key: "play", label: "Play", type: "switch", value: false },
    { key: "at", label: "Place in the loop", type: "slider", min: 0, max: 359, step: 1, value: 0, format: (v) => `${v}°`, set: () => ({ play: false }) },
    { key: "seconds", label: "One turn takes", type: "slider", min: 4, max: 16, step: 1, value: 8, format: (v) => `${v} seconds` },
    { key: "frame", label: "Framing in the first set", type: "choice", value: "fit", options: [["fit", "Each fills its picture"], ["scale", "True scale"]] },
  ],
  async start(state, kit) {
    const booth = makeBooth(), table = await makeTable(booth);
    let turn = 0, told = 0;
    const sides = [["One camera, one light", IDS.map(() => FIXED)], ["Every model shot its own way", OWN]].map(([name, setups], i) => ({ name, setups, w: 1, h: 1, scale: () => i === 0 && state.frame === "scale" }));
    // An empty picture, drawn first: it clears the window and tells which part of it the zoom shows.
    const blank = new THREE.Scene(), probe = new THREE.PerspectiveCamera(30, 1);
    let view = null;
    blank.onBeforeRender = () => { view = probe.view?.enabled ? { ...probe.view } : null; };
    function drawSide(side, c) {
      booth.shoot(blank, probe, c);
      const W = c.width, H = c.height, grid = gridOf(W, H), gap = Math.max(1, Math.round(W / 300)), k = view ? view.fullWidth / view.width : 1, [ox, oy] = view ? [view.offsetX, view.offsetY] : [0, 0];
      const edge = (n, of, full, off) => Math.round(((n * full) / of - off) * k);
      IDS.forEach((_, i) => {
        const a = i % grid.c, b = Math.floor(i / grid.c), x = edge(a, grid.c, W, ox), y = edge(b, grid.r, H, oy);
        table.draw(i, side.setups[i], turn, c, x, y, edge(a + 1, grid.c, W, ox) - x - (a < grid.c - 1 ? gap : 0), edge(b + 1, grid.r, H, oy) - y - (b < grid.r - 1 ? gap : 0), side.scale());
      });
      const w = Math.round(W / grid.c), h = Math.round(H / grid.r);
      if (side.w !== w || side.h !== h) { Object.assign(side, { w, h }); kit.refresh(); }      // the words measure pictures of this shape
    }
    const facts = (side) => {
      told = performance.now();
      const range = (k, unit, d) => spread(side.setups.map((x) => x[k]), unit, d), fills = IDS.map((_, i) => table.fill(i, side.setups[i], turn, side.w, side.h, side.scale()) * 100);
      return [`Camera tilt ${range("tilt", "°")} · lens ${range("lens", "°")}`, `Starts turned to ${range("start", "°")} · light power ${range("power", "", 1)}`, `Model fills ${spread(fills, "%")} of the height`];
    };
    const loop = makeLoop((dt) => {
      turn = (turn + dt / state.seconds) % 1;
      kit.set({ at: turnOf(turn * 360) });
      if (performance.now() - told > 350) kit.refresh(); else kit.draw();
    });
    const run = () => { if (state.play && !document.hidden) loop.play(); else loop.pause(); };
    document.addEventListener("visibilitychange", run);
    return {
      turn(dx) { turn = (((turn + dx / TAU) % 1) + 1) % 1; kit.set({ at: turnOf(turn * 360), play: false }); run(); kit.refresh(); },
      windows: sides.map((side) => ({ label: side.name, lines: () => facts(side), aspect: 1, draw: (c) => drawSide(side, c) })),
      update(key) {
        if (key === "at") turn = state.at / 360;
        run();
      },
    };
  },
};
