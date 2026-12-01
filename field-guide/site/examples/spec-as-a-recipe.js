/* Spec as a recipe: a line of recipe text is read and run, and its model is shown beside it. */
import { createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { PRESETS, buildCan, ground, profileOf, sizeOf } from "./lib/pilota-can.js";

const BASE = { ...PRESETS.drink, label: "bare", seed: 4 };
const PROFILE = profileOf(BASE);
// What each step of a recipe does to the can's parameters.
const STEPS = {
  lathe: (p, profile, sides) => ({ ...p, sides }),
  ribs: (p, count) => ({ ...p, ribs: count, ribDepth: 2 }),
  label: (p, kind) => ({ ...p, label: kind }),
  dents: (p, count) => ({ ...p, dents: count }),
  crush: (p, amount) => ({ ...p, crush: amount }),
};
// Reads text such as "lathe(profile, 8) + crush(0.3)". Numbers become numbers, words stay words.
export function readRecipe(text) {
  return text.split("+").map((part) => {
    const m = part.trim().match(/^(\w+)\(([^)]*)\)$/);
    if (!m || !STEPS[m[1]]) throw new Error(`Unknown step: ${part.trim()}`);
    return [m[1], m[2].split(",").map((a) => { const t = a.trim().replace(/^"|"$/g, ""); return t !== "" && !isNaN(t) ? Number(t) : t; })];
  });
}
export const runRecipe = (text) => readRecipe(text).reduce((p, [name, args]) => STEPS[name](p, ...args), BASE);

const lines = (s) => [
  ["lathe", `lathe(profile, ${s.sides})`, true],
  ["ribs", "ribs(4)", s.ribs],
  ["label", 'label("drink")', s.label],
  ["dents", "dents(3)", s.dents],
  ["crush", `crush(${s.amount})`, s.crush],
];
const START = { sides: 8, ribs: false, label: true, dents: false, crush: true, amount: 0.3 };
const recipe = (s) => lines(s).filter(([, , on]) => on).map(([, text]) => text).join(" + ");
const panel = (s) => {
  const object = buildCan(runRecipe(recipe(s)));
  return { label: "What the recipe makes", object, setup: ground, frame: { reach: 0.042, rise: 0.058 }, note: `${sizeOf(object).join(" × ")} mm` };
};

function drawProfile() {
  const k = 1400, pad = 16, w = 0.036 * k, h = 0.115 * k, NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${w + pad * 2} ${h + pad * 2}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Half outline of the can, from the middle of the base to the middle of the lid");
  svg.style.cssText = "display:block;width:100%;max-width:130px;height:auto";
  const at = ([r, y]) => [pad + r * k, pad + h - y * k];
  const add = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); svg.append(e); };
  add("line", { x1: pad, x2: pad, y1: 2, y2: h + pad * 2 - 2, style: "stroke:var(--mute)", "stroke-dasharray": "4 4" });
  add("polyline", { points: PROFILE.map((q) => at(q).join(",")).join(" "), style: "fill:none;stroke:var(--blue)", "stroke-width": 2, "stroke-linejoin": "round" });
  for (const q of PROFILE) { const [cx, cy] = at(q); add("circle", { cx, cy, r: 2.4, style: "fill:var(--ink)" }); }
  return svg;
}

async function body(el, { state }) {
  const cols = make("div", { className: "pt-cols" }), left = make("div"), right = make("div");
  left.style.cssText = "display:grid;gap:12px;min-width:0";
  cols.append(left, right);
  // On a phone the model comes before the profile.
  if (matchMedia("(max-width:700px)").matches) left.style.display = "contents";
  el.append(cols);
  const list = make("pre", { className: "pt-code" }), one = make("p", { className: "pt-status" });
  list.style.fontSize = "15px";
  const shape = make("div", { className: "pt-card" }, make("h3", { textContent: "profile" }));
  const inside = make("div");
  inside.style.cssText = "display:grid;grid-template-columns:minmax(80px,130px) 1fr;gap:14px;align-items:center";
  const what = make("p", { textContent: `${PROFILE.length} points, from the middle of the base, up the wall, over the rim and in to the middle of the lid. The lathe turns this line around the dashed axis. The ribs step cuts grooves into the wall part.` });
  what.style.margin = "0";
  inside.append(drawProfile(), what);
  shape.append(inside);
  shape.style.order = 1;
  left.append(list, one, shape);
  one.style.margin = "0";
  const write = (s) => {
    list.replaceChildren(...lines(s).map(([, text, on], i) => {
      const row = make("span", { textContent: `${i ? "+ " : "  "}${text}` });
      row.style.cssText = `display:block;${on ? "" : "text-decoration:line-through;color:var(--mute)"}`;
      if (on && i) row.style.fontWeight = "600";
      return row;
    }));
    one.textContent = `As one line: ${recipe(s)}`;
  };
  write(state);
  const viewer = createViewer(right, [panel(state)], { yaw: 0.5, pitch: 0.36 });
  const cell = right.querySelector(".pt-cell");
  cell.style.height = "min(460px,52vh,90vw)";
  right.querySelector(".pt-viewer").style.gridTemplateColumns = "1fr";
  return {
    update(s, key) {
      if (key === "wire") return viewer.setWireframe(s.wire);
      write(s);
      viewer.replace(0, panel(s));
    },
    dispose: () => viewer.dispose(),
  };
}

const lesson = {
  id: "spec-as-a-recipe",
  title: "Spec as a recipe",
  intro: "The recipe text is read and run to make the model beside it. Switch steps on and off, or change their numbers.",
  look: "Cover the model, read a recipe and picture the can. Were you right? What does the recipe leave open that a spec would have to state, such as where the dents land? Here that comes from a fixed seed, 4. The order of the lines is fixed: dents always come before the crush.",
  controls: [
    { key: "sides", label: "Sides", type: "range", min: 6, max: 24, step: 2, value: START.sides },
    { key: "amount", label: "Crush", type: "range", min: 0.1, max: 0.6, step: 0.1, value: START.amount, format: (v) => v.toFixed(1) },
    { key: "crush", label: "crush", type: "toggle", value: START.crush },
    { key: "dents", label: "dents", type: "toggle", value: START.dents },
    { key: "label", label: "label", type: "toggle", value: START.label },
    { key: "ribs", label: "ribs", type: "toggle", value: START.ribs },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
function picture() {
  const code = make("div"), img = make("img", { src: still, alt: "" }), box = make("div");
  code.style.cssText = "font:400 clamp(12px,1.1vw,15px)/1.7 ui-monospace,Menlo,monospace;white-space:pre;padding:0 0 0 14px";
  code.textContent = "lathe(profile, 8)\n+ label(\"drink\")\n+ crush(0.3)";
  img.style.cssText = "width:100%;height:100%;object-fit:contain;min-width:0";
  box.style.cssText = "display:grid;grid-template-columns:auto 1fr;align-items:center;width:100%;height:100%";
  box.append(code, img);
  return box;
}
export async function mount(stage) {
  if (!still) {
    const { object, setup } = panel({ ...START, label: true });
    still = renderStill([{ object, setup }], { width: 400, height: 440 });
  }
  mountCard(stage, picture(), lesson);
}
