/* Viewer, search and API: an item page over the real models, and the JSON a program would get for the same thing. */
import { createViewer } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { disposeScene, makeBooth } from "./lib/pilotb-booth.js";
import { parseGlb, readGlb } from "./lib/b13-glb.js";
import { STYLE, calm, copyText, el, jsonOf, kb, mark, num, nums, oncePerFrame, sample, save, sizeText } from "./lib/b18-kit.js";
import { ITEMS, ROOMS, allFacts, itemOf, loadItem, makeStudio } from "./lib/b18-library.js";
import { SORTS, respond } from "./lib/b18-api.js";

const CSS = `.b18-vsa{display:grid;grid-template-columns:minmax(220px,268px) minmax(0,1fr) minmax(280px,372px);gap:16px;align-items:start}
.b18-vsa>section{display:grid;gap:10px;align-content:start}
.b18-list{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;grid-auto-rows:max-content;max-height:420px;overflow-y:auto;padding:3px;margin:-3px}
.pt-lesson .b18-list button{display:grid;gap:3px;padding:0 0 4px;border-radius:8px;min-height:0;font-size:12px;line-height:1.2;overflow:hidden;align-content:start;background:var(--g1);border:2px solid transparent;color:var(--ink);text-align:center}
.pt-lesson .b18-list button[aria-pressed=true]{border-color:var(--blue);background:var(--g1);color:var(--ink)}
.b18-list i{display:block;aspect-ratio:1;background:var(--g2)}.b18-list canvas{width:100%;height:100%;object-fit:cover}.b18-list span{padding:0 3px;overflow-wrap:anywhere}
.b18-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.b18-vsa .pt-viewer{grid-template-columns:1fr}.b18-vsa .pt-cell{height:clamp(220px,55vh,590px)}
.b18-sliders{display:grid;gap:8px}.b18-vsa .pt-range{min-height:0}.b18-vsa .pt-range input{width:100%}
.b18-json{max-height:430px;overflow:auto}.b18-json:focus-visible{outline:3px solid var(--blue)}
.b18-req{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px;align-items:center}.b18-req b{font:400 13px ui-monospace,Menlo,monospace}.b18 .b18-req input{font:13px ui-monospace,Menlo,monospace}
@media(max-width:1000px){.b18-vsa{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.b18-vsa>section:last-child{grid-column:1/-1}}
@media(max-width:700px){.b18-sliders{grid-template-columns:1fr 1fr}.b18-vsa{grid-template-columns:minmax(0,1fr)}.b18-list{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:88px;overflow-x:auto;max-height:none;padding-bottom:8px}.b18-json{max-height:300px}}`;

