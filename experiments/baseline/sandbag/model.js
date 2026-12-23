// Sandbag baseline: the filled woven plastic bag from field-guide/probes/sandbag, in as few triangles as look the same at 2 m.
// make() is the baseline, make("under") one step too far. Sizes in millimetres here, metres in the mesh.
import * as THREE from "three";

const L = 396, N = 132, W = 249.2, H = 117.48, CENTRE = 66;   // body, neck, width, height; CENTRE puts the origin mid bag and neck

// ---------- The soft shape: the detailed model's own surface, used only for smooth normals ----------

const STATIONS = [[0, 0.9, 0.04, 0.55], [0.05, 0.98, 0.01, 0.88], [0.2, 1, 0, 1], [0.5, 1, 0, 1], [0.78, 0.97, 0, 0.93], [0.9, 0.7, 0.01, 0.7], [0.96, 0.33, 0.02, 0.42], [1, 0.25, 0.02, 0.3]];
function stadium(Ws, Hs, y0, j) {
  const zw = Ws / 2, rt = Math.min(Hs / 2, zw), rb = Math.max(0, Math.min(Ws / 6, Hs - rt));
  const top = (k) => { if (k >= 4) return [y0 + Hs, 0]; const f = (k / 3) * Math.PI / 2; return [y0 + Hs - rt + rt * Math.sin(f), zw - rt + rt * Math.cos(f)]; };
  const bottom = (m) => { if (m === 0) return top(0); if (m >= 4) return [y0, 0]; const f = (-(m - 1) / 2) * Math.PI / 2; return [y0 + rb + rb * Math.sin(f), zw - rb + rb * Math.cos(f)]; };
  if (j <= 4) return top(j);
  if (j <= 8) { const [y, z] = top(8 - j); return [y, -z]; }
  if (j <= 12) { const [y, z] = bottom(j - 8); return [y, -z]; }
  return bottom(16 - j);
}
function softNormals() {
  const rows = STATIONS.map(([t, ws, a, b]) => Array.from({ length: 16 }, (_, j) => { const [y, z] = stadium(ws * W, (b - a) * H, a * H, j); return [-L / 2 + t * L, y, z]; }));
  const pos = rows.flat(2), idx = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 16; j++) {
    const a = i * 16 + j, b = i * 16 + ((j + 1) % 16), c = a + 16, d = b + 16;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal, at = (i, j) => new THREE.Vector3().fromBufferAttribute(n, i * 16 + (((j % 16) + 16) % 16));
  return (x, j) => {   // x in mm along the bag, j a fraction of the detailed model's 16 points round it
    let i = 0; while (i < rows.length - 2 && x > rows[i + 1][0][0]) i++;
    const t = THREE.MathUtils.clamp((x - rows[i][0][0]) / (rows[i + 1][0][0] - rows[i][0][0]), 0, 1), k = Math.floor(j), f = j - k;
    return at(i, k).lerp(at(i, k + 1), f).lerp(at(i + 1, k).lerp(at(i + 1, k + 1), f), t).normalize();
  };
}

// ---------- The mesh ----------

const HALVES = (() => { const h = 0.78, w = h / (660 / 356); return [[0.02, 0.2, 0.02 + w, 0.98], [0.05 + w, 0.2, 0.05 + 2 * w, 0.98]]; })();
const ENDS = [0.02, 0.01, 0.3, 0.17];   // the closed end's cap (upper part) and the mouth's dark inside (lower part)
const lerp = (a, b, t) => a + (b - a) * t;
const vX = (x) => THREE.MathUtils.clamp((x + L / 2) / (L + N), 0, 1);
const halfUV = (h, f, x) => [lerp(HALVES[h][0], HALVES[h][2], f), lerp(HALVES[h][1], HALVES[h][3], vX(x))];
const V = (p) => new THREE.Vector3(...p);

