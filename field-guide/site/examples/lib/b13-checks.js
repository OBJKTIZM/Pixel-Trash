/* The checks behind automated-gates. Each one reads the mesh itself and returns what it measured, whether it passes and where it fails. */
import { bounds, joined, num } from "./b13-glb.js";

// Size classes from the style contract. The sizes that split them are a guess.
export const CLASSES = [["tiny", 10, 150], ["small", 30, 500], ["medium", 200, 1500]];
export const classOf = (cm) => CLASSES.find(([, upTo]) => cm < upTo) ?? CLASSES.at(-1);
export const LIMITS = { pivot: 0.002, centre: 0.06, sliver: 3, sliverShare: 0.05, materials: 3, texture: 512, flipped: 0 };

export const CHECKS = [
  ["budget", "Triangles"], ["scale", "Real size"], ["pivot", "Pivot"], ["normals", "Normals"], ["degenerate", "Degenerate"], ["slivers", "Slivers"], ["open", "Open edges"], ["materials", "Materials"], ["textures", "Textures"],
];

export function runChecks(glb, { cm, strict = 1, allowOpen = false } = {}) {
  const { pos, nrm, index, part } = joined(glb), box = bounds(pos), tris = index.length / 3, long = Math.max(...box.size) * 100;
  const [name, , cap] = classOf(long), out = {}, put = (id, pass, value, limit, marks = {}) => { out[id] = { id, pass, value, limit, ...marks }; };
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];

  const budget = Math.round(cap * strict);
  put("budget", tris <= budget, num(tris), `${num(budget)} at most (${name})`, { wires: true });
  put("scale", long >= cm[0] && long <= cm[1], `${long.toFixed(1)} cm`, `${cm[0]} to ${cm[1]} cm longest side`, { box });

  // Pivot: the origin should sit on the ground, under the middle.
  const low = box.lo[1], off = Math.hypot((box.lo[0] + box.hi[0]) / 2, (box.lo[2] + box.hi[2]) / 2), wide = Math.max(box.size[0], box.size[2]);
  const badY = Math.abs(low) > LIMITS.pivot, badXZ = off > wide * LIMITS.centre;
  const mm = (v) => `${(v * 1000).toFixed(Math.abs(v) < 0.01 ? 1 : 0)} mm`;
  put("pivot", !badY && !badXZ, [badY ? `base ${mm(Math.abs(low))} ${low < 0 ? "below" : "above"} zero` : "base at zero", badXZ ? `${mm(off)} off center` : "centered"].join(", "), `within 2 mm of the base and ${LIMITS.centre * 100}% of the width`, { pivot: true, box });

  // Triangles: area, thinness, and whether the normals face the way the triangle does.
  const degenerate = [], slivers = [], against = [], notUnit = [];
  let worst = 0;
  for (let t = 0; t < tris; t++) {
    const ids = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]], [a, b, c] = ids.map(P);
    const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), x = c.map((v, k) => v - b[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], twice = Math.hypot(...n), edge = Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(...x));
    if (!edge || twice / (edge * edge) < 1e-4) { degenerate.push(t); continue; }
    // Smallest angle, from the side lengths
    const l = [Math.hypot(...u), Math.hypot(...w), Math.hypot(...x)].sort((p, q) => p - q), angle = Math.asin(Math.min(1, twice / (l[1] * l[2]))) * 180 / Math.PI;
    if (angle < LIMITS.sliver) slivers.push(t);
    let bad = false;
    for (const i of ids) {
      const m = [nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]], d = (m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / twice;
      if (d < 0) bad = true;
    }
    if (bad) against.push(t);
  }
  for (let i = 0; i < nrm.length; i += 3) { const e = Math.abs(Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) - 1); worst = Math.max(worst, e); if (e > 0.01) notUnit.push(i / 3); }
  put("normals", !against.length && !notUnit.length, against.length ? `${num(against.length)} faces shaded from behind` : notUnit.length ? `${num(notUnit.length)} not length 1` : "all agree with faces", "every normal length 1 and facing out", { faces: against, normals: true });
  put("degenerate", !degenerate.length, num(degenerate.length), "0 with no area", { faces: degenerate });
  const room = Math.round(tris * LIMITS.sliverShare);
  put("slivers", slivers.length <= room, num(slivers.length), `${num(room)} at most (5%), under ${LIMITS.sliver}°`, { faces: slivers });

  // Edges: joined by position, so a split normal or UV seam doesn't count as open.
  const ids = new Map(), weld = new Uint32Array(pos.length / 3);
  for (let i = 0; i < weld.length; i++) { const key = `${Math.round(pos[i * 3] * 1e5)},${Math.round(pos[i * 3 + 1] * 1e5)},${Math.round(pos[i * 3 + 2] * 1e5)}`; if (!ids.has(key)) ids.set(key, ids.size); weld[i] = ids.get(key); }
  const edges = new Map();
  for (let t = 0; t < tris; t++) for (let k = 0; k < 3; k++) {
    const a = index[t * 3 + k], b = index[t * 3 + (k + 1) % 3], p = weld[a], q = weld[b];
    if (p === q) continue;
    const key = p < q ? `${p},${q}` : `${q},${p}`, e = edges.get(key);
    if (e) e.n++; else edges.set(key, { n: 1, a, b, t });
  }
  const open = [...edges.values()].filter((e) => e.n === 1), sheets = glb.prims.map((p) => !!p.material.doubleSided), counted = allowOpen ? open.filter((e) => !sheets[part[e.t]]) : open;
  put("open", !counted.length, num(counted.length), allowOpen ? "0, except two-sided parts" : "0", { edges: counted });

  const mats = new Set(glb.prims.map((p) => p.materialIndex)).size;
  put("materials", mats <= LIMITS.materials, num(mats), `${LIMITS.materials} at most`, { parts: true });
  const pow = (v) => (v & (v - 1)) === 0, odd = glb.images.filter((i) => !pow(i.w) || !pow(i.h)), big = glb.images.filter((i) => Math.max(i.w, i.h) > LIMITS.texture);
  const bad = [...new Set([...big, ...odd])];
  put("textures", !bad.length, glb.images.length ? (bad.length ? bad : glb.images).map((i) => `${i.w} × ${i.h}`).join(", ") : "none", `${LIMITS.texture} at most, powers of two`, { images: bad });
  return { checks: CHECKS.map(([id, label]) => ({ ...out[id], label })), box, tris, joined: { pos, nrm, index, part }, class: name };
}
