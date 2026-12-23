// Baseline of the task chair, lowered (field-guide/probes/office-chair), for 2 m. Stands on its own.
// make() is the baseline, make("under") the next step down. All numbers are mm until a mesh is made.
// "caster wheels k" is a whole caster, hood and wheels; each cushion includes its shell.
// Same origin as the detailed model: the detailed model's numbers with its column at z = SHIFT.
import * as THREE from "three";

const SHIFT = 44.5;

export default function make(step) {
  const under = step === "under";   // one step too far: five-sided casters instead of six

  const texture = paint();
  const material = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.05, roughness: 0.75, name: "fabric, foam, vinyl, hard plastic, steel, aluminum" });
  const group = new THREE.Group();
  group.name = "office chair";
  const put = (name, tris, parent = group) => { parent.add(meshOf(name, tris, material)); };

  // ---------- Base: five legs, hub ----------
  const r0 = 30, rk = 296.8, tip = 355, yh = 129.2, yt = 74.2, half = 25;
  const legProfile = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (let k = 0; k < 5; k++) {
    const th = Math.PI + (k * 2 * Math.PI) / 5, d = [Math.sin(th), 0, Math.cos(th)], at = (r, y) => [d[0] * r, y, d[2] * r];
    const path = [at(r0, yh), at(rk, yt), at(tip, yt)];   // one mitred bend, then level over the caster
    const side = [d[2], 0, -d[0]];   // flat, across the leg
    const tris = [];
    sweep(tris, path, legProfile, side, T.legs, { scales: [1, 0.8, 0.8], caps: [false, true] });
    put(`leg ${k + 1}`, tris);
  }

  // Hub: a round boss, its two flat ends as plain polygons.
  {
    const n = 8, R = 60.8, y0 = 54.2, y1 = 154.2, tris = [];
    const ring = (y) => Array.from({ length: n }, (_, j) => { const a = ((j + 0.5) / n) * Math.PI * 2; return [R * Math.sin(a), y, R * Math.cos(a)]; });
    band(tris, ring(y0), ring(y1), [0, 0], T.hub);
    for (const [y, up, spot] of [[y1, 1, HUBCAP[1]], [y0, -1, HUBCAP[0]]]) fan(tris, ring(y).map((p) => [...p, spot[0] + (p[0] / R) * spot[2], spot[1] + (p[2] / R) * spot[2]]), [0, up, 0]);
    put("hub", tris);
  }

  // The column inside its cover: only the cover's wall ever shows, so it is the column here. Its ends sit on the hub and
  // under the mechanism.
  {
    const n = 6, R = 36.5, tris = [];
    const ring = (y) => Array.from({ length: n }, (_, j) => { const a = ((j + 0.25) / n) * Math.PI * 2; return [R * Math.sin(a), y, R * Math.cos(a)]; });
    band(tris, ring(154.2), ring(284), [0, 0], T.cover);
    put("column cover", tris);
  }

  // ---------- Casters: each one closed shape, twin wheels and hood together ----------
  // Side outline as [z from the axle, y]; the width goes from the wheels' 25 mm at the floor to the hood's 29 at the top.
  const outline = under
    ? [[-14, 0], [14, 0], [29, 33], [0, 58], [-29, 33]]
    : [[-12.5, 0], [12.5, 0], [28, 24], [14.5, 54.5], [-14.5, 54.5], [-28, 24]];
  for (let k = 0; k < 5; k++) {
    const th = Math.PI + (k * 2 * Math.PI) / 5, cx = 335 * Math.sin(th), cz = 335 * Math.cos(th) - 12.5;
    const hw = (y) => 12.5 + (2 * y) / 54.5;
    const P = (sx, [dz, y]) => [cx + sx * hw(y), y, cz + dz];
    const nrm = ([dz, y]) => unit([0, y - 27, dz]);
    const tris = [], n = outline.length;
    for (let i = 0; i < n; i++) {
      const a = outline[i], b = outline[(i + 1) % n];
      const uv = (u, v) => inRect(T.hood, u, v);
      quad(tris, [...P(-1, a), ...uv(0, i / n), ...nrm(a)], [...P(1, a), ...uv(1, i / n), ...nrm(a)], [...P(1, b), ...uv(1, (i + 1) / n), ...nrm(b)], [...P(-1, b), ...uv(0, (i + 1) / n), ...nrm(b)],
        [0, (a[1] + b[1]) / 2 - 27, (a[0] + b[0]) / 2]);
    }
    // The two outer faces: the wheel's face below the axle, the hood's half round above (painted)
    for (const sx of [-1, 1]) fan(tris, outline.map((q) => [...P(sx, q), WHEEL[0] + (q[0] / 25) * WHEEL[2], WHEEL[1] + ((q[1] - 25) / 25) * WHEEL[2]]), [sx, 0, 0]);
    put(`caster wheels ${k + 1}`, tris);
  }

  // ---------- Under the seat ----------
  {
    const tris = [];
    box(tris, [-111.4, 111.4], [284, 344], [-114.25, 114.25], T.steel, ["top"]);
    put("mechanism", tris);
  }
  {   // the lever: a flat paddle with three sides, its flat face down, open inside the mechanism
    const tris = [], x0 = -252.5, x1 = -111.4, sec = [[39.6, 310], [74.6, 310], [39.6, 318.5]];
    for (let i = 0; i < 3; i++) {
      const a = sec[i], b = sec[(i + 1) % 3], P = (x, [z, y], u, v) => [x, y, z, ...inRect(T.lever, u, v)];
      quad(tris, P(x0, a, 0, 0), P(x1, a, 1, 0), P(x1, b, 1, 1), P(x0, b, 0, 1), [0, (a[1] + b[1]) / 2 - 312.8, (a[0] + b[0]) / 2 - 51.3]);
    }
    fan(tris, sec.map(([z, y]) => [x0, y, z, ...inRect(T.lever, 0.5, 0.5)]), [-1, 0, 0]);
    put("lift lever", tris);
  }
  {   // the tilt knob: six sides, its top against the mechanism
    const R = 33.3, cz = 81.75, tris = [];
    const ring = (y) => Array.from({ length: 6 }, (_, j) => { const a = (j / 6) * Math.PI * 2 + Math.PI / 2; return [R * Math.sin(a), y, cz + R * Math.cos(a)]; });
    band(tris, ring(251.5), ring(284), [0, cz], T.knob);
    fan(tris, ring(251.5).map((p) => [...p, KNOBCAP[0] + (p[0] / R) * KNOBCAP[2], KNOBCAP[1] + ((p[2] - cz) / R) * KNOBCAP[2]]), [0, -1, 0]);
    put("tilt knob", tris);
  }

  // ---------- Cushions, each one shape with its shell: a slab with one bevel, shaded round ----------
  put("seat cushion", slab({ W: 495, z0: -228.5, z1: 228.5, H: 75, r: 37.5, a: 26, d: 30,  rects: { top: T.seatTop, side: T.seatSide, bottom: T.seatShellBottom },
    place: (x, y, z) => [x, 344 + y, z], turn: (n) => n }));
  const L = (12 * Math.PI) / 180, cL = Math.cos(L), sL = Math.sin(L), O = [0, 549, -277.835], BL = 444.7;
  put("back cushion", slab({ W: 445.5, z0: 0, z1: BL, H: 67.5, r: 33.75, a: 23.6, d: 27,  rects: { top: T.backTop, side: T.backSide, bottom: T.backShellBottom },
    place: (x, n, u) => [O[0] - x, O[1] + u * cL + n * sL, O[2] - u * sL + n * cL],
    turn: ([x, n, u]) => [-x, u * cL + n * sL, -u * sL + n * cL] }));

  // ---------- Spine: a flat bar, one mitred bend ----------
  {
    const C = [0, 340, -237.5], end = [0, 765.66, -327.98], tris = [];
    sweep(tris, [[0, 340, -114.25], C, end], bar(70, 8), [1, 0, 0], T.steel, { caps: [false, true] });
    put("spine", tris);
  }

  // ---------- Arms: each its own group, a bar and its pad ----------
  for (const [hand, sx] of [["left", -1], ["right", 1]]) {
    const arm = new THREE.Group();
    arm.name = `arm ${hand}`;
    group.add(arm);
    const post = [], pad = [];
    sweep(post, [[sx * 187.5, 340, 0], [sx * 256.5, 340, 0], [sx * 256.5, 597, 0]], bar(35, 8), [0, 0, 1], T.armBar, { caps: [true, false] });
    put(`arm bar ${hand}`, post, arm);
    box(pad, [sx * 256.5 - 37.5, sx * 256.5 + 37.5], [597, 622], [-125, 125], T.armPad);
    put(`arm pad ${hand}`, pad, arm);
  }
  return group;
}

