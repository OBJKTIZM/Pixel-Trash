/* Easiest families first: a build-order ladder with a live item on each rung, and counts measured from it. */
import { countMesh } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { RECIPES, SPRAYER_HOW, bagRandoms, buildBag, buildBottle, buildBox, buildSprayer, countNumbers } from "./lib/b04-items.js";
import { contactSheet, makeShot, setWires } from "./lib/b04-kit.js";

const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const uses = (how) => times(Object.values(SPRAYER_HOW).filter((x) => x === how).length);
const RUNGS = [
  { name: "Lathe", item: "Sauce bottle", key: "bottle", build: buildBottle, frame: { reach: 0.05, rise: 0.086, y: 0.082 }, has: "One half outline, turned around an axis. Nothing else moves.", harder: "Starting point" },
  { name: "Box", item: "Tea box", key: "box", build: buildBox, frame: { reach: 0.06, rise: 0.062, y: 0.057 }, has: "Every face needs its own picture, the right way up, with edges that line up.", harder: "Harder: pictures on faces" },
  { name: "Sheet", item: "Carrier bag", key: "bag", build: buildBag, frame: { reach: 0.145, rise: 0.172, y: 0.165 }, has: "The outline no longer gives the shape. Folds and creases have to be made up, and still look right.", harder: "Harder: shape beyond the outline" },
  { name: "Assembly", item: "Spray bottle", key: "sprayer", build: buildSprayer, frame: { reach: 0.07, rise: 0.106, y: 0.102 }, has: `Parts have to touch and line up. This one uses the lathe ${uses("lathe")} and a pushed outline ${uses("extrude")}.`, harder: "Harder: parts that fit" },
];

// Connected pieces of the texture layout: triangles joined by a corner at the same place on the model and the texture.
function uvPieces(object) {
  let total = 0;
  object.traverse((o) => {
    if (!o.isMesh || !o.geometry.index) return;
    const { index, attributes: { position: p, uv } } = o.geometry, boss = new Map(), name = [];
    for (let i = 0; i < p.count; i++) name.push([p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i)].map((v) => v.toFixed(5)).join());
    const find = (k) => { while (boss.get(k) !== k) k = boss.get(k); return k; };
    for (let i = 0; i < index.count; i++) { const k = name[index.getX(i)]; if (!boss.has(k)) boss.set(k, k); }
    for (let i = 0; i < index.count; i += 3) for (const j of [1, 2]) boss.set(find(name[index.getX(i + j)]), find(name[index.getX(i)]));
    total += [...boss.keys()].filter((k) => find(k) === k).length;
  });
  return total;
}
const MEASURES = [
  ["numbers", "Recipe numbers", "Numbers typed into the recipe for the shape"],
  ["randoms", "Random numbers", "Random numbers drawn from a seed while building"],
  ["pieces", "UV pieces", "Separate pieces in the texture layout"],
  ["parts", "Parts", "Separate parts"],
  ["tris", "Triangles", "Triangles"],
];
function measure(rung, object) {
  let parts = 0;
  object.traverse((o) => { if (o.isMesh) parts++; });
  return { numbers: countNumbers(RECIPES[rung.key]), randoms: rung.key === "bag" ? bagRandoms : 0, pieces: uvPieces(object), parts, tris: countMesh(object).tris };
}

