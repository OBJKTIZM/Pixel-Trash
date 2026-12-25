import * as THREE from "three";

// Firewood rack: two leaning square-tube end frames, two bottom rails, cross feet, seven split logs.

const T = 0.032;            // tube section
const ZF = 0.155;           // uprights and rails, front and back
const BASE = 0.51;          // upright centre at ground, each side
const TOP = 1.18 - T / 2;   // top bar centre height
const BEND = 0.085;         // top corner radius
const RAIL_Y = 0.145;       // rail centre height
const BOW = 0.068;          // sag of the front rail
const LEAN = { [-1]: Math.tan(2.6 * Math.PI / 180), [1]: Math.tan(7.8 * Math.PI / 180) };
const YAW = 15 * Math.PI / 180;

/* ---------- noise ---------- */
function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s = 0) => noise(x, y, s) * 0.57 + noise(x * 2.1, y * 2.1, s + 1) * 0.29 + noise(x * 4.3, y * 4.3, s + 2) * 0.14;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/* ---------- wedge shapes (apex at 0,0, bark arc centred on +Y) ---------- */
const SHAPES = [
  { R: 0.130, span: 92,  j: [1.00, 1.04, 0.97, 1.02, 0.96, 0.99] },
  { R: 0.116, span: 122, j: [0.97, 1.01, 1.04, 0.98, 1.02, 0.96] },
  { R: 0.142, span: 70,  j: [1.01, 0.97, 1.02, 1.00, 0.96, 0.99] },
  { R: 0.122, span: 104, j: [0.96, 1.00, 0.98, 1.05, 1.01, 0.97] },
  { R: 0.102, span: 180, j: [1.00, 0.97, 1.02, 1.03, 0.98, 1.00] }, // half round
];
function sector(shape) {
  const pts = [[0, 0]];
  for (let i = 0; i < 6; i++) {
    const a = (90 + shape.span / 2 - shape.span * i / 5) * Math.PI / 180;
    pts.push([Math.cos(a) * shape.R * shape.j[i], Math.sin(a) * shape.R * shape.j[i]]);
  }
  return pts; // apex, then arc from left to right
}

/* ---------- texture ---------- */
const STEEL = hex(0x302f2e), RUST = hex(0x6b4c39), RUST_D = hex(0x4e382b);
const SPLIT = hex(0x857966), GREY = hex(0x7d776c), BARK = hex(0x51473c), BARK_D = hex(0x332d27), END = hex(0x897b66);

const AREA = {
  frame: { x: 8, y: 8, w: 1008, h: 64 },
  rail: { x: 8, y: 88, w: 1008, h: 64 },
  foot: { x: 8, y: 168, w: 400, h: 64 },
  cap: { x: 432, y: 168, w: 64, h: 64 },
  split: [0, 1, 2, 3].map(i => ({ x: 8 + (i % 2) * 512, y: 248 + Math.floor(i / 2) * 144, w: 496, h: 128 })),
  bark: [0, 1].map(i => ({ x: 8 + i * 512, y: 536, w: 496, h: 200 })),
  end: [0, 1, 2, 3, 4].map(i => ({ x: 8 + i * 204, y: 752, w: 188, h: 184 })),
};

function steelPixel(px, py, rust) {
  let c = mul(STEEL, 1 + (hash(px, py, 5) - 0.5) * 0.09 + (fbm(px / 70, py / 22, 9) - 0.5) * 0.16);
  // ragged, soft-edged film
  const n = (fbm(px / 26, py / 9, 21) - 0.5) * 0.95 + (noise(px / 5, py / 4, 31) - 0.5) * 0.3;
  const a = smooth(0.22, 0.72, rust + n * smooth(0.0, 0.3, rust));
  if (a > 0) {
    let r = mix(RUST_D, RUST, smooth(0.3, 0.7, fbm(px / 14, py / 10, 41)));
    r = mul(r, 1 + (hash(px >> 1, py >> 1, 43) - 0.5) * 0.14);
    c = mix(c, r, a * 0.94);
  }
  return c;
}

