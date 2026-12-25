import * as THREE from "three";

// Motorcycle tire baseline: street rear tire, 130/90-16, lying flat. Painting copied from the detailed model.
// Axle is Y. Brand sits on the upper sidewall at the back (-Z).

const W = 1024, H = 1024;
const SIDES = 24;

// ---------- small helpers ----------
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry(20261211);
const rr = (a, b) => a + (b - a) * rnd();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function sm(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function hash2(ix, iy, seed) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, cx, cy, seed) {
  const gx = x * cx, gy = y * cy;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const xa = ((x0 % cx) + cx) % cx, xb = (xa + 1) % cx;
  const a = hash2(xa, y0, seed), b = hash2(xb, y0, seed);
  const c = hash2(xa, y0 + 1, seed), d = hash2(xb, y0 + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y, seed, cx = 4, cy = 3, oct = 4) {
  let s = 0, a = 0.5, t = 0;
  for (let k = 0; k < oct; k++) { s += a * vnoise(x, y, cx << k, cy << k, seed + k); t += a; a *= 0.5; }
  return s / t;
}
function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas"); c.width = W; c.height = H; return c;
  }
  return new OffscreenCanvas(W, H);
}

// ---------- profile (r, y) of the section, metres ----------
const CC = 0.252, CA = 0.0711, CB = 0.0655;
const half = [[0.203, 0.040], [0.211, 0.0485], [0.230, 0.0605], [CC, CB]];
for (const th of [72, 52, 34, 17]) {
  const t = th * Math.PI / 180;
  half.push([CC + CA * Math.cos(t), CB * Math.sin(t)]);
}
const prof = half.concat(half.slice().reverse().map(([r, y]) => [r, -y]));
const R = prof.length;
const Y0 = CB;
const sRow = [0];
for (let i = 1; i < R; i++) {
  sRow.push(sRow[i - 1] + 1000 * Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
}
const LMAIN = sRow[R - 1];
const WALL = 80;
const LTOT = LMAIN + WALL;

function rAt(sMm) {
  if (sMm >= LMAIN) return 0.203;
  for (let i = 1; i < R; i++) {
    if (sMm <= sRow[i]) {
      const t = (sMm - sRow[i - 1]) / (sRow[i] - sRow[i - 1]);
      return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t;
    }
  }
  return prof[R - 1][0];
}
const yOf = (sMm) => H - (sMm / LTOT) * H;
const sOf = (y) => ((H - y) / H) * LTOT;
const ppmU = (sMm) => W / (2 * Math.PI * rAt(sMm) * 1000);
const ppmV = H / LTOT;

// ---------- texture ----------
function paint() {
  const cc = makeCanvas(), hc = makeCanvas();
  const cx = cc.getContext("2d", { willReadFrequently: true });
  const hx = hc.getContext("2d", { willReadFrequently: true });
  const both = [cx, hx];

  // --- base layers, per pixel ---
  const cimg = cx.createImageData(W, H), himg = hx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const s = sOf(y), main = s < LMAIN, t = main ? s / LMAIN : 0;
    for (let x = 0; x < W; x++) {
      const fx = x / W, fy = y / H;
      const n1 = fbm(fx, fy, 11), n2 = fbm(fx, fy, 23, 6, 4), n3 = fbm(fx, fy, 37, 10, 8, 3);
      const g = rnd() - 0.5;
      let r, gg, b, hgt = 158 + (n3 - 0.5) * 16;
      if (main) {
        const sun = 1 - sm(0.40, 0.58, t);
        const worn = 1 - sm(0.03, 0.075, Math.abs(t - 0.5));
        const bloom = sun * (0.2 + 1.05 * n1) * (1 - 0.75 * worn);
        const dark = 0.8 + 0.4 * n3;
        r = (19 + 34 * bloom) * dark; gg = (18 + 31 * bloom) * dark; b = (18 + 28 * bloom) * dark;
        const gm = sm(0.55, 0.95, t) * (0.15 + 1.0 * n2);
        const k = Math.min(0.6, gm * 0.5);
        r += (60 - r) * k; gg += (48 - gg) * k; b += (37 - b) * k;
        // worn smooth patch: a touch of polish
        r += 8 * worn; gg += 8 * worn; b += 8 * worn;
        hgt += g * 9 * (1 - 0.8 * worn);
      } else {
        r = 15 + 14 * n2; gg = 14 + 12 * n2; b = 13 + 10 * n2;
        hgt += g * 8;
      }
      r += g * 14; gg += g * 14; b += g * 13;
      const i = (y * W + x) * 4;
      cimg.data[i] = r; cimg.data[i + 1] = gg; cimg.data[i + 2] = b; cimg.data[i + 3] = 255;
      himg.data[i] = himg.data[i + 1] = himg.data[i + 2] = hgt; himg.data[i + 3] = 255;
    }
  }
  cx.putImageData(cimg, 0, 0); hx.putImageData(himg, 0, 0);

  const wrap3 = (fn) => { for (const dx of [-W, 0, W]) { for (const c of both) { c.save(); c.translate(dx, 0); } fn(); for (const c of both) c.restore(); } };

  // --- dust settled on the top face: soft tan dabs, top sidewall and upper crown ---
  for (let k = 0; k < 520; k++) {
    const s = rr(6, 150), x = rnd() * W, y = yOf(s);
    const rad = rr(10, 38);
    const gr = cx.createRadialGradient(x, y, 0, x, y, rad);
    const a = rr(0.03, 0.09);
    gr.addColorStop(0, `rgba(118,106,90,${a})`); gr.addColorStop(1, "rgba(118,106,90,0)");
    cx.fillStyle = gr; cx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // --- worn crown: long polish scuffs along the roll direction ---
  const sC = LMAIN / 2;
  for (let k = 0; k < 220; k++) {
    const s = sC + rr(-22, 22), x = rnd() * W, y = yOf(s), len = rr(18, 120);
    cx.strokeStyle = `rgba(${rnd() < 0.5 ? "95,90,84" : "4,4,4"},${rr(0.06, 0.2)})`;
    cx.lineWidth = rr(0.6, 1.4);
    cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + len, y + rr(-0.8, 0.8)); cx.stroke();
  }

  // --- slanted tread grooves: chevrons, faded out where the crown is worn flat ---
  const sTopE = 60, sBotE = LMAIN - 60;
  const NG = 40, pitch = W / NG, dMm = 44;
  function groove(x0, s1, s2, wMm, nSeg, shortOne) {
    const span = sC - sTopE;
    const dir = s2 < s1 ? 1 : 1;
    for (let k = 0; k < nSeg; k++) {
      const sA = s1 + (s2 - s1) * (k / nSeg), sB = s1 + (s2 - s1) * ((k + 1) / nSeg);
      const fA = Math.abs(sA - sC) / span, fB = Math.abs(sB - sC) / span;
      const xA = x0 + dMm * fA * ppmU(sA) * dir, xB = x0 + dMm * fB * ppmU(sB) * dir;
      const depth = shortOne ? 1 : sm(0.12, 0.55, (fA + fB) / 2);
      if (depth < 0.03) continue;
      const wPx = Math.max(2, wMm * ppmU((sA + sB) / 2));
      const yA = yOf(sA), yB = yOf(sB);
      hx.strokeStyle = `rgba(0,0,0,${0.93 * depth})`; hx.lineWidth = wPx;
      hx.beginPath(); hx.moveTo(xA, yA); hx.lineTo(xB, yB); hx.stroke();
      cx.strokeStyle = `rgba(5,4,4,${0.8 * depth})`; cx.lineWidth = wPx;
      cx.beginPath(); cx.moveTo(xA, yA); cx.lineTo(xB, yB); cx.stroke();
      // grit packed in the groove bottom
      cx.strokeStyle = `rgba(122,108,86,${0.55 * depth})`; cx.lineWidth = Math.max(1, wPx * 0.4);
      cx.beginPath(); cx.moveTo(xA + 0.4, yA); cx.lineTo(xB + 0.4, yB); cx.stroke();
    }
  }
  wrap3(() => {
    for (let n = 0; n < NG; n++) {
      const x0 = n * pitch;
      groove(x0, sC - 6, sTopE, 6.5, 14, false);
      groove(x0, sC + 6, sBotE, 6.5, 14, false);
      groove(x0 + pitch / 2, sTopE, sC - 62, 5.5, 8, true);
      groove(x0 + pitch / 2, sBotE, sC + 62, 5.5, 8, true);
    }
  });

  // --- sidewall ribs (rim guard and shoulder line) ---
  for (const s of [10, 47, LMAIN - 47, LMAIN - 10]) {
    const y = yOf(s);
    hx.strokeStyle = "rgba(210,210,210,0.8)"; hx.lineWidth = 1.2 * ppmV;
    hx.beginPath(); hx.moveTo(0, y); hx.lineTo(W, y); hx.stroke();
    cx.strokeStyle = "rgba(118,106,90,0.18)"; cx.lineWidth = 1.0 * ppmV;
    cx.beginPath(); cx.moveTo(0, y + 1); cx.lineTo(W, y + 1); cx.stroke();
  }
  // bead mould lines on the hole wall
  for (let k = 0; k < 4; k++) {
    const s = LMAIN + 12 + k * 18, y = yOf(s);
    hx.strokeStyle = "rgba(0,0,0,0.5)"; hx.lineWidth = 1;
    hx.beginPath(); hx.moveTo(0, y); hx.lineTo(W, y); hx.stroke();
  }

  // --- moulded lettering, raised ~1 mm, tops toward the tread ---
  function mould(uC, sBase, fn) {
    const sx = ppmU(sBase + 6), sy = ppmV;
    const x = uC * W, y = yOf(sBase);
    hx.save(); hx.translate(x, y); hx.scale(sx, sy);
    hx.fillStyle = hx.strokeStyle = "rgb(215,215,215)"; hx.textAlign = "center"; hx.lineJoin = "round";
    fn(hx, "fill"); hx.restore();
    cx.save(); cx.translate(x, y); cx.scale(sx, sy);
    cx.textAlign = "center"; cx.lineJoin = "round";
    cx.strokeStyle = "rgba(150,138,118,0.7)"; cx.lineWidth = 1.8;
    fn(cx, "stroke");
    cx.fillStyle = "rgba(6,6,6,0.6)";
    fn(cx, "fill"); cx.restore();
  }
  const text = (str, mm, spacing) => (c, mode) => {
    c.font = `bold ${mm / 0.72}px Arial, Helvetica, sans-serif`;
    try { c.letterSpacing = `${spacing}px`; } catch (e) { /* ignore */ }
    if (mode === "stroke") c.strokeText(str, 0, 0); else c.fillText(str, 0, 0);
  };
  mould(0.5, 27, text("TORQUEN", 18, 3));
  mould(0.5, 16, text("ALL-WEATHER  TUBELESS", 7, 1));
  mould(0.25, 25, text("130/90-16  67S", 11, 1.4));
  mould(0.25, 15, text("TUBELESS  TRACTION B", 6, 0.8));
  mould(0.75, 25, (c, mode) => {
    c.font = `bold ${10 / 0.72}px Arial, Helvetica, sans-serif`;
    try { c.letterSpacing = "1px"; } catch (e) { /* ignore */ }
    if (mode === "stroke") c.strokeText("ROTATION", -10, 0); else c.fillText("ROTATION", -10, 0);
    c.beginPath(); c.moveTo(26, -7); c.lineTo(38, -3.5); c.lineTo(26, 0); c.closePath();
    c.fillRect(8, -4.5, 20, 2); if (mode === "stroke") c.stroke(); else c.fill();
  });
  // lettering worn flat in patches
  for (let k = 0; k < 70; k++) {
    const u = [0.5, 0.25, 0.75][k % 3] + rr(-0.06, 0.06), s = rr(12, 42);
    hx.fillStyle = `rgba(158,158,158,${rr(0.35, 0.8)})`;
    hx.beginPath(); hx.ellipse(u * W, yOf(s), rr(1.5, 5), rr(1.5, 5), 0, 0, 7); hx.fill();
  }

  // --- crazing cracks, running round the sidewalls and in the shoulders ---
  function crazing(count, sLo, sHi) {
    for (let k = 0; k < count; k++) {
      let x = rnd() * W, y = yOf(rr(sLo, sHi));
      const dir = rnd() < 0.5 ? -1 : 1, n = 1 + ((rnd() * 3) | 0), vert = rnd() < 0.25;
      const pts = [[x, y]];
      for (let q = 0; q < n; q++) { if (vert) { y += dir * rr(2, 6); x += rr(-1.2, 1.2); } else { x += dir * rr(2, 6); y += rr(-2.5, 2.5); } pts.push([x, y]); }
      wrap3(() => {
        hx.strokeStyle = `rgba(0,0,0,${rr(0.5, 0.9)})`; hx.lineWidth = rr(0.9, 1.5);
        hx.beginPath(); hx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) hx.lineTo(p[0], p[1]); hx.stroke();
        cx.strokeStyle = "rgba(3,3,3,0.85)"; cx.lineWidth = 1.1;
        cx.beginPath(); cx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) cx.lineTo(p[0], p[1]); cx.stroke();
        cx.strokeStyle = "rgba(125,112,92,0.3)"; cx.lineWidth = 0.8;
        cx.beginPath(); cx.moveTo(pts[0][0], pts[0][1] - 1.3); for (const p of pts) cx.lineTo(p[0], p[1] - 1.3); cx.stroke();
      });
    }
  }
  crazing(1000, 6, 62);
  crazing(260, 62, 90);
  crazing(480, LMAIN - 62, LMAIN - 6);
  crazing(120, LMAIN + 4, LTOT - 4);

  // --- fine grain specks, sized in mm so they stay square ---
  for (let k = 0; k < 26000; k++) {
    const s = rnd() * LTOT, x = rnd() * W, y = yOf(s);
    const mm = rr(0.8, 2.6);
    const w = Math.max(1, mm * ppmU(s)), h = Math.max(1, mm * ppmV);
    cx.fillStyle = rnd() < 0.5 ? `rgba(128,116,100,${rr(0.08, 0.28)})` : `rgba(0,0,0,${rr(0.15, 0.4)})`;
    cx.fillRect(x, y, w, h);
  }
  // --- scuffs and scratches, mostly low down ---
  for (let k = 0; k < 420; k++) {
    const low = rnd() < 0.7;
    const s = low ? rr(LMAIN * 0.55, LMAIN) : rr(0, LMAIN);
    const x = rnd() * W, y = yOf(s), len = rr(8, 46), ang = (rnd() < 0.7 ? 0 : 1.57) + rr(-0.5, 0.5);
    const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len * 0.5;
    cx.strokeStyle = `rgba(150,142,128,${rr(0.15, 0.45)})`; cx.lineWidth = rr(0.6, 1.3);
    cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + dx, y + dy); cx.stroke();
    hx.strokeStyle = `rgba(20,20,20,${rr(0.2, 0.5)})`; hx.lineWidth = 0.8;
    hx.beginPath(); hx.moveTo(x, y); hx.lineTo(x + dx, y + dy); hx.stroke();
  }
  // --- mud on the underside and low sidewall, dried and flaking ---
  for (let k = 0; k < 260; k++) {
    const s = rr(LMAIN * 0.6, LMAIN + 4), x = rnd() * W, y = yOf(s);
    cx.fillStyle = `rgba(${(78 + rnd() * 24) | 0},${(62 + rnd() * 18) | 0},${(44 + rnd() * 14) | 0},${rr(0.05, 0.2)})`;
    cx.beginPath(); cx.ellipse(x, y, rr(4, 26), rr(1.5, 8), 0, 0, 7); cx.fill();
  }

  // --- normal map from the height canvas ---
  const hd = hx.getImageData(0, 0, W, H).data;
  let h0 = new Float32Array(W * H), h1 = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) h0[i] = hd[i * 4] / 255;
  const blurX = (src, dst) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = src[y * W + (x + W - 1) % W], b = src[y * W + x], c = src[y * W + (x + 1) % W]; dst[y * W + x] = (a + 2 * b + c) / 4; } };
  const blurY = (src, dst) => { for (let y = 0; y < H; y++) { const ya = Math.max(0, y - 1), yb = Math.min(H - 1, y + 1); for (let x = 0; x < W; x++) dst[y * W + x] = (src[ya * W + x] + 2 * src[y * W + x] + src[yb * W + x]) / 4; } };
  blurX(h0, h1); blurY(h1, h0); blurY(h0, h1);
  const nc = makeCanvas(), nx = nc.getContext("2d");
  const nimg = nx.createImageData(W, H);
  const AMP = 6;
  for (let y = 0; y < H; y++) {
    const s = sOf(y), mmU = 2 * Math.PI * rAt(s) * 1000 / W, mmV = LTOT / H;
    const ya = Math.max(0, y - 1), yb = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const xa = (x + W - 1) % W, xb = (x + 1) % W;
      const dU = (h1[y * W + xb] - h1[y * W + xa]) * AMP / (2 * mmU);
      const dV = (h1[ya * W + x] - h1[yb * W + x]) * AMP / ((yb - ya) * mmV);
      let a = -dU, b = -dV, c = 1;
      const l = Math.hypot(a, b, c); a /= l; b /= l; c /= l;
      const i = (y * W + x) * 4;
      nimg.data[i] = (a * 0.5 + 0.5) * 255; nimg.data[i + 1] = (b * 0.5 + 0.5) * 255; nimg.data[i + 2] = (c * 0.5 + 0.5) * 255; nimg.data[i + 3] = 255;
    }
  }
  nx.putImageData(nimg, 0, 0);
  return { cc, nc };
}

