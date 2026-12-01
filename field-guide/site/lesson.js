/* Opens one card's example in a full-window panel: title, example, then its controls beside what to look for.

   openLesson({ id, title, intro, look, ... })

   For 3D models side by side:
     panels     async function returning [{ label, object, note, setup, frame }, ...] for the viewer
     distances  metres to offer beside "Close up", for example [2, 5, 10]
     toggles    extra on/off buttons: [{ label, apply(on, panels) }]
     viewer     options for createViewer: { fit, wide, yaw, pitch, shadows }
     spin       false starts still

   For anything else (text, charts, diagrams, page mocks, canvases):
     body       async (element, { state }) => ({ update(state, key), dispose() })   both optional

   For either:
     controls   [{ key, label, type, value, ... }] where type is
                  "range"   min, max, step, format(value)
                  "choice"  options: [value, ...] or [[value, text], ...]
                  "toggle"  value true or false
                  "action"  a button; update() gets its key, with no value
     update     (state, { key, panels, viewer }) => {}   called for panel lessons when a control changes */
import { createViewer } from "./viewer.js";

export function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

function makeControl(c, state, changed) {
  if (c.type === "action") {
    const b = make("button", { type: "button", textContent: c.label });
    b.addEventListener("click", changed);
    return b;
  }
  if (c.type === "toggle") {
    const b = make("button", { type: "button", textContent: c.label });
    b.setAttribute("aria-pressed", !!c.value);
    b.addEventListener("click", () => { state[c.key] = !state[c.key]; b.setAttribute("aria-pressed", state[c.key]); changed(); });
    return b;
  }
  if (c.type === "choice") {
    const group = make("div", { className: "pt-seg", role: "group", ariaLabel: c.label });
    for (const o of c.options) {
      const [value, text] = Array.isArray(o) ? o : [o, String(o)];
      const b = make("button", { type: "button", textContent: text });
      b.setAttribute("aria-pressed", value === c.value);
      b.addEventListener("click", () => {
        state[c.key] = value;
        for (const x of group.querySelectorAll("button")) x.setAttribute("aria-pressed", x === b);
        changed();
      });
      group.append(b);
    }
    return make("div", { className: "pt-choice" }, make("span", { textContent: c.label }), group);
  }
  const format = c.format || ((v) => String(v));
  const out = make("output", { textContent: format(c.value) });
  const input = make("input", { type: "range", min: c.min, max: c.max, step: c.step ?? 1, ariaLabel: c.label });
  input.value = c.value;
  input.addEventListener("input", () => { state[c.key] = Number(input.value); out.textContent = format(state[c.key]); changed(); });
  return make("label", { className: "pt-range" }, make("span", {}, `${c.label} `, out), input);
}

