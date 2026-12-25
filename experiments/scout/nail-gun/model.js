import * as THREE from "three";

// An air framing nailer lying on its side. Built in millimetres in "tool space":
// u runs from nose side to air fitting, v from nose tip to top cap, w across the thickness.
// Every texel is painted from its 3D tool position, so paint never breaks at a seam.

const V = (u, v, w) => new THREE.Vector3(u, v, w);
const TAU = Math.PI * 2;

/* ---------- geometry ---------- */

// A part is a list of triangles; a solid is flipped outward by its signed volume.
function solid(part, tris, density) {
  const c = new THREE.Vector3();
  tris.forEach(t => t.forEach(p => c.add(p)));
  c.divideScalar(tris.length * 3);
  let vol = 0;
  for (const [a, b, d] of tris) {
    vol += a.clone().sub(c).dot(b.clone().sub(c).cross(d.clone().sub(c)));
  }
  if (vol < 0) tris = tris.map(([a, b, d]) => [a, d, b]);
  part.tris.push(...tris);
}

function loft(rings, { start = false, end = false } = {}) {
  const tris = [];
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = rings[i][j], b = rings[i][(j + 1) % n];
      const c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j];
      tris.push([a, b, c], [a, c, d]);
    }
  }
  const cap = (ring, flip) => {
    for (let j = 1; j < n - 1; j++) {
      tris.push(flip ? [ring[0], ring[j + 1], ring[j]] : [ring[0], ring[j], ring[j + 1]]);
    }
  };
  if (start) cap(rings[0], true);
  if (end) cap(rings[rings.length - 1], false);
  return tris;
}

// Ring round the v axis (cylinder, nose), round the u axis (handle, fitting).
const ringV = (u, v, w, r, n, off = 0.5) => Array.from({ length: n }, (_, j) => {
  const a = (j + off) / n * TAU;
  return V(u + r * Math.sin(a), v, w + r * Math.cos(a));
});
const ringU = (u, v, w, r, n, off = 0.5) => Array.from({ length: n }, (_, j) => {
  const a = (j + off) / n * TAU;
  return V(u, v + r * Math.cos(a), w + r * Math.sin(a));
});
// Rounded eight-sided handle section.
const grip = (u, v, hv, hw) => [
  [1, .5], [.62, 1], [-.62, 1], [-1, .5], [-1, -.5], [-.62, -1], [.62, -1], [1, -.5],
].map(([a, b]) => V(u, v + a * hv, b * hw));
const chamfer = (u, v, hu, hw, c) => [
  [hu, hw - c], [hu - c, hw], [-hu + c, hw], [-hu, hw - c],
  [-hu, -hw + c], [-hu + c, -hw], [hu - c, -hw], [hu, -hw + c],
].map(([a, b]) => V(u + a, v, b));

// Tube along a path, for the nails.
function tube(path, radii, sides, caps) {
  const ref = V(0, 0, 1);
  const rings = path.map((p, i) => {
    const dir = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const x = new THREE.Vector3().crossVectors(dir, ref).normalize();
    const y = new THREE.Vector3().crossVectors(dir, x);
    return Array.from({ length: sides }, (_, j) => {
      const a = j / sides * TAU;
      return p.clone().addScaledVector(x, Math.cos(a) * radii[i]).addScaledVector(y, Math.sin(a) * radii[i]);
    });
  });
  return loft(rings, caps);
}

// Magazine: a sheared bar. Its ends stand parallel to the nose, as the nails do.
const vLow = u => 24 + (u - 72) * 0.35;
const M = (u, t, w) => V(u, vLow(u) + t, w);

