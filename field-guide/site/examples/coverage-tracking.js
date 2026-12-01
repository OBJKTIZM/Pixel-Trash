/* Coverage tracking: the models and cards that really exist here, counted per category against targets. Model targets are sample data. */
import { make, mountCard } from "../lesson.js";
import { disposeScene, makeBooth } from "./lib/pilotb-booth.js";
import { STYLE, canvasOf, el, makePhotos, sample } from "./lib/b15-kit.js";
import { MODELS, ROOMS, loadUpright, modelOf } from "./lib/b15-models.js";

// Made up. At × 6 the kitchen and yard match the numbers in this card's description.
const TARGETS = { Kitchen: 20, Garage: 10, "Living room": 12, Cleaning: 6, Yard: 15, Clothing: 6, Street: 10, "Post and packing": 4, Bathroom: 8, Office: 6 };

const CSS = `${STYLE}
.b15-cov .sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px}
.b15-cov .sum b{font:400 26px/1.25 "IBM Plex Sans",sans-serif;color:var(--ink)}
.b15-cov .sum span{color:var(--mute);font-size:14px}.b15-cov .sum .pt-sample{color:var(--faint);font-size:13px}
.b15-cov .side{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px;align-items:start}
.b15-cov .rows{display:grid;gap:3px}
.b15-cov .line{display:grid;grid-template-columns:minmax(0,1fr) 58px;gap:8px;align-items:end;border-radius:8px;padding:5px 8px;border:1px solid transparent}
.b15-cov .line.on{border-color:var(--blue);background:var(--card)}
.pt-lesson .b15-cov .line button{border:0;border-radius:6px;padding:2px 0;text-align:left;width:100%;min-height:44px;display:block}
.b15-cov .head{display:flex;justify-content:space-between;gap:8px;font-size:14px;line-height:1.3;margin-bottom:4px}
.b15-cov .head b{font-weight:400}.b15-cov .head span{color:var(--mute);font-variant-numeric:tabular-nums;text-align:right}.b15-cov .head em{font-style:normal;font-weight:400;color:var(--no)}
.b15-cov .track{height:18px;min-width:3px;border-radius:4px;border:1.5px dashed color-mix(in srgb,var(--no) 75%,transparent);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--no) 20%,transparent) 0 4px,transparent 4px 9px);position:relative;overflow:hidden;box-sizing:border-box}
.b15-cov .track.full{border-style:solid;border-color:var(--blue)}
.b15-cov .fill{position:absolute;inset:-2px auto -2px -2px;background:var(--blue);border-radius:3px 2px 2px 3px}
.b15-cov label.goal{font-size:11px;color:var(--mute);display:block}
.b15-cov .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px}
.b15-cov .slot{border-radius:8px;overflow:hidden;background:var(--g2);font-size:11px;line-height:1.25;color:var(--mute);text-align:center;padding-bottom:4px;min-width:0}
.b15-cov .slot canvas{width:100%;aspect-ratio:1;margin-bottom:3px}
.b15-cov .slot.none{background:none;border:1.5px dashed color-mix(in srgb,var(--no) 75%,transparent);display:grid;place-items:center;min-height:92px;color:var(--no);padding:4px}
.b15-cov .cards{display:grid;gap:3px;font-size:14px}
.b15-cov .cards div{display:flex;gap:8px;align-items:baseline;border-radius:6px;padding:3px 8px;background:var(--card)}
.b15-cov .cards div.none{background:none;border:1.5px dashed color-mix(in srgb,var(--no) 75%,transparent)}
.b15-cov .cards i{font-style:normal;font-size:12px;color:var(--mute);margin-left:auto;white-space:nowrap}.b15-cov .cards .none i{color:var(--no);font-weight:400}
.b15-cov .legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:var(--mute);margin-top:8px}.b15-cov .legend i{display:inline-block;width:22px;height:12px;vertical-align:-1px;margin-right:6px}
.b15-cov .legend .a{background:var(--blue);border-radius:3px}
@media(max-width:700px){.b15-cov .side{grid-template-columns:minmax(0,1fr)}}`;

const controls = [
  { key: "what", label: "Count", type: "choice", value: "models", options: [["models", "Models by room"], ["cards", "Cards by group"]] },
  { key: "order", label: "Order", type: "choice", value: "gap", options: [["gap", "Most missing"], ["share", "Least covered"], ["name", "A to Z"]] },
  { key: "bars", label: "Bar length", type: "choice", value: "count", options: [["count", "Number of items"], ["share", "Share of target"]] },
  { key: "grow", label: "Sample targets", type: "range", min: 0.5, max: 6, step: 0.5, value: 1, format: (v) => `× ${v}` },
];

