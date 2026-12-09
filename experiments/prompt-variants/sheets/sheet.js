// Blind rating sheets: one page for each object, its eight models (the seven prompts and scout's first take) in a
// shuffled order under numbers, with no measurements. The order is drawn once and kept in ratings.json, so it stays
// put across visits. Ratings save to ratings.json through tools/serve.mjs as they are made. The summary reveals which
// prompt made which, and averages by prompt. Adapted from spec-weight's sheets (2026-12-09).
// Round 2 (?round=2, 2026-12-09): the control against the control with a target (H), several takes of each, on
// round 1's objects and four new ones. Its own ratings file, ratings-2.json; the summary compares the two groups.
// Round 3 (?round=3): a detail ladder, the control on the rotary phone at 300, 600 and 1,200 triangles. Its counts stay
// hidden until the reveal, since the count is what is being tested.
// Round 4 (?round=4): the joins line (J) against the control, on the teddy bear.
const ROUND = { 2: 2, 3: 3, 4: 4 }[new URLSearchParams(location.search).get("round")] || 1;
const OLD = { "rotary phone": "small", toaster: "small", "fire extinguisher": "medium", "teddy bear": "medium" };
const ROUNDS = {
  1: {
    file: "ratings.json", objects: OLD, keysOf: () => [..."abcdefgs"],
    names: { a: "A. Control", b: "B. No story", c: "C. No style line", d: "D. No self-check", e: "E. Fewer triangles", f: "F. Fresh prompt", g: "G. Bare bones", s: "Scout's first take (control)" },
  },
  2: {
    file: "ratings-2.json", objects: { ...OLD, "car battery": "small", "gas mask": "small", "watering can": "medium", boombox: "medium" },
    keysOf: (o) => (o in OLD ? ["a", "s", "h", "h2", "h3"] : ["a", "a2", "s", "h", "h2"]),
    names: { a: "A. Control", a2: "A. Control, second take", s: "Scout's take (control)", h: "H. Control with a target", h2: "H, second take", h3: "H, third take" },
    groups: [["Control (A and scout's)", ["a", "a2", "s"]], ["Control with a target (H)", ["h", "h2", "h3"]]],
  },
  3: {
    file: "ratings-3.json", objects: { "rotary phone": "small" }, keysOf: () => ["a", "s", "a3", "600a", "600b", "600c", "1200a", "1200b", "1200c"],
    names: { a: "300: A (round 1)", s: "300: scout's take", a3: "300: third take", "600a": "600: first take", "600b": "600: second take", "600c": "600: third take", "1200a": "1,200: first take", "1200b": "1,200: second take", "1200c": "1,200: third take" },
    groups: [["300 triangles", ["a", "s", "a3"]], ["600 triangles", ["600a", "600b", "600c"]], ["1,200 triangles", ["1200a", "1200b", "1200c"]]],
    hideCounts: true,
  },
  4: {
    file: "ratings-4.json", objects: { "teddy bear": "medium" }, keysOf: () => ["a", "s", "a2", "j", "j2", "j3"],
    names: { a: "A. Control (round 1)", s: "Scout's take (control)", a2: "A. Control, second take", j: "J. Control with a joins line", j2: "J, second take", j3: "J, third take" },
    groups: [["Control (A and scout's)", ["a", "s", "a2"]], ["Control with a joins line (J)", ["j", "j2", "j3"]]],
  },
}[ROUND];
const PROMPTS = ROUNDS.names, OBJECTS = ROUNDS.objects, keysOf = ROUNDS.keysOf;
const VIEWS = [["hero", "front"], ["back", "back"], ["top", "top"], ["near", null]];
const JUDGED = { small: "0.6 m", medium: "2 m" };
const SCALES = [["charm", "Charm"], ["reads", null], ["texture", "Texture"], ["form", "Shape and form"]];
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Every picture, scout's first takes too, is drawn by this experiment's stage, so all eight match (tools/shoot.mjs).
// With the wireframe on, the same view with every triangle's edges drawn over it (2026-12-09, the owner's ask).
let wired = false;
const viewOf = {};   // each card's view, kept when the page redraws
const pic = (object, key, view) => `../models/${slug(`${object} ${key}`)}-${view}${wired ? "-wire" : ""}.png`;

const objects = Object.keys(OBJECTS), keys = Object.keys(PROMPTS);   // keys: every prompt in the round
const fetchJson = (url) => fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
const [variants, saved] = await Promise.all([fetchJson("../results/variants.json"), fetchJson(ROUNDS.file)]);
const resultOf = (object, key) => variants[`${object} ${key}`];
const state = saved?.models ? saved : { started: new Date().toISOString(), order: {}, models: {}, revealed: false };
for (const o of objects) {
  if (state.order[o]) continue;
  const order = keysOf(o);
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
    const r = await fetch(ROUNDS.file, { method: "POST", body: JSON.stringify(state, null, 2) }).catch(() => null);
    note.textContent = r?.ok ? "Saved" : "Not saved: is tools/serve.mjs running?";
  }, 400);
}
save();   // keeps the order drawn on the first visit