function buildParts() {
  const parts = {};
  const P = (name, mat, look) => (parts[name] = { name, mat, look, tris: [] });
  const AX = 62; // cylinder axis

  const body = P("body", "metal", "alu");
  solid(body, loft([ringV(AX, 114, 0, 24, 12), ringV(AX, 140, 0, 50.5, 12), ringV(AX, 264, 0, 50.5, 12)]));

  const cap = P("cap", "paint", "red");
  solid(cap, loft([
    ringV(AX, 262, 0, 49, 12), ringV(AX, 266, 0, 55.5, 12), ringV(AX, 308, 0, 54.5, 12), ringV(AX, 330, 0, 39, 12),
  ], { end: true }));

  // Handle root, rubber grip, end block.
  const neck = P("handle", "metal", "alu");
  solid(neck, loft([grip(84, 234, 35, 30), grip(136, 235, 25, 21)]));
  const rubber = P("grip", "rubber", "rubber");
  solid(rubber, loft([
    grip(134, 235, 25.5, 21.5), grip(180, 236, 21.5, 19), grip(290, 240, 24.5, 22), grip(396, 240, 22.5, 20),
  ]));
  const butt = P("end cap", "metal", "alu");
  solid(butt, loft([
    grip(392, 240, 27, 23), grip(402, 240, 32, 26), grip(446, 240, 32, 26), grip(458, 240, 23, 19),
  ], { start: true, end: true }));

  const trig = P("trigger", "steel", "trigger");
  {
    const s = [[116, 214], [144, 216], [142, 198], [137, 183], [127, 172], [120, 176], [126, 189], [124, 202]];
    solid(trig, loft([s.map(([u, v]) => V(u, v, -8)), s.map(([u, v]) => V(u, v, 8))]));
    const faces = THREE.ShapeUtils.triangulateShape(s.map(([u, v]) => new THREE.Vector2(u, v)), []);
    for (const w of [-8, 8]) {
      for (const f of faces) {
        const t = f.map(i => V(s[i][0], s[i][1], w));
        const nz = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).z;
        if (nz * w < 0) t.reverse();
        trig.tris.push(t);
      }
    }
  }

  const nose = P("nose", "steel", "nose");
  solid(nose, loft([
    chamfer(AX, 18, 17, 17, 6), chamfer(AX, 104, 17, 17, 6), chamfer(AX, 107, 25, 24, 8), chamfer(AX, 124, 25, 24, 8),
  ], { start: true }));

  // Spring safety tip: foot, side arm, rod and coil.
  const tip = P("safety tip", "steel", "tip");
  solid(tip, loft([ringV(AX, 0, 0, 11, 6, 0), ringV(AX, 20, 0, 15, 6, 0)], { start: true }));
  {
    const bar = (u0, u1, v0, v1, hw) => loft([
      [V(u0, v0, hw), V(u1, v0, hw), V(u1, v0, -hw), V(u0, v0, -hw)],
      [V(u0, v1, hw), V(u1, v1, hw), V(u1, v1, -hw), V(u0, v1, -hw)],
    ], { start: true });
    solid(tip, bar(28, 54, 9, 18, 7));
    solid(tip, loft([ringV(32, 14, 0, 4.5, 3, 0), ringV(32, 130, 0, 4.5, 3, 0)]));
  }
  const spring = P("spring", "steel", "spring");
  {
    const rings = [];
    for (let i = 0; i <= 6; i++) rings.push(ringV(32, 62 + i * 10, 0, i % 2 ? 11.5 : 6, 5, 0));
    solid(spring, loft(rings, { start: true }));
  }

  // Magazine: a thin-walled open U rail, its inside painted as a dark slot.
  const mag = P("magazine", "metal", "mag");
  {
    const s = [[0, -20], [80, -20], [80, 8], [76, 8], [76, -14], [4, -14], [4, 8], [0, 8]];
    const at = u => s.map(([t, w]) => M(u, t, w));
    const tris = loft([at(72), at(452)]);
    const faces = THREE.ShapeUtils.triangulateShape(s.map(([t, w]) => new THREE.Vector2(t, w)), []);
    for (const [u, sign] of [[72, -1], [452, 1]]) {
      for (const f of faces) {
        const t = f.map(i => M(u, s[i][0], s[i][1]));
        const nx = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).x;
        if (nx * sign < 0) t.reverse();
        // the front end is buried in the nose only in part, so it stays
        tris.push(t);
      }
    }
    // loft winding follows the section; test one wall and turn the loft if needed
    const side = tris.slice(0, s.length * 2);
    const probe = side[2]; // on the back face, must look toward -w
    const nz = probe[1].clone().sub(probe[0]).cross(probe[2].clone().sub(probe[0])).z;
    if (nz > 0) for (let i = 0; i < side.length; i++) tris[i] = [side[i][0], side[i][2], side[i][1]];
    mag.tris.push(...tris);
  }

  // A nail: thin three-sided shank and a round head, a flat cone over a six-sided underside.
  const nail = (part, path) => {
    const loose = part.name === "loose nails";
    const r = loose ? 3.6 : 3;
    solid(part, tube(path, path.map(() => r), 3, { start: loose }));
    const top = path[path.length - 1];
    const dir = top.clone().sub(path[path.length - 2]).normalize();
    const x = new THREE.Vector3().crossVectors(dir, V(1, 0, 0)).normalize();
    const y = new THREE.Vector3().crossVectors(dir, x);
    const ring = Array.from({ length: 6 }, (_, j) => top.clone()
      .addScaledVector(x, Math.cos(j / 6 * TAU) * 8).addScaledVector(y, Math.sin(j / 6 * TAU) * 8));
    const crown = top.clone().addScaledVector(dir, 4.5);
    const head = ring.map((p, j) => [p, ring[(j + 1) % 6], crown]);
    for (let j = 1; j < 5; j++) head.push([ring[0], ring[j + 1], ring[j]]);
    solid(part, head);
  };

  // The strip: evenly spaced, point down against the near wall, heads standing up at the back.
  const strip = P("nail strip", "steel", "nail");
  for (let k = 0; k < 9; k++) {
    const u = 238 + k * 19;
    nail(strip, [M(u, 3, -11), M(u, 66, 15)]);
  }

  // Cover, peeled up off the front of the rail: hinged on the far lip, bent and twisted.
  const cover = P("cover", "metal", "cover");
  {
    const section = (u, a1, a2) => {
      const d = a => [-Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)];
      const p0 = [77, 7], d1 = d(a1), d2 = d(a2);
      const p1 = [p0[0] + d1[0] * 28, p0[1] + d1[1] * 28];
      const p2 = [p1[0] + d2[0] * 23, p1[1] + d2[1] * 23];
      const th = 3.5;
      const loop = [p0, p1, p2, [p2[0] - d2[1] * th, p2[1] + d2[0] * th], [p1[0] - d1[1] * th, p1[1] + d1[0] * th], [p0[0] - d1[1] * th, p0[1] + d1[0] * th]];
      return loop.map(([t, w]) => M(u, t, w));
    };
    const a = section(108, 130, 166), b = section(214, 84, 124);
    const tris = loft([a, b]);
    const quad = (r, i, j, k, l) => [[r[i], r[j], r[k]], [r[i], r[k], r[l]]];
    tris.push(...quad(a, 0, 5, 4, 1), ...quad(a, 1, 4, 3, 2));
    tris.push(...quad(b, 0, 1, 4, 5), ...quad(b, 1, 2, 3, 4));
    solid(cover, tris);
  }

  // Four crooked nails leaning out of the opened front of the rail, points on its floor.
  const nails = P("loose nails", "steel", "nail");
  nail(nails, [M(108, 40, -12), M(86, 6, 36)]);
  nail(nails, [M(132, 22, -12), M(128, 38, 20), M(110, 46, 46)]);
  nail(nails, [M(146, 20, -12), M(163, 27, 18), M(189, 20, 40)]);
  nail(nails, [M(214, 52, -12), M(194, 0, 32)]);

  // Air fitting at the butt: hex collar and plug.
  const fit = P("air fitting", "steel", "fitting");
  solid(fit, loft([ringU(456, 240, 0, 17, 6, 0), ringU(472, 240, 0, 17, 6, 0)], { end: true }));
  solid(fit, loft([
    ringU(470, 240, 0, 12, 6), ringU(492, 240, 0, 12, 6), ringU(504, 240, 0, 8, 6),
  ], { end: true }));

  return parts;
}

