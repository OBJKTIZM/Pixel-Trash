/* Per-asset versions: one asset's changelog. Each version keeps its spec, so it can be built again and compared. */
import { countMesh, createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { PRESETS, buildCan, ground, sizeOf } from "./lib/pilota-can.js";
import { exportGlb, kb, MARK, oncePerFrame, onPhone, shapeViewer, styled } from "./lib/b05-kit.js";

// Sample history. The dates and notes are made up. Each version's model is really built from its spec.
const FIRST = { diameter: 74, height: 116, sides: 24, ribs: 0, lid: "closed", label: "plain steel", hue: 150, torn: 0, crush: 0, seed: 1 };
const VERSIONS = [];
for (const [v, date, kind, note, change] of [
  ["1.0.0", "2 Mar 2026", "First release", "Closed food tin, bare steel.", {}],
  ["1.0.1", "9 Mar 2026", "Fixed", "Too tall. Now 108 mm instead of 116.", { height: 108 }],
  ["1.1.0", "21 Mar 2026", "Added", "Paper label, butter beans.", { label: "food" }],
  ["1.2.0", "14 Apr 2026", "Added", "Four ribs pressed into the wall.", { ribs: 4 }],
  ["1.2.1", "20 Apr 2026", "Fixed", "Sides cut from 24 to 14 to save triangles.", { sides: 14 }],
  ["2.0.0", "18 May 2026", "Changed", "Opened and empty, with the lid bent up and the label torn.", { lid: "open", torn: 0.3 }],
  ["2.1.0", "2 Jun 2026", "Added", "Crushed a little, so it looks stepped on.", { crush: 0.22, seed: 9 }],
]) VERSIONS.push({ v, date, kind, note, spec: { ...(VERSIONS.at(-1)?.spec ?? FIRST), ...change } });
const UNITS = { diameter: "mm", height: "mm" };
const at = (v) => VERSIONS.findIndex((x) => x.v === v);

const tin = (s) => buildCan({ ...PRESETS.food, diameter: s.diameter, height: s.height, sides: s.sides, ribs: s.ribs, open: s.lid === "open", label: s.label === "plain steel" ? "bare" : s.label, hue: s.hue, torn: s.torn, crush: s.crush, seed: s.seed });
const frame = { reach: 0.058, rise: 0.082 };
const panel = (x, label) => { const object = tin(x.spec); return { label, object, setup: ground, frame, note: `${sizeOf(object).join(" × ")} mm${x.spec.lid === "open" ? ", with the lid" : ""}` }; };

// Real measurements, one per version, kept once made.
const measured = new Map();
async function measure(x) {
  if (!measured.has(x.v)) {
    const object = tin(x.spec), facts = { ...countMesh(object), size: sizeOf(object) };
    const glb = await exportGlb(() => object);      // also frees the model
    measured.set(x.v, { ...facts, bytes: glb.length });
  }
  return measured.get(x.v);
}

async function body(el, { state }) {
  const cols = make("div", { className: "pt-cols" }), log = make("div", { className: "pt-card" }), right = styled("div", "display:grid;gap:12px;min-width:0"), view = make("div"), diff = make("div", { className: "pt-card" }), facts = make("div", { className: "pt-card" });
  const left = styled("div", "display:grid;gap:12px;min-width:0", {}, log, facts);
  cols.append(left, right);
  if (onPhone()) {
    left.style.display = right.style.display = "contents";
    facts.style.order = 1;
     view.style.cssText = "order:-1;position:sticky;top:-12px;z-index:3;background:var(--bg);padding:4px 0";
  }
  right.append(view, diff);
  el.append(cols);

  let now = VERSIONS.at(-1), open = true, turn = 0;
  const other = () => (state.against === "previous" ? VERSIONS[Math.max(0, at(now.v) - 1)] : VERSIONS[0]);
  const pair = () => [panel(other(), other() === now ? "The same version" : `Version ${other().v}`), panel(now, `Version ${now.v}, selected`)];
  now = VERSIONS[at("2.0.0")];
  const viewer = createViewer(view, pair(), { pitch: 0.36 });
  shapeViewer(view, 2, onPhone() ? "150px" : "clamp(220px,47vh,530px)");

  // The changelog, newest first
  log.append(styled("div", "display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;justify-content:space-between;margin-bottom:8px", {}, styled("h3", "margin:0", { textContent: "food-tin: changelog" }), make("span", { className: "pt-sample", textContent: "Sample data: dates and history" })));
  const rows = styled("div", "display:grid;gap:6px");
  for (const x of [...VERSIONS].reverse()) {
    const b = styled("button", "display:grid;grid-template-columns:52px 1fr;gap:0 10px;text-align:left;border-radius:10px;padding:7px 10px;width:100%", { type: "button" },
      styled("b", "font:400 16px/1.4 'IBM Plex Sans',sans-serif;font-variant-numeric:tabular-nums", { textContent: x.v }),
      styled("span", "display:grid;min-width:0", {}, styled("span", "font-size:13px;opacity:.8", { textContent: `${x.kind}, ${x.date}` }), styled("span", "font-weight:400;line-height:1.35", { textContent: x.note })));
    b.addEventListener("click", () => { now = x; show.go(); });
    x.button = b;
    rows.append(b);
  }
  log.append(rows);

  async function write() {
    const mine = ++turn, was = other();
    for (const x of VERSIONS) x.button.setAttribute("aria-pressed", x === now);
    const title = make("h3", { textContent: was === now ? `Version ${now.v}. Nothing earlier to compare with` : `From ${was.v} to ${now.v}` });
    const table = make("table", { className: "pt-table" });
    const cell = (text, changed) => styled("td", "padding:5px 8px 5px 0;font-size:14px", {}, changed ? styled("mark", MARK, { textContent: text }) : text);
    const head = (text, scope) => styled("th", "padding:5px 8px 5px 0;font-size:14px;font-weight:500", { textContent: text, scope });
    table.createTHead().append(make("tr", {}, head("Spec field", "col"), head(was.v, "col"), head(now.v, "col")));
    const tbody = table.createTBody(), keys = Object.keys(now.spec), say = (x, k) => `${x.spec[k]}${UNITS[k] ? ` ${UNITS[k]}` : ""}`;
    const changed = (k) => was.spec[k] !== now.spec[k];
    for (const k of [...keys.filter(changed), ...keys.filter((k) => !changed(k))]) tbody.append(make("tr", { style: changed(k) ? "" : "color:var(--mute)" }, head(k, "row"), cell(say(was, k)), cell(say(now, k), changed(k))));
    diff.replaceChildren(title, styled("p", "margin:0 0 4px;font-size:14px", { textContent: `${keys.filter(changed).length} of ${keys.length} spec fields changed.` }), table);
    const numbers = make("table", { className: "pt-table" }), wait = styled("p", "margin:0;font-size:14px", { textContent: "Measuring the models…" });
    facts.replaceChildren(make("h3", { textContent: "Measured from the models" }), wait);
    try {
      const a = await measure(was), b = await measure(now);
      if (!open || mine !== turn) return;
      numbers.createTHead().append(make("tr", {}, head("", "col"), head(was.v, "col"), head(now.v, "col"), head("Change", "col")));
      const more = (x, y) => (x === y ? "none" : `${y > x ? "+" : "−"}${Math.round((Math.abs(y - x) / x) * 100)}%`);
      const line = (name, x, y, f = (n) => n.toLocaleString(), c = more(x, y)) => make("tr", {}, head(name, "row"), cell(f(x)), cell(f(y)), cell(c));
      numbers.createTBody().append(line("Triangles", a.tris, b.tris), line("Vertices", a.verts, b.verts),
        line("Size in mm", a.size.join(" × "), b.size.join(" × "), String, String(a.size) === String(b.size) ? "none" : "changed"), line("GLB file", a.bytes, b.bytes, kb));
      wait.replaceWith(numbers);
    } catch (err) { console.error(err); if (open) wait.textContent = "Couldn't measure the models."; }
  }
  const show = oncePerFrame(() => { pair().forEach((p, i) => viewer.replace(i, p)); write(); });
  write();
  return {
    update(s, key) { if (key === "wire") viewer.setWireframe(s.wire); else show.go(); },
    dispose() { open = false; show.stop(); viewer.dispose(); },
  };
}

const lesson = {
  id: "per-asset-versions",
  title: "Per-asset versions",
  intro: "One food tin and its changelog. Select a version to rebuild it from that version's spec, and see what changed. Dates, notes and the order of events are sample data. The models, differences and measurements are real.",
  look: "The rule used here: the first number goes up when scenes using the asset may need fixing, the second when something is added, the third for a fix. Do you agree with every number in this log? Which of these versions could you swap into a finished game without looking?",
  controls: [
    { key: "against", label: "Compare with", type: "choice", value: "previous", options: [["previous", "The version before"], ["first", "The first version"]] },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  const pick = ["1.0.0", "1.2.0", "2.0.0"].map((v) => VERSIONS[at(v)]);
  still ??= renderStill(pick.map((x) => ({ object: tin(x.spec), setup: ground, frame: { reach: 0.048, rise: 0.08 } })), { pitch: 0.34, height: 320 });
  const box = styled("div", "display:grid;grid-template-rows:auto minmax(0,1fr);width:100%;height:100%;padding:10px 46px 34px 0;box-sizing:border-box"), row = styled("div", "display:grid;grid-template-columns:repeat(3,1fr);text-align:center;font:400 14px 'IBM Plex Sans',sans-serif;font-variant-numeric:tabular-nums");
  row.append(...pick.map((x) => make("span", { textContent: x.v })));
  box.append(styled("span", "position:absolute;right:8px;bottom:10px;background:var(--g1)", { className: "pt-sample", textContent: "Sample data" }));
  box.append(row, styled("img", "width:100%;height:100%;object-fit:contain;min-height:0", { src: still, alt: "" }));
  mountCard(stage, box, lesson);
}
