import * as THREE from "three";

const SIDES = 16;
const R = 0.0636;                       // body radius
const TEX = 512;
const BODY_H = 168, BODY_PX = 256;      // body strip: mm tall, px tall
const PXMM = TEX / (2 * Math.PI * R * 1000);

// ---------- noise ----------
function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - xi), fy = s(y - yi), fz = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0,0,0), c(1,0,0), fx), l(c(0,1,0), c(1,1,0), fx), fy),
           l(l(c(0,0,1), c(1,0,1), fx), l(c(0,1,1), c(1,1,1), fx), fy), fz);
}
function fbm(x, y, z) {
  return 0.55 * noise(x, y, z) + 0.3 * noise(x * 2.1 + 5, y * 2.1, z * 2.1) + 0.15 * noise(x * 4.3, y * 4.3 + 9, z * 4.3);
}
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const RED = [118, 66, 52];          // faded brick
const CHALK = [150, 118, 104];
const FLOUR = [186, 174, 146];
const CREAM = [200, 184, 144];
const YELLOW = [172, 138, 76];
const INK = [88, 38, 30];
const TIN = [126, 121, 110];
const RUST = [104, 68, 44];
const RUST_DARK = [68, 45, 33];
const RUST_PALE = [134, 96, 62];

// fine grain and a slow unevenness, for plain surfaces (point given in mm)
function aged(c, x, y, z) {
  const slow = (fbm(x / 34, y / 34, z / 34) - 0.5) * 0.2;
  const grain = (noise(x / 1.5, y / 1.5, z / 1.5) - 0.5) * 0.11;
  return shade(c, 1 + slow + grain);
}
// rust colour at a point: mottled dull brown, tiny pits only a little darker
function rust(x, y, z) {
  let c = mix(RUST_DARK, RUST, smooth(0.3, 0.55, fbm(x / 7, y / 7, z / 7)));
  c = mix(c, RUST_PALE, smooth(0.55, 0.8, fbm(x / 6 + 31, y / 6, z / 6)) * 0.6);
  return shade(c, 0.93 + 0.14 * noise(x / 1.3, y / 1.3, z / 1.3));
}

// ---------- the dent: an oval hollow, wider than tall ----------
const DENT = { deg: 67.5, y: 43, a: 34, b: 24 };   // centre, half width and half height in mm
const arc = (deg) => deg * Math.PI / 180 * R * 1000;

// ---------- the word ----------
function wordMask() {
  const cv = document.createElement("canvas");
  cv.width = TEX; cv.height = BODY_PX;
  const g = cv.getContext("2d");
  const sy = BODY_PX / BODY_H;
  g.setTransform(PXMM, 0, 0, -sy, TEX / 2, BODY_H * sy);
  g.strokeStyle = "#000"; g.lineWidth = 4.3; g.lineCap = "butt"; g.lineJoin = "round";
  const W = 12, H = 25, GAP = 4.3, h = 2.15;
  const total = 5 * W + 4 * GAP;
  const base = 86.5;
  const path = (x, pts) => { g.beginPath(); pts(x, base); g.stroke(); };
  let x = -total / 2;
  // F
  path(x, (x, y) => { g.moveTo(x + h, y); g.lineTo(x + h, y + H); });
  path(x, (x, y) => { g.moveTo(x, y + H - h); g.lineTo(x + W, y + H - h); });
  path(x, (x, y) => { g.moveTo(x, y + H * 0.53); g.lineTo(x + W * 0.85, y + H * 0.53); });
  x += W + GAP;
  // L
  path(x, (x, y) => { g.moveTo(x + h, y + H); g.lineTo(x + h, y); });
  path(x, (x, y) => { g.moveTo(x, y + h); g.lineTo(x + W * 0.95, y + h); });
  x += W + GAP;
  // O
  path(x, (x, y) => { g.roundRect(x + h, y + h, W - 2 * h, H - 2 * h, (W - 2 * h) / 2); });
  x += W + GAP;
  // U
  path(x, (x, y) => {
    const r = W / 2 - h;
    g.moveTo(x + h, y + H); g.lineTo(x + h, y + h + r);
    g.arc(x + W / 2, y + h + r, r, Math.PI, 2 * Math.PI, false);
    g.lineTo(x + W - h, y + H);
  });
  x += W + GAP;
  // R
  path(x, (x, y) => { g.moveTo(x + h, y); g.lineTo(x + h, y + H); });
  path(x, (x, y) => {
    g.moveTo(x + h, y + H - h); g.lineTo(x + W - h - 3.5, y + H - h);
    g.quadraticCurveTo(x + W - h, y + H - h, x + W - h, y + H - 7);
    g.quadraticCurveTo(x + W - h, y + H * 0.46, x + W - h - 3.5, y + H * 0.46);
    g.lineTo(x + h, y + H * 0.46);
  });
  path(x, (x, y) => { g.moveTo(x + W * 0.45, y + H * 0.46); g.lineTo(x + W - 1.8, y); });
  return g.getImageData(0, 0, TEX, BODY_PX).data;
}

