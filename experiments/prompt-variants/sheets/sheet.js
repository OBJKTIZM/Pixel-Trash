// Blind rating sheets: one page for each object, its eight models (the seven prompts and scout's first take) in a
// shuffled order under numbers, with no measurements. The order is drawn once and kept in ratings.json, so it stays
// put across visits. Ratings save to ratings.json through tools/serve.mjs as they are made. The summary reveals which
// prompt made which, and averages by prompt. Adapted from spec-weight's sheets (2026-12-09).
const PROMPTS = { a: "A. Control", b: "B. No story", c: "C. No style line", d: "D. No self-check", e: "E. Fewer triangles", f: "F. Fresh prompt", g: "G. Bare bones", s: "Scout's first take (control)" };
const OBJECTS = { "rotary phone": "small", toaster: "small", "fire extinguisher": "medium", "teddy bear": "medium" };
const VIEWS = [["hero", "front"], ["back", "back"], ["top", "top"], ["near", null]];
const JUDGED = { small: "0.6 m", medium: "2 m" };
const SCALES = [["charm", "Charm"], ["reads", null], ["texture", "Texture"], ["form", "Shape and form"]];
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Every picture, scout's first takes too, is drawn by this experiment's stage, so all eight match (tools/shoot.mjs).
// With the wireframe on, the same view with every triangle's edges drawn over it (2026-12-09, the owner's ask).
let wired = false;
const viewOf = {};   // each card's view, kept when the page redraws
const pic = (object, key, view) => `../models/${slug(`${object} ${key}`)}-${view}${wired ? "-wire" : ""}.png`;

const objects = Object.keys(OBJECTS), keys = Object.keys(PROMPTS);
const fetchJson = (url) => fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
const [variants, saved] = await Promise.all([fetchJson("../results/variants.json"), fetchJson("ratings.json")]);
const resultOf = (object, key) => variants[`${object} ${key}`];
const state = saved?.models ? saved : { started: new Date().toISOString(), order: {}, models: {}, revealed: false };
for (const o of objects) {
  if (state.order[o]) continue;
  const order = [...keys];
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  state.order[o] = order;
}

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
save();   // keeps the order drawn on the first visit

const pages = [...objects.map((o) => ({ kind: "object", object: o })), { kind: "reveal" }];
const modelKey = (o, k) => `${o}|${k}`;
const rated = (r) => r && SCALES.every(([s]) => r[s]);
const objectDone = (o) => keys.every((k) => rated(state.models[modelKey(o, k)]));
const leftCount = () => objects.reduce((n, o) => n + keys.filter((k) => !rated(state.models[modelKey(o, k)])).length, 0);

let at = Math.max(0, pages.findIndex((p) => p.kind === "object" && !objectDone(p.object)));
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };

