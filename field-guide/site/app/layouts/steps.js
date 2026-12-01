/* Steps: one thing after another, and what the chosen step shows.
   parts: { steps: [{ name, real }], status(i) → "wait" | "run" | "ok" | "no" | "skip", line(i) → text, shown(), show(i),
            mount(element), refresh(), aside(element) } */
import { el } from "../booth.js";
const WORDS = { wait: "waiting", run: "running", ok: "passed", no: "failed", skip: "not reached" };
export default function (page, parts) {
  const row = el("div", { className: "steps-row", role: "group", ariaLabel: "Steps" }), body = el("div", { className: "steps-body" }), aside = el("div", { className: "steps-aside" });
  page.main.classList.add("steps");
  page.main.append(row, body);
  if (parts.aside) { page.main.append(aside); parts.aside(aside); page.main.classList.add("has-aside"); }
  const buttons = parts.steps.map((s, i) => { const b = el("button", { type: "button" }, el("span", { className: "dot" }), el("span", { className: "name" }, s.name), el("small")); b.addEventListener("click", () => { parts.show(i); refresh(); }); row.append(b); return b; });
  const mixed = parts.steps.some((s) => s.real === false);
  parts.mount(body);
  function refresh() {
    buttons.forEach((b, i) => {
      const s = parts.status(i);
      b.className = s;
      b.setAttribute("aria-pressed", i === parts.shown());
      b.querySelector("small").textContent = parts.line(i) || parts.steps[i].word?.[s] || WORDS[s];
      if (mixed) b.title = parts.steps[i].real === false ? "Drawn only" : "Really runs in this browser";
    });
    parts.refresh?.();
  }
  refresh();
  return { refresh, draw: parts.draw };
}
