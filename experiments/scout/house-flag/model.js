import * as THREE from "three";

// A fallen garden house flag: 700 x 1000 cloth, sleeve on top with a short wooden pole.
// Cloth coordinates: u 0..1 across (left to right), v 0..1 down (sleeve to hem).

const S = 512;
// atlas areas, in pixels: [x, y, w, h]
const CLOTH = [4, 4, 360, 504];
const SLEEVE = [378, 4, 64, 364]; // x = round the tube, y = along it
const POLE = [456, 4, 32, 364];
const ENDG = [494, 4, 14, 14];
const BACK = [378, 392, 108, 108]; // underside of the turned corner (200 x 200 mm)
const FLAP = [492, 32, 16, 160];   // the torn strip of the sleeve: x = out from the sleeve, y = along it

const NU = 14;             // 50 mm columns
const US = Array.from({ length: NU + 1 }, (_, i) => i / NU);
const VS = [0, 0.05, 0.11, 0.18, 0.26, 0.35, 0.44, 0.53, 0.62, 0.71, 0.80, 0.85, 0.90, 0.95, 1];
const TEAR = 10;             // column of the long tear
const TIP = VS.indexOf(0.80); // row of its tip
const CN = 4;                // the turned corner: 4 x 4 square cells, 200 mm

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// three soft folds running from the pole to the lower edge
const FOLDS = [
  { u: v => 0.125 + 0.06 * (v - 0.5), h: 0.124, w: 0.110, amp: v => smooth(0.0, 0.30, v) * (1 - 0.42 * smooth(0.45, 0.72, v) - 0.30 * smooth(0.72, 0.92, v)) },
  { u: v => 0.750 - 0.09 * (v - 0.45), h: 0.063, w: 0.100, amp: v => smooth(0.03, 0.42, v) },
  { u: v => 0.965 + 0.02 * (v - 0.5), h: 0.088, w: 0.095, amp: v => smooth(0.0, 0.34, v) * (1 - 0.30 * smooth(0.5, 0.75, v)) },
];

function height(u, v) {
  let h = 0.021 + (0.004 - 0.021) * smooth(0.0, 0.1, v);
  for (const f of FOLDS) {
    const d = (u - f.u(v)) / f.w;
    h += f.h * f.amp(v) * Math.exp(-d * d);
  }
  return h;
}

const Z0 = -0.40;          // where the cloth leaves the sleeve
const SRY = 0.022, SRZ = 0.031, SZ = Z0 - SRZ;
const zAt = v => 0.80 * v;

