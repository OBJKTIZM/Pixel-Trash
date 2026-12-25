import * as THREE from "three";

// A two-button ball mouse, 62 x 105 x 36 mm. All sizes below are millimetres.
// The nose (buttons, cord) faces +Z; the user's left button, at +X, has snapped off.

const S = 256;

// stations from palm to nose: z, half width, top height. One smooth curve, like a worn bar of soap.
const ST = [
  { z: -52, w: 14, h: 15 },
  { z: -47, w: 24, h: 26.5 },
  { z: -35, w: 29.5, h: 33.5 },
  { z: -18, w: 31, h: 36 },
  { z: -2, w: 30.5, h: 34 },
  { z: 11, w: 29.8, h: 30 }, // back of the buttons
  { z: 26, w: 28.6, h: 24.5 },
  { z: 41, w: 26.5, h: 19 }, // front of the buttons
  { z: 51, w: 17, h: 12 },
];
const BTN = 5; // the buttons cover two segments from here
const GAP = 0.75; // half the gap between the buttons
const seamY = (h) => Math.min(h / 3, 11); // where the two shells meet

// cross section, +X bottom, over the top, to -X bottom
function ring(i) {
  const { z, w, h } = ST[i];
  const sy = seamY(h);
  // on the buttons the top point is the edge of the gap: the lost button's opening mirrors the other
  const tx = i >= BTN && i <= BTN + 2 ? GAP : 0;
  return [
    [0.9 * w, 0, z], [w, sy, z], [0.87 * w, Math.max(0.7 * h, sy + 2), z], [0.5 * w, 0.93 * h, z], [tx, h, z],
    [-0.5 * w, 0.93 * h, z], [-0.87 * w, Math.max(0.7 * h, sy + 2), z], [-w, sy, z], [-0.9 * w, 0, z],
  ];
}

// ---------- noise ----------
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const fx = f(x - ix), fy = f(y - iy), fz = f(z - iz);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
    l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy),
    fz
  );
}
const fbm = (p, s, o = 0) =>
  0.6 * noise(p[0] / s + o, p[1] / s, p[2] / s) +
  0.28 * noise(p[0] / s * 2.3, p[1] / s * 2.3 + o, p[2] / s * 2.3) +
  0.12 * noise(p[0] / s * 5.1, p[1] / s * 5.1, p[2] / s * 5.1 + o);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// distance from a point to a polyline, and how far above it the point is
function segDist(p, pts) {
  let best = 1e9, side = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const t = clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2));
    const d = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
    if (d < best) { best = d; side = p[1] - (a[1] + ab[1] * t); }
  }
  return [best, side];
}

