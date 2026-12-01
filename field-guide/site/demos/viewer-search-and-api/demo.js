/* Viewer, search and API: an item page over the real models, and the JSON a program would get for the same thing. */
import { disposeScene, makeBooth } from "../../app/booth.js";
import { createWindows } from "../../app/windows.js";
import { parseGlb, readGlb } from "../../examples/lib/b13-glb.js";
import { makePhotos } from "../../examples/lib/b15-kit.js";
import { el, jsonOf, kb, mark, num, save, sizeText } from "../../examples/lib/b18-kit.js";
import { ITEMS, ROOMS, allFacts, itemOf, loadItem, makeStudio } from "../../examples/lib/b18-library.js";
import { SORTS, respond } from "../../examples/lib/b18-api.js";

const facts = await allFacts(), all = Object.values(facts), most = Math.ceil(Math.max(...all.map((f) => f.tris)) / 50) * 50, longest = Math.ceil(Math.max(...all.flatMap((f) => f.size)) * 20) * 5;
const MATERIALS = ["", ...[...new Set(all.flatMap((f) => f.materials))].sort()];
const CLEAR = { q: "", room: "", material: 0, tris: most, wide: longest, sort: "name" };

const CSS = `.vsa{display:grid;grid-template-columns:minmax(180px,236px) minmax(0,1.35fr) minmax(250px,1fr);grid-template-rows:auto minmax(0,1fr);gap:14px 20px;height:calc(100dvh - 118px);min-height:560px}
.vsa-bar{grid-column:1/-1;display:flex;justify-content:space-between;gap:14px;padding-bottom:8px;border-bottom:1px solid var(--line);font-size:13px;color:var(--faint)}.vsa-bar b{font-weight:400;font-size:15px;color:var(--soft)}
.vsa-col{min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);gap:8px;font-size:13px;color:var(--faint)}
.vsa-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 6px;align-content:start;overflow-y:auto;scrollbar-width:thin;padding:3px;margin:-3px}
.vsa-list button{display:grid;gap:3px;align-content:start;font-size:12px;line-height:1.2;color:var(--mute);overflow-wrap:anywhere;border-radius:8px}
.vsa-list canvas{display:block;width:100%;aspect-ratio:1;height:auto;border-radius:8px;background:var(--g2)}
.vsa-list button[aria-pressed=true]{color:var(--ink)}.vsa-list button[aria-pressed=true] canvas{outline:2px solid var(--ink);outline-offset:1px}
.vsa-item{min-height:0}
.vsa-code{margin:0;overflow:auto;scrollbar-width:thin;background:var(--g1);border-radius:10px;padding:12px 14px;font:12.5px/1.6 ui-monospace,Menlo,monospace;color:var(--soft);white-space:pre-wrap;overflow-wrap:anywhere}
.vsa-code:focus-visible{outline:3px solid var(--blue)}
.vsa-req{font:13px/1.45 ui-monospace,Menlo,monospace;color:var(--ink);overflow-wrap:anywhere}
.vsa-col .ok{color:light-dark(#11703f,#63d69c)}.vsa-col .no{color:light-dark(#b3301a,#ff9c84)}
@media(max-width:760px){.vsa{display:block;height:auto}.vsa>*{margin-bottom:16px}.vsa-list{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:88px;overflow-x:auto;padding-bottom:8px}.vsa-code{max-height:300px}}`;

