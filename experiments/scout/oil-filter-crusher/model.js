import * as THREE from "three";

// Oil filter crusher on an angle-iron stand. Metres, Y up, front +Z.

const S = 1024;
// atlas areas: x, y, w, h in canvas pixels (gaps between them stop bleeding)
const A = {
  front: [8, 8, 422, 448], // the box front, 320 x 340 mm
  red: [446, 8, 272, 272],
  inner: [734, 8, 282, 272],
  steel: [446, 296, 272, 232],
  drip: [734, 296, 282, 232],
  can: [8, 542, 512, 146], // once round the can, 92 mm tall
  dark: [8, 696, 320, 312],
  legs: [344, 696, 200, 312], // v is height above ground, 0 to 450 mm
  zinc: [560, 544, 220, 220],
  oily: [796, 544, 220, 220],
  cyl: [560, 780, 220, 228],
  black: [796, 780, 100, 100],
  edge: [908, 776, 108, 240], // red with the paint worn off down its middle
};

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function noise2(seed) {
  const r = rng(seed);
  const g = Array.from({ length: 4096 }, () => r());
  const at = (i, j) => g[((i & 63) << 6) | (j & 63)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const fx = smooth(0, 1, x - i), fy = smooth(0, 1, y - j);
    return (
      (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) +
      (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy
    );
  };
}

function paintTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const slow = noise2(11), mid = noise2(23), fine = noise2(37), rag = noise2(53);
  const r = rng(7);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  // plain old material: fine low grain and a slow soft unevenness
  function base(area, colour) {
    const [x, y, w, h] = area;
    const pad = 7;
    const x0 = Math.max(0, x - pad), y0 = Math.max(0, y - pad);
    const W = Math.min(S, x + w + pad) - x0, H = Math.min(S, y + h + pad) - y0;
    const img = g.createImageData(W, H);
    const rgb = hex(colour);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const X = x0 + i, Y = y0 + j;
        const k =
          1 +
          (slow(X / 90, Y / 90) - 0.5) * 0.14 +
          (mid(X / 28, Y / 28) - 0.5) * 0.06 +
          (fine(X / 2, Y / 2) - 0.5) * 0.09 +
          (r() - 0.5) * 0.04;
        const o = (j * W + i) * 4;
        for (let n = 0; n < 3; n++) img.data[o + n] = rgb[n] * k;
        img.data[o + 3] = 255;
      }
    g.putImageData(img, x0, y0);
  }

  // a soft film: alpha(u, v) over an area, u and v running 0..1 from its top left
  function film(area, colour, alpha) {
    const [x, y, w, h] = area;
    const img = g.getImageData(x, y, w, h);
    const rgb = hex(colour);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const a = Math.min(1, Math.max(0, alpha(i / w, j / h, x + i, y + j)));
        if (!a) continue;
        const o = (j * w + i) * 4;
        for (let n = 0; n < 3; n++) img.data[o + n] += (rgb[n] - img.data[o + n]) * a;
      }
    g.putImageData(img, x, y);
  }

  const bolt = (x, y, rad) => {
    g.fillStyle = "rgba(20,14,12,0.45)";
    g.beginPath(); g.arc(x + 1.2, y + 1.8, rad + 1, 0, 7); g.fill();
    g.fillStyle = "#5d5a55";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    g.fillStyle = "rgba(200,192,176,0.28)";
    g.beginPath(); g.arc(x - 1, y - 1.2, rad * 0.55, 0, 7); g.fill();
  };

  base(A.front, "#62322c");
  base(A.red, "#62322c");
  base(A.inner, "#4f2e29");
  base(A.steel, "#77746d");
  base(A.drip, "#6b6862");
  base(A.can, "#596672");
  base(A.edge, "#62322c");
  base(A.dark, "#44433f");
  base(A.legs, "#44433f");
  base(A.zinc, "#7a7973");
  base(A.oily, "#34302a");
  base(A.cyl, "#6d6b67");
  base(A.black, "#34332f");

  // ---- box front: 320 x 340 mm ----
  {
    const [x, y, w, h] = A.front;
    const px = (mx) => x + ((mx + 0.16) / 0.32) * w;
    const py = (my) => y + ((0.79 - my) / 0.34) * h;
    // warning plate across the top wall
    const lx = px(-0.112), ly = py(0.782), lw = px(0.112) - lx, lh = py(0.737) - ly;
    g.fillStyle = "rgba(30,14,10,0.4)";
    g.fillRect(lx + 2, ly + 3, lw, lh);
    g.fillStyle = "#8b7750";
    g.fillRect(lx, ly, lw, lh);
    g.fillStyle = "#2c2a26";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 25px Arial, sans-serif";
    g.fillText("KEEP HANDS CLEAR", lx + lw / 2, ly + lh * 0.34, lw - 18);
    g.font = "bold 16px Arial, sans-serif";
    g.fillText("CLOSE GUARD  \u00b7  10 TON MAX", lx + lw / 2, ly + lh * 0.76, lw - 18);
    film([lx | 0, ly | 0, lw | 0, lh | 0], "#62322c", (u, v, X, Y) =>
      smooth(0.56, 0.8, mid(X / 16, Y / 16)) * 0.55
    );
    // paint rubbed off the box edges and the chamber's mouth: thin, soft, broken
    const corner = [
      [-0.144, 0.45], [0.144, 0.45], [0.16, 0.466], [0.16, 0.774],
      [0.144, 0.79], [-0.144, 0.79], [-0.16, 0.774], [-0.16, 0.466],
    ];
    const mouth = [[-0.122, 0.53], [0.122, 0.53], [0.122, 0.73], [-0.122, 0.73]];
    const near = (loop, mx, my) =>
      Math.min(...loop.map(([ax, ay], i) => {
        const [bx, by] = loop[(i + 1) % loop.length];
        const k = Math.min(1, Math.max(0, ((mx - ax) * (bx - ax) + (my - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        return Math.hypot(mx - ax - k * (bx - ax), my - ay - k * (by - ay));
      }));
    film(A.front, "#77736b", (u, v, X, Y) => {
      const mx = u * 0.32 - 0.16, my = 0.79 - v * 0.34;
      const d = Math.min(near(corner, mx, my), near(mouth, mx, my)) + (fine(X / 5, Y / 5) - 0.5) * 0.003;
      return (1 - smooth(0.0025, 0.007, d)) * smooth(0.3, 0.62, rag(X / 37, Y / 37)) * 0.68;
    });
    film(A.edge, "#77736b", (u, v, X, Y) =>
      (1 - smooth(0.1, 0.3, Math.abs(u - 0.5) + (fine(X / 5, Y / 7) - 0.5) * 0.14)) *
      smooth(0.25, 0.6, rag(X / 90, Y / 34)) * 0.85
    );
    for (const mx of [-0.143, 0.143])
      for (const my of [0.766, 0.475]) bolt(px(mx), py(my), 7);

    // oil: starts at the lip, runs down, ragged soft lower end
    film(A.front, "#161310", (u, v, X, Y) => {
      const mx = u * 0.32 - 0.16, my = 0.79 - v * 0.34;
      if (my > 0.542) return 0;
      const d = (0.533 - my) / 0.083;
      const side = 1 - smooth(0.09, 0.15, Math.abs(mx) + (mid(X / 22, Y / 40) - 0.5) * 0.06);
      const reach = 0.75 + 0.7 * rag(X / 34, 3.3) + 0.25 * rag(X / 11, 9.1);
      const core = 1 - smooth(0.2, reach, d + (fine(X / 6, Y / 9) - 0.5) * 0.12);
      return side * core * (0.96 - 0.12 * Math.max(0, d));
    });
  }

  // chamber floor and drip plate: oil thickest at the front lip
  film(A.drip, "#1d1a16", (u, v, X, Y) =>
    smooth(0.3, 0.98, v + (mid(X / 30, Y / 30) - 0.5) * 0.45) * 0.85
  );

  // ---- can: faded paint, a band, print, grip flutes at the crushed end ----
  {
    const [x, y, w, h] = A.can;
    g.fillStyle = "#38434e";
    g.fillRect(x - 6, y + 18, w + 12, 33);
    g.fillStyle = "#b5ac96";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 29px Arial, sans-serif";
    g.fillText("OIL FILTER", x + w * 0.5, y + 35);
    g.font = "bold 19px Arial, sans-serif";
    g.fillText("SPIN-ON  No. 36", x + w * 0.5, y + 100);
    for (let i = 0; i < 36; i++) {
      const fx = x + (i / 36) * w;
      g.fillStyle = "rgba(40,34,26,0.34)";
      g.fillRect(fx, y + 2, 4, 14);
      g.fillStyle = "rgba(225,218,198,0.22)";
      g.fillRect(fx + 4, y + 2, 3, 14);
    }
    // shade in the two crush folds
    film(A.can, "#211d18", (u, v) => {
      const fold = (at, wide) => Math.max(0, 1 - Math.abs(v - at) / wide);
      return 0.6 * fold(0.56, 0.11) + 0.3 * fold(1.0, 0.14) + 0.2 * fold(0.2, 0.08);
    });
  }

  // ---- stand legs: rust gathered at the feet ----
  {
    const up = (v) => (1 - v) * 0.45; // height in metres
    film(A.legs, "#4f3b2f", (u, v, X, Y) => {
      const edge = 0.06 + 0.085 * rag(X / 26, 1.7) + 0.022 * rag(X / 7, 5.2);
      const n = (mid(X / 9, Y / 9) - 0.5) * 0.04 + (fine(X / 3, Y / 3) - 0.5) * 0.02;
      return (1 - smooth(edge * 0.55, edge * 1.35, up(v) + n)) * 0.97;
    });
    film(A.legs, "#57463b", (u, v, X, Y) => {
      const low = 1 - smooth(0.02, 0.09, up(v));
      return low * smooth(0.42, 0.75, mid(X / 17, Y / 14)) * 0.65;
    });
    film(A.legs, "#372c26", (u, v, X, Y) =>
      (1 - smooth(0.04, 0.1, up(v))) * smooth(0.64, 0.82, fine(X / 3.5, Y / 3.5)) * 0.5
    );
  }

  // bucket inside: a little duller toward the rim
  film(A.oily, "#141210", (u, v, X, Y) => 0.35 + (mid(X / 40, Y / 40) - 0.5) * 0.3);

  // cylinder barrel: faint turned seam near each cap
  {
    const [x, y, w, h] = A.cyl;
    for (const yy of [y + 26, y + h - 30]) {
      g.fillStyle = "rgba(25,24,22,0.4)";
      g.fillRect(x, yy, w, 4);
      g.fillStyle = "rgba(205,200,188,0.2)";
      g.fillRect(x, yy + 4, w, 3);
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------- geometry ----------------

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvAt = (area, u, v) => [
  (area[0] + u * area[2]) / S,
  1 - (area[1] + v * area[3]) / S,
];

class Part {
  constructor() {
    this.p = []; this.n = []; this.t = [];
  }
  tri(a, b, c, ua, ub, uc, na, nb, nc) {
    const face = b.clone().sub(a).cross(c.clone().sub(a));
    const ref = na.clone().add(nb).add(nc);
    if (face.dot(ref) < 0) {
      [b, c] = [c, b]; [ub, uc] = [uc, ub]; [nb, nc] = [nc, nb];
    }
    for (const [p, u, n] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(p.x, p.y, p.z);
      this.t.push(u[0], u[1]);
      this.n.push(n.x, n.y, n.z);
    }
  }
  // flat polygon, convex, facing toward `out`; uv given or projected in metres
  poly(pts, out, area, uvs, scale = 1100) {
    let n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    if (n.dot(out) < 0) n.negate();
    if (!uvs) {
      const up = Math.abs(n.y) > 0.8 ? V(0, 0, -1) : V(0, 1, 0);
      const s = up.clone().cross(n).normalize();
      const d = n.clone().cross(s);
      const us = pts.map((p) => p.dot(s)), vs = pts.map((p) => p.dot(d));
      const u0 = Math.min(...us), v1 = Math.max(...vs);
      const w = (Math.max(...us) - u0) * scale, h = (v1 - Math.min(...vs)) * scale;
      const k = Math.min(1, (area[2] - 4) / w, (area[3] - 4) / h);
      uvs = pts.map((p, i) =>
        uvAt(area, (2 + (us[i] - u0) * scale * k) / area[2], (2 + (v1 - vs[i]) * scale * k) / area[3])
      );
    }
    for (let i = 1; i < pts.length - 1; i++)
      this.tri(pts[0], pts[i], pts[i + 1], uvs[0], uvs[i], uvs[i + 1], n, n, n);
  }
  // box from min to max; faces named +x -x +y -y +z -z
  box(a, b, area, skip = "") {
    const q = (x, y, z) => V(x ? b[0] : a[0], y ? b[1] : a[1], z ? b[2] : a[2]);
    const faces = {
      "+x": [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
      "-x": [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
      "+y": [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
      "-y": [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
      "+z": [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
      "-z": [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
    };
    const out = { "+x": V(1, 0, 0), "-x": V(-1, 0, 0), "+y": V(0, 1, 0), "-y": V(0, -1, 0), "+z": V(0, 0, 1), "-z": V(0, 0, -1) };
    for (const k in faces)
      if (!skip.includes(k)) this.poly(faces[k].map((f) => q(...f)), out[k], area);
  }
  // round tube along a path, smooth round, mitred at bends
  tube(path, rad, sides, area, { start = false, end = false } = {}) {
    const dirs = path.slice(1).map((p, i) => p.clone().sub(path[i]).normalize());
    const tan = path.map((p, i) =>
      (i === 0 ? dirs[0].clone() : i === path.length - 1 ? dirs[i - 1].clone() : dirs[i - 1].clone().add(dirs[i])).normalize()
    );
    let side = Math.abs(tan[0].y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    let len = 0;
    const rings = path.map((p, i) => {
      if (i) {
        side.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(tan[i - 1], tan[i]));
        len += p.distanceTo(path[i - 1]);
      }
      side.sub(tan[i].clone().multiplyScalar(side.dot(tan[i]))).normalize();
      const other = tan[i].clone().cross(side);
      const ring = [];
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        const off = n.clone().multiplyScalar(Array.isArray(rad) ? rad[i] : rad);
        if (i && i < path.length - 1) {
          const bend = dirs[i].clone().sub(dirs[i - 1]).normalize();
          const c = tan[i].dot(dirs[i]);
          if (c < 0.999) off.addScaledVector(bend, off.dot(bend) * (1 / c - 1));
        }
        ring.push({ n, p: p.clone().add(off), len });
      }
      return ring;
    });
    const uv = (s, l) => uvAt(area, 0.05 + (0.9 * s) / sides, 0.95 - 0.9 * (l / len));
    for (let i = 0; i < rings.length - 1; i++)
      for (let s = 0; s < sides; s++) {
        const a = rings[i][s], b = rings[i][s + 1], c = rings[i + 1][s + 1], d = rings[i + 1][s];
        this.tri(a.p, b.p, c.p, uv(s, a.len), uv(s + 1, b.len), uv(s + 1, c.len), a.n, b.n, c.n);
        this.tri(a.p, c.p, d.p, uv(s, a.len), uv(s + 1, c.len), uv(s, d.len), a.n, c.n, d.n);
      }
    const cap = (ring, out) => this.poly(ring.slice(0, sides).map((v) => v.p), out, area);
    if (start) cap(rings[0], tan[0].clone().negate());
    if (end) cap(rings[rings.length - 1], tan[tan.length - 1]);
  }
  // upright surface of revolution; rings [radius, y, dx, dz]; hard along the profile
  turned(cx, cz, rings, sides, area) {
    const at = (ring, s) => {
      const a = (s / sides - 0.5) * Math.PI * 2;
      const [r, y, dx = 0, dz = 0] = ring;
      return V(cx + dx + r * Math.sin(a), y, cz + dz + r * Math.cos(a));
    };
    const y0 = rings[0][1], y1 = rings[rings.length - 1][1];
    for (let i = 0; i < rings.length - 1; i++) {
      const A0 = rings[i], B = rings[i + 1];
      const slope = (A0[0] - B[0]) / (B[1] - A0[1]);
      for (let s = 0; s < sides; s++) {
        const nm = (k) => {
          const a = (k / sides - 0.5) * Math.PI * 2;
          return V(Math.sin(a), slope, Math.cos(a)).normalize();
        };
        const uv = (k, y) => uvAt(area, k / sides, (y1 - y) / (y1 - y0));
        const a = at(A0, s), b = at(A0, s + 1), c = at(B, s + 1), d = at(B, s);
        this.tri(a, b, c, uv(s, a.y), uv(s + 1, b.y), uv(s + 1, c.y), nm(s), nm(s + 1), nm(s + 1));
        this.tri(a, c, d, uv(s, a.y), uv(s + 1, c.y), uv(s, d.y), nm(s), nm(s + 1), nm(s));
      }
    }
    return (i, out, capArea) =>
      this.poly(Array.from({ length: sides }, (_, s) => at(rings[i], s)), V(0, out, 0), capArea);
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    return m;
  }
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paintTexture(), roughness: 0.72, metalness: 0.22 });
  const root = new THREE.Group();
  root.name = "oil filter crusher";
  const body = new THREE.Group();
  body.rotation.y = THREE.MathUtils.degToRad(15);
  root.add(body);
  const add = (name, part) => body.add(part.mesh(name, mat));

  // ---- stand: angle-iron legs, foot plates, top plate, shelf ----
  const stand = new Part();
  const LX = 0.17, LZ = 0.175, F = 0.04, T = 0.007;
  let legNo = 0;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const bent = sx === 1 && sz === 1;
      // L section, outer corner at (0,0), flanges running inward
      const sec = [[0, 0], [F, 0], [F, T], [T, T], [T, F], [0, F]];
      const levels = bent
        ? [[0.008, 0.062, 0.03], [0.112, 0, 0], [0.43, 0, 0]]
        : [[0.008, 0, 0], [0.43, 0, 0]];
      const rings = levels.map(([y, ox, oz]) =>
        sec.map(([a, b]) => V(sx * (LX - a) + ox, y, sz * (LZ - b) + oz))
      );
      const u0 = (legNo++ * 0.19) % 0.55;
      const widths = [F, T, F - T, F - T, T, F];
      for (let i = 0; i < rings.length - 1; i++) {
        let run = 0;
        for (let k = 0; k < 6; k++) {
          const l = (k + 1) % 6;
          const pts = [rings[i][k], rings[i][l], rings[i + 1][l], rings[i + 1][k]];
          // outward normal of this side of the section
          const [a, b] = [sec[k], sec[l]];
          const out = V(sx * -(b[1] - a[1]), 0, sz * (b[0] - a[0]));
          const ua = u0 + run, ub = u0 + run + widths[k] * 2.6;
          run += widths[k] * 2.6;
          const v = (y) => 1 - y / 0.45;
          stand.poly(pts, out, A.legs, [
            uvAt(A.legs, ua % 1, v(pts[0].y)), uvAt(A.legs, ub % 1 || 1, v(pts[1].y)),
            uvAt(A.legs, ub % 1 || 1, v(pts[2].y)), uvAt(A.legs, ua % 1, v(pts[3].y)),
          ]);
        }
      }
      // welded foot plate, carried out with the bent leg
      const [, ox, oz] = levels[0];
      const cx = sx * (LX - 0.014) + ox, cz = sz * (LZ - 0.014) + oz, h = 0.031;
      const foot = (pts, out) =>
        stand.poly(pts, out, A.legs, pts.map((p, i) =>
          uvAt(A.legs, u0 + (i === 1 || i === 2 ? 0.3 : 0.02), i < 2 ? 0.995 : 0.95)
        ));
      const c = (i, y, j) => V(cx + i * h, y, cz + j * h);
      foot([c(-1, 0, 1), c(1, 0, 1), c(1, 0.009, 1), c(-1, 0.009, 1)], V(0, 0, 1));
      foot([c(1, 0, -1), c(-1, 0, -1), c(-1, 0.009, -1), c(1, 0.009, -1)], V(0, 0, -1));
      foot([c(1, 0, 1), c(1, 0, -1), c(1, 0.009, -1), c(1, 0.009, 1)], V(1, 0, 0));
      foot([c(-1, 0, -1), c(-1, 0, 1), c(-1, 0.009, 1), c(-1, 0.009, -1)], V(-1, 0, 0));
      foot([c(-1, 0.009, 1), c(1, 0.009, 1), c(1, 0.009, -1), c(-1, 0.009, -1)], V(0, 1, 0));
      foot([c(-1, 0, -1), c(1, 0, -1), c(1, 0, 1), c(-1, 0, 1)], V(0, -1, 0));
    }
  stand.box([-0.18, 0.43, -0.185], [0.18, 0.45, 0.185], A.dark);
  stand.box([-0.163, 0.12, -0.168], [0.163, 0.132, 0.168], A.dark);
  add("stand", stand);

  // ---- the box with its open chamber ----
  const box = new Part();
  const X = 0.16, Y0 = 0.45, Y1 = 0.79, ZF = 0.15, ZB = -0.15, C = 0.016;
  const IX = 0.122, IY0 = 0.53, IY1 = 0.73, IZ = -0.09;
  const outline = [
    [-X + C, Y0], [X - C, Y0], [X, Y0 + C], [X, Y1 - C],
    [X - C, Y1], [-X + C, Y1], [-X, Y1 - C], [-X, Y0 + C],
  ];
  const frontUV = (p) => uvAt(A.front, (p.x + X) / (2 * X), (Y1 - p.y) / (Y1 - Y0));
  const O = outline.map(([x, y]) => V(x, y, ZF));
  const I = [V(-IX, IY0, ZF), V(IX, IY0, ZF), V(IX, IY1, ZF), V(-IX, IY1, ZF)];
  for (const f of [
    [O[0], O[1], I[1], I[0]], [O[1], O[2], I[1]], [O[2], O[3], I[2], I[1]], [O[3], O[4], I[2]],
    [O[4], O[5], I[3], I[2]], [O[5], O[6], I[3]], [O[6], O[7], I[0], I[3]], [O[7], O[0], I[0]],
  ])
    box.poly(f, V(0, 0, 1), A.front, f.map(frontUV));
  for (let i = 1; i < 8; i++) { // side 0 is the bottom, resting on the stand
    const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % 8];
    const chamfer = i % 2 === 1;
    box.poly(
      [V(ax, ay, ZF), V(bx, by, ZF), V(bx, by, ZB), V(ax, ay, ZB)], V(by - ay, ax - bx, 0),
      chamfer ? A.edge : A.red,
      chamfer && [uvAt(A.edge, 0, 0), uvAt(A.edge, 1, 0), uvAt(A.edge, 1, 1), uvAt(A.edge, 0, 1)]
    );
  }
  box.poly([V(-X + C, Y0, ZF), V(X - C, Y0, ZF), V(X - C, Y0, ZB), V(-X + C, Y0, ZB)], V(0, -1, 0), A.red);
  box.poly(outline.map(([x, y]) => V(x, y, ZB)), V(0, 0, -1), A.red);
  const iq = (x, y, z) => V(x, y, z);
  box.poly([iq(-IX, IY0, ZF), iq(-IX, IY0, IZ), iq(-IX, IY1, IZ), iq(-IX, IY1, ZF)], V(1, 0, 0), A.inner);
  box.poly([iq(IX, IY0, ZF), iq(IX, IY0, IZ), iq(IX, IY1, IZ), iq(IX, IY1, ZF)], V(-1, 0, 0), A.inner);
  box.poly([iq(-IX, IY1, ZF), iq(IX, IY1, ZF), iq(IX, IY1, IZ), iq(-IX, IY1, IZ)], V(0, -1, 0), A.inner);
  box.poly([iq(-IX, IY0, ZF), iq(IX, IY0, ZF), iq(IX, IY0, IZ), iq(-IX, IY0, IZ)], V(0, 1, 0), A.inner);
  box.poly([iq(-IX, IY0, IZ), iq(IX, IY0, IZ), iq(IX, IY1, IZ), iq(-IX, IY1, IZ)], V(0, 0, 1), A.inner);
  // hinge lugs: the upper still holds the door, the lower is a broken stump
  box.box([-0.194, 0.700, 0.135], [-0.158, 0.728, 0.183], A.dark);
  box.box([-0.178, 0.535, 0.135], [-0.158, 0.563, 0.162], A.dark, "+x");
  add("box", box);

  // ---- drip plate, its lip standing out of the chamber ----
  const drip = new Part();
  {
    const y = 0.543, x = 0.112, zf = 0.172;
    const top = [V(-x, y, zf), V(x, y, zf), V(x, y, IZ), V(-x, y, IZ)];
    drip.poly(top, V(0, 1, 0), A.drip, [
      uvAt(A.drip, 0, 1), uvAt(A.drip, 1, 1), uvAt(A.drip, 1, 0), uvAt(A.drip, 0, 0),
    ]);
    const lip = [V(-x, IY0, zf), V(x, IY0, zf), V(x, y, zf), V(-x, y, zf)];
    drip.poly(lip, V(0, 0, 1), A.drip, [
      uvAt(A.drip, 0, 0.99), uvAt(A.drip, 1, 0.99), uvAt(A.drip, 1, 0.93), uvAt(A.drip, 0, 0.93),
    ]);
    for (const s of [-1, 1])
      drip.poly([V(s * x, IY0, zf), V(s * x, y, zf), V(s * x, y, IZ), V(s * x, IY0, IZ)], V(s, 0, 0), A.oily);
    drip.poly([V(-x, IY0, zf), V(x, IY0, zf), V(x, IY0, ZF), V(-x, IY0, ZF)], V(0, -1, 0), A.oily);
  }
  add("drip plate", drip);

  // ---- half-crushed filter can ----
  const CZ = 0.088;
  const can = new Part();
  can.turned(0, CZ, [
    [0.047, 0.543],
    [0.058, 0.565, -0.005, 0.002],
    [0.037, 0.580, 0.003, 0],
    [0.057, 0.605, 0.011, 0.002],
    [0.047, 0.635, 0.004, 0],
  ], 12, A.can);
  add("filter can", can);

  // ---- ram plate and rod ----
  const ram = new Part();
  const disc = ram.turned(0, CZ, [[0.061, 0.635], [0.061, 0.662]], 16, A.steel);
  disc(0, -1, A.steel);
  disc(1, 1, A.steel);
  ram.turned(0, CZ, [[0.024, 0.662], [0.024, IY1]], 8, A.cyl);
  add("ram", ram);

  // ---- tie-rod cylinder on top ----
  const cyl = new Part();
  cyl.box([-0.074, Y1, -0.074], [0.074, 0.822, 0.074], A.red, "-y");
  cyl.turned(0, 0, [[0.052, 0.822], [0.052, 0.932]], 14, A.cyl);
  cyl.box([-0.074, 0.932, -0.074], [0.074, 0.972, 0.074], A.red);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      cyl.tube([V(sx * 0.058, 0.822, sz * 0.058), V(sx * 0.058, 0.932, sz * 0.058)], 0.008, 3, A.steel);
  cyl.tube([V(0, 0.972, 0), V(0, 0.988, 0)], 0.022, 6, A.steel, { end: true });
  add("cylinder", cyl);

  // ---- valve block and its steel pipe to the cylinder head ----
  const valve = new Part();
  valve.box([X, 0.565, 0.0], [0.205, 0.65, 0.09], A.dark, "-x");
  valve.tube([V(0.205, 0.61, 0.05), V(0.224, 0.61, 0.05)], 0.024, 6, A.steel, { end: true });
  valve.tube(
    [V(0.184, 0.65, 0.022), V(0.184, 0.952, 0.022), V(0.074, 0.952, 0.022)],
    0.0095, 4, A.steel
  );
  add("valve", valve);

  const lever = new Part();
  const a = V(0.216, 0.61, 0.05), b = V(0.258, 0.715, 0.162);
  const dir = b.clone().sub(a).normalize();
  lever.tube([a, b], 0.008, 6, A.steel);
  lever.tube(
    [b.clone().addScaledVector(dir, -0.006), b.clone().addScaledVector(dir, 0.036)],
    [0.02, 0.025], 10, A.black, { start: true, end: true }
  );
  add("lever", lever);

  // ---- drain spout under the stand top, and the drip bucket ----
  const spout = new Part();
  spout.tube([V(0, 0.43, 0.065), V(0, 0.352, 0.065), V(0, 0.318, 0.104)], 0.019, 6, A.steel);
  spout.poly(
    Array.from({ length: 6 }, (_, i) => {
      const t = (i / 6) * Math.PI * 2;
      const n = V(0, -0.034, 0.039).normalize();
      const u = V(1, 0, 0), w = n.clone().cross(u);
      return V(0, 0.318, 0.104).addScaledVector(u, 0.019 * Math.cos(t)).addScaledVector(w, 0.019 * Math.sin(t));
    }),
    V(0, -0.65, 0.76), A.black
  );
  add("drain spout", spout);

  const pail = new Part();
  {
    const cz = 0.092, y0 = 0.132, y1 = 0.258;
    const ring = (h, y) => [V(-h, y, cz + h), V(h, y, cz + h), V(h, y, cz - h), V(-h, y, cz - h)];
    const bot = ring(0.064, y0), top = ring(0.074, y1), lip = ring(0.067, y1), floor = ring(0.059, y0 + 0.012);
    const outs = [V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      pail.poly([bot[i], bot[j], top[j], top[i]], outs[i], A.zinc);
      pail.poly([top[i], top[j], lip[j], lip[i]], V(0, 1, 0), A.zinc);
      pail.poly([floor[i], floor[j], lip[j], lip[i]], outs[i].clone().negate(), A.oily);
    }
    pail.poly(floor, V(0, 1, 0), A.oily);
    pail.poly(bot, V(0, -1, 0), A.zinc);
  }
  add("drip bucket", pail);

  // ---- guard door, hanging from its top hinge ----
  const door = new Part();
  {
    // local: hinge pin at the origin, door running +x, inside face -z
    const x0 = 0.022, x1 = 0.278, y1 = 0.022, y0 = -0.192, w = 0.03, t = 0.007;
    const ring = (x0, x1, y0, y1, z) => [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)];
    const of = ring(x0, x1, y0, y1, t), ob = ring(x0, x1, y0, y1, -t);
    const nf = ring(x0 + w, x1 - w, y0 + w, y1 - w, t), nb = ring(x0 + w, x1 - w, y0 + w, y1 - w, -t);
    const outs = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      door.poly([of[i], of[j], nf[j], nf[i]], V(0, 0, 1), A.red);
      door.poly([ob[i], ob[j], nb[j], nb[i]], V(0, 0, -1), A.red);
      door.poly([of[i], of[j], ob[j], ob[i]], outs[i], A.edge,
        [uvAt(A.edge, 0.1, 0), uvAt(A.edge, 0.1, 1), uvAt(A.edge, 0.9, 1), uvAt(A.edge, 0.9, 0)]);
      door.poly([nf[i], nf[j], nb[j], nb[i]], outs[i].clone().negate(), A.red);
    }
    for (const x of [0.115, 0.185])
      door.tube([V(x, y0 + w, 0), V(x, y1 - w, 0)], 0.007, 3, A.steel);
    // hinge strap and knuckle; the lower strap tore off with its lug
    door.box([0.006, -0.012, -0.005], [x0, 0.012, 0.005], A.dark, "+x");
    door.tube([V(0, -0.022, 0), V(0, 0.022, 0)], 0.011, 5, A.steel, { start: true, end: true });
  }
  const d = door.mesh("guard door", mat);
  d.position.set(-0.188, 0.714, 0.179);
  d.quaternion
    .setFromAxisAngle(V(0, 1, 0), THREE.MathUtils.degToRad(-122))
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), THREE.MathUtils.degToRad(-19)));
  body.add(d);

  return root;
}