async function body(el, { state }) {
  const booth = makeBooth(), turn = { yaw: 0.5, pitch: 0.22 }, tiles = [], root = make("div");
  const phone = matchMedia("(max-width:700px)").matches;
  root.style.cssText = phone
    ? "display:flex;flex-direction:column-reverse;border-left:5px solid var(--mute);border-right:5px solid var(--mute);border-radius:6px;padding:0 4px"
    : "display:grid;grid-template-columns:repeat(4,1fr);gap:0;align-items:end;border-radius:12px";
  el.append(root);
  const rows = RUNGS.map((rung, i) => {
    const shot = makeShot(booth);
    shot.show(rung.build(), rung.frame);
    const canvas = make("canvas");
    tiles.push({ canvas, draw: (c) => shot.draw(c, turn) });
    const value = make("b"), bar = make("i"), track = make("div", {}, bar), what = make("span");
    track.style.cssText = "height:9px;background:color-mix(in srgb,var(--ink) 12%,transparent);border-radius:5px;margin-top:4px;overflow:hidden";
    bar.style.cssText = "display:block;height:100%;background:var(--blue);border-radius:5px";
    value.style.cssText = "font-variant-numeric:tabular-nums";
    const head = make("h3", { textContent: `${i + 1}. ${rung.name}` }), hard = make("b", { textContent: rung.harder }), has = make("p", { textContent: rung.has }), meter = make("div", {}, what, value, track);
    head.style.cssText = "font:400 15px/1.25 'IBM Plex Sans',sans-serif;margin:0 0 2px";
    hard.style.cssText = "font-size:14px;display:block;line-height:1.3";
    has.style.cssText = "margin:3px 0 8px;font-size:13.5px;line-height:1.4";
    meter.style.cssText = "font-size:13px;line-height:1.35";
    const text = make("div", {}, head, hard, has, meter), step = make("section", {}, canvas, text);
    if (phone) {
      step.style.cssText = "display:grid;grid-template-columns:100px 1fr;gap:8px;align-items:center;border-bottom:5px solid var(--mute);padding:8px 0";
      canvas.style.cssText = "display:block;width:100px;height:130px";
    } else {
      step.style.cssText = "display:flex;flex-direction:column;min-width:0;user-select:none";
      canvas.style.cssText = "display:block;width:100%;height:clamp(150px,38vh,380px)";
      text.style.cssText = `background:var(--g1);border-top:2px solid var(--ink);border-right:1px solid var(--line);padding:10px 12px 12px;min-height:${170 + i * 46}px;display:flex;flex-direction:column`;
      meter.style.marginTop = "auto";
      text.style.boxSizing = "border-box";
    }
    root.append(step);
    return { rung, shot, value, bar, what, counts: measure(rung, shot.object) };
  });
  const table = make("table", { className: "pt-table" }), scroll = make("div", { className: "pt-scroll" }, table);
  el.append(scroll);
  const show = (key) => {
    const most = Math.max(...rows.map((r) => r.counts[key]));
    for (const r of rows) {
      r.what.textContent = `${MEASURES.find((m) => m[0] === key)[1]} `;
      r.value.textContent = r.counts[key].toLocaleString();
      r.bar.style.width = `${(r.counts[key] / most) * 100}%`;
    }
    table.replaceChildren();
    const cell = (tag, text, num) => make(tag, { textContent: text, className: num ? "num" : "" });
    const top = make("tr", {}, cell("th", phone ? "Measured" : "Measured from the items above"), ...RUNGS.map((r) => cell("th", r.name, true)));
    table.createTHead().append(top);
    const inside = table.createTBody();
    for (const [k, short, long] of MEASURES) {
      const tr = make("tr", {}, cell("td", phone ? short : long), ...rows.map((r) => cell("td", r.counts[k].toLocaleString(), true)));
      if (k === key) tr.style.cssText = "background:color-mix(in srgb,var(--yel) 30%,transparent);font-weight:400";
      inside.append(tr);
    }
  };
  show(state.measure);
  const run = makeTiles(root, tiles, { turn: (dx, dy) => { turn.yaw += dx; turn.pitch = Math.max(-0.4, Math.min(1.2, turn.pitch + dy)); } });
  return {
    update(s, key) {
      if (key === "wire") { for (const r of rows) setWires(r.shot.object, s.wire); run.schedule(); } else show(s.measure);
    },
    dispose() { run.dispose(); for (const r of rows) r.shot.free(); booth.free(); },
  };
}

const lesson = {
  id: "easiest-families-first",
  title: "Easiest families first",
  intro: "The build order as a ladder: start at 1 and climb. Each rung has a small item made in code and says what it adds to the rung below. The bars are counted from these four items, which fill their own spaces and aren't at one scale.",
  look: "Switch between the measures. Does any of them rise at every rung? If not, what is the order really based on? These counts cover the shape of one item per family, not the artwork or the time it took, so think of an item that would break the order.",
  controls: [
    { key: "measure", label: "Bars show", type: "choice", value: "numbers", options: MEASURES.map(([k, short]) => [k, short]) },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) {
    const booth = makeBooth(), W = 640, H = 400, out = Object.assign(document.createElement("canvas"), { width: W, height: H }), c = out.getContext("2d"), w = W / 4;
    for (const [i, rung] of RUNGS.entries()) {
      const top = 286 - i * 27, img = new Image(), size = 150;
      c.fillStyle = "#54585d"; c.fillRect(i * w, top, w + 1, H - top);
      c.fillStyle = "#ffd400"; c.fillRect(i * w, top, w + 1, 7);
      c.fillStyle = "#ffffff"; c.textAlign = "center"; c.font = "700 27px Arial, sans-serif"; c.fillText(`${i + 1} ${rung.name}`, (i + 0.5) * w, top + 37, w - 22);
      img.src = contactSheet(booth, [{ object: rung.build(), frame: rung.frame, turn: { yaw: 0.5, pitch: 0.16 } }], 1, size, size);
      await img.decode();
      c.drawImage(img, (i + 0.5) * w - size / 2 - (i === 3 ? 34 : 0), top - size + 4);
    }
    booth.free();
    still = out.toDataURL("image/png");
  }
  mountCard(stage, still, lesson);
}
