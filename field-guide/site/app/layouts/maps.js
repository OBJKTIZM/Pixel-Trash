/* Views and maps: windows on top, the flat pictures behind them underneath.
   parts: { windows, look, pick, split (how tall the windows are beside the maps, 1.15 unless said), maps: [{ label, lines, draw, aspect }], legend() → [{ color, text, on }] } */
import { createFlat, createWindows } from "../windows.js";
import { el } from "../booth.js";
export default function (page, parts) {
  const top = el("div", { className: "maps-top" }), low = el("div", { className: "maps-low" }), key = el("div", { className: "legend" });
  page.main.classList.add("maps");
  page.main.style.setProperty("--top", `${parts.split || 1.15}fr`);
  page.main.append(top, low);
  if (parts.legend) page.main.append(key);
  const windows = createWindows(top, [{ windows: parts.windows }], { ...parts, focused: (on) => page.main.classList.toggle("one-top", on) }), flats = parts.maps.map((m) => {
    const f = createFlat(low, { ...m, tap() { const on = !f.fig.classList.contains("main"); for (const x of flats) x.fig.classList.toggle("main", on && x === f); page.main.classList.toggle("one-flat", on); } });
    f.fig.style.flex = `${m.aspect || 1} 1 0`;
    return f;
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && page.main.classList.contains("one-flat")) { e.preventDefault(); e.stopImmediatePropagation(); page.main.classList.remove("one-flat"); for (const x of flats) x.fig.classList.remove("main"); } }, true);
  const legend = () => { if (parts.legend) key.replaceChildren(...parts.legend().map((l) => el("span", { className: l.on === false ? "off" : "" }, el("i", { style: `background:${l.color}` }), l.text))); };
  legend();
  return { refresh() { legend(); windows.refresh(); for (const f of flats) f.refresh(); }, draw: windows.draw };
}
