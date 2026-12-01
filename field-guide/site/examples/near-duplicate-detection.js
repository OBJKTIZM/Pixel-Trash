/* Near-duplicate detection: how alike every pair of real models is, from shape, size and color, with a threshold that flags pairs. */
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { canvas, makeView, tile, turner } from "./lib/b08-kit.js";
import { MODELS, frame, num, onPhone, readGlb } from "./lib/b13-glb.js";
import { BINS, POINTS, PAIRS, compare, describe, total } from "./lib/b13-alike.js";
import { STYLE, chip, freeScene, points, sceneOf, svg } from "./lib/b13-view.js";

// The answer key: pairs that are one item with a different label. Everything else is a different item.
const FAMILY = { aerosol: "a", aerosol2: "a", aerosol3: "a", aerosol4: "a", aerosol5: "a", packet: "p", packet2: "p" };
const same = (a, b) => !!FAMILY[a] && FAMILY[a] === FAMILY[b];
const START = { share: 0.3, cut: 0.75 }, ROWS = 18, SMALL = 96;
let kept = null;
const pics = new Map();
// Descriptors are worked out once per visit.
const load = () => (kept ??= (async () => {
  const list = await Promise.all(MODELS.map(async (m) => ({ ...m, ...(await describe(await readGlb(m.url))) })));
  const pairs = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) pairs.push({ i, j, parts: compare(list[i], list[j]), same: same(list[i].id, list[j].id) });
  return { list, pairs };
})().catch((e) => { kept = null; throw e; }));

const CSS = `${STYLE}
.b13-dup .b8-tiles{--n:2;--h:clamp(220px,44vh,510px);--hm:170px}
.b13-dup .part{display:grid;grid-template-columns:58px minmax(0,1fr) 40px;gap:8px;align-items:center;font-size:13px;margin:5px 0;color:var(--mute)}
.b13-dup .part>span:last-child{text-align:right;color:var(--ink);font-weight:400;font-variant-numeric:tabular-nums}
.b13-dup .track{position:relative;height:12px;border-radius:4px;background:var(--g2)}.b13-dup .track i{position:absolute;inset:0 auto 0 0;border-radius:4px;background:var(--blue)}
.b13-dup .track b{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink)}
.b13-dup .rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:6px;grid-auto-flow:row}
.pt-lesson .b13-dup .rows button{display:grid;grid-template-columns:44px 44px minmax(0,1fr) auto;gap:8px;align-items:center;text-align:left;border-radius:10px;padding:5px 10px 5px 6px;background:var(--card);font-size:13px}
.pt-lesson .b13-dup .rows button[aria-pressed=true]{background:var(--card);color:var(--ink);border-color:var(--blue);outline:2px solid var(--blue);outline-offset:-2px}
.pt-lesson .b13-dup .rows button.under{opacity:.78}
.b13-dup .rows canvas{display:block;width:44px;height:44px;border-radius:6px}
.b13-dup .rows span.n{line-height:1.3}.b13-dup .rows span.s{text-align:right;line-height:1.5}.b13-dup .rows span.s b{display:block;font-size:15px;font-variant-numeric:tabular-nums}
.b13-dup .pick{display:flex;flex-wrap:wrap;gap:10px}.b13-dup .pick label{font-size:13px;color:var(--mute);flex:1 1 120px}
.b13-dup select{display:block;width:100%;font:16px "IBM Plex Sans",sans-serif;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:5px 8px;min-height:36px}`;

