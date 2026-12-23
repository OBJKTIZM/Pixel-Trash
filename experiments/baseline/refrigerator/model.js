// Baseline of the top freezer refrigerator, closed, from field-guide/probes/refrigerator (916 triangles).
// Sizes in mm, built in mm and scaled to metres at the end. Same texture layout and paint as the detailed model.
import * as THREE from "three";

// ---------- Sizes (mm) ----------
const W = 756, H = 1673, TOE = 100, GAP = 4;
const zBack = -383.5, zFront = 278.5, zFace = 348.5;        // cabinet back and front, the doors' face
const zCoil = -398.5;                                       // the coil, 15 off the back
const C = 10.5;                                             // one bevel for the 15 mm round, 0.7 of it from the corner
const DOORS = [
  { name: "freezer door", x0: -378, x1: 378, y0: 1156.1, y1: 1658, handle: [1217.1, 1597] },
  { name: "main door", x0: -378, x1: 378, y0: 104, y1: 1152.1, handle: [772.1, 1152] },
];

// ---------- Texture layout: [u0, v0, u1, v1], the detailed model's ----------
const T = {
  front: [0.005, 0.5, 0.6, 0.995], frame: [0.61, 0.5, 0.995, 0.995], sides: [0.005, 0.255, 0.75, 0.495], top: [0.76, 0.255, 0.995, 0.495],
  under: [0.41, 0.13, 0.5, 0.245], edge: [0.51, 0.21, 0.995, 0.245], handle: [0.61, 0.17, 0.7, 0.2], trim: [0.71, 0.17, 0.8, 0.2],
  coil: [0.005, 0.005, 0.2, 0.12],
};

const lerp = (a, b, t) => a + (b - a) * t;
const planar = (r, x0, x1, y0, y1) => (x, y) => [lerp(r[0], r[2], (x - x0) / (x1 - x0)), lerp(r[1], r[3], (y - y0) / (y1 - y0))];
const corners = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
const middle = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];   // for faces of one flat colour: no bleed from next door
const unit = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); };
// The detailed model's big faces aren't shaded dead flat: their normals lean a little toward the next face at each edge.
const LEAN = 0.1;

// ---------- Mesh builder: convex faces, each corner [position, normal, uv], counterclockwise seen from outside ----------
function builder() {
  const pos = [], nor = [], uv = [], idx = [];
  return {
    face(...list) {
      const same = (a, b) => a[0].every((n, i) => Math.abs(n - b[0][i]) < 1e-6);
      const v = list.filter((c, i) => !same(c, list[(i + 1) % list.length]));   // two corners in one place count once
      if (v.length < 3) return;
      const base = pos.length / 3;
      for (const [p, n, t] of v) { pos.push(...p); nor.push(...n); uv.push(...t); }
      for (let i = 1; i < v.length - 1; i++) idx.push(base, base + i, base + i + 1);
    },
    // one flat face, its normal worked out from its corners
    flat(points, uvs) {
      const [a, b, c] = points.map((p) => new THREE.Vector3(...p));
      const n = b.sub(a).cross(c.sub(a)).normalize().toArray();
      this.face(...points.map((p, i) => [p, n, uvs[i % uvs.length]]));
    },
    mesh(name, material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v / 1000), 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, material);
      m.name = name;
      return m;
    },
  };
}

