/* One page per asset: the page a person sees, the head a search engine reads, and the same asset on a thin page. */
import { disposeScene, makeBooth } from "../../app/booth.js";
import { createWindows } from "../../app/windows.js";
import { makePhotos } from "../../examples/lib/b15-kit.js";
import { el, kb, mark, num } from "../../examples/lib/b18-kit.js";
import { ITEMS, allFacts, loadItem, makeStudio } from "../../examples/lib/b18-library.js";
import { LIMITS, countsOf, finds, inside, pageOf, readBack, tableOf, wordsOf } from "../../examples/lib/b18-page.js";

const SORTED = [...ITEMS].sort((a, b) => a.name.localeCompare(b.name)), FIELDS = [["title", "Title"], ["description", "Meta description"], ["alt", "Alt text"]];
// Other ways to write each text. The first of each kind is the page's own, so it changes nothing.
const TITLES = { full: () => undefined, site: (i) => `${i.name} | Pixel Trash`, what: (i) => `${i.name}, low-poly 3D model` };
const DESCRIPTIONS = { first: () => undefined, all: (i, f) => `${i.text} ${num(f.tris)} triangles, GLB, ${kb(f.bytes)}.`, name: (i, f) => `${i.name}. ${num(f.tris)} triangles, GLB, ${kb(f.bytes)}.` };
const ALTS = { written: () => undefined, name: (i) => i.name, none: () => "" };

const CSS = `.opa{--ok:light-dark(#11703f,#63d69c);--no:light-dark(#a32c15,#ff9c84);--okbg:light-dark(#d9f0e2,#173526);display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px 28px;height:calc(100dvh - 118px);min-height:600px}
.opa .mark{font-size:13px;color:var(--faint)}.opa .mark.ok{color:var(--ok)}.opa .mark.no{color:var(--no)}
.opa-site{display:grid;grid-template-rows:auto auto auto minmax(180px,1fr) auto auto;gap:8px;min-height:0}
.opa-bar{display:flex;justify-content:space-between;gap:14px;padding-bottom:8px;border-bottom:1px solid var(--line);font-size:15px;color:var(--soft)}
.opa-crumbs{font-size:13px;color:var(--faint)}.opa-name{font-size:18px;line-height:1.2;color:var(--ink)}
.opa-shot{position:relative;min-height:0}.opa-shot.as-text .windows{visibility:hidden}
.opa-alt{position:absolute;inset:0;display:grid;place-content:center;padding:20px 12%;text-align:center;font-size:18px;line-height:1.45;border:2px dashed var(--mute);border-radius:10px;background:var(--g1)}
.opa-text{font-size:15px;line-height:1.5;min-height:3em}
.opa-facts{display:grid;grid-template-columns:repeat(3,auto);gap:0 20px;font-size:13px;line-height:1.35}.opa-facts div{padding:5px 0;border-top:1px solid var(--line)}.opa-facts span{display:block}.opa-facts span:first-child{color:var(--faint)}
.opa-side{min-height:0;overflow:auto;scrollbar-width:thin;display:grid;gap:14px;align-content:start;font-size:13px;color:var(--mute)}.opa-side.tall{grid-template-rows:auto minmax(0,1fr) auto;align-content:stretch}
.opa-title{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;font-size:14px;color:var(--soft);padding-bottom:8px;border-bottom:1px solid var(--line)}
.opa-fields{display:grid;gap:10px}.opa-fields div>div{display:flex;justify-content:space-between;gap:10px;color:var(--faint)}.opa-fields p{margin:0;font-size:14px;line-height:1.4;color:var(--ink)}
.opa-code{margin:0;min-height:0;overflow:auto;scrollbar-width:thin;background:var(--g1);border-radius:10px;padding:12px 14px;font:12.5px/1.6 ui-monospace,Menlo,monospace;color:var(--soft);white-space:pre-wrap;overflow-wrap:anywhere}.opa-code:focus-visible{outline:3px solid var(--blue)}.opa-code b{font-weight:400;color:var(--blue)}
.opa-thin{display:grid;grid-template-columns:150px minmax(0,1fr);gap:16px;align-items:center;font-size:15px;color:var(--ink)}.opa-thin canvas{display:block;width:100%;border-radius:8px}.opa-thin u{display:block;margin-top:6px;font-size:13px;color:var(--mute)}
.opa-grid{border-collapse:collapse;width:100%;font-size:13px}.opa-grid :is(th,td){font-weight:400;text-align:left;vertical-align:top;padding:5px 12px 5px 0;border-bottom:1px solid var(--line)}.opa-grid th{color:var(--faint)}.opa-grid td{color:var(--ink)}
.opa-dots{display:grid;gap:4px}.opa-dots>div{display:flex;justify-content:space-between;gap:10px;color:var(--ink)}.opa-dots small{font-size:13px;color:var(--mute)}.opa-dots svg{display:block;width:100%;height:auto;overflow:visible}.opa-dots text{font-size:12px;fill:var(--mute)}.opa-dots circle{cursor:pointer}
@media(max-width:760px){.opa{display:block;height:auto}.opa>*{margin-bottom:22px}.opa-site{display:block}.opa-site>*{margin-bottom:10px}.opa-shot.as-text{min-height:240px}.opa-facts{grid-template-columns:minmax(0,1fr)}.opa-side{display:block}.opa-side>*{margin-bottom:16px}.opa-code{max-height:320px}}`;

