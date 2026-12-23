// Lawn chair, baseline: the classic variant, open, with plastic arm caps, at the fewest triangles that still look like the
// detailed probe model at 2 m. make() is the baseline, make("under") the step too far: the base braces' bends, the lowest
// and least seen, as single chamfers.
// Opus's change to the Sonnet build in ../lawn-chair/: the tubes' normals lean 45% of the way to their flat faces. Fully round
// normals on 3 sides made a dotted glint along any face seen nearly edge-on.
// Built from plain numbers: the points the probe's layout works out, in mm, side view [z, y], the back pivot at z = 0.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);
const at3 = (p, x) => V(x, p[1], p[0]), dir3 = (d) => V(0, d[1], d[0]);
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]], mul2 = (a, k) => [a[0] * k, a[1] * k];
const len2 = (a) => Math.hypot(a[0], a[1]), norm2 = (a) => mul2(a, 1 / len2(a)), dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const turnUp = (d) => [-d[1], d[0]], turnDown = (d) => [d[1], -d[0]];

// ---------- The layout (mm) ----------
const t = 25, r = t / 2;                 // tube
const H = r * Math.sqrt(3);              // a 3-sided tube is an equilateral triangle as wide as the tube
const R = 2 * t;                         // a bend's radius, to the tube's middle
const Xs = 222.5, Xf = 247.5, Xb = 197.5, Xk = 172.5;   // across: seat side, front leg, back leg, back frame
const P = [0, 242.519], S1 = [381.985, 381.550], F = [311.048, 355.731];
const D = [141.251, 541.878], B = [328.185, 541.878], T = [-199.366, 735.966];
const seatDir = [0.939693, 0.342020], backDir = [-0.374607, 0.927184];
const legDir = [0.426727, 0.904381], frontUp = [0.091675, 0.995789];
const Sb = [31.188, 229.926], Fb = [-30.227, 257.270];  // the seat's back tube and the back's foot tube
// The back's top tube points a corner back and down, so it would stand 4 mm above the 6-sided one. It runs that much lower,
// without moving back into the webbing.
const backTop = add2(T, [0.57, -4.07]);
const zMid = 85.173;                     // the middle of the ground between the braces
const armT = 5, capT = 12.5, armW = 75, armMid = (Xf + Xb) / 2, eBack = 285.732, armFront = 199.487, tab = 25;
const under = D[1] + r;                  // the arm rest's underside
// Where a base brace's bar lies so that its triangle rests on the ground (the 6-sided one's axis sat a few mm elsewhere).
const barY = (up) => -Math.min(-r * up[1] + (H / 2) * up[0], -(H / 2) * up[0]);
const slide = (from, up, y) => add2(from, mul2(up, (y - from[1]) / up[1]));
const KA = slide(B, frontUp, barY(frontUp)), KC = slide(P, legDir, barY(legDir));

const UV = {
  "front legs": [0.01, 0.015, 0.99, 0.055], "back legs": [0.01, 0.067, 0.99, 0.107],
  "seat frame": [0.01, 0.119, 0.99, 0.159], "back frame": [0.01, 0.171, 0.99, 0.211],
  "front brace": [0.01, 0.223, 0.99, 0.263], "back brace": [0.01, 0.275, 0.99, 0.315],
  "seat back tube": [0.01, 0.327, 0.49, 0.367], "back foot tube": [0.51, 0.327, 0.99, 0.367],
  armTop: [0.01, 0.379, 0.6, 0.419], armSide: [0.01, 0.431, 0.6, 0.451],
  capTop: [0.62, 0.379, 0.88, 0.419], capSide: [0.62, 0.431, 0.88, 0.451],
  broken: [0.9, 0.379, 0.98, 0.47],
  seat: [0.01, 0.515, 0.49, 0.985], back: [0.51, 0.515, 0.99, 0.985],
};

