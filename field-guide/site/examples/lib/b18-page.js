/* The words of an asset page, written out from one item's sample text and its measured facts, two ways:
   full  a page written for this item. thin  the same template for every item.

   pageOf(kind, item, facts, edits) -> { title, description, alt, data, body, head }
   readBack(head)                   -> what the browser's own HTML parser finds in it
   countsOf(page)                   -> words on the page, different words, measured numbers */
import { kb, num, sizeText } from "./b18-kit.js";
import { ITEMS } from "./b18-library.js";

const SITE = "https://example.com";
export const LIMITS = { title: [30, 60], description: [70, 155], alt: [30, 125] };
export const inside = (key, n) => n >= LIMITS[key][0] && n <= LIMITS[key][1];
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const firstSentence = (t) => t.match(/^.*?[.](?=\s|$)/)?.[0] ?? t;

export const tableOf = (f) => [
  ["Width × height × depth", sizeText(f.size)], ["Triangles", num(f.tris)], ["Vertices", num(f.verts)], ["Materials", f.materials.join(", ")],
  ["Textures", f.textures.length ? f.textures.map((t) => t.join(" × ")).join(", ") : "none"], ["File", `${f.file}, ${kb(f.bytes)}`],
];
export function pageOf(kind, item, f, edits = {}) {
  const url = `${SITE}/items/${item.slug}`;
  if (kind === "thin") {
    const name = f.file.replace(".glb", ""), p = { title: `${name} | Pixel Trash`, description: "Download this free 3D model.", alt: "3D model", data: null, body: [name, "Download"] };
    return { ...p, head: [`<title>${esc(p.title)}</title>`, `<meta name="description" content="${esc(p.description)}">`].join("\n") };
  }
  const title = edits.title ?? `${item.name}, low-poly 3D model | Pixel Trash`;
  const description = edits.description ?? `${firstSentence(item.text)} ${num(f.tris)} triangles, GLB, ${kb(f.bytes)}.`;
  const alt = edits.alt ?? item.alt;
  const length = (v) => ({ "@type": "QuantitativeValue", value: Number((v * 100).toFixed(1)), unitCode: "CMT" });
  const data = {
    "@context": "https://schema.org", "@type": "3DModel", name: item.name, description: item.text, url,
    image: { "@type": "ImageObject", contentUrl: `${url}.png`, caption: alt },
    width: length(f.size[0]), height: length(f.size[1]), material: f.materials,
    encoding: { "@type": "MediaObject", contentUrl: `${url}.glb`, encodingFormat: "model/gltf-binary", contentSize: `${Math.round(f.bytes / 1024)} KB`, sha256: f.sha },
  };
  const ld = JSON.stringify(data, null, 1).replace(/</g, "\\u003c");
  const head = [`<title>${esc(title)}</title>`, `<meta name="description" content="${esc(description)}">`, `<link rel="canonical" href="${url}">`, `<meta property="og:image" content="${url}.png">`, `<meta property="og:image:alt" content="${esc(alt)}">`, `<script type="application/ld+json">`, ld, `</script>`].join("\n");
  return { title, description, alt, data, head, body: [item.name, item.text, ...tableOf(f).flat(), "Download GLB"] };
}
export function readBack(head) {
  const d = new DOMParser().parseFromString(`<!doctype html><html lang="en"><head>${head}</head><body></body></html>`, "text/html"), meta = (s) => d.querySelector(s)?.getAttribute("content") ?? "";
  let data = null, error = "";
  const ld = d.querySelector('script[type="application/ld+json"]');
  try { data = ld ? JSON.parse(ld.textContent) : null; } catch (e) { error = e.message; }
  const keys = (o) => (o && typeof o === "object" ? Object.entries(o).reduce((n, [k, v]) => n + (k.startsWith("@") || Array.isArray(o) ? 0 : 1) + keys(v), 0) : 0);
  return { title: d.title, description: meta('meta[name="description"]'), type: data?.["@type"] ?? "", facts: keys(data), error };
}
export const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+(?:[.,’'][\p{L}\p{N}]+)*/gu) ?? [];
export function countsOf(p) {
  const words = wordsOf(p.body.join(" "));
  return { words: words.length, different: new Set(words).size, alt: p.alt.length, title: p.title.length, description: p.description.length };
}
// How many of the 32 pages share their title, description or alt text with another page.
export function sharedAcross(kind, facts) {
  const pages = ITEMS.map((i) => pageOf(kind, i, facts[i.id]));
  return Object.fromEntries(["title", "description", "alt"].map((k) => { const n = new Map(); for (const p of pages) n.set(p[k], (n.get(p[k]) ?? 0) + 1); return [k, pages.filter((p) => n.get(p[k]) > 1).length]; }));
}
// Where a word is on a page: its head texts, its alt text and its body.
export function finds(p, word) {
  const w = word.toLowerCase(), has = (t) => wordsOf(t).some((x) => x === w || x === `${w}s` || `${x}s` === w || x.replace(/,/g, "") === w);
  return [["title", p.title], ["meta description", p.description], ["alt text", p.alt], ["page", p.body.join(" ")]].filter(([, t]) => has(t)).map(([n]) => n);
}