async function body(root, { state }) {
  const facts = await allFacts(), all = Object.values(facts), most = Math.ceil(Math.max(...all.map((f) => f.tris)) / 50) * 50, longest = Math.ceil(Math.max(...all.flatMap((f) => f.size)) * 20) * 5;
  let item = itemOf("tin"), dead = false, turn = 0, showing = "item";

  /* Search */
  const q = el("input", { type: "search", placeholder: "Try can, red, or broken", ariaLabel: "Search the models" });
  const pick = (label, options) => { const s = el("select", { ariaLabel: label }, ...options.map(([v, t]) => el("option", { value: v, textContent: t }))); return [s, el("label", {}, el("span", { textContent: label }), s)]; };
  const [room, roomBox] = pick("Room", [["", "Any"], ...ROOMS.map((r) => [r, r])]);
  const [material, materialBox] = pick("Material", [["", "Any"], ...[...new Set(all.flatMap((f) => f.materials))].sort().map((m) => [m, m])]);
  const [sort, sortBox] = pick("Sort by", Object.entries(SORTS));
  const slide = (label, max, step, format) => { const out = el("output"), i = el("input", { type: "range", min: step, max, step, value: max, ariaLabel: label }); const show = () => { out.textContent = Number(i.value) === max ? "any" : format(Number(i.value)); }; show(); i.addEventListener("input", show); return [i, el("label", { className: "pt-range" }, el("span", {}, `${label} `, out), i)]; };
  const [tris, trisBox] = slide("Triangles up to", most, 50, (v) => num(v)), [wide, wideBox] = slide("Longest side up to", longest, 5, (v) => `${v} cm`);
  const count = el("p", { className: "fine", role: "status" }), list = el("div", { className: "b18-list", role: "group", ariaLabel: "Results" }), clear = el("button", { type: "button", textContent: "Clear filters" });
  const buttons = Object.fromEntries(ITEMS.map((i) => { const b = el("button", { type: "button" }, el("i"), el("span", { textContent: i.name })); b.addEventListener("click", () => open(i)); return [i.slug, b]; }));
  const query = (extra) => {
    const p = new URLSearchParams();
    if (q.value.trim()) p.set("q", q.value.trim());
    if (room.value) p.set("room", room.value);
    if (material.value) p.set("material", material.value);
    if (Number(tris.value) < most) p.set("max_triangles", tris.value);
    if (Number(wide.value) < longest) p.set("max_cm", wide.value);
    if (sort.value !== "name") p.set("sort", sort.value);
    for (const [k, v] of Object.entries(extra ?? {})) p.set(k, v);
    const s = p.toString();
    return `/api/items${s ? `?${s}` : ""}`;
  };
  function search() {
    const { body: found } = respond(query({ limit: 50 }), facts);
    list.replaceChildren(...found.items.map((i) => buttons[i.slug]));
    if (!found.total) list.append(el("p", { className: "fine", style: "grid-column:1/-1", textContent: "Nothing matches. Clear a filter or use fewer words." }));
    count.textContent = `${found.total} of ${ITEMS.length} models`;
  }
  const onSearch = oncePerFrame(() => { search(); show("search"); });
  for (const x of [q, tris, wide]) x.addEventListener("input", onSearch);
  for (const x of [room, material, sort]) x.addEventListener("change", onSearch);
  clear.addEventListener("click", () => { q.value = room.value = material.value = ""; sort.value = "name"; for (const x of [tris, wide]) { x.value = x.max; x.dispatchEvent(new Event("input")); } onSearch(); });

  /* Item */
  const stageBox = el("div"), name = el("h4"), text = el("p", { className: "text" }), about = el("div"), chips = el("div", { className: "line" }), said = el("p", { className: "fine", role: "status" });
  const get = el("button", { type: "button", className: "go", textContent: "Download GLB" }), wire = el("button", { type: "button", textContent: "Wireframe" }), spin = el("button", { type: "button", textContent: "Spin" });
  const bigNote = (f) => `${f.file}, ${kb(f.bytes)}`;
  const entry = async (i) => ({ label: i.name, object: await loadItem(i.id), note: bigNote(facts[i.id]) });
  const first = await entry(item);
  if (dead) return {};
  const viewer = createViewer(stageBox, [first], { pitch: 0.28, yaw: -0.5 });
  async function open(i) {
    item = i;
    const mine = ++turn;
    tell(); show("item");
    const next = await entry(i);
    if (dead || mine !== turn) return disposeScene(next.object);
    viewer.replace(0, next);
  }
  function tell() {
    const f = facts[item.id];
    for (const [slug, b] of Object.entries(buttons)) b.setAttribute("aria-pressed", slug === item.slug);
    name.textContent = item.name;
    text.replaceChildren(item.text);
    about.replaceChildren(nums([["Triangles", num(f.tris)], ["Vertices", num(f.verts)], ["Size, width × height × depth", sizeText(f.size)], ["File", kb(f.bytes)], ["Textures", f.textures.length ? f.textures.map((t) => t.join(" × ")).join(", ") : "none"]]));
    chips.replaceChildren(mark("", item.room), ...f.materials.map((m) => mark("", m)), sample("Sample text and room"));
    said.textContent = "";
  }
  get.addEventListener("click", async () => {
    const glb = await readGlb(item.url), back = parseGlb(glb.bytes.slice().buffer);
    if (dead) return;
    save(`${item.slug}.glb`, new Blob([glb.bytes], { type: "model/gltf-binary" }));
    said.textContent = `${item.slug}.glb, ${kb(glb.bytes.length)}, copied from ${facts[item.id].path}. Read back: ${num(back.prims.reduce((n, p) => n + p.index.length / 3, 0))} triangles.`;
  });
  const toggle = (b, on, apply) => { b.setAttribute("aria-pressed", on); apply(on); b.addEventListener("click", () => { on = !on; b.setAttribute("aria-pressed", on); apply(on); }); };
  toggle(wire, false, (on) => viewer.setWireframe(on));
  toggle(spin, !calm(), (on) => viewer.setSpin(on));

  /* Endpoint */
  const address = el("input", { type: "text", ariaLabel: "Address to request", spellcheck: false, autocapitalize: "off" }), send = el("button", { type: "button", textContent: "Send" }), status = el("div", { className: "line" }), code = el("pre", { className: "pt-code b18-json", tabIndex: 0, ariaLabel: "Response" });
  const which = el("div", { className: "pt-seg", role: "group", ariaLabel: "Show the response for" }), tabs = { item: "This item", search: "This search" };
  for (const [k, t] of Object.entries(tabs)) { const b = el("button", { type: "button", textContent: t }); b.dataset.k = k; b.addEventListener("click", () => show(k)); which.append(b); }
  const copy = el("button", { type: "button", textContent: "Copy" }), keep = el("button", { type: "button", textContent: "Save JSON" }), done = el("span", { className: "pt-status", role: "status" });
  let sent = "";
  function ask() {
    const r = respond(address.value, facts);
    sent = jsonOf(r.body);
    code.textContent = sent;
    code.scrollTop = 0;
    status.replaceChildren(mark(r.status === 200 ? "ok" : "no", `${r.status} ${r.reason}`), el("span", { className: "pt-status", textContent: `application/json, ${kb(new Blob([sent]).size)}` }));
    done.textContent = "";
  }
  function show(k) {
    showing = k;
    for (const b of which.children) b.setAttribute("aria-pressed", b.dataset.k === k);
    address.value = k === "item" ? `/api/items/${item.slug}` : query();
    ask();
  }
  send.addEventListener("click", () => { for (const b of which.children) b.setAttribute("aria-pressed", false); ask(); });
  address.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); send.click(); } });
  copy.addEventListener("click", () => copyText(sent, (t) => { done.textContent = t; }));
  keep.addEventListener("click", () => { save("response.json", new Blob([sent], { type: "application/json" })); done.textContent = "Saved response.json"; });

  root.append(el("style", { textContent: STYLE + CSS }), el("div", { className: "b18" },
    el("div", { className: "b18-site" },
      el("div", { className: "b18-bar" }, el("b", { textContent: "Pixel Trash" }), mark("", "Mock of an item page")),
      el("div", { className: "b18-in b18-vsa" },
        el("section", { ariaLabel: "Search" }, q, el("div", { className: "b18-two" }, roomBox, materialBox), el("div", { className: "b18-sliders" }, trisBox, wideBox), sortBox, el("div", { className: "line" }, count, clear), list),
        el("section", { ariaLabel: "Item" }, stageBox, name, text, about, chips, el("div", { className: "line" }, get, wire, spin), said),
        el("section", { ariaLabel: "JSON endpoint" }, el("h3", { textContent: "JSON endpoint", style: "margin:0" }), which, el("div", { className: "b18-req" }, el("b", { textContent: "GET" }), address, send), status, code, el("div", { className: "line" }, copy, keep, done)))),
    el("p", { className: "fine", textContent: "No server exists. A function in this page answers each address from the 32 model files in assets/test and assets/extra, and the search box calls that same function. Counts, sizes and checksums are read from the files; sizes are of the model in its usual resting turn, except the garden chair, which is measured as it lies in its file. Names, rooms, search words and descriptions are sample text." })));
  tell(); search(); show("item");

  // Result pictures arrive one by one, then their renderer is freed.
  const booth = makeBooth(), studio = makeStudio(booth);
  let freed = false;
  const free = () => { if (!freed) { freed = true; studio.free(); booth.free(); } };
  const order = [item, ...ITEMS.filter((i) => i !== item).sort((a, b) => a.name.localeCompare(b.name))];
  (async () => { for (const i of order) { const c = await studio.picture(i.id, 150, 150); if (dead) return; if (c) buttons[i.slug].firstChild.append(c); await new Promise((r) => setTimeout(r)); } })().catch((e) => { if (!dead) console.error(e); }).finally(free);

  return { dispose() { dead = true; onSearch.stop(); free(); viewer.dispose(); } };
}

