/* Generators, not one-offs: one can generator and three sets of parameters, with the parameters listed. */
import { createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { PRESETS, buildCan, canParams, ground, sizeOf } from "./lib/pilota-can.js";

const CANS = [["Drinks can", "drink"], ["Fish tin", "fish"], ["Food tin", "food"]];
const CHANGES = { none: {}, sides: { sides: 8 }, ribs: { ribs: 3, ribDepth: 2.2 }, taper: { neckIn: 5, neckHigh: 8 }, crush: { crush: 0.3 } };
const ROWS = [
  ["Diameter, or corner diameter", (p) => `${p.diameter} mm`, ["diameter"]],
  ["Straight sides, wide and deep", (p) => (p.stretch[0] ? `${p.stretch[0]} and ${p.stretch[1]} mm` : "none"), ["stretch"]],
  ["Height", (p) => `${p.height} mm`, ["height"]],
  ["Sides around", (p) => p.sides, ["sides"]],
  ["Neck", (p) => (p.neckHigh ? `${p.neckIn} mm in, over ${p.neckHigh} mm` : "none"), ["neckIn", "neckHigh"]],
  ["Foot", (p) => (p.footHigh ? `${p.footIn} mm in, over ${p.footHigh} mm` : "seam"), ["footIn", "footHigh", "baseSeam"]],
  ["Base dome", (p) => (p.baseDome ? `${p.baseDome} mm` : "none"), ["baseDome"]],
  ["Ribs", (p) => (p.ribs ? `${p.ribs}, ${p.ribDepth} mm deep` : "none"), ["ribs", "ribDepth"]],
  ["Lid", (p) => (p.open ? "cut open" : `${p.lidDrop} mm below the rim`), ["open", "lidDrop"]],
  ["Tab", (p) => p.tab, ["tab"]],
  ["Label", (p) => `${p.label}, hue ${p.hue}${p.torn ? ", torn" : ""}`, ["label", "hue", "torn"]],
  ["Crush", (p) => p.crush, ["crush"]],
];

const panel = ([label, preset], change) => {
  const object = buildCan({ ...PRESETS[preset], ...change });
  return { label, object, setup: ground, frame: { reach: 0.056, rise: 0.078 }, note: `${sizeOf(object).join(" × ")} mm${preset === "food" ? ", with the open lid" : ""}` };
};
const panels = (change = {}) => CANS.map((c) => panel(c, change));

async function body(el) {
  const top = make("div"), scroll = make("div", { className: "pt-scroll" });
  el.append(top, scroll);
  const viewer = createViewer(top, panels(), { pitch: 0.42 });
  for (const cell of top.querySelectorAll(".pt-cell")) cell.style.height = "clamp(170px,min(49vh,45vw),580px)";
  const list = (change) => {
    const sets = CANS.map(([, preset]) => canParams(PRESETS[preset], change));
    const table = make("table", { className: "pt-table" });
    table.createTHead().append(make("tr", {}, ...["Parameter", ...CANS.map(([label]) => label)].map((t) => make("th", { textContent: t, scope: "col" }))));
    const rows = table.createTBody();
    for (const [name, show, keys] of ROWS) {
      const hit = keys.some((k) => k in change);
      rows.append(make("tr", {}, make("th", { textContent: name, scope: "row" }), ...sets.map((p) => make("td", {}, hit ? make("mark", { textContent: show(p) }) : String(show(p))))));
    }
    for (const m of table.querySelectorAll("mark")) m.style.cssText = "background:color-mix(in srgb,var(--yel) 45%,transparent);color:inherit;border-radius:3px;padding:0 4px";
    scroll.replaceChildren(table);
  };
  list({});
  return {
    update({ change, wire }, key) {
      if (key === "wire") return viewer.setWireframe(wire);
      const c = CHANGES[change];
      CANS.forEach((can, i) => viewer.replace(i, panel(can, c)));
      list(c);
    },
    dispose: () => viewer.dispose(),
  };
}

const lesson = {
  id: "generators-not-one-offs",
  title: "Generators, not one-offs",
  intro: "Three cans at one scale, all made by the same generator. The table lists their parameters. Brands are invented.",
  look: "Change one thing for all three and watch the table. Which parameters make each can recognizable? Could you make a tuna tin or a paint tin from this list, or would it need a new parameter? Each label also has its own drawing code, picked by the label parameter.",
  controls: [
    { key: "change", label: "Change all three", type: "choice", value: "none", options: [["none", "Nothing"], ["sides", "8 sides"], ["ribs", "3 ribs"], ["taper", "Add a neck"], ["crush", "Crush 0.3"]] },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(panels().map(({ object, setup, frame }) => ({ object, setup, frame })));
  mountCard(stage, still, lesson);
}