// ---------- Paths ----------
// A right-angle bend with its turn shared evenly between its corners, which keeps it close to the true round bend with few
// pieces: 2 pieces turn 30 degrees three times (within 1.5 mm of the arc), 1 piece turns 45 twice (within 3 mm).
function bend(pts, pieces) {
  const out = [pts[0]], lens = [0];
  let acc = 0, prev = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const K = pts[i], d1 = K.clone().sub(pts[i - 1]).normalize(), d2 = pts[i + 1].clone().sub(K).normalize();
    const at = (a, b) => K.clone().addScaledVector(d1, -a).addScaledVector(d2, b);
    acc += K.clone().addScaledVector(d1, -R).distanceTo(prev);
    const a = pieces === 2 ? 0.78 * R : 0.66 * R, L = a / 1.366, arc = R * Math.PI / 2;
    out.push(at(a, 0)); lens.push(acc + R - a);
    if (pieces === 2) { out.push(at(L / 2, L / 2)); lens.push(acc + arc / 2); }
    out.push(at(0, a)); lens.push(acc + arc - (R - a));
    acc += arc; prev = K.clone().addScaledVector(d2, R);
  }
  acc += pts.at(-1).distanceTo(prev); out.push(pts.at(-1)); lens.push(acc);
  return { path: out, us: lens.map((l) => l / acc), total: acc };
}

// ---------- Geometry (mm) ----------
function geometry(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...Array.from(g.index.array, (i) => i + base));
  }
  return geometry(pos, nor, uv, idx);
}

// The rings of a 3-sided tube along a path, mitred at the corners. `apex` is the side the third corner points to; the other
// two keep the tube's full width in the path's plane. Normals come from the round shape, not the flat faces.
function rings(path, apex) {
  return path.map((p, i) => {
    const tin = i > 0 ? p.clone().sub(path[i - 1]).normalize() : null, tout = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : null;
    const tan = (tin && tout ? tin.clone().add(tout) : (tin || tout).clone()).normalize();
    const e2 = apex.clone().addScaledVector(tan, -apex.dot(tan)).normalize(), e1 = e2.clone().cross(tan);
    const stretch = tin && tout ? 1 / tan.dot(tin) - 1 : 0;   // the mitre widens the ring along e1
    const corner = [[r, -H / 2], [0, H / 2], [-r, -H / 2], [r, -H / 2]];
    return {
      t: tan,
      v: corner.map(([x, y]) => p.clone().addScaledVector(e1, x * (1 + stretch)).addScaledVector(e2, y)),
      n: corner.map(([x, y]) => e1.clone().multiplyScalar(x).addScaledVector(e2, y + H / 6).normalize()),
      f: [0, 1, 2].map((j) => { const a = corner[j], b = corner[j + 1]; return e1.clone().multiplyScalar((a[0] + b[0]) / 2).addScaledVector(e2, (a[1] + b[1]) / 2 + H / 6).normalize(); }),
    };
  });
}
// The tube between some of those rings, on a strip: `us` is each ring's place along it, v goes once round. A mitred ring leans,
// so `shift` can move each corner's u by how far it sits ahead of the ring, which keeps printed bands square to the tube.
function skin(list, us, rect, shift) {
  const pos = [], nor = [], uv = [], idx = [];
  list.forEach((g, i) => [0, 1, 2].forEach((j) => [j, j + 1].forEach((q) => {
    const v = g.v[q], n = g.n[q].clone().lerp(g.f[j], 0.45).normalize();
    pos.push(v.x, v.y, v.z); nor.push(...n.toArray());
    const u = us[i] + (shift ? shift(i, v) : 0);
    uv.push(rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * (q / 3));
  })));
  for (let i = 0; i < list.length - 1; i++) for (let j = 0; j < 3; j++) {
    const k = i * 6 + j * 2;
    idx.push(k, k + 1, k + 6, k + 1, k + 7, k + 6);
  }
  return geometry(pos, nor, uv, idx);
}
// An open tube end: one dark triangle.
function cap(ring, start) {
  const [bu, bv] = [(UV.broken[0] + UV.broken[2]) / 2, (UV.broken[1] + UV.broken[3]) / 2];
  const n = ring.t.clone().multiplyScalar(start ? -1 : 1).toArray();
  return geometry(ring.v.slice(0, 3).flatMap((v) => v.toArray()), [...n, ...n, ...n],
    [0, 1, 2].flatMap((j) => [bu + 0.03 * Math.cos((j * 2 * Math.PI) / 3), bv + 0.04 * Math.sin((j * 2 * Math.PI) / 3)]), start ? [0, 2, 1] : [0, 1, 2]);
}
// A flat four-cornered face, turned to face `out`.
function quad(corners, uvs, out) {
  let n = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).normalize();
  if (out && n.dot(out) < 0) { corners = [...corners].reverse(); uvs = [...uvs].reverse(); n = n.negate(); }
  return geometry(corners.flatMap((v) => v.toArray()), corners.flatMap(() => n.toArray()), uvs.flat(), [0, 1, 2, 0, 2, 3]);
}

