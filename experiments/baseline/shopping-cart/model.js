// Baseline shopping cart: the standard cart, seat folded, from the shopping cart probe, at the fewest triangles that
// still look as detailed at 2 m. Sizes are written in as plain numbers, in mm; geometry comes out in metres.
import * as THREE from "three";

const SETTINGS = { wheelSides: 10, bendPieces: 2 };
const UNDER = { ...SETTINGS, bendPieces: 1 };   // one step too far: the two big bends show as chamfers

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0), Z = V(0, 0, 1);

// ---------- Sizes (mm) ----------
const t = 24.9, rimW = 8;
const runY = 177.55, xF = 115.8, xB = 287.76, zFS = 454.55, zBS = -383.6, zFW = 422.8, zTip = 504;   // the bottom runs and caster stems
const handleY = 1001.06, handleZ = -491.06, xH = 282.84, handleEnd = 295.29;
const rodY = 965.2, rodZ = -486.38, rodX = 283.06;
const yR = 910.4, xb = 207.87, xf = 131.79, zb1 = -486.38, zf1 = 303.0, floorB = 347.47, floorF = 438.18;
const xg = 199.87, yGb = 351.47, hingeY = 687.63, flapD = 204.09, flapW = 345.37;
const edge = 3.5;   // half a basket wire: the panels reach this far past their corners and print the corner wire there
const wheelR = 63.5, wheelH = 15.875, legTopX = 21.85, plateHalfL = 44.45, legBottomY = 48.5;
const SHIFT = 4;   // the detailed model's centring, in z

const sideX = (z) => xb + ((xf - xb) * (z - zb1)) / (zf1 - zb1);
const floorY = (z) => floorB + ((floorF - floorB) * (z - zb1)) / (zf1 - zb1);
const upAt = (y) => { const f = (y - runY) / (handleY - runY); return V(xB + (xH - xB) * f, y, zBS + (handleZ - zBS) * f); };