/* ---------- paint ---------- */

const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = t => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const a = sm(x - i), b = sm(y - j), c = sm(z - k);
  const L = (p, q, t) => p + (q - p) * t;
  return L(
    L(L(hash(i, j, k), hash(i + 1, j, k), a), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b),
    c);
}
const fbm = (p, s) => noise(p.x / s, p.y / s, p.z / s) * 0.55 + noise(p.x / s * 2.3 + 7, p.y / s * 2.3, p.z / s * 2.3) * 0.3
  + noise(p.x / s * 5.1, p.y / s * 5.1 + 3, p.z / s * 5.1) * 0.15;
const step = (a, b, x) => sm(Math.min(1, Math.max(0, (x - a) / (b - a))));
const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const BASE = {
  alu: 0x67655f, mag: 0x63615b, cover: 0x605d57, red: 0x5c2c26, rubber: 0x2f2f2e, trigger: 0x3a3937,
  nose: 0x5f5d58, tip: 0x65635e, spring: 0x605d58, nail: 0x6d6a63, fitting: 0x64625d,
};
const RUST_A = rgb(0x443125), RUST_B = rgb(0x5a4536);

// Printed plate on the body, drawn large and sampled per texel.
function makeLabel() {
  const c = document.createElement("canvas");
  c.width = 232; c.height = 192; // 4 px per mm, 58 x 48 mm
  const g = c.getContext("2d");
  g.fillStyle = "#938d7a"; g.fillRect(0, 0, 232, 192);
  g.fillStyle = "#282725";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 50px Arial, sans-serif"; g.fillText("90 mm", 116, 36);
  g.fillRect(12, 66, 208, 7);
  g.font = "bold 40px Arial, sans-serif";
  g.fillText("MAX 8 BAR", 116, 110, 214);
  g.fillText("EYE GUARD", 116, 160, 214);
  return { data: g.getImageData(0, 0, 232, 192).data, w: 232, h: 192 };
}

