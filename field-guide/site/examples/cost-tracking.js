/* Cost tracking: an honest calculator. Every input is a placeholder to type over; the sums are real. */
import { make, mountCard } from "../lesson.js";
import { disposeScene, makeBooth, rng } from "./lib/pilotb-booth.js";
import { STYLE, canvasOf, el, makePhotos, num, sample } from "./lib/b15-kit.js";
import { loadUpright } from "./lib/b15-models.js";

// All made up. Families follow the Field Guide: how a thing is built.
const START = [
  { name: "Lathe", hint: "cans, jars, bottles", model: "jar", items: 40, read: 4000, write: 3000, retries: 0.5 },
  { name: "Extrude", hint: "boxes, cartons", model: "milk", items: 30, read: 4000, write: 2500, retries: 0.3 },
  { name: "Sheet", hint: "bags, packets", model: "packet", items: 15, read: 6000, write: 6000, retries: 2 },
  { name: "Assembly", hint: "many parts", model: "bear", items: 12, read: 9000, write: 14000, retries: 3.5 },
];
const FIELDS = [["items", "Items", 1, 5000, 1], ["read", "Tokens read, per try", 0, 1e6, 500], ["write", "Tokens written, per try", 0, 1e6, 500], ["retries", "Retries per item", 0, 50, 0.1]];
const money = (v) => num(v, v >= 1000 ? 0 : v >= 1 ? 2 : v === 0 ? 0 : v >= 0.01 ? 3 : 5);
const short = (v) => (v >= 1e6 ? `${num(v / 1e6, 2)} M` : v >= 1e3 ? `${num(v / 1e3, v >= 1e5 ? 0 : 1)} k` : num(v));

const CSS = `${STYLE}
.b15-cost .prices{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:end}
.b15-cost .prices label,.b15-cost .in label{font-size:12px;line-height:1.25;color:var(--mute);display:grid;gap:3px;align-content:end}
.b15-cost .prices label{width:170px}
.b15-cost .sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 22px}.b15-cost .sum div{font-size:14px;color:var(--mute)}.b15-cost .sum b{font:400 24px/1.25 "IBM Plex Sans",sans-serif;color:var(--ink);margin-right:6px}
.b15-cost .fam{display:grid;grid-template-columns:92px minmax(0,1.15fr) minmax(0,1fr);gap:14px;align-items:center;border-top:1px solid var(--line);padding:14px 0 0}
.b15-cost .fam>canvas{width:92px;height:92px;border-radius:10px}
.b15-cost h3{font:400 15px/1.25 "IBM Plex Sans",sans-serif;margin:0;color:var(--ink)}.b15-cost h3 small{font:400 13px "IBM Plex Sans",sans-serif;color:var(--mute)}
.b15-cost .in{display:grid;grid-template-columns:.7fr 1fr 1.05fr .9fr;gap:8px;margin-top:7px}
.b15-cost .out{display:grid;gap:5px;min-width:0}
.b15-cost .big{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--mute)}.b15-cost .big b{font:400 19px/1.25 "IBM Plex Sans",sans-serif;color:var(--ink);font-variant-numeric:tabular-nums}
.b15-cost .bar{display:flex;height:20px;min-width:3px;gap:2px}.b15-cost .bar i{display:block;min-width:2px;border-radius:2px}.b15-cost .bar i:last-child{border-radius:0 4px 4px 0}
.b15-cost .one{background:var(--blue)}.b15-cost .two{background:repeating-linear-gradient(135deg,#c98a00 0 5px,color-mix(in srgb,#c98a00 62%,var(--g1)) 5px 9px)}
.b15-cost .key{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--mute)}.b15-cost .key i{display:inline-block;width:20px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.b15-cost .dots{display:flex;align-items:end;gap:1px;height:74px;border-bottom:1px solid var(--line)}
.b15-cost .dots i{flex:1 1 0;min-width:1px;max-width:72px;display:flex;flex-direction:column;justify-content:flex-end;gap:1px;height:100%}
.b15-cost .dots u{display:block;background:var(--blue);min-height:1px}.b15-cost .dots u+u{background:var(--blue)}.b15-cost .dots u.re{background:#c98a00}
.b15-cost .seg{display:flex;flex-wrap:wrap;gap:4px}
.b15-cost table td,.b15-cost table th{white-space:nowrap}
@media(max-width:820px){.b15-cost .fam{grid-template-columns:64px minmax(0,1fr)}.b15-cost .fam>canvas{width:64px;height:64px;align-self:start}.b15-cost .out{grid-column:1/-1}.b15-cost .in{grid-template-columns:1fr 1fr}.b15-cost .prices label{width:calc(50% - 7px)}}`;

