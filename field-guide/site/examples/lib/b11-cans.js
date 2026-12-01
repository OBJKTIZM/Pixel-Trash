/* Drinks cans across eras, from one generator. Lids are modeled: grooves, punched holes, tear strips, tabs.
   Used by "Era as a parameter" (whole cans) and "Era-accurate details" (only the tops).

   buildEraCan({ body, lid, label, shape, opened, top, detail }) -> THREE.Group, base at y = 0, metres
     body, lid, label  which era each part comes from: "1950s" "1970s" "1980s" "2010s"
     shape             which era the lid width, lid depth and neck come from
     top               mm of wall to keep below the lid, for close-ups (0: the whole can)
     detail            1 for close-ups, 0.5 for whole cans

   Every size is a typical value in mm, from general knowledge: not measured from a can and not from a drawing. */
import * as THREE from "three";
import { rng } from "./pilotb-booth.js";

const MM = 0.001, TAU = Math.PI * 2;
export const ERAS = ["1950s", "1970s", "1980s", "2010s"];
export const CAN = {
  "1950s": { metal: "steel", pieces: 3, construction: "3 pieces, side seam", base: "seamed end", diameter: 66, height: 122, end: 66, neckHigh: 0, sideSeam: 3.4 },
  "1970s": { metal: "steel", pieces: 3, construction: "3 pieces, side seam", base: "seamed end", diameter: 66, height: 122, end: 62, neckHigh: 4, sideSeam: 2 },
  "1980s": { metal: "aluminum", pieces: 2, construction: "2 pieces, drawn cup", base: "domed", diameter: 66, height: 122, end: 58, neckHigh: 11, sideSeam: 0 },
  "2010s": { metal: "aluminum", pieces: 2, construction: "2 pieces, drawn cup", base: "domed, narrow foot", diameter: 66, height: 122, end: 52, neckHigh: 19, sideSeam: 0 },
};
export const LID = {
  "1950s": { name: "Flat top", opening: "2 punched holes", tab: "none", metal: "steel", deep: 3.2 },
  "1970s": { name: "Pull ring", opening: "tear strip, ring comes off", tab: "pull ring", metal: "aluminum", deep: 4.2 },
  "1980s": { name: "Stay tab", opening: "small pushed-in oval", tab: "stay tab", metal: "aluminum", deep: 5.6 },
  "2010s": { name: "Wide mouth", opening: "wide pushed-in oval", tab: "stay tab, larger", metal: "aluminum", deep: 6.4 },
};

