import * as THREE from "three";

// Wooden paddle cutting board, long axis on X, handle to +X.
const T = 0.021;       // thickness
const CUP = 0.0035;    // cupped across the grain: the long edges rest on the ground
const HW = 0.12;       // half width
const cup = (z) => CUP * (1 - (z / HW) ** 2);

// outline seen from above, [x, z]
const OUT = [
  [-0.170, -0.120], [-0.191, -0.111], [-0.200, -0.090],          // 0-2  far corner
  [-0.200, 0.0445], [-0.072, 0.0515], [-0.200, 0.0585],           // 3-5  the split
  [-0.200, 0.090], [-0.191, 0.111], [-0.170, 0.120],             // 6-8  far corner
  [0.050, 0.120], [0.097, 0.092], [0.128, 0.040],                // 9-11 shoulder, handle root
  [0.181, 0.039], [0.200, 0.019], [0.200, -0.019], [0.181, -0.039], // 12-15 handle end
  [0.128, -0.040], [0.097, -0.092], [0.050, -0.120],             // 16-18
];
const HOLE_C = [0.164, 0], HOLE_R = 0.015;
const HOLE = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return [HOLE_C[0] + Math.cos(a) * HOLE_R, HOLE_C[1] + Math.sin(a) * HOLE_R];
});

// hand triangulation: edges run mostly along the board, so the cup holds its shape
const FACE = (() => {
  const o = (i) => OUT[i], h = (i) => HOLE[i % 8];
  const t = [];
  const add = (...p) => t.push(p);
  for (const [a, b] of [[5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11]]) add(o(4), o(a), o(b));
  add(o(4), o(11), o(16));
  add(o(3), o(4), o(16));
  add(o(2), o(3), o(16));
  add(o(1), o(2), o(16));
  add(o(0), o(1), o(16));
  add(o(18), o(0), o(16));
  add(o(18), o(16), o(17));
  // handle, round the hole
  add(o(11), o(16), h(4));
  add(o(16), h(5), h(4)); add(o(16), h(6), h(5));
  add(o(16), o(15), h(6)); add(o(15), h(7), h(6));
  add(o(15), o(14), h(7)); add(o(14), h(0), h(7));
  add(o(14), o(13), h(0)); add(o(13), h(1), h(0));
  add(o(13), o(12), h(1)); add(o(12), h(2), h(1));
  add(o(12), o(11), h(2)); add(o(11), h(3), h(2));
  add(o(11), h(4), h(3));
  return t;
})();

/* ---------- texture layout (px) ---------- */
const S = 1024;
const TOP_H = 614;
const ROW = { front: 624, back: 696, farEnd: 768, nearEnd: 840, hole: 912, split: 964 };
const RH = 44;                       // painted height of a side strip
const PX = 1024 / 400;               // px per mm on the faces
const uvOf = (px, py) => [px / S, 1 - py / S];
const topUV = (x, z) => uvOf((x * 1000 + 200) * PX, ((z + HW) * 1000) * PX);