const CRACK = [
  V(82, 264, 51), V(78, 280, 53), V(72, 295, 54), V(70, 308, 53), V(61, 320, 46), V(56, 330, 33),
  V(47, 330, 17), V(42, 330, 0), V(35, 330, -14),
];
function crackAt(p) {
  const q = V(p.x + (noise(p.x / 5, p.y / 5, p.z / 5) - .5) * 2, p.y + (noise(p.y / 5, p.z / 5, p.x / 5) - .5) * 2, p.z);
  let best = 1e9, where = 0;
  const ab = new THREE.Vector3(), aq = new THREE.Vector3();
  for (let i = 0; i < CRACK.length - 1; i++) {
    ab.subVectors(CRACK[i + 1], CRACK[i]);
    aq.subVectors(q, CRACK[i]);
    const t = Math.min(1, Math.max(0, aq.dot(ab) / ab.lengthSq()));
    const d = aq.addScaledVector(ab, -t).length();
    if (d < best) { best = d; where = (i + t) / (CRACK.length - 1); }
  }
  return [best, where];
}

function paint(part, p, n, label) {
  const look = part.look;
  let col = rgb(BASE[look]);
  // slow unevenness and fine grain
  const slow = (fbm(p, 48) - .5) * 0.17;
  const grain = (noise(p.x / 1.7, p.y / 1.7, p.z / 1.7) - .5) * 0.11;
  col = scale(col, 1 + slow + grain);
  const rough = fbm(p, 16);
  const soft = 0.55 + 0.9 * noise(p.x / 13, p.y / 13, p.z / 13);
  const u = p.x, v = p.y, w = p.z;
  const near = (d, r) => 1 - step(0, r, Math.abs(d));

  // corners rubbed smoother
  let rub = 0;
  if (look === "alu") {
    if (part.name === "body") rub = Math.max(near(v - 141, 13), near(v - 259, 7) * .6);
    else if (part.name === "end cap") rub = Math.max(near(Math.abs(w) - 24, 8) * near(Math.abs(v - 240) - 22, 13), near(u - 447, 9), near(u - 402, 7));
    else rub = near(Math.abs(v - 234) - 30, 8) * .8;
  } else if (look === "mag" || look === "cover") {
    const t = v - vLow(u);
    rub = look === "mag" ? Math.max(near(t, 7), near(t - 80, 7), near(u - 452, 7)) : near(u - 103, 9) * .8;
  } else if (look === "red") {
    rub = Math.max(near(v - 267, 7), near(v - 308, 9));
  }
  if (rub > 0) {
    const k = Math.min(1, rub * soft);
    col = mix(col, look === "red" ? rgb(0x71443a) : scale(col, 1.2), k * (look === "red" ? .7 : .9));
  }

  // cast joints, grooves and screws, each with a soft dark and light edge
  const groove = (d, k = 1) => {
    if (Math.abs(d) < 1.3) col = scale(col, 1 - .3 * k);
    else if (d > 0 && d < 3) col = scale(col, 1 + .12 * k);
  };
  const screw = (cu, cv, r) => {
    const du = u - cu, dv = v - cv, d = Math.hypot(du, dv);
    if (d < r) {
      col = scale(col, dv + du * -.5 > 0 ? 1.13 : .9);
      if (d < r * .5) col = scale(col, .62);
    } else if (d < r + 1.6) col = scale(col, .68);
  };
  if (part.name === "body") {
    groove(v - 250); groove(v - 153, .8);
    if (n.z > .6 && label) {
      const lx = (u - 34) / 54, ly = (222 - v) / 46;
      if (lx >= 0 && lx < 1 && ly >= 0 && ly < 1) {
        const i = ((ly * label.h | 0) * label.w + (lx * label.w | 0)) * 4;
        col = scale([label.data[i], label.data[i + 1], label.data[i + 2]], 1 + slow * .7 + grain * .6);
        const edge = Math.min(lx * 54, (1 - lx) * 54, ly * 46, (1 - ly) * 46);
        if (edge < 2) col = scale(col, .7);
      }
      screw(62, 236, 5.5);
    }
  }
  if (look === "red" && v > 270 && v < 306 && n.z > .6) { screw(38, 289, 6); }
  if (look === "red") groove(v - 272, .7);
  if (look === "fitting") groove(u - 482);
  if (part.name === "end cap" && n.z > .7) { screw(424, 241, 7); }
  if (part.name === "handle" && n.z > .7) { screw(112, 236, 6); }
  if (look === "rubber") {
    // moulded finger ribs on the gripping length
    if (u > 172 && u < 370) {
      const f = ((u - 172) % 22) / 22;
      if (f < .14) col = scale(col, .66);
      else if (f < .3) col = scale(col, 1.2);
    }
    groove(u - 160, 1); groove(u - 383, 1);
  }
  if (look === "spring") {
    const turn = (((v + Math.atan2(w, u - 32) / TAU * 6.5) % 6.5) + 6.5) % 6.5;
    col = scale(col, turn < 2.4 ? .55 : 1.08);
  }
  if (look === "trigger") col = scale(col, 1 + near(u - 124, 9) * .2);
  if (look === "mag") {
    const t = v - vLow(u);
    // the slot: floor and the two inner faces
    if (n.z > .7 && w < -10) col = scale(col, .36);
    else if ((n.y > .5 && t < 40) || (n.y < -.5 && t > 40)) col = scale(col, .46);
    if (n.z < -.7) { groove(t - 24); groove(t - 56); }
    if (n.y < -.5 && t < 2) groove(w + 8, .7);
  }
  if (look === "cover") {
    const t = v - vLow(u);
    groove(u - 132, .9); groove(u - 192, .9);
  }
  // brown rust film: nose, tip and nails only
  let rust = 0;
  if (look === "nose") {
    const d = Math.min(Math.abs(v - 20) * .85, Math.abs(v - 106) * 1.3, 60);
    rust = step(-.05, 1.05, 1 - d / 52 + (rough - .5) * .75) * .9;
    if (v > 111) rust *= .6;
  } else if (look === "tip") {
    rust = step(.0, 1.0, 1 - v / 80 + (rough - .5) * .75) * .9;
  } else if (look === "spring") {
    rust = step(.35, .85, rough) * .6;
  } else if (look === "nail") {
    rust = .25 + .35 * step(.25, .75, fbm(p, 11));
  }
  if (rust > 0) {
    let r = mix(RUST_A, RUST_B, fbm(p, 6));
    r = scale(r, 1 + grain * 1.3);
    if (noise(p.x / 2.2 + 9, p.y / 2.2, p.z / 2.2) > .74) r = scale(r, .84);
    col = mix(col, r, rust * .93);
  }

  // one hairline across the cap, thinning to nothing
  if (look === "red") {
    const [d, s] = crackAt(p);
    const half = 1.9 * Math.pow(1 - s, .6);
    if (half > .15) {
      if (d < half) col = mix(col, rgb(0x1d1210), Math.min(1, .55 + half * .3) * (1 - s * s * .6));
      else if (d < half + 1.6) col = mix(col, rgb(0x8b5d52), .45 * (1 - s));
    }
  }
  return col;
}