// ---------- texture ----------
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const word = wordMask();
  const put = (px, py, c) => {
    const i = (py * TEX + px) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  };
  const RM = R * 1000;

  // body wall
  for (let py = 0; py < BODY_PX; py++) for (let px = 0; px < TEX; px++) {
    const deg = (px + 0.5) / TEX * 360 - 180;
    const a = deg * Math.PI / 180;
    const y = BODY_H - (py + 0.5) / BODY_PX * BODY_H;
    const s = arc(deg);
    const X = Math.sin(a) * RM, Z = Math.cos(a) * RM;
    let c = aged(RED, X, y, Z);

    // cream panel, yellowed
    const hw = 47, y0 = 74, y1 = 124, rr = 7;
    const qx = Math.abs(s) - (hw - rr), qy = Math.abs(y - (y0 + y1) / 2) - ((y1 - y0) / 2 - rr);
    const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
    if (sd < 0.6) {
      let p = CREAM;
      const tone = smooth(0.34, 0.72, fbm(X / 23 + 7, y / 17, Z / 23));
      const edge = smooth(-12, 0, sd + (fbm(X / 6, y / 6, Z / 6) - 0.5) * 11);
      p = mix(p, YELLOW, clamp(0.12 + tone * 0.62 + edge * 0.55));
      // one old tide mark in a corner
      const t = Math.hypot(s + 36, (y - 80) * 1.2) + (fbm(X / 8, y / 8 + 3, Z / 8) - 0.5) * 18;
      p = mix(p, [142, 104, 58], (1 - smooth(9, 19, t)) * 0.45);
      p = aged(p, X, y, Z);
      // thin printed rule
      const rule = 1 - smooth(0.45, 1.05, Math.abs(sd + 3.6));
      p = mix(p, INK, rule * 0.75);
      const ink = word[(py * TEX + px) * 4 + 3] / 255;
      p = mix(p, INK, ink * (0.9 - 0.3 * smooth(0.55, 0.8, fbm(X / 4, y / 4 + 11, Z / 4))));
      c = mix(c, p, 1 - smooth(-0.5, 0.6, sd));
    }

    // dent: soft shading in the hollow, and one thin ragged crack along its top ridge
    {
      const du = (s - arc(DENT.deg)) / DENT.a, dv = (y - DENT.y) / DENT.b;
      const rho = Math.hypot(du, dv);
      const bowl = 1 - smooth(0.25, 1.05, rho);
      c = shade(c, 1 - bowl * clamp(0.1 + dv * 0.55) * 0.42 + bowl * clamp(-dv * 1.4) * 0.09);
      const phi = Math.atan2(dv, du) * 180 / Math.PI;
      const ends = smooth(14, 62, phi) * (1 - smooth(112, 172, phi));
      if (ends > 0 && rho > 0.6 && rho < 1.4) {
        const off = (rho - 1) * Math.hypot(DENT.a * du, DENT.b * dv) / rho
          + (fbm(X / 4.2, y / 4.2, Z / 4.2) - 0.5) * 6;
        const w = ends * (0.9 + 3.4 * smooth(0.3, 0.75, fbm(X / 9 + 19, y / 9, Z / 9)));
        const line = (1 - smooth(w * 0.55, w * 0.55 + 1.1, Math.abs(off))) * smooth(0.05, 0.3, ends);
        c = mix(c, [176, 122, 100], (1 - smooth(0.4, 2.2, Math.abs(off + w * 0.6 + 1.4))) * ends * 0.3);
        c = mix(c, rust(X, y, Z), line);
      }
    }

    // rust at the foot seam: one ragged band, creeping up
    const creep = fbm(X / 17, 2.5, Z / 17), tooth = fbm(X / 4, y / 4, Z / 4);
    const foot = 9 + Math.pow(creep, 2.2) * 34 + (tooth - 0.5) * 11;
    c = mix(c, [112, 62, 44], (1 - smooth(foot, foot + 11, y)) * 0.55);
    c = mix(c, rust(X, y, Z), 1 - smooth(foot - 1.2, foot + 1.2, y));
    // painted rolled seam
    c = shade(c, 1 - 0.34 * (1 - smooth(0.3, 1.8, Math.abs(y - 9.2))) + 0.2 * (1 - smooth(0.4, 1.6, Math.abs(y - 4.8))));

    // rust under the lid's lip, running down
    const lipE = 151.5 - smooth(0.25, 0.8, fbm(X / 22, 8.5, Z / 22)) * 15 + (fbm(X / 4, y / 4 + 5, Z / 4) - 0.5) * 9;
    c = mix(c, [110, 64, 45], smooth(lipE - 12, lipE, y) * 0.5);
    // soft runs
    // uneven widths and gaps: a few long runs, not a fringe
    const col = noise(X / 3 + 50 + noise(X / 13, 2, Z / 13) * 3, 1.5, Z / 3), len = noise(X / 8, 3.5, Z / 8);
    const gate = smooth(0.34, 0.66, noise(X / 17 + 9, 6.5, Z / 17));
    const run = smooth(0.5, 0.78, col) * gate * smooth(lipE - 8 - len * len * 80, lipE - 2, y);
    c = mix(c, [86, 54, 36], run * 0.85 * (0.65 + 0.35 * noise(X / 2, y / 6, Z / 2)));
    c = mix(c, rust(X, y, Z), smooth(lipE - 1.2, lipE + 1.2, y));
    put(px, py, c);
  }

  // lid skirt: canvas rows 260..308 (top of lid to under the lip)
  for (let py = 256; py < 312; py++) for (let px = 0; px < TEX; px++) {
    const a = ((px + 0.5) / TEX * 360 - 180) * Math.PI / 180;
    const X = Math.sin(a) * 67, Z = Math.cos(a) * 67;
    const y = (308 - (py + 0.5)) / 48 * 28;   // 0 under the lip, 28 at the top edge
    let c = aged(RED, X, y + 200, Z);
    // rolled bead and pressed line
    c = shade(c, 1 + 0.2 * (1 - smooth(0.4, 1.7, Math.abs(y - 7.2))) - 0.3 * (1 - smooth(0.3, 1.4, Math.abs(y - 9.4))));
    c = shade(c, 1 + 0.16 * (1 - smooth(0.4, 1.8, Math.abs(y - 24.3))));
    const e = 6 + Math.pow(fbm(X / 13 + 3, 4.5, Z / 13), 2) * 11 + (fbm(X / 3, y / 3, Z / 3) - 0.5) * 6;
    c = mix(c, [108, 63, 45], (1 - smooth(e, e + 5, y)) * 0.55);
    c = mix(c, rust(X, y + 90, Z), 1 - smooth(e - 1, e + 1, y));
    c = mix(c, CHALK, smooth(18, 27, y) * 0.3);
    c = shade(c, 0.72 + 0.28 * smooth(0.6, 2.2, y));   // the lip's lower edge
    put(px, py, c);
  }

  // discs: lid top and canister bottom
  const disc = (cx, cy, rad, mm, fn) => {
    for (let py = cy - rad - 3; py <= cy + rad + 3; py++) for (let px = cx - rad - 3; px <= cx + rad + 3; px++) {
      const x = (px + 0.5 - cx) / rad * mm, z = (py + 0.5 - cy) / rad * mm;
      put(px, py, fn(x, z, Math.hypot(x, z)));
    }
  };
  disc(84, 402, 78, 62, (x, z, r) => {
    let c = aged(RED, x, 300, z);
    // pressed ring
    c = shade(c, 1 - 0.22 * (1 - smooth(0.4, 1.8, Math.abs(r - 45))) + 0.18 * (1 - smooth(0.4, 1.8, Math.abs(r - 47.6))));
    c = shade(c, 1 + 0.12 * smooth(57, 61, r));
    // chalky bloom
    c = mix(c, CHALK, 0.3 + smooth(0.35, 0.7, fbm(x / 24, 12.5, z / 24)) * 0.4);
    c = shade(c, 1 + (noise(x / 1.6, 3, z / 1.6) - 0.5) * 0.08);
    return c;
  });
  disc(250, 402, 78, 66, (x, z, r) => {
    let c = aged(TIN, x, 400, z);
    c = shade(c, 1 - 0.25 * (1 - smooth(0.5, 2, Math.abs(r - 56))) + 0.15 * (1 - smooth(0.5, 2, Math.abs(r - 58.5))));
    const e = 54 - Math.pow(fbm(x / 20, 6.5, z / 20), 2) * 26 + (fbm(x / 4, 1.5, z / 4) - 0.5) * 9;
    c = mix(c, [112, 84, 60], smooth(e - 14, e, r) * 0.6);
    return mix(c, rust(x, 500, z), smooth(e - 1.2, e + 1.2, r));
  });

  // knob: a plain strip, a little grime where it meets the lid
  for (let py = 318; py < 350; py++) for (let px = 340; px < 500; px++) {
    const x = (px - 340) * 0.5, y = (348 - py) * 0.44;
    let c = aged(RED, x, y * 3 + 700, 3);
    c = mix(c, CHALK, smooth(6, 12, y) * 0.3);
    c = shade(c, 1 - 0.28 * (1 - smooth(0.5, 4, y)) + 0.14 * (1 - smooth(0.6, 2.2, Math.abs(y - 8))));
    put(px, py, c);
  }
  // inside wall: bare tin, flour haze settled low (one quarter turn, mirrored round)
  for (let py = 356; py < 512; py++) for (let px = 340; px < 424; px++) {
    const x = (px - 342) / 80 * 100, y = (508 - (py + 0.5)) / 148 * 162;
    let c = aged(TIN, x, y, 40);
    const top = 30 + (fbm(x / 22, y / 30, 2) - 0.5) * 34;
    c = mix(c, FLOUR, (1 - smooth(top - 22, top + 16, y)) * (0.38 + 0.3 * fbm(x / 9, y / 9, 8)));
    c = shade(c, 1 - 0.14 * smooth(148, 162, y));
    put(px, py, c);
  }
  // inside floor
  disc(468, 402, 40, 64, (x, z, r) => {
    let c = aged(TIN, x, 900, z);
    return mix(c, FLOUR, 0.25 + smooth(0.3, 0.7, fbm(x / 22, 3.5, z / 22)) * 0.35 + smooth(46, 64, r) * 0.2);
  });
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), f = new THREE.Vector3();
  return {
    // corners are {p, n, uv}; "out" fixes the winding
    tri(a, b, c, out) {
      e1.subVectors(b.p, a.p); e2.subVectors(c.p, a.p); f.crossVectors(e1, e2);
      const list = f.dot(out) >= 0 ? [a, b, c] : [a, c, b];
      for (const v of list) {
        pos.push(v.p.x, v.p.y, v.p.z);
        nor.push(v.n.x, v.n.y, v.n.z);
        uv.push(v.uv[0], v.uv[1]);
      }
    },
    done() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    },
  };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const radial = (a) => V(Math.sin(a), 0, Math.cos(a));
