// A piece torn off a shipping box: 5 mm corrugated board, one end curled up.
import * as THREE from "three";

const T = 5;                       // board thickness, mm
const TW = 1024;                   // texture size
const S0 = -175, S1 = 180, Z0 = -115, Z1 = 115; // flat board bounds, mm
const PX = 2.87;                   // top face, px per mm
const TOPW = (S1 - S0) * PX, TOPH = (Z1 - Z0) * PX;
const CUT_Y = 668, TORN_Y = 700, STRIP_H = 24, STRIP_LEN = 355;
const BOT = { x: 0, y: 734, k: 1.16 };
const FLAP = { x: 440, y: 734, w: 230, h: 200 };

// Outline on the flat board [s, z], counter-clockwise from above.
// The first edge is the factory cut; all the others are torn.
const OUTLINE = [
  [-163, 115], [180, 115],
  [164, 74], [171, 60], [156, 2], [167, -46], [146, -92],
  [104, -108], [70, -101], [57, -115], [-6, -99], [-62, -110], [-78, -92], [-104, -97], [-149, -78],
  [-175, -41], [-158, -30], [-167, 30], [-155, 40], [-171, 88],
];

// Fold profile: flat, a crease, then a gentle curl in three steps.
const BREAKS = [46, 88, 131];
const ANGLES = [0, 14, 24, 35].map((a) => (a * Math.PI) / 180);

function profile(s) {
  let x = S0, y = 0, from = S0;
  for (let i = 0; i < 4; i++) {
    const to = i < 3 ? BREAKS[i] : S1 + 20;
    const d = Math.min(s, to) - from;
    x += d * Math.cos(ANGLES[i]);
    y += d * Math.sin(ANGLES[i]);
    if (s <= to) break;
    from = to;
  }
  return [x, y];
}
// normal angle: hard at the crease, smooth over the curl
function angleAt(s, seg) {
  if (seg === 0) return 0;
  const at = BREAKS.findIndex((b) => Math.abs(b - s) < 1e-6);
  if (at >= 1) return (ANGLES[at] + ANGLES[at + 1]) / 2;
  if (at === 0) return ANGLES[1];
  return ANGLES[seg];
}
// the far corner of the curl stands a little higher than the near one
const twist = (z) => 1 - 0.09 * (z / Z1);
function place(s, z, h) {
  const [x, y] = profile(s);
  const a = s > BREAKS[0] + 1e-6 ? angleAt(s, BREAKS.filter((b) => s > b + 1e-6).length) : 0;
  return new THREE.Vector3(x - Math.sin(a) * h, y * twist(z) + Math.cos(a) * h, z);
}