// ---------- The texture: 1024 px, v up ----------
const TEX = 1024, PXMM = 0.612;   // wire panels: texture pixels per mm, as the detailed model
const PITCH = 40, WIRE = 5 * PXMM;
const SIDE = [8, 520], GATE = [504, 520], FRONT = [772, 520], FLOOR = [8, 258];   // where each panel's (0, 0) sits
const SOLID = { frame: [20, 20], grip: [100, 20], seat: [180, 20], bumper: [260, 20], tread: [340, 20], strap: [420, 20] };   // 64 px squares
const WHEEL = [600, 400, 72];
const AD = [0.6, 0.02, 0.99, 0.24];
const uvPx = (x, y) => [x / TEX, y / TEX];
const solidUV = (name) => uvPx(SOLID[name][0] + 32, SOLID[name][1] + 32);

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  g.translate(0, TEX); g.scale(1, -1);
  const frame = "#c3c7cc", red = "#a8332a", tyre = "#6d6e72";
  for (const [name, color] of [["frame", frame], ["grip", red], ["seat", red], ["bumper", "#55575c"], ["tread", tyre], ["strap", "#b4b8bd"]]) {
    g.fillStyle = color; g.fillRect(SOLID[name][0] - 8, SOLID[name][1] - 8, 80, 80);
  }
  // The caster wheel's face: tyre, a light rim at its edge (the bevel), hub and axle
  const disc = (r, color) => { g.fillStyle = color; g.beginPath(); g.arc(WHEEL[0], WHEEL[1], r * WHEEL[2], 0, 7); g.fill(); };
  disc(1.12, "#77787c"); disc(0.93, tyre); disc(0.515, "#cfd1d4"); disc(0.14, "#55565a");

  // A wire grid of w by h mm at `at`, its lines starting `from` mm in from the left
  const grid = (at, w, h, from = 0) => {
    g.save(); g.beginPath(); g.rect(at[0], at[1], w * PXMM, h * PXMM); g.clip();
    g.fillStyle = frame;
    for (let a = from; a <= w + 5; a += PITCH) g.fillRect(at[0] + a * PXMM - WIRE / 2, at[1], WIRE, h * PXMM);
    for (let b = 0; b <= h + 5; b += PITCH) g.fillRect(at[0], at[1] + b * PXMM - WIRE / 2, w * PXMM, WIRE);
    g.restore();
  };
  const bar = (at, a0, b0, a1, b1) => { g.fillStyle = frame; g.fillRect(at[0] + a0 * PXMM, at[1] + b0 * PXMM, (a1 - a0) * PXMM, (b1 - b0) * PXMM); };

  const sideL = zf1 - zb1 + 2 * edge, sideH = yR - floorB;
  grid(SIDE, sideL, sideH, edge);
  bar(SIDE, 0, 0, 2 * edge, sideH); bar(SIDE, sideL - 2 * edge, floorF - floorB, sideL, sideH);   // the corner wires, printed

  const frontW = 2 * (xf + edge), frontH = yR - floorF;
  grid(FRONT, frontW, frontH, edge);
  bar(FRONT, 0, 0, 2 * edge, frontH); bar(FRONT, frontW - 2 * edge, 0, frontW, frontH);

  // The gate: its grid, the leg holes, and the basket's back corner wires beside its frame
  const gateW = 2 * (xb + edge), gateH = yR - (yGb - edge), inner = xb + edge - xg;
  const gateAt = [GATE[0] + inner * PXMM, GATE[1] + edge * PXMM];
  grid(gateAt, 2 * xg, yR - yGb);
  for (const sx of [-1, 1]) {   // the leg holes: no wire there
    const x = sx * 0.22 * 2 * xg, w = 0.25 * 2 * xg;
    g.clearRect(GATE[0] + (x - w / 2 + xb + edge) * PXMM, GATE[1] + (hingeY + 5 - yGb + edge) * PXMM, w * PXMM, 100 * PXMM);
  }
  bar(GATE, 0, 0, 2 * edge, gateH); bar(GATE, gateW - 2 * edge, 0, gateW, gateH);

  // The floor: plain grid, its length along u
  g.save(); g.beginPath(); g.rect(FLOOR[0], FLOOR[1], (zf1 - zb1) * PXMM, 2 * xb * PXMM); g.clip();
  g.fillStyle = frame;
  for (let a = 0; a <= 2 * xb; a += PITCH) g.fillRect(FLOOR[0], FLOOR[1] + a * PXMM - WIRE / 2, (zf1 - zb1) * PXMM, WIRE);
  for (let b = 0; b <= zf1 - zb1; b += PITCH) g.fillRect(FLOOR[0] + b * PXMM - WIRE / 2, FLOOR[1], WIRE, 2 * xb * PXMM);
  g.restore();

  // The ad panel's art, as the detailed model's
  const [u0, v0, u1, v1] = AD, n = TEX;
  g.fillStyle = "#e9e4d6"; g.fillRect((u0 - 0.006) * n, (v0 - 0.012) * n, (u1 - u0 + 0.012) * n, (v1 - v0 + 0.024) * n);
  g.fillStyle = "#1f4f8a"; g.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n * 0.25);
  g.fillStyle = red; g.font = `800 ${Math.round((v1 - v0) * n * 0.45)}px sans-serif`;
  g.save(); g.translate(((u0 + u1) / 2) * n, (v0 + (v1 - v0) * 0.62) * n); g.scale(1, -1);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PROBE", 0, 0); g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- Geometry ----------

function geometry(pos, uv, idx, normals) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * 0.001), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (normals) g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  else g.computeVertexNormals();
  return g;
}

function merge(list) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of list) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...Array.from(g.index.array, (i) => i + base));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// A three-sided tube's cross-section, corners at `turn` degrees from the first axis on, centred by its box on the axis
// and then moved `up` along the first axis
function tri(R, turn, up = 0) {
  const p = [0, 1, 2].map((k) => { const a = ((turn + 120 * k) * Math.PI) / 180; return [R * Math.cos(a), R * Math.sin(a)]; });
  const mid = [0, 1].map((i) => (Math.max(...p.map((q) => q[i])) + Math.min(...p.map((q) => q[i]))) / 2);
  mid[0] -= up;
  return { pts: p.map(([a, b]) => [a - mid[0], b - mid[1]]), axis: [-mid[0], -mid[1]] };
}