// ---------- Cabinet: a bevel on the back upright edges and round the top, sharp at the floor ----------
// The two front upright edges have no bevel: the doors stand in front of them, and nothing showed at 3 m.
function cabinet() {
  const b = builder(), hw = W / 2, yT = H - C;
  const Y = [0, 1, 0], y = [0, -1, 0], Z = [0, 0, 1];
  // plan corners [x, z], counterclockwise seen from above, and the flat of the top
  const A = [-hw, zFront], B = [hw, zFront], Cr = [hw, zBack + C], D = [hw - C, zBack], E = [-hw + C, zBack], F = [-hw, zBack + C];
  const R = [[-hw + C, zFront - C], [hw - C, zFront - C], [hw - C, zBack + C], [-hw + C, zBack + C]];
  // u goes by true distance round the sharp outline
  const Dd = zFront - zBack, per = 2 * W + 2 * Dd;
  const uA = 0, uB = W, uC = W + Dd - C, uD = W + Dd + C, uE = 2 * W + Dd - C, uF = 2 * W + Dd + C;
  const sideUV = (u, h) => [lerp(T.sides[0], T.sides[2], u / per), lerp(T.sides[1], T.sides[3], h / H)];
  const frame = planar(T.frame, -hw, hw, 0, H);
  const topUV = ([px, pz]) => [lerp(T.top[0], T.top[2], (px + hw) / W), lerp(T.top[1], T.top[3], (zFront - pz) / Dd)];
  // a wall corner: sides and back lean toward the next face and, at the top, upward
  const w = ([px, pz], u, h, [nx, nz]) => [[px, h, pz], unit([nx, h > 0 ? LEAN : 0, nz]), sideUV(u, h)];
  const rightB = (h) => w(B, uB, h, [1, LEAN]), rightC = (h) => w(Cr, uC, h, [1, -LEAN]);
  const backD = (h) => w(D, uD, h, [LEAN, -1]), backE = (h) => w(E, uE, h, [-LEAN, -1]);
  const leftF = (h) => w(F, uF, h, [-1, -LEAN]), leftA = (h) => w(A, per, h, [-1, LEAN]);
  const front = (p, h) => [[p[0], h, p[1]], Z, frame(p[0], h)];
  const lipA = [[A[0], yT, A[1]], Z, sideUV(uA, yT)], lipB = [[B[0], yT, B[1]], Z, sideUV(uB, yT)];
  const top = (i) => [[R[i][0], H, R[i][1]], Y, topUV(R[i])];
  const lip = (i, u) => [[R[i][0], H, R[i][1]], Y, sideUV(u, H)];   // the same corner, as the top of a bevel

  b.face(front(A, 0), front(B, 0), front(B, yT), front(A, yT));
  for (const [p, q] of [[rightB, rightC], [rightC, backD], [backD, backE], [backE, leftF], [leftF, leftA]]) b.face(p(0), q(0), q(yT), p(yT));
  b.face(lipA, lipB, lip(1, uB), lip(0, uA));
  b.face(rightB(yT), rightC(yT), lip(2, uC), lip(1, uB));
  b.face(rightC(yT), backD(yT), lip(2, uC));
  b.face(backD(yT), backE(yT), lip(3, uE), lip(2, uD));
  b.face(backE(yT), leftF(yT), lip(3, uE));
  b.face(leftF(yT), leftA(yT), lip(0, per), lip(3, uF));
  b.face(top(0), top(1), top(2), top(3));
  b.face(...[F, E, D, Cr, B, A].map(([px, pz]) => [[px, 0, pz], y, middle(T.under)]));
  return b;
}

// ---------- A door with its gasket: the side wall runs back to the cabinet, one bevel to the face ----------
// `skip` (only the "under" version) is the side wall that faces the other door across the 4 mm seam.
function door(d, skip) {
  const b = builder(), c = C, zm = zFace - C;
  const X = [1, 0, 0], x = [-1, 0, 0], Y = [0, 1, 0], y = [0, -1, 0];
  const { x0, x1, y0, y1 } = d;
  const Q = [[x0 + c, y0, y], [x1 - c, y0, y], [x1, y0 + c, X], [x1, y1 - c, X], [x1 - c, y1, Y], [x0 + c, y1, Y], [x0, y1 - c, x], [x0, y0 + c, x]];
  const front = planar(T.front, -W / 2, W / 2, 0, H);
  const len = [0];
  for (let i = 1; i <= 8; i++) len.push(len[i - 1] + Math.hypot(Q[i % 8][0] - Q[i - 1][0], Q[i % 8][1] - Q[i - 1][1]));
  const edgeUV = (i, v) => [lerp(T.edge[0], T.edge[2], len[i] / len[8]), lerp(T.edge[1], T.edge[3], v)];
  for (let i = 0; i < 8; i++) {
    if (i === skip) continue;
    const a = Q[i], n = Q[(i + 1) % 8];
    b.face([[a[0], a[1], zFront], a[2], edgeUV(i, 0)], [[n[0], n[1], zFront], n[2], edgeUV(i + 1, 0)], [[n[0], n[1], zm], unit([n[2][0], n[2][1], LEAN]), edgeUV(i + 1, 1)], [[a[0], a[1], zm], unit([a[2][0], a[2][1], LEAN]), edgeUV(i, 1)]);
  }
  const F = [[x0 + C, y0 + C], [x1 - C, y0 + C], [x1 - C, y1 - C], [x0 + C, y1 - C]];
  const mid = (i) => [[Q[i][0], Q[i][1], zm], unit([Q[i][2][0], Q[i][2][1], LEAN]), front(Q[i][0], Q[i][1])];
  const out = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const f = (i) => [[F[i][0], F[i][1], zFace], unit([out[i][0] * LEAN * 0.7, out[i][1] * LEAN * 0.7, 1]), front(F[i][0], F[i][1])];
  for (let s = 0; s < 4; s++) {
    b.face(mid(2 * s), mid(2 * s + 1), f((s + 1) % 4), f(s));                    // an edge's bevel
    b.face(mid(2 * s + 1), mid((2 * s + 2) % 8), f((s + 1) % 4));                 // a corner's
  }
  b.face(f(0), f(1), f(2), f(3));
  return b;
}