function straps(span, width) { const n = Math.max(1, Math.floor(span / width)); return { n, gap: (span - n * width) / n, pitch: span / n, width, span }; }

export default function make(step) {
  const pieces = 2, bracePieces = step === "under" ? 1 : pieces;   // straight pieces in each bend
  const parts = {};
  const add = (name, ...geos) => (parts[name] ||= []).push(...geos);

  // Each pair of legs and its base brace are one bent tube. The legs run up into the arm rests, so their tops need no cap.
  const legDots = [];
  for (const [legs, brace, K, up, x] of [["front legs", "front brace", KA, frontUp, Xf], ["back legs", "back brace", KC, legDir, Xb]]) {
    const top = slide(K, up, under + 1);
    const U = bend([at3(top, -x), at3(K, -x), at3(K, x), at3(top, x)], bracePieces);
    const list = rings(U.path, X.clone().cross(dir3(up)).normalize());
    for (const end of [list[0], list.at(-1)]) end.v.forEach((v) => v.addScaledVector(end.t, (under + 1 - v.y) / end.t.y));   // cut level, inside the arm rest
    const n = list.length;
    add(legs, skin(list.slice(0, 2), [1, 0], UV[legs]), skin(list.slice(n - 2), [0, 1], UV[legs]));
    const mid = U.us.slice(1, -1), lo = mid[0], span = mid.at(-1) - lo;
    add(brace, skin(list.slice(1, -1), mid.map((u) => (u - lo) / span), UV[brace]));
    // where a height falls on the leg's strip, for the rivets
    const foot = U.path[1].y;
    for (const p of legs === "front legs" ? [F, B] : [P, D]) legDots.push([legs, (p[1] - foot) / (under + 1 - foot)]);
  }

  // The seat frame and the back frame: a U each, and a tube across. Each has a flat face to the sitter (up on the seat,
  // forward on the back), so the printed bands look straight there; seen on two faces they bend into a V.
  const seatDown = turnDown(seatDir), backBack = turnUp(backDir);
  const frame = (name, { path, us, total }, apex) => {
    const list = rings(path, apex), step_ = pieces + 1;
    // A corner of a ring next to a straight run takes its u from its own place along that run.
    const shift = (i, v) => {
      const a = [i - 1, i].find((k) => k >= 0 && k < path.length - 1 && k % step_ === 0);
      return a === undefined ? 0 : v.clone().sub(path[i]).dot(path[a + 1].clone().sub(path[a]).normalize()) / total;
    };
    add(name, skin(list, us, UV[name], shift), cap(list[0], true), cap(list.at(-1), false));
  };
  const cross = (name, strip, p, x, apex) => {
    const list = rings([at3(p, -x), at3(p, x)], apex);
    add(name, skin(list, [0, 1], UV[strip]), cap(list[0], true), cap(list[1], false));
  };
  const seatU = bend([at3(P, -Xs), at3(S1, -Xs), at3(S1, Xs), at3(P, Xs)], pieces);
  frame("seat frame", seatU, X.clone().cross(dir3(seatDir)).normalize().negate());
  cross("seat frame", "seat back tube", Sb, Xs, dir3(seatDown).negate());
  const backU = bend([at3(P, -Xk), at3(backTop, -Xk), at3(backTop, Xk), at3(P, Xk)], pieces);
  frame("back frame", backU, X.clone().cross(dir3(backDir)).normalize().negate());
  cross("back frame", "back foot tube", Fb, Xk, dir3(backBack));

  // Arm rests: the strip and its cap are one box. Its underside is the strip; the top and sides are the cap, with the
  // strip's edge painted along the bottom of the sides. The stop at the back is a front, a back and its outer end.
  const map = (rect, a, b) => [rect[0] + (rect[2] - rect[0]) * a, rect[1] + (rect[3] - rect[1]) * b];
  const face = (rect, ab) => ab.map(([a, b]) => map(rect, a, b));
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const side of [-1, 1]) {
    const x0 = side * armMid - armW / 2, x1 = side * armMid + armW / 2;
    const at = (x, s, h) => V(x, D[1] + h, D[0] + s);
    const s0 = -eBack, s1 = armFront, h0 = r, h1 = r + armT + capT;
    add("arm rests", quad([at(x0, s0, h0), at(x0, s1, h0), at(x1, s1, h0), at(x1, s0, h0)], face(UV.armTop, sq), V(0, -1, 0)));
    const name = side < 0 ? "arm cap left" : "arm cap right";
    add(name, quad([at(x0, s0, h1), at(x0, s1, h1), at(x1, s1, h1), at(x1, s0, h1)], face(UV.capTop, sq), V(0, 1, 0)));
    for (const [x, out] of [[x0, -1], [x1, 1]]) add(name, quad([at(x, s0, h0), at(x, s1, h0), at(x, s1, h1), at(x, s0, h1)], face(UV.capSide, sq), V(out, 0, 0)));
    for (const [s, out] of [[s0, -1], [s1, 1]]) add(name, quad([at(x0, s, h0), at(x1, s, h0), at(x1, s, h1), at(x0, s, h1)], face(UV.capSide, sq.map(([a, b]) => [a * 0.1, b])), V(0, 0, out)));
    const [a, b] = side < 0 ? [x0, -(Xk - r)] : [Xk - r, x1];
    for (const [s, out] of [[s0, -1], [s0 + armT, 1]]) add("arm stops", quad([at(a, s, r - tab), at(b, s, r - tab), at(b, s, r), at(a, s, r)], face(UV.armSide, sq), V(0, 0, out)));
    const end = side < 0 ? a : b;   // and its outer end, the sliver seen from the side; the inner end and the bottom are left open
    add("arm stops", quad([at(end, s0, r - tab), at(end, s0 + armT, r - tab), at(end, s0 + armT, r), at(end, s0, r)], face(UV.armSide, sq), V(side, 0, 0)));
  }

  // Webbing: a see-through panel in each frame.
  const panel = (root, tip, half, rect) => {
    const d = norm2(sub2(tip, root)), len = len2(sub2(tip, root));
    const at = (u, v) => at3(add2(root, mul2(d, v * len)), (u - 0.5) * 2 * half);
    return { d, len, half, root, tip, geo: quad(sq.map(([u, v]) => at(u, v)), face(rect, sq)) };
  };
  const seat = panel(add2(Sb, mul2(seatDown, r)), add2(S1, mul2(seatDown, r)), Xs - r, UV.seat);
  const back = panel(add2(Fb, mul2(backBack, r)), add2(T, mul2(backBack, r)), Xk - r, UV.back);
  add("seat webbing", seat.geo);
  add("back webbing", back.geo);

  // ---------- Texture and materials ----------
  const WW = 57;   // strap width
  const counts = { seatDown_: straps(2 * seat.half, WW), backDown_: straps(2 * back.half, WW), seatAcross: straps(seat.len, WW), backAcross: straps(back.len, WW) };
  const prints = layoutPrints({ seat, back, seatU, backU, ...counts });
  const armLen = eBack + armFront;   // the pivots' rivets under the arm rests
  prints.dots.push(...legDots, ["armTop", eBack / armLen, [0, 0.5, 1]], ["armTop", (eBack + B[0] - D[0]) / armLen, [0, 0.5, 1]]);
  const tint = { frame: "#c3c7ca", down: "#2f6e52", across: "#ece8dc", stripe: "#d8b13c", cap: "#ece8dc" };
  const color = canvasTexture(1024, (ctx, n) => paint(ctx, n, { tint, prints, seat, back, ...counts }));
  const rm = canvasTexture(1024, (ctx, n) => paintRM(ctx, n));
  rm.colorSpace = THREE.NoColorSpace;
  const solid = new THREE.MeshStandardMaterial({ map: color, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, name: "opaque" });
  const web = new THREE.MeshStandardMaterial({ map: color, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, name: "webbing" });

  const group = new THREE.Group();
  group.name = "lawn chair";
  for (const [name, geos] of Object.entries(parts)) {
    const g = merge(geos);
    g.translate(0, 0, -zMid); g.scale(0.001, 0.001, 0.001);
    group.add(Object.assign(new THREE.Mesh(g, name.endsWith("webbing") ? web : solid), { name }));
  }
  return group;
}