const lesson = {
  id: "viewer-search-and-api",
  title: "Viewer, search and API",
  intro: "A mock of an item page: find a model, turn it, download the file. Beside it is the same item, or the same search, as the JSON a program would get.",
  look: "Find something red, under 500 triangles and no longer than 25 cm. Which filter got you there fastest, and which did you wish for? Then compare the page with the JSON: what does one have that the other doesn't? Change the address by hand, for example /api/items?material=glass&max_triangles=400&limit=2, or misspell it, and send it.",
  body,
};

let still = null;
async function picture() {
  if (!still) {
    const booth = makeBooth(), studio = makeStudio(booth), facts = await allFacts();
    still = { facts, urls: [] };
    for (const id of ["tin", "drum", "bear", "spray"]) still.urls.push((await studio.picture(id, 180, 180)).toDataURL());
    studio.free(); booth.free();
  }
  const f = still.facts.tin, box = el("div", { style: "display:grid;grid-template-columns:108px 1fr;width:100%;height:100%;gap:10px;padding:12px 44px 12px 12px;align-items:start" });
  const left = el("div", { style: "display:grid;gap:7px" }, el("div", { style: "border:1px solid var(--line);background:var(--card);border-radius:8px;padding:3px 9px;font-size:13px;color:var(--mute)", textContent: "Search" }), el("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:5px;max-width:108px" }, ...still.urls.map((src) => el("img", { src, alt: "", style: "width:100%;border-radius:6px;display:block" }))));
  box.append(left, el("pre", { style: "margin:0;font:11px/1.6 ui-monospace,Menlo,monospace;white-space:pre;padding-top:32px", textContent: `{ "file":\n  "${f.file}",\n  "triangles": ${f.tris},\n  "vertices": ${f.verts},\n  "bytes": ${f.bytes} }` }));
  return box;
}
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
