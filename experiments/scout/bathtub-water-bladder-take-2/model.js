import * as THREE from "three";

// Bathtub water bladder, half full, out of the tub on flat ground. Metres, Y up, front +Z.
// A low wide pillow (full end), a flat creased empty end folded back over the pillow's shoulder.
const L = 0.7;          // half length
const WM = 0.3;         // half width
const HP = 0.165;       // pillow height
const NX = 38, NZ = 10; // top grid
const TEX = 1024;
const PX = TEX / (2 * L);       // texture pixels per metre on the body region
const BODY_W = 1024, BODY_H = 512, ZOFF = 0.33;

// ---------- helpers ----------
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vn(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x, y, oct) {
  let s = 0, amp = 0.5, tot = 0, f = 1;
  for (let o = 0; o < oct; o++) { s += amp * vn(x * f, y * f); tot += amp; amp *= 0.5; f *= 2; }
  return s / tot;
}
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
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;

// ---------- shape ----------
function zc(x) { const t = clamp((x + L) / (2 * L)); return 0.035 * Math.pow(sstep(0.3, 1, t), 1.2); }
function edgeW(x, side) {
  const xc = clamp(x, -L, L);
  const q = Math.abs(xc) / L, t = (xc + L) / (2 * L);
  let w = WM * Math.pow(Math.max(0, 1 - q * q * q), 1 / 3) * (1 - 0.1 * t);
  w *= 1 + 0.07 * sstep(0.55, 0.85, t) * (vn(xc * 9 + side * 7, 2.5) * 2 - 1);
  return w;
}
const FOLDS = [[-0.52, 0.010, 0.05], [-0.33, 0.012, 0.055], [-0.13, 0.010, 0.05]];
function pillowW(x) { return (1 - sstep(-0.03, 0.22, x)) * Math.sqrt(1 - Math.pow(1 - clamp((x + L) / 0.3), 2)); }
// all fold additions (big soft folds on the pillow, crumples on the flat end)
function foldF(x, z, zn) {
  const az = Math.abs(zn);
  const wz = Math.pow(Math.max(0, 1 - az * az * az), 0.6);
  let f = 0;
  const pw = pillowW(x);
  for (const [c, a, s] of FOLDS) {
    const xc = c + 0.09 * zn + 0.025 * Math.sin(zn * 3.1 + c * 11);
    const d = (x - xc) / s, d2 = (x - xc - 1.9 * s) / (s * 1.1);
    f += a * Math.exp(-d * d) - a * 0.45 * Math.exp(-d2 * d2);
  }
  f *= pw * wz;
  const tw = sstep(0.12, 0.3, x);
  const rr = 1 - Math.abs(2 * fbm(x * 7 + 3, z * 11, 3) - 1);
  f += 0.014 * tw * rr * rr * (1 - az * az);
  const w6 = 1 - Math.pow(az, 6);
  const x1 = 0.56 + 0.1 * zn, x2 = 0.665 - 0.07 * zn;
  f += 0.042 * Math.exp(-(((x - x1) / 0.05) ** 2)) * w6;
  f += 0.026 * Math.exp(-(((x - x2) / 0.04) ** 2)) * w6;
  // small gathers toward the corners
  f += 0.004 * (1 - Math.abs(2 * fbm(x * 16, z * 30, 2) - 1)) * sstep(0.5, 0.95, az) * (1 - az);
  return f;
}
function topAt(x, z) {
  const c = zc(x), zq = z - c, side = zq > 0 ? 1 : -1, W = edgeW(x, side);
  const zn = W > 1e-4 ? clamp(zq / W, -1, 1) : 1;
  return topZN(x, z, zn);
}
function topZN(x, z, zn) {
  const az = Math.abs(zn);
  if (az >= 0.9999) return 0.004;
  const sec = Math.pow(Math.max(0, 1 - Math.pow(az, 4.5)), 0.5);
  const tailBase = 0.006 * sstep(0, 0.25, x) * (1 - az * az);
  return 0.004 + HP * pillowW(x) * sec + tailBase + foldF(x, z, zn);
}
const toX = (px) => px / PX - L;
const toZ = (py) => py / PX - ZOFF;
const uvOf = (x, z) => [(x + L) * PX / TEX, 1 - (z + ZOFF) * PX / TEX];