function rail() {
  const r = document.getElementById("rail");
  r.replaceChildren();
  pages.forEach((p, i) => {
    if (p.kind === "reveal") r.append(el("hr"));
    const done = p.kind === "object" ? objectDone(p.object) : !leftCount();
    const a = el("a", { href: "#", className: done ? "done" : "" }, el("span", { className: "dot" }), p.kind === "object" ? p.object : "Summary");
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

const count = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
function facts(object, key) {
  const r = resultOf(object, key);
  if (!r || r.failed) return el("div", { className: "facts", textContent: r?.failed ? `Failed: ${r.failed}` : "Not built" });
  const tex = (r.textures || []).map((t) => t.size.join("×")).join(", ") || "none";
  return el("div", { className: "facts", textContent: `${count(r.triangles, "triangle")} · textures ${tex} · ${r.sizeMm.join(" × ")} mm` });
}

function objectPage(object) {
  const a = /^[aeiou]/i.test(object) ? "an" : "a";
  const main = el("main", { id: "main" },
    el("h1", { textContent: object }),
    wireToggle(),
    el("p", { className: "lead", textContent: `Eight models of ${a} ${object}, in a shuffled order. Rate each on its own, 1 to 5. Click a picture or a view to turn it; "at ${JUDGED[OBJECTS[object]]}" shows it at its real size from the distance it's judged at. Which prompt made which shows on the summary, once you reveal it.` }));
  const grid = el("div", { className: "grid" });
  state.order[object].forEach((key, i) => {
    const tris = resultOf(object, key)?.triangles;
    const r = (state.models[modelKey(object, key)] ||= {});
    let view = viewOf[modelKey(object, key)] ?? 0;
    const img = el("img", { src: pic(object, key, "hero"), alt: `${object}, model ${i + 1}` });
    const box = el("div", { className: "pic" }, img);
    const views = el("div", { className: "views" });
    const show = (v) => {
      view = viewOf[modelKey(object, key)] = v;
      img.src = pic(object, key, VIEWS[v][0]);
      img.className = VIEWS[v][0] === "near" ? "real" : "";
      [...views.children].forEach((b, j) => b.setAttribute("aria-pressed", j === v));
    };
    VIEWS.forEach(([, word], v) => { const b = el("button", { type: "button", textContent: word || `at ${JUDGED[OBJECTS[object]]}` }); b.onclick = () => show(v); views.append(b); });
    box.onclick = () => show((view + 1) % VIEWS.length);
    show(view);
    const noteInput = el("input", { className: "note", placeholder: "Note, if anything stands out", value: r.note || "" });
    noteInput.oninput = () => { r.note = noteInput.value; save(); };
    const rate = el("div", { className: "rate" });
    for (const [s, word] of SCALES) rate.append(el("span", { textContent: word || `Reads as ${a} ${object}` }), scale(r[s], (n) => (r[s] = n)));
    grid.append(el("div", { className: "card" },
      el("div", { className: "head" }, el("span", { className: "label", textContent: `Model ${i + 1}` }), state.revealed ? el("span", { className: "prompt", textContent: PROMPTS[key] }) : null),
      box, el("div", { className: "under" }, views, Number.isFinite(tris) ? el("span", { className: "tris", textContent: count(tris, "triangle") }) : null), rate, noteInput,
      state.revealed ? facts(object, key) : null));
  });
  main.append(grid);
  return main;
}

const mean = (xs) => (xs.length ? (xs.reduce((x, y) => x + y, 0) / xs.length).toFixed(1) : "–");
const median = (xs) => { const s = xs.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)].toLocaleString() : "–"; };
// The wireframe toggle, on every object page; W does the same. It stays as set from page to page.
function wireToggle() {
  const b = el("button", { type: "button", className: "wire-toggle", textContent: "Wireframe" });
  b.setAttribute("aria-pressed", wired);
  b.onclick = () => setWire(!wired);
  return b;
}
function setWire(on) {
  wired = on;
  const y = scrollY;
  draw();
  scrollTo(0, y);
}

function revealPage() {
  const main = el("main", { id: "main" }, el("h1", { textContent: "Summary" }));
  const n = leftCount();
  if (!state.revealed) {
    const button = el("button", { type: "button", className: "reveal", textContent: "Reveal which prompt made which" });
    button.onclick = () => { state.revealed = true; save(); draw(); };
    main.append(el("p", { className: "lead", textContent: n ? `${n} of ${objects.length * keys.length} models aren't rated yet. Revealing now ends the blind rating for those.` : "Every model is rated." }), button);
    return main;
  }
  main.append(el("p", { className: "lead", textContent: n ? `Averages so far: ${n} models aren't rated yet.` : "Every model is rated. Averages over the four objects." }));
  const t = el("table", {}, el("tr", {}, ...["Prompt", "Charm", "Reads as it", "Texture", "Shape and form", "Triangles (median)"].map((h) => el("th", { textContent: h }))));
  for (const k of keys) {
    const rs = objects.map((o) => state.models[modelKey(o, k)]).filter(Boolean);
    t.append(el("tr", {}, ...[PROMPTS[k], ...SCALES.map(([s]) => mean(rs.map((r) => r[s]).filter(Boolean))), median(objects.map((o) => resultOf(o, k)?.triangles))].map((v) => el("td", { textContent: v }))));
  }
  main.append(t);
  return main;
}

function draw() {
  const p = pages[at];
  document.getElementById("main").replaceWith(p.kind === "object" ? objectPage(p.object) : revealPage());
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
  if (e.key === "w" || e.key === "W") setWire(!wired);
});
draw();
