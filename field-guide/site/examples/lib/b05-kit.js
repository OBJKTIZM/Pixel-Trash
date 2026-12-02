/* Small pieces shared by the b05 cards: GLB files made in the page, real file sizes, and a few styled elements. */
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { make } from "../../app/compat-lesson.js";

export function freeModel(object) {
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose();
    o.material.dispose();
  });
}
// The bytes of a real GLB, textures included. `build` makes a fresh model, which is freed afterwards.
export async function exportGlb(build) {
  const object = build();
  try { return new Uint8Array(await new GLTFExporter().parseAsync(object, { binary: true })); } finally { freeModel(object); }
}
// How many of a GLB's bytes are pictures, read from its own header.
export function pictureBytes(glb) {
  const view = new DataView(glb.buffer, glb.byteOffset), json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + view.getUint32(12, true))));
  return (json.images || []).reduce((n, { bufferView }) => n + json.bufferViews[bufferView].byteLength, 0);
}
// A code for a GLB's shape: every byte that isn't a picture or the header.
export function shapeCode(glb) {
  const view = new DataView(glb.buffer, glb.byteOffset), head = view.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + head)));
  const pictures = new Set((json.images || []).map((i) => i.bufferView)), start = 28 + head;
  const parts = json.bufferViews.filter((_, i) => !pictures.has(i)).map((v) => glb.subarray(start + (v.byteOffset ?? 0), start + (v.byteOffset ?? 0) + v.byteLength));
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  return codeOf(all);
}
export async function gzipSize(bytes) {
  const out = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
  return (await new Response(out).arrayBuffer()).byteLength;
}
// A short code made from every byte (FNV-1a). Same bytes, same code.
export function codeOf(data) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let h = 0x811c9dc5;
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}
export const kb = (n) => `${n < 10240 ? (n / 1024).toFixed(1) : Math.round(n / 1024).toLocaleString()} KB`;

export const styled = (tag, css, props = {}, ...children) => { const el = make(tag, props, ...children); el.style.cssText = css; return el; };
export const BOX = "font:16px 'IBM Plex Sans',sans-serif;color:var(--ink);background:var(--card);border:1px solid var(--mute);border-radius:8px;padding:5px 8px;min-height:36px;box-sizing:border-box;min-width:0;";
export const MARK = "background:color-mix(in srgb,var(--yel) 45%,transparent);color:inherit;border-radius:3px;padding:0 4px;";
export const onPhone = () => matchMedia("(max-width:700px)").matches;
// Runs `fn` at most once per frame.
export function oncePerFrame(fn) {
  let waiting = 0;
  return { go: () => { waiting ||= requestAnimationFrame(() => { waiting = 0; fn(); }); }, stop: () => cancelAnimationFrame(waiting) };
}
// One viewer filling a column, at a height that suits its panels.
export function shapeViewer(el, columns, height) {
  el.querySelector(".pt-viewer").style.gridTemplateColumns = `repeat(${columns},minmax(0,1fr))`;
  for (const c of el.querySelectorAll(".pt-cell")) c.style.height = height;
}