const controls = [
  { key: "bars", label: "Bars show", type: "choice", value: "total", options: [["total", "Whole family"], ["each", "One finished item"]] },
  { key: "clear", label: "Back to the placeholders", type: "action" },
];
// Splits a family's retries over its items unevenly, the same way every time. A few items take most of them.
function tries(f, seed) {
  const n = Math.max(1, Math.round(f.items)), total = Math.round(n * f.retries), rnd = rng(seed), list = Array(n).fill(1);
  for (let i = 0; i < total; i++) list[Math.min(n - 1, Math.floor(rnd() ** 2.4 * n))]++;
  return list;
}

async function body(root, { state }) {
  const wrap = el("div", { className: "b15 b15-cost" }), sum = el("div", { className: "sum" }), list = el("div", { style: "display:grid;gap:8px" }), ledger = el("div", { className: "pt-card" });
  root.append(el("style", { textContent: CSS }), wrap);
  let fams = START.map((f) => ({ ...f })), price = { read: 1, write: 1 }, pick = "Assembly", dead = false;
  const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xc4c0b8 }), pics = new Map();
  const field = (label, value, min, max, step, set) => {
    const input = make("input", { type: "number", value, min, max, step, inputMode: "decimal" });
    input.addEventListener("input", () => { const v = Number(input.value); if (input.value !== "" && v >= min && v <= max) { set(v); results(); } });
    return el("label", {}, label, input);
  };
  const prices = el("div", { className: "prices" });
  wrap.append(el("div", { className: "row" }, sample("Sample data: no model in this project has a recorded cost"), el("span", { className: "fine", style: "font-size:13px;color:var(--mute)", textContent: "Prices are 1 until you type your own" })), prices, sum, el("div", { className: "key" }, el("span", {}, el("i", { className: "one" }), "First tries"), el("span", {}, el("i", { className: "two" }), "Retries")), list, ledger,
    el("p", { className: "fine" }, el("b", { textContent: "How it is worked out: " }), "tries = items × (1 + retries). Cost = tries × (tokens read × price to read + tokens written × price to write) ÷ 1,000,000. The calculator assumes a retry uses as many tokens as a first try. A real retry may read more, if the failed attempt is read again. Money is in whatever currency you type the prices in. Cached reads, pictures and people's time are left out."));
  let rows = [];
  function build() {
    prices.replaceChildren(field("Price to read a million tokens", price.read, 0, 1e5, 0.1, (v) => { price.read = v; }), field("Price to write a million tokens", price.write, 0, 1e5, 0.1, (v) => { price.write = v; }));
    rows = fams.map((f, i) => {
      const pic = pics.get(f.model) ?? canvasOf(184), big = el("div", { className: "big" }), bar = el("div", { className: "bar" });
      pics.set(f.model, pic);
      pic.setAttribute("aria-hidden", "true");
      const box = el("section", { className: "fam" }, pic, el("div", {}, el("h3", {}, f.name, " ", el("small", { textContent: f.hint })), el("div", { className: "in" }, ...FIELDS.map(([k, t, lo, hi, step]) => field(t, f[k], lo, hi, step, (v) => { fams[i][k] = v; })))), el("div", { className: "out" }, big, bar));
      box.setAttribute("aria-label", f.name);
      return { box, big, bar };
    });
    list.replaceChildren(...rows.map((r) => r.box));
    results();
  }
  function results() {
    const each = fams.map((f) => { const one = (f.read * price.read + f.write * price.write) / 1e6, n = Math.max(1, Math.round(f.items)), first = n * one, again = Math.round(n * f.retries) * one; return { f, one, n, first, again, total: first + again, per: (first + again) / n, tokens: (n + Math.round(n * f.retries)) * (f.read + f.write) }; });
    const total = each.reduce((a, e) => a + e.total, 0), again = each.reduce((a, e) => a + e.again, 0), tokens = each.reduce((a, e) => a + e.tokens, 0), n = each.reduce((a, e) => a + e.n, 0);
    sum.replaceChildren(...[[money(total), "in all"], [money(total / n), "per finished item"], [short(tokens), "tokens"], [total ? `${num((again / total) * 100)}%` : "0%", "spent on retries"]].map(([v, t]) => el("div", {}, el("b", { textContent: v }), t)));
    const v = (e) => (state.bars === "total" ? e.total : e.per), top = Math.max(...each.map(v), 1e-12);
    each.forEach((e, i) => {
      const r = rows[i], share = e.total ? e.first / e.total : 1;
      r.big.replaceChildren(el("b", { textContent: money(v(e)) }), state.bars === "total" ? `${total ? num((e.total / total) * 100) : 0}% of the total, ${money(e.per)} per item` : `per item, ${money(e.total)} for all ${num(e.n)}`);
      r.bar.style.width = `${(v(e) / top) * 100}%`;
      r.bar.replaceChildren(el("i", { className: "one", style: `flex:${share} 0 0` }), ...(e.again ? [el("i", { className: "two", style: `flex:${1 - share} 0 0` })] : []));
    });
    const e = each.find((x) => x.f.name === pick), t = tries(e.f, fams.findIndex((f) => f.name === pick) + 11), most = Math.max(...t), shown = t.slice(0, 120).sort((a, b) => b - a);
    const order = [...t].sort((a, b) => b - a), need = order.reduce((a, b) => a + b, 0) / 2;
    let half = 0, k = 0;
    while (half < need) half += order[k++];
    const seg = el("div", { className: "seg", role: "group", ariaLabel: "Family shown item by item" }, ...fams.map((f) => { const b = make("button", { type: "button", textContent: f.name }); b.setAttribute("aria-pressed", f.name === pick); b.addEventListener("click", () => { pick = f.name; results(); }); return b; }));
    ledger.replaceChildren(el("div", { className: "row", style: "justify-content:space-between;margin-bottom:10px" }, el("h3", { textContent: "Item by item" }), seg),
      el("div", { className: "dots", role: "img", ariaLabel: `${e.f.name}: tries per item, from ${most} down to ${order.at(-1)}` }, ...shown.map((c) => el("i", {}, c > 1 ? el("u", { className: "re", style: `height:${((c - 1) / most) * 100}%` }) : "", el("u", { style: `height:${100 / most}%` })))),
      el("p", { className: "fine", style: "margin-top:8px" }, `Each column is one item${t.length > 120 ? ` (the first 120 of ${num(t.length)})` : ""}, most tries first. The dearest takes ${most} ${most === 1 ? "try" : "tries"} and costs ${money(most * e.one)}; the cheapest costs ${money(order.at(-1) * e.one)}. ${k} of ${t.length} items make up half the cost. How the retries fall on items is made up too: it comes from a fixed seed.`));
  }
  build();
  (async () => {
    for (const f of START) {
      const o = await loadUpright(f.model);
      if (dead) { disposeScene(o); return; }
      photos.put(o); photos.shoot(pics.get(f.model), { yaw: 0, pitch: 0.2, pad: 1.16 });
      disposeScene(o);
    }
  })().catch((err) => console.error(err));
  return {
    update(s, k) { if (k === "clear") { fams = START.map((f) => ({ ...f })); price = { read: 1, write: 1 }; build(); } else results(); },
    dispose() { dead = true; photos.free({ models: false }); booth.free(); },
  };
}

