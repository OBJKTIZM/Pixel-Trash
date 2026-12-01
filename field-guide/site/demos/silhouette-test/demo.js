/* Silhouette test: twenty items as real 32 pixel silhouettes, scored by how much each differs from every other item. */
import { el, makeBooth } from "../../app/booth.js";
import { makeShot } from "../../examples/lib/b04-kit.js";
import { ITEMS, copyOf, loadItem } from "../../examples/lib/b14-items.js";
import { TAU, canvasOf, deg, pct } from "../../examples/lib/b14-kit.js";
import { ANGLES, SIZE, difference, makeSilhouettes, paint, shapeOf, yawOf } from "../../examples/lib/b14-silhouette.js";

const PITCH = { level: 0, above: 0.35, high: 0.8 }, START = 3, OWN = { milk: 9 };      // START: items begin three steps (45 degrees) around, unless OWN says otherwise
const first = (i) => yawOf(OWN[ITEMS[i].id] ?? START);
const ONLY_A = [62, 104, 245], ONLY_B = [222, 106, 20], TOP = 5;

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

/* ---------- Pictures ---------- */
const color = (canvas, name) => { canvas.style.color = `var(--${name})`; const c = getComputedStyle(canvas).color; canvas.style.color = ""; return c; };
const probe = canvasOf(1);
function ink(canvas) {
  const x = probe.getContext("2d", { willReadFrequently: true });
  x.fillStyle = color(canvas, "ink"); x.fillRect(0, 0, 1, 1);
  return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
}
const small = canvasOf(SIZE), eight = canvasOf(SIZE * 8);
// Puts the 32 pixel picture in `small` onto a window, with hard pixel edges at any size.
function put(x, px, py, s) {
  const e = eight.getContext("2d");
  e.imageSmoothingEnabled = false;
  e.clearRect(0, 0, eight.width, eight.width); e.drawImage(small, 0, 0, eight.width, eight.width);
  x.imageSmoothingEnabled = s % SIZE !== 0; x.imageSmoothingQuality = "high";
  x.drawImage(s % SIZE ? eight : small, px, py, s, s);
}
const scaleOf = (canvas) => canvas.width / canvas.clientWidth || 1;
function clear(canvas) { const x = canvas.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); return x; }
// One silhouette, as large as it goes, with its true size in the corner if asked.
function drawOne(canvas, corner) {
  const x = clear(canvas), { width: w, height: h } = canvas, k = scaleOf(canvas), s = Math.max(SIZE, Math.floor(Math.min(w, h) / SIZE) * SIZE);
  put(x, Math.round((w - s) / 2), Math.round((h - s) / 2), s);
  if (corner) put(x, w - Math.round(SIZE * k) - 4 * k, 4 * k, Math.round(SIZE * k));
}
// One of the twenty: enlarged, and at its true size under or beside it.
function drawItem(canvas) {
  const x = clear(canvas), { width: w, height: h } = canvas, k = scaleOf(canvas), t = Math.round(SIZE * k), gap = Math.round(6 * k), under = h > w;
  const s = Math.round(under ? Math.min(w, h - t - gap) : Math.min(h, w - t - gap)), px = Math.round((w - (under ? s : s + gap + t)) / 2), py = Math.round((h - (under ? s + gap + t : s)) / 2);
  put(x, px, py, s);
  if (under) put(x, Math.round((w - t) / 2), py + s + gap, t); else put(x, px + s + gap, py + s - t, t);
}
// Pixels in only one of two silhouettes, in color.
function paintDifference(a, b) {
  const x = small.getContext("2d"), img = x.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const both = Math.min(a[i], b[i]), da = a[i] - both, db = b[i] - both, sum = both + da + db || 1;
    img.data.set([0, 1, 2].map((k) => (128 * both + ONLY_A[k] * da + ONLY_B[k] * db) / sum).concat(Math.min(255, sum)), i * 4);
  }
  x.putImageData(img, 0, 0);
}
// The chosen item's difference at every angle, the line it has to reach, and where it is turned now.
function drawGraph(canvas, { curve, best, need, yaw, now }) {
  const x2 = clear(canvas), k = scaleOf(canvas), W = canvas.clientWidth, H = canvas.clientHeight, L = 40, R = 14, T = 14, B = 26, top = Math.max(0.5, ...curve, need) * 1.05;
  const x = (a) => L + (a / ANGLES) * (W - L - R), y = (v) => T + (1 - v / top) * (H - T - B), c = { ink: color(canvas, "ink"), mute: color(canvas, "faint"), blue: color(canvas, "blue") };
  x2.setTransform(k, 0, 0, k, 0, 0);
  x2.font = `12px ${getComputedStyle(canvas).fontFamily}`; x2.textBaseline = "middle"; x2.fillStyle = c.mute;
  x2.textAlign = "right"; x2.fillText(pct(need), L - 6, y(need));
  [0, 90, 180, 270, 360].forEach((d, i) => { if (W < 280 && i % 2) return; x2.textAlign = d === 360 ? "right" : d ? "center" : "left"; x2.fillText(`${d}°`, x(d / 15), H - 11); });
  x2.lineWidth = 1; x2.strokeStyle = c.ink; x2.setLineDash([5, 4]);
  x2.beginPath(); x2.moveTo(L, y(need)); x2.lineTo(W - R, y(need)); x2.stroke(); x2.setLineDash([]);
  x2.strokeStyle = c.blue; x2.lineWidth = 2.5; x2.lineJoin = "round";
  x2.beginPath(); [...curve, curve[0]].forEach((v, i) => x2.lineTo(x(i), y(v))); x2.stroke();
  x2.lineWidth = 2; x2.beginPath(); x2.arc(x(best), y(curve[best]), 5, 0, TAU); x2.stroke();
  const at = x((deg(yaw) / 360) * ANGLES);
  x2.strokeStyle = x2.fillStyle = c.ink; x2.lineWidth = 1;
  x2.beginPath(); x2.moveTo(at, 4); x2.lineTo(at, H - B); x2.stroke();
  x2.beginPath(); x2.arc(at, y(now), 4.5, 0, TAU); x2.fill();
  x2.setTransform(1, 0, 0, 1, 0, 0);
}
const key = (c, text) => el("span", {}, el("i", { style: `display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;background:rgb(${c})` }), text);
const verdict = (ok) => el("span", { className: `state ${ok ? "ok" : "no"}`, textContent: ok ? "pass" : "fail" });

