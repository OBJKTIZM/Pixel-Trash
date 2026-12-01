/* The section bar, the same on every page, and the list of demos. Shrinks to icons; labels then show on hover or focus. */
import { LAYOUTS, layoutOf, slug } from "./layouts.js";
import { apply, setting, settings } from "./settings.js";

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  all: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  tools: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  bar: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M9.5 5v14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  theme: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>',
  sort: '<path d="M8 5v14M8 19l-3.5-3.5M8 19l3.5-3.5M16 19V5M16 5l-3.5 3.5M16 5l3.5 3.5"/>',
  // Groups
  gen: '<path d="M12 3.5l7.5 4.3v8.4L12 20.5l-7.5-4.3V7.8z"/><path d="M12 8.5v7M8.5 12h7"/>',
  style: '<rect x="2.8" y="8.5" width="18.4" height="7" rx="1.5"/><path d="M7 8.5v3M11 8.5v3.8M15 8.5v3M19 8.5"/>',
  tex: '<circle cx="12" cy="12" r="8"/><path d="M6.4 17.6C8.8 8.8 14.6 6.6 18.6 7.6M4.4 13.8C7 7.4 10.6 5 14.6 4.4"/>',
  geo: '<path d="M12 3.5l7.5 4.3v8.4L12 20.5l-7.5-4.3V7.8z"/><path d="M4.5 7.8L12 12l7.5-4.2M12 12v8.5"/>',
  var: '<path d="M12 3.8c3.4 4 5.6 7 5.6 10a5.6 5.6 0 0 1-11.2 0c0-3 2.2-6 5.6-10z"/><path d="M9.2 14.4a2.8 2.8 0 0 0 2.6 2.6"/>',
  game: '<path d="M8 7.5h8a5 5 0 0 1 5 5.3c-.2 2.9-1 4.7-2.6 4.7-1.8 0-2.2-2.5-3.9-2.5h-5c-1.7 0-2.1 2.5-3.9 2.5C4 17.5 3.2 15.7 3 12.800A5 5 0 0 1 8 7.500z"/><path d="M8.5 10v3.500M6.8 11.800h3.500M15.5 11.800h.01M17.5 10.500h.01"/>',
  qa: '<circle cx="12" cy="12" r="8"/><path d="M8.5 12.300l2.5 2.5 4.6-5"/>',
  render: '<rect x="3.5" y="7" width="17" height="12" rx="2.5"/><path d="M8.5 7l1.3-2.500h4.400L15.5 7"/><circle cx="12" cy="13" r="3.2"/>',
  ref: '<path d="M6 4.500h9.500a2 2 0 0 1 2 2V20H8a2 2 0 0 1-2-2z"/><path d="M6 18a2 2 0 0 1 2-2h9.500M9.5 8.500H14"/>',
  site: '<rect x="4" y="4.5" width="16" height="4.5" rx="1.2"/><path d="M5.5 9v8.500a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V9M10 13h4"/>',
  grow: '<path d="M4 19.500h16M5.5 15l4.5-4.5 3.5 3 5.5-6.500M15 7h4v4"/>',
  // Layouts
  views: '<rect x="3.5" y="6" width="7.5" height="12" rx="1.5"/><rect x="13" y="6" width="7.5" height="12" rx="1.5"/>',
  rows: '<rect x="4" y="5" width="16" height="6" rx="1.5"/><rect x="4" y="13" width="16" height="6" rx="1.5"/>',
  maps: '<rect x="3.5" y="5" width="11" height="14" rx="1.5"/><path d="M17 5.500h3.500v5H17zM17 13.500h3.500v5H17z"/>',
  spec: '<path d="M9 6l-5 6 5 6M15 6l5 6-5 6"/>',
  picker: '<rect x="4" y="4.5" width="16" height="9.5" rx="1.5"/><path d="M4.5 19h3M10.5 19h3M16.5 19h3"/>',
  scene: '<path d="M3 18.500l6-9 4 5.5 2.5-3 5.5 6.500z"/><circle cx="16.5" cy="7" r="1.8"/>',
  data: '<path d="M4 20h16M6.5 20v-6M12 20V6M17.5 20V10"/>',
  page: '<path d="M7 3.500h7l4 4V20.500H7z"/><path d="M10 12h5M10 15.500h5"/>',
  steps: '<circle cx="5.5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18.5" cy="12" r="2"/><path d="M7.5 12H10M14 12h2.5"/>',
};
// A placeholder mark: a P with a piece knocked loose.
const MARK = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 3h13.500a9 9 0 0 1 8.9 7.600H19a3 3 0 0 0-2.5-1.400H11v7.600h5.500a3 3 0 0 0 2.5-1.400h1.500v6.800a9 9 0 0 1-3 .5H11V29H4z"/><rect x="22.5" y="15" width="6.5" height="6.5" rx=".6" transform="rotate(9 25.7 18.2)"/></svg>';

