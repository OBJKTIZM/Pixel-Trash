/* Ideas: demos not built yet, all on one page. Read-only, nothing to open. The list comes from site/ideas.js. */
import { makeRail } from "./rail.js";

const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const groups = window.IDEAS, count = groups.reduce((n, [, rows]) => n + rows.length, 0);
const idea = ([title, line, show]) => `<article class="idea"><h3>${esc(title)}</h3><p>${esc(line)}</p>${show ? `<p class="show"><span>Could show</span> ${esc(show)}</p>` : ""}</article>`;

document.querySelector("main").innerHTML =
  `<p class="lede">${count} demos not built yet. Each says what it would explain and what it could show. Any of them may change or be dropped before it's built.</p>` +
  groups.map(([name, rows]) => `<section><h2>${esc(name)}<small>${rows.length}</small></h2><div class="ideas">${rows.map(idea).join("")}</div></section>`).join("");

makeRail("gallery", { current: () => "ideas" });