// ---------- geometry ----------
function clip(poly, lo, hi) {
  const cut = (pts, keep, at) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (keep(a[0])) out.push(a);
      if (keep(a[0]) !== keep(b[0])) {
        const t = (at - a[0]) / (b[0] - a[0]);
        out.push([at, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  };
  return cut(cut(poly, (s) => s >= lo, lo), (s) => s <= hi, hi);
}

function build() {
  const pos = [], nor = [], uv = [];
  const tri = (p, n, t, want) => {
    const face = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    const order = face.dot(want) >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of order) {
      pos.push(p[i].x, p[i].y, p[i].z);
      nor.push(n[i].x, n[i].y, n[i].z);
      uv.push(t[i][0] / TW, 1 - t[i][1] / TW);
    }
  };
  const topUV = (s, z) => [(s - S0) * PX, (z - Z0) * PX];
  const botUV = (s, z) => [BOT.x + (s - S0) * BOT.k, BOT.y + (Z1 - z) * BOT.k];

  // top and bottom, strip by strip so the folds stay true
  const edges = [S0 - 1, ...BREAKS, S1 + 1];
  for (let seg = 0; seg < 4; seg++) {
    const poly = clip(OUTLINE, edges[seg], edges[seg + 1]);
    const faces = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);
    const normal = (s) => {
      const a = angleAt(s, seg);
      return new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
    };
    const at = (s, z, h) => {
      const [x, y] = profile(s);
      const n = normal(s);
      return new THREE.Vector3(x + n.x * h, y * twist(z) + n.y * h, z);
    };
    for (const f of faces) {
      const v = f.map((i) => poly[i]);
      const n = v.map(([s]) => normal(s));
      tri(v.map(([s, z]) => at(s, z, T)), n, v.map(([s, z]) => topUV(s, z)), new THREE.Vector3(0, 1, 0));
      tri(v.map(([s, z]) => at(s, z, 0)), n.map((m) => m.clone().negate()), v.map(([s, z]) => botUV(s, z)), new THREE.Vector3(0, -1, 0));
    }
  }

  // edge walls, with a point wherever a fold crosses them
  let run = 0;
  for (let i = 0; i < OUTLINE.length; i++) {
    const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length];
    const ts = [0, 1];
    for (const br of BREAKS) {
      const t = (br - a[0]) / (b[0] - a[0]);
      if (t > 0 && t < 1) ts.push(t);
    }
    ts.sort((p, q) => p - q);
    const cut = i === 0;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (run + len > STRIP_LEN) run = 0;
    const out = new THREE.Vector3(-(b[1] - a[1]), 0, b[0] - a[0]).normalize();
    for (let k = 0; k < ts.length - 1; k++) {
      const pt = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const p = pt(ts[k]), q = pt(ts[k + 1]);
      const u = (t) => (cut ? t * len : run + t * len) * PX;
      const y0 = cut ? CUT_Y : TORN_Y;
      const corners = [place(p[0], p[1], 0), place(q[0], q[1], 0), place(q[0], q[1], T), place(p[0], p[1], T)];
      const t = [[u(ts[k]), y0 + STRIP_H], [u(ts[k + 1]), y0 + STRIP_H], [u(ts[k + 1]), y0], [u(ts[k]), y0]];
      for (const f of [[0, 1, 2], [0, 2, 3]])
        tri(f.map((j) => corners[j]), [out, out, out], f.map((j) => t[j]), out);
    }
    if (!cut) run += len;
  }

  // the peeled top paper: one thin curled sheet, hinged at the end of the bare patch
  const curl = [[0, 0.15, -37, 27], [6, 11, -36, 26], [18, 21, -35, 21], [36, 24, -32, 9]];
  const lean = [0, 0, 3, 8];
  const flap = curl.map(([dx, dy, za, zb], i) => [
    place(HINGE - 1 + dx - lean[i], za, T + dy),
    place(HINGE - 1 + dx + lean[i], zb, T + dy + (i > 1 ? 2.5 : 0)),
  ]);
  const flapUV = curl.map(([dx, , za, zb], i) => {
    const x = FLAP.x + 6 + (i / 3) * (FLAP.w - 12);
    return [[x, FLAP.y + (za + 40) * PX], [x, FLAP.y + (zb + 40) * PX]];
  });
  const nAt = (i) => {
    const a = curl[Math.max(0, i - 1)], b = curl[Math.min(3, i + 1)];
    return new THREE.Vector3(-(b[1] - a[1]), b[0] - a[0], 0).normalize();
  };
  for (let i = 0; i < 3; i++) {
    const P = [flap[i][0], flap[i][1], flap[i + 1][1], flap[i + 1][0]];
    const N = [nAt(i), nAt(i), nAt(i + 1), nAt(i + 1)];
    const U = [flapUV[i][0], flapUV[i][1], flapUV[i + 1][1], flapUV[i + 1][0]];
    for (const f of [[0, 1, 2], [0, 2, 3]])
      tri(f.map((j) => P[j]), f.map((j) => N[j]), f.map((j) => U[j]), N[0]);
  }

  // a ragged tongue on the flap's torn end
  {
    const tip = place(HINGE - 1 + 45, -24, T + 21);
    const P = [flap[3][0], flap[3][1], tip];
    const U = [flapUV[3][0], flapUV[3][1], [FLAP.x + FLAP.w - 2, FLAP.y + 22 * PX]];
    const n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0])).normalize();
    if (n.y < 0) n.negate();
    tri(P, [n, n, n], U, n);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  g.scale(0.001, 0.001, 0.001);
  return g;
}

// ---------- paint ----------
const HINGE = -96;
// bare patch where the top paper came away, open to the torn left end
const PATCH = [
  [-182, -34], [-150, -31], [-139, -38], [-118, -35], [-97, -38], [-95, -12], [-98, 6], [-95, 28],
  [-112, 26], [-121, 34], [-142, 31], [-151, 43], [-182, 47],
];

