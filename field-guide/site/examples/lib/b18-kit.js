/* Shared by the b18 cards: styles, small elements and downloads. */
import { el } from "./pilotb-booth.js";

export { el };
export const num = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const cm = (m) => num(m * 100, m >= 0.995 ? 0 : 1);
export const sizeText = (s) => `${s.map(cm).join(" × ")} cm`;
export const kb = (n) => (n >= 1048576 ? `${num(n / 1048576, 1)} MB` : `${num(n / 1024, n < 10240 ? 1 : 0)} KB`);
export const canvasOf = (w, h = w) => el("canvas", { width: w, height: h });
export const sample = (text = "Sample data") => el("span", { className: "pt-sample", textContent: text });
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const onPhone = () => matchMedia("(max-width:700px)").matches;
export const TYPE = `"Archivo",system-ui,sans-serif`, TEXT = `"IBM Plex Sans",system-ui,sans-serif`;

export const STYLE = `.b18{display:grid;gap:12px;min-width:0;--ok:light-dark(#11703f,#63d69c);--no:light-dark(#a32c15,#ff9c84);--okbg:light-dark(#d9f0e2,#173526);--nobg:light-dark(#fbdfd8,#43211a);--warn:light-dark(#7a5600,#f0cf6f);--warnbg:light-dark(#f8ebc0,#40350f)}
.b18 *{min-width:0}.b18 canvas,.b18 img{display:block}.b18 p{max-width:none}
.b18 h3{font:400 14px/1.3 ${TEXT};margin:0 0 6px;color:var(--ink)}.b18 h4{font:400 17px/1.25 "IBM Plex Sans",sans-serif;margin:0;color:var(--ink);text-wrap:balance}
.pt-lesson .b18 p.fine{font-size:13px;line-height:1.45;color:var(--mute);margin:0;max-width:78ch}.pt-lesson .b18 p.text{font-size:16px;line-height:1.5;color:var(--ink);margin:0;max-width:62ch}
.b18-site{min-width:0}
.b18-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:4px 0 10px;border-bottom:1px solid var(--line)}
.b18-bar b{font:400 15px/1.25 "IBM Plex Sans",sans-serif;margin-right:auto}
.b18-in{padding:16px 0 0;display:grid;gap:14px}
.b18 .line{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.b18 .nums{display:flex;flex-wrap:wrap;gap:8px 22px;margin:0}.b18 .nums div{display:grid}.b18 .nums dt{font-size:13px;color:var(--mute);order:-1}.b18 .nums dd{margin:0;font-weight:400;font-size:18px;line-height:1.25;font-variant-numeric:tabular-nums}
.b18 .mark{display:inline-block;font-size:12px;font-weight:400;white-space:nowrap;color:var(--mute)}
.b18 .mark.ok{color:var(--ok)}.b18 .mark.no{color:var(--no)}.b18 .mark.warn{color:var(--warn)}
.b18 input[type=search],.b18 input[type=text],.b18 input[type=date],.b18 select,.b18 textarea{font:16px/1.35 ${TEXT};color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:10px;padding:7px 10px;min-height:40px;width:100%}
.b18 label>span{display:block;font-size:13px;color:var(--mute);margin-bottom:2px}
.b18 input:focus-visible,.b18 select:focus-visible,.b18 textarea:focus-visible,.b18 [tabindex]:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.pt-lesson .b18 button.go{background:var(--ink);color:var(--bg);border-color:var(--ink);font-weight:400}
.pt-lesson .b18 button:disabled{opacity:.5;cursor:default}
.b18 .pt-code{margin:0;font-size:12.5px}
.b18 .pt-table th,.b18 .pt-table td{padding:5px 8px;vertical-align:top}.b18 .pt-table th{font-weight:400}`;

export const nums = (rows) => el("dl", { className: "nums" }, ...rows.map(([a, b]) => el("div", {}, el("dt", { textContent: a }), el("dd", {}, b))));
export const mark = (kind, text) => el("span", { className: `mark ${kind}`, textContent: text });
export function table(head, rows) {
  const cell = (tag, v, i) => el(tag, { className: i ? "num" : "" }, v);
  return el("div", { className: "pt-scroll" }, el("table", { className: "pt-table" }, head ? el("thead", {}, el("tr", {}, ...head.map((h, i) => cell("th", h, i)))) : "", el("tbody", {}, ...rows.map((r) => el("tr", {}, ...r.map((v, i) => cell("td", v, i)))))));
}
export function save(name, blob) {
  const url = URL.createObjectURL(blob);
  el("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const pngOf = (canvas) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("No picture"))), "image/png"));
export const jsonOf = (value) => JSON.stringify(value, null, 2).replace(/\[\s+((?:(?:-?[\d.]+|"[\w ]*"),?\s*)+)\]/g, (m, list) => `[${list.trim().replace(/,\s+/g, ", ")}]`);
export async function copyText(text, say) {
  try { await navigator.clipboard.writeText(text); say("Copied"); } catch { say("Couldn't copy"); }
}
// Runs fn at most once per frame.
export function oncePerFrame(fn) {
  let id = 0;
  const go = () => { id ||= requestAnimationFrame(() => { id = 0; fn(); }); };
  go.stop = () => { cancelAnimationFrame(id); id = 0; };
  return go;
}