/* ---------- Outlines on the lid, in mm. +z is toward the mouth. ---------- */
const ellipse = (cx, cz, a, b, n, turn = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU, x = Math.cos(t) * a, z = Math.sin(t) * b; return [cx + x * Math.cos(turn) - z * Math.sin(turn), cz + x * Math.sin(turn) + z * Math.cos(turn)]; });
// A teardrop: narrow at the rivet, wide and round near the rim.
const teardrop = (z0, z1, wide, n) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * TAU, k = (1 - Math.cos(t)) / 2;
  return [Math.sin(t) * wide * (0.34 + 0.66 * k ** 0.8), z0 + (z1 - z0) * k];
});
// The same outline with points a set distance apart.
function even(poly, gap) {
  const out = [];
  poly.forEach(([a, b], i) => { const [c, d] = poly[(i + 1) % poly.length], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / gap)); for (let k = 0; k < n; k++) out.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n]); });
  return out;
}
const egg = (cz, a, b, fat, n) => ellipse(0, cz, a, b, n).map(([x, z]) => [x * (1 + fat * ((z - cz) / b)), z]);
function inside(poly, x, z) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd; }
  return odd;
}
function away(poly, x, z) {
  let best = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[j], [c, d] = poly[i], ex = c - a, ez = d - b, t = Math.max(0, Math.min(1, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1)));
    best = Math.min(best, Math.hypot(x - a - ex * t, z - b - ez * t));
  }
  return best;
}
const grow = (poly, d) => poly.map(([x, z], i) => {
  const [a, b] = poly[(i + poly.length - 1) % poly.length], [c, e] = poly[(i + 1) % poly.length], l = Math.hypot(c - a, e - b) || 1;
  return [x + ((e - b) / l) * d, z - ((c - a) / l) * d];
});
// Triangles between scattered points (Bowyer-Watson).
function delaunay(points) {
  const j = rng(9), P = [...points.map(([x, y]) => [x + (j() - 0.5) * 0.02, y + (j() - 0.5) * 0.02]), [-900, -900], [900, -900], [0, 1200]], n = points.length;      // nudged, so no four points share a circle
  const circle = (a, b, c) => {
    const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy;
    const x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d;
    return { a, b, c, x, y, r: (ax - x) ** 2 + (ay - y) ** 2 };
  };
  let tris = [circle(n, n + 1, n + 2)];
  for (let i = 0; i < n; i++) {
    const [x, y] = P[i], edges = new Map(), keep = [];
    for (const t of tris) {
      if ((x - t.x) ** 2 + (y - t.y) ** 2 >= t.r) { keep.push(t); continue; }
      for (const [p, q] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = p < q ? p * 4096 + q : q * 4096 + p; edges.set(k, edges.has(k) ? null : [p, q]); }
    }
    for (const e of edges.values()) if (e) { const t = circle(e[0], e[1], i); if (Number.isFinite(t.r)) keep.push(t); }
    tris = keep;
  }
  return tris.filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
}
const bump = (d, w) => Math.exp(-((d / w) ** 2));
const ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- What is on each lid. R is the radius of the flat panel. ---------- */
function lidPlan(era, R) {
  if (era === "1950s") {
    // Triangular holes, as a punch opener leaves them: one to drink from, a smaller one for air.
    const punch = (a, size) => { const r = R - 1.2, at = (u, w) => [Math.sin(a) * (r - u) + Math.cos(a) * w, Math.cos(a) * (r - u) - Math.sin(a) * w]; return [at(0, -size * 0.52), at(0, -size * 0.18), at(0, size * 0.18), at(0, size * 0.52), at(size * 0.35, size * 0.36), at(size * 0.7, size * 0.17), at(size * 0.98, 0), at(size * 0.7, -size * 0.17), at(size * 0.35, -size * 0.36)]; };
    return { holes: [punch(0, 15), punch(Math.PI, 12)], punched: [0, Math.PI], rings: [R * 0.86, R * 0.78], high: (x, z) => { const d = Math.hypot(x, z); return 0.5 * bump(d - R * 0.82, 1.3); }, text: null };
  }
  if (era === "1970s") {
    const hole = teardrop(-1.5, R - 2.2, 7.6, 40);
    return { holes: [hole], score: hole, rivet: [0, -0.4, 2.6], rings: [R * 0.93],
      high: (x, z) => { const d = Math.hypot(x, z), e = away(hole, x, z), into = inside(hole, x, z); return 0.45 * bump(d - R * 0.93, 0.9) + (into ? 0.35 * ramp(0.6, 3, e) : 0.4 * bump(e - 2, 0.9)); },
      text: ["LIFT RING", "PULL BACK"] };
  }
  if (era === "1980s") {
    const hole = egg(R * 0.53, 8.6, 6.2, 0.1, 32), well = ellipse(0, -2, 12, 19, 40);
    return { holes: [hole], score: hole, rivet: [0, 0.2, 2.5], rings: [R * 0.92], well, hinge: 1,
      high: (x, z) => { const d = Math.hypot(x, z), e = away(hole, x, z), w = inside(well, x, z) ? ramp(0, 2, away(well, x, z)) : 0; return 0.4 * bump(d - R * 0.92, 0.9) - 0.75 * w + (inside(hole, x, z) ? 0.3 * ramp(0.5, 2.4, e) : 0.4 * bump(e - 1.4, 0.8)); },
      text: ["LIFT · PULL UP", "PUSH BACK"] };
  }
  const hole = egg(R * 0.5, 10.6, 8.2, 0.06, 40), well = egg(-1, 11.5, R * 0.86, 0.22, 48);
  return { holes: [hole], score: hole, rivet: [0, -0.8, 2.6], rings: [R * 0.93], well, hinge: -1,
    high: (x, z) => { const d = Math.hypot(x, z), e = away(hole, x, z), w = inside(well, x, z) ? ramp(0, 1.6, away(well, x, z)) : 0, bead = Math.abs(x) < 5 && z < -R * 0.42 ? bump(Math.hypot(x * 0.6, z + R * 0.62) - 3, 0.7) : 0; return 0.35 * bump(d - R * 0.93, 0.8) - 0.9 * w + (inside(hole, x, z) ? 0.45 * ramp(0.5, 2.6, e) * (0.6 + 0.4 * Math.cos(x * 0.6)) : 0.4 * bump(e - 1.5, 0.8)) - 0.35 * bead; },
    text: ["PLEASE RECYCLE", "CAN IT, CRUSH IT"] };
}