// One dot per page along a scale, with the chosen limits as a band.
function strip(key, pages, current, open) {
  const W = 460, H = 124, [lo, hi] = LIMITS[key], list = pages.map(({ item, page }) => ({ item, n: page[key].length })).sort((a, b) => a.n - b.n);
  const max = Math.ceil(Math.max(hi * 1.15, ...list.map((d) => d.n)) / 10) * 10, x = (n) => 8 + (n / max) * (W - 16), ns = "http://www.w3.org/2000/svg";
  const s = (tag, a, t) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (t) e.textContent = t; return e; };
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${key} lengths of all ${list.length} pages` });
  svg.append(s("rect", { x: x(lo), y: 4, width: x(hi) - x(lo), height: 96, rx: 4, fill: "var(--okbg)" }), s("line", { x1: 8, x2: W - 8, y1: 100, y2: 100, stroke: "var(--line)" }));
  for (const n of [lo, hi]) svg.append(s("text", { x: x(n), y: 117, "text-anchor": "middle" }, String(n)));
  const at = new Map();
  for (const { item, n } of list) {
    const bin = Math.round(x(n) / 9), k = at.get(bin) ?? 0, on = item === current, ok = inside(key, n);
    at.set(bin, k + 1);
    const c = s("circle", { cx: n < lo ? Math.min(bin * 9, x(lo) - 5) : n <= hi ? Math.min(x(hi) - 5, Math.max(bin * 9, x(lo) + 5)) : Math.max(bin * 9, x(hi) + 5), cy: 94 - k * 9, r: on ? 6 : 4.2, fill: on ? "var(--blue)" : ok ? "var(--ok)" : "var(--no)", stroke: "var(--card)", "stroke-width": on ? 1.5 : 0.6 });
    c.append(s("title", {}, `${item.name}: ${n} characters`));
    c.addEventListener("click", () => open(item));
    svg.append(c);
    if (on) svg.append(c);
  }
  return svg;
}
const lines = (head, rows) => el("table", { className: "opa-grid" }, el("thead", {}, el("tr", {}, ...head.map((t) => el("th", { textContent: t, scope: "col" })))), el("tbody", {}, ...rows.map(([name, ...cells]) => el("tr", {}, el("th", { textContent: name, scope: "row" }), ...cells.map((c) => el("td", {}, c))))));

export default {
  title: "One page per asset",
  intro: "A mock of one asset's page and, beside it, the part of its HTML that search engines and shared links read. The same asset is also here on a thin page made from one template.",
  sample: "Descriptions, alt texts and search words are sample text",
  about: "A page of its own, with a written title, description and alt text, gives search engines and screen readers something to work with. Pages made from one template say almost the same thing. Alt text stands in for the picture, so it has to describe what can be seen.",
  notes: "Sizes, counts and checksums are measured from the model file, turned to rest the usual way. The length ranges were picked for this demo; they are not a search engine's rules, and nothing here tests how any page would rank. The addresses use example.com.",
  tools: [
    { key: "asset", label: "Asset", type: "slider", min: 0, max: SORTED.length - 1, step: 1, value: SORTED.findIndex((i) => i.id === "tin"), format: (v) => SORTED[v].name },
    { key: "asText", label: "Alt text instead of the picture", type: "switch", value: false },
    { key: "beside", label: "Beside the page", type: "choice", value: "head", options: [["head", "Its head"], ["thin", "Thin page"], ["words", "Words"], ["all", "All 32 pages"]] },
    { key: "title", label: "Title", type: "choice", value: "full", options: [["full", "Name, what it is, site"], ["what", "Name, what it is"], ["site", "Name, site"]] },
    { key: "description", label: "Meta description", type: "choice", value: "first", options: [["first", "First sentence"], ["all", "All the text"], ["name", "Name only"]] },
    { key: "alt", label: "Alt text", type: "choice", value: "written", options: [["written", "Written"], ["name", "Name only"], ["none", "None"]] },
    { key: "words", label: "Words to look for", type: "choice", value: "torn yellow soup tin", options: ["torn yellow soup tin", "free red box", ["own", "Its own search words"]] },
  ],
  async start(state, kit) {
    const facts = await allFacts(), booth = makeBooth(), photos = makePhotos(booth), studio = makeStudio(booth);
    const now = () => SORTED[state.asset], editsOf = (i) => ({ title: TITLES[state.title](i, facts[i.id]), description: DESCRIPTIONS[state.description](i, facts[i.id]), alt: ALTS[state.alt](i, facts[i.id]) });
    const full = (i) => pageOf("full", i, facts[i.id], editsOf(i)), thin = (i) => pageOf("thin", i, facts[i.id]);
    // How many of the 32 pages share a text with another page.
    const shared = (pages, k) => { const n = new Map(); for (const p of pages) n.set(p[k], (n.get(p[k]) ?? 0) + 1); return pages.filter((p) => n.get(p[k]) > 1).length; };
    let windows = null, turn = 0, small = null, shownId = "";
    const crumbs = el("div", { className: "opa-crumbs" }), name = el("div", { className: "opa-name" }), shot = el("div", { className: "opa-shot" }), altBox = el("div", { className: "opa-alt", hidden: true }), text = el("div", { className: "opa-text" }), measured = el("div", { className: "opa-facts" }), side = el("section", { className: "opa-side", ariaLabel: "Beside the page" });
    const title = (a, b = "") => el("div", { className: "opa-title" }, el("span", {}, a), el("span", { className: "mark" }, b));
    const length = (k, p) => { const n = p[k].length, [lo, hi] = LIMITS[k]; return mark(inside(k, n) ? "ok" : "no", `${n} characters${inside(k, n) ? "" : n < lo ? `, ${lo - n} short` : `, ${n - hi} over`}`); };

    const BESIDE = {
      head(i, p) {
        const read = readBack(p.head), code = el("pre", { className: "opa-code", tabIndex: 0, ariaLabel: "HTML head of this page" });
        code.append(...p.head.split(/(<\/?[a-z]+|\s[a-z:]+=(?=")|"@?[\w]+":)/).map((t, k) => (k % 2 ? el("b", { textContent: t }) : t)));
        return [
          el("div", {}, title("What the page's head says", "Sample text"), el("div", { className: "opa-fields", style: "padding-top:10px" }, ...FIELDS.map(([k, label]) => el("div", {}, el("div", {}, label, length(k, p)), el("p", {}, p[k] || "No alt text"))))),
          code,
          el("div", { role: "status" }, read.error ? `The structured data can't be read: ${read.error}` : `Read back with the browser's HTML parser: title ${read.title.length} characters, meta description ${read.description.length}, structured data of type ${read.type} with ${read.facts} properties. ${kb(new Blob([p.head]).size)} in all.`),
        ];
      },
      thin(i, p) {
        const t = thin(i), a = countsOf(p), b = countsOf(t), A = ITEMS.map(full), B = ITEMS.map(thin), of = (list, k) => `${shared(list, k)} of ${ITEMS.length}`;
        return [
          title("The same asset on a thin page", "Made from one template"),
          el("div", { className: "opa-thin" }, small ?? el("span"), el("div", {}, t.body[0], el("u", {}, "Download"))),
          el("pre", { className: "opa-code" }, t.head),
          lines(["Counted here", "Written", "Thin"], [
            ["Words on the page", num(a.words), num(b.words)], ["Different words", num(a.different), num(b.different)], ["Alt text, characters", num(a.alt), num(b.alt)],
            ["Properties in structured data", num(readBack(p.head).facts), "0"], ["Pages sharing their title", of(A, "title"), of(B, "title")], ["Pages sharing their description", of(A, "description"), of(B, "description")], ["Pages sharing their alt text", of(A, "alt"), of(B, "alt")],
          ]),
        ];
      },
      words(i, p) {
        const t = thin(i), list = [...new Set(wordsOf(state.words === "own" ? i.words : state.words))].slice(0, 12), say = (hits) => (hits.length ? el("span", {}, mark("ok", "Yes"), ` ${hits.join(", ")}`) : mark("no", "No"));
        return [title("Are these words anywhere on it?", state.words === "own" ? "Sample search words for this item" : ""), lines(["Word", "Written page", "Thin page"], list.map((w) => [w, say(finds(p, w)), say(finds(t, w))]))];
      },
      all(i) {
        const pages = ITEMS.map((x) => ({ item: x, page: full(x) }));
        return [
          title("All 32 pages at once", "Click a dot to open that page"),
          el("div", {}, "One dot per page, this one in blue. The green band is a range picked for this demo, not a search engine's rule. Point at a dot for its name."),
          ...[["title", "Titles"], ["description", "Meta descriptions"], ["alt", "Alt texts"]].map(([k, t]) => el("div", { className: "opa-dots" }, el("div", {}, t, el("small", {}, `${pages.filter((x) => inside(k, x.page[k].length)).length} of ${pages.length} between ${LIMITS[k].join(" and ")} characters`)), strip(k, pages, i, (x) => { kit.set({ asset: SORTED.indexOf(x) }); open(); kit.refresh(); }))),
        ];
      },
    };
    function render() {
      const i = now(), p = full(i);
      crumbs.textContent = `Items / ${i.room} / ${i.name}`;
      name.textContent = i.name;
      text.textContent = i.text;
      altBox.textContent = p.alt || "No alt text";
      altBox.hidden = !state.asText;
      shot.classList.toggle("as-text", state.asText);
      measured.replaceChildren(...tableOf(facts[i.id]).map(([a, b]) => el("div", {}, el("span", {}, a), el("span", {}, b))));
      side.classList.toggle("tall", state.beside === "head");
      side.replaceChildren(...BESIDE[state.beside](i, p));
    }
    async function open() {
      const i = now(), mine = ++turn;
      if (shownId === i.id) return;
      const object = await loadItem(i.id), tiny = await studio.picture(i.id, 260, 260);
      if (mine !== turn) return disposeScene(object);
      photos.free();
      photos.put(object);
      small = tiny; shownId = i.id;
      kit.refresh();
    }
    photos.put(await loadItem(now().id));
    shownId = now().id;
    small = await studio.picture(now().id, 260, 260);
    return {
      css: CSS,
      mount(box) {
        box.append(el("div", { className: "opa" },
          el("article", { className: "opa-site" }, el("div", { className: "opa-bar" }, "Pixel Trash", mark("", "Mock of an asset page")), crumbs, name, shot, text, measured), side));
        windows = createWindows(shot, [{ windows: [{ aspect: 1.5, draw: (c, look) => photos.shoot(c, { yaw: 0.5, pitch: look.pitch, turn: look.yaw || 0.001 }) }] }], { look: { yaw: 0, pitch: 0.22 }, lo: -0.1, hi: 1.2 });
        shot.append(altBox);
        render();
      },
      refresh() { render(); windows.refresh(); },
      draw: () => windows.draw(),
      numbers() { const p = full(now()); return [...FIELDS.map(([k, label]) => [label.replace("Meta d", "D"), length(k, p)])]; },
      update(key) {
        if (key === "asset") open().catch((e) => console.error(e));
        if (key === "words") kit.set({ beside: "words" });
        if (["title", "description", "alt"].includes(key) && !["head", "all"].includes(state.beside)) kit.set({ beside: "head" });
      },
    };
  },
};