const hash = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 9, y * 2.3 + 4) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 8) * 0.15;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (c, d, t) => {
  c[0] += (d[0] - c[0]) * t;
  c[1] += (d[1] - c[1]) * t;
  c[2] += (d[2] - c[2]) * t;
};
function segDist(s, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((s - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(s - a[0] - dx * t, z - a[1] - dz * t);
}
function inside(s, z, poly) {
  let in_ = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a[1] > z !== b[1] > z && s < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) in_ = !in_;
  }
  return in_;
}

const KRAFT = [146, 118, 86];
const grain = (c, x, y, s, z) => {
  const g = (noise(x / 1.7, y / 1.7) - 0.5) * 0.085 + (noise(x / 5 + 40, y / 2) - 0.5) * 0.04;
  const soft = (fbm(s / 55 + 3, z / 55 + 11) - 0.5) * 0.15;
  const k = 1 + g + soft;
  c[0] *= k;
  c[1] *= k;
  c[2] *= k * (1 - soft * 0.15);
};

function printMask() {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(TOPW);
  cv.height = Math.ceil(TOPH);
  const g = cv.getContext("2d");
  g.scale(PX, PX);
  g.translate(-S0, -Z0); // now in board millimetres
  g.fillStyle = g.strokeStyle = "#000";
  g.textBaseline = "alphabetic";

  const word = (text, x, y, size, width, weight) => {
    g.font = `${weight} ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    const w = g.measureText(text).width;
    g.save();
    g.translate(x, y);
    g.scale(width / w, 1);
    g.fillText(text, 0, 0);
    g.restore();
  };
  word("HOLVREK", -90, 76, 37, 124, "900");
  g.fillRect(-90, 82, 124, 4);
  word("DRY GOODS FREIGHT", -90, 100, 13, 124, "700");

  // this-way-up arrow, half of it gone with the tear
  const ax = 143;
  g.beginPath();
  g.moveTo(ax, -24);
  g.lineTo(ax - 37, 20);
  g.lineTo(ax - 15, 20);
  g.lineTo(ax - 15, 66);
  g.lineTo(ax + 15, 66);
  g.lineTo(ax + 15, 20);
  g.lineTo(ax + 37, 20);
  g.fill();
  g.fillRect(ax - 39, 75, 78, 11);
  return g.getImageData(0, 0, cv.width, cv.height).data;
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TW;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(150,118,83)";
  g.fillRect(0, 0, TW, TW);
  const ink = printMask();
  const inkW = Math.ceil(TOPW);

  // top face
  const w = Math.ceil(TOPW), h = Math.ceil(TOPH);
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = x / PX + S0, z = y / PX + Z0;
      const c = [...KRAFT];
      grain(c, x, y, s, z);

      // faded print, rubbed thinner in patches
      const a = ink[(y * inkW + x) * 4 + 3] / 255;
      if (a > 0) {
        const rub = 0.9 - smooth(0.5, 0.75, fbm(s / 17, z / 17)) * 0.34 - noise(x / 2.2, y / 2.2) * 0.14;
        mix(c, [50, 39, 32], a * rub);
      }

      // the old soaking: a pale-brown wash with a heavier, ragged tide line
      const wx = s + (fbm(s / 34, z / 34) - 0.5) * 62 + (fbm(s / 9, z / 9) - 0.5) * 11;
      const wz = z + (fbm(s / 34 + 20, z / 34 + 7) - 0.5) * 62 + (fbm(s / 9 + 5, z / 9 + 2) - 0.5) * 11;
      const d = Math.hypot((wx - 22) / 1.18, wz + 122) - 92; // <0 inside
      if (d < 8) {
        const wet = 1 - smooth(-2, 2, d);
        const n = fbm(s / 22 + 50, z / 22);
        mix(c, [112, 78, 48], wet * (0.2 + 0.22 * n));
        const wide = 4 + 15 * noise(s / 38 + 8, z / 38);
        const line = d < 0 ? Math.exp(d / wide) : 1 - smooth(0, 5, d);
        mix(c, [78, 50, 30], line * (0.42 + 0.45 * smooth(0.25, 0.75, noise(s / 27, z / 27 + 3))));
        const d2 = d + 27 + (noise(s / 30, z / 30) - 0.5) * 24; // a fainter inner ring
        mix(c, [92, 62, 39], Math.exp(-(d2 * d2) / 30) * 0.3 * smooth(0.35, 0.7, noise(s / 40 + 2, z / 40)));
      }

      // edges: grime worked in, and pale torn fibre here and there
      let edge = 1e9, torn = 1e9;
      for (let i = 0; i < OUTLINE.length; i++) {
        const dd = segDist(s, z, OUTLINE[i], OUTLINE[(i + 1) % OUTLINE.length]);
        edge = Math.min(edge, dd);
        if (i) torn = Math.min(torn, dd);
      }
      const heavy = smooth(0.28, 0.72, fbm(s / 48 + 7, z / 48));
      const dirt = (1 - smooth(0, 6 + 26 * heavy, edge)) * (0.2 + 0.45 * heavy + 0.3 * fbm(s / 7, z / 7));
      mix(c, [68, 50, 36], dirt);
      const fray = -0.5 + 9 * smooth(0.48, 0.8, fbm(s / 21 + 90, z / 21));
      const fibre = fray + (noise(x / 3, y / 3) - 0.5) * 3;
      if (torn < fibre) mix(c, [172, 145, 109], 0.7 - 0.35 * noise(x / 6, y / 6));
      else if (torn < fibre + 1.4 && fray > 2) mix(c, [74, 53, 36], 0.4);

      // the crease: a pressed dark line with a lit lip, broken in places
      const cr = s - BREAKS[0] - (noise(z / 14, 3) - 0.5) * 2.4;
      if (Math.abs(cr) < 8) {
        const str = 0.4 + 0.6 * noise(z / 19, 9);
        mix(c, [82, 58, 39], Math.exp(-(cr * cr) / 3.5) * 0.7 * str);
        mix(c, [196, 168, 128], Math.exp(-((cr + 3.6) ** 2) / 4) * 0.45 * str);
        mix(c, [112, 82, 55], Math.exp(-((cr - 2) ** 2) / 22) * 0.25);
      }

      // where the top paper is gone: the fluted layer, ribs running front to back
      const js = s + (noise(x / 9, y / 9) - 0.5) * 4, jz = z + (noise(x / 9 + 5, y / 9) - 0.5) * 4;
      if (inside(js, jz, PATCH)) {
        const phase = (s + (noise(z / 40, 1) - 0.5) * 2) / 8.6;
        const rib = 0.5 + 0.5 * Math.cos(phase * Math.PI * 2);
        const lit = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
        const f = [78, 56, 38];
        mix(f, [166, 137, 101], Math.pow(rib, 0.8));
        mix(f, [190, 166, 128], lit * rib * 0.55);
        // scraps of glue and liner still stuck on the crests
        mix(f, [172, 146, 110], smooth(0.62, 0.72, fbm(s / 8 + 33, z / 14)) * 0.65);
        grain(f, x, y, s, z);
        mix(f, [68, 50, 36], (1 - smooth(0, 16, edge)) * 0.55);
        let rim = 1e9;
        for (let i = 0; i < PATCH.length; i++) rim = Math.min(rim, segDist(js, jz, PATCH[i], PATCH[(i + 1) % PATCH.length]));
        mix(f, [62, 44, 30], (1 - smooth(0, 4.5, rim)) * 0.55);
        c[0] = f[0];
        c[1] = f[1];
        c[2] = f[2];
      } else {
        // lip of the torn paper round the patch, and the shade under the flap
        let rim = 1e9;
        for (let i = 0; i < PATCH.length; i++) rim = Math.min(rim, segDist(js, jz, PATCH[i], PATCH[(i + 1) % PATCH.length]));
        mix(c, [184, 158, 120], (1 - smooth(1, 3.6, rim)) * 0.8);
        if (s > HINGE - 2 && s < HINGE + 62) {
          const sh = (1 - smooth(6, 40, Math.abs(z + 8))) * (1 - smooth(HINGE + 4, HINGE + 46, s));
          mix(c, [70, 50, 34], sh * 0.3);
        }
      }
      const o = (y * w + x) * 4;
      img.data[o] = c[0];
      img.data[o + 1] = c[1];
      img.data[o + 2] = c[2];
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  const block = (x0, y0, bw, bh, fn) => {
    const d = g.createImageData(bw, bh);
    for (let y = 0; y < bh; y++)
      for (let x = 0; x < bw; x++) {
        const c = fn(x, y), o = (y * bw + x) * 4;
        d.data[o] = c[0];
        d.data[o + 1] = c[1];
        d.data[o + 2] = c[2];
        d.data[o + 3] = 255;
      }
    g.putImageData(d, x0, y0);
  };

  // edge strips: v = 0 at the top face, 1 at the ground
  const strip = (y0, cut) =>
    block(0, y0 - 4, TW, STRIP_H + 8, (x, yy) => {
      const mm = x / PX, v = Math.min(1, Math.max(0, (yy - 4) / STRIP_H));
      let c;
      if (cut) {
        // the wavy inner layer between the two faces, squashed a little here and there
        const wave = 0.5 + (0.23 + 0.09 * noise(mm / 23, 6)) * Math.sin((mm / 8.6) * Math.PI * 2);
        c = [84, 63, 44];
        mix(c, [160, 132, 97], 1 - smooth(0.09, 0.19, Math.abs(v - wave)));
        if (v < 0.19 || v > 0.82) c = [154, 125, 91];
        const k = 1 + (noise(x / 1.6, yy / 1.6) - 0.5) * 0.12;
        c = c.map((q) => q * k);
      } else {
        // torn: both faces split unevenly, tufts of fibre and a few crushed flutes
        const top = 0.3 + (noise(mm / 6, 2) - 0.5) * 0.5;
        const bot = 0.78 + (noise(mm / 8, 5) - 0.5) * 0.4;
        c = [96, 73, 52];
        mix(c, [158, 132, 98], smooth(0.45, 0.68, noise(mm / 3.2 + v * 1.3, v * 3.5)));
        if (v < top) c = [168, 142, 107];
        else if (v > bot) c = [138, 111, 80];
        const k = 1 + (noise(x / 1.6, yy / 1.6) - 0.5) * 0.32 + (noise(x / 5, yy / 9) - 0.5) * 0.18;
        c = c.map((q) => q * k);
      }
      mix(c, [70, 52, 38], smooth(0.4, 0.8, fbm(mm / 26 + (cut ? 0 : 60), 1.5)) * 0.55 + smooth(0.75, 1, v) * 0.3);
      return c;
    });
  strip(CUT_Y, true);
  strip(TORN_Y, false);

  // underside: plain, damp and dirty from lying on the ground
  const bw = Math.ceil((S1 - S0) * BOT.k), bh = Math.ceil((Z1 - Z0) * BOT.k);
  block(BOT.x, BOT.y, bw, bh, (x, y) => {
    const s = x / BOT.k + S0, z = Z1 - y / BOT.k;
    const c = [137, 110, 79];
    grain(c, x, y, s, z);
    mix(c, [86, 62, 42], smooth(0.45, 0.7, fbm(s / 60 + 70, z / 60)) * 0.55);
    mix(c, [68, 50, 36], smooth(0, 1, (s + z * 0.5) / 190) * 0.3 * fbm(s / 12, z / 12));
    return c;
  });

  // the peeled paper's glued side: paler, with faint lines where the ribs held it
  block(FLAP.x, FLAP.y, FLAP.w, FLAP.h, (x, y) => {
    const along = x / FLAP.w;
    const c = [166, 140, 106];
    grain(c, x + 300, y, x / PX, y / PX);
    const rib = 0.5 + 0.5 * Math.cos((x / (PX * 8.6)) * Math.PI * 2 + (noise(y / 40, 4) - 0.5) * 1.5);
    mix(c, [122, 93, 66], Math.pow(rib, 3) * (0.1 + 0.4 * fbm(x / 30, y / 30)));
    mix(c, [100, 76, 53], (1 - smooth(0.02, 0.34, along)) * 0.55);
    mix(c, [190, 167, 131], Math.exp(-((along - 0.6) ** 2) / 0.025) * 0.55);
    const lip = Math.min(y, FLAP.h - y) / FLAP.h;
    mix(c, [186, 162, 126], (1 - smooth(0.05, 0.13, lip + (fbm(x / 14, y / 14) - 0.5) * 0.12)) * 0.5);
    mix(c, [86, 62, 42], smooth(0.78, 1, along + (fbm(y / 17, x / 17) - 0.5) * 0.3) * 0.55);
    return c;
  });
  return cv;
}

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(build(), mat);
  mesh.name = "cardboard";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "torn cardboard piece";
  group.add(mesh);
  return group;
}
