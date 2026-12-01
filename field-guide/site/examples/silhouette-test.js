/* Silhouette test: twenty items as real 32 pixel silhouettes, scored by how much each differs from every other item. */
import * as THREE from "three";
import { make, mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { makeShot } from "./lib/b04-kit.js";
import { ITEMS, copyOf, loadItem } from "./lib/b14-items.js";
import { STYLE, TAU, canvasOf, chip, deg, key, oncePerFrame, pct, svg } from "./lib/b14-kit.js";
import { ANGLES, SIZE, difference, makeSilhouettes, paint, shapeOf, yawOf } from "./lib/b14-silhouette.js";

const PITCH = { level: 0, above: 0.35, high: 0.8 }, START = 3, OWN = { milk: 9 };      // START: items begin three steps (45 degrees) around, unless OWN says otherwise
const first = (i) => yawOf(OWN[ITEMS[i].id] ?? START);
const ONLY_A = [62, 104, 245], ONLY_B = [222, 106, 20];
const bytes = (c) => new THREE.Color(c).convertLinearToSRGB().toArray().map((v) => Math.round(v * 255));

const shapes = new Map();
async function loadAll() {
  const list = await Promise.all(ITEMS.map((i) => loadItem(i.id)));
  list.forEach((o, i) => { if (!shapes.has(ITEMS[i].id)) shapes.set(ITEMS[i].id, shapeOf(o)); });
  return list;
}

/* All 24 angles of every item at one camera height, and for each the closest silhouette of any other item. */
function study(sil, pitch) {
  const covers = [];
  for (let i = 0; i < ITEMS.length; i++) covers.push(sil.draw(Array.from({ length: ANGLES }, (_, k) => ({ g: shapes.get(ITEMS[i].id), yaw: yawOf(k), pitch }))));
  return {
    pitch, covers,
    closest(cover, self) {
      let best = { d: 2, item: 0, k: 0 };
      covers.forEach((list, i) => { if (i !== self) list.forEach((c, k) => { const d = difference(cover, c); if (d < best.d) best = { d, item: i, k }; }); });
      return best;
    },
    curves: new Array(ITEMS.length).fill(null),
    // Scores of one item at all 24 angles. Worked out once.
    curve(i) { return (this.curves[i] ??= this.covers[i].map((c) => this.closest(c, i).d)); },
    best(i) { const c = this.curve(i); return c.indexOf(Math.max(...c)); },
  };
}

async function body(root, { state }) {
  const models = await loadAll(), booth = makeBooth(), sil = makeSilhouettes(booth.renderer), shot = makeShot(booth);
  const ink = bytes(getComputedStyle(root).color), yaw = ITEMS.map((_, i) => first(i)), studies = new Map();
  let sel = ITEMS.findIndex((i) => i.id === "milk"), s = null, dead = false;
  root.append(el("style", { textContent: STYLE + `
.sil{display:grid;grid-template-columns:minmax(0,390px) minmax(0,1fr);gap:12px;align-items:start}
.sil-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(136px,1fr));gap:6px}
.pt-lesson .sil-cell{display:block;text-align:left;border:2px solid transparent;border-radius:10px;background:var(--g1);padding:5px 6px 6px;min-width:0;min-height:0;color:var(--ink)}
.pt-lesson .sil-cell[aria-pressed=true]{background:var(--g1);color:var(--ink);border-color:var(--blue)}
.sil-cell .p{display:flex;gap:4px;align-items:end;background:var(--card);border-radius:6px;padding:0}
.sil-cell b{display:flex;justify-content:space-between;font-size:14px;line-height:1.3;margin:4px 0 2px;white-space:nowrap}
.sil-cell .m{display:flex;gap:6px;font-size:13px;color:var(--mute);align-items:center}
.sil-cell .l{min-width:0;font-size:13px;color:var(--mute);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sil-top{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.sil-top canvas{width:100%;aspect-ratio:1;height:auto;background:var(--card)}
.sil-top .pix{width:192px;max-width:100%;margin:0 auto}
@media(max-width:900px){.sil{grid-template-columns:minmax(0,1fr)}}` }));

  // The chosen item, on the left
  const model = canvasOf(8), big = canvasOf(SIZE), real = canvasOf(SIZE), near = canvasOf(SIZE), over = canvasOf(SIZE);
  for (const c of [big, near, over, real]) c.classList.add("pix");
  model.style.cursor = "grab";
  const capA = el("div", { className: "cap" }), capB = el("div", { className: "cap" }), capC = el("div", { className: "cap" }), capD = el("div", { className: "cap" });
  const spot = el("div", {}, model, capA), realBox = el("div", { style: "position:absolute;right:6px;top:6px;background:var(--g1);border-radius:6px;padding:4px;font-size:11px;line-height:1;color:var(--mute);text-align:center" }, real);
  real.style.cssText = `width:${SIZE}px;height:${SIZE}px;background:var(--card);margin:0 auto`;
  const graph = el("div"), bestButton = el("button", { type: "button", textContent: "Turn to its best angle" }), verdict = el("p", { className: "note" });
  const left = el("div", { style: "display:grid;gap:6px;min-width:0" },
    el("div", { className: "sil-top" },
      el("div", { className: "tile" }, spot), el("div", { className: "tile" }, big, realBox, capB),
      el("div", { className: "tile" }, near, capC), el("div", { className: "tile" }, over, capD)),
    el("div", { className: "tile", style: "padding:8px" }, verdict, graph, bestButton));

  // Everything, on the right
  const cells = ITEMS.map((it, i) => {
    const a = canvasOf(SIZE), b = canvasOf(SIZE), score = el("span"), name = el("b", {}, el("span", { textContent: it.name }), score), mark = el("span"), like = el("div", { className: "l" });
    a.classList.add("pix"); b.classList.add("pix");
    a.style.cssText = `width:${SIZE * 3}px;height:${SIZE * 3}px;max-width:calc(100% - 36px);aspect-ratio:1;height:auto`; b.style.cssText = `width:${SIZE}px;height:${SIZE}px;flex:none`;
    const button = el("button", { type: "button", className: "sil-cell" }, el("div", { className: "p" }, a, b), name, el("div", { className: "m" }, mark, like));
    button.addEventListener("click", () => { sel = i; showItem(); refresh(); });
    return { a, b, score, mark, like, button };
  });
  const total = el("p", { className: "note" });
  const wrap = el("div", { className: "b14 sil" }, left, el("div", { style: "display:grid;gap:8px;min-width:0" }, total, el("div", { className: "sil-grid" }, ...cells.map((c) => c.button))));
  root.append(wrap);

  const passes = (d) => Math.round(d * 100) >= state.need;        // whole percents, as shown
  const score = (i) => { const cover = sil.draw([{ g: shapes.get(ITEMS[i].id), yaw: yaw[i], pitch: s.pitch }])[0]; return { cover, ...s.closest(cover, i) }; };
  const now = new Array(ITEMS.length);
  const showItem = () => shot.show(copyOf(models[sel]));
  const tiles = makeTiles(spot, [{ canvas: model, draw: (c) => shot.draw(c, { yaw: yaw[sel], pitch: s.pitch }) }], { label: "The chosen model. Drag sideways, or use the arrow keys, to turn it.", turn(dx) { yaw[sel] += dx; now[sel] = score(sel); queue(); } });

  function drawCell(i) {
    const c = cells[i], n = now[i], ok = passes(n.d);
    paint(c.a, n.cover, ink); paint(c.b, n.cover, ink);
    c.mark.replaceChildren(chip(ok)); c.score.textContent = pct(n.d); c.like.textContent = `like ${ITEMS[n.item].name.toLowerCase()}`; c.like.title = c.like.textContent;
    c.button.setAttribute("aria-pressed", i === sel);
  }
  function drawGraph() {
    const W = 400, H = 104, L = 30, B = 18, curve = s.curve(sel), need = state.need / 100, top = Math.max(0.5, ...curve, need) * 1.05;
    const x = (k) => L + (k / ANGLES) * (W - L - 6), y = (v) => 6 + (1 - v / top) * (H - B - 6), at = (deg(yaw[sel]) / 360) * ANGLES;
    const line = [...curve, curve[0]].map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(" "), best = s.best(sel), text = (px, py, t, more = "") => `<text x="${px}" y="${py}" font-size="12" fill="var(--mute)" ${more}>${t}</text>`;
    graph.replaceChildren(svg(W, H, `<line x1="${L}" x2="${W - 6}" y1="${y(need)}" y2="${y(need)}" stroke="var(--ink)" stroke-dasharray="5 4"/>
      ${text(L - 4, y(need) + 4, pct(need), 'text-anchor="end"')}${[0, 90, 180, 270, 360].map((d) => text(x(d / 15), H - 4, `${d}°`, `text-anchor="${d === 360 ? "end" : d ? "middle" : "start"}"`)).join("")}
      <polyline points="${line}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="${x(best)}" cy="${y(curve[best])}" r="5" fill="none" stroke="var(--blue)" stroke-width="2"/>
      <line x1="${x(at)}" x2="${x(at)}" y1="4" y2="${H - B}" stroke="var(--ink)"/><circle cx="${x(at)}" cy="${y(now[sel].d)}" r="5" fill="var(--ink)"/>`, `Difference at every angle. Best at ${best * 15} degrees, ${pct(curve[best])}.`));
  }
  function refresh() {
    cells.forEach((_, i) => drawCell(i));
    const n = now[sel], it = ITEMS[sel], other = ITEMS[n.item], match = s.covers[n.item][n.k], ok = passes(n.d);
    paint(big, n.cover, ink); paint(real, n.cover, ink); paint(near, match, ink);
    const x = over.getContext("2d"), img = x.createImageData(SIZE, SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const a = n.cover[i], b = match[i], both = Math.min(a, b), da = a - both, db = b - both, sum = both + da + db || 1;
      img.data.set([0, 1, 2].map((k) => (128 * both + ONLY_A[k] * da + ONLY_B[k] * db) / sum).concat(Math.min(255, sum)), i * 4);
    }
    x.putImageData(img, 0, 0);
    capA.replaceChildren(el("b", { textContent: it.name }), `Turned ${deg(yaw[sel])}°. Drag to turn`);
    capB.replaceChildren(el("b", { textContent: `${SIZE} px, enlarged` }), "True size in the corner");
    capC.replaceChildren(el("b", { textContent: `Closest: ${other.name}` }), `Turned ${n.k * 15}°`);
    capD.replaceChildren(el("b", { textContent: `${pct(n.d)} differs` }), key(`rgb(${ONLY_A})`, "only this"), key(`rgb(${ONLY_B})`, "only the other"));
    verdict.replaceChildren(chip(ok), ` ${it.name}: ${pct(n.d)} at this angle, ${pct(s.curve(sel)[s.best(sel)])} at its best (${s.best(sel) * 15}°). It needs ${state.need}%.`);
    drawGraph();
    const passed = now.filter((q) => passes(q.d)).length, can = ITEMS.filter((_, i) => passes(Math.max(...s.curve(i)))).length;
    total.innerHTML = `<strong>${passed} of ${ITEMS.length} pass</strong> at the angles shown. ${can} pass at their best angle. An item's score is the share of pixels that differ from the closest silhouette of any other item here, over ${ANGLES} angles at this camera height. Pixels that neither covers don't count.`;
    tiles.schedule();
  }
  const queue = oncePerFrame(() => { if (!dead) refresh(); });
  const setPitch = (p) => { if (!studies.has(p)) studies.set(p, study(sil, PITCH[p])); s = studies.get(p); ITEMS.forEach((_, i) => { now[i] = score(i); }); };
  const toBest = (i) => { yaw[i] = yawOf(s.best(i)); now[i] = score(i); };
  bestButton.addEventListener("click", () => { toBest(sel); queue(); });
  setPitch(state.pitch);
  showItem();
  refresh();
  return {
    update(_, k) {
      if (k === "pitch") setPitch(state.pitch);
      if (k === "best") ITEMS.forEach((_, i) => toBest(i));
      if (k === "reset") ITEMS.forEach((_, i) => { yaw[i] = first(i); now[i] = score(i); });
      queue();
    },
    dispose() { dead = true; queue.stop(); tiles.dispose(); shot.free(); sil.free(); for (const g of shapes.values()) g.dispose(); booth.free(); },
  };
}

const lesson = {
  id: "silhouette-test",
  title: "Silhouette test",
  intro: `Twenty items as ${SIZE} pixel silhouettes, enlarged beside their true size. Each is scored by how much it differs from the closest other item, and passes or fails. Pick one to turn it.`,
  look: "Cover the names: which can you recognize? Turn one that fails until it passes. Is the passing angle one a player would see? Do you agree with each pass and fail? The score measures how different an outline is from the other 19 here, not whether a person would recognize it, and every outline is scaled to fill its square, so real size can't help.",
  controls: [
    { key: "need", label: "Difference needed to pass", type: "range", min: 4, max: 40, step: 1, value: 18, format: (v) => `${v}%` },
    { key: "pitch", label: "Camera height", type: "choice", value: "above", options: [["level", "Level"], ["above", "20° above"], ["high", "46° above"]] },
    { key: "best", label: "Turn all to their best angle", type: "action" },
    { key: "reset", label: "Turn all back", type: "action" },
  ],
  body,
};

async function picture() {
  await loadAll();
  const booth = makeBooth(), sil = makeSilhouettes(booth.renderer), out = canvasOf(640, 400), x = out.getContext("2d"), small = canvasOf(SIZE), ids = ["can", "beans", "jar", "sprayer", "wine", "chair", "tv", "shoe"];
  x.fillStyle = "#f4f4f0"; x.fillRect(0, 0, 640, 400); x.imageSmoothingEnabled = false;
  ids.forEach((id, i) => { paint(small, sil.draw([{ g: shapes.get(id), yaw: yawOf(START), pitch: 0.35 }])[0], [20, 20, 20]); x.drawImage(small, (i % 4) * 160 + 16, Math.floor(i / 4) * 170 + 26, 128, 128); x.drawImage(small, (i % 4) * 160 + 124, Math.floor(i / 4) * 170 + 8); });
  const url = out.toDataURL();
  sil.free(); booth.free();
  return url;
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
