/* Families by construction: what each of four items starts from, part way through, and finished. */
import { countMesh } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { APART, BOTTLE_START, RECIPES, SPRAYER_HOW, bagOutline, buildBag, buildBottle, buildSprayer, buildWedge, wedgeOutline } from "./lib/b04-items.js";
import { contactSheet, makeShot, points, setWires, softCorners, strokeLine, svg } from "./lib/b04-kit.js";

const BLUE = "fill:color-mix(in srgb,var(--blue) 14%,transparent);stroke:var(--blue);stroke-width:2.5;stroke-linejoin:round";
const DASH = 'style="stroke:var(--mute);stroke-width:1.5;fill:none" stroke-dasharray="5 4"';
const ARROW = 'style="stroke:var(--ink);stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round"';

/* ---------- The starting drawings ---------- */
function drawBottle() {
  const o = RECIPES.bottle.outline, k = 0.72, f = ([r, y]) => [78 + r * k, 134 - y * k];
  return svg(180, 142, `<line x1="78" x2="78" y1="4" y2="140" ${DASH}/><polyline points="${points(o, f)}" style="${BLUE};fill:none"/>`
    + o.map((p) => `<circle cx="${f(p)[0]}" cy="${f(p)[1]}" r="2.6" style="fill:var(--ink)"/>`).join("")
    + `<path d="M52 24 A 26 8 0 0 0 104 24" ${ARROW}/><path d="M98 20 L104 24 L102 31" ${ARROW}/>`, "Half outline of a bottle beside a dashed axis, with an arrow around the axis");
}
function drawWedge() {
  const o = wedgeOutline(), k = 0.78, f = ([x, y]) => [76 - x * k, 124 - y * k];
  return svg(180, 142, `<polygon points="${points(o, ([x, y]) => { const q = f([x, y]); return [q[0] + 46, q[1] - 14]; })}" style="stroke:var(--mute);stroke-width:1.2;fill:none" stroke-dasharray="4 4"/><polygon points="${points(o, f)}" style="${BLUE}"/>`
    + o.map((p) => `<circle cx="${f(p)[0]}" cy="${f(p)[1]}" r="2.4" style="fill:var(--ink)"/>`).join("")
    + `<path d="M106 92 L150 79" ${ARROW}/><path d="M141 76 L150 79 L145 87" ${ARROW}/>`, "Triangle outline with an arrow pushing it sideways");
}
function drawBag() {
  const o = bagOutline(), k = 0.285, f = ([x, y]) => [90 + x * k, 135 - y * k], { width, body, columns, bodyRows } = RECIPES.bag;
  let grid = "";
  for (let i = 1; i < columns; i++) { const x = 90 + (-width / 2 + (i * width) / columns) * k; grid += `<line x1="${x}" x2="${x}" y1="135" y2="${135 - (body - 24) * k}" style="stroke:var(--blue);opacity:.35"/>`; }
  for (let j = 1; j < bodyRows; j++) { const y = 135 - ((j * body) / bodyRows) * k; grid += `<line x1="${90 - (width / 2) * k}" x2="${90 + (width / 2) * k}" y1="${y}" y2="${y}" style="stroke:var(--blue);opacity:.35"/>`; }
  return svg(180, 142, `<polygon points="${points(o, f)}" style="${BLUE}"/>${grid}`, "Flat outline of a carrier bag with a grid");
}
function drawSprayer() {
  const r = RECIPES.sprayer, k = 0.8, shape = (name, x, y) => {
    const p = r[name];
    if (SPRAYER_HOW[name] === "lathe") return `<line x1="${x}" x2="${x}" y1="${y - Math.max(...p.outline.map((q) => q[1])) * k - 6}" y2="${y + 5}" ${DASH}/><polyline points="${points(p.outline, ([a, b]) => [x + a * k, y - b * k])}" style="${BLUE};fill:none"/>`;
    return `<polygon points="${points(softCorners(p.outline, p.corner), ([a, b]) => [x + a * k, y - b * k])}" style="${BLUE}"/>`;
  };
  return svg(180, 142, shape("body", 10, 136) + shape("collar", 66, 48) + shape("head", 134, 48) + shape("trigger", 66, 96) + shape("nozzle", 136, 128), "Outlines of five parts: body, collar, head, trigger and nozzle");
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
  { name: "Lathe", item: "Sauce bottle", from: () => `Half an outline, ${RECIPES.bottle.outline.length} points`, way: (t) => `turned ${Math.round(Math.max(1, Math.round(t * RECIPES.bottle.sides)) * (360 / RECIPES.bottle.sides))}°`, draw: drawBottle, at: bottleAt, done: () => buildBottle(), frame: { reach: 0.034, rise: 0.085, y: 0.084 } },
  { name: "Extrude", item: "Sandwich pack", from: () => `A closed outline, ${wedgeOutline().length} points`, way: (t) => `pushed ${Math.round(RECIPES.wedge.depth * t)} mm`, draw: drawWedge, at: wedgeAt, done: () => buildWedge(), frame: { reach: 0.064, rise: 0.062, y: 0.058 } },
  { name: "Sheet", item: "Carrier bag", from: () => `A flat outline, ${bagOutline().length} corners, on a grid`, way: (t) => `filled and creased ${Math.round(t * 100)}%`, draw: drawBag, at: bagAt, done: () => buildBag(), frame: { reach: 0.168, rise: 0.23, y: 0.22 }, end: { reach: 0.158, rise: 0.175, y: 0.165 } },
  { name: "Assembly", item: "Spray bottle", from: () => { const n = Object.values(SPRAYER_HOW), c = (k) => n.filter((x) => x === k).length; return `${n.length} parts: ${c("lathe")} turned, ${c("extrude")} pushed`; }, way: (t) => `nozzle ${Math.round(Math.hypot(...APART.nozzle) * (1 - t))} mm away`, draw: drawSprayer, at: sprayerAt, done: () => buildSprayer(), frame: { reach: 0.085, rise: 0.134, y: 0.133 }, end: { reach: 0.06, rise: 0.104, y: 0.1 } },
];
const START = 0.6, HERE = { yaw: 0.5, pitch: 0.24 };