async function countCards() {
  const list = await (await fetch(new URL("../../data/strategies.json", import.meta.url))).json(), groups = new Map();
  for (const s of list) { if (!groups.has(s.groupName)) groups.set(s.groupName, []); groups.get(s.groupName).push({ name: s.title, built: !!window.EXAMPLES?.[s.id] }); }
  return [...groups].map(([name, items]) => ({ name, items, have: items.filter((i) => i.built).length, target: items.length }));
}

async function body(root, { state }) {
  const wrap = el("div", { className: "b15 b15-cov" }), top = el("div", { className: "sum" }), rows = el("div", { className: "rows" }), detail = el("div", { className: "pt-card" }), note = el("p", { className: "fine" });
  root.append(el("style", { textContent: CSS }), wrap);
  const wait = el("p", { className: "pt-status", textContent: "Counting…" });
  wrap.append(wait);
  const [cards, answers] = await Promise.all([countCards(), Promise.all(MODELS.map(async (m) => { try { return [m.id, (await fetch(m.url, { method: "HEAD" })).ok]; } catch { return [m.id, false]; } }))]);
  wait.remove();
  if (!wrap.isConnected) return {};
  const there = new Map(answers), targets = { ...TARGETS }, pick = { models: "Kitchen", cards: null };
  let booth = null, photos = null, dead = false, asked = 0;
  const pics = new Map();
  const models = () => Object.entries(ROOMS).map(([name, ids]) => ({ name, ids: ids.filter((i) => there.get(i)), have: ids.filter((i) => there.get(i)).length, target: Math.max(1, Math.round(targets[name] * state.grow)) }));
  wrap.append(top, el("div", { className: "side" },
    el("div", { className: "pt-card" }, rows, el("div", { className: "legend" }, el("span", {}, el("i", { className: "a" }), "Exists"), el("span", {}, el("i", { className: "track", style: "height:12px" }), "Missing, up to the target"))), detail), note);

  async function picture(id) {
    if (!pics.has(id)) pics.set(id, (async () => {
      const object = await loadUpright(id);
      if (dead) { disposeScene(object); return null; }
      booth ??= makeBooth(); photos ??= makePhotos(booth, { floor: 0xbdb9b0 });
      const c = canvasOf(150);
      photos.put(object);
      photos.shoot(c, { yaw: 0, pitch: 0.22, pad: 1.2 });
      disposeScene(object);
      return c;
    })());
    return pics.get(id);
  }
  async function showModels(r) {
    const mine = ++asked, missing = Math.max(0, r.target - r.have), shown = Math.min(missing, 18);
    const slots = r.ids.map((id) => ({ id, box: el("div", { className: "slot", style: "min-height:92px" }, modelOf(id).name) }));
    detail.replaceChildren(el("h3", { textContent: `${r.name}: ${r.have} here, ${missing} missing` }),
      el("div", { className: "grid" }, ...slots.map((s) => s.box), ...Array.from({ length: shown }, (_, i) => el("div", { className: "slot none", textContent: i === shown - 1 && missing > shown ? `and ${missing - shown + 1} more` : "missing" }))));
    for (const s of slots) { const c = await picture(s.id); if (dead || mine !== asked) return; if (c) { c.setAttribute("aria-hidden", "true"); s.box.prepend(c); } }
  }
  function showCards(g) {
    asked++;
    detail.replaceChildren(el("h3", { textContent: `${g.name}: ${g.have} of ${g.target} have a live example` }),
      el("div", { className: "cards" }, ...[...g.items].sort((a, b) => a.built - b.built).map((i) => el("div", { className: i.built ? "" : "none" }, i.name, el("i", { textContent: i.built ? "live" : "missing" })))));
  }
  function render(focus) {
    const on = state.what, list = on === "models" ? models() : [...cards], gap = (r) => Math.max(0, r.target - r.have), share = (r) => r.have / r.target;
    list.sort((a, b) => (state.order === "gap" ? gap(b) - gap(a) : state.order === "share" ? share(a) - share(b) : 0) || a.name.localeCompare(b.name));
    const have = list.reduce((n, r) => n + r.have, 0), goal = list.reduce((n, r) => n + r.target, 0), miss = list.reduce((n, r) => n + gap(r), 0), long = Math.max(...list.map((r) => Math.max(r.target, r.have)));
    top.replaceChildren(el("b", { textContent: `${have} of ${goal}` }), el("span", { textContent: `${on === "models" ? "models" : "cards with a live example"}, ${miss} missing` }), ...(on === "models" ? [sample("Targets are sample data")] : []));
    pick.cards ??= list[0].name;
    if (!list.some((r) => r.name === pick[on])) pick[on] = list[0].name;
    rows.replaceChildren(...list.map((r) => {
      const wide = state.bars === "count" ? (r.target / long) * 100 : 100, full = r.have >= r.target;
      const b = make("button", { type: "button" }, el("div", { className: "head" }, el("b", { textContent: r.name }), el("span", {}, `${r.have} of ${r.target}`, full ? "" : r.have ? `, ${gap(r)} missing` : ", ", r.have ? "" : el("em", { textContent: "empty" }))),
        el("div", { className: full ? "track full" : "track", style: `width:${wide}%` }, el("div", { className: "fill", style: `width:${r.have ? `calc(${Math.min(100, share(r) * 100)}% + 2px)` : 0}` })));
      b.setAttribute("aria-pressed", r.name === pick[on]);
      b.style.cssText = "background:none;color:inherit";
      b.addEventListener("click", () => { pick[on] = r.name; render(); });
      const line = el("div", { className: r.name === pick[on] ? "line on" : "line" }, b);
      if (on === "models") {
        const input = make("input", { type: "number", min: 1, max: 999, value: r.target, ariaLabel: `Sample target for ${r.name}` });
        input.addEventListener("change", () => { targets[r.name] = Math.max(1, Math.min(999, Number(input.value) || 1)) / state.grow; render(r.name); });
        line.append(el("label", { className: "goal" }, "Target", input));
        if (focus === r.name) queueMicrotask(() => input.focus());
      } else line.style.gridTemplateColumns = "minmax(0,1fr)";
      return line;
    }));
    const chosen = list.find((r) => r.name === pick[on]);
    if (on === "models") showModels(chosen); else showCards(chosen);
    note.textContent = on === "models"
      ? `Counted when this opened: ${[...there.values()].filter(Boolean).length} of ${there.size} listed model files answered. A page can't list a folder, so a new file only counts once it is added to this card's list. Each model is put in one room by hand: the cigarettes are under Living room, the spray paints under Garage.`
      : "Counted when this opened: every card in data/strategies.json, and whether the site has a live example registered for it. Here the target is real: all the cards in the group.";
  }
  render();
  return { update() { render(); }, dispose() { dead = true; photos?.free(); booth?.free(); } };
}