const pages = [...objects.map((o) => ({ kind: "object", object: o })), { kind: "reveal" }];
const modelKey = (o, k) => `${o}|${k}`;
const rated = (r) => r && SCALES.every(([s]) => r[s]);
const objectDone = (o) => keysOf(o).every((k) => rated(state.models[modelKey(o, k)]));
const leftCount = () => objects.reduce((n, o) => n + keysOf(o).filter((k) => !rated(state.models[modelKey(o, k)])).length, 0);
const total = objects.reduce((n, o) => n + keysOf(o).length, 0);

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
  // The other round's sheets
  r.append(el("hr"), ...[1, 2, 3, 4].filter((n) => n !== ROUND).map((n) => el("a", { href: n === 1 ? "./" : `./?round=${n}`, className: "other-round" }, `Round ${n}`)));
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
    el("h1", { textContent: ROUND > 1 ? `${object} · round ${ROUND}` : object }),
    wireToggle(),
    el("p", { className: "lead", textContent: `${["Five", "Six", "Seven", "Eight", "Nine"][keysOf(object).length - 5] || keysOf(object).length} models of ${a} ${object}, in a shuffled order. Rate each on its own, 1 to 5. Click a picture or a view to turn it; "at ${JUDGED[OBJECTS[object]]}" shows it at its real size from the distance it's judged at. Which prompt made which shows on the summary, once you reveal it.` }));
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
      box, el("div", { className: "under" }, views, Number.isFinite(tris) && !(ROUNDS.hideCounts && !state.revealed) ? el("span", { className: "tris", textContent: count(tris, "triangle") }) : null), rate, noteInput,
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
    main.append(el("p", { className: "lead", textContent: n ? `${n} of ${total} models aren't rated yet. Revealing now ends the blind rating for those.` : "Every model is rated." }), button);
    return main;
  }
  if (ROUNDS.groups) return groupSummary(main, n);
  main.append(el("p", { className: "lead", textContent: n ? `Averages so far: ${n} models aren't rated yet.` : "Every model is rated. Averages over the four objects." }));
  const t = el("table", {}, el("tr", {}, ...["Prompt", "Charm", "Reads as it", "Texture", "Shape and form", "Triangles (median)"].map((h) => el("th", { textContent: h }))));
  for (const k of keys) {
    const rs = objects.map((o) => state.models[modelKey(o, k)]).filter(Boolean);
    t.append(el("tr", {}, ...[PROMPTS[k], ...SCALES.map(([s]) => mean(rs.map((r) => r[s]).filter(Boolean))), median(objects.map((o) => resultOf(o, k)?.triangles))].map((v) => el("td", { textContent: v }))));
  }
  main.append(t);
  return main;
}

// Round 2: the control's takes against the target's, over every object and then object by object.
function groupSummary(main, n) {
  main.append(el("p", { className: "lead", textContent: `${n ? `Averages so far: ${n} models aren't rated yet. ` : "Every model is rated. "}Each group is every take of its prompt; "all" is the four scales together.` }));
  const all = (r) => SCALES.map(([s]) => r[s]).filter(Boolean);
  const head = (...hs) => el("tr", {}, ...hs.map((h) => el("th", { textContent: h })));
  const t = el("table", {}, head("Group", "Charm", "Reads as it", "Texture", "Shape and form", "All", "Triangles, small (median)", "Triangles, medium (median)"));
  for (const [name, ks] of ROUNDS.groups) {
    const pairs = objects.flatMap((o) => keysOf(o).filter((k) => ks.includes(k)).map((k) => [o, k]));
    const rs = pairs.map(([o, k]) => state.models[modelKey(o, k)]).filter(Boolean);
    t.append(el("tr", {}, ...[name, ...SCALES.map(([s]) => mean(rs.map((r) => r[s]).filter(Boolean))), mean(rs.flatMap(all)), ...["small", "medium"].map((size) => median(pairs.filter(([o]) => OBJECTS[o] === size).map(([o, k]) => resultOf(o, k)?.triangles)))].map((v) => el("td", { textContent: v }))));
  }
  const byObject = el("table", {}, head("Object", ...ROUNDS.groups.flatMap(([name]) => [name.replace(/ \(.*/, ""), "triangles"])));
  for (const o of objects) {
    const cells = ROUNDS.groups.flatMap(([, ks]) => {
      const mine = keysOf(o).filter((k) => ks.includes(k));
      return [mean(mine.flatMap((k) => all(state.models[modelKey(o, k)] || {}))), median(mine.map((k) => resultOf(o, k)?.triangles))];
    });
    byObject.append(el("tr", {}, ...[o, ...cells].map((v) => el("td", { textContent: v }))));
  }
  main.append(t, el("h2", { textContent: "Object by object" }), byObject);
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