// Sweeps a cross-section along a path with mitred joints. Gives one geometry a segment, so a run can be split into named
// meshes that share their rings; `.caps` holds the two end triangles for those that need them. Each corner's normal leans
// halfway between round and its flat face; bends under 45 degrees shade smooth.
function sweep(path, section, side, color, { closed = false } = {}) {
  const n = path.length, segs = closed ? n : n - 1, m = section.pts.length;
  const dirs = Array.from({ length: segs }, (_, i) => path[(i + 1) % n].clone().sub(path[i]).normalize());
  const frames = [];
  let a = side.clone();
  dirs.forEach((d, i) => {
    if (i) a.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d));
    a = a.clone().sub(d.clone().multiplyScalar(a.dot(d))).normalize();
    frames.push([a.clone(), d.clone().cross(a)]);
  });
  const offset = (s, [x, y]) => frames[s][0].clone().multiplyScalar(x).addScaledVector(frames[s][1], y);
  const ring = (i) => {
    const sIn = closed ? (i - 1 + segs) % segs : Math.max(0, i - 1), sOut = closed ? i % segs : Math.min(i, segs - 1);
    const s0 = closed ? sOut : i === 0 ? 0 : sIn, d = dirs[s0];
    const plane = !closed && (i === 0 || i === n - 1) ? d : dirs[sIn].clone().add(dirs[sOut]).normalize();
    return section.pts.map((p) => { const off = offset(s0, p); return path[i % n].clone().add(off).addScaledVector(d, -off.dot(plane) / d.dot(plane)); });
  };
  const rings = Array.from({ length: n }, (_, i) => ring(i));
  // Normal of corner k of face f in segment s: halfway between round and flat
  const normal = (s, f, k) => {
    const round = offset(s, [section.pts[k][0] - section.axis[0], section.pts[k][1] - section.axis[1]]).normalize();
    const p = section.pts[f], q = section.pts[(f + 1) % m];
    const flat = offset(s, [(p[0] + q[0]) / 2 - section.axis[0], (p[1] + q[1]) / 2 - section.axis[1]]).normalize();
    return round.multiplyScalar(0.75).addScaledVector(flat, 0.25).normalize();
  };
  const geos = Array.from({ length: segs }, (_, s) => {
    const pos = [], uv = [], nor = [], idx = [];
    for (let f = 0; f < m; f++) {
      const base = pos.length / 3;
      for (const [end, k] of [[0, f], [0, (f + 1) % m], [1, (f + 1) % m], [1, f]]) {
        pos.push(...rings[(s + end) % n][k].toArray()); uv.push(...color);
        const other = end ? s + 1 : s - 1, o = closed ? (other + segs) % segs : other;
        const nn = normal(s, f, k);
        if (o >= 0 && o < segs && dirs[o].dot(dirs[s]) > 0.71) nn.add(normal(o, f, k)).normalize();
        nor.push(...nn.toArray());
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return geometry(pos, uv, idx, nor);
  });
  geos.caps = [0, n - 1].map((i) => geometry(rings[i].flatMap((v) => v.toArray()), [...color, ...color, ...color], i === 0 ? [0, 2, 1] : [0, 1, 2]));
  return geos;
}

// A quad from four corners in order, its two triangles split along the first corner's diagonal
function quad(corners, uvs) {
  return geometry(corners.flatMap((v) => v.toArray()), uvs.flat(), [0, 1, 2, 0, 2, 3]);
}

// A right angle or so as `pieces` straight pieces, the turn shared evenly between the corners
function bend(a, b, c, d, pieces) {
  const u = b.clone().sub(a).normalize(), w = c.clone().sub(b).normalize();
  const p0 = b.clone().addScaledVector(u, -d), p1 = b.clone().addScaledVector(w, d);
  if (pieces === 1) return [p0, p1];
  const turn = u.angleTo(w), axis = u.clone().cross(w).normalize();
  const first = u.clone().applyAxisAngle(axis, turn / 3);
  return [p0, p0.clone().addScaledVector(first, (d * Math.cos(turn / 2)) / Math.cos(turn / 6)), p1];
}

// A caster wheel: a tread of `sides` round an axle along X, a corner at the bottom, and two flat faces. The radius keeps
// the detailed wheel's average width.
function wheel(sides, x, z) {
  const R = (wheelR * 12 * Math.sin(Math.PI / 12)) / (sides * Math.sin(Math.PI / sides));
  const corner = (k) => { const a = ((k + 0.25) / sides) * Math.PI * 2; return [-Math.cos(a), Math.sin(a)]; };   // [y, z], a quarter turn of a side off, so it is as tall as long
  const low = R * Math.max(...Array.from({ length: sides }, (_, k) => -corner(k)[0]));   // the lowest corner stands on the ground
  const pos = [], uv = [], nor = [], idx = [];
  for (let k = 0; k <= sides; k++) for (const e of [-1, 1]) {
    const [cy, cz] = corner(k);
    pos.push(x + e * wheelH, low + R * cy, z + R * cz); nor.push(0, cy, cz); uv.push(...solidUV("tread"));
  }
  for (let k = 0; k < sides; k++) { const A = 2 * k; idx.push(A, A + 3, A + 1, A, A + 2, A + 3); }
  const parts = [geometry(pos, uv, idx, nor)];
  for (const e of [-1, 1]) {
    const fp = [], fu = [], fn = [], fi = [];
    for (let k = 0; k < sides; k++) {
      const [cy, cz] = corner(k);
      fp.push(x + e * wheelH, low + R * cy, z + R * cz); fn.push(e, 0, 0);
      fu.push(...uvPx(WHEEL[0] - e * cz * WHEEL[2], WHEEL[1] + cy * WHEEL[2]));
    }
    for (let k = 1; k < sides - 1; k++) e > 0 ? fi.push(0, k + 1, k) : fi.push(0, k, k + 1);
    parts.push(geometry(fp, fu, fi, fn));
  }
  // Wind every face to agree with its normal
  for (const g of parts) {
    const P = g.attributes.position, N = g.attributes.normal, ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => new THREE.Vector3().fromBufferAttribute(P, ix[i + q]));
      const face = b.sub(a).cross(c.sub(a));
      if (face.dot(new THREE.Vector3().fromBufferAttribute(N, ix[i])) < 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    }
  }
  return merge(parts);
}

