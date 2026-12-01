/* Picker: many items, one being looked at, with a list of details about it.
   parts: { windows, look, items: [{ id, label, marks }], picked(), pick(id),
            details() → [{ id, label, value, limit, ok }], chosen(), choose(id), heading() → text, itemsTitle() → text } */
import { createWindows } from "../windows.js";
import { el } from "../booth.js";
export default function (page, parts) {
  const look = el("div", { className: "pick-look" }), list = el("div", { className: "pick-list", role: "group", ariaLabel: "Details" }), items = el("div", { className: "pick-items", role: "group", ariaLabel: "Items" });
  const head = el("h2"), side = el("div", { className: "pick-side" }, head, list), title = el("h2"), low = el("div", { className: "pick-low" }, title, items);
  page.main.classList.add("picker");
  page.main.append(look, side, low);
  const windows = createWindows(look, [{ windows: parts.windows }], { look: parts.look, lo: parts.lo, hi: parts.hi });
  const button = (on, name, ...inside) => { const b = el("button", { type: "button" }, ...inside); b.setAttribute("aria-pressed", on); if (name) b.ariaLabel = name; return b; };
  const status = (ok) => el("em", { className: ok ? "ok" : "no" }, ok ? "pass" : "fail");
  function refresh() {
    const focus = document.activeElement?.dataset?.key;
    head.replaceChildren(...[parts.heading?.() ?? ""].flat());
    list.replaceChildren(...parts.details().map((d) => { const b = button(d.id === parts.chosen(), "", el("span", {}, d.label), el("span", { className: "value" }, String(d.value), el("small", {}, d.limit || "")), status(d.ok)); b.dataset.key = `d:${d.id}`; b.addEventListener("click", () => { parts.choose(d.id); refresh(); }); return b; }));
    title.replaceChildren(...[parts.itemsTitle?.() ?? ""].flat());
    items.replaceChildren(...parts.items.map((m) => {
      const marks = m.marks?.() ?? [], bad = marks.filter((k) => !k).length, b = button(m.id === parts.picked(), marks.length ? `${m.label}: ${bad} of ${marks.length} fail` : "", el("span", {}, m.label), marks.length ? el("span", { className: "dots" }, ...marks.map((ok) => el("i", { className: ok ? "ok" : "no" }))) : "");
      b.dataset.key = `i:${m.id}`;
      b.addEventListener("click", () => { parts.pick(m.id); refresh(); });
      return b;
    }));
    if (focus) page.main.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    windows.refresh();
  }
  refresh();
  return { refresh, draw: windows.draw };
}