function makeTexture(info) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  g.fillStyle = "#4a433a"; g.fillRect(0, 0, 1024, 1024);
  const img = g.getImageData(0, 0, 1024, 1024), d = img.data;
  const paint = (A, fn, pad = 6) => {
    for (let y = -pad; y < A.h + pad; y++) for (let x = -pad; x < A.w + pad; x++) {
      const lx = clamp(x, 0, A.w - 1), ly = clamp(y, 0, A.h - 1);
      const c = fn(lx, ly);
      const o = ((A.y + y) * 1024 + A.x + x) * 4;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  };

  // end frames: u runs along the whole bent tube; welds at both feet and both rail joints
  paint(AREA.frame, (x, y) => {
    const s = x / AREA.frame.w * info.frameLen;
    const e = Math.min(s, info.frameLen - s);              // distance above a foot
    const foot = 1.02 - e / 0.25;
    const weld = 0.92 - Math.abs(e - (RAIL_Y - T)) / 0.13;
    return steelPixel(x, y + 8, clamp(Math.max(foot, weld), 0, 1));
  });
  paint(AREA.rail, (x, y) => {
    const s = x / AREA.rail.w * info.railLen;
    const e = Math.min(s, info.railLen - s);
    return steelPixel(x + 300, y + 88, clamp(0.95 - e / 0.17));
  });
  paint(AREA.foot, (x, y) => {
    const z = (x / AREA.foot.w - 0.5) * 0.38;
    const weld = 1.0 - Math.abs(Math.abs(z) - ZF) / 0.12;
    return steelPixel(x + 77, y + 168, clamp(Math.max(weld, 0.52)));
  });
  paint(AREA.cap, (x, y) => {
    const edge = Math.min(x, y, 63 - x, 63 - y);
    let c = steelPixel(x + 11, y + 201, 0.62);
    if (edge < 9) c = mul(c, 1.16); else if (edge < 16) c = mul(c, 0.72); // open tube end, plugged
    return c;
  });

  // split faces: straight grain along the length, paler ends, a few hairline checks
  AREA.split.forEach((A, k) => {
    const checks = [
      { v: 0.34 + 0.1 * hash(k, 1), from: 0, len: 0.34 + 0.2 * hash(k, 2) },
      { v: 0.68 - 0.08 * hash(k, 3), from: 1, len: 0.2 + 0.2 * hash(k, 4) },
    ];
    paint(A, (x, y) => {
      const u = x / A.w, v = y / A.h;
      const wander = (noise(x / 150, k * 7, 3) - 0.5) * 9;
      const yy = y + wander;
      let c = mix(SPLIT, GREY, smooth(0.35, 0.75, fbm(x / 160, y / 55, 50 + k)));
      c = mul(c, 1 + (noise(x / 90, yy / 3.2, 60 + k) - 0.5) * 0.24 + (noise(x / 40, yy / 9, 70 + k) - 0.5) * 0.15
        + (hash(x, y, 80) - 0.5) * 0.06 + (fbm(x / 110, y / 60, 90 + k) - 0.5) * 0.12);
      const end = Math.min(x, A.w - x);
      c = mul(c, 1 + 0.11 * (1 - smooth(0, 60, end + (noise(y / 8, k, 4) - 0.5) * 30)));
      for (const ck of checks) {
        const along = ck.from ? 1 - u : u;
        if (along > ck.len) continue;
        const w = 2.6 * (1 - along / ck.len) + 0.3;
        const dist = Math.abs(yy - ck.v * A.h - wander * 0.3);
        if (dist < w + 1.5) c = mix(c, BARK_D, 0.82 * (1 - smooth(w * 0.4, w + 1.5, dist)));
      }
      // bark still clinging along the outer edge
      const rim = A.h - 1 - y;
      return mix(c, BARK, 1 - smooth(1, 4 + 5 * noise(x / 22, k, 6), rim));
    });
  });

  // bark: short broken furrows along the length, darker where it turns under
  AREA.bark.forEach((A, k) => {
    const furrow = (x, y) => {
      const wy = y + (noise(x / 60, y / 40, 12 + k) - 0.5) * 7;
      const n = noise(x / 125, wy / 11, 100 + k) * 0.74 + noise(x / 34, wy / 5, 101 + k) * 0.26;
      return 1 - smooth(0.27, 0.45, n);
    };
    paint(A, (x, y) => {
      const groove = furrow(x, y);
      let c = mix(BARK, GREY, 0.5 * smooth(0.45, 0.75, fbm(x / 120, y / 80, 110 + k)));
      c = mul(c, (k ? 0.92 : 1.05) * (1 + (fbm(x / 28, y / 14, 120 + k) - 0.5) * 0.26 + (hash(x, y, 130) - 0.5) * 0.09));
      c = mix(c, BARK_D, groove * 0.72);
      c = mul(c, 1 + 0.14 * furrow(x, y + 4) * (1 - groove));
      return mul(c, 0.74 + 0.26 * smooth(0, 22, Math.min(y, A.h - 1 - y)));
    });
  });

  // end grain: rings round the pith, a bark rim on the round side, two checks
  AREA.end.forEach((A, k) => {
    const sh = SHAPES[k], pts = info.map[k];
    const arc = sector(sh).slice(1);
    paint(A, (x, y) => {
      const [mx, my] = pts.toLocal(x, y);
      const r = Math.hypot(mx, my), a = Math.atan2(my, mx);
      const wob = (noise(a * 5, r * 40, 140 + k) - 0.5) * 0.008;
      const rr = (r + wob) / 0.0135;
      const ring = smooth(0.55, 0.92, rr - Math.floor(rr));
      let c = mix(END, GREY, 0.7 * smooth(0.38, 0.72, fbm(x / 50, y / 50, 150 + k)));
      c = mul(c, 1 - 0.13 * ring + (hash(x, y, 160) - 0.5) * 0.09 + (fbm(x / 24, y / 24, 170 + k) - 0.5) * 0.14);
      c = mul(c, 0.84 + 0.16 * smooth(0.0, 0.045, r));
      for (const [f, len] of [[0.32, 0.85], [0.7, 0.55]]) {
        const ca = (90 + sh.span / 2 - sh.span * f) * Math.PI / 180;
        const t = r / (sh.R * len);
        if (t > 1) continue;
        const off = Math.abs(Math.sin(a - ca) * r + (noise(r * 90, k, 8) - 0.5) * 0.004);
        const w = 0.0028 * (1 - t) + 0.0002;
        c = mix(c, BARK_D, 0.85 * (1 - smooth(w * 0.4, w * 1.6, off)));
      }
      let dmin = 9;
      for (let i = 0; i < 5; i++) {
        const [ax, ay] = arc[i], [bx, by] = arc[i + 1];
        const t = clamp(((mx - ax) * (bx - ax) + (my - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
        dmin = Math.min(dmin, Math.hypot(mx - ax - (bx - ax) * t, my - ay - (by - ay) * t));
      }
      const thick = 0.010 + 0.006 * noise(a * 9, k, 9);
      const bk = 1 - smooth(thick - 0.002, thick + 0.002, dmin);
      return mix(c, mul(BARK, 0.86 + 0.3 * noise(x / 6, y / 6, 180)), bk);
    });
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const uvPx = (px, py) => [px / 1024, 1 - py / 1024];

/* ---------- geometry helpers ---------- */
function builder() {
  const P = [], N = [], U = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const api = {
    tri(a, b, c) {                 // each: {p, n, t}
      const e = sub(b.p, a.p), f = sub(c.p, a.p);
      const cr = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const s = [0, 1, 2].reduce((m, i) => m + cr[i] * (a.n[i] + b.n[i] + c.n[i]), 0);
      for (const v of s < 0 ? [a, c, b] : [a, b, c]) { P.push(...v.p); N.push(...v.n); U.push(...v.t); }
    },
    quad(a, b, c, d) { api.tri(a, b, c); api.tri(a, c, d); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      return g;
    },
  };
  return api;
}
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

// square tube through stations {c:[x,y,z], a:[..], b:[..]} (two half-axes), painted on a 4-band strip
function tube(B, st, area, shear = null) {
  const S = shear || ((p) => p), SN = shear ? shear.normal : ((n) => n);
  const faces = [
    { n: "a", s: 1, o: "b" }, { n: "b", s: 1, o: "a" }, { n: "a", s: -1, o: "b" }, { n: "b", s: -1, o: "a" },
  ];
  const total = st[st.length - 1].s;
  faces.forEach((f, band) => {
    const vert = (q, side) => {
      const n = q[f.n].map(v => v * f.s), o = q[f.o];
      const p = [0, 1, 2].map(i => q.c[i] + n[i] + o[i] * side);
      return {
        p: S(p), n: unit(SN(unit(n))),
        t: uvPx(area.x + q.s / total * area.w, area.y + band * 16 + (side < 0 ? 1.5 : 14.5)),
      };
    };
    for (let i = 0; i < st.length - 1; i++)
      B.quad(vert(st[i], -1), vert(st[i + 1], -1), vert(st[i + 1], 1), vert(st[i], 1));
  });
}

export default function make() {
  const h = T / 2;

  /* end frame path in the Z-Y plane */
  const path = [];
  const add = (z, y, nz, ny) => path.push({ z, y, nz, ny });
  add(ZF, T, 1, 0);
  for (let i = 0; i <= 4; i++) {
    const a = i / 4 * Math.PI / 2;
    add(ZF - BEND + Math.cos(a) * BEND, TOP - BEND + Math.sin(a) * BEND, Math.cos(a), Math.sin(a));
  }
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI / 2 + i / 4 * Math.PI / 2;
    add(-ZF + BEND + Math.cos(a) * BEND, TOP - BEND + Math.sin(a) * BEND, Math.cos(a), Math.sin(a));
  }
  add(-ZF, T, -1, 0);
  let len = 0;
  path.forEach((q, i) => { if (i) len += Math.hypot(q.z - path[i - 1].z, q.y - path[i - 1].y); q.s = len; });

  const inner = (side, y) => BASE + LEAN[side] * y - h;   // inner face of an upright
  const railLen = inner(-1, RAIL_Y) + inner(1, RAIL_Y);

  /* end-grain mapping: wedge coordinates to texture pixels */
  const map = SHAPES.map((sh, k) => {
    const A = AREA.end[k], pts = sector(sh);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys);
    const sc = Math.min((A.w - 12) / (x1 - x0), (A.h - 12) / y1);
    const cx = A.w / 2 - (x0 + x1) / 2 * sc, by = A.h - 6;
    return {
      toPx: (x, y) => [A.x + cx + x * sc, A.y + by - y * sc],
      toLocal: (px, py) => [(px - cx) / sc, (by - py) / sc],
    };
  });

  const tex = makeTexture({ frameLen: len, railLen, map });
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0 });

  /* ---------- rack ---------- */
  const R = builder();
  for (const side of [-1, 1]) {
    const k = LEAN[side];
    const shear = (p) => [p[0] + side * k * p[1], p[1], p[2]];
    shear.normal = (n) => [n[0], n[1] - side * k * n[0], n[2]];
    const st = path.map(q => ({ c: [side * BASE, q.y, q.z], a: [0, q.ny * h, q.nz * h], b: [h, 0, 0], s: q.s }));
    tube(R, st, AREA.frame, shear);

    // cross foot
    const fx = side * (BASE + k * T * 0.5), w = 0.022, z = 0.19;
    const foot = [-z, z].map(zz => ({ c: [fx, h, zz], a: [0, h, 0], b: [w, 0, 0], s: zz + z }));
    tube(R, foot, AREA.foot);
    for (const s of [-1, 1]) {
      const v = (dx, dy) => ({
        p: [fx + dx * w, h + dy * h, s * z], n: [0, 0, s],
        t: uvPx(AREA.cap.x + 32 + dx * 31, AREA.cap.y + 32 - dy * 31),
      });
      R.quad(v(-1, -1), v(1, -1), v(1, 1), v(-1, 1));
    }
  }

  // rails: the back one straight, the front one bowed down
  const xl = -inner(-1, RAIL_Y), xr = inner(1, RAIL_Y);
  const sag = (u) => BOW * Math.pow(Math.sin(Math.PI * clamp(u * 1.08 - 0.02)), 1.6);
  const railPts = (bowed) => {
    const n = bowed ? 8 : 1, out = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      out.push([xl + (xr - xl) * u, RAIL_Y - (bowed && i > 0 && i < n ? sag(u) : 0)]);
    }
    return out;
  };
  const rails = { front: railPts(true), back: railPts(false) };
  for (const [name, z] of [["front", ZF], ["back", -ZF]]) {
    const pts = rails[name];
    const st = pts.map(([x, y], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const t = unit([b[0] - a[0], b[1] - a[1], 0]);
      return { c: [x, y, z], a: [-t[1] * h, t[0] * h, 0], b: [0, 0, h], s: x - xl };
    });
    // cut the ends to the lean of the uprights
    for (const [q, side] of [[st[0], -1], [st[st.length - 1], 1]]) q.end = side;
    const S = (p) => {
      if (p[0] < xl + 0.002) return [-inner(-1, p[1]), p[1], p[2]];
      if (p[0] > xr - 0.002) return [inner(1, p[1]), p[1], p[2]];
      return p;
    };
    S.normal = (n) => n;
    for (const q of st) if (q.end) q.a = [0, h, 0];
    tube(R, st, AREA.rail, S);
  }

  /* ---------- logs ---------- */
  // all lie front to back. rot: turn of the wedge, degrees (0 = bark up, 180 = bark down)
  const LOGS = [
    // four side by side on the rails, flat face or bark down
    { s: 0, rot: -44, x: -0.318, z: [0.212, -0.190], split: 0, bark: 0 },
    { s: 4, rot: 180, x: -0.143, z: [0.198, -0.204], split: 1, bark: 1 },
    { s: 3, rot: 180, x:  0.063, z: [0.218, -0.184], split: 2, bark: 0 },
    { s: 1, rot: 29,  x:  0.257, z: [0.196, -0.202], split: 3, bark: 1 },
    // three in the dips
    { s: 2, rot: 0,   x: -0.246, z: [0.190, -0.208], split: 1, bark: 1, settle: true },
    { s: 3, rot: 180, x: -0.044, z: [0.214, -0.188], split: 3, bark: 0, settle: true },
    { s: 0, rot: -6,  x:  0.156, z: [0.200, -0.200], split: 0, bark: 1, settle: true },
  ];
  const span = (poly, x) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if (x < Math.min(a[0], b[0]) || x > Math.max(a[0], b[0]) || a[0] === b[0]) continue;
      const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    return hi === -Infinity ? null : [lo, hi];
  };
  const floorAt = (pts, x) => {
    for (let i = 0; i < pts.length - 1; i++)
      if (x >= pts[i][0] && x <= pts[i + 1][0])
        return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]) + h;
    return -Infinity;
  };
  const placed = [[], []];   // cross-sections of the laid logs at their front and back ends
  const END_Z = 0.2;
  const slopeAt = (pts, x) => {
    for (let i = 0; i < pts.length - 1; i++)
      if (x >= pts[i][0] && x <= pts[i + 1][0]) return Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
    return 0;
  };
  const logs = LOGS.map((L) => {
    const sh = SHAPES[L.s], local = sector(sh);
    const rails2 = [rails.front, rails.back];
    // cross-section at x, turned by rot, lowered onto whatever is under it
    const drop = (e, x0, rot) => {
      const c = Math.cos(rot), s = Math.sin(rot), cy = sh.R * (sh.span > 150 ? 0.42 : 0.6);
      const turned = local.map(([x, y]) => [x * c - (y - cy) * s, x * s + (y - cy) * c]);
      const xs = turned.map(p => p[0]), midX = (Math.min(...xs) + Math.max(...xs)) / 2;
      const poly = turned.map(([x, y]) => [x0 - midX + x, y]);
      const rail = rails2[e];
      let dy = -Infinity;
      for (const [x, y] of poly) dy = Math.max(dy, floorAt(rail, x) - y);
      for (const [x, y] of rail) { const r = span(poly, x); if (r) dy = Math.max(dy, y + h - r[0]); }
      for (const other of placed[e]) {
        for (const [x, y] of poly) { const r = span(other, x); if (r) dy = Math.max(dy, r[1] - y); }
        for (const [x, y] of other) { const r = span(poly, x); if (r) dy = Math.max(dy, y - r[0]); }
      }
      return { poly: poly.map(([x, y]) => [x, y + dy]), cy: dy }; // cy: height of the middle
    };
    let x = L.x, rot = L.rot * Math.PI / 180;
    if (L.settle) {          // let it roll and slide down into its dip
      let best = Infinity;
      for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
        const xi = L.x + i * 0.003, ri = L.rot * Math.PI / 180 + j * 1.5 * Math.PI / 180;
        const low = drop(0, xi, ri).cy + drop(1, xi, ri).cy + 0.02 * (Math.abs(i) + Math.abs(j)) / 100;
        if (low < best) { best = low; x = xi; rot = ri; }
      }
    }
    const at = [0, 1].map((e) => {
      const turn = L.settle ? 0 : slopeAt(rails2[e], x);   // flat on the bowed rail
      const d = drop(e, x, rot + turn);
      return d.poly;
    });
    // bottom logs were fitted over the rails, which are inside their ends: run the line on past them.
    // Upper logs were fitted end to end on the logs below.
    const zFit = L.settle ? END_Z : ZF;
    const along = (z) => {
      const u = (z + zFit) / (2 * zFit);
      return at[0].map((p, i) => [at[1][i][0] + (p[0] - at[1][i][0]) * u, at[1][i][1] + (p[1] - at[1][i][1]) * u]);
    };
    placed[0].push(along(END_Z)); placed[1].push(along(-END_Z));
    const ends = [along(L.z[0]), along(L.z[1])];

    const B = builder();
    const v3 = (e, i) => [ends[e][i][0], ends[e][i][1], L.z[e]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const mid = [0, 1, 2].map(i => [0, 1].reduce((m, e) => m + local.reduce((q, _, j) => q + v3(e, j)[i], 0), 0) / 14);
    const faceN = (i, j) => {
      const a = v3(0, i), b = v3(0, j), d = v3(1, i);
      let n = unit(cross(b.map((v, k) => v - a[k]), d.map((v, k) => v - a[k])));
      const out = a.map((v, k) => (v + b[k] + d[k] + v3(1, j)[k]) / 4 - mid[k]);
      if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(v => -v);
      return n;
    };
    const quad = (i, j, ni, nj, area, vi, vj) => {
      const q = (e, idx, n, v) => ({
        p: v3(e, idx), n, t: uvPx(area.x + 2 + (e ? area.w - 4 : 0), area.y + 2 + v * (area.h - 4)),
      });
      B.quad(q(0, i, ni, vi), q(1, i, ni, vi), q(1, j, nj, vj), q(0, j, nj, vj));
    };
    // two split faces
    const sa = AREA.split[L.split], sb = AREA.split[(L.split + 2) % 4];
    quad(0, 1, faceN(0, 1), faceN(0, 1), sa, 0, 1);
    quad(6, 0, faceN(6, 0), faceN(6, 0), sb, 1, 0);
    // bark, smooth round the arc
    const fn = []; for (let i = 1; i < 6; i++) fn[i] = faceN(i, i + 1);
    const vn = (i) => i === 1 ? fn[1] : i === 6 ? fn[5] : unit([0, 1, 2].map(k => fn[i - 1][k] + fn[i][k]));
    for (let i = 1; i < 6; i++) quad(i, i + 1, vn(i), vn(i + 1), AREA.bark[L.bark], (i - 1) / 5, i / 5);
    // sawn ends
    for (const e of [0, 1]) {
      const n = [0, 0, e ? -1 : 1];
      const q = (i) => ({ p: v3(e, i), n, t: uvPx(...map[L.s].toPx(...local[i])) });
      for (let i = 1; i < 6; i++) B.tri(q(0), q(i), q(i + 1));
    }
    return B.geometry();
  });

  /* ---------- assemble ---------- */
  const group = new THREE.Group();
  group.name = "firewood rack";
  const rack = new THREE.Mesh(R.geometry(), steel);
  rack.name = "rack";
  group.add(rack);
  logs.forEach((g, i) => {
    const m = new THREE.Mesh(g, wood);
    m.name = "log " + (i + 1);
    group.add(m);
  });
  const box = new THREE.Box3();
  group.children.forEach(m => { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
  const cx = (box.min.x + box.max.x) / 2;
  group.children.forEach(m => {
    m.geometry.translate(-cx, 0, 0).rotateY(YAW);
    m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
    m.castShadow = m.receiveShadow = true;
  });
  return group;
}