// ---------- The cart ----------

export default function make(step) {
  const set = step === "under" ? UNDER : SETTINGS;
  const texture = paint();
  const solid = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.55, roughness: 0.4, name: "steel, hard plastic, rubber" });
  // Double-sided: the wire panels, and the thin flat parts (their patches in the texture are solid)
  const sheet = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.45, roughness: 0.4, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, name: "wire panels" });
  const group = new THREE.Group();
  group.name = "shopping cart";
  const add = (name, geos, material = solid) => group.add(Object.assign(new THREE.Mesh(merge([].concat(geos)), material), { name }));

  const frameUV = solidUV("frame"), tube = tri(1.2 * t / 2, 195);

  // Side tubes, each running on into its corner bumper, so the two share a mitred ring
  for (const [hand, k] of [["left", -1], ["right", 1]]) {
    const front = V(k * xF, runY, zFS), back = V(k * xB, runY, zBS), top = upAt(handleY - 8);
    top.x *= k;
    const path = [V(k * xF, runY, zTip), front, ...bend(front, back, top, 36, set.bendPieces), top];
    const run = sweep(path, tube, Y, frameUV);
    add(`side tube ${hand}`, run.slice(1));
    const cap = run.caps[0], bumper = [run[0], cap];
    for (const g of bumper) for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setXY(i, ...solidUV("bumper"));
    add(`corner bumper ${hand}`, bumper);
  }
  add("base front", sweep([V(-xF, runY, zFS), V(xF, runY, zFS)], tube, Y, frameUV));
  const bar = sweep([V(-handleEnd, handleY, handleZ), V(handleEnd, handleY, handleZ)], tri(1.2 * t / 2, 0), Y, frameUV);
  add("handle bar", [...bar, ...bar.caps]);
  const gripEnd = handleEnd - t;
  const grip = sweep([V(-gripEnd, handleY, handleZ), V(gripEnd, handleY, handleZ)], tri(18, 0, 1.5), Y, solidUV("grip"));
  add("handle grip", grip);   // no end caps: the handle bar runs through and fills each end

  // The rim: one closed three-sided loop; its back side is the gate's top wire
  const wireTri = tri(4.8, 60);
  const rim = sweep([V(xb, yR, zb1), V(xf, yR, zf1), V(-xf, yR, zf1), V(-xb, yR, zb1)], wireTri, Y, frameUV, { closed: true });
  add("rim wire", rim.slice(0, 3));
  add("gate top wire", rim[3]);
  add("back gate", sweep([V(-xg, rodY, zb1), V(-xg, yGb, zb1), V(xg, yGb, zb1), V(xg, rodY, zb1)], tri(5, 0), Z, frameUV));
  add("hinge rod", sweep([V(-rodX, rodY, rodZ), V(rodX, rodY, rodZ)], wireTri, Y, frameUV));

  // Wire panels
  const map = (at, a, b) => uvPx(at[0] + a * PXMM, at[1] + b * PXMM);
  add("basket sides", [-1, 1].map((sx) => {
    const zs = [zb1 - edge, zf1 + edge];
    const c = [[zs[0], floorY(zs[0])], [zs[1], floorY(zs[1])], [zs[1], yR], [zs[0], yR]];
    return quad(c.map(([z, y]) => V(sx * sideX(z), y, z)), c.map(([z, y]) => map(SIDE, z - zs[0], y - floorB)));
  }), sheet);
  add("basket floor", quad(
    [V(-xb, floorB, zb1), V(-xf, floorF, zf1), V(xf, floorF, zf1), V(xb, floorB, zb1)],
    [[-xb, zb1], [-xf, zf1], [xf, zf1], [xb, zb1]].map(([x, z]) => map(FLOOR, z - zb1, x + xb))), sheet);
  {
    const w = xf + edge;
    const c = [[-w, floorF], [w, floorF], [w, yR], [-w, yR]];
    add("basket front", quad(c.map(([x, y]) => V(x, y, zf1)), c.map(([x, y]) => map(FRONT, x + w, y - floorF))), sheet);
  }
  {
    const w = xb + edge;
    const c = [[-w, yGb - edge], [w, yGb - edge], [w, yR], [-w, yR]];
    add("back gate panel", quad(c.map(([x, y]) => V(x, y, zb1)), c.map(([x, y]) => map(GATE, x + w, y - yGb + edge))), sheet);
  }

  // Brackets: flat straps from the uprights to the basket's back corners, twisted a little so they never vanish edge-on
  add("basket brackets", [-1, 1].flatMap((sx) => [yR - rimW, floorB + 20].map((y) => {
    const u = upAt(y), half = t / 2;
    return quad(
      [V(sx * u.x, y - half, u.z + 2), V(sx * xb, y - half, zb1 + 2), V(sx * xb, y + half, zb1 - 2), V(sx * u.x, y + half, u.z - 2)],
      Array(4).fill(solidUV("strap")));
  })), sheet);

  // The child seat, folded up against the gate: one sheet, leaning by its own thickness
  const zh = zb1 + rimW / 2 + 1, sw = flapW / 2;
  add("child seat", quad([V(-sw, hingeY, zh + 12), V(sw, hingeY, zh + 12), V(sw, hingeY + flapD, zh), V(-sw, hingeY + flapD, zh)], Array(4).fill(solidUV("seat"))), sheet);

  // The ad panel: its two faces
  {
    const w = 135.25 / 2, y1 = handleY + t / 2, y0 = y1 - 74.21, zF = handleZ - 12.94, [u0, v0, u1, v1] = AD;
    add("ad panel", [[zF - 8, -1], [zF, 1]].map(([z, face]) => quad(
      [V(-face * w, y0, z), V(face * w, y0, z), V(face * w, y1, z), V(-face * w, y1, z)],
      [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])), sheet);
  }

  // Casters: a wheel, and a fork of one top plate and two legs. The plate is twisted so it shows from the side and front,
  // and its diagonal stays under the tube.
  for (const [end, stem, axle, x] of [["front", zFS, zFW, xF], ["rear", zBS, zBS, xB]]) for (const [hand, sx] of [["left", -1], ["right", 1]]) {
    const cx = sx * x, high = runY - 0.75 * 1.2 * t / 2 + 0.5, low = high - (end === "front" ? 8 : 5);
    add(`caster wheel ${end} ${hand}`, wheel(set.wheelSides, cx, axle));
    const corner = (q, f) => V(cx + q * legTopX, q * f < 0 ? high : low, stem + f * plateHalfL);   // q: side, f: front or back
    const fuv = Array(4).fill(frameUV);
    const zMid = (stem + axle) / 2, zHalf = (Math.abs(stem - axle) + t) / 2;
    const legs = [-1, 1].map((q) => {
      const a = corner(q, -1), b = corner(q, 1);
      const topY = (z) => a.y + ((b.y - a.y) * (z - a.z)) / (b.z - a.z);
      const z0 = zMid - zHalf, z1 = zMid + zHalf;
      // each leg's two edges are 5 mm apart across, so it shows from the front as thick as the detailed leg
      return quad([V(cx + q * (wheelH + 1), legBottomY, z0), V(cx + q * (wheelH + 6), legBottomY, z1), V(cx + q * legTopX, topY(z1), z1), V(cx + q * (legTopX - 4.5), topY(z0), z0)], fuv);
    });
    add(`caster fork ${end} ${hand}`, [quad([corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], fuv), ...legs], sheet);
  }

  for (const o of group.children) o.geometry.translate(0, 0, SHIFT * 0.001);
  return group;
}