/* ---------- unwrap and bake ---------- */

const SIZE = 512, PAD = 3;

function unwrap(parts) {
  const charts = [];
  for (const part of Object.values(parts)) {
    const groups = {};
    part.uv = new Array(part.tris.length);
    part.fn = part.tris.map(([a, b, c]) => b.clone().sub(a).cross(c.clone().sub(a)));
    part.tris.forEach((t, i) => {
      const n = part.fn[i];
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      const axis = az >= ax && az >= ay ? "z" : ax >= ay ? "x" : "y";
      let key = axis + (n[axis] >= 0 ? "+" : "-");
      if (part.name === "magazine" && axis === "y") key += t.reduce((a, p) => a + p.y - vLow(p.x), 0) / 3 < 40 ? "a" : "b";
      (groups[key] ||= []).push(i);
    });
    for (const [key, list] of Object.entries(groups)) {
      // the slanted rail and its strip unwrap square to the texture, so their edges stay crisp
      const y2 = p => part.name === "magazine" ? p.y - vLow(p.x) : p.y;
      const to2 = p => key[0] === "z" ? [p.x, y2(p)] : key[0] === "x" ? [p.z, y2(p)] : [p.x, p.z];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const i of list) for (const p of part.tris[i]) {
        const [x, y] = to2(p);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
      // the printed and cracked faces get more texels; hidden undersides fewer
      let k = 1;
      if (key === "z+" && part.name === "body") k = 1.7;
      else if (part.look === "red" && key !== "z-") k = 1.3;
      else if (part.name === "magazine") k = 1.25;
      else if (key === "z-") k = 0.6;
      charts.push({ part, list, to2, x0, y0, w: (x1 - x0) * k, h: (y1 - y0) * k, k });
    }
  }
  charts.sort((a, b) => b.h - a.h);
  const pack = s => {
    const shelves = [];
    let used = 0;
    for (const c of charts) {
      const cw = Math.ceil(c.w * s) + PAD * 2, ch = Math.ceil(c.h * s) + PAD * 2;
      if (cw > SIZE) return false;
      let shelf = shelves.find(f => f.h >= ch && f.x + cw <= SIZE);
      if (!shelf) {
        if (used + ch > SIZE) return false;
        shelf = { x: 0, y: used, h: ch };
        used += ch;
        shelves.push(shelf);
      }
      c.px = shelf.x + PAD; c.py = shelf.y + PAD;
      shelf.x += cw;
    }
    return true;
  };
  let lo = 0.1, hi = 4;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (pack(m)) lo = m; else hi = m;
  }
  pack(lo);
  for (const c of charts) {
    for (const i of c.list) {
      c.part.uv[i] = c.part.tris[i].map(p => {
        const [x, y] = c.to2(p);
        return [c.px + (x - c.x0) * c.k * lo, c.py + (y - c.y0) * c.k * lo];
      });
    }
  }
}