const lesson = {
  id: "coverage-tracking",
  title: "Coverage tracking",
  intro: "Two real counts: the model files in this project sorted into rooms, and the cards in this site by group. The model targets are made up, and you can change them. The card targets are real.",
  look: "Find the biggest gap without reading a number. Does the answer change between number of items and share of target? Set the sample targets to × 6: which rooms still look fine? Pick a room and judge whether five spray paints should count as five.",
  controls,
  body,
};

export async function mount(stage) {
  const rows = Object.entries(ROOMS).map(([name, ids]) => ({ name, have: ids.length, target: TARGETS[name] })).sort((a, b) => b.target - b.have - (a.target - a.have)).slice(0, 5);
  const box = el("div", { style: "width:100%;padding:46px 12px 40px;display:grid;gap:5px;align-content:center;height:100%" });
  for (const r of rows) box.append(el("div", { style: "display:grid;grid-template-columns:84px 1fr 34px;gap:6px;align-items:center;font-size:12px;line-height:1" }, el("span", { textContent: r.name }),
    el("span", { style: `position:relative;display:block;height:13px;width:${(r.target / 20) * 100}%;border:1.5px dashed light-dark(#b3301a,#ff9c84);border-radius:3px;overflow:hidden;background:repeating-linear-gradient(135deg,light-dark(#f3cfc6,#532b22) 0 4px,transparent 4px 9px)` }, el("span", { style: `position:absolute;inset:-2px auto -2px -2px;width:${(r.have / r.target) * 100}%;background:var(--blue)` })),
    el("span", { style: "text-align:right;font-variant-numeric:tabular-nums", textContent: `${r.have}/${r.target}` })));
  const tag = sample("Sample targets");
  tag.style.cssText = "position:absolute;right:8px;bottom:8px;background:var(--bg)";
  mountCard(stage, el("div", { style: "width:100%;height:100%;position:relative;display:grid" }, box, tag), lesson);
}