export const ROOT = new URL("../", import.meta.url).href;      // the site folder, wherever it is hosted
export const demos = window.STRATEGIES.flatMap((g) => g.items.map(([t, d, kind, x]) => ({ id: slug(t), t, d: d.replace(/`/g, ""), more: `${d} ${x} ${g.n}`.toLowerCase(), group: g.k, layout: kind === "note" ? "" : layoutOf(slug(t)), concept: kind === "note" })));
export const live = demos.filter((x) => !x.concept);
export const pageOf = (id) => `${ROOT}demos/${id}/`;
export const galleryAt = (hash = "") => `${ROOT}index.html${hash && `#${hash}`}`;
export const sections = () => (settings.sort === "layout" ? LAYOUTS.map(([k, n, d]) => ({ k, n, d })) : window.STRATEGIES.map((g) => ({ k: g.k, n: g.n, d: "" })));
export const inSection = (k) => demos.filter((x) => x[settings.sort] === k);
const SECTION_ICON = Object.fromEntries(window.STRATEGIES.map((g, i) => [g.k, ["gen", "style", "tex", "geo", "var", "game", "qa", "render", "ref", "site", "grow"][i]]));
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const isLight = () => (settings.theme === "auto" ? matchMedia("(prefers-color-scheme: light)").matches : settings.theme === "light");
export const picture = (id) => `${ROOT}pics/${id}-${isLight() ? "light" : "dark"}.webp`;

/* page: "gallery" or "demo". current(): the section to highlight. pick(k): called in the gallery instead of changing page.
   The bar is drawn once. Toggles only change attributes and labels, so nothing in it is rebuilt or moves. */
export function makeRail(page, { current, pick, redraw = () => {} }) {
  const rail = document.getElementById("rail"), root = document.documentElement, $ = (q) => rail.querySelector(q);
  // A demo always starts with the bar minimized. The gallery remembers.
  let open = page === "gallery" && settings.railGallery === "open";
  const item = (k, label, icon, count, href) => `<a class="item" data-k="${k}" data-label="${esc(label)}" href="${href}">${svg(icon)}<span>${esc(label)}</span><i>${count}</i></a>`;
  const button = (what, icon, text, i = "") => `<button type="button" class="item" data-do="${what}" data-label="${esc(text)}">${svg(icon)}<span>${esc(text)}</span><i>${i}</i></button>`;
  const say = (what, text, label = text) => { const b = $(`[data-do=${what}]`); if (b) { b.dataset.label = label; b.querySelector("span").textContent = text; } };
  const list = () => {
    const l = $(".list");
    l.setAttribute("aria-label", settings.sort === "layout" ? "Layouts" : "Groups");
    l.innerHTML = sections().map((x) => item(x.k, x.n, ICON[settings.sort === "layout" ? x.k : SECTION_ICON[x.k]], inSection(x.k).length, galleryAt(`s:${x.k}`))).join("");
  };
  function sync() {
    root.dataset.rail = open ? "open" : "shut";
    root.dataset.panel = settings.panel;
    const now = current();
    for (const a of rail.querySelectorAll("a.item")) a.toggleAttribute("aria-current", a.dataset.k === now || (now === "all" && a.dataset.k === "home"));
    $("[data-do=fold]").setAttribute("aria-expanded", open);
    say("fold", "Minimize", open ? "Minimize" : "Expand");
    $("[data-do=tools]")?.setAttribute("aria-pressed", settings.panel === "open");
    say("tools", "Tools", settings.panel === "open" ? "Hide tools" : "Show tools");
    say("theme", isLight() ? "Dark" : "Light");
    say("sort", settings.sort === "layout" ? "By group" : "By layout", `Sort by ${settings.sort === "layout" ? "group" : "layout"}`);
  }
  rail.innerHTML = `
    <div class="top"><a class="logo" href="${galleryAt("home")}" data-k="home" data-label="Pixel Trash" aria-label="Pixel Trash, gallery">${MARK}<span><b>Pixel Trash</b><small>Field guide</small></span></a><button type="button" class="icon" data-do="menu" aria-label="Menu">${svg(ICON.menu)}</button></div>
    <div class="block first">${button("fold", ICON.bar, "Minimize")}${item("home", "All demos", ICON.all, demos.length, galleryAt("home"))}${button("search", ICON.search, "Search", "/")}${page === "demo" ? button("tools", ICON.tools, "Tools") : ""}</div>
    <nav class="block list"></nav>
    <div class="block foot">${button("theme", ICON.theme, "Light")}${button("sort", ICON.sort, "By layout")}</div>`;
  list();
  sync();
  const fold = (on) => { open = on; if (page === "gallery") setting("railGallery", on ? "open" : "shut"); tip.hidden = true; sync(); };

  // One label bubble for the icons, shown on hover and keyboard focus.
  const tip = Object.assign(document.createElement("div"), { className: "tip", hidden: true });
  document.body.append(tip);
  const show = (e) => {
    const t = e.target.closest?.("[data-label]");
    if (!t || open || innerWidth <= 760 || (e.type === "focusin" && !t.matches(":focus-visible"))) { tip.hidden = true; return; }
    const r = t.getBoundingClientRect();
    tip.textContent = t.dataset.label;
    tip.hidden = false;
    tip.style.left = `${r.right + 10}px`;
    tip.style.top = `${r.top + r.height / 2}px`;
  };
  for (const type of ["pointerover", "focusin"]) rail.addEventListener(type, show);
  for (const type of ["pointerleave", "focusout"]) rail.addEventListener(type, () => { tip.hidden = true; });

  rail.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]"), a = e.target.closest("a[data-k]"), what = b?.dataset.do;
    tip.hidden = true;
    if (what === "fold") fold(!open);
    if (what === "menu") rail.classList.toggle("menu");
    if (what === "search") { rail.classList.remove("menu"); search(); }
    if (what === "tools") { setting("panel", settings.panel === "open" ? "shut" : "open"); sync(); }
    if (what === "theme") { setting("theme", isLight() ? "dark" : "light"); sync(); redraw(); }
    if (what === "sort") { setting("sort", settings.sort === "layout" ? "group" : "layout"); list(); redraw(true); sync(); }
    if (a && pick && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      rail.classList.remove("menu");
      pick(a.dataset.k === "home" ? "all" : a.dataset.k);
      sync();
    }
  });
  // On a demo the open bar lies over the page, so nothing beneath it resizes. A click elsewhere or Escape puts it away.
  if (page === "demo") addEventListener("pointerdown", (e) => { if (open && !rail.contains(e.target)) fold(false); });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && page === "demo" && open) { e.preventDefault(); fold(false); }
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !document.querySelector("dialog[open]")) { e.preventDefault(); search(); }
  });
  return { sync };
}

/* Search: type a few letters, or just look through the pictures. */
function search() {
  const box = document.createElement("dialog");
  box.className = "find";
  box.innerHTML = '<input type="search" placeholder="Search demos" aria-label="Search demos"><div class="found"></div>';
  const input = box.firstElementChild, found = box.lastElementChild;
  const list = () => {
    const q = input.value.trim().toLowerCase(), hits = live.map((x) => [x, !q ? 1 : x.t.toLowerCase().startsWith(q) ? 3 : x.t.toLowerCase().includes(q) ? 2 : x.more.includes(q) ? 1 : 0]).filter(([, s]) => s).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([x]) => x);
    found.innerHTML = hits.map((x) => `<a href="${pageOf(x.id)}"><img src="${picture(x.id)}" alt="" width="704" height="440" loading="lazy"><span>${esc(x.t)}</span></a>`).join("") || "<p>Nothing matches.</p>";
  };
  input.addEventListener("input", list);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") found.querySelector("a")?.click(); });
  box.addEventListener("keydown", (e) => e.stopPropagation());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => box.remove());
  document.body.append(box);
  list();
  box.showModal();
}
