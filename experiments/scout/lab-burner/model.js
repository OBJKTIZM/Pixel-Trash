// Lab burner, as found: a Bunsen-type burner with a cast-iron foot, a brass collar and tube,
// and a perished stub of orange hose still on its inlet. Built in millimetres, returned in metres.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const S = 512;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- texture regions: [x, y, w, h] in pixels ----
const R = {
  foot: [0, 0, 512, 176],
  collar: [0, 176, 384, 96],
  under: [384, 176, 128, 128],
  tube: [0, 272, 128, 240],
  hose: [128, 272, 128, 240],
  inlet: [256, 272, 128, 96],
  dark: [256, 368, 128, 144],
  rubberEnd: [384, 304, 128, 64],
};
const uvIn = (reg, u, v) => {
  const [x, y, w, h] = R[reg];
  const px = x + 1 + u * (w - 2), py = y + 1 + (1 - v) * (h - 2);
  return [px / S, 1 - py / S];
};

// ---- shape ----
// foot profile [radius, height], one swelling casting up into the collar
const FOOT = [[38.5, 0], [42.5, 2.6], [41.6, 8.4], [32, 13], [20, 20.5], [14, 33]];
const FOOT_LEN = FOOT.reduce((a, p, i) => (i ? [...a, a[i - 1] + Math.hypot(p[0] - FOOT[i - 1][0], p[1] - FOOT[i - 1][1])] : [0]), []);
const COLLAR = [[14, 33], [14, 51], [6, 55.5]];
const COLLAR_V = [0, 0.74, 1];
// tube rings: [height, radius, lean in x, texture v]
const TUBE = [[52.5, 6.5, 0, 0], [103, 6.5, 0.5, 0.52], [142.5, 6.5, 2.6, 0.89], [144.5, 7.6, 2.8, 0.91], [150, 7.6, 3.2, 0.97], [149.6, 5.2, 3.2, 1]];
const HOSE = [[-43, 15, 0], [-57, 13.6, 0.3], [-72, 8.8, 2.5], [-88, 6.4, 8], [-104, 6.4, 16], [-117, 6.4, 27]].map(p => V(...p));
const CHIP_A = 30 * DEG; // where a lump is broken out of the foot's rim

