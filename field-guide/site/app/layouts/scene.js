/* Scene: one large place to look around. The demo draws it and handles looking; the layout gives it the whole space and puts words on it.
   parts: { mount(element), tags() → [text] over the picture, card() → element or null, shown in the corner } */
import { el } from "../booth.js";
export default function (page, parts) {
  const box = el("div", { className: "scene" }), tags = el("div", { className: "scene-tags" }), card = el("div", { className: "scene-card", hidden: true, role: "status" });
  page.main.append(box);
  parts.mount(box);
  box.append(tags, card);
  const refresh = () => {
    tags.replaceChildren(...(parts.tags?.() ?? []).filter(Boolean).map((t) => el("span", {}, t)));
    const c = parts.card?.();
    card.hidden = !c;
    if (c && card.firstChild !== c) card.replaceChildren(c);
  };
  refresh();
  return { refresh, draw: parts.draw };
}