// ---------- texture ----------
// body 0..512 ; flange 520..560 ; cap x0..256 y570..740 ; tube x300..556 y570..634 ; tube end x600..700 y570..634
const PATCH = { x: 205, y: 329, h: 42 };
function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  const R = rng(11);
  ctx.fillStyle = "#4a463c";
  ctx.fillRect(0, 0, TEX, TEX);

  const img = ctx.createImageData(BODY_W, BODY_H);
  const d = img.data;
  for (let py = 0; py < BODY_H; py++) {
    const z = toZ(py);
    for (let px = 0; px < BODY_W; px++) {
      const x = toX(px);
      const zq = z - zc(x), side = zq > 0 ? 1 : -1, W = edgeW(x, side);
      const zn = W > 1e-4 ? zq / W : 9, az = Math.abs(zn);
      const o = (py * BODY_W + px) * 4;
      const gn = (hash(px, py) - 0.5) * 26;
      if (az > 1.02 || Math.abs(x) > L) {
        d[o] = 96 + gn; d[o + 1] = 92 + gn; d[o + 2] = 80 + gn; d[o + 3] = 255; continue;
      }
      const n1 = fbm(x * 3.5, z * 3.5 + 10, 4), n2 = fbm(x * 11 + 3, z * 11, 3);
      const sd = sstep(0.55, 1, az);
      let r = 62, g = 106, b = 148;
      r *= 1 - 0.3 * sd; g *= 1 - 0.25 * sd; b *= 1 - 0.2 * sd;
      // cloudy haze and sun chalk, strongest on top
      const k = clamp(0.12 + 0.55 * n1 + 0.18 * (n2 - 0.5) - 0.45 * sd, 0, 0.7);
      r = mix(r, 150, k); g = mix(g, 172, k); b = mix(b, 184, k);
      const blot = 0.84 + 0.32 * n2;
      r *= blot; g *= blot; b *= blot;
      const fv = foldF(x, z, clamp(zn, -1, 1));
      // dust in the valleys, pale scuffs on the crests
      const dust = clamp(-fv * 85) * (0.5 + n2) * 0.75 + clamp((0.012 - fv) * 4) * 0.0;
      r = mix(r, 152, clamp(dust)); g = mix(g, 138, clamp(dust)); b = mix(b, 108, clamp(dust));
      const pk = clamp(fv * 80 - 0.25) * (0.4 + n2);
      r = mix(r, 200, pk * 0.45); g = mix(g, 212, pk * 0.45); b = mix(b, 214, pk * 0.45);
      // fine wrinkles as soft pairs of light and shadow, gathering toward the corners
      const cw = sstep(0.35, 1, az), tl = sstep(0.1, 0.3, x);
      const amp = 0.18 + 0.55 * cw + 0.4 * tl;
      const ang = (zn > 0 ? 1 : -1) * 0.8 * cw * (x < -0.1 ? 1 : -1) + (vn(x * 3, z * 3) - 0.5) * 0.8 * tl + 0.5 * tl;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const u1 = x * cs + z * sn, v1 = -x * sn + z * cs;
      const A = fbm(u1 * 9, v1 * 85 + 4, 3), B = fbm(u1 * 9, (v1 + 0.0045) * 85 + 4, 3);
      const e = (B - A) * amp * 85;
      r += e; g += e; b += e;
      // welded edge band, pale and scuffed; grime beside it
      const ds = 1 - az;
      const sw = (1 - sstep(0.015, 0.05, ds)) * (0.35 + 0.65 * vn(x * 70, z * 70));
      r = mix(r, 178, sw * 0.7); g = mix(g, 188, sw * 0.7); b = mix(b, 188, sw * 0.7);
      const sg = clamp(1 - ds / 0.14) * (0.35 + 0.9 * n2) * 0.55;
      r = mix(r, 84, sg); g = mix(g, 78, sg); b = mix(b, 62, sg);
      // mud low on the sides
      if (az > 0.8 && n1 > 0.5) {
        const m = clamp((n1 - 0.5) * 4) * 0.5 * sstep(0.8, 1, az);
        r = mix(r, 100, m); g = mix(g, 84, m); b = mix(b, 60, m);
      }
      d[o] = clamp(r + gn, 0, 255); d[o + 1] = clamp(g + gn, 0, 255);
      d[o + 2] = clamp(b + gn, 0, 255); d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // specks 1-4 px
  for (let i = 0; i < 9000; i++) {
    const x = R() * BODY_W, y = R() * BODY_H, s = 1 + Math.floor(R() * 3.5);
    ctx.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.13)";
    ctx.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 420; i++) {
    const x = R() * BODY_W, y = R() * BODY_H, rr = 3 + R() * 9;
    ctx.fillStyle = `rgba(150,135,105,${0.03 + R() * 0.05})`;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
  }

  // printed label on the full end, faded, chipped and cracked
  const pc = document.createElement("canvas");
  pc.width = BODY_W; pc.height = BODY_H;
  const p = pc.getContext("2d");
  p.save(); p.translate(165, 215); p.rotate(-0.03);
  p.fillStyle = "rgba(232,236,232,0.75)";
  p.textBaseline = "middle";
  p.font = "bold 50px sans-serif"; p.fillText("AQUA-SAC", -125, -50);
  p.font = "bold 26px sans-serif"; p.fillText("TUB RESERVE  150 L", -123, -8);
  p.fillRect(-125, 14, 250, 4);
  p.font = "15px sans-serif"; p.fillText("FILL TO LINE  -  DO NOT DRINK", -123, 34);
  p.strokeStyle = "rgba(232,236,232,0.75)"; p.lineWidth = 5;
  p.strokeRect(70, 52, 52, 52);
  p.beginPath(); p.moveTo(80, 96); p.lineTo(96, 66); p.lineTo(112, 96); p.stroke();
  p.restore();
  p.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) {
    const x = 20 + R() * 300, y = 120 + R() * 190, s = 1 + R() * 4;
    p.fillStyle = `rgba(0,0,0,${0.4 + R() * 0.6})`;
    p.fillRect(x, y, s * (1 + R()), s);
  }
  p.lineWidth = 1.2; p.strokeStyle = "rgba(0,0,0,0.9)";
  for (let i = 0; i < 40; i++) {   // crazing: short branching cracks
    let x = 30 + R() * 280, y = 130 + R() * 170;
    p.beginPath(); p.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 22; y += (R() - 0.5) * 22; p.lineTo(x, y); }
    p.stroke();
  }
  p.fillStyle = "rgba(0,0,0,0.3)"; p.fillRect(150, 120, 90, 190);
  ctx.drawImage(pc, 0, 0);

  // glued repair patch: a pale scuffed square of film, edges catching light and shadow
  const { x: qx, y: qy, h: ph } = PATCH;
  ctx.save();
  ctx.fillStyle = "rgba(150,120,50,0.45)";           // glue squeezed out
  ctx.fillRect(qx - ph - 4, qy - ph - 4, ph * 2 + 8, ph * 2 + 8);
  ctx.fillStyle = "#c9d2d2"; ctx.fillRect(qx - ph, qy - ph, ph * 2, ph * 2);
  const pd = ctx.getImageData(qx - ph, qy - ph, ph * 2, ph * 2);
  for (let j = 0; j < ph * 2; j++) for (let i = 0; i < ph * 2; i++) {
    const o = (j * ph * 2 + i) * 4, n = fbm(i / 16, j / 16, 2), gg = (hash(i + 7, j + 3) - 0.5) * 10;
    const edge = Math.min(i, j, ph * 2 - 1 - i, ph * 2 - 1 - j);
    let sh = 0;
    if (j < 3 || i < 3) sh = 22; if (j > ph * 2 - 4 || i > ph * 2 - 4) sh = -28;
    const dirt = clamp((0.55 - n) * 2) * 0.5 + clamp(1 - edge / 10) * 0.25;
    pd.data[o] = clamp(mix(201, 120, dirt) + gg + sh, 0, 255);
    pd.data[o + 1] = clamp(mix(210, 108, dirt) + gg + sh, 0, 255);
    pd.data[o + 2] = clamp(mix(210, 84, dirt) + gg + sh, 0, 255);
  }
  ctx.putImageData(pd, qx - ph, qy - ph);
  // where the corner lifts: dirty glue and shadow underneath
  ctx.fillStyle = "rgba(70,56,30,0.85)";
  ctx.beginPath(); ctx.moveTo(qx + ph, qy + ph - 36); ctx.lineTo(qx + ph - 36, qy + ph); ctx.lineTo(qx + ph, qy + ph); ctx.fill();
  ctx.restore();

  // scratches and scuffs, mostly on the crests and the dragged side
  for (let i = 0; i < 260; i++) {
    const x = R() * BODY_W, y = BODY_H * (R() < 0.6 ? 0.45 + 0.5 * R() : R());
    const len = 8 + R() * 40, a2 = (R() - 0.5) * 0.6;
    ctx.strokeStyle = R() < 0.7 ? `rgba(225,235,238,${0.15 + R() * 0.25})` : `rgba(20,25,28,${0.10 + R() * 0.15})`;
    ctx.lineWidth = 1 + R() * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a2) * len, y + Math.sin(a2) * len); ctx.stroke();
  }

  // seam flange strip y 520..560
  for (let py = 520; py < 560; py++) for (let px = 0; px < TEX; px++) {
    const n = fbm(px / 40, py / 10, 3), edge = Math.abs(py - 540) / 20;
    let r = mix(158, 120, edge), g = mix(172, 130, edge), b = mix(176, 130, edge);
    const gm = clamp((n - 0.35) * 2) * 0.55;
    r = mix(r, 92, gm); g = mix(g, 84, gm); b = mix(b, 68, gm);
    const gn = (hash(px, py) - 0.5) * 26;
    ctx.fillStyle = `rgb(${clamp(r + gn, 0, 255) | 0},${clamp(g + gn, 0, 255) | 0},${clamp(b + gn, 0, 255) | 0})`;
    ctx.fillRect(px, py, 1, 1);
  }
  // cap and spout: yellowed white plastic with painted ribs
  for (let py = 570; py < 740; py++) for (let px = 0; px < 256; px++) {
    const n = fbm(px / 30, py / 30, 3), n2 = fbm(px / 7, py / 7, 2);
    let r = 178, g = 174, b = 146;
    const gm = clamp((0.55 - n) * 2) * 0.55;
    r = mix(r, 104, gm); g = mix(g, 94, gm); b = mix(b, 70, gm);
    const rib = Math.sin(px * 2 * Math.PI / 8) * 14;
    const bl = 0.85 + 0.3 * n2, gn = (hash(px, py) - 0.5) * 22;
    ctx.fillStyle = `rgb(${clamp(r * bl + gn + rib, 0, 255) | 0},${clamp(g * bl + gn + rib, 0, 255) | 0},${clamp(b * bl + gn + rib, 0, 255) | 0})`;
    ctx.fillRect(px, py, 1, 1);
  }
  // pump tube: dull cloudy vinyl
  for (let py = 570; py < 634; py++) for (let px = 300; px < 556; px++) {
    const n = fbm(px / 25, py / 10, 3);
    let r = 176, g = 172, b = 150;
    const gm = clamp((0.5 - n) * 2) * 0.5;
    r = mix(r, 96, gm); g = mix(g, 88, gm); b = mix(b, 70, gm);
    const gn = (hash(px, py) - 0.5) * 22;
    ctx.fillStyle = `rgb(${clamp(r + gn, 0, 255) | 0},${clamp(g + gn, 0, 255) | 0},${clamp(b + gn, 0, 255) | 0})`;
    ctx.fillRect(px, py, 1, 1);
  }
  ctx.fillStyle = "#2c2a26"; ctx.fillRect(600, 570, 100, 64);
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = `rgba(200,190,160,${R() * 0.15})`;
    ctx.fillRect(600 + R() * 100, 570 + R() * 64, 2, 2);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function remapUV(geo, x0, y0, x1, y1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (x0 + u * (x1 - x0)) / TEX, 1 - (y0 + (1 - v) * (y1 - y0)) / TEX);
  }
}
function meshFrom(pos, uvs, idx, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

export default function make() {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(), roughness: 0.55, metalness: 0, side: THREE.DoubleSide,
  });

  // ---- top surface: a heightfield over the plan outline ----
  const xs = [];
  for (let i = 0; i <= NX; i++) {
    const s = i / NX;
    xs.push(-L + 2 * L * (0.5 * (0.5 * (1 - Math.cos(Math.PI * s))) + 0.5 * s));
  }
  const pos = [], uvs = [], idx = [], grid = [];
  for (let i = 0; i <= NX; i++) {
    grid.push([]);
    const x = xs[i];
    for (let j = 0; j <= NZ; j++) {
      const zn = -Math.cos((Math.PI * j) / NZ);
      const z = zc(x) + zn * edgeW(x, zn > 0 ? 1 : -1);
      const y = topZN(x, z, zn);
      grid[i].push({ x, y, z });
      pos.push(x, y, z);
      uvs.push(...uvOf(x, z));
    }
  }
  const vi = (i, j) => i * (NZ + 1) + j;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    idx.push(vi(i, j), vi(i, j + 1), vi(i + 1, j));
    idx.push(vi(i, j + 1), vi(i + 1, j + 1), vi(i + 1, j));
  }
  grp.add(meshFrom(pos, uvs, idx, mat));

  // ---- the empty end folded back over the pillow: a roll at the fold, a loose flap, a lifted free edge ----
  {
    const NS = 10, NW = 8;
    const fp = [], fu = [], fi = [];
    for (let a = 0; a <= NS; a++) {
      const s = a / NS;
      for (let b = 0; b <= NW; b++) {
        const w = -Math.cos((Math.PI * b) / NW);
        const xF = 0.40 + 0.035 * w;
        const xE = -0.09 + 0.05 * Math.sin(w * 2.4 + 0.6) + 0.025 * (vn(b * 3.1, 4) * 2 - 1);
        const x = xF + (xE - xF) * s;
        const z = zc(x) + w * 0.95 * edgeW(x, w > 0 ? 1 : -1);
        let y = topAt(x, z);
        if (a > 0) y += 0.008;
        y += 0.07 * Math.pow(Math.sin(Math.PI * clamp(s / 0.22)), 0.8) * (1 - 0.5 * Math.abs(w));
        y += 0.006 * Math.sin(w * 5 + s * 4) * sstep(0.2, 0.6, s);
        if (a === NS) y += 0.006;
        fp.push(x, y, z); fu.push(...uvOf(x, z));
      }
    }
    const fv = (a, b) => a * (NW + 1) + b;
    for (let a = 0; a < NS; a++) for (let b = 0; b < NW; b++) {
      fi.push(fv(a, b), fv(a, b + 1), fv(a + 1, b));
      fi.push(fv(a, b + 1), fv(a + 1, b + 1), fv(a + 1, b));
    }
    grp.add(meshFrom(fp, fu, fi, mat));
  }

  // ---- welded flange round the outline, lying flat ----
  {
    const loop = [];
    for (let i = 0; i <= NX; i++) loop.push(grid[i][0]);
    for (let i = NX - 1; i >= 1; i--) loop.push(grid[i][NZ]);
    const n = loop.length;
    const fp = [], fu = [], fi = [];
    for (let k = 0; k < n; k++) {
      const pr = loop[(k + n - 1) % n], nx = loop[(k + 1) % n], me = loop[k];
      let tx = nx.x - pr.x, tz = nx.z - pr.z;
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      let ox = tz, oz = -tx;
      if (ox * me.x + oz * me.z < 0) { ox = -ox; oz = -oz; }
      const w = 0.018 * (1 + 0.25 * Math.sin(k * 2.3));
      fp.push(me.x - ox * 0.005, 0.004, me.z - oz * 0.005);
      fp.push(me.x + ox * w, 0.0025 + 0.002 * Math.sin(k * 1.7), me.z + oz * w);
      const fx = (k / n) * 1024;
      fu.push(fx / TEX, 1 - 533 / TEX, fx / TEX, 1 - 547 / TEX);
    }
    for (let k = 0; k < n; k++) {
      const a0 = k * 2, a1 = a0 + 1, b0 = ((k + 1) % n) * 2, b1 = b0 + 1;
      fi.push(a0, b0, a1, a1, b0, b1);
    }
    grp.add(meshFrom(fp, fu, fi, mat));
  }

  // ---- glued patch: one corner lifting ----
  {
    const { x: qx, y: qy, h: ph } = PATCH;
    const P1 = [qx + ph, qy + ph - 36], P2 = [qx + ph - 36, qy + ph], T = [qx + ph - 4, qy + ph - 4];
    const pp = [], pu = [];
    [[P1, 0.0035], [P2, 0.0035], [T, 0.014]].forEach(([q, h]) => {
      const x = toX(q[0]), z = toZ(q[1]);
      pp.push(x, topAt(x, z) + h, z);
      pu.push((q[0] - 5) / TEX, 1 - (q[1] - 5) / TEX);
    });
    grp.add(meshFrom(pp, pu, [0, 1, 2], mat));
  }

  // ---- fill spout and cap, on the pillow's top near the empty end ----
  const cx = -0.2, cz = -0.04;
  const cy = topAt(cx, cz) - 0.002;
  const dx = 0.02;
  const dhx = (topAt(cx + dx, cz) - topAt(cx - dx, cz)) / (2 * dx);
  const dhz = (topAt(cx, cz + dx) - topAt(cx, cz - dx)) / (2 * dx);
  const spout = new THREE.Group();
  const part = (rt, rb, h, y, seg, open) => {
    const cg = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    remapUV(cg, 0, 570, 256, 740);
    const m = new THREE.Mesh(cg, mat);
    m.position.y = y; spout.add(m);
  };
  part(0.05, 0.056, 0.008, 0.004, 12, false);          // welded base
  part(0.027, 0.032, 0.034, 0.025, 12, true);          // neck
  part(0.034, 0.034, 0.008, 0.044, 12, false);         // thread collar
  part(0.036, 0.036, 0.03, 0.063, 12, false);          // screw cap
  spout.scale.setScalar(1.0);
  spout.position.set(cx, cy, cz);
  spout.rotation.z = Math.atan(dhx);
  spout.rotation.x = -Math.atan(dhz);
  grp.add(spout);

  // ---- pump tube, cut short, from the neck and lying on the bag ----
  const pts = [];
  const N = 8;
  for (let k = 0; k <= N; k++) {
    const s = k / N;
    const x = cx - 0.03 - 0.12 * s;
    const z = cz + 0.025 + 0.09 * s + 0.015 * Math.sin(s * 5);
    let y = topAt(x, z) + 0.009;
    y = mix(cy + 0.045, y, sstep(0, 0.5, s));
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tg = new THREE.TubeGeometry(curve, 8, 0.009, 6, false);
  remapUV(tg, 300, 570, 556, 634);
  grp.add(new THREE.Mesh(tg, mat));
  const endP = curve.getPoint(1), endT = curve.getTangent(1);
  const disc = new THREE.CircleGeometry(0.0092, 6);
  remapUV(disc, 600, 570, 700, 634);
  const dm = new THREE.Mesh(disc, mat);
  dm.position.copy(endP);
  dm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), endT);
  grp.add(dm);

  return grp;
}
