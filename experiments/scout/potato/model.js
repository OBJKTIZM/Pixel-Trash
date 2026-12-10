import * as THREE from "three";

// ---------- helpers ----------
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;

function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// value noise, periodic in u (fu whole cells around)
function vnoise(u, v, fu, fv, seed) {
  const x = u * fu, y = v * fv;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const tx = x - x0, ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const xa = mod(x0, fu), xb = mod(x0 + 1, fu);
  const a = hash2(xa, y0, seed), b = hash2(xb, y0, seed);
  const c = hash2(xa, y0 + 1, seed), d = hash2(xb, y0 + 1, seed);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}
function fbm(u, v, fu, fv, seed, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let o = 0; o < oct; o++) {
    s += a * vnoise(u, v, fu * (1 << o), fv * (1 << o), seed + o * 17);
    n += a; a *= 0.5;
  }
  return s / n;
}
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- the potato's layout ----------
const L = 0.102, WID = 0.060, HGT = 0.060; // metres, the body before sprouts
const SEG = 12;      // around
const RINGS = 7;     // interior rings along the length (poles at both ends)
const FLAT = 0.78;   // flattened underside, fraction of the half height

// eyes: [ring, segment]; ring 1..7 along length (+X end is the blunt end), seg 0 is the top,
// 3 is front (+Z), 6 is underneath, 9 is back
const EYES = [
  [6, 11], [6, 1], [5, 0], [7, 0], [6, 3], [3, 10], [2, 2], [5, 4], [3, 8], [4, 5], [4, 1],
];
// sprouts rise from the first five eyes, clustered at the blunt end like a real seed end:
// rise = how far they stand off the skin, reach = how far they curl over, as a world direction
const SPROUTS = [
  { eye: 0, rise: 0.012, reach: 0.026, wob: 0.007, curl: [-0.9, 0.1, -0.5] },
  { eye: 1, rise: 0.014, reach: 0.020, wob: -0.007, curl: [0.2, 0.0, 1.0] },
  { eye: 2, rise: 0.011, reach: 0.024, wob: 0.006, curl: [-1.0, 0.1, 0.4] },
  { eye: 3, rise: 0.008, reach: 0.016, wob: 0.005, curl: [0.8, 0.2, -0.7] },
  { eye: 4, rise: 0.005, reach: 0.008, wob: 0.0, curl: [0.5, 0.0, 0.9], stub: true },
];
const BLOOM = { ring: 5, seg: 3 };   // a mould bloom that is a real bump, on the front flank

function angOf(j) { return (2 * Math.PI * j) / SEG; }

// ---------- body mesh ----------
function bodyPoint(i, j) {
  const s = i / (RINGS + 1);
  const ang = angOf(j % SEG);
  const x = -0.5 * L * Math.cos(Math.PI * s);
  let f = Math.pow(Math.sin(Math.PI * s), 0.72);
  // fatter, blunter at +X; slimmer, a little bent at -X
  const side = x / (0.5 * L);
  f *= 1 + 0.1 * side;
  // lumps: low frequency, lopsided
  let lump = 1
    + 0.08 * Math.sin(2.1 * s * Math.PI + 1.3 + ang * 1.0)
    + 0.06 * Math.sin(3.7 * s * Math.PI + ang * 2.0 + 0.4)
    + 0.04 * Math.cos(ang * 3 + s * 5.0);
  // a knuckle: one knob pushing out at the front-low flank near the tapered end
  const kAng = Math.atan2(Math.sin(ang - 1.9), Math.cos(ang - 1.9));
  lump *= 1 + 0.17 * Math.exp(-Math.pow((s - 0.3) / 0.13, 2) - Math.pow(kAng / 0.55, 2));
  // one saggy collapsed flank: back/lower side, middle to +X end
  let dAng = Math.atan2(Math.sin(ang - 4.3), Math.cos(ang - 4.3));
  const dent = Math.exp(-Math.pow((s - 0.6) / 0.17, 2) - Math.pow(dAng / 0.7, 2));
  lump *= 1 - 0.2 * dent;
  // a soft sunken spot on the top shoulder
  const tAng = Math.atan2(Math.sin(ang - 0.3), Math.cos(ang - 0.3));
  lump *= 1 - 0.09 * Math.exp(-Math.pow((s - 0.38) / 0.12, 2) - Math.pow(tAng / 0.5, 2));
  // shrivel: fine alternation in the mesh itself
  const wr = (hash2(i, j % SEG, 7) - 0.5) * 0.13;
  lump *= 1 + wr;
  // the blum bump
  const b = (i === BLOOM.ring && j % SEG === BLOOM.seg) ? 1.13 : 1;
  const ry = 0.5 * HGT * f * lump * b / (0.5 * HGT * 1) ;
  let y = Math.cos(ang) * 0.5 * HGT * f * lump * b;
  const z = Math.sin(ang) * 0.5 * WID * f * lump * b;
  // eyes press in
  for (const [ei, ej] of EYES) if (ei === i && ej === j % SEG) { y *= 0.965; }
  // flattened where it rests
  const yMin = -FLAT * 0.5 * HGT;
  if (y < yMin * Math.max(f, 0.001) ) y = yMin * Math.max(f, 0.001) ;
  void ry;
  return new THREE.Vector3(x, y, z * (ang > Math.PI ? 1 : 1));
}

