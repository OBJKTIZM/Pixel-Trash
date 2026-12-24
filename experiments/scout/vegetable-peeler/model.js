import * as THREE from "three";

// Swivel vegetable peeler. Built in millimetres: +X is the blade end, the handle
// axis lies on y = 0 and the fork is cranked a little below it; at the end the
// whole tool is tipped so the tapered sleeve and the nose lie on the ground.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- triangle collection ----------
// Each "island" is one unwrapped patch: its triangles carry position, normal and
// a flat 2D coordinate in mm that is packed into the atlas afterwards.
const islands = [];
function island(mesh, paint) {
  const isl = { mesh, paint, tris: [] };
  islands.push(isl);
  return isl;
}
function tri(isl, a, b, c) {
  // a, b, c = { p, n, t:[u,v] }; wind so the face agrees with its normals
  const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
  const n = a.n.clone().add(b.n).add(c.n);
  isl.tris.push(f.dot(n) < 0 ? [a, c, b] : [a, b, c]);
}
const quad = (isl, a, b, c, d) => { tri(isl, a, b, c); tri(isl, a, c, d); };
const vert = (p, n, u, v) => ({ p, n: n.clone().normalize(), t: [u, v] });

// ---------- sleeve ----------
const X0 = -64, X1 = 9, XS = -47;               // butt end, fork end, split root
const SIDES = 10, DROP = -3.1;
const half = (x) => {                            // half width (z) and half height (y)
  const k = (x - X0) / (X1 - X0);
  return [11.6 - 3.4 * k, 8.5 - 1.9 * k];
};
const phiOf = (i) => -Math.PI / 2 + (i / SIDES) * Math.PI * 2;
function sleevePoint(x, i, lift = 0) {
  const [a, b] = half(x), f = phiOf(i);
  const n = V(0.04, Math.sin(f) / b, Math.cos(f) / a).normalize();
  if (n.x) n.set(0.035, n.y, n.z).normalize();
  return vert(V(x, b * Math.sin(f), a * Math.cos(f)).addScaledVector(n, lift), n, x - X0, i * 6.1);
}
{
  const s = island("handle", "sleeve");
  const GAP = 3;                                 // split side: upper front
  for (let i = 0; i < SIDES; i++) {
    const j = i + 1;
    const A = sleevePoint(X0, i), B = sleevePoint(X0, j);
    const C = sleevePoint(X1, j), D = sleevePoint(X1, i);
    if (i === GAP) {                             // the torn-out strip
      const P = sleevePoint(XS, i), Q = sleevePoint(XS, j);
      quad(s, P, D, C, Q);
    } else if (j === GAP) {                      // neighbour below the split
      const Q = sleevePoint(XS, j);
      tri(s, A, D, Q); tri(s, A, Q, B); tri(s, Q, D, C);
    } else if (i === GAP + 1) {                  // neighbour above the split
      const P = sleevePoint(XS, i);
      tri(s, A, P, B); tri(s, P, C, B); tri(s, P, D, C);
    } else quad(s, A, D, C, B);
  }
  // end faces
  for (const [x, dir, kind] of [[X0, -1, "butt"], [X1, 1, "front"]]) {
    const e = island("handle", kind);
    const flat = (p) => vert(p, V(dir, 0, 0), p.z + 13, p.y + 10);
    const ring = [...Array(SIDES).keys()].map((i) => flat(sleevePoint(x, i).p));
    if (x === X0) ring.splice(4, 0, ...[3, 4].map((i) => flat(sleevePoint(x, i, -2.8).p)));
    for (let i = 1; i < ring.length - 1; i++) tri(e, ring[0], ring[i], ring[i + 1]);
  }
  // the dark floor of the split, down on the steel inside
  {
    const fl = island("handle", "inside");
    const P = sleevePoint(XS, 3), Q = sleevePoint(XS, 4);
    const A = sleevePoint(X0, 3, -2.8), B = sleevePoint(X0, 4, -2.8);
    [P, Q, B, A].forEach((q, k) => { q.t = [[17, 0], [17, 6], [0, 5], [0, 1]][k]; });
    quad(fl, P, Q, B, A);
  }
  // the peeled strip, still joined at the split root and curling away
  const fl = island("handle", "flap");
  const a = sleevePoint(XS, 3), b = sleevePoint(XS, 4);
  const c = sleevePoint(-55.5, 2.8, 2.0), d = sleevePoint(-55.5, 3.75, 2.6);
  const e = sleevePoint(-61, 2.3, 4.8), f = sleevePoint(-59, 3.05, 6.0);
  [a, b, c, d, e, f].forEach((q, k) => { q.t = [[17, 0], [17, 6], [8, 0.2], [8, 6], [1, 1], [2, 5]][k]; });
  quad(fl, a, b, d, c);
  quad(fl, c, d, f, e);
}