// ---------- A handle: the bar and its two standoffs as one bent flat bar ----------
function handle([Y0, Y1]) {
  const b = builder(), xa = -345.5, xb = -320.5, zi = 378.5, zo = 398.5, uv = [middle(T.handle)];
  // the side view, as [y, z]: from the door at the foot, up the front, back to the door at the top, then the inside
  const s = [[Y0 + 5, zFace], [Y0, zo], [Y1, zo], [Y1 - 5, zFace], [Y1 - 35, zFace], [Y1 - 35, zi], [Y0 + 35, zi], [Y0 + 35, zFace]];
  const n = s.length;
  for (let i = 0; i < n; i++) {
    const a = s[i], c = s[(i + 1) % n];
    if (a[1] === zFace && c[1] === zFace) continue;   // lies on the door
    b.flat([[xa, a[0], a[1]], [xb, a[0], a[1]], [xb, c[0], c[1]], [xa, c[0], c[1]]], uv);
  }
  const caps = [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]];
  for (const list of caps) {
    b.flat(list.map((i) => [xa, ...s[i]]), uv);
    b.flat([...list].reverse().map((i) => [xb, ...s[i]]), uv);
  }
  return b;
}

// ---------- Hinge covers: a box without the two faces that lie on something ----------
function covers() {
  const b = builder(), uv = [middle(T.trim)], z1 = 324.5;
  // the top one reaches back to the flat of the cabinet's top, so the bevel leaves no slot under it
  for (const [x0, x1, y0, y1, z0, top] of [[303, 363, 1658, H, zFront - C, true], [308, 368, 89, 104, zFront, false]]) {
    b.flat([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], uv);       // front
    b.flat([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], uv);       // right
    b.flat([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], uv);       // left
    if (top) b.flat([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], uv);
    else b.flat([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], uv);
  }
  return b;
}

function coil() {
  const b = builder(), w = 264.6, a = 301.1, c = 1304.9;
  b.flat([[w, a, zCoil], [-w, a, zCoil], [-w, c, zCoil], [w, c, zCoil]], corners(T.coil));
  return b;
}

// ---------- Paint ----------
const BODY = "#e6e3da", HANDLES = "#c9ccd0", TRIM = "#b5b8bb", EDGE = "#2c2d30", GASKET = "#222326";

function roundRect(x0, x1, y0, y1, r, inset) {
  const out = [], rr = Math.max(r - inset, 0.5);
  [[x0 + inset, y0 + inset, 1, 1, 180], [x1 - inset, y0 + inset, -1, 1, 270], [x1 - inset, y1 - inset, -1, -1, 0], [x0 + inset, y1 - inset, 1, -1, 90]].forEach(([x, y, sx, sy, from]) => {
    for (let j = 0; j <= 8; j++) { const a = THREE.MathUtils.degToRad(from + (90 * j) / 8); out.push([x + sx * rr + rr * Math.cos(a), y + sy * rr + rr * Math.sin(a)]); }
  });
  return out;
}

