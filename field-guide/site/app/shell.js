/* The frame of a demo page. A demo says what it has; the frame and its layout decide where it goes.
   Two kinds of demo run here:
     converted  site/demos/<id>/demo.js, a declaration (see demos/trash-builder/demo.js)
     old        site/examples/<id>.js, running its old insides with its tools in the panel */
import { createViewer } from "./viewer.js";
import { caught, make } from "./compat-lesson.js";
import { layoutOf } from "./layouts.js";
import { addTools, startOf } from "./tools.js";
import { declared } from "./declared.js";
import { galleryAt, live, pageOf } from "./rail.js";

const id = document.body.dataset.id, here = live.findIndex((x) => x.id === id);
const $ = (q) => document.querySelector(q);
const page = { id, stage: $("#stage"), tools: $("#tools"), numbers: $("#numbers"), layout: layoutOf(id) };

/* ---------- Moving around ---------- */
const at = (n) => pageOf(live[(here + n + live.length) % live.length].id);
$("#prev").href = at(-1);
$("#next").href = at(1);
$("#close").href = galleryAt(id);      // the X and Escape go back to this demo's card
addEventListener("keydown", (e) => {
  if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
  if (e.key === "Escape") location.href = $("#close").href;
  if (e.target === document.body || e.target.tagName === "A") { if (e.key === "ArrowRight") location.href = at(1); if (e.key === "ArrowLeft") location.href = at(-1); }
});

page.words = (demo) => {
  for (const h of document.querySelectorAll("h1")) h.textContent = demo.title;
  $("#intro").textContent = $(".copy p").textContent = demo.intro;
  $("#about").textContent = demo.about || demo.look;
  $("#notes").textContent = demo.notes || "";
  $("#sample").textContent = demo.sample || "";
};
// Tools every set of 3D windows gets.
page.viewTools = (viewer, { distances = [], toggles = [], views = [], more = [] } = {}) => {
  const s = { far: 0, motion: viewer.motion };
  if (distances.length) addTools(page.tools, [{ key: "far", label: "Distance", type: "choice", options: [[0, "Close up"], ...distances.map((m) => [m, `${m} m`])] }], s, () => viewer.setDistance(s.far || null));
  toggles.forEach((t, i) => addTools(page.tools, [{ key: `x${i}`, label: t.label, type: "switch" }], s, () => { t.apply(s[`x${i}`], views); viewer.refresh(); }));
  if (viewer.moves) addTools(page.tools, [{ key: "motion", label: "Motion", type: "switch" }], s, () => viewer.setMotion(s.motion));
  addTools(page.tools, [{ key: "wire", label: "Wireframe", type: "switch" }, { key: "spin", label: "Spin", type: "switch" }, ...more], s, (k, c) => (c.apply ? c.apply(s[k]) : k === "wire" ? viewer.setWireframe(s.wire) : viewer.setSpin(s.spin)));
};

/* ---------- Demos not converted yet ---------- */
async function old() {
  const m = await import(`../examples/${id}.js`);
  await m.mount(make("div"));
  const lesson = caught.lesson, state = startOf(lesson.controls);
  page.words(lesson);
  if (lesson.panels) {
    const views = make("div", { className: "views" }), list = await lesson.panels();
    page.stage.append(views);
    const viewer = createViewer(views, list, { ...lesson.viewer, fill: true });
    addTools(page.tools, lesson.controls, state, (key) => { lesson.update?.(state, { key, panels: list, viewer }); viewer.refresh(); });
    page.viewTools(viewer, { distances: lesson.distances, toggles: lesson.toggles, views: list });
  } else {
    page.stage.classList.add("old", "pt-lesson");
    const el = make("div", { className: "pt-body" });
    page.stage.append(el);
    let made = null;
    addTools(page.tools, lesson.controls, state, (key) => made?.update?.(state, key));
    made = await lesson.body(el, { state });
  }
}

try {
  if (document.body.dataset.kind === "demo") await declared((await import(`../demos/${id}/demo.js`)).default, page);
  else await old();
  page.tools.classList.toggle("dense", page.tools.children.length > 9);
} catch (err) {
  console.error(err);
  page.stage.replaceChildren(make("p", { className: "wait", textContent: "This demo couldn't load." }));
}
document.body.dataset.ready = "yes";
