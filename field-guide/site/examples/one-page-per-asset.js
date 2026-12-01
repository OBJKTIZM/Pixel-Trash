/* One page per asset: the page a person sees, the head a search engine reads, and the same asset on a thin page. */
import { mountCard } from "../lesson.js";
import { makeBooth } from "./lib/pilotb-booth.js";
import { STYLE, el, kb, mark, num, oncePerFrame, sample, table } from "./lib/b18-kit.js";
import { ITEMS, allFacts, itemOf, makeStudio } from "./lib/b18-library.js";
import { LIMITS, countsOf, finds, inside, pageOf, readBack, sharedAcross, tableOf, wordsOf } from "./lib/b18-page.js";

const CSS = `.b18-opa{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:16px 32px;align-items:start}
.b18-opa>*{display:grid;gap:12px;align-content:start}
.b18-crumbs{font-size:13px;color:var(--mute)}
.b18-shot{position:relative;aspect-ratio:16/10;border-radius:10px;overflow:hidden;background:var(--g2)}.b18-shot canvas{width:100%;height:100%;object-fit:cover}
.b18-shot p[hidden]{display:none!important}.pt-lesson .b18-shot p{margin:0;max-width:none;position:absolute;inset:0;display:grid;place-content:center;padding:20px 12%;text-align:center;font-size:18px;line-height:1.45;color:var(--ink)!important;border:2px dashed var(--mute);border-radius:10px;background:var(--g1)}
.b18-head{max-height:300px;overflow:auto}.b18-head:focus-visible{outline:3px solid var(--blue)}
.b18 textarea{resize:vertical;font-size:15px}
.b18-field{display:grid;gap:4px}.b18-field>div{display:flex;align-items:baseline;gap:8px;justify-content:space-between}.b18-field b{font-size:14px;font-weight:400;color:var(--ink)}
.b18-dots{display:grid;gap:10px}.b18 .pt-card .pt-code{background:var(--card)}.b18-dots svg{max-width:460px}.b18-dots svg{display:block;width:100%;height:auto;overflow:visible}.b18-dots text{font:12px "IBM Plex Sans",sans-serif;fill:var(--mute)}
.b18-dots circle{cursor:pointer}
.b18-thin{display:grid;grid-template-columns:minmax(0,130px) 1fr;gap:12px;align-items:center}.b18-thin canvas{width:100%;border-radius:8px}
.b18-q{display:grid;gap:8px}.b18-q .pt-table td:first-child{font-weight:400}
.b18 .pt-code b{font-weight:400;color:var(--blue)}
@media(max-width:800px){.b18-opa{grid-template-columns:minmax(0,1fr)}}`;