// A part collects triangles of corners {p, uv, n}; each triangle is wound to face away from the bag's middle line.
function part() {
  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  const add = (c) => {
    const key = [...c.p, ...c.uv, ...c.n.toArray()].map((v) => v.toFixed(5)).join();
    if (!seen.has(key)) { seen.set(key, pos.length / 3); pos.push((c.p[0] - CENTRE) / 1000, c.p[1] / 1000, c.p[2] / 1000); uv.push(...c.uv); nor.push(c.n.x, c.n.y, c.n.z); }
    return seen.get(key);
  };
  return {
    tri(a, b, c, out) {
      const n = V(b.p).sub(V(a.p)).cross(V(c.p).sub(V(a.p)));
      if (n.length() < 1e-6) return;   // two corners in one place: nothing to draw
      if (!out) {   // out: a direction to face, or true for corners already wound outward
        const m = V(a.p).add(V(b.p)).add(V(c.p)).divideScalar(3), x = THREE.MathUtils.clamp(m.x, -170, 170);
        const mid = x < 110 ? 55 : lerp(55, 17, (x - 110) / 84);
        out = m.sub(new THREE.Vector3(x, mid, 0));
      }
      idx.push(...(out === true || n.dot(out) > 0 ? [add(a), add(b), add(c)] : [add(a), add(c), add(b)]));
    },
    mesh(name, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.name = name; return m;
    },
  };
}

// Corners of the +Z side, as [y, z, j]: j is where the corner sits among the detailed model's points (0 the widest side,
// 4 the top's middle, -3 the underside's edge), which gives its print and its normal. The -Z side mirrors it (j becomes 8 - j).
// They run along the bag as five lines: b the underside's edge, r where the side rolls under, s the widest, u the top
// shoulder, t the flat top's edge. A line has a corner only where its shape turns, so most rings are not whole.
const RINGS = {
  A: { x: -198, b: [6, 93, -2.6], r: [6, 93, -2.6], s: [35, 113, 0], u: [65, 92, 2.3], t: [65, 92, 2.3] },   // the square sewn end
  B: { x: -174, r: [14, 112, -1.8], s: [46, 125, 0], u: [92, 107, 1.6], t: [106, 62, 3] },                   // where its rounding ends
  M: { x: -112, u: [103, 108, 1.6], t: [118, 64, 3] },                                                       // the dome's peak
  N: { x: 5, t: [118, 63, 3] },                                                                              // the dome's far end
  C: { x: 112, b: [1, 88, -2.7], r: [13, 109, -1.8], s: [46, 122, 0], u: [93, 104, 1.6], t: [108, 60, 3] },  // where the gather starts
  D: { x: 160, s: [38, 89, 0], u: [68, 74, 1.6], t: [82, 42, 3] },                                           // the gather's shoulder
};
const NORMAL_J = { b: -2.4, r: -1.6, s: -0.4 };   // where the sides read their normals, so they roll under softly
// The neck's three rings: the root, the tied pinch and the flared end, each a flat underside and a ridge: [x, +Z edge, -Z edge, ridge y, ridge z]
const NECK = [[190, 31, -31, 36, 0], [286, 15, -15, 26, 0], [330, 37, -47, 10, -5]];

// The triangles between two lines of corners, wound outward. Of all the ways to zip them, the one that bulges most is taken,
// so each square's diagonal turns outward.
function zip(P, Q) {
  const core = new THREE.Vector3(0, 45, 0);
  const signed = ([a, b, c]) => V(a.p).sub(core).dot(V(b.p).sub(core).cross(V(c.p).sub(core)));
  const steps = (i, k) => [[i + 1, k, [P[i], P[i + 1], Q[k]]], [i, k + 1, [P[i], Q[k + 1], Q[k]]]].filter(([ni, nk]) => ni < P.length && nk < Q.length);
  // which way round is outward: the sign of the plain zip's volume
  let turn = 0;
  for (let i = 0, k = 0; i < P.length - 1 || k < Q.length - 1;) { const [ni, nk, t] = steps(i, k)[0]; turn += signed(t); i = ni; k = nk; }
  turn = Math.sign(turn);
  const gain = (t) => turn * signed(t) - t.reduce((sum, a, i) => sum + V(a.p).distanceTo(V(t[(i + 1) % 3].p)), 0);   // the second term settles flat ties
  const memo = new Map();
  const best = (i, k) => {
    const key = i * 100 + k;
    if (memo.has(key)) return memo.get(key);
    let out = i === P.length - 1 && k === Q.length - 1 ? { v: 0, t: [] } : { v: -Infinity };
    for (const [ni, nk, t] of steps(i, k)) {
      const rest = best(ni, nk), v = rest.v + gain(t);
      if (v > out.v) out = { v, t: [t, ...rest.t] };
    }
    memo.set(key, out); return out;
  };
  return best(0, 0).t.map((t) => (turn > 0 ? t : [t[0], t[2], t[1]]));
}