function buildBody() {
  const pos = [], uv = [], col = [], idx = [];
  const rowLen = SEG + 1;
  for (let i = 0; i <= RINGS + 1; i++) {
    for (let j = 0; j <= SEG; j++) {
      const p = bodyPoint(i, j);
      pos.push(p.x, p.y, p.z);
      const pole = i === 0 || i === RINGS + 1;
      const u = pole ? (j + 0.5) / SEG : j / SEG;
      // texture u: 0 top, 0.5 bottom
      uv.push(u, i / (RINGS + 1));
    }
  }
  // underside darkening baked into vertex colour
  for (let k = 0; k < pos.length; k += 3) {
    const ny = pos[k + 1] / (0.5 * HGT);
    const dark = 1 - 0.32 * smooth(0.1, -0.8, ny);
    col.push(dark, dark, dark);
  }
  for (let i = 0; i <= RINGS; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * rowLen + j, b = a + 1, c = a + rowLen, d = c + 1;
      if (i === 0) idx.push(a, c, d);
      else if (i === RINGS) idx.push(a, c, b);
      else idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  // shift so the lowest point rests at y = 0
  g.computeBoundingBox();
  g.translate(0, -g.boundingBox.min.y, 0);
  // wind outward: signed volume
  const P = g.attributes.position, I = g.index.array;
  let vol = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < I.length; t += 3) {
    A.fromBufferAttribute(P, I[t]); B.fromBufferAttribute(P, I[t + 1]); C.fromBufferAttribute(P, I[t + 2]);
    vol += A.dot(B.cross(C));
  }
  if (vol < 0) {
    for (let t = 0; t < I.length; t += 3) { const tmp = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = tmp; }
  }
  g.computeVertexNormals();
  // weld normals across the texture seam and the poles
  const N = g.attributes.normal, map = new Map();
  const key = (k) => `${P.getX(k).toFixed(5)},${P.getY(k).toFixed(5)},${P.getZ(k).toFixed(5)}`;
  for (let k = 0; k < P.count; k++) {
    const kk = key(k);
    const e = map.get(kk) || [0, 0, 0];
    e[0] += N.getX(k); e[1] += N.getY(k); e[2] += N.getZ(k);
    map.set(kk, e);
  }
  for (let k = 0; k < P.count; k++) {
    const e = map.get(key(k));
    const l = Math.hypot(e[0], e[1], e[2]) || 1;
    N.setXYZ(k, e[0] / l, e[1] / l, e[2] / l);
  }
  return g;
}