function geometry() {
  const pos = [], uv = [], parts = []; // parts: [first vertex, crease angle]
  const part = angle => parts.push([pos.length / 3, angle]);
  part(40);
  // add a triangle, wound so that its normal agrees with `out`
  function tri(a, b, c, ta, tb, tc, out) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(out) < 0) { [b, c] = [c, b]; [tb, tc] = [tc, tb]; }
    for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) { pos.push(p.x, p.y, p.z); uv.push(t[0], t[1]); }
  }
  const quad = (p, t, out) => { tri(p[0], p[1], p[2], t[0], t[1], t[2], out); tri(p[0], p[2], p[3], t[0], t[2], t[3], out); };
  const polar = (r, y, a) => V(r * Math.cos(a), y, r * Math.sin(a));
  const radial = a => V(Math.cos(a), 0, Math.sin(a));
  const uOf = (i, n) => i / n; // seam at the back
  const aOf = (i, n) => -Math.PI / 2 + (i / n) * TAU;

  // --- foot ---
  const N = 12;
  const footPt = (k, i) => {
    let [r, y] = FOOT[k];
    const a = aOf(i, N);
    const chip = Math.abs(Math.atan2(Math.sin(a - CHIP_A), Math.cos(a - CHIP_A))) < 1 * DEG;
    if (chip) {
      if (k === 0) r = 32;
      if (k === 1) { r = 30.5; y = 5; }
      if (k === 2) { r = 32; y = 11.5; }
    }
    return polar(r, y, a);
  };
  const L = FOOT_LEN[FOOT.length - 1];
  for (let k = 0; k < FOOT.length - 1; k++) {
    const [r0, y0] = FOOT[k], [r1, y1] = FOOT[k + 1];
    for (let i = 0; i < N; i++) {
      const am = aOf(i + 0.5, N);
      const out = radial(am).multiplyScalar(y1 - y0).add(V(0, r0 - r1, 0));
      quad([footPt(k, i), footPt(k, i + 1), footPt(k + 1, i + 1), footPt(k + 1, i)],
        [uvIn("foot", uOf(i, N), FOOT_LEN[k] / L), uvIn("foot", uOf(i + 1, N), FOOT_LEN[k] / L),
         uvIn("foot", uOf(i + 1, N), FOOT_LEN[k + 1] / L), uvIn("foot", uOf(i, N), FOOT_LEN[k + 1] / L)], out);
    }
  }
  // underside
  const underUv = p => uvIn("under", 0.5 + p.x / 90, 0.5 + p.z / 90);
  for (let i = 1; i < N - 1; i++) {
    const a = footPt(0, 0), b = footPt(0, i), c = footPt(0, i + 1);
    tri(a, b, c, underUv(a), underUv(b), underUv(c), V(0, -1, 0));
  }

  // --- collar, with the air hole cut in the front ---
  const holeSegs = []; // the two segments either side of +Z
  for (let i = 0; i < N; i++) {
    const am = aOf(i + 0.5, N);
    if (Math.abs(Math.atan2(Math.sin(am - 90 * DEG), Math.cos(am - 90 * DEG))) < 16 * DEG) holeSegs.push(i);
  }
  const cUv = (a, v) => uvIn("collar", (a + Math.PI / 2) / TAU, v);
  for (let k = 0; k < 2; k++) {
    const [r0, y0] = COLLAR[k], [r1, y1] = COLLAR[k + 1];
    for (let i = 0; i < N; i++) {
      if (k === 0 && holeSegs.includes(i)) continue;
      const a0 = aOf(i, N), a1 = aOf(i + 1, N);
      const out = radial(aOf(i + 0.5, N)).multiplyScalar(y1 - y0).add(V(0, r0 - r1, 0));
      quad([polar(r0, y0, a0), polar(r0, y0, a1), polar(r1, y1, a1), polar(r1, y1, a0)],
        [cUv(a0, COLLAR_V[k]), cUv(a1, COLLAR_V[k]), cUv(a1, COLLAR_V[k + 1]), cUv(a0, COLLAR_V[k + 1])], out);
    }
  }
  {
    const aL = 120 * DEG, aM = 90 * DEG, aRt = 60 * DEG;
    const zOn = x => 14 - Math.abs(x) * Math.tan(15 * DEG); // on the two front facets
    const hv = (x, y) => V(x, y, zOn(x));
    // outer and inner loops, same order: bottom, lower right, upper right, top, upper left, lower left
    const outer = [polar(14, 33, aM), polar(14, 33, aRt), polar(14, 51, aRt), polar(14, 51, aM), polar(14, 51, aL), polar(14, 33, aL)];
    const hole = [hv(0, 37.2), hv(4.7, 40), hv(4.7, 45.6), hv(0, 48.4), hv(-4.7, 45.6), hv(-4.7, 40)];
    const tOf = p => cUv(Math.atan2(p.z, p.x), (p.y - 33) / 18 * COLLAR_V[1]);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      quad([outer[i], outer[j], hole[j], hole[i]], [tOf(outer[i]), tOf(outer[j]), tOf(hole[j]), tOf(hole[i])], V(0, 0, 1));
    }
    const back = hole.map(p => V(p.x * 0.8, 42.8 + (p.y - 42.8) * 0.8, p.z - 4.5));
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      const mid = hole[i].clone().add(hole[j]).multiplyScalar(0.5);
      const inward = V(-mid.x, 42.8 - mid.y, 0);
      quad([hole[i], hole[j], back[j], back[i]],
        [uvIn("dark", i / 6, 1), uvIn("dark", (i + 1) / 6, 1), uvIn("dark", (i + 1) / 6, 0.55), uvIn("dark", i / 6, 0.55)], inward);
    }
    for (let i = 1; i < 5; i++)
      tri(back[0], back[i], back[i + 1], uvIn("dark", 0.5, 0.2), uvIn("dark", 0.7, 0.4), uvIn("dark", 0.3, 0.4), V(0, 0, 1));
  }

  // --- burner tube ---
  part(50);
  const M = 8;
  const tubePt = (k, i) => {
    const [y, r, lean] = TUBE[k];
    const a = aOf(i, M);
    let rr = r;
    if (k === 1 && i === 3) rr = r - 1.8; // a knock in one side
    return polar(rr, y, a).add(V(lean, 0, 0));
  };
  for (let k = 0; k < TUBE.length - 1; k++) {
    for (let i = 0; i < M; i++) {
      const am = aOf(i + 0.5, M);
      const out = k === 4 ? V(0, 1, 0) : k === 2 ? radial(am).add(V(0, -0.5, 0)) : radial(am);
      quad([tubePt(k, i), tubePt(k, i + 1), tubePt(k + 1, i + 1), tubePt(k + 1, i)],
        [uvIn("tube", i / M, TUBE[k][3]), uvIn("tube", (i + 1) / M, TUBE[k][3]),
         uvIn("tube", (i + 1) / M, TUBE[k + 1][3]), uvIn("tube", i / M, TUBE[k + 1][3])], out);
    }
  }
  {
    const k = TUBE.length - 1, tip = V(TUBE[k][2], 139, 0);
    for (let i = 0; i < M; i++)
      tri(tubePt(k, i), tubePt(k, i + 1), tip, uvIn("dark", i / M, 0.5), uvIn("dark", (i + 1) / M, 0.5), uvIn("dark", (i + 0.5) / M, 0.05),
        radial(aOf(i + 0.5, M)).negate().add(V(0, 0.6, 0)));
  }

  // --- inlet: a swelling out of the foot's side, necked, then the barb under the hose ---
  part(40);
  const H = 6;
  const ring = (c, t, r, i) => {
    const side = t.clone().cross(V(0, 1, 0)).normalize();
    const up = side.clone().cross(t).normalize();
    const f = (i / H) * TAU;
    return c.clone().addScaledVector(side, Math.cos(f) * r).addScaledVector(up, Math.sin(f) * r);
  };
  {
    const t = V(-1, 0, 0);
    const rings = [[-22, 9.6, 0], [-37.5, 5.6, 0.66], [-44.5, 8, 1]];
    for (let k = 0; k < 2; k++) for (let i = 0; i < H; i++) {
      const [x0, r0, v0] = rings[k], [x1, r1, v1] = rings[k + 1];
      const p = [ring(V(x0, 15, 0), t, r0, i), ring(V(x0, 15, 0), t, r0, i + 1), ring(V(x1, 15, 0), t, r1, i + 1), ring(V(x1, 15, 0), t, r1, i)];
      const out = p[0].clone().add(p[1]).multiplyScalar(0.5).sub(V(x0, 15, 0));
      quad(p, [uvIn("inlet", i / H, v0), uvIn("inlet", (i + 1) / H, v0), uvIn("inlet", (i + 1) / H, v1), uvIn("inlet", i / H, v1)], out);
    }
  }

  // --- hose stub, split at its free end ---
  part(68);
  const n = HOSE.length;
  const tang = HOSE.map((p, k) => HOSE[Math.min(k + 1, n - 1)].clone().sub(HOSE[Math.max(k - 1, 0)]).normalize());
  const radii = [7.6, 7.2, 7.1, 7.2, 7.2, 7.4];
  const jag = [0.5, -1, -15, 1.5, -1.5, 2.5]; // vertex 2 is the split
  const hosePt = (k, i) => {
    const p = ring(HOSE[k], tang[k], radii[k], i);
    if (k === n - 1) {
      const j = i % H;
      p.addScaledVector(tang[k], jag[j]);
      if (j === 1 || j === 3) p.add(ring(HOSE[k], tang[k], 1.7, i).sub(HOSE[k]));
    }
    p.y = Math.max(p.y, 0.1);
    return p;
  };
  for (let k = 0; k < n - 1; k++) for (let i = 0; i < H; i++) {
    const p = [hosePt(k, i), hosePt(k, i + 1), hosePt(k + 1, i + 1), hosePt(k + 1, i)];
    const out = p[0].clone().add(p[1]).add(p[2]).add(p[3]).multiplyScalar(0.25).sub(HOSE[k].clone().add(HOSE[k + 1]).multiplyScalar(0.5));
    const v0 = k / (n - 1), v1 = (k + 1) / (n - 1);
    quad(p, [uvIn("hose", i / H, v0), uvIn("hose", (i + 1) / H, v0), uvIn("hose", (i + 1) / H, v1), uvIn("hose", i / H, v1)], out);
  }
  part(30);
  {
    const end = HOSE[n - 1], t = tang[n - 1];
    const inner = i => {
      const o = hosePt(n - 1, i);
      const c = end.clone().addScaledVector(t, o.clone().sub(end).dot(t));
      return c.lerp(o, 0.62);
    };
    const deep = end.clone().addScaledVector(t, -19);
    for (let i = 0; i < H; i++) {
      quad([hosePt(n - 1, i), hosePt(n - 1, i + 1), inner(i + 1), inner(i)],
        [uvIn("rubberEnd", i / H, 1), uvIn("rubberEnd", (i + 1) / H, 1), uvIn("rubberEnd", (i + 1) / H, 0), uvIn("rubberEnd", i / H, 0)], t);
      const mid = inner(i).add(inner(i + 1)).multiplyScalar(0.5).sub(end);
      mid.addScaledVector(t, -mid.dot(t));
      tri(inner(i), inner(i + 1), deep, uvIn("dark", i / H, 0.95), uvIn("dark", (i + 1) / H, 0.95), uvIn("dark", (i + 0.5) / H, 0.3),
        mid.normalize().negate().addScaledVector(t, 0.5));
    }
  }

  // normals are made while still in mm: toCreasedNormals hashes positions coarsely
  return mergeGeometries(parts.map(([first, angle], i) => {
    const last = i + 1 < parts.length ? parts[i + 1][0] : pos.length / 3;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos.slice(first * 3, last * 3), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv.slice(first * 2, last * 2), 2));
    return toCreasedNormals(g, angle * DEG);
  }));
}