function build(step) {
  const soft = softNormals(), body = part(), neck = part();
  const rings = structuredClone(RINGS);
  // One step too far: without the dome's far corner and the gather's top shoulder, the two cuts that showed least
  if (step === "under") { delete rings.N; rings.D.u = rings.D.t = [80, 55, 2.4]; }

  // A ring corner: side +1 is the front (+Z). half 0 is the top's print, half 1 the underside's.
  const at = (name, k, side = 1, half = 0) => {
    const r = rings[name], [y, z, j0] = r[k], mirror = (v) => (side > 0 ? v : 8 - v);
    const j = mirror(j0), n = soft(r.x, (mirror(NORMAL_J[k] ?? j0) + 16) % 16);
    const f = half === 0 ? j / 8 : (j <= 0 ? j + 8 : j - 8) / 8;
    return { p: [r.x, y, z * side], uv: halfUV(half, f, r.x), n };
  };
  const line = (k, side = 1, half = 0) => Object.keys(rings).filter((name) => rings[name][k]).map((name) => at(name, k, side, half));
  // A corner of the underside, which is one flat face facing down
  const down = new THREE.Vector3(0, -1, 0);
  const floor = (c, side) => ({ p: c.p, uv: halfUV(1, side > 0 ? 0.68 : 0.32, c.p[0]), n: down });

  // The neck's corners. Its ridge leans a little forward or back with the slope; its lower edges face out sideways.
  const lean = [0.05, 0.2, 0.15];
  const root = (i, k, half = 0) => {   // k: 1 front edge, 0 ridge, -1 back edge
    const [x, zf, zb, ry, rz] = NECK[i];
    const p = k === 0 ? [x, ry, rz] : [x, 0, k > 0 ? zf : zb];
    const n = k === 0 ? new THREE.Vector3(lean[i], 1, 0) : new THREE.Vector3(lean[i], 0.2, k);
    return { p, uv: halfUV(half, (1 - k) / 2, x), n: n.normalize() };
  };
  // The body's side of the neck's root faces well forward and the neck's side leans back, so a crease shows where the
  // cloth is gathered
  const ridge = { ...root(0, 0), n: new THREE.Vector3(0.8, 0.6, 0).normalize() };
  const edge = (side) => ({ ...root(0, side), n: new THREE.Vector3(0.8, 0.1, 0.6 * side).normalize() });

  // The square end: one flat face, on the cap's plain part of the texture
  {
    const ring = [["b", 1], ["s", 1], ["t", 1], ["t", -1], ["s", -1], ["b", -1]].map(([k, side]) => {
      const [y, z] = rings.A[k];
      return { p: [rings.A.x, y, z * side], uv: [lerp(ENDS[0], ENDS[2], 0.5 + side * z / 240), lerp(lerp(ENDS[1], ENDS[3], 0.55), ENDS[3], (y - 6) / 60)], n: new THREE.Vector3(-1, 0, 0) };
    });
    for (let i = 1; i < ring.length - 1; i++) body.tri(ring[0], ring[i], ring[i + 1], new THREE.Vector3(-1, 0, 0));
  }

  const faces = (list) => { for (const t of list) body.tri(...t, true); };
  for (const side of [1, -1]) {
    // the shoulder and the top's edge
    faces(zip(line("s", side), line("u", side)));
    faces(zip(line("u", side), line("t", side)));
    body.tri(at("D", "s", side), at("D", "u", side), ridge);
    body.tri(at("D", "u", side), at("D", "t", side), ridge);
    // the side rolling under, and into the neck's root
    const foot = { ...edge(side), uv: halfUV(1, side > 0 ? 0.65 : 0.35, NECK[0][0]) };
    faces(zip([...line("b", side, 1), foot], [...line("r", side, 1), foot]));
    faces(zip([...line("r", side, 1), foot], line("s", side, 1)));
    body.tri(at("D", "s", side), ridge, { ...edge(side), uv: halfUV(0, side > 0 ? 0 : 1, NECK[0][0]) });
  }

  // The flat top, then into the neck's root
  faces(zip(line("t", 1), line("t", -1)));
  body.tri(at("D", "t", 1), at("D", "t", -1), ridge);

  // The underside: the sewn end's short slope, then one flat face
  faces(zip(...[1, -1].map((side) => [...line("b", side).map((c) => floor(c, side)), floor(edge(side), side)])));

  // The neck: three sides, root to pinch to flared end
  for (let i = 0; i < NECK.length - 1; i++) {
    for (const k of [1, -1]) {
      const up = new THREE.Vector3(0, 1, 0.3 * k);
      // the flare's squares are cut the other way, so they bulge
      if (i === 0) { neck.tri(root(i, k), root(i, 0), root(i + 1, 0), up); neck.tri(root(i, k), root(i + 1, 0), root(i + 1, k), up); }
      else { neck.tri(root(i, k), root(i, 0), root(i + 1, k), up); neck.tri(root(i, 0), root(i + 1, 0), root(i + 1, k), up); }
    }
    const f = (j, k) => ({ ...root(j, k, 1), n: down });
    neck.tri(f(i, 1), f(i + 1, 1), f(i + 1, -1), down); neck.tri(f(i, 1), f(i + 1, -1), f(i, -1), down);
  }
  // Its open end: one dark face for the mouth
  {
    const out = new THREE.Vector3(1, 0.3, 0).normalize(), m = lerp(ENDS[1], ENDS[3], 0.45);
    const corner = (k, u, v) => ({ p: root(2, k).p, uv: [lerp(ENDS[0], ENDS[2], u), lerp(ENDS[1], m, v)], n: out });
    neck.tri(corner(1, 0.15, 0.2), corner(0, 0.5, 0.85), corner(-1, 0.85, 0.2), out);
  }

  return { body, neck };
}