// across the cloth: the slopes take up width, so the print foreshortens on the folds
function clothX(u, v) {
  const N = 140, ds = 0.70 / N;
  const x = [0];
  let prev = height(0, v);
  for (let i = 1; i <= N; i++) {
    const h = height(i / N, v), dh = h - prev;
    x.push(x[i - 1] + Math.sqrt(Math.max(ds * ds - dh * dh, ds * ds * 0.3)));
    prev = h;
  }
  const f = u * N, i = Math.min(N - 1, Math.floor(f));
  const at = x[i] + (x[i + 1] - x[i]) * (f - i);
  const width = 0.70 - 0.045 * smooth(0.02, 0.35, v);
  return (at / x[N] - 0.5) * width + 0.011 * smooth(0.02, 0.2, v) * Math.sin(v * 6.3 + 0.7);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const BLUE = "#44505c", PAPER = "#9a917f";
  g.fillStyle = BLUE;
  g.fillRect(0, 0, S, S);

  // --- front of the cloth ---
  const [cx0, cy0, cw, ch] = CLOTH;
  const mm = cw / 700;
  g.save();
  g.translate(cx0, cy0);
  g.beginPath(); g.rect(0, 0, cw, ch); g.clip();

  // hems: a soft dark fold line with a light lip, and faint stitching
  for (const x of [9, cw - 9]) {
    g.fillStyle = "rgba(20,28,38,0.30)"; g.fillRect(x - 1, 0, 2.5, ch);
    g.fillStyle = "rgba(190,200,205,0.16)"; g.fillRect(x + 1.5, 0, 1.5, ch);
  }
  g.fillStyle = "rgba(20,28,38,0.28)"; g.fillRect(0, ch - 22, cw, 2.5);
  g.fillStyle = "rgba(190,200,205,0.14)"; g.fillRect(0, ch - 19.5, cw, 1.5);

  // appliqued sunflower
  const fx = cw / 2, fy = ch * 0.368;
  const petal = (a, r0, r1, wid, col) => {
    g.save();
    g.translate(fx, fy); g.rotate(a);
    const shape = () => {
      g.beginPath();
      g.moveTo(r0, -wid * 0.45);
      g.bezierCurveTo(r0 + (r1 - r0) * 0.45, -wid * 1.15, r1 - 16, -wid * 0.75, r1, 0);
      g.bezierCurveTo(r1 - 16, wid * 0.75, r0 + (r1 - r0) * 0.45, wid * 1.15, r0, wid * 0.45);
      g.closePath();
    };
    g.shadowColor = "rgba(15,22,32,0.45)"; g.shadowBlur = 3; g.shadowOffsetY = 1.5;
    g.fillStyle = col; shape(); g.fill();
    g.shadowColor = "transparent";
    g.strokeStyle = "rgba(95,82,60,0.30)"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(r0 + 8, 0); g.lineTo(r0 + (r1 - r0) * 0.68, 0); g.stroke();
    g.restore();
  };
  const R = 206 * mm;
  g.save(); g.translate(fx, fy); g.scale(1, 1.13); g.translate(-fx, -fy);
  for (let i = 0; i < 13; i++) {
    const a = (i + 0.5) / 13 * Math.PI * 2 + (hash(i, 3) - 0.5) * 0.08;
    petal(a, R * 0.34, R * (0.90 + 0.08 * hash(i, 5)), R * 0.135, "#837b6a");
  }
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * Math.PI * 2 + (hash(i, 9) - 0.5) * 0.09;
    petal(a, R * 0.34, R * (0.94 + 0.10 * hash(i, 7)), R * 0.14, PAPER);
  }
  g.shadowColor = "rgba(40,28,14,0.5)"; g.shadowBlur = 4; g.shadowOffsetY = 1.5;
  g.fillStyle = "#6a5331";
  g.beginPath(); g.arc(fx, fy, R * 0.46, 0, Math.PI * 2); g.fill();
  g.shadowColor = "transparent";
  g.fillStyle = "#554125";
  g.beginPath(); g.arc(fx, fy, R * 0.30, 0, Math.PI * 2); g.fill();
  for (let i = 1; i < 90; i++) {
    const r = Math.sqrt(i / 90) * R * 0.40, a = i * 2.39996;
    g.fillStyle = i % 3 ? "rgba(130,112,82,0.40)" : "rgba(48,38,26,0.35)";
    g.beginPath(); g.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, 2.0, 0, Math.PI * 2); g.fill();
  }
  g.setLineDash([4, 4]);
  g.strokeStyle = "rgba(150,134,104,0.50)"; g.lineWidth = 1.3;
  g.beginPath(); g.arc(fx, fy, R * 0.435, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.restore();

  // WELCOME
  g.font = "bold 82px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  const word = "WELCOME";
  const gap = 4;
  const widths = [...word].map(c => g.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (word.length - 1);
  g.save();
  g.translate(cw / 2, ch * 0.678 + 30);
  g.scale(304 / total, 1.14);
  let x = -total / 2;
  g.shadowColor = "rgba(15,22,32,0.6)"; g.shadowBlur = 3; g.shadowOffsetY = 2;
  g.fillStyle = "#9a917f";
  [...word].forEach((c, i) => { g.fillText(c, x + widths[i] / 2, 0); x += widths[i] + gap; });
  g.restore();
  g.restore();

  // --- back of the turned corner ---
  const [bx, by, bw, bh] = BACK;
  g.fillStyle = "#636d75"; g.fillRect(bx, by, bw, bh);
  g.fillStyle = "rgba(20,28,38,0.35)";
  g.fillRect(bx + 8, by, 2.5, bh);
  g.fillRect(bx, by + bh - 12, bw, 2.5);
  g.fillStyle = "rgba(190,200,205,0.20)";
  g.fillRect(bx + 10.5, by, 1.5, bh);
  g.fillRect(bx, by + bh - 9.5, bw, 1.5);

  // --- pole: weathered grain along its length ---
  const [px, py, pw, ph] = POLE;
  g.fillStyle = "#5d5447"; g.fillRect(px - 5, py - 3, pw + 10, ph + 6);
  for (let i = 0; i < 46; i++) {
    const x = px + hash(i, 1) * pw, y = py + hash(i, 2) * ph, l = 30 + hash(i, 4) * 140;
    g.fillStyle = hash(i, 6) > 0.45 ? "rgba(48,38,28,0.34)" : "rgba(150,142,126,0.30)";
    g.fillRect(x, y - l / 2, 1 + hash(i, 8) * 1.4, l);
  }
  const [ex, ey, ew, eh] = ENDG;
  g.fillStyle = "#766a57"; g.fillRect(ex - 3, ey - 3, ew + 6, eh + 6);
  g.strokeStyle = "rgba(70,54,36,0.55)"; g.lineWidth = 1.2;
  for (const r of [2.5, 5]) { g.beginPath(); g.arc(ex + ew / 2 + 1, ey + eh / 2, r, 0, Math.PI * 2); g.stroke(); }

  // --- sleeve: stitched seam ---
  const [sx, sy, sw, sh] = SLEEVE;
  g.fillStyle = "#434f5b"; g.fillRect(sx - 6, sy - 3, sw + 12, sh + 6);
  g.fillStyle = "rgba(20,28,38,0.35)"; g.fillRect(sx + 7, sy - 3, 2, sh + 6);
  g.fillStyle = "rgba(185,190,190,0.25)";
  for (let y = sy; y < sy + sh; y += 8) g.fillRect(sx + 11, y, 1.2, 4.5);

  // --- torn strip of the sleeve ---
  const [tx, ty, tw, th] = FLAP;
  g.fillStyle = "#47535f"; g.fillRect(tx - 3, ty - 3, tw + 6, th + 6);

  // --- per pixel: grain, unevenness, sun bleach, soil film, fray ---
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const mix = (i, c, a) => { for (let k = 0; k < 3; k++) d[i + k] += (c[k] - d[i + k]) * a; };
  const BLEACH = [134, 139, 141], SOIL = [78, 66, 53];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const inCloth = x < cx0 + cw + 4;
    const u = (x - cx0) / cw, v = (y - cy0) / ch;

    if (inCloth) {
      // one soft sun-bleached tone along the fold tops
      let b = 0;
      for (const f of FOLDS) {
        const du = (u - f.u(v)) / 0.072;
        b = Math.max(b, Math.exp(-du * du) * f.amp(v));
      }
      mix(i, BLEACH, b * 0.28);
      // dry soil along the lowest edge
      const top = 0.945 + (noise(x / 34, 3) - 0.5) * 0.075 + (noise(x / 11, y / 11) - 0.5) * 0.05;
      const s = smooth(top - 0.035, top + 0.040, v) * (0.54 + 0.3 * noise(x / 9, y / 9));
      mix(i, SOIL, s);
    }
    // soil on the turned corner, along its outer edge
    if (x >= bx && x < bx + bw && y >= by - 4) {
      const t = (y - by) / bh + (noise(x / 14, y / 14) - 0.5) * 0.22;
      mix(i, SOIL, smooth(0.66, 1.05, t) * 0.7);
    }
    // sun on the top of the sleeve
    if (x >= sx - 6 && x < sx + sw + 6 && y < sy + sh + 4) {
      const t = (x - sx) / sw - 0.62 + (noise(x / 9, y / 19) - 0.5) * 0.2;
      mix(i, BLEACH, Math.exp(-(t * t) / 0.03) * 0.32 * (0.5 + noise(3, y / 40)));
    }

    // fine grain, weave and a slow unevenness
    const n = 1 + (hash(x, y) - 0.5) * 0.085 + (noise(x / 2.5, y / 2.5) - 0.5) * 0.045
      + (noise(x / 48, y / 48) - 0.5) * 0.06 + (noise(x / 17 + 9, y / 17) - 0.5) * 0.025;
    for (let k = 0; k < 3; k++) d[i + k] *= n;

    // lower edge: a short soft fringe of fine threads of uneven length
    const fray = (depth, at, along) => {
      const cut = depth + noise(along / 23, 11) * 3 + noise(along / 8, 5) * 1.5;
      const body = smooth(cut - 1.0, cut + 1.0, at);
      const len = hash(along, 29) > 0.35 ? (0.25 + 0.75 * hash(along, 41)) * cut * (0.5 + 0.8 * noise(along / 11, 43)) : 0;
      const thread = smooth(cut - len - 1.0, cut - len + 1.0, at) * 0.8;
      if (body < 0.5 && thread > 0.4) mix(i, BLEACH, 0.16);
      return Math.max(body, thread);
    };
    if (inCloth && v > 0.9) d[i + 3] = 255 * fray(5, cy0 + ch - y, x);
    if (x >= bx && x < bx + bw && y >= by + bh - 30 && y < by + bh + 6) d[i + 3] = 255 * fray(4, by + bh - y, x + 77);
    // soft ragged outline of the torn strip
    if (x >= tx - 3 && x < tx + tw + 3 && y >= ty - 3 && y < ty + th + 3) {
      const out = tx + tw - x - (noise(y / 13, 83) * 5 + noise(y / 4, 89) * 2.5 + (hash(y, 91) > 0.6 ? 0 : 1.5));
      const end = Math.min(y - ty, ty + th - y) - noise(x / 4, 97) * 5;
      d[i + 3] = 255 * smooth(-1, 1, Math.min(out, end));
    }
    // ragged lips of the long tear
    if (inCloth && v > 0.80) {
      const open = smooth(0.80, 1, v);
      const off = Math.abs(x - (cx0 + US[TEAR] * cw));
      const w = open * (1.5 + 3.5 * noise(y / 13, 61) + 1.5 * noise(y / 5, 67));
      if (off < w && !(noise(y / 1.6, 71) > 0.64 && off > w * 0.3)) d[i + 3] = 0;
      else if (off < w + 3) mix(i, BLEACH, 0.28 * open);
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({
    map: paint(), roughness: 0.92, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const group = new THREE.Group();
  const uvOf = (r, a, b) => [(r[0] + a * r[2]) / S, 1 - (r[1] + b * r[3]) / S];

  function builder() {
    const pos = [], uv = [], idx = [];
    return {
      pos,
      v(p, t) { pos.push(...p); uv.push(...t); return pos.length / 3 - 1; },
      tri(a, b, c) { idx.push(a, b, c); },
      quad(a, b, c, d) { idx.push(a, b, c, a, c, d); },
      mesh(name, flat) {
        let geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        if (flat) geo = geo.toNonIndexed();
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat);
        m.name = name;
        group.add(m);
        return m;
      },
    };
  }

  // ---------- cloth ----------
  const C = builder();
  const jl = VS.length - 1;
  const P = (i, j) => {
    const u = US[i], v = VS[j];
    let z = Z0 + zAt(v);
    if (j === jl) z += 0.010 * Math.sin(i * 1.15 + 0.4) + 0.004 * Math.sin(i * 2.7);
    return [clothX(u, v), height(u, v), z];
  };
  const L = [], Rt = [];   // vertex seen by the cell on the left / right of the point
  for (let j = 0; j < VS.length; j++) {
    L.push([]); Rt.push([]);
    for (let i = 0; i < US.length; i++) {
      const p = P(i, j), t = uvOf(CLOTH, US[i], VS[j]);
      if (i === TEAR && j > TIP) {
        const n = j - TIP - 1;
        const gap = [0.004, 0.010, 0.020, 0.034][n];
        p[0] += [0.000, 0.004, 0.012, 0.026][n];
        L[j][i] = C.v([p[0] - gap * 0.4, p[1], p[2]], t);
        Rt[j][i] = C.v([p[0] + gap * 0.6, p[1] + [0.001, 0.004, 0.008, 0.012][n], p[2]], t);
      } else {
        L[j][i] = Rt[j][i] = C.v(p, t);
      }
    }
  }
  // cells split along the "\\" diagonal; i = column, k = row counted up from the lower edge
  const gone = [];         // triangles of the turned corner, as [column, row from the lower edge]
  for (let j = 0; j < jl; j++) for (let i = 0; i < NU; i++) {
    const a = Rt[j][i], b = L[j][i + 1], c = L[j + 1][i + 1], d = Rt[j + 1][i];
    const k = jl - 1 - j, sum = i + k;
    if (i < CN && k < CN && sum <= CN - 1) {
      gone.push([[i, k + 1], [i, k], [i + 1, k]]);                     // lower left half
      if (sum < CN - 1) gone.push([[i, k + 1], [i + 1, k], [i + 1, k + 1]]); // and the upper right
      else C.tri(a, c, b);
      continue;
    }
    C.tri(a, d, c);
    C.tri(a, c, b);
  }
  C.mesh("cloth");

  // ---------- turned corner: the cut-out triangles, mirrored over the fold, showing the paler back ----------
  const F = builder();
  const seen = new Map();
  const corner = ([i, k]) => {
    const key = i + "," + k;
    if (!seen.has(key)) {
      const p = P(CN - k, jl - (CN - i));      // where it lands
      const lift = [0.026, 0.023, 0.018, 0.011, 0][i + k];   // the tip curls up off the cloth
      // uv on the underside patch: across from the side edge, up from the lower edge
      seen.set(key, F.v([p[0], p[1] + lift, p[2]], uvOf(BACK, i / CN, 1 - k / CN)));
    }
    return seen.get(key);
  };
  for (const [a, b, c] of gone) F.tri(corner(a), corner(c), corner(b));
  F.mesh("turned corner");

  // ---------- sleeve ----------
  const SU = [0, 0.25, 0.5, 0.70, 0.85, 1];
  const RIP = 3;   // first ring of the ripped-open end
  const K = builder();
  const sec = [[SRZ, 0], [SRZ * 0.55, SRY * 0.95], [-SRZ * 0.45, SRY], [-SRZ, 0.002], [-SRZ * 0.55, -SRY], [SRZ * 0.55, -SRY]];
  const rings = SU.map((u, i) => sec.map(([z, y], k) => {
    let x = clothX(u, 0);
    let yy = SRY + y, zz = SZ + z;
    if (i > 0 && i < 3 && k >= 1 && k <= 2) yy += 0.003 * Math.sin(i * 2.6);
    if (i === RIP && k === 1) x -= 0.030;    // the rip ends raggedly
    if (i === RIP && k === 2) x += 0.018;
    return K.v([x, yy, zz], uvOf(SLEEVE, k / 6, u));
  }));
  // second copy of the first corner so the seam of the tube does not wrap the texture
  const close = SU.map((u, i) => K.v([clothX(u, 0), SRY, SZ + SRZ], uvOf(SLEEVE, 1, u)));
  for (let i = 0; i < SU.length - 1; i++) {
    for (let k = 0; k < 6; k++) {
      if (i >= RIP && (k === 0 || k === 1)) continue;   // ripped open
      const a = rings[i][k], b = rings[i + 1][k];
      const c = k === 5 ? close[i + 1] : rings[i + 1][k + 1];
      const d = k === 5 ? close[i] : rings[i][k + 1];
      K.quad(a, b, c, d);
    }
  }
  // the torn strip, peeled back onto the ground, its free edge uneven
  const back = SZ - SRZ;
  const strip = (out, u) => uvOf(FLAP, out, (u - SU[3]) / (1 - SU[3]));
  const g0 = K.v([clothX(SU[3], 0), SRY + 0.002, back], strip(0, SU[3]));
  const g1 = K.v([clothX(SU[4], 0), SRY + 0.002, back], strip(0, SU[4]));
  const g2 = K.v([clothX(SU[5], 0), SRY + 0.002, back], strip(0, SU[5]));
  const flapAt = (u, dz, y, dx) => K.v([clothX(u, 0) + dx, y, back - dz], strip(1, u));
  const f0 = flapAt(SU[3], 0.026, 0.018, 0.022);
  const f1 = flapAt(0.78, 0.070, 0.003, 0.004);
  const f2 = flapAt(SU[4], 0.042, 0.006, 0.016);
  const f3 = flapAt(SU[5], 0.064, 0.016, 0.022);
  K.tri(g0, f1, f0);
  K.tri(g0, f2, f1);
  K.tri(g0, g1, f2);
  K.quad(g1, g2, f3, f2);
  K.mesh("sleeve");

  // ---------- pole ----------
  const W = builder();
  const PR = 0.0165, N = 6, py = 0.0175;
  const x0 = -0.265, x1 = 0.392;
  const jag = [0.020, -0.006, 0.010, -0.014, 0.004, -0.004];
  const ring = (x, k, t, off = 0) => {
    const a = k / N * Math.PI * 2;
    return W.v([x + off, py + Math.sin(a) * PR, SZ - 0.002 + Math.cos(a) * PR], t);
  };
  const e0 = [], e1 = [];
  for (let k = 0; k <= N; k++) {
    e0.push(ring(x0, k, uvOf(POLE, k / N, 0), jag[k % N]));
    e1.push(ring(x1, k, uvOf(POLE, k / N, 1)));
  }
  for (let k = 0; k < N; k++) W.quad(e0[k], e1[k], e1[k + 1], e0[k + 1]);
  W.mesh("pole");
  const Ec = builder();
  for (const [x, dir, offs] of [[x0, -1, jag], [x1, 1, null]]) {
    const r = [];
    for (let k = 0; k < N; k++) {
      const a = k / N * Math.PI * 2;
      r.push(Ec.v([x + (offs ? offs[k] : 0), py + Math.sin(a) * PR, SZ - 0.002 + Math.cos(a) * PR],
        uvOf(ENDG, 0.5 + 0.45 * Math.cos(a), 0.5 - 0.45 * Math.sin(a))));
    }
    for (let k = 1; k < N - 1; k++) dir < 0 ? Ec.tri(r[0], r[k], r[k + 1]) : Ec.tri(r[0], r[k + 1], r[k]);
  }
  Ec.mesh("pole ends", true);

  // turn it, rest it on the ground, centre it
  const turn = new THREE.Matrix4().makeRotationY(0.46);
  group.children.forEach(m => m.geometry.applyMatrix4(turn));
  const box = new THREE.Box3();
  group.children.forEach(m => { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
  const c = box.getCenter(new THREE.Vector3());
  group.children.forEach(m => { m.geometry.translate(-c.x, -box.min.y, -c.z); });
  group.name = "house flag";
  return group;
}
