import * as THREE from "three";

// Bathtub water bladder, half full and slumped. Metres, Y up, front +Z.
const HALF = 0.7;       // half length
const WMAX = 0.285;     // half width at the full end
const NR = 17;          // rings along the length
const NA = 20;          // sides round each ring
const TEX = 1024;

// ---------- noise ----------
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vn(x, y, py = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const Y = (k) => (py ? ((k % py) + py) % py : k);
  const a = hash(xi, Y(yi)), b = hash(xi + 1, Y(yi));
  const c = hash(xi, Y(yi + 1)), d = hash(xi + 1, Y(yi + 1));
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x, y, py, oct) {
  let s = 0, amp = 0.5, tot = 0, f = 1;
  for (let o = 0; o < oct; o++) {
    s += amp * vn(x * f, y * f, py ? py * f : 0);
    tot += amp; amp *= 0.5; f *= 2;
  }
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
const gauss = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));

// ---------- shape ----------
// t runs 0..1 along the length (x = (2t-1)*HALF). Full end at t=0, empty end at t=1.
function crease(t, a) {
  const m = sstep(0.34, 0.66, t);
  if (m <= 0) return 0;
  // ridged noise, warped, so folds are irregular and branch
  const w = vn(t * 4 + 5, a * 6) * 0.6;
  const n1 = fbm(t * 7 + w, a * 6 + w, 0, 3);
  const n2 = vn(t * 11 + 20, a * 9 + 3 * w);
  const r1 = Math.pow(1 - Math.abs(2 * n1 - 1), 7);
  const r2 = Math.pow(1 - Math.abs(2 * n2 - 1), 9) * 0.8;
  return m * Math.min(1, Math.max(r1, r2) * 1.3);
}
function heightAt(t) {
  const sm = sstep(0.3, 0.68, t);
  return 0.25 * (1 - sm) + 0.035 * sm + 0.06 * gauss(t, 0.6, 0.06) + 0.095 * gauss(t, 0.87, 0.06);
}
function halfWidth(t) { return WMAX * (1 - 0.14 * t); }
function zCenter(t) { return 0.05 * Math.pow(sstep(0.45, 1.0, t), 1.3); }
function surfY(x, z) {
  const t = clamp((x / HALF + 1) / 2);
  const W = halfWidth(t), zn = Math.min(Math.abs(z - zCenter(t)) / W, 1);
  return heightAt(t) * (0.5 + 0.5 * Math.pow(Math.max(0, 1 - Math.pow(zn, 2 / 0.75)), 0.35));
}

function bodyPoint(i, j) {
  const u = -Math.cos((Math.PI * i) / (NR - 1));
  const t = (u + 1) / 2;
  const a = j / NA;
  const th = 2 * Math.PI * a;
  const c = Math.cos(th), s = Math.sin(th);
  const rw = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 6)));
  const rh = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 8)));
  const W = halfWidth(t) * rw;
  const zl = -W * Math.sign(c) * Math.pow(Math.abs(c), 0.75);
  const yn = s > 0 ? 0.5 + 0.5 * Math.pow(s, 0.7) : 0.5 - 0.5 * Math.pow(-s, 0.35);
  let y = heightAt(t) * rh * yn;
  if (s > 0) y += 0.022 * crease(t, Math.min(a, 1 - a)) * Math.min(1, s * 2) * rh;
  return { x: u * HALF, y, z: zl + zCenter(t) * rw, t, a };
}