// ---------- The texture: the detailed model's painting, for this one bag ----------

const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const PITCH = 9, TINT = { bag: "#d2cfc3", cord: "#2f5d4a" };
const CORD_AT = [vX(L / 2 + N * (2 / 3)), 4 / (L + N)], SEAM = 14 / (L + N);

function colourMap() {
  const n = 1024, canvas = document.createElement("canvas"); canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d"); ctx.translate(0, n); ctx.scale(1, -1);
  ctx.fillStyle = TINT.bag; ctx.fillRect(0, 0, n, n);
  for (const [h, [u0, v0, u1, v1]] of HALVES.entries()) {
    const x = u0 * n, y = v0 * n, w = (u1 - u0) * n, ht = (v1 - v0) * n;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, ht); ctx.clip();
    ctx.fillStyle = "rgba(80,76,60,0.16)";
    const p = PITCH * n / 760;
    for (let a = x; a < x + w; a += p) ctx.fillRect(a, y, p * 0.22, ht);
    for (let b = y; b < y + ht; b += p) ctx.fillRect(x, b, w, p * 0.22);
    for (let i = 0; i < 70; i++) {   // soft dirt
      const cx = x + rnd(i + h * 100) * w, cy = y + rnd(i + 500 + h * 100) * ht, rad = (15 + rnd(i + 900) * 55) * n / 1024;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, "rgba(90,70,45,0.10)"); g.addColorStop(1, "rgba(90,70,45,0)");
      ctx.fillStyle = g; ctx.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad);
    }
    // the sewn seam across the closed end
    ctx.fillStyle = "rgba(40,28,15,0.35)"; ctx.fillRect(x, y, w, SEAM * ht);
    ctx.fillStyle = TINT.cord;
    for (let a = x + 3; a < x + w; a += 19) ctx.fillRect(a, y + SEAM * ht * 0.35, 12, Math.max(2, SEAM * ht * 0.3));
    // where the cloth gathers into the neck: a soft shade, and a faintly lighter lip on the neck's side of it
    for (const [mm, colour] of [[188, "rgba(70,55,35,0.30)"], [198, "rgba(255,252,240,0.12)"]]) {
      const at = y + vX(mm) * ht, half = (9 / (L + N)) * ht, g = ctx.createLinearGradient(0, at - half, 0, at + half);
      g.addColorStop(0, colour.replace(/[\d.]+\)$/, "0)")); g.addColorStop(0.5, colour); g.addColorStop(1, colour.replace(/[\d.]+\)$/, "0)"));
      ctx.fillStyle = g; ctx.fillRect(x, at - half, w, 2 * half);
    }
    // the tie cord: two turns round the pinch and two loose ends
    const cy = y + CORD_AT[0] * ht, t = Math.max(2, CORD_AT[1] * ht);
    ctx.fillStyle = TINT.cord; ctx.fillRect(x, cy - t * 1.6, w, t); ctx.fillRect(x, cy + t * 0.6, w, t);
    if (h === 0) {
      ctx.strokeStyle = TINT.cord; ctx.lineWidth = t; ctx.lineCap = "round";
      for (const [dx, dy] of [[0.25, -0.05], [0.35, -0.09]]) { ctx.beginPath(); ctx.moveTo(x + w * 0.5, cy); ctx.quadraticCurveTo(x + w * (0.5 + dx * 0.5), cy + dy * ht * 0.3, x + w * (0.5 + dx), cy + dy * ht); ctx.stroke(); }
    }
    ctx.restore();
  }
  const [eu0, ev0, eu1, ev1] = ENDS;
  ctx.fillStyle = "#3b2f20"; ctx.fillRect(eu0 * n, ev0 * n, (eu1 - eu0) * n, (ev1 - ev0) * 0.45 * n);
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// The weave, the creases running back from the neck and the wrinkles low on the sides
function normalMap() {
  const n = 1024, h = document.createElement("canvas"); h.width = h.height = n;
  const ctx = h.getContext("2d"); ctx.translate(0, n); ctx.scale(1, -1);
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  for (const [u0, v0, u1, v1] of HALVES) {
    const x = u0 * n, y = v0 * n, w = (u1 - u0) * n, ht = (v1 - v0) * n;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, ht); ctx.clip();
    const p = PITCH * n / 760;
    for (let i = 0, a = x; a < x + w; a += p / 2, i++) for (let j = 0, b = y; b < y + ht; b += p / 2, j++) { ctx.fillStyle = (i + j) % 2 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.3)"; ctx.fillRect(a, b, p / 2, p / 2); }
    ctx.filter = "blur(5px)"; ctx.lineCap = "round";
    const line = (a, b, c, d, wd, light) => { ctx.lineWidth = wd; ctx.strokeStyle = light ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)"; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
    const nx = x + w / 2, ny = y + ht * 0.8;
    for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5, len = 110 + rnd(i) * 140; line(nx + t * w * 0.35, ny, nx + t * w * 0.95, ny - len, 12, i % 2); }
    for (let i = 0; i < 18; i++) { const side = i % 2, a = side ? x + w * (0.86 + rnd(i) * 0.1) : x + w * (0.04 + rnd(i) * 0.1), b = y + rnd(i + 30) * ht * 0.7; line(a, b, a + (rnd(i + 90) - 0.5) * 30, b + 30 + rnd(i + 60) * 60, 9, i % 3 === 0); }
    ctx.restore();
  }
  const src = ctx.getImageData(0, 0, n, n).data;
  const c = document.createElement("canvas"); c.width = c.height = n;
  const out = c.getContext("2d"), img = out.createImageData(n, n);
  const at = (x, y) => src[(Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 2.2, ny = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(nx, ny, 1), i = (y * n + x) * 4;
    img.data[i] = (nx / l) * 127.5 + 127.5; img.data[i + 1] = (ny / l) * 127.5 + 127.5; img.data[i + 2] = (1 / l) * 127.5 + 127.5; img.data[i + 3] = 255;
  }
  out.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  return t;
}

export default function make(step) {
  const mat = new THREE.MeshStandardMaterial({ map: colourMap(), normalMap: normalMap(), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.92, metalness: 0, name: "woven plastic" });
  const { body, neck } = build(step);
  const group = new THREE.Group(); group.name = "sandbag";
  group.add(body.mesh("body", mat), neck.mesh("neck", mat));
  // the tie cord and the seam are printed, so each keeps an empty marker where it is
  for (const [name, p, on] of [["tie cord", [286, 25, 0], "neck"], ["seam", [-L / 2, H * 0.3, 0], "body"]]) {
    const o = new THREE.Object3D(); o.name = name; o.userData = { marker: true, on }; o.position.set((p[0] - CENTRE) / 1000, p[1] / 1000, p[2] / 1000); group.add(o);
  }
  return group;
}
