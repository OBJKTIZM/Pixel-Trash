import * as THREE from "three";

// Potting soil bag, 720 x 420 x 155 mm, lying on its back.
// The sack is rings of one cross-section along X; both ends close to a flat
// crimped seam. The tear splits a path of mesh edges at the front right corner.

const TEX = 1024;
const SPAN = 0.76;                       // metres of length across the canvas
const TOP_PY0 = 6, TOP_PY1 = 830;        // canvas rows of the top and sides
const BOT_PY0 = 850, BOT_PY1 = 1018;     // canvas rows of the underside

// cross-section, front ground edge over the top to the back ground edge
const PROFILE = [[0.84, 0], [0.975, 0.19], [1.0, 0.46], [0.92, 0.74], [0.72, 0.915], [0.38, 0.985], [0, 1],
  [-0.38, 0.985], [-0.72, 0.915], [-0.92, 0.74], [-1.0, 0.46], [-0.975, 0.19], [-0.84, 0]];

// the top is tipped a few degrees to the front; the underside stays flat
const TIP = Math.tan(THREE.MathUtils.degToRad(5));

// x, half width, height: one gentle swell, a softer slump at the left end
const STATIONS = [
  { x: -0.318, w: 0.203, y: 0.012, closed: true },
  { x: -0.284, w: 0.195, H: 0.054, sag: 0 },
  { x: -0.228, w: 0.208, H: 0.080, sag: 0.004 },
  { x: -0.155, w: 0.213, H: 0.102, sag: 0.004 },
  { x: -0.075, w: 0.209, H: 0.129, sag: 0 },
  { x: 0.010, w: 0.206, H: 0.145, sag: 0 },
  { x: 0.100, w: 0.208, H: 0.148, sag: 0 },
  { x: 0.180, w: 0.208, H: 0.138, sag: 0 },
  { x: 0.224, w: 0.205, H: 0.121, sag: 0 },
  { x: 0.258, w: 0.200, H: 0.099, sag: 0 },
  { x: 0.290, w: 0.194, H: 0.064, sag: 0 },
  { x: 0.318, w: 0.203, y: 0.013, closed: true },
];

// arc length fractions of the profile on a typical section
const ARC = (() => {
  const s = [0];
  for (let k = 1; k < PROFILE.length; k++) {
    s.push(s[k - 1] + Math.hypot((PROFILE[k][0] - PROFILE[k - 1][0]) * 0.206,
      (PROFILE[k][1] - PROFILE[k - 1][1]) * 0.145));
  }
  return { f: s.map((v) => v / s[s.length - 1]), len: s[s.length - 1] };
})();

