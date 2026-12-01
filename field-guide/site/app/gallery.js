/* The gallery: pictures only, no 3D. */
import { settings } from "./settings.js";
import { demos, makeRail, pageOf, picture, sections } from "./rail.js";

const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const main = document.querySelector("main");
let only = sessionStorage.getItem("pt-only") || "all";      // coming back from a demo keeps the section you were in
const choose = (k) => { only = k; sessionStorage.setItem("pt-only", k); };

const card = (x) => {
  const inside = x.concept ? '<div class="none">Concept, no demo</div>' : `<img src="${picture(x.id)}" alt="" loading="lazy" width="704" height="440">`;
  const words = `${inside}<span>${esc(x.t)}</span><small>${esc(x.d)}</small>`;
  return `<article class="card" id="${x.id}">${x.concept ? `<div>${words}</div>` : `<a href="${pageOf(x.id)}">${words}</a>`}</article>`;
};
function draw() {
  main.innerHTML = sections().filter((s) => only === "all" || s.k === only).map((s) => {
    const list = demos.filter((x) => x[settings.sort] === s.k);
    return `<section><h2>${esc(s.n)}<small>${list.length}${s.d ? ` · ${esc(s.d)}` : ""}</small></h2><div class="grid">${list.map(card).join("")}</div></section>`;
  }).join("");
}
const top = () => { main.scrollTo(0, 0); scrollTo(0, 0); };
let rail;
function read() {
  const from = decodeURIComponent(location.hash.slice(1)), came = demos.find((x) => x.id === from);
  if (from.startsWith("s:")) choose(from.slice(2));
  if (from === "home" || (came && came[settings.sort] !== only) || (only !== "all" && !sections().some((s) => s.k === only))) choose("all");
  draw();
  rail?.sync();
  if (came) document.getElementById(from).scrollIntoView({ block: "center" }); else if (from) top();
  if (from) history.replaceState(null, "", location.pathname);
}
read();
rail = makeRail("gallery", { current: () => only, pick: (k) => { choose(k); draw(); top(); }, redraw: (sorted) => { if (sorted) choose("all"); draw(); } });
addEventListener("hashchange", read);
addEventListener("pageshow", (e) => { if (e.persisted) draw(); });      // marks made on a demo page
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { draw(); rail.sync(); });
