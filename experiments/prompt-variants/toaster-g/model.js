import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Two-slice toaster, about 0.30 x 0.19 x 0.17 m (+ a short cord).
// One 512 px atlas drawn in code: front chrome, side chrome, black plastic,
// slot dark, dial face, top plate.

const A = 512;
// atlas rects in canvas pixels (x, y from top-left, w, h)
const R = {
  front: [0, 0, 256, 256],
  side: [256, 0, 256, 256],
  black: [0, 256, 128, 128],
  dark: [128, 256, 128, 128],
  dial: [256, 256, 128, 128],
  top: [0, 384, 256, 128],
};
const mapTo = (r, s, t) => {
  s = Math.min(1, Math.max(0, s));
  t = Math.min(1, Math.max(0, t));
  return [(r[0] + s * r[2]) / A, 1 - (r[1] + (1 - t) * r[3]) / A];
};

function rnd(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function chrome(ctx, r, isFront, rand) {
  const [x, y, w, h] = r;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#e4e7ea");
  g.addColorStop(0.45, "#b9bdc3");
  g.addColorStop(1, "#6f747b");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // soft vertical reflections
  const bands = [[0.08, 0.14, 0.3], [0.2, 0.3, -0.25], [0.45, 0.5, 0.35], [0.62, 0.78, -0.3], [0.9, 0.96, 0.25]];
  for (const [a, b, k] of bands) {
    const gg = ctx.createLinearGradient(x + a * w, 0, x + b * w, 0);
    const c = k > 0 ? "255,255,255" : "30,35,45";
    gg.addColorStop(0, `rgba(${c},0)`);
    gg.addColorStop(0.5, `rgba(${c},${Math.abs(k)})`);
    gg.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = gg;
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
  }
  // brushed lines
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(x + rand() * w, y + rand() * h, 20 + rand() * 90, 1);
  }
  // grime near the bottom edge
  const gr = ctx.createLinearGradient(0, y + h * 0.6, 0, y + h);
  gr.addColorStop(0, "rgba(70,50,30,0)");
  gr.addColorStop(1, "rgba(70,50,30,0.45)");
  ctx.fillStyle = gr;
  ctx.fillRect(x, y + h * 0.6, w, h * 0.4);
  // scratches
  ctx.strokeStyle = "rgba(40,40,45,0.35)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const sx = x + rand() * w, sy = y + rand() * h;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rand() - 0.5) * 50, sy + (rand() - 0.5) * 18);
    ctx.stroke();
  }
  // fingerprint smudges
  for (let i = 0; i < 4; i++) {
    const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
    rg.addColorStop(0, "rgba(80,60,40,0.25)");
    rg.addColorStop(1, "rgba(80,60,40,0)");
    ctx.save(); ctx.translate(x + rand() * w, y + h * (0.2 + rand() * 0.5));
    ctx.fillStyle = rg; ctx.fillRect(-16, -16, 32, 32); ctx.restore();
  }
  if (isFront) {
    // lever track (x = +0.095 m, y 0.05-0.125 m)
    const tx = x + ((0.095 + 0.15) / 0.3) * w;
    const ty0 = y + (1 - 0.125 / 0.19) * h, ty1 = y + (1 - 0.05 / 0.19) * h;
    ctx.fillStyle = "#15151a";
    ctx.fillRect(tx - 4, ty0, 8, ty1 - ty0);
    // dent beside the dial
    const dg = ctx.createRadialGradient(x + 0.7 * w, y + 0.6 * h, 2, x + 0.7 * w, y + 0.6 * h, 18);
    dg.addColorStop(0, "rgba(40,40,50,0.5)");
    dg.addColorStop(0.7, "rgba(255,255,255,0.25)");
    dg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = dg;
    ctx.fillRect(x + 0.7 * w - 20, y + 0.6 * h - 20, 40, 40);
    // invented badge
    ctx.fillStyle = "#2a2a30";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CRISPO 2", x + 0.5 * w, y + 0.62 * h);
    ctx.fillStyle = "#a02020";
    ctx.fillRect(x + 0.37 * w, y + 0.66 * h, 0.26 * w, 2);
  }
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = A;
  const ctx = c.getContext("2d");
  const rand = rnd(7);
  ctx.fillStyle = "#222"; ctx.fillRect(0, 0, A, A);
  chrome(ctx, R.front, true, rand);
  chrome(ctx, R.side, false, rand);
  // black plastic with speckle and wear
  let [x, y, w, h] = R.black;
  ctx.fillStyle = "#1c1c1f"; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.25)";
    ctx.fillRect(x + rand() * w, y + rand() * h, 2, 2);
  }
  // slot dark
  [x, y, w, h] = R.dark;
  ctx.fillStyle = "#050506"; ctx.fillRect(x, y, w, h);
  // dial face: ring, ticks, pointer
  [x, y, w, h] = R.dial;
  ctx.fillStyle = "#26262a"; ctx.fillRect(x, y, w, h);
  const cx = x + w / 2, cy = y + h / 2;
  ctx.fillStyle = "#c9c9cc";
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a3a40";
  ctx.beginPath(); ctx.arc(cx, cy, 36, 0, 7); ctx.fill();
  ctx.strokeStyle = "#111"; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = -2.4 + i * 0.96;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.lineTo(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50);
    ctx.stroke();
  }
  ctx.strokeStyle = "#e8e8ea"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 22, cy - 20); ctx.stroke();
  // top plate: black, scorch around slots, crumbs
  [x, y, w, h] = R.top;
  ctx.fillStyle = "#1a1a1d"; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.3)";
    ctx.fillRect(x + rand() * w, y + rand() * h, 2, 2);
  }
  for (const zc of [0.5 - 0.03 / 0.14, 0.5 + 0.03 / 0.14]) {
    const sy = y + zc * h;
    const sg = ctx.createLinearGradient(0, sy - 18, 0, sy + 18);
    sg.addColorStop(0, "rgba(110,70,30,0)");
    sg.addColorStop(0.5, "rgba(110,70,30,0.5)");
    sg.addColorStop(1, "rgba(110,70,30,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(x + 0.1 * w, sy - 18, 0.8 * w, 36);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function setUV(geo, fn) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [u, v] = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

function prep(geo) {
  if (geo.index) geo = geo.toNonIndexed();
  if (geo.attributes.uv) geo.deleteAttribute("uv");
  geo.computeVertexNormals();
  return geo;
}

// drop triangles facing a direction (hidden faces)
function dropFacing(geo, axis, sign) {
  const p = geo.attributes.position;
  const keep = [];
  for (let i = 0; i < p.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(p, i);
    const b = new THREE.Vector3().fromBufferAttribute(p, i + 1);
    const c = new THREE.Vector3().fromBufferAttribute(p, i + 2);
    const nrm = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    if (nrm[axis] * sign > 0.5) continue;
    keep.push(a, b, c);
  }
  const g = new THREE.BufferGeometry().setFromPoints(keep);
  g.computeVertexNormals();
  return g;
}

function box(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y, z);
  return prep(g);
}

function oct(hw, hd, c) {
  return [[-hw + c, -hd], [hw - c, -hd], [hw, -hd + c], [hw, hd - c], [hw - c, hd], [-hw + c, hd], [-hw, hd - c], [-hw, -hd + c]];
}

function loft(rings) {
  const pos = [];
  for (let r = 0; r < rings.length - 1; r++) {
    const lo = oct(rings[r].hw, rings[r].hd, rings[r].c), hi = oct(rings[r + 1].hw, rings[r + 1].hd, rings[r + 1].c);
    const y0 = rings[r].y, y1 = rings[r + 1].y;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const A0 = [lo[i][0], y0, lo[i][1]], A1 = [lo[j][0], y0, lo[j][1]];
      const B0 = [hi[i][0], y1, hi[i][1]], B1 = [hi[j][0], y1, hi[j][1]];
      const quad = [[A0, A1, B1], [A0, B1, B0]];
      for (const t of quad) {
        const [a, b, c] = t.map((q) => new THREE.Vector3(...q));
        const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        const mx = (a.x + b.x + c.x) / 3, mz = (a.z + b.z + c.z) / 3;
        if (n.x * mx + n.z * mz < 0) t.reverse();
        for (const q of t) pos.push(...q);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = makeTexture();
  const HW = 0.15, HD = 0.085, TOP = 0.17;

  // --- chrome body: three octagon rings, no top (plate covers it), no bottom ---
  const body = loft([
    { y: 0.02, hw: HW, hd: HD, c: 0.025 },
    { y: 0.13, hw: HW, hd: HD, c: 0.025 },
    { y: TOP, hw: 0.135, hd: 0.07, c: 0.02 },
  ]);
  setUV(body, (x, y, z, nx, ny, nz) => {
    if (nz > 0.5) return mapTo(R.front, (x + HW) / (2 * HW), y / 0.19);
    return mapTo(R.side, (z + HD) / (2 * HD) * (nz < -0.5 ? 1 : 1), y / 0.19);
  });

  // --- black parts ---
  const plastic = [];
  // top plate with two slots
  const shape = new THREE.Shape(oct(0.135, 0.07, 0.02).map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const zc of [-0.03, 0.03]) {
    const hx = 0.105, hz = 0.011;
    const hole = new THREE.Path();
    hole.moveTo(-hx, -zc - hz); hole.lineTo(hx, -zc - hz); hole.lineTo(hx, -zc + hz); hole.lineTo(-hx, -zc + hz); hole.lineTo(-hx, -zc - hz);
    shape.holes.push(hole);
  }
  let plate = new THREE.ShapeGeometry(shape);
  plate.rotateX(-Math.PI / 2);
  plate.translate(0, TOP, 0);
  plate = prep(plate);
  if (plate.attributes.normal.getY(0) < 0) {
    const p = plate.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const ax = p.getX(i + 1), ay = p.getY(i + 1), az = p.getZ(i + 1);
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, ax, ay, az);
    }
    plate.computeVertexNormals();
  }
  setUV(plate, (x, y, z) => mapTo(R.top, (x + 0.135) / 0.27, (z + 0.07) / 0.14));
  plastic.push(plate);

  // dark floor seen through the slots
  const floor = new THREE.BufferGeometry();
  floor.setAttribute("position", new THREE.Float32BufferAttribute([
    -0.125, 0.162, -0.068, -0.125, 0.162, 0.068, 0.125, 0.162, 0.068,
    -0.125, 0.162, -0.068, 0.125, 0.162, 0.068, 0.125, 0.162, -0.068], 3));
  floor.computeVertexNormals();
  setUV(floor, () => mapTo(R.dark, 0.5, 0.5));

  // plinth (no bottom)
  let plinth = dropFacing(box(0.28, 0.02, 0.16, 0, 0.01, 0), "y", -1);
  setUV(plinth, (x, y, z) => mapTo(R.black, (x + 0.14) / 0.28, y / 0.02));
  plastic.push(plinth);

  // lever: stem + handle, slightly crooked
  const stem = box(0.01, 0.012, 0.012, 0, 0, 0.006);
  const handle = box(0.034, 0.014, 0.022, 0, 0, 0.022);
  const lever = mergeGeometries([stem, handle]);
  lever.rotateZ(0.07);
  lever.translate(0.095, 0.112, HD);
  setUV(lever, (x, y, z) => mapTo(R.black, x * 12, y * 12));
  plastic.push(lever);

  // cancel button, small
  const btn = box(0.022, 0.012, 0.01, 0.095, 0.035, HD + 0.005);
  setUV(btn, (x, y) => mapTo(R.black, x * 9, y * 9));
  plastic.push(btn);

  // browning dial: 10 sides, back cap dropped
  let dial = new THREE.CylinderGeometry(0.022, 0.022, 0.016, 10);
  dial.rotateX(Math.PI / 2);
  dial.translate(-0.085, 0.085, HD + 0.008);
  dial = dropFacing(prep(dial), "z", -1);
  setUV(dial, (x, y, z, nx, ny, nz) =>
    nz > 0.5 ? mapTo(R.dial, (x + 0.085) / 0.044 + 0.5, (y - 0.085) / 0.044 + 0.5) : mapTo(R.black, x * 20, y * 20));
  plastic.push(dial);

  // cord: out of the back, then down to the floor
  const c1 = box(0.012, 0.012, 0.07, 0.08, 0.04, -HD - 0.035 + 0.005);
  const c2 = box(0.012, 0.046, 0.012, 0.08, 0.023, -HD - 0.065);
  for (const g of [c1, c2]) setUV(g, (x, y) => mapTo(R.black, x * 9, y * 9));
  plastic.push(c1, c2);

  const mChrome = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.35 });
  const mPlastic = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.05, roughness: 0.55 });

  const mFloor = new THREE.MeshStandardMaterial({ map: tex, metalness: 0, roughness: 1, envMapIntensity: 0 });
  const group = new THREE.Group();
  group.name = "toaster";
  group.add(new THREE.Mesh(body, mChrome));
  group.add(new THREE.Mesh(mergeGeometries(plastic.map((g) => (g.index ? g.toNonIndexed() : g))), mPlastic));
  group.add(new THREE.Mesh(floor, mFloor));
  return group;
}