export default {
  title: "Viewer, search and API",
  intro: "A mock of an item page: find a model, turn it, download the file. Beside it is the same item, or the same search, as the JSON a program would get.",
  sample: "Names, rooms, search words and descriptions are sample text",
  about: "An online library serves people and programs: a page with a viewer, filters and downloads, and an address that returns the same data as JSON. When both come from one search, they can't disagree. Misspelled address shows the answer a program gets when there is nothing there.",
  notes: "No server exists. A function in this page answers each address from the 32 model files in assets/test and assets/extra, and the search calls that same function. Counts, sizes and checksums are read from the files; sizes are of the model in its usual resting turn, except the garden chair, which is measured as it lies in its file.",
  tools: [
    { key: "q", label: "Search for", type: "choice", value: CLEAR.q, options: [["", "Anything"], "can", "red", "broken", "glass", "box"] },
    { key: "room", label: "Room", type: "choice", value: CLEAR.room, options: [["", "Any"], ...ROOMS] },
    { key: "material", label: "Material", type: "slider", min: 0, max: MATERIALS.length - 1, step: 1, value: CLEAR.material, format: (v) => MATERIALS[v].replace("Painted steel", "Painted") || "any" },
    { key: "tris", label: "Triangles", type: "slider", min: 50, max: most, step: 50, value: CLEAR.tris, format: (v) => (v === most ? "any" : `≤ ${num(v)}`) },
    { key: "wide", label: "Longest", type: "slider", min: 5, max: longest, step: 5, value: CLEAR.wide, format: (v) => (v === longest ? "any" : `≤ ${v} cm`) },
    { key: "sort", label: "Sort by", type: "choice", value: CLEAR.sort, options: Object.entries(SORTS) },
    { key: "reply", label: "JSON for", type: "choice", value: "item", options: [["item", "This item"], ["search", "This search"], ["two", "Two at a time"], ["typo", "Misspelled address"]] },
    { key: "clear", label: "Clear filters", type: "action" },
    { key: "get", label: "Download GLB", type: "action" },
  ],
  async start(state, kit) {
    const booth = makeBooth(), photos = makePhotos(booth), studio = makeStudio(booth);
    let item = itemOf("tin"), turn = 0, sent = "";
    const query = (extra) => {
      const p = new URLSearchParams();
      if (state.q) p.set("q", state.q);
      if (state.room) p.set("room", state.room);
      if (state.material) p.set("material", MATERIALS[state.material]);
      if (state.tris < most) p.set("max_triangles", state.tris);
      if (state.wide < longest) p.set("max_cm", state.wide);
      if (state.sort !== "name") p.set("sort", state.sort);
      for (const [k, v] of Object.entries(extra ?? {})) p.set(k, v);
      const s = p.toString();
      return `/api/items${s ? `?${s}` : ""}`;
    };
    const pictures = {};
    for (const i of ITEMS) pictures[i.slug] = await studio.picture(i.id, 150, 150);
    studio.free();
    photos.put(await loadItem(item.id));

    /* Search */
    const count = el("div", { role: "status" }), list = el("div", { className: "vsa-list", role: "group", ariaLabel: "Results" });
    const buttons = Object.fromEntries(ITEMS.map((i) => { const b = el("button", { type: "button" }, pictures[i.slug], el("span", { textContent: i.name })); b.addEventListener("click", () => open(i)); return [i.slug, b]; }));
    let order = "";
    function search() {
      const { body: found } = respond(query({ limit: 50 }), facts), next = found.items.map((i) => i.slug).join();
      for (const [slug, b] of Object.entries(buttons)) b.setAttribute("aria-pressed", slug === item.slug);
      count.textContent = `${found.total} of ${ITEMS.length} models${state.material ? `, ${MATERIALS[state.material].toLowerCase()}` : ""}`;
      if (next === order) return;
      order = next;
      list.replaceChildren(...found.items.map((i) => buttons[i.slug]));
      if (!found.total) list.append(el("p", { style: "grid-column:1/-1;margin:0", textContent: "Nothing matches. Clear a filter or use fewer words." }));
      list.scrollTop = 0;
    }

    /* Item */
    const stage = el("div", { className: "vsa-item" });
    let windows = null;
    async function open(i) {
      item = i;
      const mine = ++turn;
      if (state.reply !== "item") kit.set({ reply: "item" });
      kit.say(""); show();
      const next = await loadItem(i.id);
      if (mine !== turn) return disposeScene(next);
      photos.free();
      photos.put(next);
      windows.refresh();
    }
    const about = () => { const f = facts[item.id]; return [item.text, `${num(f.tris)} triangles · ${num(f.verts)} vertices · ${sizeText(f.size)}`, `${f.file}, ${kb(f.bytes)} · textures: ${f.textures.length ? f.textures.map((t) => t.join(" × ")).join(", ") : "none"}`, [item.room, ...f.materials].join(" · ")]; };

    /* Endpoint */
    const address = el("div", { className: "vsa-req" }), status = el("div", { role: "status" }), code = el("pre", { className: "vsa-code", tabIndex: 0, ariaLabel: "Response" });
    function ask() {
      const to = { item: `/api/items/${item.slug}`, search: query(), two: query({ limit: 2 }), typo: query().replace("/api/items", "/api/item") }[state.reply], r = respond(to, facts), text = jsonOf(r.body);
      address.textContent = `GET ${to}`;
      status.replaceChildren(el("span", { className: r.status === 200 ? "ok" : "no", textContent: `${r.status} ${r.reason}` }), `, application/json, ${kb(new Blob([text]).size)}`);
      if (text === sent) return;
      sent = code.textContent = text;
      code.scrollTop = 0;
    }
    const show = () => { search(); ask(); windows.refresh(); };

    return {
      css: CSS,
      mount(box) {
        box.append(el("div", { className: "vsa" },
          el("div", { className: "vsa-bar" }, el("b", {}, "Pixel Trash"), mark("", "Mock of an item page")),
          el("section", { className: "vsa-col", ariaLabel: "Search results" }, count, list),
          stage,
          el("section", { className: "vsa-col", ariaLabel: "JSON endpoint" }, el("div", {}, address, status), code)));
        windows = createWindows(stage, [{ windows: [{ label: () => item.name, lines: about, draw: (c, look) => photos.shoot(c, { yaw: 0, pitch: look.pitch, turn: look.yaw || 0.001 }) }] }], { look: { yaw: -0.5, pitch: 0.28 }, lo: -0.1, hi: 1.2 });
        show();
      },
      draw: () => windows.draw(),
      async update(key) {
        kit.say("");
        if (key === "clear") kit.set(CLEAR);
        if (key === "get") {
          const i = item, glb = await readGlb(i.url), back = parseGlb(glb.bytes.slice().buffer);
          save(`${i.slug}.glb`, new Blob([glb.bytes], { type: "model/gltf-binary" }));
          kit.say(`${i.slug}.glb, ${kb(glb.bytes.length)}, copied from ${facts[i.id].path}. Read back: ${num(back.prims.reduce((n, p) => n + p.index.length / 3, 0))} triangles.`);
        }
        // A changed filter shows the search it makes, unless another kind of search reply is showing
        if (key !== "reply" && key !== "get" && state.reply === "item") kit.set({ reply: "search" });
        show();
      },
    };
  },
};
