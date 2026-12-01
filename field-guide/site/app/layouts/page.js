/* Page: a mock page, card or poster, with a design of its own. The layout centers it and leaves it alone.
   parts: { mount(element), css } */
import { el } from "../booth.js";
export default function (page, parts) {
  const box = el("div", { className: "mock-page" });
  page.main.classList.add("page");
  if (parts.css) page.main.append(el("style", {}, parts.css));
  page.main.append(box);
  parts.mount(box);
  // Shrinks a tall page to fit the window, down to a readable size. Below that it scrolls.
  let at = "";
  const fit = () => {
    if (innerWidth <= 760) { box.style.zoom = ""; return; }
    const key = `${page.main.clientWidth}x${page.main.clientHeight}`;
    const z = Number(box.style.zoom) || 1, tall = [...box.children].reduce((n, c) => Math.max(n, c.scrollHeight), 0), next = Math.max(0.62, Math.min(1, (page.main.clientHeight - 4) / Math.max(1, tall)));
    if (key === at && Math.abs(next - z) < 0.01) return;
    at = key;
    box.style.zoom = next;
  };
  new ResizeObserver(fit).observe(page.main);
  new MutationObserver(() => requestAnimationFrame(fit)).observe(box, { childList: true, subtree: true });
  requestAnimationFrame(fit);
  return { refresh() { parts.refresh?.(); }, draw: parts.draw };
}