function geometry(pos, index, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/* Turns an outline [[r, y, crisp], ...] (mm) around the axis. v runs along the outline by length. */
function lathe(points, sides, uvs) {
  const pos = [], uv = [], index = [], nrm = [];
  const dirs = points.slice(1).map(([r, y], i) => { const dr = r - points[i][0], dy = y - points[i][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
  let len = 0;
  const along = points.map(([r, y], i) => (len += i ? Math.hypot(r - points[i - 1][0], y - points[i - 1][1]) : 0)).map((v) => v / len);
  let last = null;
  const row = ([r, y], n, v) => {
    const first = pos.length / 3;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * TAU - Math.PI, s = Math.sin(a), c = Math.cos(a);
      pos.push(s * r * MM, y * MM, c * r * MM); nrm.push(s * n[0], n[1], c * n[0]);
      uv.push(...(uvs ? uvs(i / sides, v, r, y, s, c) : [i / sides, v]));
    }
    return first;
  };
  const join = (a, b) => { for (let i = 0; i < sides; i++) index.push(a + i, a + i + 1, b + i + 1, a + i, b + i + 1, b + i); };
  points.forEach((p, j) => {
    const a = dirs[j - 1], b = dirs[j], crisp = p[2] && a && b;
    const n = a && b && !crisp ? [a[0] + b[0], a[1] + b[1]] : a || b, l = Math.hypot(...n) || 1;
    const id = row(p, [n[0] / l, n[1] / l], along[j]);
    if (last !== null) join(last, id);
    last = crisp ? row(p, b, along[j]) : id;
  });
  const g = geometry(pos, index, uv);
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  return g;
}

/* A flat part with rounded edges and an optional hole: tabs and rings. Outline in mm. */
function plate(outline, hole, thick, round, detail) {
  const path = (list) => list.map(([x, z]) => new THREE.Vector2(x, z));
  const shape = new THREE.Shape(path(outline));
  if (hole) shape.holes.push(new THREE.Path(path(hole)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.01, thick - 2 * round), bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: detail > 0.7 ? 2 : 1 });
  g.rotateX(Math.PI / 2).translate(0, thick - round, 0).scale(MM, MM, MM);      // outline y becomes +z
  return crease(g, 0.75);
}
function crease(g, angle) {
  const src = g.index ? g.toNonIndexed() : g, p = src.attributes.position, sum = new Map(), face = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const key = (i) => `${Math.round(p.getX(i) * 1e6)},${Math.round(p.getY(i) * 1e6)},${Math.round(p.getZ(i) * 1e6)}`;
  for (let t = 0; t < p.count; t += 3) {
    A.fromBufferAttribute(p, t); B.fromBufferAttribute(p, t + 1); C.fromBufferAttribute(p, t + 2);
    const n = B.sub(A).cross(C.sub(A)).clone();
    face.push(n);
    for (let k = 0; k < 3; k++) { const q = key(t + k); if (!sum.has(q)) sum.set(q, []); sum.get(q).push(n); }
  }
  // Shared vertices where the normals agree, so the counts stay honest.
  const pos = [], nrm = [], index = [], ids = new Map(), cos = Math.cos(angle);
  for (let i = 0; i < p.count; i++) {
    const f = face[Math.floor(i / 3)], u = f.clone().normalize(), n = new THREE.Vector3();
    for (const q of sum.get(key(i))) if (u.dot(q.clone().normalize()) > cos) n.add(q);
    n.normalize();
    const k = `${key(i)}|${n.toArray().map((v) => v.toFixed(2))}`;
    if (!ids.has(k)) { ids.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); nrm.push(n.x, n.y, n.z); }
    index.push(ids.get(k));
  }
  const out = geometry(pos, index);
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  return out;
}

/* ---------- Materials ---------- */
const METAL = { steel: { color: 0x9d9a92, roughness: 0.42 }, aluminum: { color: 0xcfd2d4, roughness: 0.3 } };
const metal = (kind, extra = {}) => new THREE.MeshStandardMaterial({ ...METAL[kind], metalness: 1, side: THREE.DoubleSide, ...extra });

// The lid's finest marks: score lines, turning marks and pressed words, as a normal map.
function fineMap(plan, R, size) {
  const N = size, h = new Float32Array(N * N), c = Object.assign(document.createElement("canvas"), { width: N, height: N }), x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#000"; x.fillRect(0, 0, N, N);
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `600 ${N * 0.04}px Arial, Helvetica, sans-serif`;
  if (plan.text) plan.text.forEach((word, i) => {
    // Along the edge, left and right of the tab
    const chars = [...word], r = N * 0.425, mid = i ? 0 : Math.PI;
    chars.forEach((ch, k) => { const a = mid + (k - (chars.length - 1) / 2) * 0.083; x.save(); x.translate(N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r); x.rotate(a + Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); });
  });
  const words = x.getImageData(0, 0, N, N).data.filter((_, i) => i % 4 === 0), line = (poly, w, shade) => { x.strokeStyle = `rgb(${shade},${shade},${shade})`; x.lineWidth = (w * N) / (2 * R); x.beginPath(); for (const [a, b] of poly) x.lineTo((a / (2 * R) + 0.5) * N, (b / (2 * R) + 0.5) * N); x.closePath(); x.stroke(); };
  x.fillRect(0, 0, 0, 0); x.fillStyle = "#000"; x.fillRect(0, 0, N, N);
  if (plan.score) { line(plan.score, 0.42, 255); line(grow(plan.score, 1.1), 0.3, 110); }
  const cuts = x.getImageData(0, 0, N, N).data, rnd = rng(4);
  for (let p = 0; p < N * N; p++) {
    const u = (((p % N) + 0.5) / N - 0.5) * 2 * R, v = ((Math.floor(p / N) + 0.5) / N - 0.5) * 2 * R, d = Math.hypot(u, v);
    h[p] = (words[p] / 255) * 0.14 - (cuts[p * 4] / 255) * 0.2 + Math.sin(d * 9) * 0.003 + Math.sin(d * 2.3 + 1) * 0.004 + (rnd() - 0.5) * 0.012;
  }
  const img = x.createImageData(N, N), px = N / (2 * R);
  const at = (i, j) => h[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q += 4) {
    const a = -(at(i + 1, j) - at(i - 1, j)) * px * 0.5, b = (at(i, j + 1) - at(i, j - 1)) * px * 0.5, l = Math.hypot(a, b, 1);
    img.data[q] = (a / l) * 127.5 + 127.5; img.data[q + 1] = (b / l) * 127.5 + 127.5; img.data[q + 2] = 127.5 / l + 127.5; img.data[q + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/* ---------- The lid ---------- */
// A sheet bent along one line: the strip torn off, or the flap pushed into the can.
function flap(outline, { hinge, angle, curl = 0, drop = 0, side = 1 }) {
  const cut = THREE.ShapeUtils.triangulateShape(outline.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const pos = [];
  for (const [x, z] of outline) {
    const u = side * (hinge - z), bent = angle + curl * Math.max(0, u);
    pos.push(x * MM, (-Math.sin(bent) * Math.max(0, u) - drop) * MM, (hinge - side * Math.cos(bent) * Math.max(0, u)) * MM);
  }
  const g = geometry(pos, cut.flat());
  g.computeVertexNormals();
  return g;
}
// A torn strip rolls up along its length, away from the ring.
function curled(outline, k, rows) {
  const z1 = Math.max(...outline.map((p) => p[1])), pos = [], index = [];
  for (let j = 0; j <= rows; j++) {
    const z = (z1 * (0.02 + 0.97 * (j / rows))), near = outline.filter((p) => p[0] > 0).reduce((a, p) => (Math.abs(p[1] - z) < Math.abs(a[1] - z) ? p : a)), w = near[0];
    for (const x of [-w, -w * 0.5, 0, w * 0.5, w]) pos.push(x * MM, ((1 - Math.cos(k * z)) / k) * MM, (-Math.sin(k * z) / k) * MM);
    if (j) for (let i = 0; i < 4; i++) { const a = (j - 1) * 5 + i; index.push(a, a + 1, a + 6, a, a + 6, a + 5); }
  }
  const g = geometry(pos, index);
  g.computeVertexNormals();
  return g;
}
const TAB = { "1980s": [-15.6, 5, 7], "2010s": [-18.2, 5.4, 8] };
const tabOutline = (era) => stayTab(...TAB[era], 40);
const stayTab = (z0, z1, w, n) => Array.from({ length: n }, (_, i) => {       // a rounded tab, narrower at the nose
  const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t), p = 2.8, x = Math.sign(c) * Math.abs(c) ** (2 / p), y = Math.sign(s) * Math.abs(s) ** (2 / p);
  return [x * w * (1 - 0.14 * Math.max(0, y)), (z0 + z1) / 2 + (y * (z1 - z0)) / 2];
});

function buildLid(era, can, opened, detail) {
  const lid = LID[era], R = can.end / 2 - 3.6, plan = lidPlan(era, R), top = can.height, deck = top - can.deep + (era === "1950s" ? 0 : 1.4);
  const g = new THREE.Group(), bright = metal(lid.metal, { color: lid.metal === "steel" ? 0xa9a69d : 0xdcdfe1, roughness: 0.24 }), sides = Math.round(56 * Math.max(0.5, detail)), shell = metal(lid.metal);
  const add = (geo, material = shell, name = "") => { const m = new THREE.Mesh(geo, material); m.name = name; g.add(m); return m; };

  // Rolled rim, chuck wall, countersink groove, panel edge
  const out = can.end / 2, low = top - can.deep;
  const rimShade = (r, y) => (r < out - 1 ? 1 - 0.55 * ramp(top - 1, low, y) : r < out - 0.2 && y < top - 2 ? 0.5 : 1);
  const rim = [[out - 0.4, top - 3.2, true], [out + 0.75, top - 3, false], [out + 0.95, top - 1.6, false], [out + 0.7, top - 0.35, false], [out - 0.1, top, false], [out - 1, top - 0.3, false], [out - 1.35, top - 1.1, false], [R + 1.1, low - 0.2, false], [R + 0.5, low - (era === "1950s" ? 0.1 : 0.9), false], [R, deck - 0.15, false], [R - 0.5, deck, true]];
  const rimShape = lathe(rim, sides), rp = rimShape.attributes.position;
  rimShape.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: rp.count }, (_, i) => { const k = rimShade(Math.hypot(rp.getX(i), rp.getZ(i)) / MM, rp.getY(i) / MM); return [k, k, k]; }).flat(), 3));
  add(rimShape, metal(lid.metal, { vertexColors: true }), "rim");

  // Panel, with its holes cut out
  const rEdge = R - 0.5, points = [], cell = new Map(), far = (x, z, gap) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of cell.get(`${Math.floor(x) + i},${Math.floor(z) + j}`) || []) if (Math.hypot(q[0] - x, q[1] - z) < gap) return false; return true; };
  const keep = (x, z) => { const k = `${Math.floor(x)},${Math.floor(z)}`; if (!cell.has(k)) cell.set(k, []); cell.get(k).push([x, z]); points.push([x, z]); };
  const put = (list, gap) => { for (const [x, z] of list) if (Math.hypot(x, z) < rEdge - 0.3 && far(x, z, gap)) keep(x, z); };
  for (let i = 0; i < sides; i++) { const a = (i / sides) * TAU - Math.PI; keep(Math.sin(a) * rEdge, Math.cos(a) * rEdge); }
  const step = 1.1 / Math.max(0.6, detail), open = opened ? plan.holes : [];
  for (const hole of plan.holes) if (opened || plan.score) {
    const edge = even(hole, step);
    put(edge, 0.3);
    for (const d of opened ? [0.8, 1.6, 2.6] : [0.8, 1.6, 2.6, -0.8, -2.2]) put(grow(edge, d).filter((q) => away(hole, ...q) > Math.abs(d) * 0.8), 0.75);
  }
  plan.rings.forEach((r) => [-1.4, -0.7, 0, 0.7, 1.4].forEach((d) => put(Array.from({ length: sides }, (_, i) => { const a = (i / sides) * TAU; return [Math.sin(a) * (r + d), Math.cos(a) * (r + d)]; }), 0.6)));
  if (plan.well) for (const d of [0.1, -0.9, -2]) put(even(grow(plan.well, d), step * 1.5), 0.8);
  const gap = 3.4 / detail ** 0.5, rows = Math.ceil(R / gap) + 1;
  for (let j = -rows; j <= rows; j++) for (let i = -rows; i <= rows; i++) put([[(i + (j & 1) * 0.5) * gap, j * gap * 0.87]], 1.8);
  const pos = [], uv = [], index = [];
  const rise = (x, z) => {
    let y = plan.high(x, z) * ramp(rEdge, rEdge - 1, Math.hypot(x, z));
    if (opened && plan.punched) for (const h of plan.holes) if (!inside(h, x, z) || away(h, x, z) < 0.2) y -= 1.1 * ramp(4, 0, away(h, x, z));      // the sheet is dragged down at the cut
    return y;
  };
  for (const [x, z] of points) { pos.push(x * MM, (deck + rise(x, z)) * MM, z * MM); uv.push(0.5 + x / (2 * R), 0.5 - z / (2 * R)); }
  for (const [a, b, c] of delaunay(points)) {
    const x = (points[a][0] + points[b][0] + points[c][0]) / 3, z = (points[a][1] + points[b][1] + points[c][1]) / 3;
    if (open.some((h) => inside(h, x, z))) continue;
    const up = (points[b][0] - points[a][0]) * (points[c][1] - points[a][1]) - (points[b][1] - points[a][1]) * (points[c][0] - points[a][0]);
    if (Math.abs(up) < 1e-4) continue;
    index.push(...(up > 0 ? [a, c, b] : [a, b, c]));
  }
  const panel = geometry(pos, index, uv);
  panel.computeVertexNormals();
  // Less light reaches the metal beside the tab and the rim, so it is darker there.
  const covers = lid.tab.startsWith("stay") ? [tabOutline(era).map(([x, z]) => [x, z + plan.rivet[1]])] : era === "1970s" && !opened ? [ellipse(0, -15, 10.4, 9.8, 30), ellipse(0, -2, 3.4, 4.4, 16)] : era === "1970s" ? [ellipse(-7 + 12.6 * Math.sin(1.15), -10.5 + 12.6 * Math.cos(1.15), 10.4, 9.8, 30)] : [];
  panel.setAttribute("color", new THREE.Float32BufferAttribute(points.flatMap(([x, z]) => {
    let k = 1 - 0.4 * ramp(3, 0, rEdge - Math.hypot(x, z));
    for (const c of covers) k *= inside(c, x, z) ? 0.62 : 1 - 0.5 * ramp(2.4, 0, away(c, x, z));
    return [k, k, k];
  }), 3));
  add(panel, metal(lid.metal, { ...(lid.metal === "aluminum" ? { color: 0xc4c8ca, roughness: 0.34 } : {}), vertexColors: true, normalMap: fineMap(plan, R, detail > 0.7 ? 768 : 320) }), "panel");

  // Cut edges, and the dark inside
  for (const raw of open) {
    const hole = even(raw, step), p = [], q = [], n = hole.length, deep = plan.punched ? 2.6 : 1;
    hole.forEach(([x, z]) => { const y = deck + rise(x, z), s = plan.punched ? 0.94 : 0.97, cx = hole.reduce((t, k) => t + k[0], 0) / n, cz = hole.reduce((t, k) => t + k[1], 0) / n; p.push(x * MM, y * MM, z * MM, (cx + (x - cx) * s) * MM, (y - deep) * MM, (cz + (z - cz) * s) * MM); });
    for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; q.push(a, b, a + 1, b, b + 1, a + 1); }
    const e = geometry(p, q); e.computeVertexNormals();
    add(e, shell, "cut edge");
  }
  if (opened) {
    const dark = new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide });
    add(lathe([[0, deck - 14], [R - 0.6, deck - 14, true], [R - 0.6, deck - 0.6]], Math.round(sides / 2)), dark, "inside");
  }
  const place = (m, x, y, z) => { m.position.set(x * MM, y * MM, z * MM); return m; };

  if (plan.punched && opened) for (const [k, hole] of plan.holes.entries()) {
    // The cut triangle, folded down at the rim
    const s = k ? -1 : 1, local = hole.map(([x, z]) => [x * 0.92, z * s]), far = Math.max(...local.map((p) => p[1]));
    const f = flap(local, { hinge: far, angle: 1.15, drop: 1.2 });
    if (k) f.scale(1, 1, -1);
    place(add(f, metal(lid.metal, { color: 0x6a6760, roughness: 0.5 }), "punched flap"), 0, deck, 0);
  }
  if (plan.rivet) {
    const [rx, rz, r] = plan.rivet, lift = opened && era === "1970s" ? 0 : 1.1, head = [[r * 1.5, -0.4], [r * 1.05, 0.5], [r * 0.95, 1.3 + lift], [r * 0.7, 1.75 + lift], [0, 1.85 + lift]];
    if (!(era === "1970s" && opened)) place(add(lathe(head, 16), shell, "rivet"), rx, deck + plan.high(rx, rz), rz);
  }
  if (era === "1970s" && !opened) {
    const ring = new THREE.Group(), tongue = [[-2.6, 1.6], [-3.2, -1], [-3.4, -4.4], [-2.6, -6.2], [2.6, -6.2], [3.4, -4.4], [3.2, -1], [2.6, 1.6], [1.2, 2.8], [-1.2, 2.8]].reverse();
    ring.add(new THREE.Mesh(plate(tongue, null, 0.9, 0.3, detail), bright), new THREE.Mesh(plate(ellipse(0, -14.6, 10.4, 9.8, 30), ellipse(0, -14.9, 7.6, 6.9, 24), 1.6, 0.65, detail), bright));
    ring.position.set(0, (deck + 1.5) * MM, plan.rivet[1] * MM);
    ring.rotation.x = -0.035;
    g.add(ring);
  }
  if (era === "1970s" && opened) {
    // The strip that came off with its ring, dropped on the lid's edge
    const strip = new THREE.Group();
    strip.add(new THREE.Mesh(curled(teardrop(0, R - 1, 7.2, 60), 0.15, detail > 0.7 ? 14 : 8), bright), new THREE.Mesh(plate(ellipse(0, 12.6, 10.4, 9.8, 30), ellipse(0, 12.9, 7.6, 6.9, 24), 1.6, 0.65, detail), bright), new THREE.Mesh(plate([[-3, 5], [-3.2, -2.4], [3.2, -2.4], [3, 5]].reverse(), null, 1, 0.3, detail), bright));
    strip.position.set(-7 * MM, (deck + 0.9) * MM, -10.5 * MM);
    strip.rotation.set(0, 1.15, 0);
    strip.name = "ring";
    g.add(strip);
  }
  if (lid.tab.startsWith("stay")) {
    const wide = era === "2010s", [z0, , w] = TAB[era], body = tabOutline(era), finger = wide ? stayTab(z0 + 2, z0 + 8.6, w - 2.6, 24) : ellipse(0, z0 + 6, w - 2.2, 4.2, 24);
    const tab = new THREE.Group();
    tab.add(new THREE.Mesh(plate(body, finger, 1.7, 0.6, detail), bright));
    // The tongue under the rivet sits lower than the tab around it
    tab.add(new THREE.Mesh(plate(ellipse(0, 0, 3.9, 3.4, 18), null, 0.5, 0.2, detail), bright).translateY(1.55 * MM));
    const ridge = plate(ellipse(0, wide ? -5.2 : -4.6, w - 3, 0.7, 16), null, 0.6, 0.28, detail);
    tab.add(new THREE.Mesh(ridge, bright).translateY(1.45 * MM));
    tab.position.set(0, (deck + 0.25) * MM, plan.rivet[1] * MM);
    tab.rotation.x = opened ? 0.05 : 0.012;
    g.add(tab);
  }
  if (plan.hinge && opened) {
    // Pushed in, still held near the tab
    const hole = plan.holes[0], zs = hole.map((p) => p[1]), near = Math.min(...zs);
    const f = flap(hole.map(([x, z]) => [x * 0.93, z]), { hinge: near, angle: 1.0, side: -1, drop: 0.8 });
    place(add(f, metal(lid.metal, { color: 0x6f7274, roughness: 0.45 }), "pushed-in flap"), 0, deck, 0);
  }
  return g;
}

