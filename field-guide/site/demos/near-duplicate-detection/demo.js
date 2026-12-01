/* Near-duplicate detection: how alike every pair of real models is, from shape, size and color, with a threshold that flags pairs. */
import { makeBooth } from "../../app/booth.js";
import { makeView } from "../../examples/lib/b08-kit.js";
import { MODELS, num, readGlb } from "../../examples/lib/b13-glb.js";
import { BINS, POINTS, PAIRS, compare, describe, total } from "../../examples/lib/b13-alike.js";
import { freeScene, sceneOf } from "../../examples/lib/b13-view.js";

// The answer key: pairs that are one item with a different label. Everything else is a different item.
const FAMILY = { aerosol: "a", aerosol2: "a", aerosol3: "a", aerosol4: "a", aerosol5: "a", packet: "p", packet2: "p" };
const same = (a, b) => !!FAMILY[a] && FAMILY[a] === FAMILY[b];
const START = { share: 0.3, cut: 0.75 }, ROWS = 18, CLOSEST = 9;
async function load() {
  const list = await Promise.all(MODELS.map(async (m) => ({ ...m, ...(await describe(await readGlb(m.url))) })));
  const pairs = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) pairs.push({ i, j, parts: compare(list[i], list[j]), same: same(list[i].id, list[j].id) });
  return { list, pairs };
}

/* ---------- Charts ---------- */
const colors = (canvas, ...names) => names.map((n) => { canvas.style.color = `var(--${n})`; const c = getComputedStyle(canvas).color; canvas.style.color = ""; return c; });
function chart(canvas, draw) {
  const x = canvas.getContext("2d"), k = canvas.width / canvas.clientWidth;
  x.setTransform(k, 0, 0, k, 0, 0);
  x.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  x.font = `12px ${getComputedStyle(canvas).fontFamily}`; x.textBaseline = "middle";
  draw(x, canvas.clientWidth, canvas.clientHeight);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1; x.setLineDash([]);
}
// Every pair by score, with the threshold. The pair on screen is ringed.
function drawPairs(canvas, scored, cut, at) {
  const [blue, mute, ink, line] = colors(canvas, "blue", "mute", "ink", "line");
  chart(canvas, (x, W, H) => {
    const L = 14, B = 28, base = H - B, r = W < 420 ? 2.6 : 4, n = Math.floor((W - 2 * L) / (2 * r + 0.8)), bin = (s) => Math.min(n - 1, Math.max(0, Math.floor(s * n))), px = (s) => L + (W - 2 * L) * Math.max(0, s);
    const count = new Map();
    for (const { s } of scored) count.set(bin(s), (count.get(bin(s)) || 0) + 1);
    const step = Math.min(2 * r + 0.6, (base - 16 - 2 * r) / Math.max(1, ...count.values())), stack = new Map(), c = px(cut);
    x.fillStyle = blue; x.globalAlpha = 0.09; x.fillRect(c, 8, W - L - c, base - 8);
    x.globalAlpha = 1; x.strokeStyle = line; x.lineWidth = 1;
    x.beginPath(); x.moveTo(L, base); x.lineTo(W - L, base); x.stroke();
    let ring = null;
    for (const { p, s } of [...scored].sort((q, t) => t.p.same - q.p.same)) {
      const k = bin(s), h = stack.get(k) || 0, cx = px((k + 0.5) / n), cy = base - r - h * step;
      stack.set(k, h + 1);
      x.fillStyle = p.same ? blue : mute; x.globalAlpha = p.same ? 1 : 0.45;
      x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      if (p === at) ring = [cx, cy];
    }
    x.globalAlpha = 1; x.strokeStyle = ink; x.lineWidth = 2;
    x.beginPath(); x.moveTo(c, 8); x.lineTo(c, base + 4); x.stroke();
    if (ring) { x.beginPath(); x.arc(...ring, r + 3, 0, 7); x.stroke(); }
    x.fillStyle = mute;
    for (const v of [0, 0.2, 0.4, 0.6, 0.8, 1]) { x.textAlign = v === 0 ? "left" : v === 1 ? "right" : "center"; x.fillText(v.toFixed(1), px(v), H - 12); }
  });
}
// The shape histograms of both items.
function drawShapes(canvas, a, b) {
  const [blue, mute, ink, line] = colors(canvas, "blue", "mute", "ink", "line");
  chart(canvas, (x, W, H) => {
    const L = 14, base = H - 28, top = Math.max(...a.shape, ...b.shape), go = (h) => { x.beginPath(); h.forEach((v, i) => x.lineTo(L + ((W - 2 * L) * (i + 0.5)) / BINS, base - (v / top) * (base - 14))); x.stroke(); };
    x.lineWidth = 1; x.strokeStyle = line; x.beginPath(); x.moveTo(L, base); x.lineTo(W - L, base); x.stroke();
    x.lineJoin = "round"; x.strokeStyle = blue; x.lineWidth = 2.5; go(a.shape);
    x.strokeStyle = ink; x.lineWidth = 1.8; x.setLineDash([5, 4]); go(b.shape);
    x.fillStyle = mute; x.textAlign = "left"; x.fillText("near", L, H - 12); x.textAlign = "right"; x.fillText("far", W - L, H - 12);
  });
}