// ---------- tubes (wire loop, neck) ----------
function tube(isl, path, sides, rx, ry, spin = 0) {
  let s = 0;
  const rings = path.map((p, k) => {
    if (k) s += p.distanceTo(path[k - 1]);
    const prev = path[Math.max(0, k - 1)], next = path[Math.min(path.length - 1, k + 1)];
    const t = next.clone().sub(prev).normalize();
    const side = V(0, 1, 0).cross(t).normalize();
    const up = t.clone().cross(side).normalize();
    // mitre so bends keep their thickness
    const c = k && k < path.length - 1 ? p.clone().sub(prev).normalize().dot(t) : 1;
    const wide = 1 / Math.max(c, 0.75);
    return [...Array(sides + 1).keys()].map((i) => {
      const a = spin + (i / sides) * Math.PI * 2;
      const w = Array.isArray(rx) ? rx[k] : rx, h = Array.isArray(ry) ? ry[k] : ry;
      const q = p.clone().addScaledVector(side, Math.cos(a) * w * wide).addScaledVector(up, Math.sin(a) * h);
      const n = side.clone().multiplyScalar(Math.cos(a) / w).addScaledVector(up, Math.sin(a) / h);
      return vert(q, n, s, (i / sides) * Math.PI * (w + h));
    });
  });
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < sides; i++)
      quad(isl, rings[k][i], rings[k + 1][i], rings[k + 1][i + 1], rings[k][i + 1]);
}
tube(island("loop", "steel"),
  [[-51, -6.3], [-73, -9], [-82, -6.4], [-84.5, 0], [-82, 6.4], [-73, 9], [-51, 6.3]].map(([x, z]) => V(x, 0, z)),
  4, 3.1, 3.1);
tube(island("frame", "steel"), [V(7, 0, 0), V(18, -1.3, 0), V(30, DROP, 0)], 4,
  [6.6, 4.6, 6.4], [5.2, 3.6, 2.0], Math.PI / 4);