// ---------- Shapes: each corner is [x, y, z, u, v] with an optional normal [nx, ny, nz] ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const normalOf = (t) => cross(sub(t[1], t[0]), sub(t[2], t[0]));
const inRect = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b];
function tri(out, a, b, c, want) {
  const t = [a, b, c], n = normalOf(t);
  if (Math.hypot(...n) < 1e-6) return;
  out.push(want && dot(n, want) < 0 ? [a, c, b] : t);
}
function quad(out, a, b, c, d, want) { tri(out, a, b, c, want); tri(out, a, c, d, want); }
function fan(out, pts, want) { for (let i = 1; i < pts.length - 1; i++) tri(out, pts[0], pts[i], pts[i + 1], want); }

// The wall between two rings of the same count, round an upright axis at [x, z].
function band(out, lo, hi, axis, rect) {
  const n = lo.length;
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    quad(out, [...lo[j], ...inRect(rect, j / n, 0)], [...lo[k], ...inRect(rect, (j + 1) / n, 0)], [...hi[k], ...inRect(rect, (j + 1) / n, 1)], [...hi[j], ...inRect(rect, j / n, 1)],
      [(lo[j][0] + lo[k][0]) / 2 - axis[0], 0, (lo[j][2] + lo[k][2]) / 2 - axis[1]]);
  }
}

