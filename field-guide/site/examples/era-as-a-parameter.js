/* Era as a parameter: one can generator, one brand, four decades. The table marks what changed. */
import { createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { ground } from "./lib/pilota-can.js";
import { CAN, ERAS, LID, STYLES, buildEraCan } from "./lib/b11-cans.js";

const FIRST = ERAS[0];
// Which era each part is taken from when only one kind of parameter follows the decade.
const SPLIT = {
  all: (e) => ({ body: e, lid: e, label: e }),
  construction: (e) => ({ body: e, lid: e, label: FIRST, shape: FIRST }),
  size: (e) => ({ body: FIRST, lid: FIRST, label: FIRST, shape: e }),
  label: (e) => ({ body: FIRST, lid: FIRST, label: e }),
};
const ROWS = [
  ["Construction", null],
  ["Body", (p) => CAN[p.body].construction],
  ["Metal, body and lid", (p) => (CAN[p.body].metal === LID[p.lid].metal ? CAN[p.body].metal : `${CAN[p.body].metal}, ${LID[p.lid].metal}`)],
  ["Base", (p) => CAN[p.body].base],
  ["Opening", (p) => LID[p.lid].opening],
  ["Tab", (p) => LID[p.lid].tab],
  ["Proportions", null],
  ["Lid width", (p) => `${CAN[p.shape ?? p.body].end} mm`],
  ["Neck", (p) => (CAN[p.shape ?? p.body].neckHigh ? `${CAN[p.shape ?? p.body].neckHigh} mm high` : "none")],
  ["Lid depth", (p) => `${LID[p.shape ?? p.lid].deep} mm`],
  ["Height and width", (p) => `${CAN[p.body].height} × ${CAN[p.body].diameter} mm`],
  ["Label", null],
  ["Style", (p) => STYLES[p.label].look],
  ["Colors", (p) => STYLES[p.label].colors],
  ["Finish", (p) => STYLES[p.label].finish],
  ["Barcode", (p) => STYLES[p.label].barcode],
];
const panel = (era, what = "all") => ({ label: `Around the ${era}`, object: buildEraCan({ ...SPLIT[what](era), opened: true, detail: 0.6 }), setup: ground, frame: { reach: 0.037, rise: 0.058 } });
const panels = (what) => ERAS.map((e) => panel(e, what));

async function body(el) {
  const top = make("div"), scroll = make("div", { className: "pt-scroll" });
  el.append(top, scroll);
  const viewer = createViewer(top, panels(), { yaw: 0.5, pitch: 0.5 });
  for (const cell of top.querySelectorAll(".pt-cell")) cell.style.height = "clamp(170px,45vh,530px)";
  const list = (what) => {
    const sets = ERAS.map(SPLIT[what]), table = make("table", { className: "pt-table", style: "font-size:13px;line-height:1.25" });
    table.createTHead().append(make("tr", {}, ...["Parameter", ...ERAS.map((e) => `Around the ${e}`)].map((t) => make("th", { textContent: t, scope: "col" }))));
    const rows = table.createTBody();
    for (const [name, show] of ROWS) {
      if (!show) { rows.append(make("tr", {}, make("th", { textContent: name, scope: "rowgroup", colSpan: 5, style: "color:var(--mute);font-weight:500" }))); continue; }
      const values = sets.map(show);
      rows.append(make("tr", {}, make("th", { textContent: name, scope: "row" }), ...values.map((v, i) => {
        const changed = i > 0 && String(v) !== String(values[i - 1]);
        const inner = Array.isArray(v) ? make("span", { title: v.join(" ") }, ...v.map((c) => { const s = make("span"); s.style.cssText = `display:inline-block;width:18px;height:18px;border-radius:4px;background:${c};margin-right:4px;vertical-align:middle;border:1px solid var(--line)`; return s; })) : v;
        return make("td", {}, changed ? make("mark", {}, inner) : inner);
      })));
    }
    for (const c of table.querySelectorAll("td,th")) c.style.padding = "4px 10px";
    for (const m of table.querySelectorAll("mark")) m.style.cssText = "background:color-mix(in srgb,var(--yel) 45%,transparent);color:inherit;border-radius:3px;padding:1px 4px";
    scroll.replaceChildren(table);
  };
  list("all");
  return {
    update({ what, wire }, key) {
      if (key === "wire") return viewer.setWireframe(wire);
      ERAS.forEach((e, i) => viewer.replace(i, panel(e, what)));
      list(what);
    },
    dispose: () => viewer.dispose(),
  };
}

const lesson = {
  id: "era-as-a-parameter",
  title: "Era as a parameter",
  intro: "One soda can from one generator, set to four decades. Marked values differ from the decade to their left. The eras are approximate: real cans changed at different times in different places.",
  look: "Let only one kind of parameter follow the decade. Which kind dates a can by itself, and which needs help from the others? Find a detail that would be wrong on its neighbor. Sizes are typical values from general knowledge, not measured. The brand and all four labels are invented.",
  controls: [
    { key: "what", label: "What follows the decade", type: "choice", value: "all", options: [["all", "Everything"], ["construction", "Construction"], ["size", "Proportions"], ["label", "Label"]] },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(panels().map(({ object, setup, frame }) => ({ object, setup, frame })), { yaw: 0.5, pitch: 0.5 });
  mountCard(stage, still, lesson);
}