const lesson = {
  id: "near-duplicate-detection",
  title: "Near-duplicate detection",
  intro: `${MODELS.length} real models, and how alike each pair is. The score is computed here from three things: shape, size and color. Pairs above the threshold are flagged.`,
  look: "Move the threshold. Where does it catch every label variant, and what else does it catch there? Open the jam jar and the coffee cup: what do the numbers see that you don't, and the other way round? Turn color up, then down: which mistakes go away, and which new ones come? Pick the drinks can and the crushed can: should that pair be flagged? The right answers are my own key: a pair counts as the same item only if it is one item with a different label.",
  controls: [
    { key: "cut", label: "Flag from", type: "range", min: 0.4, max: 1, step: 0.01, value: START.cut, format: (v) => v.toFixed(2) },
    { key: "share", label: "Color's share of the score", type: "range", min: 0, max: 1, step: 0.05, value: START.share, format: (v) => `${Math.round(v * 100)}%` },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b13 b13-dup" }), wait = el("p", { className: "pt-status", textContent: `Reading ${MODELS.length} models.` });
    root.append(el("style", { textContent: CSS }), wrap);
    wrap.append(wait);
    await frame();
    const { list, pairs } = await load();
    if (!wrap.isConnected) return {};
    const booth = makeBooth(), look = { yaw: 0.5, pitch: 0.28 };
    let dead = false;
    const copy = (i) => { const c = canvas(SMALL); c.dataset.model = i; if (pics.has(i)) c.getContext("2d").drawImage(pics.get(i), 0, 0); else missing.add(i); return c; };
    const missing = new Set();
    let drawing = false;
    // Small pictures are taken one at a time, after the page is up, and kept for the next visit.
    async function takePics() {
      if (drawing) return;
      drawing = true;
      try {
        for (const i of missing) {
          missing.delete(i);
          const object = await sceneOf(list[i].url);
          if (dead) return freeScene(object);
          const v = makeView(booth, object, { pad: 1.02, floor: null, patch: false }), c = canvas(SMALL);
          v.draw(c, { yaw: 0.5, pitch: 0.28 }); v.free(); pics.set(i, c);
          for (const t of wrap.querySelectorAll(`canvas[data-model="${i}"]`)) t.getContext("2d").drawImage(c, 0, 0);
          await frame();
          if (dead) return;
        }
      } finally { drawing = false; if (missing.size && !dead) takePics(); }
    }

    const tiles = [tile(""), tile("")], row = el("div", { className: "b8-tiles" }, ...tiles.map((t) => t.fig)), views = [null, null], shown = [-1, -1];
    const detail = el("div", { className: "pt-card" }), plot = el("div", { className: "pt-card" }), rows = el("div", { className: "rows" }), listCard = el("div", { className: "pt-card" }, el("h3", { textContent: `The ${ROWS} pairs with the highest scores` }), rows);
    const pickers = [0, 1].map((k) => { const s = el("select", { ariaLabel: k ? "Second item" : "First item" }, ...list.map((m, i) => el("option", { value: i, textContent: m.name }))); s.addEventListener("change", () => { const [a, b] = pickers.map((p) => Number(p.value)); if (a !== b) choose(a, b); }); return s; });
    const pick = el("div", { className: "pick" }, el("label", {}, "Compare", pickers[0]), el("label", {}, "with", pickers[1]));
    const side = el("div", { className: "b8-side", style: "--cols:minmax(0,1.25fr) minmax(0,1fr)" }, el("div", { style: "display:grid;gap:8px;min-width:0" }, pick, row), detail);
    wrap.replaceChildren(side, plot, listCard);

    const run = makeTiles(row, tiles.map((t, k) => ({ canvas: t.canvas, draw: (c) => views[k]?.draw(c, look) })), { turn: turner(look) });
    let at = null;
    const key = (i, j) => pairs.find((p) => (p.i === i && p.j === j) || (p.i === j && p.j === i));
    const verdict = (p, s) => (s >= state.cut ? (p.same ? ["ok", "Flagged, right"] : ["no", "Flagged, wrong"]) : p.same ? ["no", "Missed"] : ["off", "Left alone"]);

    async function choose(i, j) {
      const p = key(i, j);
      if (!p) return;
      at = p;
      [p.i, p.j].forEach((id, k) => { pickers[k].value = id; });
      draw();
      for (const [k, id] of [p.i, p.j].entries()) {
        if (shown[k] === id) continue;
        shown[k] = id;
        const object = await sceneOf(list[id].url);
        if (dead || shown[k] !== id) return freeScene(object);
        views[k]?.free();
        views[k] = makeView(booth, object, { pad: 1.02 });
        tiles[k].title.textContent = list[id].name;
        tiles[k].say(list[id].size.map((v) => (v * 100).toFixed(1)).join(" × ") + " cm");
      }
      run.schedule();
    }
    const bar = (name, v, mark) => el("div", { className: "part" }, el("span", { textContent: name }), el("div", { className: "track" }, el("i", { style: `width:${v * 100}%` }), ...(mark === undefined ? [] : [el("b", { style: `left:calc(${mark * 100}% - 1px)` })])), el("span", { textContent: v.toFixed(2) }));
    function draw() {
      const s = total(at.parts, state.share), [cls, text] = verdict(at, s), a = list[at.i], b = list[at.j], W = 360, H = 120, top = Math.max(...a.shape, ...b.shape);
      const line = (h) => points([...h].map((v, i) => [8 + ((W - 16) * (i + 0.5)) / BINS, 96 - (v / top) * 84]));
      detail.replaceChildren(
        el("h3", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap" }, `Score ${s.toFixed(2)}`, chip(cls, text)),
        bar("Shape", at.parts.shape), bar("Size", at.parts.size), bar("Color", at.parts.color), bar("Score", s, state.cut),
        el("p", { className: "fine", textContent: `Score = shape × size × ${Math.round((1 - state.share) * 100)}% + color × ${Math.round(state.share * 100)}%. The mark is the threshold. Key: ${at.same ? "same item, other label" : "different items"}.` }),
        svg(W, H, `<line x1="8" x2="${W - 8}" y1="96" y2="96" stroke="var(--line)"/><polyline points="${line(a.shape)}" fill="none" stroke="var(--blue)" stroke-width="2.5"/><polyline points="${line(b.shape)}" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="5 4"/><text x="8" y="114">near</text><text x="${W / 2}" y="114" text-anchor="middle">distance between two surface points</text><text x="${W - 8}" y="114" text-anchor="end">far</text>`, "Shape histograms of both items"),
        el("p", { className: "fine", textContent: `Blue: ${a.name}. Dashed: ${b.name}. The shape number is how much the two curves overlap.` }));
    }
    function plotAll(scored) {
      const W = onPhone() ? 340 : 1100, H = onPhone() ? 150 : 170, L = 6, n = onPhone() ? 34 : 68, stack = new Map();
      let dots = "";
      const r = onPhone() ? 2.4 : 4, x = (s) => L + ((W - 2 * L) * Math.max(0, s));
      for (const { p, s } of [...scored].sort((q, t) => t.p.same - q.p.same)) {
        const k = Math.min(n - 1, Math.floor(s * n)), h = stack.get(k) || 0;
        stack.set(k, h + 1);
        const step = Math.min(2 * r + 0.6, 118 / Math.max(1, most(scored, n)));
        dots += `<circle cx="${(x((k + 0.5) / n)).toFixed(1)}" cy="${(H - 26 - r - h * step).toFixed(1)}" r="${r}" fill="${p.same ? "var(--blue)" : "var(--mute)"}" ${p.same ? "" : 'opacity=".45"'}/>`;
      }
      const c = x(state.cut);
      const ok = scored.filter(({ p, s }) => p.same && s >= state.cut).length, bad = scored.filter(({ p, s }) => !p.same && s >= state.cut).length, all = scored.filter(({ p }) => p.same).length;
      plot.replaceChildren(
        el("h3", { textContent: `${num(pairs.length)} pairs, ${ok + bad} flagged` }),
        el("p", { className: "fine", style: "margin:0 0 4px" }, chip("ok", `${ok} of ${all} label variants caught`), " ", chip(bad ? "no" : "off", `${bad} flagged by mistake`)),
        svg(W, H, `<rect x="${c}" y="0" width="${W - L - c}" height="${H - 26}" fill="var(--blue)" opacity=".09"/><line x1="${L}" x2="${W - L}" y1="${H - 26}" y2="${H - 26}" stroke="var(--line)"/>${dots}<line x1="${c}" x2="${c}" y1="0" y2="${H - 22}" stroke="var(--ink)" stroke-width="2"/>${[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => `<text x="${x(v)}" y="${H - 6}" text-anchor="${v === 0 ? "start" : v === 1 ? "end" : "middle"}">${v.toFixed(1)}</text>`).join("")}`, "Every pair by score, with the threshold"),
        el("p", { className: "fine" }, el("i", { className: "b8-key", style: "background:var(--blue)" }), "same item, other label ", el("i", { className: "b8-key", style: "background:var(--mute);opacity:.6;margin-left:10px" }), "different items. One dot for each pair, by score."));
    }
    const most = (scored, n) => { const c = new Map(); for (const { s } of scored) { const k = Math.min(n - 1, Math.floor(s * n)); c.set(k, (c.get(k) || 0) + 1); } return Math.max(...c.values()); };
    function apply() {
      const scored = pairs.map((p) => ({ p, s: total(p.parts, state.share) })).sort((a, b) => b.s - a.s);
      plotAll(scored);
      rows.replaceChildren(...scored.slice(0, ROWS).map(({ p, s }) => {
        const b = el("button", { type: "button", className: s >= state.cut ? "" : "under" }, copy(p.i), copy(p.j), el("span", { className: "n", textContent: `${list[p.i].name}, ${list[p.j].name.toLowerCase()}` }), el("span", { className: "s" }, el("b", { textContent: s.toFixed(2) }), chip(...verdict(p, s))));
        b.setAttribute("aria-pressed", p === at);
        b.addEventListener("click", () => { choose(p.i, p.j); for (const o of rows.children) o.setAttribute("aria-pressed", o === b); });
        return b;
      }));
      draw();
      takePics();
    }
    at = key(list.findIndex((m) => m.id === "jar"), list.findIndex((m) => m.id === "cup"));
    apply();
    choose(at.i, at.j);
    wrap.append(el("p", { className: "fine", textContent: `Shape: ${num(PAIRS)} distances between ${num(POINTS)} points spread over the surface by area, divided by their mean. Size: the bounding box sides, longest first, worst ratio. Color: base color at those points, as a histogram in OKLab. The points are random but seeded. Neither shape nor color knows where on the model something is.` }));
    return {
      update: apply,
      dispose() { dead = true; run.dispose(); for (const v of views) v?.free(); booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const booth = makeBooth(), out = canvas(640, 400), x = out.getContext("2d");
  const four = ["aerosol", "aerosol4", "jar", "cup"].map((id) => MODELS.find((m) => m.id === id));
  const d = await Promise.all(four.map(async (m) => describe(await readGlb(m.url))));
  for (const [i, m] of four.entries()) {
    const v = makeView(booth, await sceneOf(m.url), { pad: 1.05 }), c = canvas(160, 270);
    v.draw(c, { yaw: 0.5, pitch: 0.25 }); v.free();
    x.drawImage(c, i * 160, 130);
  }
  booth.free();
  x.fillStyle = "#16181a"; x.fillRect(0, 0, 640, 130);
  x.fillStyle = "#3a3d40"; x.fillRect(319, 0, 3, 400);
  x.textAlign = "center";
  [[0, 1, "label variants"], [2, 3, "different items"]].forEach(([a, b, t], k) => {
    const s = total(compare(d[a], d[b]), START.share);
    x.fillStyle = "#fff"; x.font = "700 62px Archivo, sans-serif"; x.fillText(s.toFixed(2), 160 + k * 320, 70);
    x.font = "600 26px 'IBM Plex Sans', sans-serif"; x.fillStyle = k ? "#ffb09c" : "#8fe0b4"; x.fillText(t, 160 + k * 320, 112);
  });
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