function paint(ctx, n, under) {
  const fill = ([u0, v0, u1, v1], color, pad = 0) => { ctx.fillStyle = color; ctx.fillRect(u0 * n - pad, v0 * n - pad, (u1 - u0) * n + 2 * pad, (v1 - v0) * n + 2 * pad); };
  for (const r of [T.front, T.sides, T.top, T.frame]) fill(r, BODY, 5);   // spilled over a little, so no dark creeps in from the gaps
  fill(T.edge, EDGE, 5); fill(T.handle, HANDLES, 5); fill(T.trim, TRIM, 5); fill(T.under, "#3c3d40", 5);
  // the gasket, now the back 10 mm of each door's side wall
  fill([T.edge[0], T.edge[1], T.edge[2], lerp(T.edge[1], T.edge[3], 10 / (zFace - C - zFront))], GASKET);

  const at = (r, x, y, w, h, color) => fill([r[0] + (r[2] - r[0]) * (x + W / 2) / W, r[1] + (r[3] - r[1]) * y / H, r[0] + (r[2] - r[0]) * (x + w + W / 2) / W, r[1] + (r[3] - r[1]) * (y + h) / H], color);
  // the cabinet's front: dark in the seam and behind the grille
  at(T.frame, C - W / 2, 0, W - 2 * C, TOE + GAP, "#161719");
  // "under" has no walls in the seam, so the dark goes further up and down to be what shows there instead
  at(T.frame, C - W / 2, DOORS[0].y0 - (under ? 100 : GAP + 8), W - 2 * C, under ? 180 : GAP + 16, EDGE);
  // the toe grille, printed on the cabinet's front: upright slots between two rails
  const gx = -368, gw = 736, bar = 0.018 * gw;
  for (let i = 0; i <= 24; i++) at(T.frame, gx + (gw - bar) * (i / 24), 0, bar, TOE, TRIM);
  for (const y of [0, TOE * 0.78]) at(T.frame, gx, y, gw, TOE * 0.22, TRIM);

  // each door's front: dark only as far as the gap is wide
  const path = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const u = (T.front[0] + (T.front[2] - T.front[0]) * (x + W / 2) / W) * n, v = (T.front[1] + (T.front[3] - T.front[1]) * y / H) * n; i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.closePath(); };
  for (const d of DOORS) {
    ctx.fillStyle = EDGE; path(roundRect(d.x0, d.x1, d.y0, d.y1, 15, 0)); ctx.fill();
    ctx.fillStyle = BODY; path(roundRect(d.x0, d.x1, d.y0, d.y1, 15, GAP)); ctx.fill();
  }

  // the maker's badge, 120 mm down the main door
  const cy = DOORS[1].y1 - 120;
  const pxX = (T.front[2] - T.front[0]) * n / W, pxY = (T.front[3] - T.front[1]) * n / H;
  ctx.fillStyle = "#43464b";
  ctx.font = `700 ${Math.round(25 * pxY * 1.35)}px sans-serif`;
  ctx.save(); ctx.translate((T.front[0] * n) + (W / 2) * pxX, T.front[1] * n + cy * pxY); ctx.scale(pxX / pxY, -1);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("PROBE", 0, 0); ctx.restore();

  // the coil: only its tubes and wires are painted, the rest stays clear
  const [u0, v0, u1, v1] = T.coil, w = (u1 - u0) * n, h = (v1 - v0) * n;
  ctx.clearRect(u0 * n, v0 * n, w, h);
  ctx.fillStyle = "#1d1e20";
  for (let i = 0; i <= 7; i++) ctx.fillRect(u0 * n + (w - 0.025 * w) * (i / 7), v0 * n, 0.025 * w, h);
  for (let i = 0; i <= 14; i++) ctx.fillRect(u0 * n, v0 * n + (h - 0.028 * h) * (i / 14), w, 0.028 * h);
}

function texture(under) {
  const c = document.createElement("canvas");
  c.width = c.height = 2048;
  const ctx = c.getContext("2d");
  ctx.translate(0, 2048); ctx.scale(1, -1);   // draw in UV terms: v = 0 at the bottom
  paint(ctx, 2048, under);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make(step) {
  const under = step === "under";
  const map = texture(under);
  const solid = new THREE.MeshStandardMaterial({ name: "painted steel, plastic and rubber", map, roughness: 0.45, metalness: 0.1 });
  const see = new THREE.MeshStandardMaterial({ name: "see-through panels", map, roughness: 0.6, metalness: 0.2, alphaTest: 0.35, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "refrigerator";
  group.add(cabinet().mesh("cabinet", solid));
  for (const [i, d] of DOORS.entries()) {
    group.add(door(d, under ? [0, 4][i] : -1).mesh(d.name, solid));   // the freezer's bottom wall, the main door's top
    group.add(handle(d.handle).mesh(`${d.name} handle`, solid));
  }
  group.add(covers().mesh("hinge covers", solid), coil().mesh("condenser coil", see));
  return group;
}
