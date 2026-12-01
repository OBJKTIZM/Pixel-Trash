/* Windows a demo draws itself, usually with the booth. They share one turn and one zoom, fill the space, and one can be enlarged.

   createWindows(el, groups, { look, lo, hi, turn, pick })
     groups    [{ title, windows }]. With one group and no title, the windows arrange themselves. With titles, each group is a row.
     window    { label, lines, draw(canvas, look), grow, aspect, on }
                 label, lines   text, or a function. lines may be a list
                 grow           how wide it is beside its neighbors, in rows. 1 unless said
                 aspect         the shape it likes, width over height. 1 unless said
                 on             true, or a function: outlined as the chosen one
     look      { yaw, pitch }, changed by dragging between lo and hi. Left out: no turning
     focused(on)  called when one is enlarged, or put back
     pick(i)   called when a window is clicked, instead of enlarging it
   title, label, lines and on are read again by refresh(). */
import { el as make, makeTiles } from "./booth.js";
import { makeZoom } from "./zoom.js";

const read = (v) => (typeof v === "function" ? v() : v);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Calls fn when the page turns light or dark, for pictures that use the page's colors. Returns a function that stops.
function onTheme(fn) {
  const watch = new MutationObserver(fn), media = matchMedia("(prefers-color-scheme: light)");
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  media.addEventListener("change", fn);
  return () => { watch.disconnect(); media.removeEventListener("change", fn); };
}
export function createWindows(el, groups, { look, lo = -0.1, hi = 1.2, turn, pick, focused } = {}) {
  const rows = groups.length > 1 || groups[0].title !== undefined, all = [], box = make("div", { className: `windows${rows ? " rows" : ""}` });
  const bands = groups.map((g) => {
    const title = make("h2"), line = make("div", { className: "line" }), band = make("div", { className: "band" });
    if (g.title !== undefined) band.append(title);
    band.append(line);
    for (const w of g.windows) {
      const canvas = make("canvas"), cap = make("figcaption"), fig = make("figure", { className: "win" }, canvas, cap);
      line.append(fig);
      all.push({ w, canvas, cap, fig });
    }
    box.append(band);
    return { g, title, line, band };
  });
  el.append(box);
  const words = () => {
    for (const b of bands) if (b.g.title !== undefined) b.title.replaceChildren(...[read(b.g.title)].flat());
    for (const { w, cap, fig } of all) {
      const lines = [read(w.lines) ?? []].flat().filter((x) => x || x === 0);
      cap.replaceChildren(...(w.label === undefined ? [] : [make("b", {}, read(w.label))]), ...lines.map((x) => make("span", {}, x)));
      fig.classList.toggle("on", !!read(w.on));
    }
  };
  let big = -1, run = null;
  const zoom = makeZoom();
  function arrange() {
    const n = all.length, W = el.clientWidth, H = el.clientHeight, phone = innerWidth <= 760, gap = 16;
    if (focused && box.classList.contains("focus") !== big >= 0) focused(big >= 0);
    box.classList.toggle("focus", big >= 0);
    all.forEach((x, i) => { x.fig.classList.toggle("main", i === big); x.fig.style.flex = ""; x.canvas.style.height = ""; });
    if (!W || (!H && !phone)) return;
    const capH = Math.max(0, ...all.map((x) => x.cap.offsetHeight));
    if (phone) { box.style.setProperty("--cols", n > 2 ? 2 : 1); for (const x of all) x.canvas.style.height = `${clamp(x.fig.clientWidth / (x.w.aspect || 1), 120, innerHeight * 0.46)}px`; return; }
    if (big >= 0) {
      const strip = Math.min(130, H * 0.18);
      box.style.setProperty("--cols", Math.max(1, n - 1));
      all.forEach((x, i) => { x.canvas.style.height = `${i === big ? Math.max(160, H - capH - strip - 54) : strip}px`; });
      return;
    }
    if (rows) {
      const titles = bands.reduce((s, b) => s + (b.g.title === undefined ? 0 : b.title.offsetHeight + 8), 0);
      const caps = bands.reduce((s, b) => s + Math.max(0, ...[...b.line.querySelectorAll("figcaption")].map((c) => c.offsetHeight)), 0);
      const h = Math.max(90, Math.floor((H - titles - caps - 18 * (bands.length - 1)) / bands.length));
      for (const x of all) { x.fig.style.flex = `${x.w.grow || 1} 1 0`; x.canvas.style.height = `${h}px`; }
      return;
    }
    let cols = n, best = 0;
    for (let c = 1; c <= n; c++) {
      const r = Math.ceil(n / c), w = (W - gap * (c - 1)) / c, h = (H - 20 * (r - 1)) / r - capH;
      const size = h < 80 ? 0 : all.reduce((s, x) => s + Math.min(w / Math.sqrt(x.w.aspect || 1), h * Math.sqrt(x.w.aspect || 1)), 0) / n * (n <= 4 && r > 1 ? 0.85 : 1) * (n / (r * c)) ** 0.35;
      if (size > best) { best = size; cols = c; }
    }
    const r = Math.ceil(n / cols);
    box.style.setProperty("--cols", cols);
    for (const x of all) x.canvas.style.height = `${Math.max(100, Math.floor((H - 20 * (r - 1)) / r - capH))}px`;
  }
  words();
  arrange();
  const at = (e) => all.findIndex((x) => { const r = x.canvas.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
  run = makeTiles(box, all.map((x) => ({ canvas: x.canvas, draw: (c) => x.w.draw(c, look) })), {
    zoom,
    turn: turn || (look && ((dx, dy) => { look.yaw += dx; look.pitch = clamp(look.pitch + dy, lo, hi); })),
    tap(e) {
      const i = at(e);
      if (i < 0) return;
      if (pick) return pick(i);
      if (all.length > 1) { big = i === big ? -1 : i; Object.assign(zoom, makeZoom()); arrange(); }
    },
  });
  if (!pick && all.length > 1) box.addEventListener("keydown", (e) => { if (e.key === "Escape" && big >= 0) { e.preventDefault(); big = -1; arrange(); } });
  const watch = new ResizeObserver(arrange);
  watch.observe(el);
  for (const x of all) watch.observe(x.cap);
  const calm = onTheme(run.schedule);
  return {
    refresh() { words(); arrange(); run.schedule(); },
    draw: run.schedule,
    dispose() { calm(); watch.disconnect(); run.dispose(); box.remove(); },
  };
}

/* A flat picture, such as a texture, that can be zoomed and moved but not turned.
   { label, lines, aspect, draw(context, width, height) } in CSS pixels. */
export function createFlat(el, f) {
  const canvas = make("canvas", { role: "img" }), cap = make("figcaption"), fig = make("figure", { className: "win flat" }, canvas, cap), zoom = makeZoom();
  canvas.dataset.zoom = "";
  el.append(fig);
  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const x = canvas.getContext("2d");
    x.setTransform(dpr * zoom.z, 0, 0, dpr * zoom.z, -(zoom.x - 0.5 / zoom.z) * w * dpr * zoom.z, -(zoom.y - 0.5 / zoom.z) * h * dpr * zoom.z);
    f.draw(x, w, h);
  };
  import("./zoom.js").then(({ zoomGestures }) => zoomGestures(canvas, zoom, { cellAt: () => canvas.getBoundingClientRect(), changed: draw, tap: () => { if (zoom.z === 1) f.tap?.(); }, turn: (dx, dy) => { if (zoom.z === 1) return; const r = canvas.getBoundingClientRect(), k = 100 * Math.sqrt(zoom.z) / zoom.z; zoom.x -= dx * k / r.width; zoom.y -= dy * k / r.height; const half = 0.5 / zoom.z; zoom.x = clamp(zoom.x, half, 1 - half); zoom.y = clamp(zoom.y, half, 1 - half); draw(); } }));
  const watch = new ResizeObserver(draw);
  watch.observe(canvas);
  const calm = onTheme(draw);
  const refresh = () => { const lines = [read(f.lines) ?? []].flat().filter(Boolean); cap.replaceChildren(...(f.label === undefined ? [] : [make("b", {}, read(f.label))]), ...lines.map((x) => make("span", {}, x))); canvas.ariaLabel = [read(f.label), ...lines.filter((x) => typeof x === "string")].join(". "); draw(); };
  refresh();
  return { refresh, fig, canvas, dispose() { calm(); watch.disconnect(); fig.remove(); } };
}
