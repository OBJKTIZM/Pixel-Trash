/* The endpoint for the viewer, search and API card, as one function in the page: an address in, a status and a JSON body out.
   The search box on the card calls the same function. There is no server.

   respond(address, facts) -> { status, reason, body }
     GET /api/items?q=&room=&material=&max_triangles=&max_cm=&sort=&limit=&offset=
     GET /api/items/{slug} */
import { ITEMS } from "./b18-library.js";

export const PARAMS = { q: "text", room: "text", material: "text", max_triangles: "number", max_cm: "number", sort: "text", limit: "number", offset: "number" };
export const SORTS = { name: "Name", triangles: "Fewest triangles", size: "Smallest first", bytes: "Smallest file" };
const longest = (f) => Math.max(...f.size) * 100, round = (v, d = 1) => Number(v.toFixed(d));

const short = (item, f) => ({ slug: item.slug, name: item.name, room: item.room, triangles: f.tris, size_cm: f.size.map((s) => round(s * 100)), url: `/api/items/${item.slug}` });
const full = (item, f) => ({
  slug: item.slug, name: item.name, room: item.room, description: item.text, alt: item.alt,
  triangles: f.tris, vertices: f.verts, meshes: f.meshes, materials: f.materials, material_slots: f.slots,
  textures: f.textures.map(([w, h]) => ({ width: w, height: h })),
  size_cm: { width: round(f.size[0] * 100), height: round(f.size[1] * 100), depth: round(f.size[2] * 100) },
  file: { name: f.file, format: "model/gltf-binary", bytes: f.bytes, sha256: f.sha },
});
const bad = (status, reason, message) => ({ status, reason, body: { error: message } });

export function respond(address, facts) {
  let url;
  try { url = new URL(address, "https://example.com"); } catch { return bad(400, "Bad request", "That isn't an address."); }
  const path = url.pathname.replace(/\/+$/, "");
  const one = path.match(/^\/api\/items\/([^/]+)$/);
  if (one) {
    const item = ITEMS.find((i) => i.slug === decodeURIComponent(one[1]));
    return item ? { status: 200, reason: "OK", body: full(item, facts[item.id]) } : bad(404, "Not found", `No item has the slug "${one[1]}".`);
  }
  if (path !== "/api/items") return bad(404, "Not found", `Nothing is at ${path || "/"}. Try /api/items.`);
  const p = { sort: "name", limit: "5", offset: "0" };
  for (const [k, v] of url.searchParams) {
    if (!(k in PARAMS)) return bad(400, "Bad request", `There is no parameter "${k}". Use ${Object.keys(PARAMS).join(", ")}.`);
    if (PARAMS[k] === "number" && !(v.trim() && Number(v) >= 0)) return bad(400, "Bad request", `"${k}" must be a number, 0 or more.`);
    p[k] = v;
  }
  if (!(p.sort in SORTS)) return bad(400, "Bad request", `"sort" can be ${Object.keys(SORTS).join(", ")}.`);
  // Every word has to start a word somewhere in the item's text or materials.
  const words = (p.q ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const found = ITEMS.filter((i) => {
    const f = facts[i.id], text = ` ${[i.name, i.slug, i.room, i.words, i.text, ...f.materials].join(" ").toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
    return words.every((w) => text.includes(` ${w}`)) && (!p.room || same(i.room, p.room)) && (!p.material || f.materials.some((m) => same(m, p.material)))
      && (!p.max_triangles || f.tris <= Number(p.max_triangles)) && (!p.max_cm || longest(f) <= Number(p.max_cm));
  });
  const by = { name: (a, b) => a.name.localeCompare(b.name), triangles: (a, b) => facts[a.id].tris - facts[b.id].tris, size: (a, b) => longest(facts[a.id]) - longest(facts[b.id]), bytes: (a, b) => facts[a.id].bytes - facts[b.id].bytes }[p.sort];
  // With words to look for, matches in the name come first.
  const inName = (i) => (words.length && words.every((w) => ` ${i.name.toLowerCase()}`.includes(` ${w}`)) ? 0 : 1);
  found.sort((a, b) => (p.sort === "name" ? inName(a) - inName(b) : 0) || by(a, b) || a.slug.localeCompare(b.slug));
  const limit = Math.min(50, Math.floor(Number(p.limit))), offset = Math.floor(Number(p.offset)), page = found.slice(offset, offset + limit);
  const more = new URLSearchParams(url.searchParams);
  more.set("offset", offset + limit);
  return { status: 200, reason: "OK", body: { total: found.length, offset, limit, next: limit && offset + limit < found.length ? `/api/items?${more}` : null, items: page.map((i) => short(i, facts[i.id])) } };
}