// One dot per page along a scale, with the chosen limits as a band.
function strip(key, pages, current, open) {
  const W = 460, H = 78, [lo, hi] = LIMITS[key], list = pages.map(({ item, page }) => ({ item, n: page[key].length })).sort((a, b) => a.n - b.n);
  const max = Math.ceil(Math.max(hi * 1.15, ...list.map((d) => d.n)) / 10) * 10, x = (n) => 8 + (n / max) * (W - 16), ns = "http://www.w3.org/2000/svg";
  const s = (tag, a, t) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (t) e.textContent = t; return e; };
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${key} lengths of all ${list.length} pages` });
  svg.append(s("rect", { x: x(lo), y: 4, width: x(hi) - x(lo), height: 50, rx: 4, fill: "var(--okbg)" }), s("line", { x1: 8, x2: W - 8, y1: 54, y2: 54, stroke: "var(--line)" }));
  for (const n of [lo, hi]) svg.append(s("text", { x: x(n), y: 70, "text-anchor": "middle" }, String(n)));
  const at = new Map();
  for (const { item, n } of list) {
    const bin = Math.round(x(n) / 7), k = at.get(bin) ?? 0, on = item === current, ok = inside(key, n);
    at.set(bin, k + 1);
    const c = s("circle", { cx: n < lo ? Math.min(bin * 7, x(lo) - 4) : n <= hi ? Math.min(x(hi) - 4, Math.max(bin * 7, x(lo) + 4)) : Math.max(bin * 7, x(hi) + 4), cy: 49 - k * 7, r: on ? 5 : 3.2, fill: on ? "var(--blue)" : ok ? "var(--ok)" : "var(--no)", stroke: "var(--card)", "stroke-width": on ? 1.5 : 0.6 });
    c.append(s("title", {}, `${item.name}: ${n} characters`));
    c.addEventListener("click", () => open(item));
    svg.append(c);
    if (on) svg.append(c);
  }
  return svg;
}

async function body(root) {
  const facts = await allFacts(), booth = makeBooth(), studio = makeStudio(booth);
  let item = itemOf("tin"), edits = {}, dead = false, turn = 0, showAlt = false;

  const select = el("select", { ariaLabel: "Asset" }, ...[...ITEMS].sort((a, b) => a.name.localeCompare(b.name)).map((i) => el("option", { value: i.id, textContent: i.name })));
  const altKey = el("button", { type: "button", textContent: "Alt text instead of the picture" }), reset = el("button", { type: "button", textContent: "Undo my edits" });
  const crumbs = el("div", { className: "b18-crumbs" }), name = el("h4"), shot = el("div", { className: "b18-shot" }), altBox = el("p"), text = el("p", { className: "text" }), measured = el("div");
  const head = el("pre", { className: "pt-code b18-head", tabIndex: 0, ariaLabel: "HTML head of this page" }), back = el("p", { className: "fine", role: "status" });
  const fields = Object.fromEntries([["title", "Title", 2], ["description", "Meta description", 3], ["alt", "Alt text", 3]].map(([key, label, rows]) => {
    const box = el("textarea", { rows, ariaLabel: label, spellcheck: false }), note = el("span");
    box.addEventListener("input", () => { edits[key] = box.value; later(); });
    return [key, { box, note, el: el("label", { className: "b18-field" }, el("div", {}, el("b", { textContent: label }), note), box) }];
  }));
  const dots = el("div", { className: "b18-dots" }), thinShot = el("div"), thinText = el("div"), thinHead = el("pre", { className: "pt-code" }), compare = el("div");
  const look = el("input", { type: "text", value: "torn yellow soup tin", ariaLabel: "Words to look for on both pages" }), found = el("div");

  const pageNow = () => pageOf("full", item, facts[item.id], edits);
  function words(full, thin) {
    const list = [...new Set(wordsOf(look.value))].slice(0, 12), say = (hits) => (hits.length ? el("span", {}, mark("ok", "Yes"), el("span", { className: "pt-status", textContent: ` ${hits.join(", ")}` })) : mark("no", "No"));
    found.replaceChildren(list.length ? table(["Word", "Written page", "Thin page"], list.map((w) => [w, say(finds(full, w)), say(finds(thin, w))])) : el("p", { className: "fine", textContent: "Type a few words." }));
    for (const c of found.querySelectorAll("td,th")) c.className = "";
  }
  function render() {
    const f = facts[item.id], full = pageNow(), thin = pageOf("thin", item, f), read = readBack(full.head), a = countsOf(full), b = countsOf(thin);
    crumbs.textContent = `Items / ${item.room} / ${item.name}`;
    name.textContent = item.name;
    text.textContent = item.text;
    altBox.textContent = full.alt || "No alt text";
    altBox.hidden = !showAlt;
    measured.replaceChildren(table(null, tableOf(f)));
    head.replaceChildren(...full.head.split(/(<\/?[a-z]+|\s[a-z:]+=(?=")|"@?[\w]+":)/).map((t, i) => (i % 2 ? el("b", { textContent: t }) : t)));
    back.textContent = read.error ? `The structured data can't be read: ${read.error}` : `Read back with the browser's HTML parser: title ${read.title.length} characters, meta description ${read.description.length}, structured data of type ${read.type} with ${read.facts} properties. ${kb(new Blob([full.head]).size)} in all.`;
    for (const [k, { note }] of Object.entries(fields)) {
      const n = full[k].length, [lo, hi] = LIMITS[k];
      note.replaceChildren(mark(inside(k, n) ? "ok" : "no", `${n} characters${inside(k, n) ? "" : n < lo ? `, ${lo - n} short` : `, ${n - hi} over`}`));
    }
    const pages = ITEMS.map((i) => ({ item: i, page: i === item ? full : pageOf("full", i, facts[i.id]) }));
    dots.replaceChildren(...[["title", "Titles"], ["description", "Meta descriptions"], ["alt", "Alt texts"]].map(([k, t]) => el("div", {}, el("div", { className: "line" }, el("b", { textContent: t }), el("span", { className: "pt-status", textContent: `${pages.filter((p) => inside(k, p.page[k].length)).length} of ${pages.length} between ${LIMITS[k].join(" and ")} characters` })), strip(k, pages, item, open))));
    thinText.replaceChildren(el("b", { textContent: thin.body[0] }), el("div", { className: "line", style: "margin-top:6px" }, mark("", "Download")));
    thinHead.textContent = thin.head;
    const A = sharedAcross("full", facts), B = sharedAcross("thin", facts), of = (n) => `${n} of ${ITEMS.length}`;
    compare.replaceChildren(table(["Counted here", "Written", "Thin"], [
      ["Words on the page", num(a.words), num(b.words)], ["Different words", num(a.different), num(b.different)], ["Alt text, characters", num(a.alt), num(b.alt)],
      ["Properties in structured data", num(read.facts), "0"], ["Pages sharing their title", of(A.title), of(B.title)], ["Pages sharing their description", of(A.description), of(B.description)], ["Pages sharing their alt text", of(A.alt), of(B.alt)],
    ]));
    words(full, thin);
  }
  const later = oncePerFrame(render);
  async function open(next) {
    item = next; edits = {};
    select.value = item.id;
    const p = pageNow(), mine = ++turn;
    for (const [k, { box }] of Object.entries(fields)) box.value = p[k];
    render();
    const c = await studio.picture(item.id, 960, 600, { pitch: 0.22 }), small = await studio.picture(item.id, 260, 260);
    if (dead || mine !== turn || !c) return;
    shot.replaceChildren(c, altBox); thinShot.replaceChildren(small);
  }
  select.addEventListener("change", () => open(itemOf(select.value)));
  altKey.setAttribute("aria-pressed", false);
  altKey.addEventListener("click", () => { showAlt = !showAlt; altKey.setAttribute("aria-pressed", showAlt); altBox.hidden = !showAlt; });
  reset.addEventListener("click", () => open(item));
  look.addEventListener("input", later);

  root.append(el("style", { textContent: STYLE + CSS }), el("div", { className: "b18" },
    el("div", { className: "line" }, el("label", { style: "flex:0 1 280px" }, select), altKey, reset),
    el("div", { className: "b18-opa" },
      el("div", {},
        el("div", { className: "b18-site" }, el("div", { className: "b18-bar" }, el("b", { textContent: "Pixel Trash" }), mark("", "Mock of an asset page")),
          el("div", { className: "b18-in" }, crumbs, name, shot, text, el("div", { className: "line" }, sample("Sample text")), measured)),
        el("div", { className: "pt-card" }, el("h3", { textContent: "All 32 pages at once" }), el("p", { className: "fine", style: "margin:0 0 10px", textContent: "One dot per page. The green band is the range chosen for this card. Point at a dot for its name; click it to open that page." }), dots),
        el("div", { className: "pt-card b18-q" }, el("h3", { textContent: "Are these words anywhere on it?" }), look, found)),
      el("div", {},
        el("div", { className: "pt-card" }, el("h3", { textContent: "What the page's head says" }), el("div", { style: "display:grid;gap:10px" }, ...Object.values(fields).map((f) => f.el), el("div", { className: "line" }, sample("Sample text"), el("span", { className: "pt-status", textContent: "Edit any of them" })), head, back)),
        el("div", { className: "pt-card" }, el("h3", { textContent: "The same asset on a thin page" }), el("div", { style: "display:grid;gap:10px" }, el("div", { className: "b18-thin" }, thinShot, thinText), thinHead, compare)))),
    el("p", { className: "fine", textContent: "Sizes, counts and checksums are measured from the model file, turned to rest the usual way. Descriptions and alt texts are sample text. The length ranges were picked for this card; they are not a search engine's rules, and nothing here tests how any page would rank. The addresses use example.com." })));
  open(item).catch((e) => { if (!dead) console.error(e); });
  return { dispose() { dead = true; later.stop(); studio.free(); booth.free(); } };
}

const lesson = {
  id: "one-page-per-asset",
  title: "One page per asset",
  intro: "A mock of one asset's page and, beside it, the part of its HTML that search engines and shared links read. Further down is the same asset on a thin page made from one template.",
  look: "Turn on the alt text: could you draw the item from it? Edit the title until it passes, then look at the dots: which assets can't fit one template? Type the words you would use to find this thing and see which page has them. What would a spec have to hold so these texts could be written without looking at the model?",
  body,
};

let still = null;
async function picture() {
  if (!still) {
    const booth = makeBooth(), studio = makeStudio(booth);
    still = (await studio.picture("bear", 300, 340, { pad: 1.04 })).toDataURL();
    studio.free(); booth.free();
  }
  return el("div", { style: "display:grid;grid-template-columns:40% 1fr;gap:12px;width:100%;height:100%;padding:12px 48px 12px 12px;align-items:center" },
    el("img", { src: still, alt: "", style: "width:100%;height:100%;object-fit:cover;border-radius:8px;min-height:0" }),
    el("div", { style: "display:grid;gap:4px;font-size:13px;line-height:1.35" }, el("code", { textContent: "alt=" }), el("span", { textContent: "Brown teddy bear in a green T-shirt with one button eye, one stitched eye…" })));
}
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