const at = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);
const profNormal = (a, p0, p1) => {       // outward normal of a band going from p0 to p1 (r, y)
  const dr = p1[0] - p0[0], dy = p1[1] - p0[1];
  return radial(a).multiplyScalar(dy).add(V(0, -dr, 0)).normalize();
};
// one band of a turned shape; n0 and n1 give the normal at each edge
function band(b, sides, first, p0, p1, v0, v1, n0, n1, skip = () => false) {
  const step = Math.PI * 2 / sides;
  for (let i = 0; i < sides; i++) {
    if (skip(i)) continue;
    const a0 = first + i * step, a1 = first + (i + 1) * step;
    const u = (a) => (a + Math.PI) / (Math.PI * 2);
    const q = (a, p, v, n) => ({ p: at(a, p[0], p[1]), n: n(a), uv: [u(a), v] });
    const A = q(a0, p0, v0, n0), B = q(a1, p0, v0, n0), C = q(a1, p1, v1, n1), D = q(a0, p1, v1, n1);
    const out = profNormal((a0 + a1) / 2, p0, p1);
    b.tri(A, B, C, out); b.tri(A, C, D, out);
  }
}

function bodyGeometry() {
  const b = builder();
  const step = Math.PI * 2 / SIDES, first = step / 2;
  const vY = (y) => 1 - (BODY_H - y * 1000) / BODY_H * BODY_PX / TEX;
  const P = [[0.0653, 0], [0.067, 0.0046], [R, 0.0092], [R, 0.166]];
  // rolled foot
  const nA = (a) => profNormal(a, P[0], P[1]);
  const nB = (a) => profNormal(a, P[1], P[2]);
  const nMid = (a) => nA(a).add(nB(a)).normalize();
  band(b, SIDES, first, P[0], P[1], vY(P[0][1]), vY(P[1][1]), nA, nMid);
  band(b, SIDES, first, P[1], P[2], vY(P[1][1]), vY(P[2][1]), nMid, nB);
  // wall, leaving out the five columns the dent takes
  band(b, SIDES, first, P[2], P[3], vY(P[2][1]), vY(P[3][1]), radial, radial, (i) => i < 5);

  // dented patch. A point on the wall at (s, y) mm, pushed in by "deep" mm; its normal
  // follows the slope of the bowl there, so the hollow shades softly
  const u = (deg) => (deg + 180) / 360;
  const wall = (deg, ymm) => {
    const a = deg * Math.PI / 180;
    return { p: at(a, R, ymm / 1000), n: radial(a), uv: [u(deg), vY(ymm / 1000)] };
  };
  const oval = (phi, rho, deep, slope) => {
    const c = Math.cos(phi), sn = Math.sin(phi);
    const deg = DENT.deg + rho * DENT.a * c / (R * 1000) * 180 / Math.PI;
    const ymm = DENT.y + rho * DENT.b * sn;
    const a = deg * Math.PI / 180;
    const along = V(Math.cos(a), 0, -Math.sin(a));
    const n = radial(a).addScaledVector(along, -slope * c / DENT.a).add(V(0, -slope * sn / DENT.b, 0)).normalize();
    return { p: at(a, R - deep / 1000, ymm / 1000), n, uv: [u(deg), vY(ymm / 1000)] };
  };
  const deg = (i) => (first + i * step) * 180 / Math.PI;
  const B = [0, 1, 2, 3, 4, 5].map((i) => wall(deg(i), P[2][1] * 1000));
  const T = [0, 1, 2, 3, 4, 5].map((i) => wall(deg(i), P[3][1] * 1000));
  const O = [...Array(12)].map((_, k) => oval(k * Math.PI / 6, 1, 0, 5));      // the ridge
  const Q = [...Array(6)].map((_, k) => oval(k * Math.PI / 3, 0.56, 11.5, 17)); // the floor of the bowl
  const tris = [
    [B[5], T[5], O[0]], [T[5], O[1], O[0]], [T[5], T[4], O[1]], [T[4], O[2], O[1]], [T[4], T[3], O[2]],
    [T[3], O[3], O[2]], [T[3], T[2], O[3]], [T[2], O[4], O[3]], [T[2], T[1], O[4]], [T[1], O[5], O[4]],
    [T[1], T[0], O[5]], [T[0], O[6], O[5]], [T[0], B[0], O[6]], [B[0], O[7], O[6]], [B[0], B[1], O[7]],
    [B[1], O[8], O[7]], [B[1], B[2], O[8]], [B[2], O[9], O[8]], [B[2], B[3], O[9]], [B[3], O[10], O[9]],
    [B[3], B[4], O[10]], [B[4], O[11], O[10]], [B[4], B[5], O[11]], [B[5], O[0], O[11]],
  ];
  for (let k = 0; k < 6; k++) {
    const q = Q[k], r = Q[(k + 1) % 6];
    tris.push([q, O[2 * k], O[2 * k + 1]], [q, O[2 * k + 1], r], [r, O[2 * k + 1], O[(2 * k + 2) % 12]]);
  }
  tris.push([Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]], [Q[0], Q[3], Q[5]], [Q[3], Q[4], Q[5]]);
  for (const [a, c, d] of tris) {
    const mid = a.p.clone().add(c.p).add(d.p);
    b.tri(a, c, d, V(mid.x, 0, mid.z));
  }

  // bottom
  const base = [];
  for (let i = 0; i < SIDES; i++) {
    const p = at(first + i * step, P[0][0], 0);
    base.push({ p, n: V(0, -1, 0), uv: [(250 + p.x / 0.066 * 78) / TEX, 1 - (402 - p.z / 0.066 * 78) / TEX] });
  }
  for (let i = 1; i < SIDES - 1; i++) b.tri(base[0], base[i], base[i + 1], V(0, -1, 0));

  // inside: bare tin wall facing inward, joined to the outer wall at the rim, and a floor
  const low = 0.004, lowR = R - 0.0007;
  const inU = (i) => (342 + (i % 8 < 4 ? i % 8 : 8 - i % 8) * 20) / TEX;
  const inV = (row) => 1 - row / TEX;
  const q = (i, r, y, row) => {
    const a = first + i * step;
    return { p: at(a, r, y), n: radial(a).negate(), uv: [inU(i), inV(row)] };
  };
  const floor = [];
  for (let i = 0; i < SIDES; i++) {
    const A = q(i, lowR, low, 508), Bq = q(i + 1, lowR, low, 508);
    const C = q(i + 1, R, P[3][1], 360), D = q(i, R, P[3][1], 360);
    const out = radial(first + (i + 0.5) * step).negate();
    b.tri(A, Bq, C, out); b.tri(A, C, D, out);
    floor.push({ p: A.p, n: V(0, 1, 0), uv: [(468 + A.p.x / 0.064 * 40) / TEX, inV(402 + A.p.z / 0.064 * 40)] });
  }
  for (let i = 1; i < SIDES - 1; i++) b.tri(floor[0], floor[i], floor[i + 1], V(0, 1, 0));
  return b.done();
}

