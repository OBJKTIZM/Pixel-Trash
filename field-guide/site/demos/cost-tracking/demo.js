/* Cost tracking: an honest calculator. Every input is a placeholder; the sums are real. */
import { disposeScene, makeBooth, rng } from "../../app/booth.js";
import { canvasOf, makePhotos, num } from "../../examples/lib/b15-kit.js";
import { loadUpright } from "../../examples/lib/b15-models.js";

const START = [
  { name: "Lathe", hint: "cans, jars, bottles", model: "jar", items: 40, read: 4000, write: 3000, retries: 0.5 },
  { name: "Extrude", hint: "boxes, cartons", model: "milk", items: 30, read: 4000, write: 2500, retries: 0.3 },
  { name: "Sheet", hint: "bags, packets", model: "packet", items: 15, read: 6000, write: 6000, retries: 2 },
  { name: "Assembly", hint: "many parts", model: "bear", items: 12, read: 9000, write: 14000, retries: 3.5 },
];
const money = (v) => num(v, v >= 1000 ? 0 : v >= 1 ? 2 : v === 0 ? 0 : v >= 0.01 ? 3 : 5);
const short = (v) => (v >= 1e6 ? `${num(v / 1e6, 2)} M` : v >= 1e3 ? `${num(v / 1e3, v >= 1e5 ? 0 : 1)} k` : num(v));

// Splits a family's retries over its items unevenly, the same way every time. A few items take most of them.
function tries(f, seed) {
  const n = Math.max(1, Math.round(f.items)), total = Math.round(n * f.retries), rnd = rng(seed), list = Array(n).fill(1);
  for (let i = 0; i < total; i++) list[Math.min(n - 1, Math.floor(rnd() ** 2.4 * n))]++;
  return list;
}


const FIELDS = ["items", "read", "write", "retries"], fresh = () => START.map((f) => ({ ...f }));
const tokens = (v) => num(v);
export default {
  title: "Cost tracking",
  intro: "What each family costs to make, in tokens and in money. Pick a family and move its sliders.",
  sample: "Sample data: nothing here was measured, and no real price is used",
  about: "Models made with AI cost tokens, and the total depends on how many items there are, how long the answers run, and how often one has to be tried again. Retries multiply the rest. The family with the highest total isn't always the one that costs most per finished item.",
  notes: "Read and Written are tokens for one try. Prices are for a million tokens. Tries = items × (1 + retries). Cost = tries × (tokens read × price to read + tokens written × price to write) ÷ 1,000,000. A retry is assumed to use as many tokens as a first try; a real one may read more. Cached reads, pictures and people's time are left out. How retries fall on items comes from a fixed seed.",
  tools: [
    { key: "family", label: "Family", type: "choice", value: "Assembly", options: START.map((f) => f.name) },
    { key: "items", label: "Items", type: "slider", min: 1, max: 200, value: START[3].items },
    { key: "read", label: "Read", type: "slider", min: 0, max: 30000, step: 500, value: START[3].read, format: tokens },
    { key: "write", label: "Written", type: "slider", min: 0, max: 30000, step: 500, value: START[3].write, format: tokens },
    { key: "retries", label: "Retries", type: "slider", min: 0, max: 8, step: 0.1, value: START[3].retries, format: (v) => v.toFixed(1) },
    { key: "priceRead", label: "Read price", type: "slider", min: 0.1, max: 20, step: 0.1, value: 1, format: (v) => v.toFixed(1) },
    { key: "priceWrite", label: "Write price", type: "slider", min: 0.1, max: 80, step: 0.1, value: 1, format: (v) => v.toFixed(1) },
    { key: "bars", label: "Bars show", type: "choice", value: "total", options: [["total", "Whole family"], ["each", "One finished item"]] },
    { key: "clear", label: "Back to the placeholders", type: "action" },
  ],
  async start(state, kit) {
    let fams = fresh();
    const mine = () => fams.find((f) => f.name === state.family), pics = new Map(START.map((f) => [f.name, canvasOf(128)]));
    const follow = () => kit.set(Object.fromEntries(FIELDS.map((k) => [k, mine()[k]])));
    (async () => {
      const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xc4c0b8 });
      for (const f of START) { const o = await loadUpright(f.model); photos.put(o); photos.shoot(pics.get(f.name), { yaw: 0, pitch: 0.2, pad: 1.16 }); disposeScene(o); }
      photos.free({ models: false }); booth.free();
    })().catch((err) => console.error(err));
    const work = () => {
      const each = fams.map((f) => { const one = (f.read * state.priceRead + f.write * state.priceWrite) / 1e6, n = Math.max(1, Math.round(f.items)), first = n * one, again = Math.round(n * f.retries) * one; return { f, one, n, first, again, total: first + again, per: (first + again) / n, tokens: (n + Math.round(n * f.retries)) * (f.read + f.write) }; });
      const sum = (k) => each.reduce((a, e) => a + e[k], 0);
      return { each, total: sum("total"), again: sum("again"), tokens: sum("tokens"), n: sum("n") };
    };
    return {
      totals: () => { const w = work(); return [[money(w.total), "in all"], [money(w.total / w.n), "per finished item"], [short(w.tokens), "tokens"], [w.total ? `${num((w.again / w.total) * 100)}%` : "0%", "spent on retries"]]; },
      legend: [["one", "First tries"], ["two", "Retries"]],
      bars: () => { const w = work(), whole = state.bars === "total"; return w.each.map((e) => ({ id: e.f.name, label: e.f.name, hint: e.f.hint, picture: pics.get(e.f.name), value: money(whole ? e.total : e.per), note: whole ? `${w.total ? num((e.total / w.total) * 100) : 0}%, ${money(e.per)} per item` : `${money(e.total)} for all ${num(e.n)}`, parts: whole ? [[e.first, "one"], [e.again, "two"]] : [[e.first / e.n, "one"], [e.again / e.n, "two"]] })); },
      picked: () => state.family,
      pick(id) { kit.set({ family: id }); follow(); kit.refresh(); },
      detail() {
        const e = work().each.find((x) => x.f.name === state.family), t = tries(e.f, fams.indexOf(e.f) + 11).sort((a, b) => b - a), most = t[0], need = t.reduce((a, b) => a + b, 0) / 2;
        let half = 0, k = 0;
        while (half < need) half += t[k++];
        return { title: `${e.f.name}, item by item`, columns: t.slice(0, 120).map((c) => [...(c > 1 ? [[(c - 1) / most, "two"]] : []), [1 / most, "one"]]), text: `Each column is one item${t.length > 120 ? ` (the first 120 of ${num(t.length)})` : ""}. The dearest takes ${most} ${most === 1 ? "try" : "tries"} and costs ${money(most * e.one)}; the cheapest costs ${money(t.at(-1) * e.one)}. ${k} of ${t.length} items make up half the cost.` };
      },
      update(key) {
        if (key === "clear") { fams = fresh(); kit.set({ priceRead: 1, priceWrite: 1 }); follow(); }
        else if (key === "family") follow();
        else if (FIELDS.includes(key)) mine()[key] = state[key];
      },
    };
  },
};