// ---------- geometry ----------
const C = SIDES, CRUSH = -Math.PI / 4, BLISTER = Math.PI / 3;
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The crushed spot and the blister, as the detailed model pushes them. i is the detailed model's row for the blister.
function place(r0, y0, ph, i) {
  let r = r0, y = y0;
  const wc = Math.exp(-Math.pow(wrapA(ph - CRUSH) / 0.42, 2));
  r -= 0.013 * wc * sm(0.27, 0.32, r0);
  if (y0 > 0) y += 0.003 * wc * sm(0.21, 0.25, r0) * (1 - sm(0.27, 0.3, r0));
  const wb = Math.exp(-Math.pow(wrapA(ph - BLISTER) / 0.2, 2));
  if (i === 1) y += 0.002 * wb;
  if (i === 2) { y += 0.009 * wb; r += 0.003 * wb; }
  if (i === 3) y += 0.005 * wb;
  return [r, y];
}

// Smooth normals of the detailed shape, looked up by column (0..24) and distance along the section.
function detailedNormals() {
  const pos = [], idx = [], stride = C + 1;
  for (let i = 0; i < R; i++) for (let j = 0; j <= C; j++) {
    const ph = -2 * Math.PI * j / C, [r, y] = place(prof[i][0], prof[i][1], ph, i);
    pos.push(r * Math.sin(ph), y, r * Math.cos(ph));
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C; j++) {
    const a = i * stride + j, b = a + stride;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const at = (i, j) => {
    const v = new THREE.Vector3().fromBufferAttribute(n, i * stride + j);
    if (j === 0 || j === C) v.add(new THREE.Vector3().fromBufferAttribute(n, i * stride + C - j)).normalize();
    return v;
  };
  // which way the faces came out: outward at the tread
  const out = at(7, 0).z > 0 ? 1 : -1;
  return (u, s) => {
    let i = 1; while (i < R - 1 && sRow[i] < s) i++;
    const t = clamp((s - sRow[i - 1]) / (sRow[i] - sRow[i - 1]), 0, 1);
    const f = u * C, j = Math.min(C - 1, Math.floor(f)), q = f - j;
    return at(i - 1, j).lerp(at(i - 1, j + 1), q).lerp(at(i, j).lerp(at(i, j + 1), q), t).multiplyScalar(out).normalize();
  };
}

function buildGeometry() {
  const pos = [], nor = [], uv = [], idx = [];
  const normalAt = detailedNormals();
  const add = (p, n, u, v) => { pos.push(...p); nor.push(n.x, n.y, n.z); uv.push(u, v); return pos.length / 3 - 1; };
  // A ring of the section. cols: the columns 0 to 24 (the seam doubled).
  const ring = (cols, r0, y0, s, row) => cols.map((col) => {
    const u = col / C, ph = -2 * Math.PI * u, [r, y] = place(r0, y0, ph, row);
    return { u, i: add([r * Math.sin(ph), y + Y0, r * Math.cos(ph)], normalAt(u, s), u, s / LTOT) };
  });
  const P = (k) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const N = (k) => new THREE.Vector3(nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]);
  const tri = (a, b, c) => {
    const f = P(b).sub(P(a)).cross(P(c).sub(P(a)));
    if (f.dot(N(a).add(N(b)).add(N(c))) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  // joins two rings
  const join = (A, B) => {
    for (let j = 0; j < C; j++) { tri(A[j].i, A[j + 1].i, B[j].i); tri(A[j + 1].i, B[j + 1].i, B[j].i); }
  };

  const all = Array.from({ length: C + 1 }, (_, j) => j);
  // upper half, from the lip of the hole to the edge of the worn crown: [radius, height, along the section, row].
  // Every ring has 24 sides: with 12 on either sidewall ring, the hole's edge showed as a polygon.
  const s7 = sRow[7];
  const HALF = [
    [0.203, 0.040, sRow[0], 0],
    [0.230, 0.0605, sRow[2], 2],                 // sidewall: draws the hole's edge at a slant
    [0.266, 0.0653, sRow[3] + 14, 3],              // where it rests
    [0.3015, 0.050, sRow[5] + 3, 5],             // shoulder, a little proud to hold the round              // shoulder
    [prof[7][0], prof[7][1], s7, 7],              // edge of the flat
  ];
  const up = HALF.map(([r, y, s, row]) => ring(all, r, y, s, row));
  const down = HALF.map(([r, y, s, row]) => ring(all, r, -y, LMAIN - s, -1));
  const rows = [...up, ...down.reverse()];
  for (let i = 0; i < rows.length - 1; i++) join(rows[i], rows[i + 1]);

  // the wall of the hole, with its own corners for the hard edge at the lips
  const wall = [0, 1].map((k) => all.map((j) => {
    const u = j / C, ph = -2 * Math.PI * u;
    const n = new THREE.Vector3(-Math.sin(ph), 0, -Math.cos(ph));
    return { u, i: add([0.203 * Math.sin(ph), (k === 0 ? -0.040 : 0.040) + Y0, 0.203 * Math.cos(ph)], n, u, (LMAIN + k * WALL) / LTOT) };
  }));
  join(wall[0], wall[1]);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingBox();
  g.translate(0, -g.boundingBox.min.y, 0);
  return g;
}

export default function make(step) {
  if (step === "under") return null;
  const { cc, nc } = paint();
  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const nmap = new THREE.CanvasTexture(nc);
  nmap.colorSpace = THREE.NoColorSpace;
  nmap.wrapS = THREE.RepeatWrapping;
  nmap.anisotropy = 8;

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap: nmap, normalScale: new THREE.Vector2(1, 1),
    roughness: 0.94, metalness: 0,
  });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "motorcycle tire";
  const group = new THREE.Group();
  group.name = "motorcycle tire";
  group.add(mesh);
  return group;
}