// ---------- fork: a closed flat strip, thick on the outside, bevelled within ----------
{
  const outer = [[26, 0], [33, 9.4], [45, 14], [66, 13.6], [79, 9], [87.5, 0]];
  const inner = [[33.5, 0], [37.8, 6.4], [46, 10.4], [65.5, 10.1], [75.8, 6.4], [82, 0]];
  const loop = (pts) => [...pts, ...pts.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  const O = loop(outer), I = loop(inner), N = O.length;
  const sections = [
    O.map(([x, z]) => V(x, DROP + 1.6, z)),
    O.map(([x, z]) => V(x, DROP - 1.6, z)),
    I.map(([x, z]) => V(x, DROP, z)),
  ];
  for (let f = 0; f < 3; f++) {
    const A = sections[f], B = sections[(f + 1) % 3], C = sections[(f + 2) % 3];
    const normals = [...Array(N).keys()].map((k) => {
      const prev = (k + N - 1) % N, next = (k + 1) % N;
      const along = A[next].clone().add(B[next]).sub(A[prev]).sub(B[prev]).normalize();
      const across = B[k].clone().sub(A[k]).normalize();
      const n = along.clone().cross(across).normalize();
      const out = A[k].clone().add(B[k]).multiplyScalar(0.5).sub(C[k]);
      return n.dot(out) < 0 ? n.negate() : n;
    });
    const isl = island("frame", "steel");
    let s = 0;
    for (let k = 0; k < N; k++) {
      const j = (k + 1) % N;
      const len = A[k].distanceTo(A[j]);
      const w = A[k].distanceTo(B[k]), w2 = A[j].distanceTo(B[j]);
      quad(isl,
        vert(A[k], normals[k], s, 0), vert(A[j], normals[j], s + len, 0),
        vert(B[j], normals[j], s + len, w2), vert(B[k], normals[k], s, w));
      s += len;
    }
  }
}

// ---------- blade: a shallow channel with a long slot, swung a little on its pivots ----------
{
  const bl = island("blade", "blade");
  const TILT = 0.17;
  const zs = [-7, -4.7, -2.1, 2.1, 4.7, 7];
  const curve = (z) => 0.038 * z * z - 0.7;
  const place = (x, y, z) => V(x, y * Math.cos(TILT) - z * Math.sin(TILT) + DROP, y * Math.sin(TILT) + z * Math.cos(TILT));
  const bv = (x, z, y = curve(z)) => {
    const slope = 0.076 * z;
    const n = place(0, 1, -slope).sub(place(0, 0, 0)).normalize();
    return vert(place(x, y, z), n, x - 30, z + 8);
  };
  const lip = (x, z) => bv(x, z, z === 2.1 ? curve(z) + 0.9 : curve(z));  // raised cutting edge
  const L = zs.map((z) => lip(39, z)), R = zs.map((z) => lip(73.5, z));
  for (const i of [0, 1, 3, 4]) quad(bl, L[i], R[i], R[i + 1], L[i + 1]);
  for (const [row, x] of [[L, 30.5], [R, 84.5]]) {
    const t0 = bv(x, -1.5, 0), t1 = bv(x, 1.5, 0);
    tri(bl, row[0], row[1], t0); tri(bl, row[1], row[2], t0); tri(bl, row[2], row[3], t0);
    tri(bl, row[3], t1, t0); tri(bl, row[3], row[4], t1); tri(bl, row[4], row[5], t1);
  }
}

// ---------- paint ----------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shade = (c, k) => c.map((v) => v * k);

function grain(px, py, p) {
  const fine = (noise(px / 1.7, py / 1.7, 3.1) - 0.5) * 0.11 + (hash(px, py, 9) - 0.5) * 0.04;
  const soft = (noise(p.x / 13, p.y / 9, p.z / 9) - 0.5) * 0.16 + (noise(p.x / 5, p.y / 5, p.z / 5) - 0.5) * 0.06;
  return 1 + fine + soft;
}

// ragged rust: strength 0..1 from how far inside a source a point lies
function rust(base, p, px, py, depth) {
  const rag = (noise(p.x / 3.6, p.y / 3.6, p.z / 3.6) - 0.5) * 5.2
            + (noise(p.x / 1.3 + 7, p.y / 1.3, p.z / 1.3) - 0.5) * 2.4
            + (noise(px / 2.3, py / 2.3, 5) - 0.5) * 1.1;
  const d = depth + rag;
  let c = mix(base, [118, 100, 77], smooth(-3.2, 0.4, d) * 0.55);      // tea stain ahead of it
  const body = smooth(-0.5, 1.1, d);
  if (body > 0) {
    const t = noise(p.x / 2.4 + 3, p.y / 2.4, p.z / 2.4);
    let r = mix([72, 51, 40], [114, 81, 56], smooth(0.25, 0.75, t));
    r = shade(r, 0.9 + noise(px / 1.8, py / 1.8, 11) * 0.22);
    if (hash(px >> 1, py >> 1, 21) > 0.95) r = shade(r, 0.82);
    c = mix(c, r, body * 0.96);
  }
  return c;
}
const pivotDepth = (p) => Math.max(
  7.6 - Math.hypot(p.x - 30, p.z * 0.85),
  6.4 - Math.hypot(p.x - 85, p.z * 0.9));

const GREEN = [134, 150, 121], STEEL = [126, 125, 120];

const paints = {
  sleeve(p, px, py, uv) {
    let c = shade(GREEN, grain(px, py, p));
    c = mix(c, [156, 164, 141], smooth(0.35, 0.8, noise(p.x / 19, p.y / 11, p.z / 11)) * 0.5 * smooth(-2, 6, p.y)); // sun-faded top
    // moulded rim at each end
    for (const [x, dir] of [[X0 + 3.2, 1], [X1 - 3, -1]]) {
      const d = (p.x - x) * dir;
      c = shade(c, 1 - 0.2 * Math.exp(-((d / 0.45) ** 2)) + 0.13 * Math.exp(-(((d + 0.8) / 0.5) ** 2)));
    }
    // thumb ridges on top
    if (p.y > 0 && Math.abs(p.z) < 6) {
      const fade = 1 - smooth(4, 6, Math.abs(p.z));
      for (const x of [-15, -10.8, -6.6, -2.4]) {
        const d = p.x - x;
        c = shade(c, 1 + fade * (0.2 * Math.exp(-(((d + 0.8) / 0.6) ** 2)) - 0.27 * Math.exp(-(((d - 0.5) / 0.6) ** 2))));
      }
    }
    // torn edge of the split, and the hairline running on from it
    const vGap = uv[1] / 6.1;                    // 3..4 is the split face
    if (p.x < XS + 1) {
      const d = Math.min(Math.abs(vGap - 3), Math.abs(vGap - 4)) * 6.1;
      c = mix(c, [176, 184, 164], (1 - smooth(0.3, 1.1, d)) * 0.8);
      c = mix(c, [92, 94, 72], (1 - smooth(0.6, 3.6, d + (noise(p.x / 2, p.y, p.z) - 0.5) * 2)) * 0.35);
    }
    const t = (p.x - XS) / 20;
    if (t > -0.02 && t < 1) {
      const centre = 4 * 6.1 - 0.4 - 2.2 * t + (noise(p.x / 4, 2, 4) - 0.5) * 0.7 * Math.min(1, t * 4);
      const w = 0.42 * (1 - t) + 0.06;
      const d = Math.abs(uv[1] - centre);
      c = mix(c, [58, 62, 46], (1 - smooth(w * 0.5, w * 1.5, d)) * (1 - t * 0.6));
    }
    return c;
  },
  flap(p, px, py, uv) {
    let c = shade([142, 156, 126], grain(px, py, p));
    const edge = Math.min(uv[1], 6 - uv[1], (uv[0] - 1) * 0.8);
    c = mix(c, [174, 178, 156], (1 - smooth(0.2, 1.1, edge)) * 0.75);
    c = mix(c, [100, 100, 76], smooth(10, 17, uv[0]) * 0.35);
    return c;
  },
  inside(p, px, py, uv) {
    return shade([66, 62, 49], grain(px, py, p) * (0.8 + 0.35 * clamp(1 - uv[0] / 17)));
  },
  butt(p, px, py) {
    const [a, b] = half(X0);
    const r = Math.hypot(p.z / a, p.y / b);
    const rim = shade(GREEN, grain(px, py, p) * 1.04);
    return mix(shade([52, 50, 40], grain(px, py, p)), rim, smooth(0.66, 0.74, r));
  },
  front(p, px, py) {
    const [a, b] = half(X1);
    const r = Math.hypot(p.z / a, p.y / b);
    const c = shade(GREEN, grain(px, py, p) * 0.94);
    return mix(c, [60, 58, 46], (1 - smooth(0.62, 0.82, r)) * 0.8);
  },
  steel(p, px, py) {
    let c = shade(STEEL, grain(px, py, p));
    c = rust(c, p, px, py, pivotDepth(p));
    // rivet heads over both pivots
    if (p.y > DROP + 0.4) for (const [x, r] of [[30.3, 2.3], [84.6, 1.6]]) {
      const d = Math.hypot(p.x - x, p.z);
      if (d < r + 0.8) {
        const lit = (p.z - (p.x - x)) / (r * 2);
        if (d < r) c = shade(c, 1.12 + lit * 0.35);
        else c = shade(c, 0.66 + lit * 0.3);
      }
    }
    return c;
  },
  blade(p, px, py, uv) {
    const z = uv[1] - 8, az = Math.abs(z);
    let c = shade([160, 159, 154], grain(px, py, p));
    // bright honed edges along the slot, pressed rib near the rims
    const inSlot = p.x > 38 && p.x < 74.5;
    if (inSlot) {
      c = shade(c, 1 + 0.3 * (1 - smooth(0.5, 1.2, az - 2.1)));
      c = shade(c, 1 - 0.16 * Math.exp(-(((az - 3.9) / 0.4) ** 2)) + 0.12 * Math.exp(-(((az - 4.7) / 0.4) ** 2)));
    }
    // rust: from both ends, and creeping along the outer rim
    const ends = Math.max(42.5 - p.x, p.x - 71);
    const rim = (az - 6.1) * 1.5 + (noise(p.x / 11, z > 0 ? 1 : 8, 2) - 0.45) * 6;
    const slotEdge = z > 0 ? (2.9 - az) + (noise(p.x / 8, 4, 9) - 0.66) * 7 : -9;
    return rust(c, p, px, py, Math.max(ends, rim, slotEdge, pivotDepth(p)));
  },
};

// ---------- atlas ----------
const TEX = 512, PAD = 3;
function pack(scale) {
  const boxes = islands.map((isl) => {
    let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
    for (const t of isl.tris) for (const q of t) {
      u0 = Math.min(u0, q.t[0]); u1 = Math.max(u1, q.t[0]);
      v0 = Math.min(v0, q.t[1]); v1 = Math.max(v1, q.t[1]);
    }
    let w = u1 - u0, h = v1 - v0;
    const turn = h > w;
    if (turn) [w, h] = [h, w];
    return { isl, u0, v0, turn, w: Math.ceil(w * scale) + PAD * 2, h: Math.ceil(h * scale) + PAD * 2 };
  });
  let x = 0, y = 0, row = 0;
  for (const b of [...boxes].sort((a, b) => b.h - a.h)) {
    if (x + b.w > TEX) { x = 0; y += row; row = 0; }
    if (b.w > TEX) return null;
    b.x = x; b.y = y; x += b.w; row = Math.max(row, b.h);
  }
  return y + row <= TEX ? boxes : null;
}

export default function make() {
  let scale = 9, boxes;
  while (!(boxes = pack(scale))) scale *= 0.97;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const dist = new Float32Array(TEX * TEX).fill(1e9);

  for (const b of boxes) {
    const map = ([u, v]) => {
      const a = (u - b.u0) * scale, c = (v - b.v0) * scale;
      return b.turn ? [b.x + PAD + c, b.y + PAD + a] : [b.x + PAD + a, b.y + PAD + c];
    };
    for (const t of b.isl.tris) {
      const [A, B, C] = t.map((q) => map(q.t));
      t.px = [A, B, C];
      const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
      if (Math.abs(den) < 1e-6) continue;
      const lo = (k) => Math.max(0, Math.floor(Math.min(A[k], B[k], C[k]) - PAD));
      const hi = (k) => Math.min(TEX - 1, Math.ceil(Math.max(A[k], B[k], C[k]) + PAD));
      for (let py = lo(1); py <= hi(1); py++) for (let px = lo(0); px <= hi(0); px++) {
        const x = px + 0.5, y = py + 0.5;
        const w0 = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / den;
        const w1 = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / den;
        const w = [w0, w1, 1 - w0 - w1];
        const out = Math.max(0, -Math.min(...w)) * Math.sqrt(Math.abs(den));
        const i = py * TEX + px;
        if (out > PAD || out >= dist[i]) continue;
        dist[i] = out;
        const p = V(0, 0, 0);
        const uv = [0, 0];
        t.forEach((q, k) => {
          p.addScaledVector(q.p, w[k]);
          uv[0] += q.t[0] * w[k]; uv[1] += q.t[1] * w[k];
        });
        const c = paints[b.isl.paint](p, px, py, uv);
        img.data.set([c[0], c[1], c[2], 255], i * 4);
      }
    }
  }
  for (let i = 0; i < TEX * TEX; i++) if (dist[i] === 1e9) img.data.set([128, 130, 120, 255], i * 4);
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const plastic = new THREE.MeshStandardMaterial({ name: "plastic", map, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  const steel = new THREE.MeshStandardMaterial({ name: "steel", map, roughness: 0.46, metalness: 0.5, side: THREE.DoubleSide });

  // tip the whole tool so the sleeve and the fork end both touch the ground
  const all = islands.flatMap((i) => i.tris.flat().map((q) => q.p));
  const low = (a, keep) => Math.min(...all.filter(keep).map((p) => p.x * Math.sin(a) + p.y * Math.cos(a)));
  let lo = -0.2, hi = 0.2;
  for (let k = 0; k < 40; k++) {
    const a = (lo + hi) / 2;
    if (low(a, (p) => p.x > 10) > low(a, (p) => p.x <= 10)) hi = a; else lo = a;
  }
  const tip = lo, floor = low(tip, () => true);
  const zAxis = V(0, 0, 1);

  const group = new THREE.Group();
  group.name = "vegetable peeler";
  for (const name of ["handle", "loop", "frame", "blade"]) {
    const pos = [], nor = [], uv = [];
    for (const isl of islands.filter((i) => i.mesh === name)) for (const t of isl.tris) t.forEach((q, k) => {
      const p = q.p.clone().applyAxisAngle(zAxis, tip);
      p.y -= floor;
      const n = q.n.clone().applyAxisAngle(zAxis, tip);
      pos.push(p.x * 0.001, p.y * 0.001, p.z * 0.001);
      nor.push(n.x, n.y, n.z);
      uv.push(t.px[k][0] / TEX, 1 - t.px[k][1] / TEX);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, name === "handle" ? plastic : steel);
    m.name = name;
    group.add(m);
  }
  return group;
}