export default function make() {
  const rings = ST.map((_, i) => ring(i));
  const faces = []; // { v: [p,p,p], uv: [[u,v]..], kind, mesh, hard }

  function tri(mesh, kind, v, uv, hint, extra = {}) {
    const a = new THREE.Vector3(...v[0]);
    const n = new THREE.Vector3(...v[1]).sub(a).cross(new THREE.Vector3(...v[2]).sub(a));
    if (n.dot(new THREE.Vector3(...hint)) < 0) {
      v = [v[0], v[2], v[1]]; uv = [uv[0], uv[2], uv[1]]; n.negate();
      if (extra.depthUV) extra = { ...extra, depthUV: [extra.depthUV[0], extra.depthUV[2], extra.depthUV[1]] };
    }
    faces.push({ v, uv, kind, mesh, n: n.normalize(), ...extra });
  }

  // ---------- shell unwrap: length along the top, width around the section ----------
  const along = [0];
  for (let i = 1; i < ST.length; i++)
    along.push(along[i - 1] + Math.hypot(ST[i].z - ST[i - 1].z, ST[i].h - ST[i - 1].h));
  const around = rings.map((r) => {
    const a = [0];
    for (let k = 1; k < 9; k++) a.push(a[k - 1] + Math.hypot(r[k][0] - r[k - 1][0], r[k][1] - r[k - 1][1]));
    const mid = a[4];
    return a.map((v) => v - mid);
  });
  const KU = 204 / along[along.length - 1];
  const maxA = Math.max(-around[3][0], around[3][8]);
  const KV = 92 / maxA;
  const suv = (i, k) => [3 + along[i] * KU, 95 + around[3][k] * KV]; // straight seam lines

  const out = (c) => [c[0], c[1] - 10, 0];
  const centre = (v) => [0, 1, 2].map((j) => (v[0][j] + v[1][j] + v[2][j]) / 3);

  for (let i = 0; i < ST.length - 1; i++) {
    for (let k = 0; k < 8; k++) {
      const onButton = i === BTN || i === BTN + 1;
      if (onButton && (k === 2 || k === 3)) continue; // the lost button
      const mesh = onButton && (k === 4 || k === 5) ? "button" : "body";
      const q = [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]];
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        const v = t.map((j) => rings[q[j][0]][q[j][1]]);
        tri(mesh, "shell", v, t.map((j) => suv(...q[j])), out(centre(v)));
      }
    }
  }

  // end caps
  const cap = (i, dir, ox, oy, sc) => {
    const r = rings[i];
    const uv = (p) => [ox + p[0] * sc * dir, oy - p[1] * sc];
    const tris = THREE.ShapeUtils.triangulateShape(r.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const t of tris) tri("body", "cap", t.map((j) => r[j]), t.map((j) => uv(r[j])), [0, 0, dir]);
  };
  cap(0, -1, 232, 28, 1.1);
  cap(ST.length - 1, 1, 232, 54, 1.1);

  // flat underside
  const foot = [...rings.map((r) => r[0]), ...rings.map((r) => r[8]).reverse()];
  const footUV = (p) => [130 + p[2] * 0.56, 237 + p[0] * 0.54];
  for (const t of THREE.ShapeUtils.triangulateShape(foot.map((p) => new THREE.Vector2(p[0], p[2])), []))
    tri("body", "bottom", t.map((j) => foot[j]), t.map((j) => footUV(foot[j])), [0, -1, 0]);

  // ---------- the lost button: the other button's outline, mirrored ----------
  const rim = [
    ...[0, 1, 2].map((j) => rings[BTN + j][4]), rings[BTN + 2][3],
    ...[2, 1, 0].map((j) => rings[BTN + j][2]), rings[BTN][3],
  ];
  const FY = 11.3;
  const hc = [13, FY, 26];
  const floor = rim.map((p) => {
    const dx = hc[0] - p[0], dz = hc[2] - p[2], d = Math.hypot(dx, dz);
    return [p[0] + (dx / d) * 1.5, FY, p[2] + (dz / d) * 1.5];
  });
  const lens = rim.map((p, i) => Math.hypot(...p.map((c, j) => rim[(i + 1) % rim.length][j] - c)));
  const total = lens.reduce((a, b) => a + b, 0);
  let run = 0;
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    const u0 = 69 + (run / total) * 184;
    run += lens[i];
    const u1 = 69 + (run / total) * 184;
    const q = [rim[i], rim[j], floor[j], floor[i]];
    const uv = [[u0, 191], [u1, 191], [u1, 191 + (rim[j][1] - FY)], [u0, 191 + (rim[i][1] - FY)]];
    // depth below the rim, in mm, goes with each corner for the pale broken edge
    const depth = [0, 0, rim[j][1] - FY, rim[i][1] - FY];
    const mx = (rim[i][0] + rim[j][0]) / 2, mz = (rim[i][2] + rim[j][2]) / 2;
    let hx = -(rim[j][2] - rim[i][2]), hz = rim[j][0] - rim[i][0];
    if (hx * (hc[0] - mx) + hz * (hc[2] - mz) < 0) { hx = -hx; hz = -hz; }
    for (const t of [[0, 1, 2], [0, 2, 3]]) {
      tri("body", "wall", t.map((k) => q[k]), t.map((k) => uv[k]), [hx, 0.15, hz], { hard: true, depthUV: t.map((k) => depth[k]) });
    }
  }
  const floorUV = (p) => [4 + (30 - p[0]) * 1.9, 192 + (p[2] - 9) * 1.55];
  for (const t of THREE.ShapeUtils.triangulateShape(floor.map((p) => new THREE.Vector2(p[0], p[2])), []))
    tri("body", "floor", t.map((j) => floor[j]), t.map((j) => floorUV(floor[j])), [0, 1, 0], { hard: true });

  // micro switch standing on the little board
  {
    const x0 = 8.5, x1 = 16, z0 = 17, z1 = 28, y0 = FY, y1 = 15.8;
    const quad = (pts, uvr, hint, kind) => {
      const [u, v, w, h] = uvr;
      const uv = [[u, v], [u + w, v], [u + w, v + h], [u, v + h]];
      tri("body", kind, [pts[0], pts[1], pts[2]], [uv[0], uv[1], uv[2]], hint, { hard: true });
      tri("body", kind, [pts[0], pts[2], pts[3]], [uv[0], uv[2], uv[3]], hint, { hard: true });
    };
    quad([[x1, y1, z1], [x0, y1, z1], [x0, y1, z0], [x1, y1, z0]], [216, 68, 18, 26], [0, 1, 0], "swtop");
    const side = [214, 100, 22, 10];
    quad([[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]], side, [-1, 0, 0], "swside");
    quad([[x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [x1, y0, z0]], side, [1, 0, 0], "swside");
    quad([[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], side, [0, 0, -1], "swside");
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]], side, [0, 0, 1], "swside");
  }

  // ---------- paint ----------
  const BASE = [170, 165, 148]; // dull greyish old-paper beige
  const YELLOW = [171, 160, 131];
  const SIDE = [157, 156, 145];
  const LOWER = [146, 146, 138]; // the lower shell, a shade greyer
  const FILM = [105, 104, 96];
  const GRIME = [70, 64, 52];
  const GAPDARK = [46, 42, 36];
  const LIP = [200, 195, 176];

  const logo = document.createElement("canvas");
  logo.width = 160; logo.height = 40;
  const lg = logo.getContext("2d");
  lg.font = "bold 30px Helvetica, Arial, sans-serif";
  lg.textAlign = "center"; lg.textBaseline = "middle";
  lg.fillStyle = "#fff";
  lg.fillText("ORVEK", 80, 21);
  const logoPx = lg.getImageData(0, 0, 160, 40).data;

  // the seam all round the side
  const seamAt = (z) => {
    let i = 0;
    while (i < ST.length - 2 && z > ST[i + 1].z) i++;
    const t = clamp((z - ST[i].z) / (ST[i + 1].z - ST[i].z));
    return seamY(ST[i].h) + (seamY(ST[i + 1].h) - seamY(ST[i].h)) * t;
  };
  const zb = ST[BTN].z, zf = ST[BTN + 2].z;
  const line = (k) => [0, 1, 2].map((j) => rings[BTN + j][k]);

  const plastic = (p, n) => {
    let c = mix(SIDE, BASE, smooth(0.05, 0.75, n.y));
    const y = clamp(0.1 + 0.4 * n.y - 0.35 * n.x + (fbm(p, 34, 3) - 0.5) * 1.9);
    c = mix(c, YELLOW, y * smooth(-0.1, 0.8, n.y - 0.3 * n.x) * 0.9);
    const dy = p[1] - seamAt(p[2]);
    if (dy < 0) c = mix(c, LOWER, 0.85);
    c = mul(c, 1 + (fbm(p, 14, 11) - 0.5) * 0.11);
    // a crisp seam with a lit lip above it
    if (Math.abs(dy) < 0.6) c = mix(c, GRIME, 0.72);
    else if (dy > 0 && dy < 1.7) c = mix(c, LIP, 0.45);
    else if (dy < 0 && dy > -1.5) c = mix(c, GRIME, 0.22);
    return c;
  };

  const blob = (p, x, z, rx, rz) => clamp(1.25 - Math.hypot((p[0] - x) / rx, (p[2] - z) / rz));

  function shell(p, n) {
    let c = plastic(p, n);
    // a thin grey film where the palm and two fingers rested
    const g = Math.max(blob(p, 0, -24, 21, 23), blob(p, -13, 28, 9, 14), blob(p, 13, -1, 9, 13));
    if (g > 0 && p[1] > 14) {
      const m = smooth(0.05, 0.85, g + (fbm(p, 8, 7) - 0.5) * 0.55) * smooth(0, 0.25, g);
      c = mix(c, FILM, m * (0.5 + 0.22 * fbm(p, 2.6, 19)));
    }
    // the gaps round the buttons: straight and dark, a little grime held along them
    const gap = (d, half) => {
      c = mix(c, GRIME, (1 - smooth(half, half + 2.2, d)) * (0.18 + 0.3 * fbm(p, 4, 31)));
      if (d < half + 0.15) c = GAPDARK;
      else if (d < half + 1.1) c = mix(c, LIP, 0.35);
    };
    const shoulder = segDist(p, line(6))[0];
    const acrossX = 0.87 * 30;
    // down the middle
    if (p[2] > zb - GAP * 2 && p[2] < zf + 0.5) gap(Math.abs(p[0]), GAP);
    // across the back of both buttons
    if (Math.abs(p[0]) < acrossX && p[1] > seamAt(p[2]) + 3) gap(Math.abs(p[2] - (zb - GAP)), GAP);
    // the outer and front edge of the button that is left, and the front of the opening
    if (p[0] < 0 && p[2] > zb - 1) gap(shoulder, 0.55);
    if (p[2] > zb && p[1] > seamAt(p[2]) + 3 && p[0] < GAP) gap(Math.abs(p[2] - (zf + 0.6)), 0.55);
    // small worn print on the palm, read by the hand that held it
    const tx = 80 - p[0] * 7.4, ty = 20 - (p[2] + 30) * 7.4;
    if (tx >= 0 && tx < 158 && ty >= 0 && ty < 38 && p[1] > 20) {
      let a = 0;
      for (const [ox, oy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) {
        const j = ((Math.floor(ty) + oy) * 160 + Math.floor(tx) + ox) * 4 + 3;
        a += logoPx[j] / 1020;
      }
      c = mix(c, [66, 63, 55], a * (0.5 + 0.35 * smooth(0.3, 0.65, fbm(p, 3, 53))));
    }
    return c;
  }

  function paint(f, p, depth) {
    const n = f.n;
    if (f.kind === "shell") return shell(p, f.sn);
    if (f.kind === "cap") return plastic(p, f.sn);
    if (f.kind === "bottom") {
      let c = mul(plastic(p, n), 0.93);
      const r = Math.hypot(p[0], p[2] - 4);
      if (r < 17) c = mix(c, GRIME, r > 15 ? 0.7 : r > 13.8 ? -0.1 : 0.06);
      if (r < 9) c = mix([92, 91, 86], [128, 125, 116], smooth(9, 0, r));
      for (const [x, z] of [[-17, -36], [17, -36], [0, 40]]) if (Math.hypot(p[0] - x, p[2] - z) < 3) c = GRIME;
      for (const [x, z] of [[-18, 38], [18, 38], [0, -44]])
        if (Math.abs(p[0] - x) < 6 && Math.abs(p[2] - z) < 3.5) c = [96, 94, 86];
      if (Math.abs(p[0]) < 14 && p[2] > -34 && p[2] < -19) {
        c = [190, 187, 174];
        if (Math.abs(p[0]) < 11 && (Math.abs(p[2] + 29.5) < 1 || Math.abs(p[2] + 24) < 1) && noise(p[0] * 0.9, p[2], 1) > 0.35) c = [86, 81, 70];
      }
      return c;
    }
    if (f.kind === "wall") {
      // the shell's 2 mm broken edge, then the dim inside
      if (depth < 2) return mul(LIP, 0.97 + 0.06 * fbm(p, 3, 5));
      let c = mix([86, 82, 70], [56, 53, 45], smooth(2, 16, depth));
      return mix(c, [112, 110, 99], smooth(0.45, 0.8, fbm(p, 5, 61)) * 0.35);
    }
    if (f.kind === "floor") {
      let c = [56, 53, 45];
      const x = p[0], z = p[2];
      if (x > 4 && x < 22.5 && z > 14 && z < 39) {
        c = [80, 126, 82];
        if (x < 4.9 || z > 37.9) c = [128, 150, 108];
        // copper tracks and solder
        for (const [ax, az, bx, bz] of [[20, 15, 20, 27], [20, 27, 17, 33], [6.5, 16, 6.5, 24], [6.5, 24, 12, 33], [19.5, 31, 19.5, 39]])
          if (segDist([x, 0, z], [[ax, 0, az], [bx, 0, bz]])[0] < 0.65) c = [126, 151, 96];
        for (const [sx, sz] of [[20, 16], [6.5, 16], [19.5, 36], [11, 34.5], [15, 34.5]])
          if (Math.hypot(x - sx, z - sz) < 1.3) c = [170, 170, 156];
      }
      return mix(c, [124, 122, 108], smooth(0.42, 0.85, fbm(p, 6, 71)) * 0.45);
    }
    if (f.kind === "swtop") {
      let c = [40, 39, 36];
      if (Math.abs(p[0] - 12.2) < 1.5 && Math.abs(p[2] - 24.5) < 1.8) c = [112, 109, 100];
      return mix(c, [124, 122, 108], smooth(0.55, 0.85, fbm(p, 3, 73)) * 0.3);
    }
    if (f.kind === "swside") return p[1] < 12.4 ? [156, 155, 142] : p[1] > 15 ? [80, 78, 70] : [33, 32, 30];
    return BASE;
  }

  // smooth normals on the shell, hard at real folds
  const key = (p) => p.map((c) => Math.round(c * 100)).join(",");
  const at = new Map();
  for (const f of faces)
    if (!f.hard) f.v.forEach((p) => { const k = key(p); if (!at.has(k)) at.set(k, []); at.get(k).push(f); });
  for (const f of faces) {
    f.vn = f.v.map((p) => {
      if (f.hard) return f.n.clone();
      const sum = new THREE.Vector3();
      for (const g of at.get(key(p))) {
        if (g.n.dot(f.n) < Math.cos((58 * Math.PI) / 180)) continue;
        const i = g.v.findIndex((q) => key(q) === key(p));
        const a = new THREE.Vector3(...g.v[(i + 1) % 3]).sub(new THREE.Vector3(...p));
        const b = new THREE.Vector3(...g.v[(i + 2) % 3]).sub(new THREE.Vector3(...p));
        sum.addScaledVector(g.n, a.angleTo(b));
      }
      return sum.normalize();
    });
    f.sn = f.vn[0].clone().add(f.vn[1]).add(f.vn[2]).normalize();
  }

  // rasterise every face into the one texture, painting from its place in 3D
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g2 = canvas.getContext("2d");
  const img = g2.createImageData(S, S);
  const best = new Float32Array(S * S).fill(-3);
  // the shell normal, blended across the face, so the sides grey off without steps
  const nAt = (f, l) => new THREE.Vector3()
    .addScaledVector(f.vn[0], clamp(l[0])).addScaledVector(f.vn[1], clamp(l[1])).addScaledVector(f.vn[2], clamp(l[2])).normalize();
  for (const f of faces) {
    const [a, b, c] = f.uv;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 3)), x1 = Math.min(S - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 3));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 3)), y1 = Math.min(S - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 3));
    // height of each corner over its far edge, to measure how far outside a texel is, in px
    const hs = [[b, c], [c, a], [a, b]].map(([p, q]) => Math.abs(den) / Math.hypot(q[0] - p[0], q[1] - p[1]));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const l0 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / den;
        const l1 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / den;
        const l = [l0, l1, 1 - l0 - l1];
        const score = Math.min(0, l[0] * hs[0], l[1] * hs[1], l[2] * hs[2]);
        const at2 = y * S + x;
        if (score <= best[at2] || score < -2.5) continue;
        best[at2] = score;
        const p = [0, 1, 2].map((j) => l[0] * f.v[0][j] + l[1] * f.v[1][j] + l[2] * f.v[2][j]);
        const depth = f.depthUV ? l[0] * f.depthUV[0] + l[1] * f.depthUV[1] + l[2] * f.depthUV[2] : 0;
        if (f.kind === "shell" || f.kind === "cap") f.sn = nAt(f, l);
        const col = paint(f, p, depth);
        const grain = 1 + (hash(x, y, 9) - 0.5) * 0.085 + (noise(x / 2.3, y / 2.3, 4) - 0.5) * 0.05;
        for (let j = 0; j < 3; j++) img.data[at2 * 4 + j] = clamp(col[j] * grain, 0, 255);
        img.data[at2 * 4 + 3] = 255;
      }
  }

  // ---------- cord stub: from the nose down to the ground, cut short ----------
  const path = [[0, 6.5, 49.5], [0.2, 6, 55.5], [1.5, 2.7, 60.3], [6.5, 1.9, 61.8], [20, 1.9, 58.5]].map((p) => new THREE.Vector3(...p));
  const radius = [3.6, 2.9, 2, 1.9, 1.9];
  const N = 4;
  const rows = path.map((p, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[i]).normalize();
    if (i > 0) t.add(p.clone().sub(path[i - 1]).normalize()).normalize();
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(t, -t.y).normalize();
    const sd = new THREE.Vector3().crossVectors(t, up);
    return Array.from({ length: N + 1 }, (_, k) => {
      const a = (k / N) * Math.PI * 2;
      const n = up.clone().multiplyScalar(-Math.cos(a)).addScaledVector(sd, Math.sin(a));
      return { p: p.clone().addScaledVector(n, radius[i]).toArray(), n, t };
    });
  });
  // cord strip in the texture: around across, length down
  const cuv = (i, k) => [241 + (k / N) * 13, 66 + i * 18];
  for (let y = 64; y < 142; y++)
    for (let x = 239; x < 256; x++) {
      const i = y * S + x;
      const soft = 1 + (noise(x / 9, y / 9, 2) - 0.5) * 0.16 + (hash(x, y, 9) - 0.5) * 0.08;
      const ribs = y < 84 ? [1.12, 1, 0.62, 0.8, 1][y % 5] : 1; // ribbed collar
      [126, 126, 119].forEach((v, j) => (img.data[i * 4 + j] = clamp(v * soft * ribs, 0, 255)));
      img.data[i * 4 + 3] = 255;
    }
  // the cut end: dark sheath and a few copper cores
  for (let y = 146; y < 163; y++)
    for (let x = 240; x < 256; x++) {
      const i = y * S + x;
      const copper = [[245.5, 152], [250.5, 152], [248, 156.5]].some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 2.1);
      const col = copper ? [158, 114, 76] : Math.hypot(x - 248, y - 154) > 5 ? [118, 118, 110] : [54, 49, 41];
      col.forEach((v, j) => (img.data[i * 4 + j] = v));
      img.data[i * 4 + 3] = 255;
    }
  for (let i = 3; i < img.data.length; i += 4)
    if (!img.data[i]) { img.data[i - 3] = BASE[0]; img.data[i - 2] = BASE[1]; img.data[i - 1] = BASE[2]; img.data[i] = 255; }
  g2.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0 });

  const buffers = {};
  const push = (mesh, p, n, uv) => {
    const b = (buffers[mesh] ||= { p: [], n: [], uv: [] });
    b.p.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
    b.n.push(n.x, n.y, n.z);
    b.uv.push(uv[0] / S, uv[1] / S);
  };
  for (const f of faces) f.v.forEach((p, i) => push(f.mesh, p, f.vn[i], f.uv[i]));

  for (let i = 0; i < path.length - 1; i++)
    for (let k = 0; k < N; k++) {
      const q = [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]];
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        let v = t.map((j) => q[j]);
        const [a, b, c] = v.map(([r, s]) => new THREE.Vector3(...rows[r][s].p));
        if (b.sub(a).cross(c.sub(a)).dot(rows[v[0][0]][v[0][1]].n.clone().add(rows[v[2][0]][v[2][1]].n)) < 0)
          v = [v[0], v[2], v[1]];
        for (const [r, s] of v) push("cord", rows[r][s].p, rows[r][s].n, cuv(r, s));
      }
    }
  const end = rows[rows.length - 1];
  for (let k = 1; k < N - 1; k++) {
    let v = [0, k, k + 1];
    const [a, b, c] = v.map((s) => new THREE.Vector3(...end[s].p));
    if (b.sub(a).cross(c.sub(a)).dot(end[0].t) < 0) v = [0, k + 1, k];
    for (const s of v) {
      const a2 = (s / N) * Math.PI * 2;
      push("cord", end[s].p, end[0].t, [248 + Math.sin(a2) * 7, 154 + Math.cos(a2) * 7]);
    }
  }

  const group = new THREE.Group();
  group.name = "computer mouse";
  for (const [name, b] of Object.entries(buffers)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
