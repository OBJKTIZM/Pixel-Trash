import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// ---------------------------------------------------------------------------
// Office chair, found as junk. Metres, Y up, origin on the ground under the
// middle of the base, front faces +Z. One 1024 px atlas, two materials.
// ---------------------------------------------------------------------------

const TEX = 1024;
// Regions of the atlas in pixels [x0, y0, x1, y1]
const R = {
  seat: [0, 0, 512, 512],
  back: [512, 0, 1024, 512],
  plastic: [0, 512, 256, 1024],
  metal: [256, 512, 512, 1024],
  rubber: [512, 512, 768, 1024],
  edge: [768, 512, 1024, 1024],
};

// ---------- small helpers --------------------------------------------------
function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function hash2(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function makeNoise(size, rand) {
  const g = new Float32Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = rand();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const x0 = xi % size, x1 = (xi + 1) % size, y0 = yi % size, y1 = (yi + 1) % size;
    const a = g[y0 * size + x0], b = g[y0 * size + x1], c = g[y1 * size + x0], d = g[y1 * size + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- the texture ------------------------------------------------------
function drawTexture() {
  const cv = makeCanvas(TEX, TEX);
  const ctx = cv.getContext("2d");
  const rand = rng(20261207);
  const n1 = makeNoise(48, rand), n2 = makeNoise(48, rand), n3 = makeNoise(96, rand);
  const fbm = (x, y) => n1(x / 90, y / 90) * 0.5 + n2(x / 30, y / 30) * 0.3 + n3(x / 9, y / 9) * 0.2;

  const img = ctx.createImageData(TEX, TEX);
  const d = img.data;
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      let reg;
      if (y < 512) reg = x < 512 ? 0 : 1;
      else reg = x < 256 ? 2 : x < 512 ? 3 : x < 768 ? 4 : 5;
      const gr = fbm(x, y);
      const hn = hash2(x, y);
      let r, g, b;
      if (reg <= 1) {
        // woven, faded teal-grey fabric with grime and a worn middle
        const rx = x & 511, ry = y & 511;
        const cell = ((rx >> 1) & 1) ^ ((ry >> 1) & 1);
        const shade = 0.78 + 0.22 * cell + (hn - 0.5) * 0.16;
        const dist = Math.hypot(rx - 256, ry - 256) / 256;
        const wear = sstep(0.8, 0.0, dist) * 0.4 * (0.5 + gr);
        let br = mix(64, 118, wear), bg = mix(82, 120, wear), bb = mix(92, 112, wear);
        const dirt = sstep(0.42, 0.72, gr) * 0.75;
        r = mix(br * shade, 96 * shade, dirt);
        g = mix(bg * shade, 80 * shade, dirt);
        b = mix(bb * shade, 60 * shade, dirt);
      } else if (reg === 2) {
        const v = 32 + (hn - 0.5) * 12 + (gr - 0.5) * 22;
        const dust = sstep(0.55, 0.8, gr) * 0.45;
        r = mix(v, 84, dust); g = mix(v, 80, dust); b = mix(v + 2, 70, dust);
      } else if (reg === 3) {
        // chrome gone dull, with rust
        const streak = n2(x / 1.2, y / 40) * 0.5 + hn * 0.2;
        let v = 84 + streak * 40;
        let rr = v, gg = v, bb = v + 3;
        const rust = sstep(0.54, 0.7, gr + (hn - 0.5) * 0.12);
        const rustDark = sstep(0.62, 0.8, gr);
        rr = mix(rr, mix(132, 86, rustDark), rust);
        gg = mix(gg, mix(64, 40, rustDark), rust);
        bb = mix(bb, mix(30, 22, rustDark), rust);
        r = rr; g = gg; b = bb;
      } else if (reg === 4) {
        const v = 26 + (hn - 0.5) * 10 + (gr - 0.5) * 14;
        const dirt = sstep(0.5, 0.78, gr) * 0.5;
        r = mix(v, 92, dirt); g = mix(v, 80, dirt); b = mix(v, 64, dirt);
      } else {
        const rx = x & 511, ry = y & 511;
        const cell = ((rx >> 2) & 1) ^ ((ry >> 2) & 1);
        const v = (52 + cell * 12 + (hn - 0.5) * 10) * (0.75 + gr * 0.6);
        const dirt = sstep(0.5, 0.75, gr) * 0.4;
        r = mix(v * 0.9, 84, dirt); g = mix(v * 1.08, 72, dirt); b = mix(v * 1.2, 58, dirt);
      }
      const i = (y * TEX + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const clipTo = (reg) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(reg[0], reg[1], reg[2] - reg[0], reg[3] - reg[1]);
    ctx.clip();
  };
  const ragged = (cx, cy, rad, jit, pts) => {
    ctx.beginPath();
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rr = rad * (1 - jit + rand() * jit * 2);
      const px = cx + Math.cos(a) * rr * 1.25, py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  const blob = (cx, cy, rad, rgba) => {
    const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    gr.addColorStop(0, rgba.replace("A", "0.55"));
    gr.addColorStop(0.6, rgba.replace("A", "0.28"));
    gr.addColorStop(1, rgba.replace("A", "0"));
    ctx.fillStyle = gr;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  };
  const tear = (cx, cy, rad) => {
    // foam showing through a ripped cover
    ragged(cx, cy, rad * 1.25, 0.35, 16);
    ctx.fillStyle = "rgb(30,40,46)"; ctx.fill();            // frayed fabric lip, dark
    ragged(cx, cy, rad, 0.3, 14);
    ctx.fillStyle = "rgb(150,128,84)"; ctx.fill();          // yellow foam
    ragged(cx + 3, cy + 2, rad * 0.62, 0.35, 12);
    ctx.fillStyle = "rgb(44,32,22)"; ctx.fill();            // dark hollow
    for (let i = 0; i < 26; i++) {                           // loose threads
      const a = rand() * Math.PI * 2, l = rad * (1.1 + rand() * 0.5);
      ctx.strokeStyle = "rgba(150,160,160,0.55)"; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rad * 1.15 * 1.25, cy + Math.sin(a) * rad * 1.15);
      ctx.lineTo(cx + Math.cos(a + 0.2) * l * 1.25, cy + Math.sin(a + 0.2) * l);
      ctx.stroke();
    }
  };

  // --- seat fabric: stains, a big tear, burns
  clipTo(R.seat);
  blob(150, 330, 90, "rgba(60,38,20,A)");
  blob(380, 150, 60, "rgba(40,30,20,A)");
  blob(330, 400, 110, "rgba(20,24,20,A)");
  tear(188, 250, 38);
  for (const [bx, by] of [[330, 270], [372, 300], [300, 120]]) {
    ctx.fillStyle = "rgba(20,14,10,0.9)";
    ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(90,60,30,0.7)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.stroke();
  }
  ctx.restore();

  // --- back fabric: duct tape patch, stain, small tear
  clipTo(R.back);
  blob(512 + 250, 400, 120, "rgba(40,28,18,A)");
  blob(512 + 100, 120, 70, "rgba(30,34,30,A)");
  tear(512 + 120, 330, 24);
  ctx.save();
  ctx.translate(512 + 340, 150);
  ctx.rotate(-0.32);
  ctx.fillStyle = "rgb(138,142,146)";
  ctx.fillRect(-90, -34, 180, 68);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(-90, -34, 180, 8);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(-90, 28, 180, 6);
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const px = -80 + rand() * 160;
    ctx.beginPath(); ctx.moveTo(px, -34); ctx.lineTo(px + (rand() - 0.5) * 14, 34); ctx.stroke();
  }
  ctx.fillStyle = "rgba(90,70,45,0.35)";
  for (let i = 0; i < 40; i++) ctx.fillRect(-90 + rand() * 180, -34 + rand() * 68, 8 + rand() * 18, 3 + rand() * 6);
  ctx.fillStyle = "rgb(170,172,172)";                        // peeling corner
  ctx.beginPath(); ctx.moveTo(90, -34); ctx.lineTo(60, -34); ctx.lineTo(90, -6); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();

  // --- plastic: scuffs
  clipTo(R.plastic);
  for (let i = 0; i < 90; i++) {
    const x = R.plastic[0] + rand() * 256, y = R.plastic[1] + rand() * 512;
    ctx.strokeStyle = `rgba(130,130,130,${0.1 + rand() * 0.25})`;
    ctx.lineWidth = 1 + rand();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 50, y + (rand() - 0.5) * 50); ctx.stroke();
  }
  ctx.restore();
  // --- metal: pitting
  clipTo(R.metal);
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(40,25,15,${0.2 + rand() * 0.3})`;
    ctx.fillRect(R.metal[0] + rand() * 256, R.metal[1] + rand() * 512, 1 + rand() * 3, 1 + rand() * 3);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers -------------------------------------------------
function mapUV(geo, reg) {
  const [x0, y0, x1, y1] = reg;
  const pad = 5;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const px = x0 + pad + u * (x1 - x0 - 2 * pad);
    const py = y1 - pad - v * (y1 - y0 - 2 * pad);
    uv.setXY(i, px / TEX, 1 - py / TEX);
  }
  return geo;
}
function plain(geo) {
  return geo.index ? geo.toNonIndexed() : geo;
}
function boxG(w, h, d, reg) {
  return plain(mapUV(new THREE.BoxGeometry(w, h, d), reg));
}
function cylG(rt, rb, h, seg, reg) {
  return plain(mapUV(new THREE.CylinderGeometry(rt, rb, h, seg), reg));
}
function mat4(x, y, z, rx = 0, ry = 0, rz = 0) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")),
    new THREE.Vector3(1, 1, 1)
  );
}
// a box from point a to point b, w across (x), t thick (y)
function bar(a, b, w, t, reg) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const dir = B.clone().sub(A);
  const len = dir.length();
  const g = boxG(w, t, len, reg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}

// rounded-rectangle ring, c+1 points per corner
function rrPts(w, d, r, c) {
  const out = [];
  const cs = [[w / 2 - r, d / 2 - r, 0], [-(w / 2 - r), d / 2 - r, 90], [-(w / 2 - r), -(d / 2 - r), 180], [w / 2 - r, -(d / 2 - r), 270]];
  for (const [cx, cz, a0] of cs) {
    for (let j = 0; j <= c; j++) {
      const a = ((a0 + (90 * j) / c) * Math.PI) / 180;
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  return out;
}
const ringH = (w, d, r, y, cx = 0, cz = 0, c = 2) => rrPts(w, d, r, c).map(([x, z]) => new THREE.Vector3(x + cx, y, z + cz));
const ringV = (w, h, r, z, cx = 0, cy = 0, c = 2) => rrPts(w, h, r, c).map(([x, y]) => new THREE.Vector3(x + cx, y + cy, z));

function orient(pos, idx, cen) {
  let s = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    a.fromArray(pos, idx[i] * 3); b.fromArray(pos, idx[i + 1] * 3); c.fromArray(pos, idx[i + 2] * 3);
    const nrm = b.clone().sub(a).cross(c.clone().sub(a));
    const mid = a.clone().add(b).add(c).divideScalar(3).sub(cen);
    s += nrm.dot(mid);
  }
  if (s < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
}
function mk(pos, uv, idx, cen) {
  orient(pos, idx, cen);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// loft between rings. o: side region, first/last cap regions (or null), flat, axes for cap uv, dish offsets
function loft(rings, o) {
  const K = rings.length, n = rings[0].length, W = n + 1;
  const cen = new THREE.Vector3();
  rings.forEach((rg) => rg.forEach((p) => cen.add(p)));
  cen.divideScalar(K * n);
  const pos = [], uv = [], idx = [];
  for (let k = 0; k < K; k++) for (let i = 0; i <= n; i++) {
    const p = rings[k][i % n];
    pos.push(p.x, p.y, p.z); uv.push(i / n, k / (K - 1));
  }
  for (let k = 0; k < K - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * W + i, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const side = mk(pos, uv, idx, cen);
  if (!o.flat) {
    const nr = side.attributes.normal;
    for (let k = 0; k < K; k++) {
      const i0 = k * W, i1 = k * W + n;
      const v = new THREE.Vector3().fromArray(nr.array, i0 * 3).add(new THREE.Vector3().fromArray(nr.array, i1 * 3)).normalize();
      nr.setXYZ(i0, v.x, v.y, v.z); nr.setXYZ(i1, v.x, v.y, v.z);
    }
  }
  const pieces = [];
  const finish = (g) => (o.flat ? (g = g.toNonIndexed(), g.computeVertexNormals(), g) : g.toNonIndexed());
  pieces.push(finish(mapUV(side, o.side)));
  const ax = o.axes || [0, 2];
  const cap = (ring, reg, dish) => {
    const c = new THREE.Vector3();
    ring.forEach((p) => c.add(p)); c.divideScalar(ring.length);
    if (dish) c.add(new THREE.Vector3(...dish));
    const pts = [c, ...ring];
    const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    ring.forEach((p) => { const a = p.toArray(); for (let q = 0; q < 2; q++) { lo[q] = Math.min(lo[q], a[ax[q]]); hi[q] = Math.max(hi[q], a[ax[q]]); } });
    const cp = [], cu = [], ci = [];
    pts.forEach((p) => {
      cp.push(p.x, p.y, p.z);
      const a = p.toArray();
      cu.push((a[ax[0]] - lo[0]) / (hi[0] - lo[0]), (a[ax[1]] - lo[1]) / (hi[1] - lo[1]));
    });
    for (let i = 0; i < ring.length; i++) ci.push(0, 1 + i, 1 + ((i + 1) % ring.length));
    pieces.push(finish(mapUV(mk(cp, cu, ci, cen), reg)));
  };
  if (o.first) cap(rings[0], o.first, o.firstDish);
  if (o.last) cap(rings[K - 1], o.last, o.lastDish);
  return mergeGeometries(pieces);
}

// ---------- the chair ----------------------------------------------------------
export default function make() {
  const tex = drawTexture();
  const matMain = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.0 });
  const matMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.35 });
  const main = [], metal = [];
  const addMain = (g) => main.push(g);
  const addMetal = (g) => metal.push(g);

  // ---- five-star base
  const hub = cylG(0.05, 0.058, 0.075, 8, R.plastic);
  hub.applyMatrix4(mat4(0, 0.1, 0));
  addMain(hub);
  const casterYaw = [0.5, 2.3, 1.1, -0.8, 2.9];
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i * 2 * Math.PI) / 5;
    const L0 = 0.04, L1 = 0.335;
    const ring0 = [[-0.026, 0.085], [0.026, 0.085], [0.026, 0.148], [-0.026, 0.148]].map(([x, y]) => new THREE.Vector3(x, y, L0));
    const ring1 = [[-0.018, 0.092], [0.018, 0.092], [0.018, 0.12], [-0.018, 0.12]].map(([x, y]) => new THREE.Vector3(x, y, L1));
    const leg = loft([ring0, ring1], { side: R.metal, first: R.metal, last: R.metal, flat: true, axes: [0, 1] });
    leg.applyMatrix4(mat4(0, 0, 0, 0, a, 0));
    addMetal(leg);

    // caster: top block, two side plates, wheel
    const cx = Math.sin(a) * 0.325, cz = Math.cos(a) * 0.325;
    const M = mat4(cx, 0, cz, 0, casterYaw[i], 0);
    const block = boxG(0.032, 0.012, 0.044, R.metal); block.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.086, 0.008));
    const p1 = boxG(0.006, 0.062, 0.04, R.metal); p1.applyMatrix4(new THREE.Matrix4().makeTranslation(0.0135, 0.052, 0.012));
    const p2 = boxG(0.006, 0.062, 0.04, R.metal); p2.applyMatrix4(new THREE.Matrix4().makeTranslation(-0.0135, 0.052, 0.012));
    const wheel = cylG(0.027, 0.027, 0.022, 8, R.rubber);
    wheel.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
    wheel.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.027, 0.012));
    for (const g of [block, p1, p2]) { g.applyMatrix4(M); addMetal(g); }
    wheel.applyMatrix4(M); addMain(wheel);
  }

  // ---- gas column
  const tube = cylG(0.026, 0.026, 0.14, 8, R.metal);
  tube.applyMatrix4(mat4(0, 0.2, 0));
  addMetal(tube);
  const cover = cylG(0.028, 0.038, 0.09, 8, R.plastic);
  cover.applyMatrix4(mat4(0, 0.265, 0));
  addMain(cover);

  // ---- mechanism under the seat, and the tilt lever
  const mech = boxG(0.2, 0.05, 0.22, R.plastic);
  mech.applyMatrix4(mat4(0, 0.333, -0.02));
  addMain(mech);
  addMetal(bar([-0.1, 0.335, 0.04], [-0.2, 0.31, 0.13], 0.013, 0.013, R.metal));
  const paddle = boxG(0.05, 0.01, 0.03, R.plastic);
  paddle.applyMatrix4(mat4(-0.205, 0.307, 0.145, 0, 0.5, 0));
  addMain(paddle);

  // ---- seat: black pan under a fabric cushion
  {
    const pan = loft([ringH(0.41, 0.39, 0.07, 0.356, 0, 0.03), ringH(0.43, 0.41, 0.075, 0.378, 0, 0.03)],
      { side: R.plastic, first: R.plastic, last: null });
    addMain(pan);
    const front = (ring, drop) => ring.map((p) => (p.z > 0.17 ? new THREE.Vector3(p.x, p.y - drop * sstep(0.17, 0.25, p.z), p.z) : p));
    const rings = [
      ringH(0.43, 0.41, 0.075, 0.378, 0, 0.03),
      ringH(0.475, 0.455, 0.085, 0.4, 0, 0.03),
      front(ringH(0.477, 0.457, 0.088, 0.442, 0, 0.03), 0.02),
      front(ringH(0.42, 0.4, 0.09, 0.466, 0, 0.03), 0.026),
    ];
    const cushion = loft(rings, { side: R.edge, first: null, last: R.seat, lastDish: [0, 0.008, 0], axes: [0, 2] });
    addMain(cushion);
  }

  // ---- backrest: a tilted, slumped pad on a plastic shell
  {
    const lumbar = (ring) => ring.map((p) => new THREE.Vector3(p.x, p.y, p.z + 0.045 * Math.pow(p.x / 0.235, 2)));
    const cy = 0.255;
    const shell = loft([
      lumbar(ringV(0.40, 0.42, 0.08, -0.05, 0, cy)),
      lumbar(ringV(0.46, 0.48, 0.09, -0.015, 0, cy)),
      lumbar(ringV(0.47, 0.49, 0.09, 0.0, 0, cy)),
    ], { side: R.plastic, first: R.plastic, last: null, axes: [0, 1] });
    const pad = loft([
      lumbar(ringV(0.46, 0.485, 0.09, 0.0, 0, cy)),
      lumbar(ringV(0.475, 0.5, 0.095, 0.035, 0, cy)),
      lumbar(ringV(0.43, 0.455, 0.1, 0.07, 0, cy)),
    ], { side: R.edge, first: null, last: R.back, lastDish: [0, 0, -0.02], axes: [0, 1] });
    const M = mat4(0, 0.525, -0.225, -0.2, 0, 0.085);
    shell.applyMatrix4(M); pad.applyMatrix4(M);
    addMain(shell); addMain(pad);
    // back bracket and spine from the mechanism up to the shell
    addMain(bar([0, 0.34, -0.1], [0, 0.545, -0.27], 0.06, 0.028, R.plastic));
    const bracket = boxG(0.1, 0.07, 0.02, R.plastic);
    bracket.applyMatrix4(mat4(0, 0.56, -0.28, -0.2, 0, 0.085));
    addMain(bracket);
  }

  // ---- armrests: right is whole, left is snapped off
  {
    const sx = -1; // chair's right is -X
    const y0 = 0.352;
    addMetal(bar([sx * 0.07, y0, -0.04], [sx * 0.285, y0, -0.04], 0.03, 0.02, R.metal));
    const post = boxG(0.03, 0.27, 0.042, R.plastic);
    post.applyMatrix4(mat4(sx * 0.285, y0 + 0.135, -0.04));
    addMain(post);
    const pad = loft([
      ringH(0.05, 0.22, 0.02, 0.0, 0, 0, 1),
      ringH(0.074, 0.27, 0.03, 0.013, 0, 0, 1),
      ringH(0.062, 0.25, 0.028, 0.028, 0, 0, 1),
    ], { side: R.plastic, first: R.plastic, last: R.plastic, axes: [0, 2] });
    pad.applyMatrix4(mat4(sx * 0.285, y0 + 0.268, -0.03, 0, 0, -0.03));
    addMain(pad);

    // left arm: bar and a bent, snapped post with the steel core showing
    const lx = 0.285;
    addMetal(bar([0.07, y0, -0.04], [lx, y0, -0.04], 0.03, 0.02, R.metal));
    const stub = boxG(0.03, 0.15, 0.042, R.plastic);
    stub.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.075, 0));
    stub.applyMatrix4(mat4(lx, y0, -0.04, 0, 0, -0.45));
    addMain(stub);
    const core = cylG(0.007, 0.007, 0.08, 6, R.metal);
    core.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.14, 0));
    core.applyMatrix4(mat4(lx, y0, -0.04, 0.12, 0, -0.45));
    addMetal(core);
    const shard = boxG(0.02, 0.05, 0.03, R.plastic);
    shard.applyMatrix4(mat4(lx + 0.085, y0 + 0.11, -0.04, 0.2, 0.3, -1.2));
    addMain(shard);
  }

  const group = new THREE.Group();
  group.name = "office chair";
  const m1 = new THREE.Mesh(mergeGeometries(main), matMain);
  m1.name = "chair-body";
  const m2 = new THREE.Mesh(mergeGeometries(metal), matMetal);
  m2.name = "chair-metal";
  group.add(m1, m2);
  return group;
}