// ---------- sprouts ----------
function buildSprouts(body) {
  const P = body.attributes.position, N = body.attributes.normal;
  const pos = [], col = [], idx = [];
  const c = new THREE.Color();
  const longStops = [
    { t: 0.0, r: 0.0021, c: [176, 146, 98] },
    { t: 0.3, r: 0.0018, c: [236, 226, 190] },
    { t: 0.62, r: 0.0014, c: [244, 236, 208] },
    { t: 0.88, r: 0.0009, c: [226, 190, 200] },
  ];
  const stubStops = [
    { t: 0.0, r: 0.0021, c: [176, 146, 98] },
    { t: 0.6, r: 0.0014, c: [236, 224, 188] },
  ];
  for (const sp of SPROUTS) {
    const stops = sp.stub ? stubStops : longStops;
    const [ei, ej] = EYES[sp.eye];
    const k = ei * (SEG + 1) + ej;
    const base = new THREE.Vector3(P.getX(k), P.getY(k), P.getZ(k));
    const n = new THREE.Vector3(N.getX(k), N.getY(k), N.getZ(k));
    const dir = n.clone().multiplyScalar(0.4).add(new THREE.Vector3(0, 1.0, 0)).normalize();
    const curl = new THREE.Vector3(...sp.curl).normalize();
    const side = new THREE.Vector3().crossVectors(dir, curl).normalize();
    const at = (t) => base.clone().addScaledVector(dir, sp.rise * t).addScaledVector(curl, sp.reach * t * t)
      .addScaledVector(side, sp.wob * Math.sin(t * Math.PI * 1.1));
    const pts = stops.map((s) => at(s.t));
    pts.unshift(base.clone().addScaledVector(n, -0.003));
    const tip = at(1.0);
    const startIdx = pos.length / 3;
    const rows = [{ p: pts[0], r: 0.0022, c: stops[0].c }, ...pts.slice(1).map((p, q) => ({ p, r: stops[q].r, c: stops[q].c }))];
    // frame
    for (let q = 0; q < rows.length; q++) {
      const prev = rows[Math.max(q - 1, 0)].p, next = rows[Math.min(q + 1, rows.length - 1)].p;
      const tan = next.clone().sub(prev).normalize();
      let ref = Math.abs(tan.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const e1 = new THREE.Vector3().crossVectors(tan, ref).normalize();
      const e2 = new THREE.Vector3().crossVectors(tan, e1).normalize();
      for (let m = 0; m < 3; m++) {
        const a = (2 * Math.PI * m) / 3;
        const v = rows[q].p.clone().addScaledVector(e1, Math.cos(a) * rows[q].r).addScaledVector(e2, Math.sin(a) * rows[q].r);
        pos.push(v.x, v.y, v.z);
        c.setRGB(rows[q].c[0] / 255, rows[q].c[1] / 255, rows[q].c[2] / 255, THREE.SRGBColorSpace);
        col.push(c.r, c.g, c.b);
      }
    }
    const tipIdx = pos.length / 3;
    pos.push(tip.x, tip.y, tip.z);
    c.setRGB(0.72, 0.38, 0.55, THREE.SRGBColorSpace);
    col.push(c.r, c.g, c.b);
    for (let q = 0; q < rows.length - 1; q++) {
      for (let m = 0; m < 3; m++) {
        const a = startIdx + q * 3 + m, b = startIdx + q * 3 + ((m + 1) % 3);
        const d = a + 3, e = b + 3;
        idx.push(a, d, b, b, d, e);
      }
    }
    const last = startIdx + (rows.length - 1) * 3;
    idx.push(last, tipIdx, last + 1, last + 1, tipIdx, last + 2, last + 2, tipIdx, last);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- the texture ----------
function paintTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const R = rng(1234);

  const skinA = [170, 122, 66], skinB = [126, 84, 44], dust = [196, 158, 98];
  const green = [92, 132, 44], rotC = [38, 26, 18], bruise = [98, 58, 26];

  for (let py = 0; py < S; py++) {
    const v = 1 - (py + 0.5) / S;
    for (let px = 0; px < S; px++) {
      const u = (px + 0.5) / S;
      const top = Math.cos(2 * Math.PI * u);           // 1 top .. -1 underneath
      // 1 base: dull, browned skin, mottled
      const n1 = fbm(u, v, 6, 4, 1, 4);
      const n2 = fbm(u, v, 14, 9, 2, 3);
      let r = lerp(skinA[0], skinB[0], n1), g = lerp(skinA[1], skinB[1], n1), b = lerp(skinA[2], skinB[2], n1);
      const dm = smooth(0.55, 0.78, n2);
      r = lerp(r, dust[0], dm * 0.55); g = lerp(g, dust[1], dm * 0.55); b = lerp(b, dust[2], dm * 0.55);
      // 5 drying: wrinkles, ridged dark creases and soft pale ridges beside them
      const rg = 1 - Math.abs(2 * fbm(u, v, 9, 6, 3, 3) - 1);
      const rg2 = 1 - Math.abs(2 * fbm(u, v, 22, 15, 5, 2) - 1);
      const crease = Math.pow(rg, 6) * 0.55 + Math.pow(rg2, 8) * 0.3;
      const k = 1 - 0.55 * crease;
      r *= k; g *= k; b *= k;
      const ridgeLight = Math.pow(clamp(rg - 0.6, 0, 1), 1.5) * 0.35 * (1 - crease);
      r += 30 * ridgeLight; g += 24 * ridgeLight; b += 16 * ridgeLight;
      // 3 browning and bruising
      const bm = smooth(0.52, 0.72, fbm(u, v, 4, 3, 21, 3));
      r = lerp(r, bruise[0], bm * 0.55); g = lerp(g, bruise[1], bm * 0.55); b = lerp(b, bruise[2], bm * 0.55);
      // green patches on the lit top and sides
      const gm = smooth(0.48, 0.66, fbm(u, v, 5, 3, 9, 4)) * smooth(-0.35, 0.45, top);
      const gv = 0.8 + 0.4 * fbm(u, v, 30, 20, 13, 2);
      r = lerp(r, green[0] * gv, gm * 0.78); g = lerp(g, green[1] * gv, gm * 0.78); b = lerp(b, green[2] * gv, gm * 0.78);
      // rotten patch underneath, wet and almost black, with a yellow-brown halo
      const wob = (fbm(u, v, 8, 6, 31, 3) - 0.5) * 0.6;
      const dd = Math.sqrt(Math.pow((u - 0.5) / 0.15, 2) + Math.pow((v - 0.45) / 0.27, 2)) + wob;
      const rm = 1 - smooth(0.6, 1.0, dd);
      const halo = smooth(0.5, 1.0, dd) * (1 - smooth(1.0, 1.7, dd));
      r = lerp(r, 130, halo * 0.35); g = lerp(g, 88, halo * 0.35); b = lerp(b, 38, halo * 0.35);
      // a second wet, rotten bruise creeping up the collapsed back flank
      const d2 = Math.sqrt(Math.pow((u - 0.7) / 0.12, 2) + Math.pow((v - 0.58) / 0.2, 2)) + wob * 0.8;
      const rm2 = 1 - smooth(0.5, 1.0, d2);
      r = lerp(r, 44, rm2 * 0.8); g = lerp(g, 32, rm2 * 0.8); b = lerp(b, 22, rm2 * 0.8);
      const rv = 0.7 + 0.9 * fbm(u, v, 24, 16, 41, 3);
      r = lerp(r, rotC[0] * rv, rm * 0.92); g = lerp(g, rotC[1] * rv, rm * 0.92); b = lerp(b, rotC[2] * rv, rm * 0.92);
      // 6 dark wet line where it lay
      const wl = Math.exp(-Math.pow((Math.abs(u - 0.5) - 0.17) / 0.03, 2)) * smooth(0.05, 0.2, v) * (1 - smooth(0.8, 0.95, v));
      const wk = 1 - 0.38 * wl;
      r *= wk; g *= wk; b *= wk;
      // 2 fine grain, 1 to 3 px
      const gr = 0.86 + 0.28 * R() + 0.1 * (vnoise(u, v, 128, 90, 77) - 0.5);
      r *= gr; g *= gr; b *= gr;
      const o = (py * S + px) * 4;
      d[o] = clamp(r, 0, 255); d[o + 1] = clamp(g, 0, 255); d[o + 2] = clamp(b, 0, 255); d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // ---- canvas strokes ----
  const dab = (x, y, rad, rgb, a) => {
    for (const ox of [-S, 0, S]) {
      const xx = x + ox;
      if (xx + rad < 0 || xx - rad > S) continue;
      const gr = ctx.createRadialGradient(xx, y, 0, xx, y, rad);
      gr.addColorStop(0, `rgba(${rgb[0]|0},${rgb[1]|0},${rgb[2]|0},${a})`);
      gr.addColorStop(0.55, `rgba(${rgb[0]|0},${rgb[1]|0},${rgb[2]|0},${a * 0.5})`);
      gr.addColorStop(1, `rgba(${rgb[0]|0},${rgb[1]|0},${rgb[2]|0},0)`);
      ctx.fillStyle = gr;
      ctx.fillRect(xx - rad, y - rad, rad * 2, rad * 2);
    }
  };
  const uvx = (u) => u * S, uvy = (v) => (1 - v) * S;

  // lenticels: tiny pale and dark specks over the whole skin
  for (let n = 0; n < 1400; n++) {
    const x = R() * S, y = R() * S, rr = 0.8 + R() * 1.4;
    const pale = R() < 0.55;
    dab(x, y, rr, pale ? [216, 184, 126] : [64, 40, 22], pale ? 0.5 : 0.55);
  }
  // age: pale chalky dust, sunken dark blemishes with a lighter lip, soft brown blotches
  for (let n = 0; n < 16; n++) dab(R() * S, R() * S, 22 + R() * 30, [200, 164, 108], 0.14 + R() * 0.08);
  for (let n = 0; n < 12; n++) dab(R() * S, R() * S, 30 + R() * 30, [84, 48, 22], 0.2 + R() * 0.15);
  for (let n = 0; n < 22; n++) {
    const x = R() * S, y = R() * S, rr = 4 + R() * 9;
    dab(x + 1.5, y + 1.5, rr * 1.4, [206, 164, 100], 0.2);
    dab(x, y, rr, [66, 38, 18], 0.5);
  }
  // wrinkles: long shrivel creases, a dark line with a pale lip beside it
  ctx.lineCap = "round";
  for (let n = 0; n < 90; n++) {
    const x0 = R() * S, y0 = R() * S, ang = (R() < 0.6 ? 0 : Math.PI / 2) + (R() - 0.5) * 1.4;
    const len = 22 + R() * 60, bend = (R() - 0.5) * 30;
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    const mx = (x0 + x1) / 2 - Math.sin(ang) * bend, my = (y0 + y1) / 2 + Math.cos(ang) * bend;
    for (const ox of [-S, 0, S]) {
      ctx.strokeStyle = "rgba(204,162,98,0.18)"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x0 + ox + 2, y0 + 2); ctx.quadraticCurveTo(mx + ox + 2, my + 2, x1 + ox + 2, y1 + 2); ctx.stroke();
      ctx.strokeStyle = `rgba(44,30,20,${0.28 + R() * 0.2})`; ctx.lineWidth = 1.2 + R() * 1.2;
      ctx.beginPath(); ctx.moveTo(x0 + ox, y0); ctx.quadraticCurveTo(mx + ox, my, x1 + ox, y1); ctx.stroke();
    }
  }
  // eyes: dark pits, dirt packed in, an arched brow
  EYES.forEach(([ei, ej], q) => {
    const x = uvx(ej / SEG), y = uvy(ei / (RINGS + 1));
    dab(x, y, 24, [86, 50, 24], 0.6);
    dab(x, y, 12, [28, 16, 10], 0.9);
    dab(x - 1, y + 1, 6, [156, 118, 70], 0.65);
    for (let t = -4; t <= 4; t++) dab(x + t * 5, y - 13 - (4 - Math.abs(t)) * 1.6, 5, [58, 44, 30], 0.5);
    // yellow-green sprouting halo on the first five
    if (q < 5) dab(x, y - 2, 20, [130, 150, 56], 0.3);
  });
  // soft brown bruises growing from the eyes
  [[0.16, 0.8], [0.84, 0.62], [0.3, 0.2]].forEach(([u, v]) => dab(uvx(u), uvy(v), 38, [70, 46, 28], 0.35));

  // mould: many small soft dabs, in clusters
  const mouldCols = [[206, 202, 184], [166, 170, 140], [124, 138, 104], [104, 124, 106], [34, 36, 32], [190, 188, 172]];
  const cluster = (u, v, spread, count, big = 1) => {
    const cx = uvx(u), cy = uvy(v);
    dab(cx, cy, spread * 1.0, [210, 208, 190], 0.1);
    for (let n = 0; n < count; n++) {
      const a = R() * Math.PI * 2, rd = Math.pow(R(), 0.7) * spread;
      const x = cx + Math.cos(a) * rd, y = cy + Math.sin(a) * rd * 0.8;
      const c = mouldCols[(R() * mouldCols.length) | 0];
      dab(x, y, (2 + R() * 4.0) * big, c, 0.3 + R() * 0.4);
      if (R() < 0.35) dab(x + R() * 4 - 2, y + R() * 4 - 2, 1.5 + R() * 1.5, [30, 34, 30], 0.8);
    }
  };
  cluster(0.41, 0.34, 22, 62);
  cluster(0.58, 0.58, 20, 55);
  cluster(0.5, 0.78, 17, 40);
  cluster(0.57, 0.2, 15, 35);
  cluster(BLOOM.seg / SEG, BLOOM.ring / (RINGS + 1), 19, 70, 1.2);   // the bump on the flank
  cluster(0.06, 0.9, 12, 30);
  cluster(0.93, 0.35, 13, 26);
  cluster(0.12, 0.62, 10, 18);

  // wet gloss on the rotten patch: small cool glints
  for (let n = 0; n < 26; n++) {
    const x = uvx(0.5 + (R() - 0.5) * 0.2), y = uvy(0.45 + (R() - 0.5) * 0.4);
    dab(x, y, 1.5 + R() * 2, [150, 156, 150], 0.35);
  }

  // 6 dirt: dust drifts on the low flanks, grit stuck on the underside
  for (let n = 0; n < 18; n++) {
    const side = R() < 0.5 ? -1 : 1;
    const u = 0.5 + side * (0.16 + R() * 0.17);
    dab(uvx(u), uvy(0.1 + R() * 0.8), 14 + R() * 20, [190, 150, 98], 0.16);
  }
  for (let n = 0; n < 1100; n++) {
    const u = 0.5 + (R() - 0.5) * (0.2 + R() * 0.5), v = R();
    const c = R() < 0.6 ? [200, 165, 112] : R() < 0.5 ? [92, 66, 40] : [40, 30, 22];
    dab(uvx(u), uvy(v), 0.8 + R() * 1.6, c, 0.7);
  }
  // 7 a nick where something gnawed the skin: pale flesh under the torn edge
  dab(uvx(0.72), uvy(0.35), 9, [196, 170, 120], 0.5);
  dab(uvx(0.72), uvy(0.35), 5, [150, 118, 78], 0.7);

  // final grain pass so painted dabs are not smooth
  const f = ctx.getImageData(0, 0, S, S), fd = f.data;
  for (let k = 0; k < fd.length; k += 4) {
    const gn = 0.93 + 0.14 * R();
    fd[k] = clamp(fd[k] * gn, 0, 255); fd[k + 1] = clamp(fd[k + 1] * gn, 0, 255); fd[k + 2] = clamp(fd[k + 2] * gn, 0, 255);
  }
  ctx.putImageData(f, 0, 0);
  return cv;
}

// ---------- assemble ----------
export default function make() {
  const group = new THREE.Group();
  group.name = "potato";

  const body = buildBody();
  const tex = new THREE.CanvasTexture(paintTexture());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const skin = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.92, metalness: 0 });
  const bodyMesh = new THREE.Mesh(body, skin);
  bodyMesh.name = "potato-body";
  group.add(bodyMesh);

  const sprouts = new THREE.Mesh(
    buildSprouts(body),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide })
  );
  sprouts.name = "potato-sprouts";
  group.add(sprouts);
  return group;
}