const uOf = (x) => (x + SPAN / 2) / SPAN;
const pxOf = (x) => uOf(x) * TEX;
const topPy = (f) => TOP_PY1 - f * (TOP_PY1 - TOP_PY0);
const uvTop = (x, k) => [uOf(x), 1 - topPy(ARC.f[k]) / TEX];
const uvPx = (px, py) => [px / TEX, 1 - py / TEX];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed) {
  const r = rng(seed);
  const g = Array.from({ length: 256 * 256 }, () => r());
  const at = (x, y) => g[((y & 255) << 8) | (x & 255)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
}

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (p, q, t) => { for (let i = 0; i < 3; i++) p[i] += (q[i] - p[i]) * t; };

function paintTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const PPM = TEX / SPAN;
  const PPMv = (TOP_PY1 - TOP_PY0) / ARC.len;

  g.fillStyle = "#4f5749";
  g.fillRect(0, 0, TEX, TEX);

  // printed old-paper panel, level along the bag
  const zToPy = (z) => (topPy(0) + topPy(1)) / 2 + z * PPMv;
  const px0 = pxOf(-0.188), px1 = pxOf(0.150), py0 = zToPy(-0.132), py1 = zToPy(0.128);
  g.fillStyle = "#918a76";
  g.beginPath();
  g.roundRect(px0, py0, px1 - px0, py1 - py0, 18);
  g.fill();
  g.strokeStyle = "#414a3d";
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(px0 + 13, py0 + 13, px1 - px0 - 26, py1 - py0 - 26, 10);
  g.stroke();

  const mid = (px0 + px1) / 2;
  const words = (text, py, cap, width) => {
    g.font = `900 ${Math.round(cap / 0.72)}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
    const m = g.measureText(text).width;
    g.save();
    g.translate(mid, py);
    g.scale(Math.min(1.08, width / m), 1);
    g.fillText(text, 0, 0);
    g.restore();
  };
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#2c3328";
  const wide = px1 - px0 - 62;
  words("POTTING", py0 + 0.091 * PPMv, 0.063 * PPMv, wide);
  words("SOIL", py0 + 0.171 * PPMv, 0.068 * PPMv, wide);
  g.fillRect(px0 + 40, py0 + 0.186 * PPMv, px1 - px0 - 80, 5);
  words("40 L", py0 + 0.240 * PPMv, 0.040 * PPMv, wide);

  // soft creases: a dim side and a lit side, thinning to nothing
  const crease = (x0, y0, x1, y1, width, bend) => {
    const n = 80;
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = x0 + dx * t + nx * bend * Math.sin(Math.PI * t);
      const y = y0 + dy * t + ny * bend * Math.sin(Math.PI * t);
      const w = width * (1 - t * 0.75);
      const a = 0.062 * Math.min(1, t * 6) * (1 - t);
      for (const [off, col] of [[-0.55, "214,216,190"], [0.55, "14,18,10"]]) {
        const cx = x + nx * w * off, cy = y + ny * w * off;
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, w);
        gr.addColorStop(0, `rgba(${col},${a * 1.35})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr;
        g.fillRect(cx - w, cy - w, w * 2, w * 2);
      }
    }
  };
  for (const side of [-1, 1]) {
    for (const f of [0.17, 0.83]) {
      const cx = pxOf(side * 0.314), cy = topPy(f);
      const dirY = f < 0.5 ? -1 : 1;                 // towards the middle on canvas
      crease(cx, cy, cx - side * 0.125 * PPM, cy + dirY * 0.075 * PPMv, 19, side * 9);
      crease(cx, cy + dirY * 34, cx - side * 0.055 * PPM, cy + dirY * 0.155 * PPMv, 15, -side * 7);
      crease(cx, cy - dirY * 22, cx - side * 0.105 * PPM, cy - dirY * 4, 13, side * 5);
    }
  }
  // slack folds in the half empty part
  crease(pxOf(-0.262), topPy(0.73), pxOf(-0.09), topPy(0.82), 20, 10);
  crease(pxOf(-0.272), topPy(0.57), pxOf(-0.206), topPy(0.45), 17, -8);
  crease(pxOf(-0.245), topPy(0.19), pxOf(-0.08), topPy(0.19), 16, 9);

  // crimped end seams
  for (const side of [-1, 1]) {
    const line = (x, col, w) => {
      g.fillStyle = col;
      g.fillRect(pxOf(side * x) - w / 2, TOP_PY0, w, TOP_PY1 - TOP_PY0);
    };
    line(0.3185, "rgba(14,18,10,0.34)", 7);
    line(0.323, "rgba(212,214,190,0.20)", 5);
    const a = pxOf(side * 0.329), b = pxOf(side * 0.355);
    for (let y = TOP_PY0 + 4; y < TOP_PY1; y += 13) {
      g.fillStyle = "rgba(16,20,12,0.26)";
      g.fillRect(Math.min(a, b), y, Math.abs(b - a), 5);
      g.fillStyle = "rgba(212,214,190,0.17)";
      g.fillRect(Math.min(a, b), y + 5, Math.abs(b - a), 4);
    }
    line(0.358, "rgba(205,208,186,0.18)", 6);
  }

  // weathering, pixel by pixel
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const n1 = valueNoise(3), n2 = valueNoise(5), n3 = valueNoise(8), n4 = valueNoise(21);
  const fbm = (x, y) => n1(x / 90, y / 90) * 0.55 + n2(x / 34, y / 34) * 0.3 + n3(x / 11, y / 11) * 0.15;
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      const p = [d[i], d[i + 1], d[i + 2]];
      const isTop = y < TOP_PY1 + 10;
      // slow unevenness and fine grain
      let k = 1 + (n1(x / 120 + 40, y / 120) - 0.5) * 0.11 + (n2(x / 45, y / 45 + 9) - 0.5) * 0.05;
      k += (n4(x / 2.1, y / 2.1) - 0.5) * 0.085;
      if (isTop) {
        const f = (TOP_PY1 - y) / (TOP_PY1 - TOP_PY0);
        const xm = (x / TEX) * SPAN - SPAN / 2;
        const nz = fbm(x, y);
        // sun-bleached top: paler and greyer, ragged soft edge
        const reach = Math.abs(f - 0.53) + (nz - 0.5) * 0.34 + Math.max(0, Math.abs(xm) - 0.24) * 1.2;
        const sun = 1 - smooth(0.15, 0.35, reach);
        const panel = x > px0 && x < px1 && y > py0 && y < py1;
        mix(p, panel ? [164, 161, 148] : [122, 126, 114], sun * (panel ? 0.2 : 0.3));
        // dry soil film along the lower edges, front and back
        const low = Math.min(f, 1 - f);
        const top = 0.15 + (fbm(x * 1.3 + 300, y * 0.4) - 0.5) * 0.13;
        let film = 1 - smooth(top - 0.09, top + 0.05, low);
        film *= 1 - 0.55 * smooth(0.308, 0.332, Math.abs(xm));
        mix(p, [97, 85, 70], film * 0.86);
      } else {
        mix(p, [88, 76, 62], 0.35 * smooth(0.35, 0.7, fbm(x + 500, y)));
      }
      for (let q = 0; q < 3; q++) d[i + q] = p[q] * k;
    }
  }

  // swatches: dark dry soil, and the paler inside of the film
  const fill = (x0, x1, base, fn) => {
    for (let y = BOT_PY0 - 12; y < TEX; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * TEX + x) * 4;
        const k = fn(x, y);
        for (let q = 0; q < 3; q++) d[i + q] = base[q] * k;
      }
    }
  };
  fill(688, 900, [66, 53, 41], (x, y) => {
    const a = n3(x / 11, y / 11), b = n4(x / 4, y / 4);
    // in shadow under the upper lip
    const shade = 1 - 0.35 * smooth(BOT_PY0 + 92, BOT_PY0 + 122, y);
    return (0.64 + a * 0.6 + (b - 0.5) * 0.8) * shade;
  });
  fill(900, TEX, [103, 111, 95], (x, y) => 0.94 + n2(x / 30, y / 30) * 0.1 + (n4(x / 2, y / 2) - 0.5) * 0.08);
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function buildGeometry() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const K = PROFILE.length;
  const N = STATIONS.length;
  const pos = STATIONS.map((s) => PROFILE.map(([zf, yf], k) => {
    if (s.closed) return V(s.x, s.y, s.w * (1 - 2 * ARC.f[k]));
    const middle = Math.max(0, 1 - Math.abs(zf));
    const z = zf * s.w;
    const tip = -z * TIP * yf * yf * Math.min(1, s.H / 0.12);
    return V(s.x, yf * s.H - s.sag * middle * middle + tip, z);
  }));

  // soft creases near the corners, kept off the smooth printed top
  const dent = (i, k, dy, dz = 0) => { pos[i][k].y += dy; pos[i][k].z += dz; };
  dent(2, 3, -0.010, -0.005); dent(1, 4, 0.005); dent(2, 9, -0.010, 0.005);
  dent(1, 8, 0.004); dent(3, 9, 0.005); dent(3, 3, 0.003, 0.003);
  dent(9, 9, -0.008, 0.004); dent(10, 8, 0.004);

  const groups = {};
  const tri = (name, a, b, c) => (groups[name] ||= []).push([a, b, c]);
  let id = 0;
  const vert = (p, uv) => ({ p, uv, id: id++ });

  // tear, about 160 long: a path of grid points in from the front right seam corner
  const C = N - 1;
  const PATH = [[C, 1], [C - 1, 2], [C - 2, 3], [C - 3, 4], [C - 4, 4]];
  const onPath = new Map(PATH.map(([i, k]) => [`${i},${k}`, true]));
  const pathK = (i) => {
    for (let n = 1; n < PATH.length; n++) {
      const [i0, k0] = PATH[n - 1], [i1, k1] = PATH[n];
      if (i <= i0 && i >= i1) return k0 + (k1 - k0) * ((i0 - i) / (i0 - i1));
    }
    return null;
  };
  // how wide the tear gapes at each path point: down side, up side
  const GAPE = [[0, 0], [0.017, 0.011], [0.037, 0.021], [0.034, 0.016], [0, 0]];
  const toward = (i, k, kk, dist) => {
    const a = pos[i][k], b = pos[i][kk];
    return a.clone().add(b.clone().sub(a).normalize().multiplyScalar(dist));
  };
  const edgeLow = [], edgeUp = [];
  PATH.forEach(([i, k], n) => {
    const [lo, up] = GAPE[n];
    const open = lo + up > 0;
    const pl = open ? toward(i, k, k - 1, lo) : pos[i][k];
    const pu = open ? toward(i, k, k + 1, up) : pos[i][k];
    if (n === 2) pl.z += 0.006;                          // the slack lower lip
    const l = vert(pl, uvTop(STATIONS[i].x, k));
    edgeLow.push(l);
    edgeUp.push(open ? vert(pu, uvTop(STATIONS[i].x, k)) : l);
  });

  const top = pos.map((ring, i) => ring.map((p, k) => vert(p, uvTop(STATIONS[i].x, k))));
  const get = (i, k, upper) => {
    if (onPath.has(`${i},${k}`)) {
      const n = PATH.findIndex(([a, b]) => a === i && b === k);
      return (upper ? edgeUp : edgeLow)[n];
    }
    return top[i][k];
  };
  const face = (name, cells) => {
    const ci = (cells[0][0] + cells[1][0] + cells[2][0]) / 3;
    const ck = (cells[0][1] + cells[1][1] + cells[2][1]) / 3;
    const pk = pathK(ci);
    const upper = pk !== null && ck > pk;
    tri(name, ...cells.map(([i, k]) => get(i, k, upper)));
  };
  for (let i = 0; i < N - 1; i++) {
    for (let k = 0; k < K - 1; k++) {
      const a = [i, k], b = [i + 1, k], c = [i + 1, k + 1], d = [i, k + 1];
      // the other diagonal where the tear runs along it
      const flip = (onPath.has(`${b}`) && onPath.has(`${d}`)) || (i >= 5 && k >= 6) || (i < 5 && k < 6);
      if (flip) { face("top", [a, b, d]); face("top", [b, c, d]); }
      else { face("top", [a, b, c]); face("top", [a, c, d]); }
    }
  }

  // underside, flat on the ground
  const under = STATIONS.map((s, i) => [K - 1, 0].map((k, n) => vert(
    pos[i][k],
    uvPx(pxOf(s.x) * 0.72, n ? BOT_PY1 : BOT_PY0))));
  for (let i = 0; i < N - 1; i++) {
    const a = under[i][0], b = under[i + 1][0], c = under[i + 1][1], d = under[i][1];
    tri("under", a, b, c); tri("under", a, c, d);
  }

  // crimped seam flaps, one sheet each
  for (const side of [-1, 1]) {
    const i = side < 0 ? 0 : N - 1;
    const lift = side < 0
      ? [0.003, 0.010, 0.006, 0.009, 0.007, 0.011, 0.008, 0.012, 0.007, 0.010, 0.006, 0.008, 0.003]
      : [0.004, 0.008, 0.012, 0.009, 0.013, 0.010, 0.014, 0.011, 0.015, 0.010, 0.012, 0.007, 0.003];
    const outer = PROFILE.map((_, k) => {
      const t = 1 - 2 * ARC.f[k];
      const x = side * (0.360 - 0.006 * (1 - t * t) - (k % 2 ? 0.0025 : 0));
      return vert(V(x, lift[k], 0.211 * t), uvTop(x, k));
    });
    for (let k = 0; k < K - 1; k++) {
      const in0 = get(i, k, false), in1 = get(i, k + 1, false);
      if (side > 0) {
        tri("flap", in0, outer[k], outer[k + 1]); tri("flap", in0, outer[k + 1], in1);
      } else {
        tri("flap", outer[k], in0, in1); tri("flap", outer[k], in1, outer[k + 1]);
      }
    }
  }

  // soil just inside the tear: from each lip down to a lumpy bed
  const DEPTH = [0, 0.010, 0.017, 0.017, 0];
  const LUMP = [0, 0.003, -0.003, 0.002, 0];
  const inward = (p) => V(0, -p.y * 0.55 - 0.02, -p.z).normalize();
  const along = [0];
  for (let n = 1; n < edgeLow.length; n++) along.push(along[n - 1] + edgeLow[n].p.distanceTo(edgeLow[n - 1].p));
  const soilUv = (n, row) => uvPx(696 + along[n] * 1050, BOT_PY0 + 60 + row * 30);
  const sLow = [], sMid = [], sUp = [];
  PATH.forEach(([i, k], n) => {
    const l = edgeLow[n], u = edgeUp[n];
    sLow.push(vert(l.p, soilUv(n, 0)));
    if (l === u) {
      sMid.push(sLow[n]); sUp.push(sLow[n]);
      return;
    }
    const m = l.p.clone().add(u.p).multiplyScalar(0.5);
    m.addScaledVector(inward(m), DEPTH[n]);
    m.x += LUMP[n];
    sMid.push(vert(m, soilUv(n, 1)));
    sUp.push(vert(u.p, soilUv(n, 2)));
  });
  const strip = (name, A, B, flip) => {
    for (let n = 0; n < A.length - 1; n++) {
      const q = [[A[n], B[n], B[n + 1]], [A[n], B[n + 1], A[n + 1]]];
      for (const [a, b, c] of q) {
        if (a.p === b.p || b.p === c.p || a.p === c.p) continue;
        flip ? tri(name, a, c, b) : tri(name, a, b, c);
      }
    }
  };
  strip("soil", sLow, sMid, false);
  strip("soil", sMid, sUp, false);

  // the upper lip curled back over the sack, showing the inside of the film
  const CURL = [0, 0.7, 1.1, 0.95, 0];
  const lip = [], crest = [], tip = [];
  PATH.forEach(([i, k], n) => {
    const u = edgeUp[n];
    const uvC = (row) => uvPx(912 + n * 18, BOT_PY0 + 10 + row * 60);
    lip.push(vert(u.p, uvC(0)));
    if (CURL[n] === 0) { crest.push(lip[n]); tip.push(lip[n]); return; }
    const away = pos[i][k + 1].clone().sub(u.p).normalize();
    const out = V(0, u.p.y - 0.04, u.p.z * 0.45).normalize();
    const s = CURL[n];
    const c1 = u.p.clone().addScaledVector(out, 0.017 * s).addScaledVector(away, 0.002);
    const c2 = u.p.clone().addScaledVector(out, 0.012 * s).addScaledVector(away, 0.021 * s);
    crest.push(vert(c1, uvC(1)));
    tip.push(vert(c2, uvC(2)));
  });
  strip("curl", lip, crest, false);
  strip("curl", crest, tip, false);

  // normals: smooth inside each part, hard between parts
  const P = [], Nn = [], UV = [];
  for (const name of Object.keys(groups)) {
    const sum = new Map();
    for (const t of groups[name]) {
      const n = t[1].p.clone().sub(t[0].p).cross(t[2].p.clone().sub(t[0].p));
      for (const v of t) {
        if (!sum.has(v.id)) sum.set(v.id, V(0, 0, 0));
        sum.get(v.id).add(n);
      }
    }
    for (const t of groups[name]) {
      for (const v of t) {
        const n = sum.get(v.id).clone().normalize();
        P.push(v.p.x, v.p.y, v.p.z);
        Nn.push(n.x, n.y, n.z);
        UV.push(...v.uv);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  return geo;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(), roughness: 0.74, metalness: 0, side: THREE.DoubleSide,
  });
  const geo = buildGeometry();
  geo.rotateY(THREE.MathUtils.degToRad(14));
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  const bag = new THREE.Mesh(geo, mat);
  bag.name = "soil_bag";
  const group = new THREE.Group();
  group.name = "soil bag";
  group.add(bag);
  return group;
}
