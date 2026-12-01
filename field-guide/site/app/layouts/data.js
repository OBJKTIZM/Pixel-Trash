/* Data: totals, then bars, then one thing in detail.
   parts: { totals() → [[value, label]], legend: [[class, text]],
            bars() → [{ id, label, hint, picture, value, note, parts: [[amount, class]] }], picked(), pick(id),
            detail() → { title, columns: [[amount, class], ...][], text } } */
import { el } from "../booth.js";
export default function (page, parts) {
  const totals = el("div", { className: "totals" }), key = el("div", { className: "legend" }, ...(parts.legend || []).map(([c, t]) => el("span", {}, el("i", { className: c }), t))), bars = el("div", { className: "bars" }), detail = el("div", { className: "detail" });
  page.main.classList.add("data");
  page.main.append(totals, key, bars, detail);
  const rows = new Map();
  function refresh() {
    totals.replaceChildren(...parts.totals().map(([v, t]) => el("div", {}, el("b", {}, v), t)));
    const list = parts.bars(), top = Math.max(...list.map((r) => r.parts.reduce((s, [n]) => s + n, 0)), 1e-12);
    for (const r of list) {
      if (!rows.has(r.id)) {
        const row = el("button", { type: "button", className: "bar-row" }, r.picture || "", el("span", { className: "name" }, r.label, el("small", {}, r.hint || "")), el("span", { className: "amount" }, el("b"), el("small")), el("span", { className: "bar" }));
        row.addEventListener("click", () => { parts.pick?.(r.id); refresh(); });
        rows.set(r.id, row);
        bars.append(row);
      }
      const row = rows.get(r.id), sum = r.parts.reduce((s, [n]) => s + n, 0);
      row.setAttribute("aria-pressed", r.id === parts.picked?.());
      row.querySelector(".amount b").textContent = r.value;
      row.querySelector(".amount small").textContent = r.note || "";
      const bar = row.querySelector(".bar");
      while (bar.children.length < r.parts.length) bar.append(el("i"));
      r.parts.forEach(([n, c], i) => { bar.children[i].className = c; bar.children[i].style.width = `${(n / top) * 100}%`; });
      bar.title = `${Math.round((sum / top) * 100)}% of the longest`;
    }
    const d = parts.detail?.();
    detail.hidden = !d;
    if (d) detail.replaceChildren(el("h2", {}, d.title), el("div", { className: "columns", role: "img", ariaLabel: d.text }, ...d.columns.map((col) => el("i", {}, ...col.map(([n, c]) => el("u", { className: c, style: `height:${n * 100}%` }))))), el("p", {}, d.text));
  }
  refresh();
  return { refresh };
}