// ---------- texture atlas ----------
// body: x 0..1024, y 0..768 ; seam flange: y 772..828 ; cap: x 0..256,y 836..1004 ;
// tube: x 300..556, y 836..900 ; tube cut end: x 600..700, y 836..900
const BODY_H = 768;
function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  const R = rng(7);
  ctx.fillStyle = "#3a3a36";
  ctx.fillRect(0, 0, TEX, TEX);

  // --- body pixels ---
  const img = ctx.createImageData(TEX, BODY_H);
  const d = img.data;
  for (let py = 0; py < BODY_H; py++) {
    const a = clamp((py - 4) / 760);
    const e = Math.sin(2 * Math.PI * a);
    for (let px = 0; px < TEX; px++) {
      const t = clamp((px - 8) / 1008);
      const n1 = fbm(t * 5, a * 5, 5, 4);
      const n2 = fbm(t * 14 + 3, a * 10, 10, 3);
      const wend = 1 - sstep(0.25, 0.6, t);
      let r = mix(58, 40, wend * 0.6), g = mix(96, 76, wend * 0.6), b = mix(138, 118, wend * 0.6);
      // sun chalk
      let k = clamp(Math.max(e, 0) * (0.45 + 0.7 * n1)) * 0.5;
      k += (1 - wend) * 0.18 * n2;
      r = mix(r, 150, k); g = mix(g, 172, k); b = mix(b, 186, k);
      const blot = 0.82 + 0.34 * n2;
      r *= blot; g *= blot; b *= blot;
      // low grime and mud
      const gr = clamp(-e * 0.9 + 0.2) * (0.4 + 0.8 * n2) * 0.65;
      r = mix(r, 74, gr); g = mix(g, 70, gr); b = mix(b, 58, gr);
      if (a > 0.5 && n1 > 0.52) {
        const m = clamp((n1 - 0.52) * 4) * 0.55;
        r = mix(r, 96, m); g = mix(g, 80, m); b = mix(b, 58, m);
      }
      // creases: pale stress, dust in the valleys
      const cr = crease(t, a < 0.5 ? a : 1 - a) * (a < 0.5 ? 1 : 0.6);
      r += cr * 24; g += cr * 24; b += cr * 22;
      const sh = clamp(1 - Math.abs(cr - 0.3) * 4.5) * sstep(0.36, 0.68, t);
      const dm = 0.55 * sh * (0.55 + 0.7 * n2);
      r = mix(r, 138, dm); g = mix(g, 124, dm); b = mix(b, 98, dm);
      // seam: pale scuffed band and grime beside it
      const ds = Math.min(a, Math.abs(a - 0.5), 1 - a);
      const sw = (1 - sstep(0.012, 0.04, ds)) * (0.4 + 0.6 * vn(t * 60, a * 40));
      r = mix(r, 176, sw * 0.8); g = mix(g, 188, sw * 0.8); b = mix(b, 190, sw * 0.8);
      const sg = clamp(1 - ds / 0.09) * 0.3 * (0.4 + n2);
      r = mix(r, 80, sg); g = mix(g, 76, sg); b = mix(b, 62, sg);
      // fine grain
      const gn = (hash(px, py) - 0.5) * 24;
      const o = (py * TEX + px) * 4;
      d[o] = clamp(r + gn, 0, 255); d[o + 1] = clamp(g + gn, 0, 255);
      d[o + 2] = clamp(b + gn, 0, 255); d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // specks 1-4 px
  for (let i = 0; i < 9000; i++) {
    const x = R() * TEX, y = R() * BODY_H, s = 1 + Math.floor(R() * 3.5);
    ctx.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.13)";
    ctx.fillRect(x, y, s, s);
  }
  // dust dabs
  for (let i = 0; i < 500; i++) {
    const x = R() * TEX, y = BODY_H * (0.3 + 0.7 * R()), rr = 3 + R() * 9;
    ctx.fillStyle = `rgba(150,135,105,${0.03 + R() * 0.05})`;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
  }

  // printed label on the top of the full end, chipped and bleached
  const pc = document.createElement("canvas");
  pc.width = TEX; pc.height = BODY_H;
  const p = pc.getContext("2d");
  p.fillStyle = "rgba(235,238,235,0.82)";
  p.font = "bold 62px sans-serif";
  p.textBaseline = "middle";
  p.fillText("AQUA-SAC", 95, 168);
  p.font = "bold 34px sans-serif";
  p.fillText("TUB RESERVE  150 L", 98, 222);
  p.fillRect(95, 250, 330, 5);
  p.font = "20px sans-serif";
  p.fillText("FILL TO LINE  -  DO NOT DRINK", 98, 275);
  p.strokeStyle = "rgba(235,238,235,0.8)";
  p.lineWidth = 6;
  p.strokeRect(470, 132, 90, 90);
  p.beginPath(); p.moveTo(486, 205); p.lineTo(515, 150); p.lineTo(544, 205); p.stroke();
  p.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1400; i++) {
    const x = 80 + R() * 500, y = 120 + R() * 180, s = 1 + R() * 5;
    p.fillStyle = `rgba(0,0,0,${0.5 + R() * 0.5})`;
    p.fillRect(x, y, s * (1 + R()), s);
  }
  for (let i = 0; i < 16; i++) {
    p.strokeStyle = "rgba(0,0,0,0.8)"; p.lineWidth = 1 + R() * 3;
    p.beginPath(); const x = 80 + R() * 500, y = 120 + R() * 180;
    p.moveTo(x, y); p.lineTo(x + (R() - 0.5) * 80, y + (R() - 0.5) * 30); p.stroke();
  }
  p.fillStyle = "rgba(0,0,0,0.35)"; p.fillRect(300, 120, 140, 190);
  ctx.drawImage(pc, 0, 0);

  // repair patch low on the front flank (a ~ 0.46), peeling corner
  ctx.save();
  ctx.translate(560, 4 + 0.43 * 760); ctx.rotate(-0.08);
  ctx.fillStyle = "rgba(120,100,60,0.55)"; ctx.fillRect(-52, -40, 104, 80);
  ctx.fillStyle = "#34363a"; ctx.fillRect(-46, -34, 92, 68);
  ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1;
  for (let i = -60; i < 60; i += 7) { ctx.beginPath(); ctx.moveTo(i, -34); ctx.lineTo(i + 34, 34); ctx.stroke(); }
  ctx.fillStyle = "rgba(180,170,140,0.7)";
  ctx.beginPath(); ctx.moveTo(46, 34); ctx.lineTo(24, 34); ctx.lineTo(46, 12); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = `rgba(120,110,90,${0.05 + R() * 0.08})`;
    ctx.fillRect(500 + R() * 120, 4 + 0.43 * 760 - 48 + R() * 96, 1 + R() * 3, 1 + R() * 3);
  }

  // scratches, mostly low and on the dragged side
  for (let i = 0; i < 170; i++) {
    const lowSide = R() < 0.7;
    const y = lowSide ? BODY_H * (0.3 + 0.5 * R()) : R() * BODY_H;
    const x = R() * TEX, len = 8 + R() * 40, ang = (R() - 0.5) * 0.5;
    ctx.strokeStyle = R() < 0.65 ? `rgba(225,235,238,${0.18 + R() * 0.25})` : `rgba(20,25,28,${0.12 + R() * 0.15})`;
    ctx.lineWidth = 1 + R() * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
  }

  // --- seam flange strip ---
  for (let py = 772; py < 828; py++) {
    for (let px = 0; px < TEX; px++) {
      const n = fbm(px / 40, py / 12, 0, 3);
      const edge = Math.abs(py - 800) / 28;
      let r = mix(150, 118, edge), g = mix(166, 128, edge), b = mix(172, 128, edge);
      const gm = clamp((n - 0.35) * 2) * 0.5;
      r = mix(r, 88, gm); g = mix(g, 82, gm); b = mix(b, 68, gm);
      const gn = (hash(px, py) - 0.5) * 26;
      ctx.fillStyle = `rgb(${clamp(r + gn, 0, 255) | 0},${clamp(g + gn, 0, 255) | 0},${clamp(b + gn, 0, 255) | 0})`;
      ctx.fillRect(px, py, 1, 1);
    }
  }

  // --- cap region: yellowed white plastic ---
  for (let py = 836; py < 1004; py++) {
    for (let px = 0; px < 256; px++) {
      const n = fbm(px / 30, py / 30, 0, 3), n2 = fbm(px / 7, py / 7, 0, 2);
      let r = 172, g = 168, b = 142;
      const gm = clamp((0.55 - n) * 2) * 0.55;
      r = mix(r, 100, gm); g = mix(g, 92, gm); b = mix(b, 70, gm);
      const bl = 0.85 + 0.3 * n2, gn = (hash(px, py) - 0.5) * 24;
      ctx.fillStyle = `rgb(${clamp(r * bl + gn, 0, 255) | 0},${clamp(g * bl + gn, 0, 255) | 0},${clamp(b * bl + gn, 0, 255) | 0})`;
      ctx.fillRect(px, py, 1, 1);
    }
  }
  // tube region: dull cloudy vinyl
  for (let py = 836; py < 900; py++) {
    for (let px = 300; px < 556; px++) {
      const n = fbm(px / 25, py / 10, 0, 3);
      let r = 176, g = 172, b = 150;
      const gm = clamp((0.5 - n) * 2) * 0.5;
      r = mix(r, 96, gm); g = mix(g, 88, gm); b = mix(b, 70, gm);
      const gn = (hash(px, py) - 0.5) * 22;
      ctx.fillStyle = `rgb(${clamp(r + gn, 0, 255) | 0},${clamp(g + gn, 0, 255) | 0},${clamp(b + gn, 0, 255) | 0})`;
      ctx.fillRect(px, py, 1, 1);
    }
  }
  // tube cut end: dark inside, pale ring
  ctx.fillStyle = "#2c2a26"; ctx.fillRect(600, 836, 100, 64);
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = `rgba(200,190,160,${R() * 0.15})`;
    ctx.fillRect(600 + R() * 100, 836 + R() * 64, 2, 2);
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