// Where the prints sit on the tube strips: each strap's wrap round the tube it ends on or crosses, and each pivot's rivet.
function layoutPrints(g) {
  const wraps = [], dots = [];
  for (const [name, U, half, X_, root, pd, down, across, dir, tube] of [
    ["seat frame", g.seatU, g.seat.half, Xs, g.seat.root, g.seat.d, g.seatDown_, g.seatAcross, seatDir, "seat back tube"],
    ["back frame", g.backU, g.back.half, Xk, g.back.root, g.back.d, g.backDown_, g.backAcross, backDir, "back foot tube"]]) {
    const arc = R * (Math.PI / 2), total = U.total, side = (total - 2 * arc - 2 * (X_ - R)) / 2;
    for (let j = 0; j < across.n; j++) {
      const s0 = j * across.pitch + across.gap / 2, s1 = s0 + across.width;
      const d0 = dot2(sub2(add2(root, mul2(pd, s0)), P), dir), d1 = dot2(sub2(add2(root, mul2(pd, s1)), P), dir);
      if (d0 >= side) continue;
      wraps.push([name, d0 / total, Math.min(d1, side) / total, "across"], [name, 1 - Math.min(d1, side) / total, 1 - d0 / total, "across"]);
    }
    for (let i = 0; i < down.n; i++) {
      const x0 = -half + i * down.pitch + down.gap / 2, x1 = x0 + down.width, lim = X_ - R;
      const a = Math.max(-lim, x0), b = Math.min(lim, x1);
      if (b > a) wraps.push([name, (side + arc + lim + a) / total, (side + arc + lim + b) / total, "down"]);
      wraps.push([tube, (x0 + X_) / (2 * X_), (x1 + X_) / (2 * X_), "down"]);
    }
    dots.push([name, 0.006], [name, 0.994]);
  }
  const a = len2(sub2(F, P));
  dots.push(["seat frame", a / g.seatU.total], ["seat frame", 1 - a / g.seatU.total]);
  return { wraps, dots };
}

