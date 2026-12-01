/* Salvage graph: a microwave in separable parts, and a diagram of what each part scraps into. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { canvas, makeView, num, tile, turner } from "./lib/b08-kit.js";
import { frame, onPhone } from "./lib/b13-glb.js";
import { MATERIALS, PARTS, TOTAL, buildMicrowave, sumOf } from "./lib/b13-microwave.js";
import { STYLE } from "./lib/b13-view.js";

const MATS = Object.keys(MATERIALS).sort((a, b) => sumOf(b) - sumOf(a)), START = { apart: 0.85, show: "grams" };
const partsWord = (n) => `${n} ${n === 1 ? "part" : "parts"}`;
const frameAt = (t) => ({ y: 0.14 + 0.15 * t, reach: 0.27 + 0.33 * t, rise: 0.16 + 0.19 * t });

const CSS = `${STYLE}
.b13-salv .b8-tiles{--n:1;--m:1;--h:clamp(300px,66vh,770px);--hm:280px}
.b13-salv .pick{display:flex;flex-wrap:wrap;gap:6px}
.pt-lesson .b13-salv .pick button{border:0;padding:5px 0;margin-right:10px;min-height:32px;font-size:14px;color:var(--mute)}.pt-lesson .b13-salv .pick button[aria-pressed=true]{color:var(--ink);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.b13-salv .pick i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.b13-salv svg g.node{cursor:pointer}.b13-salv svg g.node:focus{outline:none}.b13-salv svg g.node:focus-visible rect.hit{stroke:var(--blue);stroke-width:2}
.b13-salv svg g.node text{fill:var(--ink);font-size:13px}.b13-salv svg g.node text.g{fill:var(--mute);font-variant-numeric:tabular-nums}
.b13-salv svg .off{opacity:.24}
.b13-salv .head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}`;

const lesson = {
  id: "salvage-graph",
  title: "Salvage graph",
  intro: "A microwave, and what it scraps into. Each part on the left breaks into the materials on the right, and the width of a branch is its weight. Pick a part or a material, in the diagram or with the buttons, and the model lights up.",
  look: "Pick copper wire: how many parts do you have to open to get it, and which one is worth the trouble? Switch to craft units: what is lost to rounding, and would you change the unit sizes? Which parts would you merge in a game, and which branch would you hide until the player has the right tool? What should happen to the oil? The weights and unit sizes are sample data. Only the adding up is real.",
  controls: [
    { key: "apart", label: "Pull apart", type: "range", min: 0, max: 1, step: 0.05, value: START.apart, format: (v) => `${Math.round(v * 100)}%` },
    { key: "show", label: "Amounts", type: "choice", value: START.show, options: [["grams", "Grams"], ["units", "Craft units"]] },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b13 b13-salv" }), t = tile("Microwave"), row = el("div", { className: "b8-tiles" }, t.fig), pick = el("div", { className: "pick", role: "group", ariaLabel: "Light up a material" }), graph = el("div"), table = el("div", { className: "pt-card" });
    root.append(el("style", { textContent: CSS }), wrap);
    wrap.append(pick, el("div", { className: "b8-side", style: "--cols:minmax(0,1fr) minmax(0,1.08fr)" }, row, el("div", { className: "pt-card" }, el("div", { className: "head" }, el("h3", { style: "margin:0", textContent: `Microwave, ${num(TOTAL)} g` }), el("span", { className: "pt-sample", textContent: "Sample data" })), graph)), table);
    await frame();
    if (!wrap.isConnected) return {};
    const booth = makeBooth(), oven = buildMicrowave(), look = { yaw: -0.62, pitch: 0.3 };
    oven.spread(1);
    const holder = new THREE.Group();
    holder.add(oven.root);
    const view = makeView(booth, holder, { frame: frameAt(1), patch: false, pad: 1.0, sunPower: 1.5, env: 0.65 });
    view.light.shadow.mapSize.set(2048, 2048);
    let chosen = { part: null, mat: null }, wide = 0;
    const run = makeTiles(row, [{ canvas: t.canvas, draw: (c) => view.draw(c, look) }], { turn: turner(look) });

    const isOn = (part, mat) => (!chosen.part || chosen.part === part) && (!chosen.mat || chosen.mat === mat);
    const amount = (mat, g) => (state.show === "grams" ? `${num(g)} g` : MATERIALS[mat].per ? `${Math.floor(g / MATERIALS[mat].per)} × ${MATERIALS[mat].unit}` : "to waste");
    function select(next) {
      const same = chosen.part === (next.part ?? null) && chosen.mat === (next.mat ?? null);
      chosen = same ? { part: null, mat: null } : { part: next.part ?? null, mat: next.mat ?? null };
      apply();
    }
    for (const id of [null, ...MATS]) {
      const b = el("button", { type: "button" }, ...(id ? [el("i", { style: `background:${MATERIALS[id].color}` })] : []), id ? MATERIALS[id].name : "Everything");
      b.dataset.mat = id ?? "";
      b.addEventListener("click", () => { if (id) select({ mat: id }); else { chosen = { part: null, mat: null }; apply(); } });
      pick.append(b);
    }
    function drawGraph() {
      const phone = graph.clientWidth < 430, W = phone ? 320 : 560, nameW = phone ? 122 : 172, rightW = phone ? 108 : 168, xL = nameW, xR = W - rightW, bar = 9, scale = (phone ? 235 : 290) / TOTAL, gapMin = phone ? 28 : 24;
      const column = (list) => { let y = 8; return list.map((n) => { const h = Math.max(1.2, n.g * scale), step = Math.max(h + 7, gapMin), top = y + (step - h) / 2; y += step; return { ...n, h, top, mid: top + h / 2 }; }); };
      const left = column(PARTS.map((p) => ({ id: p.id, name: p.name, g: p.total, yields: p.yields }))), right = column(MATS.map((id) => ({ id, name: MATERIALS[id].name, g: sumOf(id) })));
      const tall = (c) => c.at(-1).top + c.at(-1).h, H = Math.max(tall(left), tall(right)) + 12, shift = (H - tall(right) - 8) / 2;
      for (const r of right) { r.top += shift; r.mid += shift; }
      const into = new Map(right.map((r) => [r.id, r.top]));
      let ribbons = "";
      // Filled right-hand sides in the order of the parts, so ribbons don't cross more than they must
      for (const p of left) {
        let y = p.top;
        for (const mat of MATS) {
          const g = p.yields[mat];
          if (!g) continue;
          const h = g * scale, a = y, b = into.get(mat), x0 = xL + bar, x1 = xR, m = (x0 + x1) / 2;
          y += h; into.set(mat, b + h);
          const draw = Math.max(0, 1 - h);       // thin branches still get a line
          ribbons += `<path class="${isOn(p.id, mat) ? "" : "off"}" d="M${x0},${a}C${m},${a} ${m},${b} ${x1},${b}L${x1},${b + h}C${m},${b + h} ${m},${a + h} ${x0},${a + h}Z" fill="${MATERIALS[mat].color}" fill-opacity=".62" stroke="${MATERIALS[mat].color}" stroke-width="${draw ? 1.2 : 0.4}" stroke-opacity=".8"/>`;
        }
      }
      const label = (n, x, anchor, kind, color, text, on) => `<g class="node${on ? "" : " off"}" role="button" tabindex="0" aria-label="${n.name}, ${text}" data-${kind}="${n.id}"><rect class="hit" x="${kind === "part" ? 0 : xR}" y="${n.mid - gapMin / 2}" width="${kind === "part" ? xL + bar : W - xR}" height="${gapMin}" fill="transparent" rx="4"/><rect x="${kind === "part" ? xL : xR}" y="${n.top}" width="${bar}" height="${n.h}" rx="1.5" fill="${color}"/><text x="${x}" y="${n.mid + (phone ? 0 : 4.5)}" text-anchor="${anchor}">${n.name}${phone ? "" : ` <tspan class="g" style="fill:var(--mute)" dx="3">${text}</tspan>`}</text>${phone ? `<text class="g" x="${x}" y="${n.mid + 12}" text-anchor="${anchor}" style="font-size:10.5px">${text}</text>` : ""}</g>`;
      const nodes = left.map((n) => label(n, xL - 7, "end", "part", "var(--ink)", `${num(n.g)} g`, (!chosen.part || chosen.part === n.id) && (!chosen.mat || n.yields[chosen.mat]))).join("") +
        right.map((n) => label(n, xR + bar + 7, "start", "mat", MATERIALS[n.id].color, amount(n.id, n.g), (!chosen.mat || chosen.mat === n.id) && (!chosen.part || left.find((p) => p.id === chosen.part).yields[n.id]))).join("");
      graph.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Parts on the left, materials on the right" style="display:block;width:100%;height:auto">${ribbons}${nodes}</svg>`;
      const hit = (e) => { const g = e.target.closest?.("g.node"); if (g) { const { part, mat } = g.dataset; select({ part, mat }); graph.querySelector(`g.node[data-${part ? "part" : "mat"}="${part ?? mat}"]`)?.focus?.(); } };
      const svg = graph.firstChild;
      svg.addEventListener("click", hit);
      svg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(e); } });
    }
    function drawTable() {
      const only = chosen.part ? PARTS.find((p) => p.id === chosen.part) : null, g = (id) => (only ? only.yields[id] ?? 0 : sumOf(id)), list = MATS.filter((id) => g(id) && (!chosen.mat || chosen.mat === id)), sum = list.reduce((n, id) => n + g(id), 0), units = state.show === "units";
      const rows = list.map((id) => { const m = MATERIALS[id], n = m.per ? Math.floor(g(id) / m.per) : 0, kept = n * m.per; return { id, m, n, g: g(id), kept, left: g(id) - kept }; }), td = (v, c = "num") => el("td", { className: c }, v);
      const kept = rows.reduce((n, r) => n + r.kept, 0), lost = rows.reduce((n, r) => n + r.left, 0);
      const who = only ? only.name : chosen.mat ? `All ${MATERIALS[chosen.mat].name.toLowerCase()}` : "Whole microwave";
      table.replaceChildren(el("div", { className: "head" }, el("h3", { style: "margin:0", textContent: who }), el("span", { className: "pt-sample", textContent: "Sample data" })),
        el("table", { className: "pt-table" },
          el("thead", {}, el("tr", {}, ...(units ? ["Material", "Items", "Used", "Left over"] : ["Material", "From", "Grams", "Share"]).map((h, i) => el("th", { className: i === 0 || (!units && i === 1) ? "" : "num", textContent: h })))),
          el("tbody", {}, ...rows.map((r) => el("tr", {}, td(el("span", {}, el("i", { className: "b8-key", style: `background:${r.m.color}` }), r.m.name), ""), ...(units ? [td(r.m.per ? `${r.n} × ${r.m.unit} (${r.m.per} g)` : "none, to waste"), td(`${num(r.kept)} g`), td(`${num(r.left)} g`)] : [td(only ? "1 part" : partsWord(PARTS.filter((p) => p.yields[r.id]).length), ""), td(`${num(r.g)} g`), td(`${((100 * r.g) / sum).toFixed(1)}%`)])))),
          el("tfoot", {}, el("tr", {}, ...(units ? ["Total", "", `${num(kept)} g`, `${num(lost)} g`] : ["Total", "", `${num(sum)} g`, "100%"]).map((h, i) => el("th", { className: i === 0 || (!units && i === 1) ? "" : "num", textContent: h }))))),
        el("p", { className: "fine", textContent: units ? `${num(kept)} g used + ${num(lost)} g left over = ${num(sum)} g${!only && !chosen.mat ? ", the same as the parts" : ""}.` : only ? `${only.name}: ${Object.values(only.yields).map(num).join(" + ")} = ${num(only.total)} g.` : chosen.mat ? `${PARTS.filter((p) => p.yields[chosen.mat]).map((p) => num(p.yields[chosen.mat])).join(" + ")} = ${num(sum)} g.` : `${PARTS.length} parts add up to ${num(PARTS.reduce((n, p) => n + p.total, 0))} g, and so do the ${MATS.length} materials.` }));
      t.title.textContent = who;
      const tris = oven.meshes.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
      t.say(chosen.part || chosen.mat ? `${num(sum)} g lit up` : `${PARTS.length} parts, ${num(tris)} triangles`, "Built in code for this card. Drag to turn.");
    }
    function apply() {
      for (const b of pick.children) b.setAttribute("aria-pressed", b.dataset.mat === (chosen.mat ?? "") && !(chosen.part && !chosen.mat && !b.dataset.mat));
      oven.spread(state.apart);
      Object.assign(view.frame, frameAt(state.apart));
      oven.light(chosen.part || chosen.mat ? (m) => isOn(m.part, m.mat) : null, (m) => MATERIALS[m.mat].color);
      drawGraph(); drawTable(); run.schedule();
    }
    apply();
    const watch = new ResizeObserver(() => { if (graph.clientWidth !== wide) { wide = graph.clientWidth; drawGraph(); } });
    watch.observe(graph);
    return { update: apply, dispose() { watch.disconnect(); run.dispose(); oven.light(null); view.free(); oven.free(); booth.free(); } };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), oven = buildMicrowave(), out = canvas(640, 400), holder = new THREE.Group();
  oven.spread(0.9);
  holder.add(oven.root);
  const view = makeView(booth, holder, { frame: frameAt(0.92), patch: false, pad: 1, sunPower: 1.5, env: 0.65 });
  view.draw(out, { yaw: -0.62, pitch: 0.32 });
  view.free(); oven.free(); booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
