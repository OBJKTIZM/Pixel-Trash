/* The section bar, the same on every page, and the list of demos. Shrinks to icons; labels then show on hover or focus. */
import { layoutOf, slug } from "./layouts.js";
import { apply, setting, settings } from "./settings.js";

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  all: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  ideas: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  fold: '<path d="M14.5 6.5L9 12l5.5 5.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  tools: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  theme: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>',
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
};
// The mark: the yellow bag, turning to its outlines on hover. Copied from site/logo/ (made by make-logo.mjs); copy again if the logo changes.
// Inline, so the outlines take the text color.
const MARK = `<span class="mark" aria-hidden="true"><svg class="solid" viewBox="0 0 64 64" stroke-width=".3" stroke-linejoin="round"><path fill="#c09e37" stroke="#c09e37" d="M52.8 29.2L37.0 17.6L37.7 18.6Z"/><path fill="#fae167" stroke="#fae167" d="M4.1 47.7L19.5 31.9L16.5 27.2Z"/><path fill="#ffe66b" stroke="#ffe66b" d="M16.5 27.2L19.5 31.9L29.2 18.3Z"/><path fill="#8f6600" stroke="#8f6600" d="M40.9 62.5L50.1 59.1L59.9 50.0Z"/><path fill="#bf9c36" stroke="#bf9c36" d="M42.3 33.1L52.8 29.2L37.7 18.6Z"/><path fill="#ffe66b" stroke="#ffe66b" d="M19.5 31.9L32.9 19.1L29.2 18.3Z"/><path fill="#c3a039" stroke="#c3a039" d="M59.9 50.0L52.8 29.2L42.3 33.1Z"/><path fill="#ebcf5b" stroke="#ebcf5b" d="M42.3 33.1L37.7 18.6L32.9 19.1Z"/><path fill="#bd9a34" stroke="#bd9a34" d="M21.8 61.8L28.2 53.0L4.1 47.7Z"/><path fill="#fde369" stroke="#fde369" d="M19.5 31.9L42.3 33.1L32.9 19.1Z"/><path fill="#f3d861" stroke="#f3d861" d="M4.1 47.7L28.2 53.0L19.5 31.9Z"/><path fill="#906702" stroke="#906702" d="M21.8 61.8L40.9 62.5L28.2 53.0Z"/><path fill="#8f6600" stroke="#8f6600" d="M40.9 62.5L59.9 50.0L28.2 53.0Z"/><path fill="#bb9732" stroke="#bb9732" d="M28.2 53.0L59.9 50.0L42.3 33.1Z"/><path fill="#eed25d" stroke="#eed25d" d="M28.2 53.0L42.3 33.1L19.5 31.9Z"/><path fill="#bd9a34" stroke="#bd9a34" d="M45.2 14.9L55.4 14.3L50.2 2.6Z"/><path fill="#d4b347" stroke="#d4b347" d="M35.0 17.1L45.2 14.9L50.2 2.6Z"/><path fill="#98700d" stroke="#98700d" d="M40.2 22.6L55.4 14.3L45.2 14.9Z"/><path fill="#b08b28" stroke="#b08b28" d="M35.0 17.1L40.2 22.6L45.2 14.9Z"/><path fill="#ffe66b" stroke="#ffe66b" d="M33.8 17.1L26.3 14.2L19.5 1.5Z"/><path fill="#d6b649" stroke="#d6b649" d="M33.8 17.1L29.5 23.1L26.3 14.2Z"/><path fill="#eace5a" stroke="#eace5a" d="M26.3 14.2L14.1 13.0L19.5 1.5Z"/><path fill="#b99530" stroke="#b99530" d="M29.5 23.1L14.1 13.0L26.3 14.2Z"/><path fill="#bb9732" stroke="#bb9732" d="M35.4 20.7L40.4 21.9L34.6 16.3Z"/><path fill="#a57e1d" stroke="#a57e1d" d="M35.0 24.7L40.4 21.9L35.4 20.7Z"/><path fill="#eace5a" stroke="#eace5a" d="M29.3 22.3L35.4 20.7L34.6 16.3Z"/><path fill="#cfae43" stroke="#cfae43" d="M29.3 22.3L35.0 24.7L35.4 20.7Z"/></svg><svg class="lines" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="1.4" d="M37.0 17.7L52.7 29.2M37.0 17.7L37.7 18.7M37.7 18.7L52.7 29.2M19.6 31.9L4.3 47.6M16.6 27.2L19.6 31.9M16.6 27.2L4.3 47.6M19.6 31.9L29.2 18.4M16.6 27.2L29.2 18.4M40.9 62.3L50.0 58.9M50.0 58.9L59.7 49.8M40.9 62.3L59.7 49.8M42.2 33.1L52.7 29.2M37.7 18.7L42.2 33.1M19.6 31.9L32.9 19.2M29.2 18.4L32.9 19.2M52.7 29.2L59.7 49.8M42.2 33.1L59.7 49.8M32.9 19.2L37.7 18.7M32.9 19.2L42.2 33.1M21.9 61.6L28.2 52.9M28.2 52.9L4.3 47.6M21.9 61.6L4.3 47.6M19.6 31.9L42.2 33.1M19.6 31.9L28.2 52.9M21.9 61.6L40.9 62.3M28.2 52.9L40.9 62.3M28.2 52.9L59.7 49.8M28.2 52.9L42.2 33.1M45.2 15.0L55.2 14.4M50.1 2.8L55.2 14.4M45.2 15.0L50.1 2.8M34.9 17.2L45.2 15.0M34.9 17.2L50.1 2.8M40.1 22.7L55.2 14.4M40.1 22.7L45.2 15.0M34.9 17.2L40.1 22.7M26.3 14.3L33.8 17.2M19.6 1.7L26.3 14.3M19.6 1.7L33.8 17.2M29.6 23.1L33.8 17.2M26.3 14.3L29.6 23.1M14.2 13.1L26.3 14.3M14.2 13.1L19.6 1.7M14.2 13.1L29.6 23.1"/></svg></span>`;

