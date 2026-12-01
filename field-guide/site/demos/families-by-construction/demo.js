/* Families by construction: what each of four items starts from, part way through, and finished. */
import * as THREE from "three";
import { countMesh } from "../../app/engine.js";
import { makeBooth } from "../../app/booth.js";
import { APART, BOTTLE_START, RECIPES, SPRAYER_HOW, bagOutline, buildBag, buildBottle, buildSprayer, buildWedge, wedgeOutline } from "../../examples/lib/b04-items.js";
import { makeShot, setWires, softCorners, strokeLine } from "../../examples/lib/b04-kit.js";

/* ---------- The starting drawings, on a flat sheet 180 wide and 142 tall, y down ---------- */
const BLUE = 0x3f6bff, WIDE = 180, TALL = 142;
function makePen() {
  const scene = new THREE.Scene(), ink = [], mute = [];
  let order = 0;
  const add = (mesh, list, opacity = 1) => { Object.assign(mesh.material, { transparent: true, opacity, depthTest: false }); mesh.renderOrder = ++order; list?.push(mesh.material); scene.add(mesh); };
  const flat = (p) => [p[0], -p[1], 0];
  const pen = {
    scene, ink, mute,
    line(points, width, list, opacity) { add(strokeLine(points.map(flat), width / 2, BLUE), list, opacity); },
    dashes(points, width, list, on = 5, off = 4) {
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1], points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s) => [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l];
        for (let s = 0; s < l; s += on + off) pen.line([at(s), at(Math.min(l, s + on))], width, list);
      }
    },
    closed(points) {
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x / 1000, -y / 1000)));
      add(new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: BLUE, side: THREE.DoubleSide, toneMapped: false })), null, 0.14);
      pen.line([...points, points[0]], 2.5);
    },
    dots(points, r) { for (const [x, y] of points) { const m = new THREE.Mesh(new THREE.CircleGeometry(r / 1000, 16), new THREE.MeshBasicMaterial({ toneMapped: false })); m.position.set(x / 1000, -y / 1000, 0); add(m, ink); } },
    arrow(points, head) { pen.line(points, 2.2, ink); pen.line(head, 2.2, ink); },
  };
  return pen;
}
function drawBottle(pen) {
  const o = RECIPES.bottle.outline, k = 0.72, f = ([r, y]) => [78 + r * k, 134 - y * k];
  pen.dashes([[78, 4], [78, 140]], 1.5, pen.mute);
  pen.line(o.map(f), 2.5);
  pen.dots(o.map(f), 2.6);
  pen.arrow(Array.from({ length: 19 }, (_, i) => { const a = Math.PI - (i / 18) * Math.PI; return [78 + Math.cos(a) * 26, 24 + Math.sin(a) * 8]; }), [[98, 20], [104, 24], [102, 31]]);
}
function drawWedge(pen) {
  const o = wedgeOutline(), k = 0.78, f = ([x, y]) => [76 - x * k, 124 - y * k], far = o.map(f).map(([x, y]) => [x + 46, y - 14]);
  pen.dashes([...far, far[0]], 1.2, pen.mute, 4, 4);
  pen.closed(o.map(f));
  pen.dots(o.map(f), 2.4);
  pen.arrow([[106, 92], [150, 79]], [[141, 76], [150, 79], [145, 87]]);
}
function drawBag(pen) {
  const o = bagOutline(), k = 0.285, f = ([x, y]) => [90 + x * k, 135 - y * k], { width, body, columns, bodyRows } = RECIPES.bag;
  pen.closed(o.map(f));
  for (let i = 1; i < columns; i++) { const x = 90 + (-width / 2 + (i * width) / columns) * k; pen.line([[x, 135], [x, 135 - (body - 24) * k]], 1, null, 0.45); }
  for (let j = 1; j < bodyRows; j++) { const y = 135 - ((j * body) / bodyRows) * k; pen.line([[90 - (width / 2) * k, y], [90 + (width / 2) * k, y]], 1, null, 0.45); }
}
function drawSprayer(pen) {
  const r = RECIPES.sprayer, k = 0.8, shape = (name, x, y) => {
    const p = r[name];
    if (SPRAYER_HOW[name] !== "lathe") return pen.closed(softCorners(p.outline, p.corner).map(([a, b]) => [x + a * k, y - b * k]));
    pen.dashes([[x, y - Math.max(...p.outline.map((q) => q[1])) * k - 6], [x, y + 5]], 1.5, pen.mute);
    pen.line(p.outline.map(([a, b]) => [x + a * k, y - b * k]), 2.5);
  };
  shape("body", 10, 136); shape("collar", 66, 48); shape("head", 134, 48); shape("trigger", 66, 96); shape("nozzle", 136, 128);
}
// Draws a sheet flat, in the page's own colors.
function makeSheet(booth, draw) {
  const pen = makePen(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 5;
  draw(pen);
  return (canvas) => {
    const ink = (name, list) => { canvas.style.color = `var(--${name})`; for (const m of list) m.color.set(getComputedStyle(canvas).color); };
    ink("ink", pen.ink); ink("mute", pen.mute);
    const a = canvas.width / canvas.height, high = (Math.max(TALL, WIDE / a) * 1.06) / 1000, wide = high * a, x = WIDE / 2000, y = -TALL / 2000;
    Object.assign(camera, { left: x - wide / 2, right: x + wide / 2, top: y + high / 2, bottom: y - high / 2 });
    camera.updateProjectionMatrix();
    booth.shoot(pen.scene, camera, canvas);
  };
}

/* ---------- Part way, with the starting outline drawn in blue ---------- */
function bottleAt(t) {
  const object = buildBottle(t), { outline, sides } = RECIPES.bottle;
  const turns = Math.max(1, Math.round(t * sides));
  for (const a of [BOTTLE_START, BOTTLE_START + (turns / sides) * Math.PI * 2]) object.children[0].add(strokeLine(outline.map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), 0.9));
  return object;
}
function wedgeAt(t) {
  const object = buildWedge(t), half = (RECIPES.wedge.depth * t) / 2, o = wedgeOutline();
  for (const side of [half, -half]) object.add(strokeLine([...o, o[0]].map(([x, y]) => [-side, y, x]), 1));
  return object;
}
function bagAt(t) {
  const object = buildBag(t), o = bagOutline();
  object.add(strokeLine([...o, o[0]].map(([x, y]) => [x, y, 0]), 1.8));
  return object;
}
function sprayerAt(t) {
  const object = buildSprayer(t);
  for (const [name, p] of Object.entries(RECIPES.sprayer)) {
    const off = APART[name].map((q) => q * (1 - t));
    if (Math.hypot(...off) < 2) continue;
    const mid = name === "trigger" ? [24, -20, 0] : name === "head" ? [0, 4, 0] : [0, 2, 0];
    object.children[0].add(strokeLine([p.at.map((q, i) => q + mid[i]), p.at.map((q, i) => q + mid[i] + off[i])], 0.9));
  }
  return object;
}