/* ---------- The label, one style per era. The brand stays the same. ---------- */
const LABELS = {};
const W = 1024, H = 512;
const sheet = () => { const make = (k) => Object.assign(document.createElement("canvas"), { width: W / k, height: H / k }); const color = make(1), surface = make(2), c = color.getContext("2d"), o = surface.getContext("2d"); o.scale(0.5, 0.5); c.lineJoin = "round"; return { color, surface, c, o }; };
const surf = (o, rough, met, path) => { o.fillStyle = `rgb(255,${Math.round(rough * 255)},${Math.round(met * 255)})`; o.beginPath(); path(o); o.fill(); };
const word = (c, s, x, y, size, max, { font = "Arial, Helvetica, sans-serif", weight = 800, slant = "", fill = "#fff", stroke, width = 0, squeeze = 1, spacing = "0px" } = {}) => {
  c.save(); c.font = `${slant} ${weight} ${size}px ${font}`; c.letterSpacing = spacing; c.textAlign = "center"; c.textBaseline = "middle";
  const w = c.measureText(s).width * squeeze; c.translate(x, y); c.scale(squeeze * Math.min(1, max / w), 1);
  if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.strokeText(s, 0, 0); }
  c.fillStyle = fill; c.fillText(s, 0, 0); c.restore();
};
const bars = (c, x, y, w, h) => { const r = rng(8); c.fillStyle = "#f6f4ee"; c.fillRect(x, y, w, h); c.fillStyle = "#151515"; for (let i = w * 0.08; i < w * 0.9;) { const b = w * (0.012 + r() * 0.03); c.fillRect(x + i, y + h * 0.08, b, h * 0.7); i += b + w * (0.015 + r() * 0.03); } };
const print = (c, x, y, w, n, gap, color) => { const r = rng(6); c.fillStyle = color; for (let i = 0; i < n; i++) c.fillRect(x, y + i * gap, w * (0.65 + r() * 0.35), gap * 0.32); };
export const STYLES = {
  "1950s": { look: "badge and script on cream", colors: ["#efe4c8", "#b3341f", "#1e4a36"], finish: "satin print", barcode: "none" },
  "1970s": { look: "rounded letters, stripes", colors: ["#e9912a", "#5b2a15", "#f3d9a0"], finish: "gloss print", barcode: "none" },
  "1980s": { look: "slanted letters, pinstripes", colors: ["#f1f1ee", "#d62c2c", "#233a86"], finish: "gloss over metal", barcode: "yes" },
  "2010s": { look: "tall plain wordmark", colors: ["#f26a1b", "#14181d", "#ffd9b8"], finish: "matt print", barcode: "yes" },
};
const ART = {
  "1950s"({ c, o }) {
    const [cream, red, green] = STYLES["1950s"].colors;
    c.fillStyle = cream; c.fillRect(0, 0, W, H);
    surf(o, 0.5, 0.15, (q) => q.rect(0, 0, W, H));
    c.fillStyle = green; c.fillRect(0, 0, W, 66); c.fillRect(0, 446, W, 66);
    c.fillStyle = "#c79a3b"; c.fillRect(0, 70, W, 7); c.fillRect(0, 435, W, 7);
    for (const x of [256, 768]) {
      c.fillStyle = "#c79a3b"; c.beginPath(); c.moveTo(x, 88); c.lineTo(x + 196, 256); c.lineTo(x, 424); c.lineTo(x - 196, 256); c.fill();
      c.fillStyle = red; c.beginPath(); c.moveTo(x, 100); c.lineTo(x + 182, 256); c.lineTo(x, 412); c.lineTo(x - 182, 256); c.fill();
      c.fillStyle = cream; c.fillRect(x - 214, 206, 428, 96);
      c.fillStyle = green; c.fillRect(x - 214, 206, 428, 8); c.fillRect(x - 214, 294, 428, 8);
      word(c, "Brindlo", x, 252, 104, 390, { font: "'Snell Roundhand','Brush Script MT','Segoe Script',Georgia, serif", weight: 700, slant: "italic", fill: red, stroke: red, width: 4 });
      word(c, "ORANGE", x, 164, 30, 120, { font: "Georgia, 'Times New Roman', serif", weight: 700, fill: cream, spacing: "4px" });
      word(c, "SODA", x, 346, 30, 110, { font: "Georgia, 'Times New Roman', serif", weight: 700, fill: cream, spacing: "4px" });
      word(c, "OPEN WITH PUNCH OPENER", x, 35, 24, 340, { font: "Georgia, serif", weight: 700, fill: cream, spacing: "2px" });
      word(c, "12 FLUID OUNCES", x, 478, 24, 300, { font: "Georgia, serif", weight: 700, fill: cream, spacing: "2px" });
    }
  },
  "1970s"({ c, o }) {
    const [orange, brown, pale] = STYLES["1970s"].colors;
    c.fillStyle = orange; c.fillRect(0, 0, W, H);
    surf(o, 0.34, 0.2, (q) => q.rect(0, 0, W, H));
    for (const x of [256, 768]) {
      const ring = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, 486, r, Math.PI, TAU); c.fill(); };
      c.fillStyle = brown; c.fillRect(x - 256, 486, 512, 26);
      [[222, brown], [196, "#c8501d"], [168, orange], [140, pale], [110, "#c8501d"], [78, brown]].forEach(([r, f]) => ring(r, f));
      word(c, "brindlo", x, 150, 128, 420, { font: "'Arial Rounded MT Bold','Arial Black',Arial, sans-serif", weight: 700, fill: pale, stroke: brown, width: 34, squeeze: 0.95 });
      word(c, "brindlo", x, 150, 128, 420, { font: "'Arial Rounded MT Bold','Arial Black',Arial, sans-serif", weight: 700, fill: pale, stroke: pale, width: 6, squeeze: 0.95 });
      word(c, "orange soda", x, 238, 38, 300, { font: "'Arial Rounded MT Bold',Arial, sans-serif", weight: 700, fill: brown });
    }
    for (const x of [0, 512]) { c.fillStyle = brown; c.fillRect(x - 12, 0, 24, H); word(c, "12 fl oz", x + (x ? 0 : W), 60, 1, 1); }
    print(c, 24, 120, 60, 9, 18, brown);
  },
  "1980s"({ c, o }) {
    const [white, red, blue] = STYLES["1980s"].colors;
    c.fillStyle = white; c.fillRect(0, 0, W, H);
    surf(o, 0.3, 0.5, (q) => q.rect(0, 0, W, H));
    c.fillStyle = "#c9cdd2"; for (let x = 0; x < W; x += 16) c.fillRect(x, 0, 2, H);
    for (const x of [256, 768]) {
      c.save(); c.translate(x, 256); c.transform(1, 0, -0.32, 1, 0, 0);
      c.fillStyle = blue; c.fillRect(-250, 62, 520, 92); c.fillStyle = red; c.fillRect(-250, -110, 520, 150); c.fillStyle = "#f5a11c"; c.fillRect(-250, 46, 520, 10);
      c.restore();
      word(c, "BRINDLO", x, 222, 104, 400, { font: "'Arial Black',Arial, sans-serif", weight: 900, slant: "italic", fill: "#fff", stroke: "#8e1515", width: 10, squeeze: 0.8 });
      word(c, "ORANGE SODA", x - 34, 366, 44, 330, { weight: 800, slant: "italic", fill: "#fff", spacing: "2px" });
      word(c, "355 ml   12 fl oz", x, 456, 26, 260, { weight: 700, fill: blue });
      c.save(); c.translate(x - 130, 78); c.rotate(-0.16); c.fillStyle = "#f5a11c"; c.beginPath(); for (let k = 0; k < 20; k++) { const r = k % 2 ? 42 : 58, a = (k / 20) * TAU; c.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.8); } c.fill(); word(c, "NEW", 0, 2, 42, 100, { weight: 900, slant: "italic", fill: blue }); c.restore();
    }
    bars(c, 470, 300, 84, 110); print(c, 470, 130, 84, 9, 16, "#5a6070");
    print(c, 984, 130, 60, 15, 16, "#5a6070");
  },
  "2010s"({ c, o }) {
    const [orange, ink, pale] = STYLES["2010s"].colors;
    c.fillStyle = orange; c.fillRect(0, 0, W, H);
    surf(o, 0.62, 0.35, (q) => q.rect(0, 0, W, H));
    for (const x of [256, 768]) {
      c.save(); c.beginPath(); c.rect(x - 256, 0, 512, H); c.clip();
      c.fillStyle = "#ff8f3f"; c.beginPath(); c.arc(x + 70, 420, 220, 0, TAU); c.fill();
      c.strokeStyle = pale; c.lineWidth = 7; c.beginPath(); c.arc(x + 70, 420, 200, 0, TAU); c.stroke();
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; c.beginPath(); c.moveTo(x + 70 + Math.cos(a) * 26, 420 + Math.sin(a) * 26); c.lineTo(x + 70 + Math.cos(a) * 196, 420 + Math.sin(a) * 196); c.stroke(); }
      c.restore();
      c.save(); c.translate(x - 60, 262); c.rotate(-Math.PI / 2);
      word(c, "brindlo", 0, 0, 168, 450, { font: "'Helvetica Neue', Helvetica, Arial, sans-serif", weight: 700, fill: ink, squeeze: 0.8 });
      c.restore();
      word(c, "orange", x + 96, 90, 38, 180, { weight: 500, fill: ink }); word(c, "sparkling soda", x + 96, 128, 26, 200, { weight: 400, fill: ink });
      c.fillStyle = ink; c.beginPath(); c.roundRect(x + 46, 160, 100, 50, 8); c.fill(); word(c, "138 cal", x + 96, 186, 24, 84, { weight: 700, fill: pale });
    }
    bars(c, 476, 60, 72, 120); print(c, 478, 210, 68, 11, 14, ink); print(c, 990, 60, 60, 20, 14, ink);
  },
};
// Cans of three pieces leave the side seam unprinted.
const TURN = 0.091, SEAM_AT = 0.5;      // turns the label so one logo and the seam both face the start of the view
export function labelArt(era, seam = 0) {
  const key = `${era}:${seam}`;
  if (!LABELS[key]) {
    const s = sheet();
    ART[era](s);
    const { c, o } = s, r = rng(31);
    if (seam) {
      const w = (seam / (Math.PI * 66)) * W, x = SEAM_AT * W;
      c.fillStyle = "#8d8a83"; c.fillRect(x - w * 1.1, 0, w * 2.2, H); surf(o, 0.42, 0.95, (q) => q.rect(x - w * 1.1, 0, w * 2.2, H));
      c.fillStyle = "#b9b6ad"; c.fillRect(x - w * 0.5, 0, w * 0.35, H); c.fillStyle = "rgba(20,18,16,.75)"; c.fillRect(x + w * 0.3, 0, w * 0.22, H);
    }
    for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(245,242,235,${0.08 + r() * 0.22})`; c.lineWidth = 0.8 + r() * 1.6; const x = r() * W, y = r() * H, a = r() * 3, l = 5 + r() * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    for (const [y0, y1] of [[0, 34], [H, H - 34]]) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(20,14,8,.4)"); g.addColorStop(1, "rgba(20,14,8,0)"); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, 34); }
    LABELS[key] = s;
  }
  return LABELS[key];
}

/* ---------- The can ---------- */
export function buildEraCan({ body = "2010s", lid = body, label = body, shape = body, opened = true, top = 0, detail = 0.6 } = {}) {
  const { end: lidWide, neckHigh } = CAN[shape], can = { ...CAN[body], end: lidWide, neckHigh, deep: LID[shape].deep }, g = new THREE.Group(), R = can.diameter / 2, end = can.end / 2, sides = Math.round(48 * Math.max(0.5, detail)) & ~1;
  const art = labelArt(label, can.sideSeam), tex = (c, data) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; if (!data) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const orm = tex(art.surface, true), skin = new THREE.MeshStandardMaterial({ map: tex(art.color), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
  const bare = metal(can.metal);
  const add = (geo, m, name) => { const x = new THREE.Mesh(geo, m); x.name = name; g.add(x); return x; };

  // Wall: straight, with or without a neck
  const under = can.height - 3.1, shoulder = under - can.neckHigh, foot = can.pieces === 3 ? 3.2 : 8, from = top ? can.height - top : foot;
  const wall = [[R, from], ...(top ? [] : can.pieces === 2 ? [[R, 40], [R, 80]] : [[R, 60]]), [R, shoulder]];
  if (can.neckHigh > 6) { const n = detail > 0.7 ? 6 : 4; for (let i = 1; i <= n; i++) { const t = i / n, s = t * t * (3 - 2 * t); wall.push([R + (end - 0.4 - R) * s, shoulder + can.neckHigh * t]); } }
  else if (can.neckHigh) wall.push([R - 0.3, shoulder + 0.8], [end - 0.3, under - 0.6], [end - 0.4, under]);
  const seen = wall.filter(([, y]) => y >= from - 0.01);
  add(lathe(seen, sides, (u, v, r, y) => [u - TURN, (y - foot) / (under - foot)]), skin, "wall");
  if (can.pieces === 3 && can.sideSeam) {
    // The lap of the side seam stands up from the wall
    const a = (SEAM_AT + TURN) * TAU - Math.PI, w = can.sideSeam / 2 / R, p = [], q = [], n = [], uv = [], h = 0.35;
    const rowsY = [from + (top ? 0 : 0.4), shoulder];
    for (const y of rowsY) for (const [k, e] of [[-w, 0], [-w * 0.8, h], [w * 0.8, h], [w, 0]]) { const s = Math.sin(a + k), c = Math.cos(a + k); p.push(s * (R + e) * MM, y * MM, c * (R + e) * MM); n.push(s, 0, c); }
    for (let i = 0; i < 3; i++) q.push(i, i + 1, i + 5, i, i + 5, i + 4);
    const strip = geometry(p, q); strip.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    add(strip, metal("steel", { color: 0xa8a49a, roughness: 0.5, metalness: 0.5 }), "side seam");
  }
  if (top) add(lathe([[0, from + 0.2], [R - 0.2, from, true], [R, from]], sides), bare, "cut");
  else if (can.pieces === 3) add(lathe([[0, 3], [R - 2.4, 3, true], [R - 1.6, 0.2, false], [R - 0.2, 0, false], [R + 0.85, 0.5, false], [R + 0.9, 2.8, false], [R, 3.4]], sides), bare, "base");
  else { const f = body === "2010s" ? R - 9 : R - 6.5; add(lathe([[0, 9.5], [f * 0.7, 7.6], [f - 2.4, 1.2], [f - 1.2, 0], [f, 0.2], [f + 1.2, 1.4], [R, 8]], sides), bare, "base"); }
  const cover = buildLid(lid, can, opened, detail);
  g.add(cover);
  if (top) g.children.forEach((c) => (c.position.y -= from * MM));
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}
