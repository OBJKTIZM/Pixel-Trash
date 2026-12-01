/* Shared by the b14 QA cards: styles, small elements, pixel helpers. */
import { el } from "./pilotb-booth.js";

export const TAU = Math.PI * 2;
export const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`;
export const num = (v) => Math.round(v).toLocaleString("en-US");
export const deg = (r) => Math.round((((r % TAU) + TAU) % TAU) * 360 / TAU) % 360;
export const canvasOf = (w, h = w) => el("canvas", { width: w, height: h });
export const readable = (c) => c.getContext("2d", { willReadFrequently: true });
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const STYLE = `.b14{display:grid;gap:10px;min-width:0}
.b14 canvas{display:block}
.b14 h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0 0 6px;color:var(--ink)}
.b14 .tile{margin:0;min-width:0;position:relative}
:where(.b14 .tile)>:where(:first-child:not(.cap)){background:var(--g1);border-radius:10px;overflow:hidden}
.b14 .tile .cap{padding:8px 2px 0;font-size:13px;line-height:1.35;color:var(--faint)}
.b14 .cap b{display:block;font-size:14px;font-weight:400;color:var(--soft)}
.b14 .cap strong,.b14 .note strong{color:var(--ink);font-variant-numeric:tabular-nums}
.b14 .note{margin:0;font-size:13px;line-height:1.45;color:var(--mute);max-width:none}
.b14 .pass,.b14 .fail,.b14 .half{display:inline-block;font-size:12px;font-weight:400;white-space:nowrap}
.b14 .pass{color:light-dark(#14592c,#9fe3b4)}
.b14 .fail{color:light-dark(#8f2413,#ffb3a3)}
.b14 .half{color:light-dark(#6a5200,#f0dc8c)}
.b14 .pt-table{font-size:14px}.b14 .pt-table th,.b14 .pt-table td{padding:5px 8px}
.b14 .pix{image-rendering:pixelated}
.b14-key{display:inline-block;width:11px;height:11px;border-radius:3px;vertical-align:-1px;margin:0 4px 0 0}
.b14 :focus-visible{outline:3px solid var(--blue);outline-offset:2px}`;

export const chip = (ok, yes = "Pass", no = "Fail") => el("span", { className: ok ? "pass" : "fail", textContent: ok ? yes : no });
export const sample = (text = "Sample data") => el("span", { className: "pt-sample", textContent: text });
export const key = (color, text) => el("span", { style: "white-space:nowrap;margin-right:12px" }, el("i", { className: "b14-key", style: `background:${color}` }), text);

export function svg(w, h, inner, label) {
  const box = el("div");
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="display:block;width:100%;height:auto">${inner}</svg>`;
  return box.firstChild;
}
// Runs fn at most once per frame.
export function oncePerFrame(fn) {
  let id = 0;
  const go = () => { id ||= requestAnimationFrame(() => { id = 0; fn(); }); };
  go.stop = () => cancelAnimationFrame(id);
  return go;
}

/* ---------- Light and color, as numbers ---------- */
export const toLinear = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const toByte = (l) => Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055));
export const luminance = (r, g, b) => 0.2126 * toLinear[r] + 0.7152 * toLinear[g] + 0.0722 * toLinear[b];
export const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// Sets a lesson's sliders from code, so they show what is on screen. Needs the lesson's own controls list.
export function setSliders(node, controls, state, values) {
  Object.assign(state, values);
  for (const input of node.closest("dialog,.app").querySelectorAll(".pt-knobs input[type=range]")) {
    const c = controls.find((q) => q.label === input.ariaLabel);
    if (c && c.key in values) { input.value = values[c.key]; input.parentElement.querySelector("output").textContent = c.format(values[c.key]); }
  }
}