// ---- paint ----
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = t => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const fx = sm(x - X), fy = sm(y - Y), fz = sm(z - Z);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(X, Y, Z), hash(X + 1, Y, Z), fx), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), fx), fy),
    l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), fx), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), fx), fy), fz);
}
// noise of size `s` mm at a point, three octaves, about 0..1
const fbm = (p, s, o = 0) => {
  const x = p[0] / s + o, y = p[1] / s + o * 1.7, z = p[2] / s + o * 2.3;
  return 0.57 * noise(x, y, z) + 0.29 * noise(x * 2.1, y * 2.1, z * 2.1) + 0.14 * noise(x * 4.4, y * 4.4, z * 4.4);
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => sm(clamp((v - a) / (b - a)));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// rust: dull browns, umber heart, orange only as broken flecks
function rust(p) {
  let c = mix([66, 36, 22], [126, 68, 32], step(0.34, 0.68, fbm(p, 4.5, 11)));
  c = mix(c, [42, 26, 20], step(0.55, 0.75, fbm(p, 2.4, 23)));
  c = mix(c, [176, 98, 40], step(0.62, 0.74, fbm(p, 1.5, 31)) * 0.85);
  return c;
}
function paintedRust(c, p, amount) {
  // amount: how likely rust is here. Ragged chip, pale lifted edge, orange halo, dark heart.
  const f = fbm(p, 8, 5) * 0.65 + fbm(p, 2.6, 9) * 0.35 + amount;
  if (f > 0.83) return rust(p);
  if (f > 0.805) return mix(rust(p), [150, 84, 38], 0.6);
  if (f > 0.78) return mix(c, [150, 152, 144], 0.7); // lifted edge of the paint
  if (f > 0.68) return mix(c, [118, 80, 48], (f - 0.68) * 3.2 * step(0.45, 0.6, fbm(p, 1.6, 41)));
  return c;
}
function ironPaint(p, ny) {
  // old blue-grey enamel on cast iron
  let c = mix([48, 62, 70], [88, 104, 108], clamp(p[1] / 30));
  c = mix(c, [112, 122, 118], step(0.48, 0.72, fbm(p, 17, 2)) * 0.6);
  c = mix(c, [34, 40, 42], step(0.5, 0.74, fbm(p, 11, 3)) * 0.55);
  let amt = 0.11 + 0.11 * step(0.46, 0.66, fbm(p, 21, 64));
  amt += 0.34 * step(12, 4, p[1]); // the rim
  amt += 0.2 * step(27, 33, p[1]); // the joint with the collar
  amt += 0.24 * step(15, 6, Math.hypot(p[0] + 30, (p[1] - 15) * 1.2, p[2])); // round the inlet
  const a = Math.atan2(p[2], p[0]);
  amt += 0.5 * step(17, 5, Math.abs(a - CHIP_A) / DEG) * step(14, 9, p[1]);
  c = paintedRust(c, p, amt);
  c = mix(c, [158, 148, 126], clamp(ny) * step(0.4, 0.72, fbm(p, 9, 13)) * 0.5); // dust
  c = mix(c, [30, 24, 18], step(5, 0, p[1]) * 0.45);
  return c;
}
function brass(p, o = {}) {
  let c = mix([106, 78, 40], [158, 122, 58], step(0.32, 0.7, fbm(p, 9, 4)));
  c = mix(c, [78, 54, 32], step(0.5, 0.72, fbm(p, 5, 8)) * 0.8);
  c = mix(c, [212, 176, 96], step(0.6, 0.76, fbm(p, 7, 15)) * (o.rub ?? 0.5)); // rubbed by hands
  const g = step(0.66, 0.9, fbm(p, 6, 6) * 0.65 + fbm(p, 2, 18) * 0.35 + (o.green ?? 0));
  if (g > 0) {
    const gc = mix([66, 112, 84], [124, 160, 128], step(0.4, 0.68, fbm(p, 1.7, 19)));
    c = mix(c, gc, g * 0.95);
  }
  c = mix(c, [46, 34, 24], step(0.66, 0.8, fbm(p, 2.2, 27)) * 0.6); // tarnish freckles
  return c;
}

function paint(ctx) {
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const fill = (reg, f) => {
    const [x0, y0, w, h] = R[reg];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const u = clamp((x - x0 - 1) / (w - 2)), v = clamp(1 - (y - y0 - 1) / (h - 2));
      const c = f(u, v);
      const grain = (hash(x, y, 1) - 0.5) * 22 + (hash(x >> 1, y >> 1, 2) - 0.5) * 16;
      const i = (y * S + x) * 4;
      d[i] = c[0] + grain; d[i + 1] = c[1] + grain; d[i + 2] = c[2] + grain; d[i + 3] = 255;
    }
  };
  const angle = u => -Math.PI / 2 + u * TAU;
  const at = (r, y, u) => [r * Math.cos(angle(u)), y, r * Math.sin(angle(u))];

  fill("foot", (u, v) => {
    const L = FOOT_LEN[FOOT.length - 1], s = v * L;
    let k = 0;
    while (k < FOOT.length - 2 && FOOT_LEN[k + 1] < s) k++;
    const t = (s - FOOT_LEN[k]) / (FOOT_LEN[k + 1] - FOOT_LEN[k]);
    const r = FOOT[k][0] + (FOOT[k + 1][0] - FOOT[k][0]) * t, y = FOOT[k][1] + (FOOT[k + 1][1] - FOOT[k][1]) * t;
    const p = at(r, y, u);
    let c = ironPaint(p, [0, 0.1, 0.9, 0.85, 0.6][k]);
    // worn edges: the rim and the step above it, rubbed to bare metal and rust, broken
    const edge = Math.min(Math.abs(s - FOOT_LEN[1]), Math.abs(s - FOOT_LEN[2]));
    if (edge < 0.6 + 2.2 * fbm(p, 3, 51) && fbm(p, 6, 52) > 0.4)
      c = fbm(p, 2, 53) > 0.52 ? mix([134, 124, 112], [92, 84, 76], fbm(p, 1.2, 54)) : rust(p);
    return c;
  });
  fill("under", (u, v) => {
    const p = [(u - 0.5) * 90, 0, (v - 0.5) * 90], r = Math.hypot(p[0], p[2]);
    let c = mix([52, 44, 38], rust(p), step(0.42, 0.62, fbm(p, 10, 61) + 0.2 * step(26, 40, r)));
    if (r < 24) c = mix(c, [26, 22, 20], 0.55);
    return c;
  });
  fill("collar", (u, v) => {
    const top = v > COLLAR_V[1];
    const t = top ? (v - COLLAR_V[1]) / (1 - COLLAR_V[1]) : v / COLLAR_V[1];
    const p = top ? at(14 - 8 * t, 51 + 4.5 * t, u) : at(14, 33 + 18 * t, u);
    const joint = Math.max(step(39, 33, p[1]), step(47.5, 51, p[1]) * (top ? 0.6 : 1));
    let c = brass(p, { green: joint * 0.24, rub: top ? 0.2 : 0.85 });
    // knurled bands on the sleeve, top and bottom
    if (!top && (t < 0.17 || t > 0.83)) {
      const k = (u * 64) % 1;
      c = mix(c, k < 0.5 ? [30, 22, 14] : [196, 166, 100], k < 0.5 ? 0.55 : 0.28);
    }
    if (!top && (Math.abs(t - 0.19) < 0.022 || Math.abs(t - 0.81) < 0.022)) c = mix(c, [36, 28, 16], 0.75);
    if (!top && (t < 0.035 || t > 0.965)) c = mix(c, [224, 190, 112], step(0.42, 0.6, fbm(p, 4, 33)));
    if (top) c = mix(c, [146, 138, 114], step(0.45, 0.7, fbm(p, 5, 14)) * 0.55);
    // the air hole's rim: grime round it, a worn bright lower lip
    const hx = p[0] / 4.7, hy = (p[1] - 42.8) / 5.6;
    const q = Math.max(Math.abs(hy) + Math.abs(hx) * 0.5, Math.abs(hx));
    if (p[2] > 0 && !top && q < 1.5) c = mix(c, hy < -0.4 && q < 1.22 ? [206, 176, 108] : [34, 30, 18], hy < -0.4 && q < 1.22 ? 0.5 : step(1.5, 1.05, q) * 0.8);
    return c;
  });
  fill("tube", (u, v) => {
    let k = 0;
    while (k < TUBE.length - 2 && TUBE[k + 1][3] < v) k++;
    const t = clamp((v - TUBE[k][3]) / (TUBE[k + 1][3] - TUBE[k][3]));
    const y = TUBE[k][0] + (TUBE[k + 1][0] - TUBE[k][0]) * t;
    const p = at(6.5, y, u);
    let c = brass(p, { green: 0.38 * step(100, 60, y), rub: 0.7 * step(72, 94, y) });
    // scorch: straw, brown, purple, blue, then soot at the mouth
    const h = y + (fbm(p, 6, 71) - 0.5) * 22;
    c = mix(c, [176, 132, 52], step(98, 108, h) * step(120, 108, h) * 0.6);
    c = mix(c, [100, 58, 38], step(108, 118, h) * 0.9);
    c = mix(c, [78, 50, 70], step(118, 125, h) * 0.85);
    c = mix(c, [56, 70, 104], step(125, 133, h) * 0.9);
    c = mix(c, [104, 70, 40], step(0.52, 0.7, fbm(p, 4, 75)) * step(112, 120, h) * 0.6); // brown crust breaking up the colours
    c = mix(c, [78, 100, 134], step(0.55, 0.72, fbm(p, 3, 72)) * step(128, 136, h) * 0.8);
    c = mix(c, [34, 28, 30], step(138, 147, h + (fbm(p, 2.5, 73) - 0.5) * 16) * 0.82);
    if (v > 0.91 && v < 0.985) c = mix(c, [70, 52, 40], 0.5);
    if (Math.abs(y - 144.8) < 1.1 || v > 0.985) c = mix(c, [190, 160, 104], step(0.42, 0.58, fbm(p, 2.5, 74))); // worn lip
    if (y < 57.5) c = mix(c, [38, 48, 30], 0.6);
    return c;
  });
  fill("inlet", (u, v) => {
    const x = v < 0.66 ? -22 - (v / 0.66) * 15.5 : -37.5 - ((v - 0.66) / 0.34) * 7;
    const p = [x, 15 + 7 * Math.sin(u * TAU), 7 * Math.cos(u * TAU)];
    if (v < 0.42) return ironPaint(p, Math.sin(u * TAU)); // the boss is part of the casting
    let c = brass(p, { green: 0.22 * step(0.7, 0.42, v) + 0.16 * step(0.86, 1, v), rub: 0.3 });
    if (v < 0.48) c = mix(c, [32, 24, 16], 0.6);
    return c;
  });
  fill("hose", (u, v) => {
    const s = v * 80, a = u * TAU;
    const p = [s, 6.5 * Math.sin(a), 6.5 * Math.cos(a)];
    const up = Math.sin(a);
    let c = mix([150, 76, 42], [184, 104, 56], step(0.35, 0.68, fbm(p, 9, 81)));
    c = mix(c, [172, 146, 126], clamp(up * 0.8 + 0.3) * step(0.36, 0.7, fbm(p, 7, 82)) * 0.75); // grey perished bloom on top
    c = mix(c, [128, 66, 38], step(0.5, 0.72, fbm(p, 4.5, 83)) * 0.6);
    c = mix(c, [78, 56, 40], clamp(-up * 1.2 + 0.25) * step(0.3, 0.62, fbm(p, 5, 84)) * 0.9); // grime under
    c = mix(c, [72, 52, 34], step(9, 2, s) * 0.65);
    // short crazing cracks around the hose, thickest at the bend and the free end
    const where = 0.012 + 0.03 * Math.max(step(30, 8, Math.abs(s - 24)), step(55, 75, s));
    const n1 = noise(s / 1.6 + (fbm(p, 3, 85) - 0.5) * 2.4, p[1] / 5, p[2] / 5);
    if (Math.abs(n1 - 0.5) < where * 1.7 && fbm(p, 4, 86) > 0.44) c = mix(c, [58, 30, 18], 0.85);
    return c;
  });
  fill("rubberEnd", (u, v) => {
    const p = [u * 40, v * 5, 0];
    return mix([188, 108, 60], [92, 50, 30], step(0.38, 0.66, fbm(p, 3, 91)));
  });
  fill("dark", (u, v) => mix([10, 8, 7], [58, 40, 26], step(0.4, 1, v) * fbm([u * 40, v * 12, 0], 3, 95)));
  ctx.putImageData(img, 0, 0);

  // ---- strokes on top: runs, scratches, cracks, specks, the label ----
  const clip = (reg, f) => {
    const [x, y, w, h] = R[reg];
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); f(x, y, w, h); ctx.restore();
  };
  const line = (pts, width, style) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  };
  // a run: wider at the top, fading out
  const run = (x, y, len, w, rgb) => {
    let px = x, py = y;
    const n = 7;
    for (let i = 1; i <= n; i++) {
      const nx = px + (rnd() - 0.5) * 1.4, ny = y + (len * i) / n;
      line([[px, py], [nx, ny]], w * (1 - i / (n + 2)), `rgba(${rgb},${0.78 * (1 - i / (n + 1))})`);
      px = nx; py = ny;
    }
  };
  const scratches = (reg, n, rgbs, lenA, lenB, lowBias, tilt = 0) => clip(reg, (x, y, w, h) => {
    for (let i = 0; i < n; i++) {
      const sx = x + rnd() * w, sy = y + (lowBias ? 1 - rnd() * rnd() : rnd()) * h;
      const a = tilt + (rnd() - 0.5) * 1.3, l = lenA + rnd() * (lenB - lenA);
      line([[sx, sy], [sx + Math.cos(a) * l, sy + Math.sin(a) * l]], 0.6 + rnd() * 0.7, `rgba(${rgbs[(rnd() * rgbs.length) | 0]},${0.35 + rnd() * 0.45})`);
    }
  });
  const specks = (reg, n, rgbs, r) => clip(reg, (x, y, w, h) => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = `rgba(${rgbs[(rnd() * rgbs.length) | 0]},${0.3 + rnd() * 0.5})`;
      ctx.fillRect(x + rnd() * w, y + rnd() * h, 0.8 + rnd() * r, 0.8 + rnd() * r);
    }
  });

  clip("foot", (x, y, w, h) => {
    const vy = k => y + h - (FOOT_LEN[k] / FOOT_LEN[FOOT.length - 1]) * h;
    for (let i = 0; i < 46; i++) run(x + rnd() * w, vy(5) + rnd() * 6, 18 + rnd() * 80, 1.5 + rnd() * 2.6, "96,50,22"); // from the collar joint
    for (let i = 0; i < 40; i++) run(x + rnd() * w, vy(2) - 2, 8 + rnd() * 24, 1.4 + rnd() * 2, "112,58,24"); // over the rim
  });
  scratches("foot", 170, ["176,186,180", "150,156,150", "40,28,20"], 3, 16, true);
  specks("foot", 1300, ["28,22,18", "148,82,36", "160,168,160"], 1.8);

  // label: an old stuck-on number tag, browned and torn, on the front slope
  clip("foot", (x, y, w, h) => {
    const [cx, cy] = [x + w * 0.47, y + h * 0.5];
    ctx.translate(cx, cy); ctx.scale(-1, 1); ctx.rotate(-0.07); // u runs right to left seen from outside
    ctx.fillStyle = "rgba(20,16,10,0.35)"; ctx.fillRect(-27, -15, 57, 34);
    ctx.fillStyle = "#c2b28c";
    ctx.beginPath();
    [[-29, -17], [-10, -16], [8, -18], [28, -16], [27, -4], [21, 0], [29, 5], [27, 16], [6, 15], [-28, 17], [-27, 2]].forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b));
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(${rnd() < 0.5 ? "138,96,50" : "226,216,184"},${0.15 + rnd() * 0.3})`;
      ctx.beginPath(); ctx.arc(-26 + rnd() * 52, -14 + rnd() * 28, 0.6 + rnd() * 3, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = "#7e3a2a"; ctx.lineWidth = 1.5; ctx.strokeRect(-25, -13, 48, 26);
    ctx.fillStyle = "#2c2620"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "bold 9px sans-serif"; ctx.fillText("SCI. ROOM", -2, -6);
    ctx.font = "bold 14px monospace"; ctx.fillText("No 14", -2, 6);
    line([[-18, -9], [-6, -2]], 2.4, "rgba(150,128,90,0.9)");
    line([[8, 2], [20, 12]], 3, "rgba(120,70,34,0.55)");
  });

  clip("collar", (x, y, w, h) => {
    const top = y + h * (1 - COLLAR_V[1]);
    for (let i = 0; i < 34; i++) run(x + rnd() * w, top + rnd() * 3, 10 + rnd() * 55, 1.2 + rnd() * 2, rnd() < 0.6 ? "52,100,76" : "62,38,20");
  });
  scratches("collar", 90, ["236,208,138", "58,40,22"], 3, 12, false);
  specks("collar", 420, ["42,30,18", "112,160,130", "232,206,140"], 1.6);

  clip("tube", (x, y, w) => {
    for (let i = 0; i < 22; i++) run(x + rnd() * w, y + 10 + rnd() * 12, 20 + rnd() * 80, 1 + rnd() * 2, "40,26,20");
    for (let i = 0; i < 16; i++) run(x + rnd() * w, y + 100 + rnd() * 90, 12 + rnd() * 45, 1 + rnd() * 1.8, "64,112,86");
  });
  scratches("tube", 110, ["196,166,104", "40,28,20", "40,28,20", "132,114,104"], 2, 8, false, Math.PI / 2 + 0.3);
  specks("tube", 420, ["30,22,18", "104,148,120", "214,182,116"], 1.5);

  scratches("inlet", 30, ["226,196,128", "46,32,18"], 3, 10, false);
  specks("inlet", 120, ["42,30,18", "110,158,128"], 1.5);

  scratches("hose", 60, ["232,178,132", "88,48,28"], 3, 11, false, Math.PI / 2);
  specks("hose", 520, ["80,50,32", "226,172,128", "66,44,30"], 1.7);
  clip("hose", (x, y, w) => {
    // long cracks running back from the split end (top of the strip is the free end)
    for (const [u, len] of [[2 / 6, 88], [2.35 / 6, 40], [0.9, 30], [0.12, 22]]) {
      let px = x + u * w, py = y;
      const pts = [[px, py]];
      while (py < y + len) { px += (rnd() - 0.5) * 7; py += 5 + rnd() * 5; pts.push([px, py]); }
      line(pts.map(([a, b]) => [a + 1.6, b]), 1.6, "rgba(232,164,108,0.75)");
      line(pts, 2.4, "rgba(44,20,12,0.95)");
    }
  });
  specks("under", 260, ["30,22,18", "150,90,44"], 2);
}

export default function make() {
  seed = 7;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  paint(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.3 });

  const g = geometry();
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3());
  g.translate(-c.x, -g.boundingBox.min.y, -c.z);
  g.scale(0.001, 0.001, 0.001);
  g.computeBoundingBox();
  g.computeBoundingSphere();

  const mesh = new THREE.Mesh(g, material);
  mesh.name = "burner";
  const group = new THREE.Group();
  group.name = "lab burner";
  group.add(mesh);
  return group;
}