const FAMILIES = [
  { name: "Lathe", item: "Sauce bottle", from: () => `Half an outline, ${RECIPES.bottle.outline.length} points`, way: (t) => `Turned ${Math.round(Math.max(1, Math.round(t * RECIPES.bottle.sides)) * (360 / RECIPES.bottle.sides))}°`, draw: drawBottle, at: bottleAt, done: () => buildBottle(), frame: { reach: 0.034, rise: 0.085, y: 0.084 } },
  { name: "Extrude", item: "Sandwich pack", from: () => `A closed outline, ${wedgeOutline().length} points`, way: (t) => `Pushed ${Math.round(RECIPES.wedge.depth * t)} mm`, draw: drawWedge, at: wedgeAt, done: () => buildWedge(), frame: { reach: 0.064, rise: 0.062, y: 0.056, pad: 1.16 } },
  { name: "Sheet", item: "Carrier bag", from: () => `A flat outline, ${bagOutline().length} corners, on a grid`, way: (t) => `Filled and creased ${Math.round(t * 100)}%`, draw: drawBag, at: bagAt, done: () => buildBag(), frame: { reach: 0.168, rise: 0.23, y: 0.22 }, end: { reach: 0.158, rise: 0.175, y: 0.165 } },
  { name: "Assembly", item: "Spray bottle", from: () => { const n = Object.values(SPRAYER_HOW), c = (k) => n.filter((x) => x === k).length; return `${n.length} parts: ${c("lathe")} turned, ${c("extrude")} pushed`; }, way: (t) => `Nozzle ${Math.round(Math.hypot(...APART.nozzle) * (1 - t))} mm away`, draw: drawSprayer, at: sprayerAt, done: () => buildSprayer(), frame: { reach: 0.085, rise: 0.134, y: 0.133 }, end: { reach: 0.06, rise: 0.104, y: 0.1 } },
];

export default {
  title: "Families by construction",
  intro: "Four items, one per construction family. Each column shows what the item starts from, the item part way through, and the finished item. Every item fills its own window, so sizes aren't comparable. Brands are invented.",
  about: "Most trash is made in one of four ways: turned on a lathe, extruded from an outline, bent from a sheet, or assembled from several of these. Sorting items by how they are built means one generator per family instead of one per item. The slider shows a starting outline becoming a surface.",
  tools: [
    { key: "way", label: "Part way", type: "slider", min: 5, max: 95, step: 5, value: 60, format: (v) => `${v}%` },
    { key: "wire", label: "Wireframe", type: "switch", value: false },
  ],
  start(state, kit) {
    const booth = makeBooth(), items = FAMILIES.map((f) => {
      const mid = makeShot(booth), end = makeShot(booth);
      end.show(f.done(), f.end ?? f.frame);
      return { f, mid, end, sheet: makeSheet(booth, f.draw), n: countMesh(end.object) };
    });
    const build = () => { for (const { f, mid } of items) { mid.show(f.at(state.way / 100), f.frame); if (state.wire) setWires(mid.object, true); } };
    build();
    new MutationObserver(() => kit.draw()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return {
      look: { yaw: 0.5, pitch: 0.24 }, lo: -0.4, hi: 1.2,
      groups: [
        { title: "What it starts from", windows: items.map(({ f, sheet }) => ({ label: f.name, lines: f.from(), aspect: 1.2, draw: (c) => sheet(c) })) },
        { title: () => `Part way: ${state.way}%`, windows: items.map(({ f, mid }) => ({ label: () => f.way(state.way / 100), aspect: 1.2, draw: (c, v) => mid.draw(c, v) })) },
        { title: "Finished", windows: items.map(({ f, end, n }) => ({ label: f.item, lines: `${n.tris.toLocaleString()} triangles · ${n.verts.toLocaleString()} vertices`, aspect: 1.2, draw: (c, v) => end.draw(c, v) })) },
      ],
      update(key) {
        if (key === "wire") for (const r of items) setWires(r.end.object, state.wire);
        build();
      },
    };
  },
};