export const ROOT = new URL("../", import.meta.url).href;      // the site folder, wherever it is hosted
export const demos = window.STRATEGIES.flatMap((g) => g.items.map(([t, d, kind, x]) => ({ id: slug(t), t, d: d.replace(/`/g, ""), more: `${d} ${x} ${g.n}`.toLowerCase(), group: g.k, layout: kind === "note" ? "" : layoutOf(slug(t)), concept: kind === "note" })));
export const live = demos.filter((x) => !x.concept);
export const ideasPage = `${ROOT}ideas.html`;
export const pageOf = (id) => `${ROOT}demos/${id}/`;
export const galleryAt = (hash = "") => `${ROOT}index.html${hash && `#${hash}`}`;
export const sections = () => window.STRATEGIES.map((g) => ({ k: g.k, n: g.n }));
export const inSection = (k) => demos.filter((x) => x.group === k);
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
    l.setAttribute("aria-label", "Groups");
    l.innerHTML = sections().map((x) => item(x.k, x.n, ICON[SECTION_ICON[x.k]], inSection(x.k).length, galleryAt(`s:${x.k}`))).join("");
  };
  const homeShown = () => page === "gallery" && pick && current() === "all";      // the gallery, showing every demo
  function sync() {
    root.dataset.rail = open ? "open" : "shut";
    root.dataset.panel = settings.panel;
    const now = current();
    for (const a of rail.querySelectorAll("a.item")) a.toggleAttribute("aria-current", a.dataset.k === now || (now === "all" && a.dataset.k === "home"));
    $("[data-do=fold]").setAttribute("aria-expanded", open);
    $("[data-do=fold]").tabIndex = open ? 0 : -1;
    $(".logo").dataset.label = page === "demo" ? "All demos" : !open ? "Expand" : homeShown() ? "Minimize" : "Pixel Trash";      // in the gallery: minimized, the logo opens the bar; open on the full gallery, it closes it
    $("[data-do=tools]")?.setAttribute("aria-pressed", settings.panel === "open");
    say("tools", "Tools", settings.panel === "open" ? "Hide tools" : "Show tools");
    say("theme", isLight() ? "Dark" : "Light");
  }
  rail.innerHTML = `
    <div class="top"><a class="logo" href="${galleryAt("home")}" data-k="home" data-label="Pixel Trash" aria-label="Pixel Trash, gallery">${MARK}<span class="name"><b>Pixel Trash</b><small>Low poly field guide</small></span></a><button type="button" class="fold" data-do="fold" aria-label="Minimize">${svg(ICON.fold)}</button><button type="button" class="icon" data-do="menu" aria-label="Menu">${svg(ICON.menu)}</button></div>
    <div class="block first">${item("home", "All demos", ICON.all, demos.length, galleryAt("home"))}</div>
    <nav class="block list"></nav>
    <div class="block foot">${item("ideas", "Ideas", ICON.ideas, "", ideasPage)}${page === "demo" ? button("tools", ICON.tools, "Tools") : ""}${button("search", ICON.search, "Search", "/")}${button("theme", ICON.theme, "Light")}</div>`;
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
    if (a?.classList.contains("logo") && page === "demo") setting("railGallery", "shut");      // from a demo, the logo leads to the gallery with the bar closed
    else if (a?.classList.contains("logo") && (!open || homeShown()) && innerWidth > 760) { e.preventDefault(); fold(!open); return; }
    // The button of the page already shown opens or closes the bar instead
    else if (a?.classList.contains("item") && page === "gallery" && innerWidth > 760 && (a.dataset.k === current() || (a.dataset.k === "home" && current() === "all")) && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); fold(!open); return; }
    if (what === "menu") rail.classList.toggle("menu");
    if (what === "search") { rail.classList.remove("menu"); search(); }
    if (what === "tools") { setting("panel", settings.panel === "open" ? "shut" : "open"); sync(); }
    if (what === "theme") { setting("theme", isLight() ? "dark" : "light"); sync(); redraw(); }
    if (a && pick && a.dataset.k !== "ideas" && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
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