export default {
  title: "Silhouette test",
  intro: `Twenty items as ${SIZE} pixel silhouettes, enlarged beside their true size. Each is scored by how much it differs from the closest other item, and passes or fails. Click one, then drag to turn it.`,
  about: "An item that can't be told apart by its outline will be hard to recognize from far away. This test scores each outline by how much it differs from the closest other item. The angle matters: some items that fail from one side pass from another.",
  notes: `An item's score is the share of pixels that differ from the closest silhouette of any other item here, over ${ANGLES} angles at this camera height. Pixels that neither covers don't count. The score measures how different an outline is from the other 19 here, not whether a person would recognize it, and every outline is scaled to fill its square, so real size can't help.`,
  tools: [
    { key: "need", label: "Difference needed to pass", type: "slider", min: 4, max: 40, step: 1, value: 18, format: (v) => `${v}%` },
    { key: "pitch", label: "Camera height", type: "choice", value: "above", options: [["level", "Level"], ["above", "20° above"], ["high", "46° above"]] },
    { key: "turn", label: "Turn the chosen item", type: "slider", min: 0, max: 359, step: 1, value: deg(first(ITEMS.findIndex((i) => i.id === "milk"))), format: (v) => `${v}°` },
    { key: "one", label: "Turn it to its best angle", type: "action" },
    { key: "best", label: "Turn all to their best angle", type: "action" },
    { key: "reset", label: "Turn all back", type: "action" },
  ],
  async start(state, kit) {
    const models = await loadAll(), booth = makeBooth(), sil = makeSilhouettes(booth.renderer), shot = makeShot(booth);
    const yaw = ITEMS.map((_, i) => first(i)), studies = new Map(), now = new Array(ITEMS.length);
    let sel = ITEMS.findIndex((i) => i.id === "milk"), s = null;
    const passes = (d) => Math.round(d * 100) >= state.need;        // whole percents, as shown
    const score = (i) => { const cover = sil.draw([{ g: shapes.get(ITEMS[i].id), yaw: yaw[i], pitch: s.pitch }])[0]; return { cover, ...s.closest(cover, i) }; };
    const setPitch = (p) => { if (!studies.has(p)) studies.set(p, study(sil, PITCH[p])); s = studies.get(p); ITEMS.forEach((_, i) => { now[i] = score(i); }); };
    const toBest = (i) => { yaw[i] = yawOf(s.best(i)); now[i] = score(i); };
    const tell = () => kit.set({ turn: deg(yaw[sel]) });
    const showItem = () => shot.show(copyOf(models[sel]));
    const match = () => s.covers[now[sel].item][now[sel].k], bestOf = (i) => s.curve(i)[s.best(i)];
    const roomy = () => innerWidth <= 760 || innerWidth >= 1700;      // the windows are wide enough for one more line
    const items = ITEMS.map((it, i) => ({
      label: it.name, lines: () => [el("span", {}, `${pct(now[i].d)} `, el("em", { className: passes(now[i].d) ? "ok" : "no", style: "font-style:normal" }, passes(now[i].d) ? "pass" : "fail")), roomy() ? `like ${ITEMS[now[i].item].name.toLowerCase()}` : ""],
      on: () => i === sel, draw: (c) => { paint(small, now[i].cover, ink(c)); drawItem(c); },
    }));
    setPitch(state.pitch);
    showItem();
    return {
      turn(dx) { yaw[sel] += dx; now[sel] = score(sel); tell(); kit.refresh(); },
      pick(i) { if (i < TOP) return; sel = i - TOP; showItem(); tell(); kit.refresh(); },
      groups: [
        { title: () => [`${ITEMS[sel].name}: ${pct(now[sel].d)} at this angle, ${pct(bestOf(sel))} at its best (${s.best(sel) * 15}°). It needs ${state.need}%.`, verdict(passes(now[sel].d))], windows: [
          { label: () => ITEMS[sel].name, lines: () => `Turned ${deg(yaw[sel])}°. Drag to turn`, draw: (c) => shot.draw(c, { yaw: yaw[sel], pitch: s.pitch }) },
          { label: `${SIZE} px, enlarged`, lines: "True size in the corner", draw: (c) => { paint(small, now[sel].cover, ink(c)); drawOne(c, true); } },
          { label: () => `Closest: ${ITEMS[now[sel].item].name}`, lines: () => `Turned ${now[sel].k * 15}°`, draw: (c) => { paint(small, match(), ink(c)); drawOne(c); } },
          { label: () => `${pct(now[sel].d)} differs`, lines: () => [key(ONLY_A, "only this"), key(ONLY_B, "only the other")], draw: (c) => { paintDifference(now[sel].cover, match()); drawOne(c); } },
          { label: "Difference at every angle", lines: "Ring: best. Dot: now", grow: 1.3, draw: (c) => drawGraph(c, { curve: s.curve(sel), best: s.best(sel), need: state.need / 100, yaw: yaw[sel], now: now[sel].d }) },
        ] },
        { title: () => `${now.filter((q) => passes(q.d)).length} of ${ITEMS.length} pass at the angles shown. ${ITEMS.filter((_, i) => passes(bestOf(i))).length} pass at their best angle.`, windows: items.slice(0, 10) },
        { windows: items.slice(10) },
      ],
      update(k) {
        if (k === "pitch") setPitch(state.pitch);
        if (k === "turn") { yaw[sel] = (state.turn / 360) * TAU; now[sel] = score(sel); }
        if (k === "one") toBest(sel);
        if (k === "best") ITEMS.forEach((_, i) => toBest(i));
        if (k === "reset") ITEMS.forEach((_, i) => { yaw[i] = first(i); now[i] = score(i); });
        if (k === "one" || k === "best" || k === "reset") tell();
      },
    };
  },
};