export default function make() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(), roughness: 0.5, metalness: 0, side: THREE.DoubleSide,
  });

  // ---- body ----
  const pos = [], uvs = [], idx = [];
  const grid = [];
  for (let i = 0; i < NR; i++) {
    grid.push([]);
    for (let j = 0; j <= NA; j++) {
      const q = bodyPoint(i, j);
      grid[i].push(q);
      pos.push(q.x, q.y, q.z);
      uvs.push((8 + q.t * 1008) / TEX, 1 - (4 + q.a * 760) / TEX);
    }
  }
  const vi = (i, j) => i * (NA + 1) + j;
  for (let i = 0; i < NR - 1; i++) {
    for (let j = 0; j < NA; j++) {
      idx.push(vi(i, j), vi(i, j + 1), vi(i + 1, j));
      idx.push(vi(i, j + 1), vi(i + 1, j + 1), vi(i + 1, j));
    }
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  bg.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  bg.setIndex(idx);
  bg.computeVertexNormals();
  g.add(new THREE.Mesh(bg, mat));

  // ---- seam flange: a welded ribbon round the plan outline ----
  const loop = [grid[0][0]];
  const sideA = [], sideB = [];
  for (let i = 1; i < NR - 1; i++) { sideA.push(grid[i][0]); sideB.push(grid[i][NA / 2]); }
  loop.push(...sideA, grid[NR - 1][0], ...sideB.reverse());
  const L = loop.length;
  const fp = [], fu = [], fi = [];
  for (let k = 0; k < L; k++) {
    const prev = loop[(k + L - 1) % L], next = loop[(k + 1) % L], me = loop[k];
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = -tz, nz = tx;
    const w = 0.022 * (1 + 0.25 * Math.sin(k * 2.3));
    // inner edge sits just inside the bag, outer edge ruffles up and down
    fp.push(me.x - nx * 0.004, me.y, me.z - nz * 0.004);
    fp.push(me.x + nx * w, me.y + 0.004 * Math.sin(k * 1.7) - 0.002, me.z + nz * w);
    const fx = (k / L) * 1024;
    fu.push(fx / TEX, 1 - 788 / TEX, fx / TEX, 1 - 812 / TEX);
  }
  for (let k = 0; k < L; k++) {
    const a0 = k * 2, a1 = k * 2 + 1, b0 = ((k + 1) % L) * 2, b1 = ((k + 1) % L) * 2 + 1;
    fi.push(a0, b0, a1, a1, b0, b1);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
  fg.setAttribute("uv", new THREE.Float32BufferAttribute(fu, 2));
  fg.setIndex(fi);
  fg.computeVertexNormals();
  g.add(new THREE.Mesh(fg, mat));

  // ---- fill spout and cap, on the flat empty end ----
  const cx = 0.38;
  const t0 = (cx / HALF + 1) / 2;
  const cz = zCenter(t0);
  const cy = surfY(cx, cz) - 0.004;
  const slope = (surfY(cx + 0.02, cz) - surfY(cx - 0.02, cz)) / 0.04;
  const spout = new THREE.Group();
  const part = (rt, rb, h, y, seg, rot) => {
    const cg = new THREE.CylinderGeometry(rt, rb, h, seg);
    remapUV(cg, 0, 836, 256, 1004);
    const m = new THREE.Mesh(cg, mat);
    m.position.y = y; if (rot) m.rotation.y = rot;
    spout.add(m); return cg;
  };
  part(0.052, 0.058, 0.012, 0.006, 16);
  part(0.03, 0.036, 0.034, 0.028, 12);
  part(0.038, 0.038, 0.008, 0.049, 12);
  // knurled cap
  const capG = new THREE.CylinderGeometry(0.041, 0.041, 0.032, 16);
  const cp = capG.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), z = cp.getZ(i);
    const ang = Math.atan2(z, x);
    const k = Math.round(((ang + Math.PI) / (2 * Math.PI)) * 16) % 16;
    if (k % 2 === 1 && Math.hypot(x, z) > 0.01) { cp.setX(i, x * 0.9); cp.setZ(i, z * 0.9); }
  }
  remapUV(capG, 0, 836, 256, 1004);
  const capM = new THREE.Mesh(capG, mat);
  capM.position.y = 0.069; capM.rotation.z = 0.05;
  spout.add(capM);
  spout.scale.setScalar(1.3);
  spout.position.set(cx, cy, cz);
  spout.rotation.z = -Math.atan(slope) * 0.9;
  spout.rotation.x = 0.08;
  g.add(spout);

  // ---- pump tube, cut short, lying on the bag ----
  const pts = [];
  const N = 7;
  for (let k = 0; k <= N; k++) {
    const s = k / N;
    const x = cx - 0.035 - 0.12 * s;
    const z = cz - 0.015 - 0.1 * s + 0.025 * Math.sin(s * 5);
    let y = surfY(x, z) + 0.009;
    y = mix(cy + 0.03, y, sstep(0, 0.45, s));
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tg = new THREE.TubeGeometry(curve, 10, 0.009, 6, false);
  remapUV(tg, 300, 836, 556, 900);
  g.add(new THREE.Mesh(tg, mat));
  const endP = curve.getPoint(1), endT = curve.getTangent(1);
  const disc = new THREE.CircleGeometry(0.0092, 6);
  remapUV(disc, 600, 836, 700, 900);
  const dm = new THREE.Mesh(disc, mat);
  dm.position.copy(endP);
  dm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), endT);
  g.add(dm);

  return g;
}