function bake(parts) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const mask = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) img.data.set([110, 108, 103, 255], i * 4);
  const label = makeLabel();
  const p = new THREE.Vector3();
  for (const part of Object.values(parts)) {
    part.tris.forEach((t, ti) => {
      const [a, b, c] = part.uv[ti];
      const n = part.fn[ti].clone().normalize();
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-6) return;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 2)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 2));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 2)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 2));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + .5, py = y + .5;
        let l1 = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / area;
        let l2 = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / area;
        let l0 = 1 - l1 - l2;
        const inside = l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4;
        const at = y * SIZE + x;
        if (!inside) {
          if (mask[at]) continue;
          l0 = Math.max(0, l0); l1 = Math.max(0, l1); l2 = Math.max(0, l2);
          const s = l0 + l1 + l2; l0 /= s; l1 /= s; l2 /= s;
          const qx = l0 * a[0] + l1 * b[0] + l2 * c[0], qy = l0 * a[1] + l1 * b[1] + l2 * c[1];
          if (Math.hypot(qx - px, qy - py) > 2.2) continue;
        } else mask[at] = 1;
        p.set(0, 0, 0).addScaledVector(t[0], l0).addScaledVector(t[1], l1).addScaledVector(t[2], l2);
        const col = paint(part, p, n, label);
        img.data.set([col[0], col[1], col[2], 255], at * 4);
      }
    });
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  return tex;
}