async function body(el) {
  const booth = makeBooth(), turn = { ...HERE }, tiles = [], cols = make("div");
  cols.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px;border-radius:12px";
  el.append(cols);
  const tile = (shot) => {
    const canvas = make("canvas");
    canvas.style.cssText = `display:block;width:100%;height:clamp(160px,min(47vh,48vw),530px)`;
    tiles.push({ canvas, draw: (c) => shot.draw(c, turn) });
    return canvas;
  };
  const label = (text) => { const p = make("p", { textContent: text }); p.style.cssText = "margin:0 0 2px;font-size:13px;line-height:1.3"; return p; };
  const rows = FAMILIES.map((f) => {
    const mid = makeShot(booth, HERE), end = makeShot(booth, HERE), way = label("");
    end.show(f.done(), f.end ?? f.frame);
    const n = countMesh(end.object), drawing = make("div", {}, f.draw());
    drawing.style.cssText = "height:clamp(96px,19vh,220px);margin-bottom:8px";
    const pair = make("div", {}, make("div", {}, way, tile(mid)), make("div", {}, label(`Finished: ${f.item.toLowerCase()}`), tile(end)));
    pair.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px";
    for (const p of pair.querySelectorAll("p")) p.style.minHeight = "2.6em";
    const card = make("section", { className: "pt-card" }, make("h3", { textContent: f.name }),
      label(f.from()), drawing, pair,
      label(`${n.tris.toLocaleString()} triangles · ${n.verts.toLocaleString()} vertices`));
    card.style.cssText = "min-width:0;user-select:none";
    card.querySelector("h3").style.cssText = "margin:0 0 2px";
    cols.append(card);
    return { f, mid, end, way };
  });
  const build = (t, wire) => {
    for (const { f, mid, way } of rows) { mid.show(f.at(t), f.frame); way.textContent = `Part way: ${f.way(t)}`; if (wire) setWires(mid.object, true); }
  };
  build(START, false);
  const run = makeTiles(cols, tiles, { turn: (dx, dy) => { turn.yaw += dx; turn.pitch = Math.max(-0.4, Math.min(1.2, turn.pitch + dy)); } });
  return {
    update({ way, wire }, key) {
      if (key === "wire") for (const r of rows) setWires(r.end.object, wire);
      build(way / 100, wire);
      run.schedule();
    },
    dispose() { run.dispose(); for (const r of rows) { r.mid.free(); r.end.free(); } booth.free(); },
  };
}

const lesson = {
  id: "families-by-construction",
  title: "Families by construction",
  intro: "Four items, one per construction family. Each column shows what the item starts from, the item part way through, and the finished item. Every item fills its own tile, so sizes aren't comparable. Brands are invented.",
  look: "Move the slider and watch the blue starting outline become a surface. Which numbers would a spec need for each family? Pick a piece of trash near you: which column would it go in, and would any part of it need a second column?",
  controls: [
    { key: "way", label: "Part way", type: "range", min: 5, max: 95, step: 5, value: START * 100, format: (v) => `${v}%` },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) {
    const booth = makeBooth();
    still = contactSheet(booth, FAMILIES.map((f) => ({ object: f.at(START), frame: f.name === "Lathe" ? { reach: 0.05, rise: 0.09, y: 0.084 } : f.frame, turn: HERE })), 4, 640, 400);
    booth.free();
  }
  mountCard(stage, still, lesson);
}