/* ---------- geometry ---------- */
function buildGeometry() {
  const pos = [], nor = [], uv = [];
  const V = (p, n, t) => ({ p, n, t });
  const tri = (a, b, c) => {
    const A = new THREE.Vector3(...a.p), B = new THREE.Vector3(...b.p), C = new THREE.Vector3(...c.p);
    const face = B.sub(A).cross(C.sub(A));
    const want = new THREE.Vector3(...a.n).add(new THREE.Vector3(...b.n)).add(new THREE.Vector3(...c.n));
    const order = face.dot(want) >= 0 ? [a, b, c] : [a, c, b];
    for (const v of order) { pos.push(...v.p); nor.push(...v.n); uv.push(...v.t); }
  };

  // top and bottom; the underside takes the same paint (the damp has soaked through)
  for (const f of FACE) {
    for (const side of [1, 0]) {
      const vs = f.map(([x, z]) => {
        const slope = -2 * CUP * z / (HW * HW);
        const n = new THREE.Vector3(0, 1, -slope).normalize();
        if (!side) n.negate();
        return V([x, cup(z) + side * T, z], n.toArray(), topUV(x, z));
      });
      tri(...vs);
    }
  }

  // walls
  const walls = (loop, isHole) => {
    let area = 0;
    loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length]; area += a[0] * b[1] - b[0] * a[1]; });
    const s = (area < 0 ? 1 : -1) * (isHole ? -1 : 1);
    const N = loop.map((a, i) => {
      const b = loop[(i + 1) % loop.length];
      const n = new THREE.Vector2(-(b[1] - a[1]), b[0] - a[0]).multiplyScalar(s);
      return n.normalize();
    });
    const L = loop.length;
    loop.forEach((a, i) => {
      const b = loop[(i + 1) % L];
      const nAt = (j) => {
        const other = N[(i + (j ? 1 : L - 1)) % L];
        const m = N[i].dot(other) > Math.cos(THREE.MathUtils.degToRad(55)) ? N[i].clone().add(other).normalize() : N[i];
        return [m.x, 0, m.y];
      };
      const split = !isHole && (i === 3 || i === 4);
      const uvAt = (p, j, top) => {
        let px, row;
        if (isHole) { row = ROW.hole; px = 4 + ((i + j) / L) * 300; }
        else if (split) { row = ROW.split; px = 4 + (p[0] * 1000 + 200) * PX; }
        else if (Math.abs(N[i].y) >= Math.abs(N[i].x) * 0.4) {
          row = N[i].y > 0 ? ROW.front : ROW.back; px = (p[0] * 1000 + 200) * PX;
        } else {
          row = p[0] < 0 ? ROW.farEnd : ROW.nearEnd; px = (p[1] + HW) * 1000 * PX;
        }
        px = Math.min(S - 0.5, Math.max(0.5, px));
        return uvOf(px, row + (top ? 1 : RH - 1));
      };
      const q = [[a, 0], [b, 1]].map(([p, j]) => [0, 1].map((top) =>
        V([p[0], cup(p[1]) + top * T, p[1]], nAt(j), uvAt(p, j, top))));
      tri(q[0][0], q[1][0], q[1][1]);
      tri(q[0][0], q[1][1], q[0][1]);
    });
  };
  walls(OUT, false);
  walls(HOLE, true);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/* ---------- paint ---------- */
const hash = (x, y, s) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
};
const fbm = (x, y, s) => (noise(x, y, s) * 0.57 + noise(x * 2.1, y * 2.1, s + 1) * 0.29 + noise(x * 4.3, y * 4.3, s + 2) * 0.14) * 2 - 1;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const BASE = [160, 147, 126];

function rng(seed) { let i = seed; return () => hash(i++, 7, 99); }

// long growth lines at uneven spacing, in mm across the board
const LINES = (() => {
  const r = rng(11), out = [];
  for (let z = -122; z < 122; z += 3 + r() * r() * 17) {
    out.push({ z, w: 0.45 + r() * r() * 1.5, k: 0.07 + r() * 0.13, s: r() * 1000 | 0 });
  }
  return out;
})();

function longGrain(x, z) {
  const zz = z + fbm(x / 150, z / 60, 3) * 1.6;
  let k = 1 + (noise(x / 45, zz / 0.9, 5) - 0.5) * 0.085 + (noise(x / 120, zz / 5, 8) - 0.5) * 0.09;
  for (const l of LINES) {
    const d = (zz - l.z) / l.w;
    if (d > -3 && d < 3) k -= l.k * Math.exp(-d * d) * (0.55 + 0.9 * noise(x / 90, 0.5, l.s));
  }
  return k;
}
function woodLong(x, z) {
  const k = longGrain(x, z) + fbm(x / 55, z / 40, 20) * 0.065;
  const grey = smooth(-0.3, 0.7, fbm(x / 80, z / 50, 30));
  const c = mix(BASE, [145, 140, 129], grey * 0.65);
  return [c[0] * k, c[1] * k, c[2] * k];
}
// end grain: growth rings struck from a heart well below the board
function woodEnd(z, y) {
  const r = Math.hypot(z + 35 + fbm(z / 20, y / 9, 41) * 2, y + 62);
  const ring = Math.pow(0.5 + 0.5 * Math.sin(r * 0.9 + noise(r / 7, 0, 43) * 9), 3) * (0.45 + 0.9 * noise(r / 13, z / 40, 46));
  const k = 0.9 - ring * 0.12 + (noise(z / 1.1, y / 1.1, 44) - 0.5) * 0.1 + fbm(z / 30, y / 20, 45) * 0.05;
  return [BASE[0] * k, BASE[1] * k * 0.99, BASE[2] * k * 0.98];
}