function canvasTexture(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.translate(0, size); ctx.scale(1, -1);   // draw in UV terms
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const CORNER = 18;   // mm cut off each far corner of the webbing, along each edge
const EDGE = armT / (armT + capT);   // the strip's share of the arm rest's side

function paint(ctx, n, { tint, prints, seatDown_, backDown_, seatAcross, backAcross, seat, back }) {
  const px = (rect) => [rect[0] * n, rect[1] * n, (rect[2] - rect[0]) * n, (rect[3] - rect[1]) * n];
  const fill = (color, rect, grow = 3) => { const [x, y, w, h] = px(rect); ctx.fillStyle = color; ctx.fillRect(x - grow, y - grow, w + 2 * grow, h + 2 * grow); };
  for (const k of ["front legs", "back legs", "seat frame", "back frame", "front brace", "back brace", "seat back tube", "back foot tube", "armTop", "armSide"]) fill(tint.frame, UV[k]);
  fill(tint.cap, UV.capTop); fill(tint.cap, UV.capSide);
  { const [x, y, w, h] = px(UV.capSide); ctx.fillStyle = tint.frame; ctx.fillRect(x - 3, y - 3, w + 6, h * EDGE + 3); }
  // a tube's open end: a round dark mouth in a metal rim, so the triangle doesn't read as an arrowhead
  fill(tint.frame, UV.broken);
  { const [x, y, w, h] = px(UV.broken); ctx.fillStyle = "#33363a"; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, 0.021 * n, 0.028 * n, 0, 0, 7); ctx.fill(); }

  for (const [part, u0, u1, kind] of prints.wraps) {
    const [x, y, w, h] = px(UV[part]), a = Math.max(0, u0), b = Math.min(1, u1);
    if (b <= a) continue;
    ctx.fillStyle = kind === "down" ? tint.down : tint.across; ctx.fillRect(x + w * a, y, w * (b - a), h);
    ctx.fillStyle = tint.stripe; ctx.fillRect(x + w * (a + (b - a) * 0.4), y, w * (b - a) * 0.2, h);
  }
  // rivets on the two corners that face across the chair: the start of the strip and two thirds round
  for (const [part, u, at = [0, 2 / 3, 1]] of prints.dots) {
    const [x, y, w, h] = px(UV[part]);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y - 3, w, h + 6); ctx.clip(); ctx.fillStyle = "#64686c";
    for (const v of at) { ctx.beginPath(); ctx.arc(x + w * u, y + h * v, 4, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  for (const [rect, Pn, down, across] of [[UV.seat, seat, seatDown_, seatAcross], [UV.back, back, backDown_, backAcross]]) {
    const [x, y, w, h] = px(rect), sx = w / down.span, sy = h / Pn.len;
    ctx.clearRect(x - 3, y - 3, w + 6, h + 6);
    const box = (color, mx, my, mw, mh) => { ctx.fillStyle = color; ctx.fillRect(x + mx * sx, y + my * sy, mw * sx, mh * sy); };
    const acrossStrap = (j, mx, mw) => { const my = j * across.pitch + across.gap / 2; box(tint.across, mx, my, mw, across.width); box(tint.stripe, mx, my + across.width * 0.4, mw, across.width * 0.2); };
    const downStrap = (i, my, mh) => { const mx = i * down.pitch + down.gap / 2; box(tint.down, mx, my, down.width, mh); box(tint.stripe, mx + down.width * 0.4, my, down.width * 0.2, mh); };
    for (let j = 0; j < across.n; j++) acrossStrap(j, 0, down.span);
    for (let i = 0; i < down.n; i++) downStrap(i, 0, Pn.len);
    for (let i = 0; i < down.n; i++) for (let j = 0; j < across.n; j++) {
      const mx = i * down.pitch + down.gap / 2, my = j * across.pitch + across.gap / 2;
      if ((i + j) % 2) { acrossStrap(j, mx - down.gap / 2, down.pitch); box("rgba(0,0,0,0.28)", mx - down.gap / 2, my, down.pitch, 3); box("rgba(0,0,0,0.28)", mx - down.gap / 2, my + across.width - 3, down.pitch, 3); }
      else { box("rgba(0,0,0,0.28)", mx, my, 3, across.width); box("rgba(0,0,0,0.28)", mx + down.width - 3, my, 3, across.width); }
    }
    for (let i = 0; i <= down.n; i++) for (let j = 0; j <= across.n; j++) ctx.clearRect(x + (i * down.pitch - down.gap / 2) * sx, y + (j * across.pitch - across.gap / 2) * sy, down.gap * sx, across.gap * sy);
    // the far corners are cut away, so they don't stick out past the tube's bend
    for (const [cx, side] of [[x, 1], [x + w, -1]]) {
      ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000"; ctx.beginPath();
      ctx.moveTo(cx - 3 * side, y + h + 3); ctx.lineTo(cx + side * CORNER * sx, y + h + 3); ctx.lineTo(cx - 3 * side, y + h - CORNER * sy); ctx.fill(); ctx.restore();
    }
  }
}

// Roughness in green, metalness in blue, on the same layout
function paintRM(ctx, n) {
  const set = (rect, rough, metal) => { ctx.fillStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`; ctx.fillRect(rect[0] * n - 3, rect[1] * n - 3, (rect[2] - rect[0]) * n + 6, (rect[3] - rect[1]) * n + 6); };
  set([0, 0, 1, 0.5], 0.42, 0.8);
  set(UV.capTop, 0.55, 0); set(UV.capSide, 0.55, 0); set(UV.broken, 0.9, 0.2);
  ctx.fillStyle = `rgb(0,${Math.round(0.42 * 255)},${Math.round(0.8 * 255)})`;
  ctx.fillRect(UV.capSide[0] * n - 3, UV.capSide[1] * n - 3, (UV.capSide[2] - UV.capSide[0]) * n + 6, (UV.capSide[3] - UV.capSide[1]) * n * EDGE + 3);
}