const lesson = {
  id: "cost-tracking",
  title: "Cost tracking",
  intro: "A calculator for what each family costs to make, in tokens and in money. Every number you can edit is a placeholder: nothing here was measured and no real price is used. The sums are real.",
  look: "Type your own prices, then change one family at a time. Which input moves the total most: more items, longer answers, or retries? Switch to one finished item: is the dearest family still the one you would fix first?",
  controls,
  body,
};

export async function mount(stage) {
  const rows = START.map((f) => { const one = (f.read + f.write) / 1e6; return { name: f.name, first: f.items * one, again: Math.round(f.items * f.retries) * one }; }), top = Math.max(...rows.map((r) => r.first + r.again));
  const box = el("div", { style: "width:100%;height:100%;padding:14px 14px 42px;display:grid;gap:7px;align-content:center" });
  for (const r of rows) box.append(el("div", { style: "display:grid;grid-template-columns:66px 1fr;gap:8px;align-items:center;font-size:13px;line-height:1" }, el("span", { textContent: r.name }),
    el("span", { style: `display:flex;gap:2px;height:18px;width:${((r.first + r.again) / top) * 100}%` }, el("i", { style: `flex:${r.first} 0 0;background:var(--blue);border-radius:2px` }), el("i", { style: `flex:${r.again} 0 0;background:#c98a00;border-radius:0 4px 4px 0` }))));
  const tag = sample("Sample data");
  tag.style.cssText = "position:absolute;right:8px;bottom:8px;background:var(--bg)";
  mountCard(stage, el("div", { style: "width:100%;height:100%;position:relative;display:grid" }, box, tag), lesson);
}