function box(out, [x0, x1], [y0, y1], [z0, z1], rect, skip = []) {
  const f = (name, pts, want) => { if (skip.includes(name)) return; const uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; quad(out, ...pts.map((p, i) => [...p, ...inRect(rect, ...uv[i])]), want); };
  f("front", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
  f("back", [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
  f("top", [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
  f("bottom", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
  f("right", [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]);
  f("left", [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]);
}

// A padded slab: rounded corners in plan, a wall, one bevel, a flat top. Its normals are the rounded slab's own, so the
// one bevel shades as a soft round. Local frame: x across, y up from the shell's underside, z from z0 to z1. `r` is the
// corner's round (two pieces on the wall's rings, one on the top), `a` how deep the bevel is, `d` how far in it reaches.
function slab({ W, z0, z1, H, r, a, d, rects, place, turn }) {
  const x = W / 2, yb = H - a, cuts = 2, P = [], first = [];
  // Each corner's points, going round: [x, z, normal x, normal z]
  for (const [cx, cz, from] of [[x - r, z1 - r, 0], [-x + r, z1 - r, 1], [-x + r, z0 + r, 2], [x - r, z0 + r, 3]]) {
    first.push(P.length);
    for (let k = 0; k <= cuts; k++) {
      const t = ((from + k / cuts) * Math.PI) / 2, c = Math.cos(t), s = Math.sin(t);
      P.push([cx + r * c, cz + r * s, c, s]);
    }
  }
  const n = P.length;
  // The flat top's corners, two points each: the same corner centres, a round d smaller. One point there leaves the far
  // corner of the seat sticking up as a spike.
  const C = [[x - r, z1 - r, 0], [-x + r, z1 - r, 1], [-x + r, z0 + r, 2], [x - r, z0 + r, 3]].map(([cx, cz, from]) =>
    [0, 1].map((k) => { const t = ((from + k) * Math.PI) / 2; return [cx + (r - d) * Math.cos(t), cz + (r - d) * Math.sin(t)]; }));
  const top = (px, pz) => inRect(rects.top, (px + W / 2) / W, (pz - z0) / (z1 - z0));
  const V = (px, y, pz, uv, nr) => [...place(px, y, pz), ...uv, ...turn(nr)];
  const out = [], both = (p, q, y) => turn([p[2] + q[2], y, p[3] + q[3]]);
  const len = [0];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
  for (let i = 0; i < n; i++) {   // the wall: the shell's rim and the cushion's side, painted
    const p = P[i], q = P[(i + 1) % n], s = (w, y, k) => V(w[0], y, w[1], inRect(rects.side, len[k] / len[n], y / yb), [w[2], 0, w[3]]);
    quad(out, s(p, 0, i), s(q, 0, i + 1), s(q, yb, i + 1), s(p, yb, i), both(p, q, 0));
  }
  // Seen from above, a corner's points all take the print of its square corner, as the detailed model's do: the welt turns
  // the corner with them.
  const corner = (p, inset) => top(Math.sign(p[0]) * (x - inset), p[1] > (z0 + z1) / 2 ? z1 - inset : z0 + inset);
  const edge = (p) => V(p[0], yb, p[1], corner(p, 0), [p[2], 0, p[3]]);
  const flat = (c) => V(c[0], H, c[1], corner(c, d), [0, 1, 0]);
  for (let k = 0; k < 4; k++) {
    const i = first[k], [t0, t1] = C[k], m = P[i + 1];
    tri(out, edge(P[i]), edge(m), flat(t0), both(P[i], m, 1));   // the corner
    tri(out, edge(m), edge(P[i + 2]), flat(t1), both(m, P[i + 2], 1));
    tri(out, edge(m), flat(t1), flat(t0), both(m, m, 1));
    const s = P[i + cuts], t = P[(i + cuts + 1) % n];   // the side after it
    quad(out, edge(s), edge(t), flat(C[(k + 1) % 4][0]), flat(t1), both(s, t, 1));
  }
  fan(out, C.flat().map(flat), turn([0, 1, 0]));
  fan(out, P.map((p) => V(p[0], 0, p[1], inRect(rects.bottom, (p[0] + W / 2) / W, (p[1] - z0) / (z1 - z0)), [0, -1, 0])), turn([0, -1, 0]));
  return out;
}

// Sweeps a cross-section along a path with mitred joints (the detailed model's, unchanged in what it does).
function sweep(out, pathArr, profile, sideArr, rect, { scales = null, caps = [true, true] } = {}) {
  const path = pathArr.map((p) => new THREE.Vector3(...p)), n = path.length;
  const dirs = Array.from({ length: n - 1 }, (_, i) => path[i + 1].clone().sub(path[i]).normalize());
  let a = new THREE.Vector3(...sideArr);
  const frames = dirs.map((d, i) => {
    if (i) a.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d));
    a = a.clone().sub(d.clone().multiplyScalar(a.dot(d))).normalize();
    return [a.clone(), d.clone().cross(a)];
  });
  const rings = path.map((c, i) => {
    const s0 = i === 0 ? 0 : i - 1, d = dirs[s0], [pp, qq] = frames[s0];
    const nrm = i === 0 || i === n - 1 ? d : dirs[i - 1].clone().add(dirs[i]).normalize();
    const k = scales ? scales[i] : 1;
    return profile.map(([x, y]) => { const off = pp.clone().multiplyScalar(x * k).add(qq.clone().multiplyScalar(y * k)); return c.clone().add(off).sub(d.clone().multiplyScalar(off.dot(nrm) / d.dot(nrm))); });
  });
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const m = profile.length;
  for (let i = 0; i < n - 1; i++) {
    const mid = path[i].clone().add(path[i + 1]).multiplyScalar(0.5);
    for (let k = 0; k < m; k++) {
      const A = rings[i][k], B = rings[i][(k + 1) % m], C = rings[i + 1][(k + 1) % m], D = rings[i + 1][k];
      const want = A.clone().add(B).add(C).add(D).multiplyScalar(0.25).sub(mid).toArray();
      const uv = (r, q) => inRect(rect, len[r] / len.at(-1), q / m);
      quad(out, [...A.toArray(), ...uv(i, k)], [...B.toArray(), ...uv(i, k + 1)], [...C.toArray(), ...uv(i + 1, k + 1)], [...D.toArray(), ...uv(i + 1, k)], want);
    }
  }
  [[0, dirs[0].clone().negate()], [n - 1, dirs.at(-1)]].forEach(([e, want], j) => {
    if (caps[j]) fan(out, rings[e].map((q) => [...q.toArray(), ...inRect(rect, 0.5, 0.5)]), want.toArray());
  });
}
const bar = (w, t) => [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];

// Soup to a mesh, mm to metres. A corner that brings its own normal keeps it; the rest are smoothed between faces that
// meet at under 62 degrees, as in the detailed model.
function meshOf(name, tris, material) {
  const key = (q) => `${Math.round(q[0] * 100)},${Math.round(q[1] * 100)},${Math.round(q[2] * 100)}`;
  const faces = tris.map((t) => { const n = normalOf(t); return { n, u: unit(n) }; });
  const at = new Map();
  tris.forEach((t, i) => t.forEach((q) => { const k = key(q); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }));
  const pos = [], nor = [], uv = [];
  tris.forEach((t, i) => t.forEach((q) => {
    let n = q.length > 5 ? q.slice(5, 8) : null;
    if (!n) {
      n = [0, 0, 0];
      for (const j of at.get(key(q))) if (dot(faces[i].u, faces[j].u) > 0.47) faces[j].n.forEach((x, k) => (n[k] += x));
    }
    pos.push(q[0] / 1000, q[1] / 1000, (q[2] + SHIFT) / 1000); uv.push(q[3], q[4]); nor.push(...unit(n));
  }));
  // Corners that match in every way are shared.
  const seen = new Map(), P = [], N = [], U = [], index = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const p = pos.slice(3 * i, 3 * i + 3), n = nor.slice(3 * i, 3 * i + 3), t = uv.slice(2 * i, 2 * i + 2), k = [...p, ...n, ...t].map((v) => v.toFixed(5)).join();
    if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(...p); N.push(...n); U.push(...t); }
    index.push(seen.get(k));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(index);
  return Object.assign(new THREE.Mesh(g, material), { name });
}

// ---------- Texture: the detailed model's layout and paint, with the shell's rim on the cushions' sides ----------
const T = {
  seatTop: [0.01, 0.51, 0.49, 0.99], backTop: [0.51, 0.51, 0.99, 0.99],
  seatSide: [0.01, 0.43, 0.49, 0.49], backSide: [0.51, 0.43, 0.99, 0.49],
  seatShellBottom: [0.01, 0.27, 0.24, 0.37], backShellBottom: [0.26, 0.27, 0.49, 0.37],
  legs: [0.51, 0.27, 0.74, 0.37], hub: [0.76, 0.27, 0.86, 0.31], cover: [0.88, 0.27, 0.99, 0.37],
  steel: [0.14, 0.15, 0.35, 0.25], armBar: [0.37, 0.15, 0.58, 0.25], armPad: [0.6, 0.15, 0.8, 0.25],
  knob: [0.82, 0.15, 0.9, 0.19], lever: [0.92, 0.15, 0.99, 0.25], hood: [0.12, 0.02, 0.22, 0.12],
};
const WHEEL = [0.73, 0.07, 0.045];
const HUBCAP = [[0.785, 0.345, 0.022], [0.835, 0.345, 0.022]], KNOBCAP = [0.86, 0.22, 0.028];
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

function paint() {
  const n = 1024, c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d");
  ctx.translate(0, n); ctx.scale(1, -1);   // draw in UV terms
  const up = "#3d3f44", plastic = "#1f2023";
  const R = (rect, color, pad = 0.004) => { ctx.fillStyle = color; ctx.fillRect((rect[0] - pad) * n, (rect[1] - pad) * n, (rect[2] - rect[0] + 2 * pad) * n, (rect[3] - rect[1] + 2 * pad) * n); };
  const top = (rect) => {   // the upholstery: a welt round the edge and a weave
    R(rect, up);
    ctx.strokeStyle = shade(up, 0.6); ctx.lineWidth = 3; ctx.strokeRect(rect[0] * n + 6, rect[1] * n + 6, (rect[2] - rect[0]) * n - 12, (rect[3] - rect[1]) * n - 12);
    ctx.fillStyle = shade(up, 1.12);
    for (let y = rect[1] * n; y < rect[3] * n; y += 4) for (let x = rect[0] * n + ((y / 4) % 2) * 2; x < rect[2] * n; x += 4) ctx.fillRect(x, y, 1, 1);
  };
  top(T.seatTop); top(T.backTop);
  // A cushion's wall, from the shell's underside up: the 12 mm shell, the darker side, then the top's colour where the
  // detailed model's round began. `high` is the wall's height in mm, `turn` where that round began.
  const wall = (rect, high, turn) => {
    const part = (from, to, color) => R([rect[0], rect[1] + ((rect[3] - rect[1]) * from) / high, rect[2], rect[1] + ((rect[3] - rect[1]) * to) / high], color, 0);
    R(rect, shade(up, 0.85));
    part(turn, high, up);
    R([rect[0], rect[3], rect[2], rect[3] + 0.004], up, 0);
    part(0, 12, plastic);
    R([rect[0], rect[1] - 0.004, rect[2], rect[1]], plastic, 0);
  };
  wall(T.seatSide, 75 - 26, 75 - 37.5);
  wall(T.backSide, 67.5 - 23.6, 67.5 - 33.75);
  for (const k of ["seatShellBottom", "backShellBottom", "cover", "armBar", "knob", "lever", "hood", "legs", "hub"]) R(T[k], plastic);
  R(T.armPad, shade(plastic, 0.8));
  R(T.steel, "#4b4d52");
  for (const [cu, cv, cr] of [...HUBCAP, KNOBCAP]) { ctx.fillStyle = plastic; ctx.beginPath(); ctx.arc(cu * n, cv * n, cr * n * 1.15, 0, 7); ctx.fill(); }
  // A caster's outer face: the hood above the axle, the wheel and its pin below
  const [wu, wv, wr] = WHEEL;
  ctx.fillStyle = plastic; ctx.fillRect((wu - wr * 1.3) * n, (wv - wr * 1.2) * n, wr * 2.6 * n, wr * 2.6 * n);
  ctx.fillStyle = shade(plastic, 0.9); ctx.beginPath(); ctx.arc(wu * n, wv * n, wr * n * 1.1, Math.PI, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = "#8a8d92"; ctx.beginPath(); ctx.arc(wu * n, wv * n, wr * n * 0.2, Math.PI, 2 * Math.PI); ctx.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