// the black damp at the far end; x, z, y in mm
function damp(c, x, z, y = 0) {
  const d = x + 200 + fbm(x / 24, (z + y) / 19, 50) * 26 + fbm(x / 7, (z - y) / 7, 55) * 11 + fbm(x / 2.4, (z + y) / 2.4, 58) * 5;
  const reach = 47 + 44 * Math.exp(-(((z - 52) / 20) ** 2)) + 17 * Math.exp(-(((z + 75) / 34) ** 2));
  const halo = smooth(reach + 38, reach - 6, d);
  let out = mix(c, [c[0] * 0.66, c[1] * 0.62, c[2] * 0.56], halo);
  const core = smooth(reach + 9, reach - 30, d);
  const blotch = 0.5 + 0.5 * fbm(x / 13, (z + y) / 11, 60);
  out = mix(out, [40, 37, 32], core * (0.6 + 0.4 * smooth(0.25, 0.7, blotch)));
  // mould freckles creeping ahead of the edge
  const speck = smooth(0.62, 0.85, noise(x / 2.2, (z + y) / 2.2, 70));
  out = mix(out, [52, 48, 40], speck * halo * (1 - core) * 0.55);
  return out;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const img = g.createImageData(S, S);
  const fill = (x0, y0, w, h, fn) => {
    for (let py = y0; py < y0 + h; py++) for (let px = x0; px < x0 + w; px++) {
      const c = fn(px + 0.5, py + 0.5), i = (py * S + px) * 4;
      const n = (hash(px, py, 123) - 0.5) * 7;
      img.data[i] = c[0] + n; img.data[i + 1] = c[1] + n; img.data[i + 2] = c[2] + n; img.data[i + 3] = 255;
    }
  };

  // faces
  fill(0, 0, S, TOP_H + 4, (px, py) => woodLong(px / PX - 200, py / PX - 120));
  g.putImageData(img, 0, 0);

  // knife marks: a wide crossed band in the middle
  const r = rng(500);
  g.lineCap = "round";
  const toPx = (x, z) => [(x + 200) * PX, (z + 120) * PX];
  for (let n = 0; n < 900; n++) {
    const x = -28 + (r() + r() + r() - 1.5) * 92;
    const z = (r() + r() - 1) * 98;
    const fam = r();
    const a = (fam < 0.45 ? 1.05 : fam < 0.9 ? -1.0 : 1.5) + (r() - 0.5) * 0.5;
    const len = n < 620 ? 10 + r() * r() * 50 : 4 + r() * 9;
    const dx = Math.cos(a) * len / 2, dz = Math.sin(a) * len / 2;
    const [ax, ay] = toPx(x - dx, z - dz), [bx, by] = toPx(x + dx, z + dz);
    const [mx, my] = toPx(x + (r() - 0.5) * 2, z + (r() - 0.5) * 2);
    const alpha = 0.28 + r() * r() * 0.55;
    for (const [off, col, w] of [[0, `rgba(72,60,46,${alpha})`, 0.8 + r() * 1.3], [1.5, `rgba(214,200,172,${alpha * 0.75})`, 1]]) {
      g.strokeStyle = col;
      // thin at both ends
      for (const [width, trim] of [[w * 0.55, 0], [w, 0.22]]) {
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(ax + (mx - ax) * trim + off, ay + (my - ay) * trim);
        g.quadraticCurveTo(mx + off, my, bx + (mx - bx) * trim + off, by + (my - by) * trim);
        g.stroke();
      }
    }
  }
  const face = g.getImageData(0, 0, S, TOP_H + 4);
  img.data.set(face.data, 0);

  // wash of the used middle, edge wear, split lips, then the damp over all
  const edgeDist = (x, z) => {
    let best = 1e9;
    OUT.forEach((a, i) => {
      if (i === 3 || i === 4) return;
      const b = OUT[(i + 1) % OUT.length];
      const ax = a[0] * 1000, az = a[1] * 1000, vx = b[0] * 1000 - ax, vz = b[1] * 1000 - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
      best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t));
    });
    return best;
  };
  for (let py = 0; py < TOP_H + 4; py++) for (let px = 0; px < S; px++) {
    const x = (px + 0.5) / PX - 200, z = (py + 0.5) / PX - 120, i = (py * S + px) * 4;
    let c = [img.data[i], img.data[i + 1], img.data[i + 2]];
    const band = smooth(1.25, 0.35, Math.hypot((x + 28) / 100, z / 88) + fbm(x / 26, z / 22, 80) * 0.28);
    c = mix(c, [c[0] * 0.8, c[1] * 0.785, c[2] * 0.76], band * (0.75 + 0.25 * fbm(x / 12, z / 9, 81)));
    const e = edgeDist(x, z);
    const rub = smooth(3.6, 0.3, e);
    c = mix(c, [182, 169, 145], rub * (0.2 + 0.25 * fbm(x / 14, z / 14, 82)));
    // split: dirt along both lips, and a hairline running on from the tip
    const sz = x < -74 ? 0 : (x + 74);
    const along = smooth(-200, -150, x);
    const lip = x < -74 ? Math.max(0, Math.abs(z - 51.5) - (-72 - x) / 128 * 7) : Math.hypot(sz, z - 51.5);
    if (x < -70) c = mix(c, [52, 43, 33], smooth(3.2, 0, lip) * 0.6 * along);
    if (x > -76 && x < -16) {
      const w = 1.3 * (1 - (x + 76) / 60);
      const zc = 51.5 + fbm(x / 17, 0, 90) * 1.3;
      c = mix(c, [50, 41, 31], smooth(w + 0.5, w * 0.3, Math.abs(z - zc)) * 0.85);
    }
    c = damp(c, x, z);
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
  }

  // long sides and ends, painted from the same places in space so the damp wraps over
  const sideY = (py, row) => (1 - (py - row) / RH) * T * 1000;
  const lit = (c, y) => {                       // softened top and bottom arris
    const top = smooth(T * 1000 - 3, T * 1000, y), bot = smooth(4, 0, y);
    const k = 1 + top * 0.09 - bot * 0.14;
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  for (const [row, zs] of [[ROW.front, 1], [ROW.back, -1]]) {
    fill(0, row - 6, S, RH + 12, (px, py) => {
      const x = px / PX - 200, y = sideY(py, row);
      return damp(lit(woodLong(x, zs * 130 + y * 0.9), y), x, zs * 115, y * zs);
    });
  }
  for (const [row, xs] of [[ROW.farEnd, -200], [ROW.nearEnd, 150]]) {
    fill(0, row - 6, S, RH + 12, (px, py) => {
      const z = px / PX - 120, y = sideY(py, row);
      return damp(lit(woodEnd(z, y), y), xs, z, y);
    });
  }
  fill(0, ROW.hole - 4, 320, RH + 8, (px, py) => {
    const y = sideY(py, ROW.hole), a = (px - 4) / 300;
    const k = 0.76 + (noise(a * 110, y / 6, 95) - 0.5) * 0.14 + fbm(a * 7, y / 10, 96) * 0.08;
    return lit([BASE[0] * k, BASE[1] * k, BASE[2] * k], y);
  });
  fill(0, ROW.split - 4, S, RH + 12, (px, py) => {
    const x = (px - 4) / PX - 200, y = sideY(py, ROW.split);
    const g0 = woodLong(x, 52 + y * 1.3);
    const c = mix(g0, [58, 47, 36], 0.55 + 0.18 * fbm(x / 9, y / 4, 97));
    return damp(c, x, 52, y);
  });
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.84, metalness: 0 });
  const board = new THREE.Mesh(buildGeometry(), mat);
  board.name = "board";
  const group = new THREE.Group();
  group.name = "cutting board";
  group.add(board);
  return group;
}