export function openLesson(lesson) {
  const { title, intro, look, panels, body, controls = [], update, distances = [], toggles = [], spin: startSpin = true } = lesson;
  const stage = make("div", { className: "pt-stage" }, make("p", { className: "pt-status", textContent: "Loading…" }));
  const far = make("div", { className: "pt-seg", role: "group", ariaLabel: "Viewing distance" });
  const wire = make("button", { type: "button", textContent: "Wireframe" });
  const spin = make("button", { type: "button", textContent: "Spin" });
  const close = make("button", { type: "button", className: "pt-close", textContent: "Close" });

  const state = Object.fromEntries(controls.filter((c) => c.type !== "action").map((c) => [c.key, c.value]));
  let changed = () => {};
  const knobs = make("div", { className: "pt-knobs" });
  for (const c of controls) knobs.append(makeControl(c, state, () => changed(c.key)));

  const heading = make("h2", { id: "pt-lesson-title", textContent: title });
  const bar = panels ? make("div", { className: "pt-bar" }, far, wire, spin) : "";
  const head = make("header", { className: "pt-head" }, heading, make("p", { textContent: intro }), close);
  const foot = make("div", { className: "pt-foot" },
    panels || controls.length ? make("div", { className: "pt-ctrl" }, bar, knobs) : "",
    make("p", { className: "pt-look", textContent: look }));
  const dialog = make("dialog", { className: `pt-lesson ${panels ? "pt-models" : "pt-custom"}`, tabIndex: -1 }, head, stage, foot);
  dialog.setAttribute("aria-labelledby", heading.id);

  let viewer = null, custom = null, open = true;
  const press = (b, on) => b.setAttribute("aria-pressed", on);
  const toggle = (b, start, apply) => {
    let on = start;
    press(b, on);
    b.addEventListener("click", () => { on = !on; press(b, on); apply(on); });
  };
  let loaded = null;
  const extras = toggles.map((t) => {
    const b = make("button", { type: "button", textContent: t.label });
    toggle(b, false, (on) => { if (loaded) { t.apply(on, loaded); viewer.refresh(); } });
    return { ...t, button: b };
  });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  toggle(wire, false, (on) => viewer?.setWireframe(on));
  toggle(spin, startSpin && !still, (on) => viewer?.setSpin(on));
  for (const m of [null, ...distances]) {
    const b = make("button", { type: "button", textContent: m ? `${m} m` : "Close up" });
    press(b, m === null);
    b.addEventListener("click", () => { for (const x of far.children) press(x, x === b); viewer?.setDistance(m); });
    far.append(b);
  }

  bar && bar.append(...extras.map((t) => t.button));      // no bar for body lessons
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { open = false; watch.disconnect(); viewer?.dispose(); custom?.dispose?.(); dialog.remove(); });
  document.body.append(dialog);
  dialog.showModal();
  dialog.focus();      // not the Close button, so it isn't outlined

  // Side-by-side models share the window: as many columns as fit, as tall as the text around them leaves.
  const fitWindows = () => {
    const figures = [...stage.querySelectorAll(":scope > .pt-viewer > figure")], n = figures.length;
    if (!n || !dialog.clientWidth) return;
    const phone = dialog.clientWidth <= 700;
    const most = Math.max(1, Math.floor(stage.clientWidth / 170));
    const caption = Math.max(...figures.map((f) => f.lastElementChild.offsetHeight));
    const room = dialog.clientHeight - head.offsetHeight - foot.offsetHeight - 24;
    const tall = (rows) => (room - 20 * (rows - 1)) / rows - caption;
    // Up to four stay in one row, to compare. With more, the number of rows that gives the biggest windows.
    let cols = Math.min(n, most), best = 0;
    if (n > 4) for (let c = 1; c <= Math.min(n, most); c++) {
      const size = Math.min(stage.clientWidth / c - 16, tall(Math.ceil(n / c)));
      if (size > best) { best = size; cols = c; }
    }
    if (phone) cols = Math.min(n, n > 2 ? 2 : 1);
    const rows = Math.ceil(n / cols);
    stage.style.setProperty("--cols", cols);
    stage.style.setProperty("--most", n > 3 ? 1.75 : 1.25);
    stage.style.setProperty("--tall", phone ? "100cqw" : `${Math.max(rows > 1 ? 220 : 320, Math.floor(tall(rows)))}px`);
  };
  const watch = new ResizeObserver(fitWindows);
  for (const x of [dialog, head, foot]) watch.observe(x);

  const failed = (err) => {
    console.error(err);
    stage.replaceChildren(make("p", { className: "pt-status", textContent: "This example couldn't load. Check that the local server is running." }));
  };
  if (body) {
    const el = make("div", { className: "pt-body" });
    stage.append(el);      // "Loading…" stays until the body puts something in
    const wait = stage.firstElementChild;
    const filled = new MutationObserver(() => { wait.remove(); filled.disconnect(); });
    filled.observe(el, { childList: true });
    Promise.resolve().then(() => body(el, { state })).then((result) => {
      custom = result || {};
      wait.remove();
      if (!open) custom.dispose?.();
      else changed = (key) => custom.update?.(state, key);
    }).catch(failed);
    return;
  }

  panels().then((list) => {
    if (!open) return;
    stage.replaceChildren();
    for (const t of extras) if (t.button.getAttribute("aria-pressed") === "true") t.apply(true, list);
    viewer = createViewer(stage, list, lesson.viewer);
    fitWindows();
    loaded = list;
    changed = (key) => { update?.(state, { key, panels: list, viewer }); viewer.refresh(); };
    viewer.setSpin(spin.getAttribute("aria-pressed") === "true");
    viewer.setWireframe(wire.getAttribute("aria-pressed") === "true");
    const i = [...far.children].findIndex((x) => x.getAttribute("aria-pressed") === "true");
    viewer.setDistance([null, ...distances][i]);
  }).catch(failed);
}

// Fills a card's stage with a picture that opens the lesson. The picture is an image URL or an element.
export function mountCard(stage, picture, lesson) {
  const open = make("button", { type: "button", className: "pt-open", ariaLabel: `Open example: ${lesson.title}` });
  const view = typeof picture === "string" ? make("img", { src: picture, alt: "" }) : make("div", { className: "pt-picture", inert: true }, picture);
  open.append(view);
  open.addEventListener("click", () => openLesson(lesson));
  stage.prepend(open);
}
