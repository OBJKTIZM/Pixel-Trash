// Rating sheets: every level of one object side by side, named, with its measurements.
// Not blind: the owner knows the models and specs well enough to tell the levels apart (2026-12-07), so they are named.
// Ratings save to ratings.json through tools/serve.mjs as they are made. The summary averages them by level.
const LEVELS = { bare: "Bare prompt", card: "Pack card", full: "Full spec, clean", "full-damaged": "Full spec, damaged" };
const VIEWS = [["hero", "front"], ["back", "back"], ["top", "top"], ["near", null]];
const JUDGED = { tiny: "0.6 m", small: "0.6 m", medium: "2 m", large: "3 m" };
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pic = (level, object, view) => `../models/${level}/${slug(object)}-${view}.png`;

const sources = await (await fetch("../tools/sources.json", { cache: "no-store" })).json();
const objects = Object.keys(sources);
const levelsOf = (o) => (sources[o].full ? ["bare", "card", "full", "full-damaged"] : ["bare", "card"]);
const both = objects.filter((o) => sources[o].full);
const results = Object.fromEntries(await Promise.all(Object.keys(LEVELS).map(async (l) => [l, await fetch(`../results/${l}.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : {}))])));
const saved = await fetch("ratings.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const state = saved || { started: new Date().toISOString(), models: {}, sets: {} };

// Saving: a moment after each change.
let timer;
const note = Object.assign(document.createElement("div"), { className: "saved" });
document.body.append(note);
function save() {
  clearTimeout(timer);
  note.textContent = "Saving…";
  timer = setTimeout(async () => {
    const r = await fetch("ratings.json", { method: "POST", body: JSON.stringify(state, null, 2) }).catch(() => null);
    note.textContent = r?.ok ? "Saved" : "Not saved: is tools/serve.mjs running?";
  }, 400);
}

const pages = [...objects.map((o) => ({ kind: "object", object: o })), { kind: "sets" }, { kind: "reveal" }];
const modelKey = (o, l) => `${o}|${l}`;
const rated = (r) => r && r.charm && r.reads;
const objectDone = (o) => levelsOf(o).every((l) => rated(state.models[modelKey(o, l)]));
const setsDone = () => Object.keys(LEVELS).every((l) => state.sets[l]?.style);
const leftCount = () => objects.reduce((n, o) => n + levelsOf(o).filter((l) => !rated(state.models[modelKey(o, l)])).length, 0);

let at = Math.max(0, pages.findIndex((p) => p.kind === "object" && !objectDone(p.object)));
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };

function rail() {
  const r = document.getElementById("rail");
  r.replaceChildren();
  pages.forEach((p, i) => {
    if (p.kind === "sets") r.append(el("hr"));
    const done = p.kind === "object" ? objectDone(p.object) : p.kind === "sets" ? setsDone() : !leftCount() && setsDone();
    const name = p.kind === "object" ? p.object : p.kind === "sets" ? "The sets" : "Summary";
    const a = el("a", { href: "#", className: done ? "done" : "" }, el("span", { className: "dot" }), name);
    if (i === at) a.setAttribute("aria-current", "page");
    a.onclick = (e) => { e.preventDefault(); go(i); };
    r.append(a);
  });
}

function scale(value, set) {
  const s = el("div", { className: "scale" });
  for (let n = 1; n <= 5; n++) {
    const b = el("button", { type: "button", textContent: n, className: value === n ? "on" : "", title: n === 1 ? "Poor" : n === 5 ? "Great" : "" });
    b.onclick = () => { set(n); save(); draw(); };
    s.append(b);
  }
  return s;
}

function facts(level, object) {
  const r = results[level]?.[object];
  if (!r || r.failed) return el("div", { className: "facts", textContent: r?.failed ? `Failed: ${r.failed}` : "No measurements" });
  const tex = r.textures.map((t) => t.size.join("×")).join(", ") || "none";
  const count = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  return el("div", { className: "facts", textContent: `${count(r.triangles, "triangle")} · ${count(r.meshes, "mesh", "meshes")} · ${count(r.materials.length, "material")} · textures ${tex} · ${r.sizeMm.join(" × ")} mm` });
}

function objectPage(object) {
  const levels = levelsOf(object);
  const main = el("main", { id: "main" },
    el("h1", { textContent: object }),
    el("p", { className: "lead", textContent: `Rate each one on its own, 1 to 5. Click a picture or a view to turn it. "At ${JUDGED[sources[object].class]}" shows it at its real size from the distance it's judged at.` }));
  if (!sources[object].full) main.append(el("p", { className: "lead", textContent: "The library has no spec for this one yet, so only the bare prompt and the pack show." }));
  const grid = el("div", { className: "grid" });
  levels.forEach((level) => {
    const key = modelKey(object, level), r = (state.models[key] ||= {});
    let view = 0;
    const img = el("img", { src: pic(level, object, "hero"), alt: `${object}, ${LEVELS[level]}` });
    const box = el("div", { className: "pic" }, img);
    const views = el("div", { className: "views" });
    const show = (v) => {
      view = v;
      img.src = pic(level, object, VIEWS[v][0]);
      img.className = VIEWS[v][0] === "near" ? "real" : "";
      [...views.children].forEach((b, j) => b.setAttribute("aria-pressed", j === v));
    };
    VIEWS.forEach(([, word], v) => { const b = el("button", { type: "button", textContent: word || `at ${JUDGED[sources[object].class]}` }); b.onclick = () => show(v); views.append(b); });
    box.onclick = () => show((view + 1) % VIEWS.length);
    show(0);
    const noteInput = el("input", { className: "note", placeholder: "Note, if anything stands out", value: r.note || "" });
    noteInput.oninput = () => { r.note = noteInput.value; save(); };
    grid.append(el("div", { className: "card" },
      el("div", { className: "head" }, el("span", { className: "label", textContent: LEVELS[level] })),
      box, views,
      el("div", { className: "rate" },
        el("span", { textContent: "Charm" }), scale(r.charm, (n) => (r.charm = n)),
        el("span", { textContent: `Reads as ${/^[aeiou]/i.test(object) ? "an" : "a"} ${object}` }), scale(r.reads, (n) => (r.reads = n))),
      noteInput,
      facts(level, object)));
  });
  main.append(grid);
  return main;
}

function setsPage() {
  const main = el("main", { id: "main" },
    el("h1", { textContent: "The sets" }),
    el("p", { className: "lead", textContent: `Each set is one way of making the same ${both.length} objects. Rate how much each set looks like one style, as if the models came from one game.` }));
  Object.keys(LEVELS).forEach((level) => {
    const r = (state.sets[level] ||= {});
    const noteInput = el("input", { className: "note", placeholder: "Note, if anything stands out", value: r.note || "" });
    noteInput.oninput = () => { r.note = noteInput.value; save(); };
    main.append(el("div", { className: "set" },
      el("div", { className: "head" }, el("span", { className: "label", textContent: LEVELS[level] })),
      el("div", { className: "strip" }, ...both.map((o) => el("img", { src: pic(level, o, "hero"), alt: o, title: o }))),
      el("div", { className: "rate" }, el("span", { textContent: "Looks like one style" }), scale(r.style, (n) => (r.style = n))),
      noteInput));
  });
  return main;
}

const mean = (xs) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : "–");
function revealPage() {
  const main = el("main", { id: "main" }, el("h1", { textContent: "Summary" }));
  const n = leftCount();
  main.append(el("p", { className: "lead", textContent: n ? `Averages so far. ${n} models aren't rated yet.` : "Every model is rated." }));
  const table = (title, objs, levels) => {
    const t = el("table", {}, el("tr", {}, ...["Level", "Charm", "Reads as it", "Style", "Triangles (median)"].map((h) => el("th", { textContent: h }))));
    for (const l of levels) {
      const rs = objs.map((o) => state.models[modelKey(o, l)]).filter(Boolean);
      const tris = objs.map((o) => results[l]?.[o]?.triangles).filter(Number.isFinite).sort((a, b) => a - b);
      t.append(el("tr", {}, ...[LEVELS[l], mean(rs.map((r) => r.charm).filter(Boolean)), mean(rs.map((r) => r.reads).filter(Boolean)), objs === both ? (state.sets[l]?.style ?? "–") : "", tris.length ? tris[Math.floor(tris.length / 2)].toLocaleString() : "–"].map((v) => el("td", { textContent: v }))));
    }
    main.append(el("h2", { textContent: title }), t);
  };
  table(`The ${both.length} objects with all four`, both, Object.keys(LEVELS));
  const small = objects.filter((o) => !sources[o].full);
  table(`The ${small.length} small objects`, small, ["bare", "card"]);
  return main;
}

function draw() {
  const p = pages[at];
  document.getElementById("main").replaceWith(p.kind === "object" ? objectPage(p.object) : p.kind === "sets" ? setsPage() : revealPage());
  const main = document.getElementById("main"), back = el("button", { type: "button", textContent: "← Back" }), next = el("button", { type: "button", textContent: "Next →" });
  back.disabled = at === 0; next.disabled = at === pages.length - 1;
  back.onclick = () => go(at - 1); next.onclick = () => go(at + 1);
  main.append(el("div", { className: "pager" }, back, el("span", { textContent: `${at + 1} of ${pages.length}` }), next));
  rail();
}
function go(i) { at = Math.max(0, Math.min(pages.length - 1, i)); draw(); scrollTo(0, 0); }
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.key === "ArrowRight") go(at + 1);
  if (e.key === "ArrowLeft") go(at - 1);
});
draw();