// Normals averaged across edges softer than the crease angle.
function geometry(part) {
  const key = p => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
  const at = new Map();
  const unit = part.fn.map(n => n.clone().normalize());
  part.tris.forEach((t, i) => t.forEach(p => {
    const k = key(p);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(i);
  }));
  const crease = Math.cos((part.name === "spring" ? 35 : 47) * Math.PI / 180);
  const pos = [], nor = [], uv = [];
  part.tris.forEach((t, i) => t.forEach((p, j) => {
    const n = new THREE.Vector3();
    for (const f of at.get(key(p))) if (unit[f].dot(unit[i]) >= crease) n.add(part.fn[f]);
    n.normalize();
    pos.push(p.x, p.y, p.z);
    nor.push(n.x, n.y, n.z);
    uv.push(part.uv[i][j][0] / SIZE, part.uv[i][j][1] / SIZE);
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// Settle it: the supporting plane under the centre of mass is what it really rests on.
function restingNormal(points, cx, cz) {
  const f = (a, b) => {
    let m = 1e9;
    for (const p of points) m = Math.min(m, p.y - a * (p.x - cx) - b * (p.z - cz));
    return m;
  };
  let a = 0, b = 0, best = f(0, 0), h = 0.2;
  while (h > 1e-6) {
    let moved = false;
    for (let k = 0; k < 24; k++) {
      const na = a + Math.cos(k / 24 * TAU) * h, nb = b + Math.sin(k / 24 * TAU) * h;
      const v = f(na, nb);
      if (v > best + 1e-9) { a = na; b = nb; best = v; moved = true; break; }
    }
    if (!moved) h *= 0.6;
  }
  return new THREE.Vector3(-a, 1, -b).normalize();
}

export default function make() {
  const parts = buildParts();
  unwrap(parts);
  const map = bake(parts);
  const mat = (roughness, metalness) => new THREE.MeshStandardMaterial({ map, roughness, metalness });
  const mats = { metal: mat(0.6, 0.35), paint: mat(0.66, 0.1), rubber: mat(0.88, 0), steel: mat(0.63, 0.4) };

  const meshes = Object.values(parts).map(part => {
    const m = new THREE.Mesh(geometry(part), mats[part.mat]);
    m.name = part.name;
    m.castShadow = m.receiveShadow = true;
    return m;
  });

  // lay it on its side
  meshes.forEach(m => m.geometry.rotateX(-Math.PI / 2));
  const points = [];
  meshes.forEach(m => {
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(a, i));
  });
  const q = new THREE.Quaternion().setFromUnitVectors(restingNormal(points, 165, -190), new THREE.Vector3(0, 1, 0));
  const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 13 * Math.PI / 180);
  meshes.forEach(m => m.geometry.applyQuaternion(q).applyQuaternion(yaw).scale(0.001, 0.001, 0.001));
  const box = new THREE.Box3();
  meshes.forEach(m => { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "nail gun";
  meshes.forEach(m => {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.computeBoundingSphere();
    m.geometry.computeBoundingBox();
    group.add(m);
  });
  return group;
}
