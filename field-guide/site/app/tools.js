/* Tools: four kinds, drawn one way everywhere.
     { key, label, type: "slider", min, max, step, unit, format(v), value }
     { key, label, type: "choice", options: [value, ...] or [[value, text], ...], value }
     { key, label, type: "switch", value }
     { key, label, type: "action" }
   Each maker returns [element, show(value)]. */
import { make } from "./compat-lesson.js";

export const TOOL = {
  slider(c, value, set) {
    const format = c.format || ((v) => `${v}${c.unit ? ` ${c.unit}` : ""}`), out = make("output"), input = make("input", { type: "range", min: c.min, max: c.max, step: c.step ?? 1, ariaLabel: c.label });
    const show = (v) => { input.value = v; out.textContent = format(v); };
    show(value);
    input.addEventListener("input", () => { const v = Number(input.value); out.textContent = format(v); set(v); });
    return [make("label", { className: "t-slider" }, make("span", {}, c.label, out), input), show];
  },
  choice(c, value, set) {
    const group = make("div", { className: "t-options", role: "group", ariaLabel: c.label }), buttons = new Map();
    const show = (v) => { for (const [k, b] of buttons) b.setAttribute("aria-pressed", k === v); };
    for (const o of c.options) {
      const [v, text] = Array.isArray(o) ? o : [o, String(o)], b = make("button", { type: "button", textContent: text });
      b.addEventListener("click", () => { show(v); set(v); });
      buttons.set(v, b);
      group.append(b);
    }
    show(value);
    return [make("div", { className: "t-choice" }, make("span", { textContent: c.label }), group), show];
  },
  switch(c, value, set) {
    const b = make("button", { type: "button", className: "t-switch", textContent: c.label });
    let on;
    const show = (v) => { on = !!v; b.setAttribute("aria-pressed", on); };
    b.addEventListener("click", () => { show(!on); set(on); });
    show(value);
    return [b, show];
  },
  action(c, _, set) {
    const b = make("button", { type: "button", className: "t-action", textContent: c.label });
    b.addEventListener("click", () => set());
    return [b, () => {}];
  },
};
const OLD = { range: "slider", toggle: "switch" };      // names used by demos not converted yet
export const startOf = (list = []) => Object.fromEntries(list.filter((c) => c.type !== "action").map((c) => [c.key, c.value]));

// Puts a list of tools in `into`. changed(key, tool) runs after state changes. Returns show functions by key.
export function addTools(into, list = [], state, changed) {
  const shows = {};
  for (const c of list) {
    const kind = OLD[c.type] || c.type;
    const [el, show] = TOOL[kind](c, state[c.key], (v) => { if (kind !== "action") state[c.key] = v; changed(c.key, c); });
    shows[c.key] = show;
    into.append(el);
  }
  return shows;
}
