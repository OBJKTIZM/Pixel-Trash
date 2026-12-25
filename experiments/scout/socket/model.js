import * as THREE from "three";

// A large 27 wrench socket, lying on its side. Built in mm: axis along +X
// (drive end at u = 0, mouth at u = 50), phi measured from the top towards +Z.

const DEG = Math.PI / 180;
const SIDES = 20, STEP = 360 / SIDES;
const CRACK = 63;                  // on an outer vertex and on a hex corner
const SEAM = CRACK - 13 * STEP;    // texture seam, underneath
const PROFILE = [[0, 16.5], [14.5, 16.5], [17.5, 20.2], [48.8, 20.2], [50, 19.2]];
const HEX_R = 15.9, HEX_FLOOR = 24, TIP_OUT = 27.5, TIP_IN = 32;
const KINK = 39.5, KINK_PHI = 2.6, TIP_PHI = -1.2;   // the crack wanders a little
const SQ_R = 12.45, SQ_DEPTH = 18;

// texture layout, px
const TEX = 512, OUT_W = 214;
const S = [0];
for (let j = 1; j < PROFILE.length; j++) {
  S.push(S[j - 1] + Math.hypot(PROFILE[j][0] - PROFILE[j - 1][0], PROFILE[j][1] - PROFILE[j - 1][1]));
}
const KS = OUT_W / S[S.length - 1];
const MOUTH = { x: 300, y: 80, k: 3.8 }, DRIVE = { x: 446, y: 70, k: 3.8 };
const HW = { x: 222, y: 172, w: 92, h: 330 };    // hex walls: depth across, round down
const SW = { x: 322, y: 172, w: 62, h: 240 };    // square walls
const HF = { x: 448, y: 204, k: 3.4 }, SF = { x: 448, y: 306, k: 3.4 };
const CF = { x: 400, y: 364, w: 100, h: 56 };    // crack faces

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  let seed = 2741;
  const rnd = () => {                                // mulberry32
    let t = (seed = (seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const BASE = [101, 98, 92];
  g.fillStyle = `rgb(${BASE})`;
  g.fillRect(0, 0, TEX, TEX);

  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (x, y, w, h, fn) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore();
  };

  // slow, soft unevenness
  for (let i = 0; i < 520; i++) {
    dab(rnd() * TEX, rnd() * TEX, 10 + rnd() * 30, rnd() < 0.5 ? "52,49,44" : "138,134,126", 0.08);
  }

  const RUST = ["88,60,38", "99,68,42", "107,75,48", "80,56,38"];
  const rust = () => RUST[(rnd() * RUST.length) | 0];
  const DEEP = ["95,70,54", "101,76,59", "107,81,64"];   // the film inside the holes
  const deep = () => DEEP[(rnd() * DEEP.length) | 0];

  // ---- outside ----
  const yOf = (phi) => ((phi - SEAM) / 360) * TEX;
  const xU = (u) => (S[2] + (u - 17.5)) * KS;     // on the big body
  clip(0, 0, OUT_W, TEX, () => {
    const wrap = (x, y, r, rgb, a) => {
      dab(x, y, r, rgb, a);
      if (y < r) dab(x, y + TEX, r, rgb, a);
      if (y > TEX - r) dab(x, y - TEX, r, rgb, a);
    };
    // rubbed paler: the top and front of the body, and the rim ridges
    for (let i = 0; i < 230; i++) {
      const phi = 15 + (rnd() + rnd() - 1) * 75;
      wrap(xU(30 + rnd() * 18), yOf(phi), 8 + rnd() * 16, "134,130,121", 0.085);
    }
    for (const s of [0.8, S[3], S[4] - 1, S[2] + 0.6]) {
      for (let y = 0; y < TEX; y += 5) {
        wrap(s * KS + (rnd() - 0.5) * 2, y + rnd() * 4, 4 + rnd() * 4, "148,143,132", 0.15 + rnd() * 0.12);
      }
    }
    // grip band: fine knurl between two soft grooves
    const b0 = xU(20.6), b1 = xU(28.2);
    g.fillStyle = "rgba(52,48,44,0.14)";
    g.fillRect(b0, 0, b1 - b0, TEX);
    clip(b0, 0, b1 - b0, TEX, () => {
      const P = TEX / 56, W = b1 - b0;
      for (const [off, col] of [[0, "rgba(38,34,30,0.45)"], [2.2, "rgba(158,153,142,0.28)"]]) {
        g.strokeStyle = col; g.lineWidth = 1.7;
        for (let i = -6; i < 62; i++) {
          g.beginPath(); g.moveTo(b0, i * P + off); g.lineTo(b1, i * P + W + off); g.stroke();
          g.beginPath(); g.moveTo(b0, i * P + W + off); g.lineTo(b1, i * P + off); g.stroke();
        }
      }
    });
    for (const x of [b0, b1]) {
      g.fillStyle = "rgba(42,38,34,0.7)"; g.fillRect(x - 1.6, 0, 2.6, TEX);
      g.fillStyle = "rgba(160,155,144,0.45)"; g.fillRect(x + 1.0, 0, 1.6, TEX);
    }

    // brown rust film gathered in the step, one ragged band
    const s0 = S[1] * KS, s1 = S[2] * KS;
    for (let y = 0; y < TEX; y += 2) {
      const t = (y / TEX) * Math.PI * 2;
      const reach = 1 + 0.35 * Math.sin(t * 3 + 1) + 0.25 * Math.sin(t * 7 + 4) + 0.2 * Math.sin(t * 13);
      for (let i = 0; i < 4; i++) {
        wrap(s0 + rnd() * (s1 - s0), y + rnd() * 3, 4 + rnd() * 5, rust(), 0.38);
      }
      wrap(s0 - rnd() * 13 * reach, y, 3 + rnd() * 6, rust(), 0.3);
      wrap(s1 + rnd() * 9 * reach, y, 3 + rnd() * 5, rust(), 0.28);
    }
    for (let i = 0; i < 260; i++) {
      const x = s0 - 3 + rnd() * (s1 - s0 + 6), y = rnd() * TEX;
      wrap(x, y, 1.2 + rnd() * 0.8, "66,49,38", 0.4);
    }

    // stamped 27, reading along the axis
    const cx = xU(38.6), cy = yOf(17), h = 39, w = 21, gap = 8;
    const glyphs = (dx, dy, col, lw) => {
      g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.lineJoin = "round";
      let x = cx - w - gap / 2 + dx;
      const y = cy - h / 2 + dy;
      g.beginPath();                                  // 2
      g.moveTo(x, y + h * 0.24);
      g.bezierCurveTo(x + w * 0.02, y - h * 0.07, x + w * 0.98, y - h * 0.07, x + w, y + h * 0.26);
      g.bezierCurveTo(x + w, y + h * 0.48, x + w * 0.3, y + h * 0.7, x, y + h);
      g.lineTo(x + w, y + h);
      g.stroke();
      x += w + gap;
      g.beginPath();                                  // 7
      g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.32, y + h);
      g.stroke();
    };
    glyphs(1.3, 1.6, "rgba(182,177,165,0.7)", 5.4);
    glyphs(0, 0, "rgba(44,39,34,0.93)", 5.0);

    // crack: soft brown staining, and a hairline past the open slit
    const yc = yOf(CRACK);
    const bend = (u) => yOf(CRACK + (u > KINK ? KINK_PHI * (48.8 - u) / (48.8 - KINK)
      : TIP_PHI + (KINK_PHI - TIP_PHI) * Math.max(0, u - TIP_OUT) / (KINK - TIP_OUT))) - yc;
    for (let u = 50; u > TIP_OUT - 2; u -= 0.7) {
      const f = (u - TIP_OUT + 2) / (52 - TIP_OUT);
      for (const side of [-1, 1]) {
        dab(xU(u), yc + bend(u) + side * (2.5 + rnd() * 3), 3 + 6 * f * rnd(), rust(), 0.2 + 0.2 * f);
      }
    }
    g.lineCap = "round";
    const t = bend(TIP_OUT);
    const pts = [[TIP_OUT + 3, bend(TIP_OUT + 3)], [TIP_OUT, t], [TIP_OUT - 2, t + 1.6],
      [TIP_OUT - 3.6, t + 1.0], [TIP_OUT - 5.5, t + 2.6]];
    for (let i = 0; i < pts.length - 1; i++) {
      g.strokeStyle = "rgba(38,31,26,0.85)";
      g.lineWidth = 2.4 - i * 0.55;
      g.beginPath();
      g.moveTo(xU(pts[i][0]), yc + pts[i][1]);
      g.lineTo(xU(pts[i + 1][0]), yc + pts[i + 1][1]);
      g.stroke();
    }
  });

  // ---- end faces: mouth rim and drive rim, rubbed ----
  for (const [f, R, Ri, n, a0] of [[MOUTH, 19.6, HEX_R, 6, CRACK], [DRIVE, 16.4, SQ_R, 4, 45]]) {
    const R2 = 21.5 * f.k;
    clip(f.x - R2, Math.max(0, f.y - R2), R2 * 2, R2 * 2, () => {
      for (let i = 0; i < 150; i++) {
        const a = rnd() * Math.PI * 2, r = (R - rnd() * 4) * f.k;
        dab(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 4 + rnd() * 6, "134,129,118", 0.12);
      }
      // brown creeping out of the hole, thickest at the hole's edge
      for (let k = 0; k < n; k++) {
        const P = (j) => {
          const phi = (a0 + (360 / n) * j) * DEG;
          return [f.x - Math.sin(phi) * Ri * f.k, f.y - Math.cos(phi) * Ri * f.k];
        };
        const a = P(k), b = P(k + 1);
        for (let i = 0; i < 26; i++) {
          const t = rnd();
          dab(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2.5 + rnd() * 5.5, rust(), 0.27);
        }
      }
    });
  }

  // ---- inside the holes: rust film, deeper and darker towards the floor ----
  const bore = (b, faces) => {
    clip(b.x - 3, b.y - 3, b.w + 6, b.h + 6, () => {
      g.fillStyle = "rgb(95,72,56)";
      g.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6);
      for (let i = 0; i < 520; i++) {
        dab(b.x + rnd() * b.w, b.y + rnd() * b.h, 3 + rnd() * 9, deep(), 0.3);
      }
      for (let i = 0; i < 70; i++) {                   // steel showing near the opening
        dab(b.x + b.w * (1 - rnd() * rnd() * 0.6), b.y + rnd() * b.h, 3 + rnd() * 8, "104,97,87", 0.2);
      }
      const gr = g.createLinearGradient(b.x, 0, b.x + b.w, 0);  // x = 0 is the floor
      gr.addColorStop(0, "rgba(28,20,14,0.8)");
      gr.addColorStop(0.5, "rgba(28,20,14,0.46)");
      gr.addColorStop(0.9, "rgba(30,22,16,0.08)");
      gr.addColorStop(1, "rgba(30,23,18,0)");
      g.fillStyle = gr;
      g.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6);
      for (let y = b.y; y < b.y + b.h; y += 3) {       // the mouth edge, rubbed
        dab(b.x + b.w - 1, y, 3 + rnd() * 2, "128,120,108", 0.28);
      }
      for (let k = 0; k <= faces; k++) {               // corners of the hole
        g.fillStyle = "rgba(34,27,22,0.28)";
        g.fillRect(b.x, b.y + (b.h * k) / faces - 1.2, b.w, 2.4);
      }
    });
  };
  bore(HW, 6);
  bore(SW, 4);
  g.fillStyle = "rgba(38,28,20,0.2)";             // the small hole sits darker
  g.fillRect(SW.x - 3, SW.y - 3, SW.w + 6, SW.h + 6);
  for (const f of [HF, SF]) {
    const R = (f === HF ? HEX_R : SQ_R) * f.k;
    clip(f.x - R - 3, f.y - R - 3, 2 * R + 6, 2 * R + 6, () => {
      g.fillStyle = "rgb(48,35,26)";
      g.fillRect(f.x - R - 3, f.y - R - 3, 2 * R + 6, 2 * R + 6);
      for (let i = 0; i < 170; i++) {
        dab(f.x + (rnd() * 2 - 1) * R, f.y + (rnd() * 2 - 1) * R, 3 + rnd() * 9, deep(), 0.18);
      }
      dab(f.x, f.y, R * 0.9, "36,27,21", 0.4);
    });
  }
  // broken faces of the crack
  g.fillStyle = "rgb(76,60,48)";
  g.fillRect(CF.x - 4, CF.y - 4, CF.w + 8, CF.h + 8);
  for (let i = 0; i < 90; i++) dab(CF.x + rnd() * CF.w, CF.y + rnd() * CF.h, 3 + rnd() * 6, rust(), 0.3);

  // fine grain over everything: soft specks 2 to 3 px across
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  const N = 232, CELL = 2.3, lat = new Float32Array(N * N);
  for (let i = 0; i < lat.length; i++) lat[i] = rnd() - 0.5;
  for (let y = 0; y < TEX; y++) {
    const fy = y / CELL, y0 = fy | 0, ty = fy - y0;
    for (let x = 0; x < TEX; x++) {
      const fx = x / CELL, x0 = fx | 0, tx = fx - x0, k = y0 * N + x0;
      const n = ((lat[k] * (1 - tx) + lat[k + 1] * tx) * (1 - ty) +
        (lat[k + N] * (1 - tx) + lat[k + N + 1] * tx) * ty) * 10 + (rnd() - 0.5) * 3;
      const i = (y * TEX + x) * 4;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
  }
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeGeometry() {
  const pos = [], nor = [], uv = [];
  const V = (p, n, t) => ({ p: new THREE.Vector3(...p), n: new THREE.Vector3(...n).normalize(), t });
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), sum = new THREE.Vector3();
  function tri(a, b, c) {
    e1.subVectors(b.p, a.p); e2.subVectors(c.p, a.p);
    sum.copy(a.n).add(b.n).add(c.n);
    if (e1.cross(e2).dot(sum) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      pos.push(v.p.x, v.p.y, v.p.z);
      nor.push(v.n.x, v.n.y, v.n.z);
      uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX);
    }
  }
  // point at axial u, radius r, angle phi, shifted sideways by d
  const at = (u, r, phi, d = 0) => {
    const c = Math.cos(phi * DEG), s = Math.sin(phi * DEG);
    return [u - 25, r * c - d * s, r * s + d * c];
  };
  const radial = (phi) => [0, Math.cos(phi * DEG), Math.sin(phi * DEG)];
  const tangent = (phi) => [0, -Math.sin(phi * DEG), Math.cos(phi * DEG)];

  // the crack: half gap and outward spread at axial position u
  const gapAt = (u, tip) => 0.55 * Math.max(0, (u - tip) / (50 - tip));
  const spreadAt = (u, tip) => 1.2 * Math.max(0, (u - tip) / (50 - tip));

  // column i = 0..SIDES starting and ending at the crack
  function outer(j, i) {
    const [u, r] = PROFILE[j];
    let d = 0, dr = 0;
    if (i === 0 || i === SIDES) { d = gapAt(u, TIP_OUT) * (i === 0 ? 1 : -1); dr = spreadAt(u, TIP_OUT); }
    else if (i === 1 || i === SIDES - 1) dr = spreadAt(u, TIP_OUT) * 0.35;
    return at(u, r + dr, CRACK + STEP * i, d);
  }
  function kink(col) {
    return at(KINK, 20.2 + spreadAt(KINK, TIP_OUT), CRACK + STEP * col + KINK_PHI,
      gapAt(KINK, TIP_OUT) * (col === 0 ? 1 : -1));
  }
  const wrap = (phi) => SEAM + ((((phi - SEAM) % 360) + 360) % 360);
  const outUV = (s, phi) => [s * KS, ((phi - SEAM) / 360) * TEX];

  for (let j = 0; j < PROFILE.length - 1; j++) {
    const du = PROFILE[j + 1][0] - PROFILE[j][0], dr = PROFILE[j + 1][1] - PROFILE[j][1];
    const L = Math.hypot(du, dr), na = -dr / L, nr = du / L;
    for (let i = 0; i < SIDES; i++) {
      const phi0 = CRACK + STEP * i, phi1 = phi0 + STEP;
      const t0 = wrap(phi0 + 0.001) - 0.001, t1 = t0 + STEP;
      const vert = (jj, col) => {
        const phi = col === i ? phi0 : phi1;
        const r = radial(phi);
        return V(outer(jj, col), [na, r[1] * nr, r[2] * nr], outUV(S[jj], col === i ? t0 : t1));
      };
      const a = vert(j, i), b = vert(j, i + 1), c = vert(j + 1, i + 1), d = vert(j + 1, i);
      const atSeam = j === 2 && (i === 0 || i === SIDES - 1);
      if (!atSeam) { tri(a, b, c); tri(a, c, d); continue; }
      const phiS = i === 0 ? phi0 : phi1, tS = i === 0 ? t0 : t1;
      const onCrack = (u, p, dv) => V(dv, radial(phiS + p), outUV(S[2] + (u - PROFILE[2][0]), tS + p));
      const T = onCrack(TIP_OUT, TIP_PHI, at(TIP_OUT, 20.2, phiS + TIP_PHI));
      const K = onCrack(KINK, KINK_PHI, kink(i === 0 ? 0 : SIDES));
      if (i === 0) { tri(a, b, T); tri(T, b, K); tri(K, b, c); tri(K, c, d); }
      else { tri(a, b, T); tri(a, T, K); tri(a, K, d); tri(K, c, d); }
    }
  }

  // zip two loops, ordered by angle, into a flat ring
  function zip(out, inn) {
    let i = 0, k = 0;
    while (i < out.length - 1 || k < inn.length - 1) {
      const takeOut = k >= inn.length - 1 || (i < out.length - 1 && out[i + 1].a <= inn[k + 1].a);
      if (takeOut) { tri(out[i].v, out[i + 1].v, inn[k].v); i++; }
      else { tri(inn[k].v, out[i].v, inn[k + 1].v); k++; }
    }
  }
  const capUV = (f, p) => [f.x - p[2] * f.k, f.y - p[1] * f.k];
  const cap = (f, p, nx) => V(p, [nx, 0, 0], capUV(f, p));

  // hex hole
  function hex(u, k) {
    const seam = k === 0 || k === 6;
    const d = seam ? gapAt(u, TIP_IN) * (k === 0 ? 1 : -1) : 0;
    const dr = seam ? spreadAt(u, TIP_IN) : 0;
    return at(u, HEX_R + dr, CRACK + 60 * k, d);
  }
  const mouthOut = [], mouthIn = [];
  for (let i = 0; i <= SIDES; i++) mouthOut.push({ a: CRACK + STEP * i, v: cap(MOUTH, outer(4, i), 1) });
  for (let k = 0; k <= 6; k++) mouthIn.push({ a: CRACK + 60 * k, v: cap(MOUTH, hex(50, k), 1) });
  zip(mouthOut, mouthIn);

  for (let k = 0; k < 6; k++) {
    const n = radial(CRACK + 60 * k + 30).map((x) => -x);
    const wv = (u, col) => V(hex(u, col), n, [
      HW.x + ((u - HEX_FLOOR) / (50 - HEX_FLOOR)) * HW.w, HW.y + (col / 6) * HW.h]);
    const a = wv(HEX_FLOOR, k), b = wv(HEX_FLOOR, k + 1), c = wv(50, k + 1), d = wv(50, k);
    if (k === 0) { const T = wv(TIP_IN, 0); tri(a, b, T); tri(T, b, c); tri(T, c, d); }
    else if (k === 5) { const T = wv(TIP_IN, 6); tri(a, b, T); tri(a, T, d); tri(T, c, d); }
    else { tri(a, b, c); tri(a, c, d); }
  }
  const hf = [];
  for (let k = 0; k < 6; k++) hf.push(cap(HF, hex(HEX_FLOOR, k), 1));
  for (let k = 1; k < 5; k++) tri(hf[0], hf[k], hf[k + 1]);

  // broken faces of the crack
  for (const [col, hcol, sg] of [[0, 0, -1], [SIDES, 6, 1]]) {
    const phi = CRACK + STEP * col;
    const n = tangent(phi).map((x) => x * sg);
    const cv = (p) => V(p, n, [
      CF.x + ((p[0] + 25 - TIP_OUT) / (50 - TIP_OUT)) * CF.w,
      CF.y + ((Math.hypot(p[1], p[2]) - 15) / 7) * CF.h]);
    const M = cv(hex(50, hcol)), R5 = cv(outer(4, col)), R4 = cv(outer(3, col));
    const T = cv(at(TIP_OUT, 20.2, phi + TIP_PHI)), K = cv(kink(col));
    const Ti = cv(at(TIP_IN, HEX_R, phi));
    tri(M, R5, R4); tri(M, R4, K); tri(M, K, Ti); tri(Ti, K, T);
  }

  // drive end and its square hole
  const dOut = [], dIn = [];
  const first = CRACK - 2 * STEP;   // so both loops start near 45
  for (let i = 0; i <= SIDES; i++) {
    const phi = first + STEP * i;
    dOut.push({ a: phi, v: cap(DRIVE, at(0, PROFILE[0][1], phi), -1) });
  }
  for (let k = 0; k <= 4; k++) dIn.push({ a: 45 + 90 * k, v: cap(DRIVE, at(0, SQ_R, 45 + 90 * k), -1) });
  zip(dOut, dIn);
  for (let k = 0; k < 4; k++) {
    const p0 = 45 + 90 * k, p1 = p0 + 90;
    const n = radial(p0 + 45).map((x) => -x);
    const wv = (u, phi, col) => V(at(u, SQ_R, phi), n, [
      SW.x + (1 - u / SQ_DEPTH) * SW.w, SW.y + (col / 4) * SW.h]);
    const a = wv(SQ_DEPTH, p0, k), b = wv(SQ_DEPTH, p1, k + 1), c = wv(0, p1, k + 1), d = wv(0, p0, k);
    tri(a, b, c); tri(a, c, d);
  }
  const sf = [];
  for (let k = 0; k < 4; k++) sf.push(cap(SF, at(SQ_DEPTH, SQ_R, 45 + 90 * k), -1));
  tri(sf[0], sf[1], sf[2]); tri(sf[0], sf[2], sf[3]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export default function make() {
  const geo = makeGeometry();
  geo.scale(0.001, 0.001, 0.001);
  geo.rotateY(-15 * DEG);            // mouth a little towards the front
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.62, metalness: 0.4 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "socket";
  const group = new THREE.Group();
  group.name = "socket";
  group.add(mesh);
  return group;
}
