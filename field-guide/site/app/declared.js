/* Runs a converted demo. What it can declare:
     title, intro, about (the concept, in two to four sentences)
     sample           what is made up, shown beside the intro. notes: how it is worked out, under about
     tools            see tools.js. A tool may have set(state) → values to change along with it; an action has run(state, say, change)
     views(state)     → windows for the viewer, again after every change
     panels()         → windows made once, instead of views; update(state, { key, panels, viewer }) changes them in place
     distances        [2, 5]: a Distance choice, in meters. toggles: [{ label, apply(on, panels) }]
     viewer           options for the viewer
     numbers(state, views) → [[label, value], ...]         in the panel
     table(state)     → { head, rows }                     under the views, behind a Numbers switch. A cell { mark } is highlighted
     spec(state)      → [[line, highlighted, click], ...]  beside the views. A line with click is a button
   Or, for any other layout, or windows the demo draws itself:
     start(state, kit) → parts for its layout (see layouts/), plus any of
                         update(key)  after a tool changes; numbers(); table()
     kit               { refresh() after the demo changes something itself, set(values) moves tools, say(text) } */
import { createViewer } from "./viewer.js";
import { make } from "./compat-lesson.js";
import { addTools, startOf } from "./tools.js";

function table({ head, rows }) {
  const t = make("table");
  t.createTHead().append(make("tr", {}, ...head.map((h) => make("th", { textContent: h, scope: "col" }))));
  const body = t.createTBody();
  for (const [name, ...cells] of rows) body.append(make("tr", {}, make("th", { textContent: name, scope: "row" }), ...cells.map((c) => make("td", {}, c?.mark === undefined ? String(c) : make("mark", { textContent: c.mark })))));
  return t;
}
const numbersIn = (page, list = []) => page.numbers.replaceChildren(...list.flatMap(([k, x]) => [make("dt", { textContent: k }), make("dd", {}, x)]));

// A demo whose windows are made once and then changed in place.
async function fixed(demo, page) {
  const views = make("div", { className: "views" }), state = startOf(demo.tools || []), list = await demo.panels();
  page.stage.append(views);
  const viewer = createViewer(views, list, { ...demo.viewer, fill: true });
  addTools(page.tools, demo.tools || [], state, (key) => { demo.update?.(state, { key, panels: list, viewer }); viewer.refresh(); });
  page.viewTools(viewer, { distances: demo.distances, toggles: demo.toggles, views: list });
}

// A demo with its own parts: hand them to its layout.
async function started(demo, page) {
  const state = startOf(demo.tools), status = make("p", { className: "t-status", role: "status" }), below = make("div", { className: "below", hidden: true });
  page.main = make("div", { id: "main" });
  page.stage.classList.add("lay");
  page.stage.append(page.main, below);
  let shown = null, waiting = 0, parts = null;
  const refresh = () => { shown?.refresh?.(); numbersIn(page, parts?.numbers?.()); if (parts?.table && !below.hidden) below.replaceChildren(table(parts.table())); };
  const soon = () => { waiting ||= requestAnimationFrame(() => { waiting = 0; refresh(); }); };
  const set = (next) => { Object.assign(state, next); for (const k in next) shows[k]?.(next[k]); };
  const kit = { refresh: soon, draw: () => shown?.draw?.(), set, say: (t) => { status.textContent = t; } };
  const shows = addTools(page.tools, demo.tools || [], state, (key, c) => {
    set(c.set?.(state) || {});
    parts?.update?.(key);
    soon();
  });
  parts = await demo.start(state, kit);
  const { default: layout } = await import(`./layouts/${demo.layout || page.layout}.js`);
  shown = layout(page, parts);
  if (parts.table) addTools(page.tools, [{ key: "numbers", label: "Numbers", type: "switch" }], {}, () => { below.hidden = !below.hidden; refresh(); });
  page.tools.append(status);
  refresh();
}

export async function declared(demo, page) {
  page.words(demo);
  if (demo.start) return started(demo, page);
  if (demo.panels) return fixed(demo, page);
  const state = startOf(demo.tools), status = make("p", { className: "t-status", role: "status" });
  const views = make("div", { className: "views" }), side = make("pre", { className: "spec" }), below = make("div", { className: "below", hidden: true });
  page.stage.append(views);
  if (demo.spec) { page.stage.classList.add("has-spec"); page.stage.append(side); }
  if (demo.table) page.stage.append(below);
  const list = await demo.views(state), viewer = createViewer(views, list, { ...demo.viewer, fill: true });
  let waiting = 0;
  const show = (fresh) => {
    const v = fresh || demo.views(state);
    if (!fresh) v.forEach((p, i) => viewer.replace(i, p));
    numbersIn(page, demo.numbers?.(state, v));
    if (demo.table) below.replaceChildren(table(demo.table(state)));
    if (demo.spec) side.replaceChildren(...demo.spec(state).flatMap(([line, hit, click]) => {
      const text = hit ? make("mark", { textContent: line }) : line;
      if (!click) return [text, "\n"];
      const b = make("button", { type: "button", title: "Click to change" }, text);
      b.addEventListener("click", () => { change(click(state) || {}); soon(); });
      return [b, "\n"];
    }));
  };
  const change = (next) => { Object.assign(state, next); for (const k in next) shows[k]?.(next[k]); };
  // At most one rebuild per frame while a slider is dragged.
  const soon = () => { waiting ||= requestAnimationFrame(() => { waiting = 0; show(); }); };
  const shows = addTools(page.tools, demo.tools, state, (key, c) => {
    if (c.type === "action") return c.run(state, (t) => { status.textContent = t; }, (next) => { change(next); soon(); });
    status.textContent = "";
    change(c.set?.(state) || {});
    state.last = key;
    soon();
  });
  page.viewTools(viewer, { more: demo.table ? [{ key: "numbers", label: "Numbers", type: "switch", apply: (on) => { below.hidden = !on; } }] : [] });
  page.tools.append(status);
  show(list);
}