function lidGeometry() {
  const b = builder();
  const step = Math.PI * 2 / SIDES, first = step / 2;
  // y from the bottom of the skirt
  const L = [[0.0665, 0], [0.0668, 0.021], [0.0622, 0.0252]];
  const v = (row) => 1 - row / TEX;
  const nSide = (a) => profNormal(a, L[0], L[1]);
  const nCham = (a) => profNormal(a, L[1], L[2]);
  const nRoll = (a) => nSide(a).add(nCham(a)).normalize();
  band(b, SIDES, first, L[0], L[1], v(308), v(272), nSide, nRoll);
  band(b, SIDES, first, L[1], L[2], v(272), v(261), nRoll, nCham);
  const top = [];
  for (let i = 0; i < SIDES; i++) {
    const p = at(first + i * step, L[2][0], L[2][1]);
    top.push({ p, n: V(0, 1, 0), uv: [(84 + p.x / 0.062 * 78) / TEX, v(402 + p.z / 0.062 * 78)] });
  }
  for (let i = 1; i < SIDES - 1; i++) b.tri(top[0], top[i], top[i + 1], V(0, 1, 0));

  // knob: waisted foot, soft domed cap, 10 sides
  const K = [[0.0066, 0.0252], [0.0128, 0.0334]], APEX = 0.0374;
  const kv = (y) => v(348 - (y - K[0][1]) * 1000 / 0.44);
  const ks = 10, st = Math.PI * 2 / ks;
  const ku = (i) => (342 + i / ks * 150) / TEX;
  const sideN = (a) => profNormal(a, K[0], K[1]);
  const rimN = (a) => radial(a).multiplyScalar(0.72).add(V(0, 0.7, 0)).normalize();
  for (let i = 0; i < ks; i++) {
    const a0 = i * st, a1 = (i + 1) * st, am = a0 + st / 2;
    const q = (a, j, r, y, n) => ({ p: at(a, r, y), n, uv: [ku(j), kv(y)] });
    const A = q(a0, i, ...K[0], sideN(a0)), B = q(a1, i + 1, ...K[0], sideN(a1));
    const C = q(a1, i + 1, ...K[1], sideN(a1)), D = q(a0, i, ...K[1], sideN(a0));
    b.tri(A, B, C, radial(am)); b.tri(A, C, D, radial(am));
    const E = q(a0, i, ...K[1], rimN(a0)), F = q(a1, i + 1, ...K[1], rimN(a1));
    const G = { p: V(0, APEX, 0), n: V(0, 1, 0), uv: [ku(i + 0.5), kv(APEX)] };
    b.tri(E, F, G, V(0, 1, 0));
  }
  return b.done();
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.12 });
  const thin = mat.clone();
  thin.side = THREE.DoubleSide;
  const group = new THREE.Group();
  group.name = "kitchen canister";
  const body = new THREE.Mesh(bodyGeometry(), mat);
  body.name = "body";
  const lid = new THREE.Mesh(lidGeometry(), thin);
  lid.name = "lid";
  // still on, but sitting a little proud and askew
  lid.position.set(0, 0.1527, 0);
  lid.rotation.set(-0.028, 0, 0.038);
  group.add(body, lid);
  return group;
}