export default {
  title: "Near-duplicate detection",
  intro: `${MODELS.length} real models, and how alike each pair is. The score is computed here from three things: shape, size and color. Pairs above the threshold are flagged.`,
  about: "A large library collects items that are too much alike, and comparing every pair by eye takes too long. A score made from shape, size and color can flag likely pairs for a person to check. Every threshold makes some mistakes: a jam jar and a coffee cup can score as alike, because the numbers don't know what they are.",
  notes: `The right answers are my own key: a pair counts as the same item only if it is one item with a different label. Score = shape × size × the rest + color × its share. Shape: ${num(PAIRS)} distances between ${num(POINTS)} points spread over the surface by area, divided by their mean, and how much the two curves overlap. Size: the bounding box sides, longest first, worst ratio. Color: base color at those points, as a histogram in OKLab. The points are random but seeded. Neither shape nor color knows where on the model something is.`,
  tools: [
    { key: "cut", label: "Flag from", type: "slider", min: 0.4, max: 1, step: 0.01, value: START.cut, format: (v) => v.toFixed(2) },
    { key: "share", label: "Color's share of the score", type: "slider", min: 0, max: 1, step: 0.05, value: START.share, format: (v) => `${Math.round(v * 100)}%` },
    { key: "below", label: "List", type: "choice", value: "items", options: [["items", "Every item"], ["pairs", "Highest pairs"]] },
  ],
  async start(state, kit) {
    const { list, pairs } = await load(), booth = makeBooth(), id = (name) => list.findIndex((m) => m.id === name);
    const at = [id("jar"), id("cup")], views = [null, null], shown = [-1, -1];      // at[0] is the picked item, at[1] the one it is compared with
    const pairOf = (i, j) => pairs.find((p) => (p.i === i && p.j === j) || (p.i === j && p.j === i));
    let scored = [];
    const score = () => { scored = pairs.map((p) => ({ p, s: total(p.parts, state.share) })).sort((a, b) => b.s - a.s); };
    const result = ({ p, s }) => (s >= state.cut ? (p.same ? "Flagged, right" : "Flagged, wrong") : p.same ? "Missed" : "Left alone");
    const right = ({ p, s }) => s >= state.cut === p.same;
    const here = () => { const p = pairOf(...at); return { p, s: total(p.parts, state.share) }; };
    const of = (i) => scored.filter(({ p }) => p.i === i || p.j === i), other = (p, i) => (p.i === i ? p.j : p.i);
    const flagged = (q) => q.s >= state.cut, named = (p) => `${list[p.i].name}, ${list[p.j].name.toLowerCase()}`;
    async function show() {
      await Promise.all(at.map(async (n, k) => {
        if (shown[k] === n) return;
        shown[k] = n;
        const object = await sceneOf(list[n].url);
        if (shown[k] !== n) return freeScene(object);
        views[k]?.free();
        views[k] = makeView(booth, object, { pad: 1.02 });
      }));
      kit.draw();
    }
    const cm = (m) => `${m.size.map((v) => (v * 100).toFixed(1)).join(" × ")} cm`;
    // A dot for every pair of this item that is flagged or missed
    const items = list.map((m, i) => ({ id: m.id, label: m.name, marks: () => of(i).filter((q) => flagged(q) || !right(q)).slice(0, 10).map(right) }));
    score();
    await show();
    return {
      look: { yaw: 0.5, pitch: 0.28 }, lo: -0.05, hi: 1.15,
      windows: [
        ...[0, 1].map((k) => ({ label: () => list[at[k]].name, lines: () => cm(list[at[k]]), draw: (c, look) => views[k]?.draw(c, look) })),
        { label: () => `${num(pairs.length)} pairs, ${scored.filter(flagged).length} flagged`, lines: "By score. Blue: same item, other label. Ring: this pair", draw: (c) => drawPairs(c, scored, state.cut, here().p) },
        { label: () => `Shape: ${here().p.parts.shape.toFixed(2)} overlap`, lines: () => `Distance between two surface points. Blue: ${list[at[0]].name.toLowerCase()}. Dashed: ${list[at[1]].name.toLowerCase()}`, draw: (c) => drawShapes(c, list[at[0]], list[at[1]]) },
      ],
      heading: () => `Closest to the ${list[at[0]].name.toLowerCase()}. Pass: it agrees with my key.`,
      details: () => of(at[0]).filter((q, k) => k < CLOSEST || q.p === here().p || (q.p.same && !right(q))).map((q) => ({ id: list[other(q.p, at[0])].id, label: list[other(q.p, at[0])].name, value: `${q.s.toFixed(2)} · ${result(q)}`, limit: `shape ${q.p.parts.shape.toFixed(2)}, size ${q.p.parts.size.toFixed(2)}, color ${q.p.parts.color.toFixed(2)}`, ok: right(q) })),
      chosen: () => list[at[1]].id,
      choose(name) { at[1] = id(name); show(); kit.refresh(); },
      itemsTitle: () => { const all = scored.filter(({ p }) => p.same), hit = all.filter(flagged).length, bad = scored.filter((q) => flagged(q) && !q.p.same).length; return `${hit} of ${all.length} label variants caught, ${bad} flagged by mistake. A dot is a pair flagged or missed, red if wrong.`; },
      get items() { return state.below === "items" ? items : scored.slice(0, ROWS).map((q) => ({ id: `${q.p.i} ${q.p.j}`, label: `${q.s.toFixed(2)} ${named(q.p)}`, marks: () => (flagged(q) || !right(q) ? [right(q)] : []) })); },
      picked: () => (state.below === "items" ? list[at[0]].id : `${here().p.i} ${here().p.j}`),
      pick(key) {
        if (state.below === "items") { at[0] = id(key); at[1] = other(of(at[0])[0].p, at[0]); }
        else [at[0], at[1]] = key.split(" ").map(Number);
        show(); kit.refresh();
      },
      numbers() { const q = here(), v = q.p.parts; return [["Shape", v.shape.toFixed(2)], ["Size", v.size.toFixed(2)], ["Color", v.color.toFixed(2)], ["Score", q.s.toFixed(2)], ["Result", result(q)], ["My key", q.p.same ? "same item, other label" : "different items"]]; },
      update: score,
    };
  },
};
