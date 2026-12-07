import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rusty claw hammer lying on its flat side. Handle runs along X, the striking
// face points to +Z, the claw curves away toward -Z and bends back to the grip.
// Metres. One 1024 px atlas: rusty steel, wood, faded red grip, worn steel.

const W = 1024;
const REG = {
  steel: { x: 0, y: 0, w: 512, h: 512 },
  wood: { x: 512, y: 0, w: 512, h: 512 },
  grip: { x: 0, y: 512, w: 512, h: 512 },
  worn: { x: 512, y: 512, w: 512, h: 512 },
};

// ---------- texture ----------
function hash(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(xn, yn, fx, fy, seed) {
  const x = xn * fx, y = yn * fy;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let tx = x - x0, ty = y - y0;
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  const ia = ((x0 % fx) + fx) % fx, ib = (ia + 1) % fx;
  const ja = ((y0 % fy) + fy) % fy, jb = (ja + 1) % fy;
  const a = hash(ia, ja, seed), b = hash(ib, ja, seed);
  const c = hash(ia, jb, seed), d = hash(ib, jb, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
function fbm(xn, yn, fx, fy, oct, seed) {
  let s = 0, amp = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) {
    s += amp * vnoise(xn, yn, fx << o, fy << o, seed + o * 17);
    tot += amp;
    amp *= 0.5;
  }
  return s / tot;
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
function mix3(c1, c2, t) { return [mix(c1[0], c2[0], t), mix(c1[1], c2[1], t), mix(c1[2], c2[2], t)]; }

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

function paintRegion(data, reg, fn) {
  for (let py = 0; py < reg.h; py++) {
    for (let px = 0; px < reg.w; px++) {
      const c = fn(px / reg.w, py / reg.h, px, py);
      const i = ((reg.y + py) * W + reg.x + px) * 4;
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
}

function makeTexture() {
  const canvas = makeCanvas(W, W);
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(W, W);
  const d = img.data;

  // rusty steel head
  paintRegion(d, REG.steel, (x, y, px, py) => {
    const n1 = fbm(x, y, 4, 4, 5, 11);
    const n2 = fbm(x, y, 6, 6, 5, 23);
    const n3 = fbm(x, y, 16, 16, 3, 37);
    let c = mix3([52, 54, 60], [104, 105, 110], n1);
    const rust = sstep(0.46, 0.66, n2 * 0.75 + n1 * 0.25);
    const rc = mix3([78, 40, 24], [146, 78, 40], n3);
    c = mix3(c, rc, rust * 0.92);
    const pit = fbm(x, y, 64, 64, 2, 91);
    if (pit > 0.7) c = mix3(c, [24, 18, 14], 0.6 * sstep(0.7, 0.85, pit));
    const g = (hash(px, py, 5) - 0.5) * 16;
    return [c[0] + g, c[1] + g, c[2] + g];
  });

  // wood
  paintRegion(d, REG.wood, (x, y, px, py) => {
    const warp = fbm(x, y, 3, 2, 3, 7);
    const grain = fbm(x, y, 48, 4, 3, 13);
    const ring = 0.5 + 0.5 * Math.sin((x * 14 + warp * 3.2) * Math.PI * 2);
    let c = mix3([86, 62, 40], [160, 124, 86], grain * 0.7 + ring * 0.3);
    const pores = hash(px >> 0, (py >> 3), 3);
    if (pores > 0.93) c = mix3(c, [70, 44, 24], 0.5);
    const dirt = sstep(0.3, 1.0, y) * 0.55 + fbm(x, y, 4, 4, 3, 29) * 0.4;
    c = mix3(c, [48, 38, 30], clamp01(dirt - 0.1));
    const stain = sstep(0.62, 0.78, fbm(x, y, 3, 3, 4, 71));
    c = mix3(c, [60, 40, 28], stain * 0.5);
    const g = (hash(px, py, 8) - 0.5) * 10;
    return [c[0] + g, c[1] + g, c[2] + g];
  });

  // faded red rubber grip, ribbed along its length
  paintRegion(d, REG.grip, (x, y, px, py) => {
    const n = fbm(x, y, 6, 6, 4, 41);
    let c = mix3([92, 26, 22], [140, 48, 36], n);
    const rib = 0.5 + 0.5 * Math.sin(py * 0.55);
    c = mix3(c, [70, 18, 16], (1 - rib) * 0.35);
    const wear = sstep(0.56, 0.72, fbm(x, y, 5, 8, 4, 53));
    c = mix3(c, [130, 70, 58], wear * 0.6);
    const edge = sstep(0.8, 1.0, y) * 0.5 + sstep(0.12, 0.0, y) * 0.5;
    c = mix3(c, [34, 28, 26], edge * 0.7 + fbm(x, y, 5, 5, 3, 61) * 0.18);
    const g = (hash(px, py, 9) - 0.5) * 14;
    return [c[0] + g, c[1] + g, c[2] + g];
  });

  // worn, bright steel (face, strike band)
  paintRegion(d, REG.worn, (x, y, px, py) => {
    const n = fbm(x, y, 2, 40, 3, 83);
    let c = mix3([104, 105, 110], [160, 161, 164], n);
    const dark = sstep(0.55, 0.75, fbm(x, y, 5, 5, 3, 97));
    c = mix3(c, [86, 66, 52], dark * 0.45);
    const g = (hash(px, py, 4) - 0.5) * 12;
    return [c[0] + g, c[1] + g, c[2] + g];
  });

  ctx.putImageData(img, 0, 0);

  // scratches
  let seed = 12345;
  const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  ctx.lineWidth = 1;
  for (const reg of [REG.steel, REG.worn]) {
    for (let i = 0; i < 90; i++) {
      const x = reg.x + r() * reg.w, y = reg.y + r() * reg.h;
      const a = (r() - 0.5) * 0.6 + (r() < 0.3 ? Math.PI / 2 : 0);
      const l = 10 + r() * 50;
      ctx.strokeStyle = r() < 0.7 ? "rgba(200,200,205,0.28)" : "rgba(20,16,14,0.3)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(Math.min(reg.x + reg.w - 1, x + Math.cos(a) * l), Math.min(reg.y + reg.h - 1, y + Math.sin(a) * l));
      ctx.stroke();
    }
  }
  // cracks in the grip
  ctx.strokeStyle = "rgba(24,10,8,0.55)";
  for (let i = 0; i < 26; i++) {
    let x = REG.grip.x + r() * REG.grip.w, y = REG.grip.y + 6 + r() * (REG.grip.h - 12);
    ctx.beginPath(); ctx.moveTo(x, y);
    const l = 8 + r() * 24;
    ctx.lineTo(Math.min(REG.grip.x + REG.grip.w - 1, x + l), y + (r() - 0.5) * 8);
    ctx.stroke();
  }
  // nicks and splinters in the wood
  ctx.strokeStyle = "rgba(40,26,16,0.5)";
  for (let i = 0; i < 20; i++) {
    const x = REG.wood.x + r() * REG.wood.w, y = REG.wood.y + 10 + r() * (REG.wood.h - 20);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 6, y + 10 + r() * 40); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  return tex;
}

// ---------- loft geometry ----------
function regionUV(reg, u, t) {
  const insetX = 2, insetY = 4;
  const px = reg.x + insetX + u * (reg.w - 2 * insetX);
  const py = reg.y + insetY + t * (reg.h - 2 * insetY);
  return [px / W, 1 - py / W];
}
function capUV(reg, dx, dy, scale) {
  const px = reg.x + reg.w / 2 + (dx / scale) * 190;
  const py = reg.y + reg.h / 2 + (dy / scale) * 190;
  return [px / W, 1 - py / W];
}

function superPoint(k, N, p) {
  const th = (k / N) * Math.PI * 2;
  const c = Math.cos(th), s = Math.sin(th);
  const e = 2 / p;
  return [Math.sign(c) * Math.pow(Math.abs(c), e), Math.sign(s) * Math.pow(Math.abs(s), e)];
}

// rings: [{c:Vector3, e1, e2, a, b, p, crease}]
function loft(rings, N, opts) {
  const reg = REG[opts.region];
  const pts = rings.map((r) => {
    const row = [];
    for (let k = 0; k < N; k++) {
      const [sx, sy] = superPoint(k, N, r.p || 2);
      row.push(r.c.clone().addScaledVector(r.e1, sx * r.a).addScaledVector(r.e2, sy * r.b));
    }
    return row;
  });
  // arc length along ring centres
  const sArr = [0];
  for (let i = 1; i < rings.length; i++) sArr.push(sArr[i - 1] + rings[i].c.distanceTo(rings[i - 1].c));
  const L = sArr[sArr.length - 1] || 1;

  const bands = rings.length - 1;
  // quad normals per band
  const Qn = [];
  let outward = 0;
  for (let b = 0; b < bands; b++) {
    const row = [];
    for (let k = 0; k < N; k++) {
      const k1 = (k + 1) % N;
      const p00 = pts[b][k], p01 = pts[b][k1], p10 = pts[b + 1][k], p11 = pts[b + 1][k1];
      const n1 = new THREE.Vector3().subVectors(p10, p00).cross(new THREE.Vector3().subVectors(p11, p00));
      const n2 = new THREE.Vector3().subVectors(p11, p00).cross(new THREE.Vector3().subVectors(p01, p00));
      const n = n1.add(n2);
      row.push(n);
      outward += n.dot(new THREE.Vector3().subVectors(p00, rings[b].c));
    }
    Qn.push(row);
  }
  const flip = outward < 0 ? -1 : 1;

  const pos = [], nor = [], uv = [], idx = [];
  const vStart = (b) => b * 2 * (N + 1);
  for (let b = 0; b < bands; b++) {
    for (let side = 0; side < 2; side++) {
      const r = b + side;
      const set = [];
      if (side === 0) { set.push(b); if (!rings[r].crease && b - 1 >= 0) set.push(b - 1); }
      else { set.push(b); if (!rings[r].crease && b + 1 < bands) set.push(b + 1); }
      for (let k = 0; k <= N; k++) {
        const kk = k % N;
        const p = pts[r][kk];
        const n = new THREE.Vector3();
        for (const bb of set) { n.add(Qn[bb][kk]); n.add(Qn[bb][(kk + N - 1) % N]); }
        n.normalize().multiplyScalar(flip);
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        const [U, V] = regionUV(reg, k / N, sArr[r] / L);
        uv.push(U, V);
      }
    }
    const base = vStart(b);
    for (let k = 0; k < N; k++) {
      const a = base + k, a1 = base + k + 1, c = base + (N + 1) + k, c1 = base + (N + 1) + k + 1;
      if (flip > 0) { idx.push(a, c, c1, a, c1, a1); } else { idx.push(a, c1, c, a, a1, c1); }
    }
  }
  // caps
  const addCap = (ri, dir, regName, scale) => {
    const r = rings[ri];
    const creg = REG[regName || opts.region];
    const base = pos.length / 3;
    const nrm = dir.clone();
    pos.push(r.c.x, r.c.y, r.c.z); nor.push(nrm.x, nrm.y, nrm.z);
    let [U, V] = capUV(creg, 0, 0, scale); uv.push(U, V);
    for (let k = 0; k < N; k++) {
      const p = pts[ri][k];
      pos.push(p.x, p.y, p.z); nor.push(nrm.x, nrm.y, nrm.z);
      const rel = new THREE.Vector3().subVectors(p, r.c);
      [U, V] = capUV(creg, rel.dot(r.e1), rel.dot(r.e2), scale);
      uv.push(U, V);
    }
    for (let k = 0; k < N; k++) {
      const k1 = (k + 1) % N;
      const pa = pts[ri][k], pb = pts[ri][k1];
      const n = new THREE.Vector3().subVectors(pa, r.c).cross(new THREE.Vector3().subVectors(pb, r.c));
      if (n.dot(nrm) >= 0) idx.push(base, base + 1 + k, base + 1 + k1);
      else idx.push(base, base + 1 + k1, base + 1 + k);
    }
  };
  const tStart = new THREE.Vector3().subVectors(rings[0].c, rings[1].c).normalize();
  const tEnd = new THREE.Vector3().subVectors(rings[rings.length - 1].c, rings[rings.length - 2].c).normalize();
  if (opts.capStart) addCap(0, tStart, opts.capRegion, opts.capScale || 0.016);
  if (opts.capEnd) addCap(rings.length - 1, tEnd, opts.capRegion, opts.capScale || 0.016);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------- the hammer ----------
export default function make() {
  const tex = makeTexture();
  const steelMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.5, roughness: 0.55 });
  const softMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.0, roughness: 0.78 });

  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const xh = 0.15;   // head centre along the handle
  const S = 1.1;     // head scale
  const yc = 0.0165 * S; // head centre height (rests on the ground)
  const N = 14;

  // --- head rings along -Z ---
  const hr = (z, hx, hy, p = 2.4, crease = false) => ({
    c: new THREE.Vector3(xh, yc, z), e1: X, e2: Y, a: hx * S, b: hy * S, p, crease,
  });
  // striking face with a chamfered rim
  const faceRings = [
    hr(0.0525, 0.0118, 0.0118, 2, true),
    hr(0.0500, 0.0142, 0.0142, 2, true),
    hr(0.0470, 0.0150, 0.0150, 2, true),
  ];
  const faceGeo = loft(faceRings, N, { region: "worn", capStart: true, capRegion: "worn", capScale: 0.016 });

  const headRings = [
    hr(0.0470, 0.0150, 0.0150, 2, true),
    hr(0.0400, 0.0148, 0.0148, 2),
    hr(0.0320, 0.0124, 0.0126, 2),   // waist of the neck
    hr(0.0250, 0.0150, 0.0160, 2.6), // swells into the cheeks
    hr(0.0200, 0.0160, 0.0166, 3.0),
    hr(-0.0100, 0.0160, 0.0166, 3.0),
    hr(-0.0125, 0.0156, 0.0164, 3.0, true),
  ];
  const headGeo = loft(headRings, N, { region: "steel", capEnd: true, capRegion: "steel", capScale: 0.02 });

  // --- claw tines, one above and one below the middle ---
  const clawSec = [
    // z, c(x offset), hx, cy, hy
    [-0.0100, 0.0000, 0.0155, 0.0085, 0.0085],
    [-0.0250, -0.0015, 0.0146, 0.0105, 0.0066],
    [-0.0410, -0.0060, 0.0118, 0.0115, 0.0054],
    [-0.0570, -0.0140, 0.0088, 0.0122, 0.0047],
    [-0.0720, -0.0260, 0.0060, 0.0127, 0.0042],
    [-0.0850, -0.0390, 0.0034, 0.0130, 0.0038],
  ];
  const clawGeos = [];
  for (const s of [1, -1]) {
    // the upper tine is snapped off short
    const secs = s > 0 ? clawSec.slice(0, 5) : clawSec;
    const centres = secs.map((q) => new THREE.Vector3(xh + q[1], yc + s * q[3] * S, q[0]));
    const rings = secs.map((q, i) => {
      const t = new THREE.Vector3().subVectors(centres[Math.min(i + 1, centres.length - 1)], centres[Math.max(i - 1, 0)]);
      t.y = 0; t.normalize();
      const e1 = new THREE.Vector3().crossVectors(Y, t).normalize();
      return { c: centres[i], e1, e2: Y, a: q[2] * S, b: q[4] * S, p: 2.8, crease: false };
    });
    clawGeos.push(loft(rings, 10, { region: "steel", capStart: false, capEnd: true, capRegion: "worn", capScale: 0.012 }));
  }

  // --- handle (wood) ---
  const zc = 0.0055; // handle runs through the eye
  const hd = (x, hz, hy, y, p = 2.2, crease = false) => ({
    c: new THREE.Vector3(x, y, zc), e1: Z, e2: Y, a: hz, b: hy, p, crease,
  });
  const woodRings = [
    hd(-0.0600, 0.0140, 0.0102, 0.0125),
    hd(-0.0100, 0.0139, 0.0100, 0.0135),
    hd(0.0500, 0.0141, 0.0102, 0.0150),
    hd(0.1000, 0.0150, 0.0114, 0.0166),
    hd(0.1340, 0.0154, 0.0134, 0.0182),
    hd(xh + 0.0198, 0.0150, 0.0134, 0.0182),
  ];
  const woodGeo = loft(woodRings, N, { region: "wood", capEnd: true, capRegion: "wood", capScale: 0.02 });

  // --- rubber grip with a flared butt end ---
  const gripRings = [
    hd(-0.1700, 0.0170, 0.0118, 0.0123, 2.4, true),
    hd(-0.1665, 0.0184, 0.0126, 0.0131, 2.4),
    hd(-0.1500, 0.0156, 0.0112, 0.0117),
    hd(-0.1000, 0.0146, 0.0104, 0.0109),
    hd(-0.0780, 0.0148, 0.0106, 0.0114),
    hd(-0.0620, 0.0156, 0.0112, 0.0124),
    hd(-0.0540, 0.0158, 0.0114, 0.0128, 2.4, true),
  ];
  const gripGeo = loft(gripRings, N, { region: "grip", capStart: true, capEnd: true, capRegion: "grip", capScale: 0.02 });

  // --- steel wedge in the top of the handle ---
  const wedge = new THREE.BoxGeometry(0.0022, 0.0056, 0.0210);
  wedge.translate(xh + 0.0198, yc, zc);
  {
    const [U, V] = capUV(REG.worn, 0, 0, 0.02);
    const uvs = wedge.attributes.uv;
    for (let i = 0; i < uvs.count; i++) uvs.setXY(i, U, V);
  }

  const steelGeo = mergeGeometries([faceGeo, headGeo, ...clawGeos, wedge].map((g) => (g.index ? g : g)), false);
  const softGeo = mergeGeometries([woodGeo, gripGeo], false);

  const inner = new THREE.Group();
  const steel = new THREE.Mesh(steelGeo, steelMat);
  steel.name = "head";
  const soft = new THREE.Mesh(softGeo, softMat);
  soft.name = "handle";
  inner.add(steel, soft);

  // centre on the origin and put it on the ground
  const box = new THREE.Box3().setFromObject(inner);
  inner.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);

  const group = new THREE.Group();
  group.name = "claw-hammer";
  group.add(inner);
  return group;
}
