/* Spec inheritance: a soda can spec and an energy drink spec that lists only what differs, with the merged result. */
import { createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { ground, sizeOf } from "./lib/pilota-can.js";
import { buildDrink } from "./lib/b05-cans.js";
import { BOX, MARK, oncePerFrame, onPhone, shapeViewer, styled } from "./lib/b05-kit.js";

// Every field: what it means, how it is edited, and the unit shown after it.
const FIELDS = [
  ["diameter", "Diameter", { min: 50, max: 80, step: 1 }, "mm"],
  ["height", "Height", { min: 85, max: 150, step: 1 }, "mm"],
  ["neck", "Neck, inward", { min: 2, max: 9, step: 0.5 }, "mm"],
  ["sides", "Sides", { min: 6, max: 28, step: 1 }, ""],
  ["lid", "Lid", ["stay tab", "no tab"], ""],
  ["art", "Artwork", ["citrus", "bolt", "burst", "quiet"], ""],
  ["name", "Brand", ["ZINDARO", "HYXORA", "PELLOVA"], ""],
  ["hue", "Hue", { min: 0, max: 359, step: 1 }, ""],
  ["dents", "Dents", { min: 0, max: 5, step: 1 }, ""],
  ["crush", "Crush", { min: 0, max: 0.5, step: 0.05 }, ""],
];
const START = {
  parent: { diameter: 66, height: 115, neck: 5.5, sides: 16, lid: "stay tab", art: "citrus", name: "ZINDARO", hue: 16, dents: 1, crush: 0 },
  child: { diameter: 53, height: 134, art: "bolt", name: "HYXORA", hue: 84 },
};
// The whole idea: the child's values replace the parent's, and everything else comes through.
const merge = (parent, child) => ({ ...parent, ...child });

const model = (s) => buildDrink({
  diameter: s.diameter, height: s.height, neckIn: s.neck, neckHigh: 4 + s.neck * 1.6, sides: s.sides,
  art: s.art, name: s.name, hue: s.hue, dents: s.dents, crush: s.crush, seed: 6, tab: s.lid === "stay tab" ? "stay" : "none",
});
const frame = { reach: 0.043, rise: 0.072 };
const panel = (label, s) => { const object = model(s); return { label, object, setup: ground, frame, note: `${sizeOf(object).join(" × ")} mm` }; };
const both = ({ parent, child }) => [panel("soda-can", parent), panel("energy-can", merge(parent, child))];

async function body(el, { state }) {
  let spec = structuredClone(START);
  const cols = make("div", { className: "pt-cols" }), left = styled("div", "display:grid;gap:12px;min-width:0"), right = make("div", { className: "pt-card" });
  const view = make("div"), files = styled("div", "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:start");
  if (onPhone()) { left.style.display = "contents"; view.style.cssText = "position:sticky;top:-12px;z-index:3;background:var(--bg);padding:4px 0"; files.style.order = 1; }
  left.append(view, files);
  cols.append(left, right);
  el.append(cols);
  const viewer = createViewer(view, both(spec), { pitch: 0.34 });
  shapeViewer(view, 2, onPhone() ? "150px" : "clamp(220px,49vh,580px)");

  // The two files as they would be saved
  const code = { parent: make("pre", { className: "pt-code" }), child: make("pre", { className: "pt-code" }) };
  const title = (text) => styled("h3", "font:400 15px/1.3 'IBM Plex Sans',sans-serif;margin:0 0 4px", { textContent: text });
  for (const [k, t] of [["parent", "soda-can.spec"], ["child", "energy-can.spec"]]) files.append(styled("div", "min-width:0", {}, title(t), code[k]));
  function writeFiles() {
    const line = (k, v) => `${k}: ${v}\n`, list = (o) => FIELDS.filter(([k]) => k in o).map(([k]) => line(k, o[k])).join("");
    code.parent.textContent = `id: soda-can\n${list(spec.parent)}`.trim();
    code.child.textContent = `id: energy-can\nextends: soda-can\n${list(spec.child)}`.trim();
  }

  // The merged result, which is also where the values are edited
  const table = styled("table", "table-layout:fixed", { className: "pt-table" }), rows = {}, count = styled("p", "margin:8px 0 0", { className: "pt-status" });
  right.append(make("h3", { textContent: "Merged result" }), table, count);
  table.createTHead().append(make("tr", {}, ...["Field", "soda-can (parent)", "energy-can (child)"].map((t) => make("th", { textContent: t, scope: "col" }))));
  const tbody = table.createTBody();
  function editor(label, how, value, set) {
    if (Array.isArray(how)) {
      const s = styled("select", `${BOX}width:100%;padding:5px 2px`, { ariaLabel: label }, ...how.map((v) => make("option", { value: v, textContent: v })));
      s.value = value;
      s.addEventListener("change", () => set(s.value));
      return s;
    }
    const i = styled("input", `${BOX}width:100%;max-width:92px`, { type: "number", ...how, value, ariaLabel: label });
    i.addEventListener("input", () => { const v = i.valueAsNumber; if (Number.isFinite(v) && v >= how.min && v <= how.max && (how.step < 1 || Number.isInteger(v))) set(v); });
    i.addEventListener("blur", () => { i.value = i.dataset.now; });      // a value out of range isn't kept
    return i;
  }
  const redraw = oncePerFrame(() => both(spec).forEach((p, i) => viewer.replace(i, p)));
  function changed(key) {
    writeFiles();
    fillRow(key);
    tally();
    redraw.go();
  }
  function tally() { count.textContent = `The child file lists ${Object.keys(spec.child).length} of ${FIELDS.length} fields. The other ${FIELDS.length - Object.keys(spec.child).length} come from the parent.`; }
  function fillRow(key, fresh) {
    const [, label, how, unit] = FIELDS.find(([k]) => k === key), row = rows[key], over = key in spec.child;
    if (fresh || row.over !== over) {
      row.over = over;
      row.child.replaceChildren();
      const tag = styled("button", "padding:2px 8px;min-height:30px;font-size:13px;white-space:nowrap", { type: "button", textContent: over ? "Overridden" : "Inherited", ariaLabel: `${label}: ${over ? "overridden. Inherit it instead" : "inherited. Override it"}` });
      tag.setAttribute("aria-pressed", over);
      tag.addEventListener("click", () => {
        if (over) delete spec.child[key]; else spec.child[key] = spec.parent[key];
        const focus = document.activeElement === tag;
        changed(key);
        if (focus) row.child.querySelector("button").focus();
      });
      row.value = over ? editor(`${label}, child`, how, spec.child[key], (v) => { spec.child[key] = v; changed(key); }) : styled("span", "color:var(--mute)");
      row.child.append(styled("div", "display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:space-between", {}, styled("div", "flex:1 1 76px;min-width:0", {}, row.value), tag));
      row.child.style.background = over ? "color-mix(in srgb,var(--yel) 22%,transparent)" : "";
    }
    if (fresh) row.parent.replaceChildren(editor(`${label}, parent`, how, spec.parent[key], (v) => { spec.parent[key] = v; changed(key); }));
    for (const [box, v] of [[row.parent.firstChild, spec.parent[key]], [row.value, spec.child[key]]]) if (box.dataset) box.dataset.now = v;
    if (!over) row.value.textContent = `${spec.parent[key]}${unit ? ` ${unit}` : ""}`;
  }
  for (const [key, label, , unit] of FIELDS) {
    const name = styled("th", "font-weight:500;overflow-wrap:anywhere;padding:5px 4px 5px 0", { scope: "row" }, label, unit ? styled("span", "color:var(--mute);font-weight:400", { textContent: ` (${unit})` }) : "");
    rows[key] = { parent: styled("td", "padding:5px 6px;vertical-align:middle"), child: styled("td", "padding:5px 6px;vertical-align:middle") };
    tbody.append(make("tr", {}, name, rows[key].parent, rows[key].child));
  }
  const widths = onPhone() ? ["22%", "37%", "41%"] : ["27%", "30%", "43%"];
  [...table.tHead.rows[0].cells].forEach((c, i) => { c.style.width = widths[i]; c.style.padding = i ? "5px 6px" : "5px 4px 5px 0"; });
  const refill = () => { for (const [key] of FIELDS) fillRow(key, true); writeFiles(); tally(); };
  refill();
  return {
    update(s, key) {
      if (key === "wire") return viewer.setWireframe(s.wire);
      spec = structuredClone(START);
      refill();
      redraw.go();
    },
    dispose() { redraw.stop(); viewer.dispose(); },
  };
}

const lesson = {
  id: "spec-inheritance",
  title: "Spec inheritance",
  intro: "The energy drink's spec names a parent and lists only its own differences. The two are merged, and both models are built from the result. Edit any value, or press a tag to switch between inherited and overridden.",
  look: "Change the parent's sides, then its height, and watch both cans. Which of your changes reach the child, and how could you tell beforehand? What happens if a child overrides a field with the value the parent already has, and the parent changes later? Seed 6 sets where dents land, and neither spec changes it.",
  controls: [
    { key: "reset", label: "Start over", type: "action" },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(both(START).map(({ object, setup }) => ({ object, setup, frame: { reach: 0.041, rise: 0.066 } })), { width: 440, height: 400, pitch: 0.36 });
  const box = styled("div", "display:grid;grid-template-columns:1fr auto;width:100%;height:100%;align-items:center"), code = styled("div", "font:400 13px/1.6 ui-monospace,Menlo,monospace;white-space:pre;padding:32px 14px 0 0");
  code.append(make("div", { textContent: "extends:\n  soda-can" }), ...[`height: ${START.child.height}`, `art: ${START.child.art}`].map((t) => make("div", {}, styled("mark", MARK, { textContent: t }))));
  box.append(styled("img", "width:100%;height:100%;object-fit:contain;min-width:0", { src: still, alt: "" }), code);
  mountCard(stage, box, lesson);
}
