import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Office chair, found as junk. Metres, Y up, origin on the ground under the
// middle, front is +Z. One 1024 atlas: seat fabric, back fabric, plastic, metal.

const S = 512; // size of one atlas quarter
const REG = { seat: [0, 0], back: [1, 0], plastic: [0, 1], metal: [1, 1] };
const DEFAULT_REGION = { fabric: "seat", plastic: "plastic", metal: "metal" };

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------------------------------------------------------------- texture
function blobs(ctx, R, n, rmin, rmax, color, alpha) {
  for (let i = 0; i < n; i++) {
    const x = R() * S, y = R() * S, r = rmin + R() * (rmax - rmin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color.replace("A", alpha));
    g.addColorStop(1, color.replace("A", 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function ragged(ctx, R, cx, cy, r, n, jitter) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 - jitter + R() * jitter * 2);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function paintFabric(ctx, ox, oy, variant) {
  const R = rng(11 + variant * 7);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const base = variant === 0 ? [78, 86, 92] : [80, 88, 92];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      let v = (((x >> 1) + (y >> 1)) & 1 ? 5 : -5) + (R() - 0.5) * 16;
      if (x % 7 === 0) v -= 5;
      if (y % 7 === 0) v -= 4;
      d[i] = base[0] + v; d[i + 1] = base[1] + v; d[i + 2] = base[2] + v * 1.1; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, ox, oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, oy, S, S); ctx.clip();
  ctx.translate(ox, oy);

  // grime and dust
  blobs(ctx, R, 50, 40, 130, "rgba(18,16,12,A)", 0.16);
  blobs(ctx, R, 70, 30, 110, "rgba(165,150,120,A)", 0.14);
  // shiny worn patch where it was sat in
  const wg = ctx.createRadialGradient(S * 0.5, S * 0.5, 10, S * 0.5, S * 0.5, S * 0.3);
  wg.addColorStop(0, "rgba(140,148,150,0.28)");
  wg.addColorStop(1, "rgba(140,148,150,0)");
  ctx.fillStyle = wg; ctx.fillRect(0, 0, S, S);

  if (variant === 0) {
    // coffee stain
    ctx.fillStyle = "rgba(70,44,22,0.13)";
    for (let i = 0; i < 9; i++) {
      ragged(ctx, R, S * 0.68 + (R() - 0.5) * 30, S * 0.32 + (R() - 0.5) * 30, 40 + R() * 25, 18, 0.25);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(60,36,16,0.45)"; ctx.lineWidth = 3;
    ragged(ctx, R, S * 0.68, S * 0.32, 62, 22, 0.1); ctx.stroke();
    // burn marks
    for (const [bx, by, br] of [[0.22, 0.28, 11], [0.3, 0.2, 7], [0.15, 0.6, 9]]) {
      ctx.fillStyle = "rgba(95,60,30,0.7)"; ragged(ctx, R, S * bx, S * by, br + 4, 10, 0.2); ctx.fill();
      ctx.fillStyle = "rgba(12,10,8,0.95)"; ragged(ctx, R, S * bx, S * by, br, 9, 0.3); ctx.fill();
    }
    // split in the seat with foam showing
    ctx.save();
    ctx.translate(S * 0.4, S * 0.52); ctx.rotate(-0.35);
    ctx.fillStyle = "#8a7646"; ctx.fillRect(-100, -7, 200, 14);
    ctx.fillStyle = "#2a1c0e";
    ctx.beginPath(); ctx.moveTo(-100, 0);
    for (let i = -100; i <= 100; i += 12) ctx.lineTo(i, (R() - 0.5) * 9);
    ctx.lineTo(100, 0); ctx.lineTo(100, 3);
    for (let i = 100; i >= -100; i -= 12) ctx.lineTo(i, 3 + (R() - 0.5) * 6);
    ctx.fill();
    // duct tape patch over half of it
    ctx.fillStyle = "rgba(126,128,122,0.96)";
    ctx.beginPath();
    ctx.moveTo(-70, -34); ctx.lineTo(55, -36);
    for (let y = -36; y < 36; y += 9) ctx.lineTo(55 + (R() - 0.5) * 8, y);
    ctx.lineTo(53, 38); ctx.lineTo(-72, 36);
    for (let y = 36; y > -36; y -= 9) ctx.lineTo(-72 + (R() - 0.5) * 8, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(60,62,58,0.35)"; ctx.lineWidth = 1;
    for (let k = -30; k < 36; k += 7) { ctx.beginPath(); ctx.moveTo(-70, k); ctx.lineTo(55, k + (R() - 0.5) * 2); ctx.stroke(); }
    ctx.fillStyle = "rgba(190,190,180,0.18)"; ctx.fillRect(-70, -34, 125, 8);
    ctx.restore();
    blobs(ctx, R, 18, 25, 60, "rgba(160,145,110,A)", 0.16);
  } else {
    // water streaks
    for (let i = 0; i < 26; i++) {
      const x = R() * S, w = 4 + R() * 14, y0 = R() * S * 0.5, len = 120 + R() * 300;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
      g.addColorStop(0, "rgba(160,150,120,0)");
      g.addColorStop(0.2, "rgba(160,150,120,0.17)");
      g.addColorStop(1, "rgba(70,55,35,0.22)");
      ctx.fillStyle = g; ctx.fillRect(x, y0, w, len);
    }
    // mildew dots
    for (let i = 0; i < 160; i++) {
      const cx = S * 0.15 + R() * S * 0.4, cy = S * 0.55 + R() * S * 0.4;
      ctx.fillStyle = `rgba(${70 + R() * 30},${95 + R() * 30},${70},${0.15 + R() * 0.3})`;
      ctx.beginPath(); ctx.arc(cx, cy, 1 + R() * 3.5, 0, 6.3); ctx.fill();
    }
    // faded asset tag
    ctx.save(); ctx.translate(S * 0.2, S * 0.78); ctx.rotate(0.05);
    ctx.fillStyle = "rgba(205,198,165,0.85)"; ctx.fillRect(0, 0, 120, 56);
    ctx.fillStyle = "rgba(60,50,40,0.55)";
    for (let i = 0; i < 4; i++) ctx.fillRect(8, 8 + i * 11, 40 + R() * 60, 4);
    ctx.fillStyle = "rgba(90,40,30,0.5)"; ctx.fillRect(90, 38, 22, 12);
    ctx.restore();
    // chewed corner (top right): foam exposed
    const cx = S, cy = 0;
    ctx.fillStyle = "rgba(25,18,12,0.95)"; ragged(ctx, R, cx - 8, cy + 8, 190, 28, 0.2); ctx.fill();
    ctx.fillStyle = "#8a7646"; ragged(ctx, R, cx - 8, cy + 8, 165, 28, 0.2); ctx.fill();
    ctx.fillStyle = "#5a4824";
    for (let i = 0; i < 70; i++) {
      const a = R() * 6.3, rr = R() * 150;
      ctx.beginPath(); ctx.arc(cx - 8 + Math.cos(a) * rr, cy + 8 + Math.sin(a) * rr, 2 + R() * 5, 0, 6.3); ctx.fill();
    }
  }
  // plain dark piping band along the bottom edge
  ctx.fillStyle = "rgba(30,32,34,0.55)";
  ctx.fillRect(0, S * 0.94, S, S * 0.06);
  ctx.restore();
}

function paintPlastic(ctx, ox, oy) {
  const R = rng(5);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let i = 0; i < S * S; i++) {
    const v = 38 + (R() - 0.5) * 14;
    d[i * 4] = v; d[i * 4 + 1] = v + 1; d[i * 4 + 2] = v + 3; d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, ox, oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, oy, S, S); ctx.clip();
  ctx.translate(ox, oy);
  blobs(ctx, R, 90, 20, 90, "rgba(125,112,92,A)", 0.2);
  blobs(ctx, R, 40, 15, 60, "rgba(0,0,0,A)", 0.25);
  ctx.lineWidth = 1;
  for (let i = 0; i < 260; i++) {
    const x = R() * S, y = R() * S, a = R() * 6.3, l = 6 + R() * 40;
    ctx.strokeStyle = `rgba(${150 + R() * 60},${150 + R() * 60},${150 + R() * 60},${0.1 + R() * 0.25})`;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  // grey dust settled along the top
  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, "rgba(140,130,112,0.25)"); g.addColorStop(1, "rgba(140,130,112,0.05)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  ctx.restore();
}

function paintMetal(ctx, ox, oy) {
  const R = rng(9);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    const streak = (R() - 0.5) * 22;
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const v = 142 + streak + (R() - 0.5) * 12;
      d[i] = v; d[i + 1] = v + 2; d[i + 2] = v + 5; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, ox, oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, oy, S, S); ctx.clip();
  ctx.translate(ox, oy);
  blobs(ctx, R, 140, 8, 45, "rgba(122,62,26,A)", 0.7);
  blobs(ctx, R, 60, 6, 22, "rgba(70,32,14,A)", 0.7);
  blobs(ctx, R, 40, 20, 80, "rgba(40,36,30,A)", 0.3);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(${110 + R() * 40},${50 + R() * 30},20,${0.3 + R() * 0.5})`;
    ctx.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 3);
  }
  ctx.restore();
}

function makeTexture() {
  const c = makeCanvas(S * 2, S * 2);
  const ctx = c.getContext("2d");
  paintFabric(ctx, 0, 0, 0);
  paintFabric(ctx, S, 0, 1);
  paintPlastic(ctx, 0, S);
  paintMetal(ctx, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// --------------------------------------------------------------- geometry
function rectOf(name) {
  const [c, r] = REG[name];
  const e = 0.004, v1 = 1 - r * 0.5;
  return { u0: c * 0.5 + e, u1: c * 0.5 + 0.5 - e, v0: v1 - 0.5 + e, v1: v1 - e };
}

// Box projection into one atlas quarter. Faces off the "main" axis of a part
// are squeezed into the dark piping band when strip is set.
function project(g, region, main, strip) {
  const rc = rectOf(region);
  g.computeBoundingBox();
  const b = g.boundingBox;
  const sx = Math.max(b.max.x - b.min.x, 1e-5), sy = Math.max(b.max.y - b.min.y, 1e-5), sz = Math.max(b.max.z - b.min.z, 1e-5);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let t = 0; t < pos.count; t += 3) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 3; k++) { nx += nor.getX(t + k); ny += nor.getY(t + k); nz += nor.getZ(t + k); }
    nx = Math.abs(nx); ny = Math.abs(ny); nz = Math.abs(nz);
    const axis = ny >= nx && ny >= nz ? "y" : nx >= nz ? "x" : "z";
    for (let k = 0; k < 3; k++) {
      const i = t + k;
      const x = pos.getX(i) - b.min.x, y = pos.getY(i) - b.min.y, z = pos.getZ(i) - b.min.z;
      let u, v;
      if (axis === "y") { u = x / sx; v = z / sz; }
      else if (axis === "x") { u = z / sz; v = y / sy; }
      else { u = x / sx; v = y / sy; }
      if (strip && axis !== main) v = v * 0.04 + 0.01;
      uv[i * 2] = rc.u0 + u * (rc.u1 - rc.u0);
      uv[i * 2 + 1] = rc.v0 + v * (rc.v1 - rc.v0);
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

// Normals averaged only across gentle creases.
function smooth(g, crease) {
  const pos = g.attributes.position;
  const n = pos.count;
  const key = (i) => Math.round(pos.getX(i) * 1e4) + "," + Math.round(pos.getY(i) * 1e4) + "," + Math.round(pos.getZ(i) * 1e4);
  const faces = [];
  const map = new Map();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let t = 0; t < n; t += 3) {
    A.fromBufferAttribute(pos, t); B.fromBufferAttribute(pos, t + 1); C.fromBufferAttribute(pos, t + 2);
    const f = new THREE.Vector3().subVectors(B, A).cross(C.clone().sub(A));
    faces.push(f);
    for (let k = 0; k < 3; k++) {
      const kk = key(t + k);
      if (!map.has(kk)) map.set(kk, []);
      map.get(kk).push(t / 3);
    }
  }
  const out = new Float32Array(n * 3);
  const cosC = Math.cos(crease);
  const sum = new THREE.Vector3(), nf = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const f = Math.floor(i / 3);
    nf.copy(faces[f]);
    if (nf.lengthSq() < 1e-14) { out[i * 3 + 1] = 1; continue; }
    nf.normalize();
    sum.set(0, 0, 0);
    for (const gI of map.get(key(i))) {
      const ng = faces[gI];
      const l = ng.length();
      if (l < 1e-7) continue;
      if (ng.dot(nf) / l > cosC) sum.add(ng);
    }
    if (sum.lengthSq() < 1e-14) sum.copy(nf);
    sum.normalize();
    out[i * 3] = sum.x; out[i * 3 + 1] = sum.y; out[i * 3 + 2] = sum.z;
  }
  g.setAttribute("normal", new THREE.BufferAttribute(out, 3));
}

function prep(geo, mat, o) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
  project(g, o.region || DEFAULT_REGION[mat], o.main || "y", !!o.strip);
  if (o.shape) {
    const pos = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); o.shape(v); pos.setXYZ(i, v.x, v.y, v.z); }
  }
  smooth(g, o.crease || 0.01);
  return g;
}

const M = (p = [0, 0, 0], r = [0, 0, 0]) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
const lerp = (a, b, t) => a + (b - a) * t;

export default function make() {
  const bins = { fabric: [], plastic: [], metal: [] };
  const add = (mat, geo, o, local, parent) => {
    const g = prep(geo, mat, o || {});
    g.applyMatrix4(parent ? parent.clone().multiply(local) : local);
    bins[mat].push(g);
  };
  const I = new THREE.Matrix4();

  // ------------------------------------------------------------- base
  const legGeo = () => {
    const g = new THREE.BoxGeometry(1, 1, 1, 2, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) + 0.5;
      const X = 0.03 + 0.3 * t;
      const hw = lerp(0.034, 0.02, t), hh = lerp(0.024, 0.013, t);
      const yc = t < 0.5 ? lerp(0.185, 0.158, t * 2) : lerp(0.158, 0.112, (t - 0.5) * 2);
      p.setXYZ(i, X, yc + p.getY(i) * 2 * hh, p.getZ(i) * 2 * hw);
    }
    return g;
  };
  const R = rng(3);
  const MISSING = 3, BENT = 0;
  for (let i = 0; i < 5; i++) {
    const th = ((36 + i * 72) * Math.PI) / 180;
    const phi = th - Math.PI / 2;
    const legM = M([0, 0, 0], [0, phi, 0]);
    add("plastic", legGeo(), {}, legM);

    // caster at the end of the leg
    const stemTop = M([0.315, 0.1, 0], [0, 0, 0]);
    if (i === MISSING) {
      add("metal", new THREE.CylinderGeometry(0.013, 0.013, 0.024, 6, 1, true), {}, M([0, -0.012, 0]), legM.clone().multiply(stemTop));
      continue;
    }
    let base = legM.clone().multiply(stemTop);
    if (i === BENT) base = base.multiply(M([0, 0, 0], [0.42, 0, 0]));
    const cm = base.multiply(M([0, 0, 0], [0, R() * 6.28, 0]));
    add("metal", new THREE.CylinderGeometry(0.019, 0.015, 0.03, 6), {}, M([0, -0.015, 0]), cm);
    for (const sx of [-1, 1]) {
      add("metal", new THREE.BoxGeometry(0.005, 0.046, 0.032), {}, M([sx * 0.0145, -0.05, 0.018]), cm);
    }
    add("plastic", new THREE.CylinderGeometry(0.028, 0.028, 0.02, 8), {}, M([0, -0.072, 0.018], [0, 0, Math.PI / 2]), cm);
  }
  // hub
  add("plastic", new THREE.CylinderGeometry(0.044, 0.056, 0.06, 10), {}, M([0, 0.172, 0]));
  // gas lift: cover, collar, piston
  add("plastic", new THREE.CylinderGeometry(0.03, 0.042, 0.115, 8), {}, M([0, 0.24, 0]));
  add("plastic", new THREE.CylinderGeometry(0.034, 0.034, 0.014, 8), {}, M([0, 0.304, 0]));
  add("metal", new THREE.CylinderGeometry(0.0195, 0.0195, 0.11, 8), {}, M([0, 0.36, 0]));

  // ------------------------------------------------- seat (swivelled)
  const SG = M([0, 0, 0], [0, 0.12, 0]);
  // mechanism and lever
  add("plastic", new THREE.BoxGeometry(0.2, 0.04, 0.27), {}, M([0, 0.412, -0.02]), SG);
  add("plastic", new THREE.BoxGeometry(0.1, 0.03, 0.14), {}, M([0, 0.395, -0.1]), SG);
  add("metal", new THREE.BoxGeometry(0.008, 0.008, 0.13), {}, M([0.12, 0.4, 0.06]), SG);
  add("metal", new THREE.CylinderGeometry(0.011, 0.011, 0.05, 6), {}, M([0.15, 0.4, 0.125], [0, 0, Math.PI / 2]), SG);
  // seat pan and cushion
  add("plastic", new THREE.BoxGeometry(0.38, 0.026, 0.36), { strip: false }, M([0, 0.44, 0.0]), SG);
  const seatShape = (v) => {
    const hw = 0.25, hh = 0.0375, hd = 0.24;
    const x0 = v.x / hw, y0 = v.y / hh, z0 = v.z / hd;
    const t = Math.abs(x0 * z0);
    const k = 1 - 0.16 * t * t;
    let x = v.x * k, z = v.z * k, y = v.y;
    const sh = y0 > 0.5 ? 0.93 : y0 < -0.5 ? 0.88 : 1;
    x *= sh; z *= sh;
    if (y0 > 0.5) {
      const f = Math.max(0, z0 - 0.35) / 0.65;
      y -= 0.032 * f * f;
      y -= 0.014 * Math.exp(-(x0 * x0 * 1.5 + (z0 + 0.15) * (z0 + 0.15) * 2));
    }
    v.set(x, y, z);
  };
  add("fabric", new THREE.BoxGeometry(0.5, 0.075, 0.48, 6, 2, 6), { main: "y", strip: true, shape: seatShape, crease: 1.0 }, M([0, 0.475, 0]), SG);

  // arms: bracket under the seat, left arm whole, right arm bent and padless
  add("metal", new THREE.BoxGeometry(0.6, 0.014, 0.05), {}, M([0, 0.43, -0.05]), SG);
  const armPadShape = (v) => {
    if (v.y > 0.005) { v.x *= 0.78; v.z *= 0.93; }
    else if (v.y < -0.005) { v.x *= 0.9; }
  };
  add("metal", new THREE.BoxGeometry(0.028, 0.22, 0.036), {}, M([-0.292, 0.54, -0.05]), SG);
  add("plastic", new THREE.BoxGeometry(0.07, 0.036, 0.27, 1, 2, 1), { shape: armPadShape }, M([-0.292, 0.668, 0.0]), SG);
  const rightArm = SG.clone().multiply(M([0.292, 0.43, -0.05], [0.02, 0, -0.2]));
  add("metal", new THREE.BoxGeometry(0.028, 0.22, 0.036), {}, M([0, 0.11, 0]), rightArm);
  add("metal", new THREE.BoxGeometry(0.05, 0.008, 0.1), {}, M([0, 0.224, 0.0], [0, 0, 0.05]), rightArm);
  // a broken pad stub still stuck on it
  add("plastic", new THREE.BoxGeometry(0.06, 0.03, 0.06), {}, M([0, 0.24, 0.0], [0, 0.2, 0.05]), rightArm);

  // ------------------------------------------------- backrest (slumped)
  const pivot = [0, 0.44, -0.17];
  const BG = SG.clone().multiply(M(pivot, [-0.2, 0, 0.07]));
  const bar = Math.hypot(0.18, 0.14);
  add("metal", new THREE.BoxGeometry(0.09, bar, 0.022), {}, M([0, 0.08, -0.07], [-Math.atan2(0.14, 0.18), 0, 0]), BG);
  const backShape = (v) => {
    const hw = 0.23, hh = 0.23;
    const x0 = v.x / hw, y0 = v.y / hh;
    const t = Math.abs(x0 * y0);
    const k = 1 - 0.2 * t * t;
    let x = v.x * k * (1 - 0.07 * (1 - y0 * y0)), y = v.y * k, z = v.z;
    const r = Math.max(Math.abs(x0), Math.abs(y0));
    z *= 1 - 0.4 * Math.pow(r, 4);
    z += 0.07 * x0 * x0;
    // chewed top-right corner
    const dx = x - 0.17, dy = y - 0.185, d = Math.hypot(dx, dy), Rb = 0.12;
    if (d < Rb) {
      const amt = (1 - d / Rb) * 0.085;
      x -= amt * 0.68; y -= amt * 0.74;
      z -= 0.012 * (1 - d / Rb);
    }
    v.set(x, y, z);
  };
  add("fabric", new THREE.BoxGeometry(0.46, 0.46, 0.06, 6, 5, 1), { region: "back", main: "z", strip: true, shape: backShape, crease: 1.0 }, M([0, 0.28, -0.1]), BG);
  const shellShape = (v) => { backShape(v); v.x *= 0.96; v.y *= 0.96; };
  add("plastic", new THREE.BoxGeometry(0.46, 0.46, 0.02, 4, 3, 1), { shape: shellShape, crease: 1.0 }, M([0, 0.28, -0.14]), BG);

  // -------------------------------------------------------- assemble
  const tex = makeTexture();
  const mats = {
    fabric: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 }),
    plastic: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.05 }),
    metal: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.45 }),
  };
  const group = new THREE.Group();
  group.name = "office-chair";
  for (const k of Object.keys(bins)) {
    const geo = mergeGeometries(bins[k], false);
    const mesh = new THREE.Mesh(geo, mats[k]);
    mesh.name = k;
    group.add(mesh);
  }
  return group;
}
