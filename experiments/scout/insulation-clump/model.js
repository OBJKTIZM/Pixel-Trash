import * as THREE from "three";

// A torn piece of glass fibre batt: a thick soft rectangle of three level layers,
// open along the front (+Z) with the top layer curling back, a fringe of fine
// cutout wisps on the torn lips, and a flat flap of kraft paper out from below.
// Built in millimetres, returned in metres.

const TEX = 512;
const CUT = 40; // alpha of cut texels: kept above 0 so a canvas keeps their colour

function rand(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// value noise in 3D, 0..1
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.29 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.14;
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

// ---------- shape ----------

// x, height scale, depth shift of the torn lips, how far the top layer curls back
const STATIONS = [
  [-190, 0.99, -6, 0.0],
  [-172, 1.0, 0, 0.05],
  [-100, 1.04, 5, 0.65],
  [-12, 0.98, -7, 1.0],
  [80, 0.9, 4, 0.5],
  [164, 0.74, -2, 0.0],
  [188, 0.69, -9, 0.0],
];

// profile round the batt: z, y, shade (0 = deep in a split), z and y when curled
const PROFILE = [
  [-120, 0, 1.0],            // 0 back foot
  [0, 0, 1.0],               // 1 belly
  [118, 3, 0.7],             // 2 front foot, the paper comes out here
  [135, 9, 1.0],             // 3 bottom layer
  [142, 20, 1.0],            // 4   its lip
  [129, 30, 0.6],            // 5
  [88, 35, 0.0],             // 6 first split
  [123, 40, 0.6],            // 7 middle layer
  [136, 54, 1.0],            // 8   its lip
  [124, 65, 0.6],            // 9
  [82, 70, 0.0, 30, 70],     // 10 second split
  [117, 76, 0.65, 72, 90],   // 11 top layer
  [129, 90, 1.0, 84, 122],   // 12  its lip
  [111, 103, 1.0, 54, 137],  // 13
  [56, 109, 1.0, 16, 114],   // 14 crown
  [-45, 108, 1.0],           // 15
  [-119, 103, 1.0],          // 16 back, rounded and puffy
  [-139, 80, 1.0],           // 17
  [-138, 30, 1.0],           // 18
  [-128, 5, 1.0],            // 19
];
const N = PROFILE.length;
const LIPS = [4, 8, 12];

function buildRings() {
  const r = rand(4127);
  return STATIONS.map(([x, hs, shift, curl], i) => {
    const end = i === 0 || i === STATIONS.length - 1;
    return PROFILE.map(([z0, y0, s, zc, yc], j) => {
      let z = zc === undefined ? z0 : z0 + (zc - z0) * curl;
      let y = (yc === undefined ? y0 : y0 + (yc - y0) * curl) * hs;
      let shade = s;
      const a = r() - 0.5, b = r() - 0.5, c = r() - 0.5;
      if (j > 2) {
        const torn = j < 15;
        z += torn ? shift + b * 14 : b * 10;
        y += c * (torn ? 4 : 9);
      }
      if (end) { // the cut ends draw in, so the edges are round
        y = 52 * hs + (y - 52 * hs) * 0.76;
        if (y0 === 0) y = 9;
        z *= 0.93;
        shade = 1 - (1 - s) * 0.45;
      }
      const px = x + (end || j <= 2 ? 0 : a * 12);
      return { p: new THREE.Vector3(px, y, z), shade };
    });
  });
}

// ---------- mesh ----------

export default function make() {
  const rings = buildRings();
  const K = rings.length;
  const verts = []; // {p, uv:[px,py], shade, n, kind}
  const tris = [];
  const add = (p, u, v, o = {}) => verts.push({ p: p.clone(), uv: [u, v], shade: 1, kind: "wool", ...o }) - 1;

  // skin: u runs round the profile, v along the batt
  const arc = new Array(N + 1).fill(0);
  for (const ring of rings) {
    let s = 0;
    for (let j = 1; j <= N; j++) {
      s += ring[j % N].p.distanceTo(ring[j - 1].p);
      arc[j] += s / K;
    }
  }
  const skin = rings.map((ring, i) => {
    const v = 4 + ((STATIONS[i][0] + 190) / 378) * 340;
    return Array.from({ length: N + 1 }, (_, j) =>
      add(ring[j % N].p, 3 + (arc[j] / arc[N]) * 506, v, { shade: ring[j % N].shade }));
  });
  for (let i = 0; i < K - 1; i++) {
    for (let j = 0; j < N; j++) {
      const a = skin[i][j], b = skin[i + 1][j], c = skin[i + 1][j + 1], d = skin[i][j + 1];
      if (verts[a].p.distanceTo(verts[c].p) <= verts[b].p.distanceTo(verts[d].p)) tris.push([a, b, c], [a, c, d]);
      else tris.push([a, b, d], [b, c, d]);
    }
  }

  // ends
  [[0, -1, 364], [K - 1, 1, 440]].forEach(([i, dir, left]) => {
    const ring = rings[i];
    const idx = ring.map((q) => add(q.p, left + 36 - (q.p.z / 145) * 34 * dir, 500 - (q.p.y / 140) * 88, { shade: q.shade }));
    const contour = ring.map((q) => new THREE.Vector2(q.p.z, q.p.y));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) {
      const A = contour[a], B = contour[b], C = contour[c];
      const cross = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
      // in (z, y), a counter-clockwise triangle faces -X
      tris.push(cross * -dir > 0 ? [idx[a], idx[b], idx[c]] : [idx[a], idx[c], idx[b]]);
    }
  });
  const bodyCount = tris.length;

  // smooth normals, shared by position so seams and rounded edges stay soft
  const key = (p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
  const acc = new Map();
  for (const t of tris) {
    const [a, b, c] = t.map((i) => verts[i].p);
    const fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (let k = 0; k < 3; k++) {
      const p = verts[t[k]].p;
      const e1 = verts[t[(k + 1) % 3]].p.clone().sub(p);
      const e2 = verts[t[(k + 2) % 3]].p.clone().sub(p);
      if (!acc.has(key(p))) acc.set(key(p), new THREE.Vector3());
      acc.get(key(p)).addScaledVector(fn, e1.angleTo(e2));
    }
  }
  for (const v of verts) v.n = acc.get(key(v.p)).clone().normalize();

  // fringe of fine wisps along each torn lip, all cut from one strip of strands
  const rt = rand(977);
  [[4, 0, 1], [8, 1, 0], [12, 0.06, 0.9]].forEach(([j, u0, u1], lip) => {
    const roots = [], ends = [];
    for (let i = 0; i < K; i++) {
      const q = rings[i][j];
      const bodyN = verts[skin[i][j]].n;
      // kept close to level, so the fringe is never seen from its underside
      const dir = new THREE.Vector3(0, Math.max(-0.4, Math.min(0.1, bodyN.y)), Math.max(bodyN.z, 0.6)).normalize();
      const out = q.p.clone().addScaledVector(dir, i === 0 || i === K - 1 ? 13 : 27);
      out.x += (rt() - 0.5) * 10 + (i === 0 ? -6 : i === K - 1 ? 6 : 0);
      out.y += (rt() - 0.5) * 8 - (lip === 2 ? 0 : 3);
      const u = 4 + (u0 + (u1 - u0) * ((STATIONS[i][0] + 190) / 378)) * 504;
      const n = new THREE.Vector3(0, 0.75, 0.66).normalize().lerp(bodyN, 0.25).normalize();
      // the root sits a little inside the lip so no edge shows
      roots.push(add(q.p.clone().addScaledVector(dir, -2), u, 354, { n, kind: "wisp" }));
      ends.push(add(out, u, 398, { n, kind: "wisp" }));
    }
    for (let k = 0; k < K - 1; k++) {
      for (const t of [[roots[k], ends[k], ends[k + 1]], [roots[k], ends[k + 1], roots[k + 1]]]) {
        // wind each triangle to agree with its normals, or the near side lights as the far one
        const [a, b, c] = t.map((i) => verts[i].p);
        const face = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
        tris.push(face.dot(verts[t[0]].n) >= 0 ? t : [t[0], t[2], t[1]]);
      }
    }
  });

  // kraft paper: flat, straight edged, one crease
  const paperStart = tris.length;
  const x0 = rings[1][2].p.x, x1 = rings[5][2].p.x;
  const rows = [[3, 118, 408], [8, 172, 452], [0.6, 224, 508]].map(([y, z, v]) =>
    [[x0, 3], [x1, 357]].map(([x, u]) => add(new THREE.Vector3(x, y, z), u, v, { kind: "paper" })));
  for (let m = 0; m < 2; m++) {
    const [a, b] = rows[m], [d, c] = rows[m + 1];
    const up = new THREE.Vector3().subVectors(verts[d].p, verts[a].p)
      .cross(new THREE.Vector3(1, 0, 0)).normalize();
    for (const i of [a, b, c, d]) verts[i].n = (verts[i].n || new THREE.Vector3()).clone().add(up);
    tris.push([a, d, c], [a, c, b]);
  }
  for (const row of rows) for (const i of row) verts[i].n.normalize();

  const map = paint(verts, tris.filter((t) => verts[t[0]].kind === "wool"), bodyCount);

  // geometry
  const box = new THREE.Box3().setFromPoints(verts.map((v) => v.p));
  const mid = box.getCenter(new THREE.Vector3());
  const pos = [], nor = [], uv = [];
  for (const v of verts) {
    pos.push((v.p.x - mid.x) / 1000, (v.p.y - box.min.y) / 1000, (v.p.z - mid.z) / 1000);
    nor.push(v.n.x, v.n.y, v.n.z);
    uv.push(v.uv[0] / TEX, 1 - v.uv[1] / TEX);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(tris.flat());

  const material = new THREE.MeshStandardMaterial({
    map, roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.4,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.name = "insulation clump";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "insulation clump";
  group.add(mesh);
  return group;
}

// ---------- paint ----------

const PINK = [198, 154, 158];
const PALE = [210, 176, 175];
const ROSE = [182, 134, 143];
const SPLIT = [165, 114, 127];
const DUST = [144, 137, 132];
const TAN = [184, 154, 124];
const TIDE = [160, 128, 98];
const KRAFT = [125, 96, 68];
const INK = [78, 62, 50];

// dust and water, both placed on the model so they cross seams and ends
function age(c, p, n) {
  const { x, y, z } = p;
  const fine = fbm(x / 7, y / 7, z / 7) - 0.5;

  const reach = x + (fbm(x / 48, y / 48, z / 48) - 0.5) * 120 + fine * 40 + z * 0.12;
  const dust = smooth(0, -100, reach) * smooth(0.25, 0.85, n.y) * smooth(40, 80, y);
  c = mix(c, DUST, dust * (0.88 + fine * 0.5));

  const edge = x + (fbm(x / 36, y / 30, z / 36) - 0.5) * 80 + fine * 16 - y * 0.35;
  c = mix(c, TAN, smooth(88, 100, edge) * 0.5);
  const wide = 3 + noise(x / 31 + 7, y / 31, z / 31) * 17;
  const line = smooth(1, 0, Math.abs(edge - 96 - fine * 9) / wide);
  return mix(c, TIDE, line * smooth(0.2, 0.75, noise(x / 24, y / 24 + 5, z / 24)) * 0.8);
}

function wool(p, n, shade) {
  const { x, y, z } = p;
  // only a slight, slow unevenness under the fibres
  let c = mix(PINK, noise(x / 75, y / 40, z / 75) > 0.5 ? PALE : ROSE, Math.abs(noise(x / 75, y / 40, z / 75) - 0.5) * 0.5);
  // short fibres lying along the batt
  const wob = noise(x / 40, y / 40, z / 40) * 9;
  const fibre = noise(x / 17, (y + wob) / 2.6, (z + wob) / 2.6) - 0.5;
  const fuzz = noise(x / 3.5, y / 2.4, z / 2.4) - 0.5;
  c = c.map((v) => v * (1 + fibre * 0.15 + fuzz * 0.11));
  // splits are only a deeper dusty pink, soft at the edges
  const deep = smooth(0, 1, 1 - shade);
  c = mix(c, SPLIT, clamp(deep * (0.9 + fibre * 0.5)));
  // the layers show faintly round the back and ends
  const seam = Math.max(...[36, 71].map((h) => 1 - Math.abs(y + (noise(x / 26, 3, z / 26) - 0.5) * 9 - h * (x > 60 ? 0.84 : 1)) / 5));
  const behind = smooth(70, 10, z) + smooth(150, 182, Math.abs(x));
  c = mix(c, SPLIT, clamp(seam) * clamp(behind) * 0.4);
  return age(c, p, n);
}

function paint(verts, woolTris) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = `rgb(${PINK})`;
  ctx.fillRect(0, 0, TEX, TEX);
  const r = rand(31);

  // bake the wool through the UVs
  const img = ctx.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const done = new Uint8Array(TEX * TEX);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (const t of woolTris) {
    const [A, B, C] = t.map((i) => verts[i]);
    const [ax, ay] = A.uv, [bx, by] = B.uv, [cx, cy] = C.uv;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-6) continue;
    const pad = 1.6;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - pad)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx) + pad));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - pad)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy) + pad));
    const h = [[bx, by, cx, cy], [cx, cy, ax, ay], [ax, ay, bx, by]].map(([px, py, qx, qy]) => Math.abs(den) / (Math.hypot(qx - px, qy - py) || 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const wa = ((by - cy) * (x + 0.5 - cx) + (cx - bx) * (y + 0.5 - cy)) / den;
        const wb = ((cy - ay) * (x + 0.5 - cx) + (ax - cx) * (y + 0.5 - cy)) / den;
        const wc = 1 - wa - wb;
        const out = Math.min(wa * h[0], wb * h[1], wc * h[2]);
        const k = y * TEX + x;
        if (out < -pad) continue;
        const inside = out >= 0;
        if (done[k] === 2 || (!inside && done[k])) continue;
        done[k] = inside ? 2 : 1;
        p.set(0, 0, 0).addScaledVector(A.p, wa).addScaledVector(B.p, wb).addScaledVector(C.p, wc);
        n.set(0, 0, 0).addScaledVector(A.n, wa).addScaledVector(B.n, wb).addScaledVector(C.n, wc).normalize();
        const col = wool(p, n, A.shade * wa + B.shade * wb + C.shade * wc);
        const g = 1 + (r() - 0.5) * 0.09;
        d[k * 4] = col[0] * g;
        d[k * 4 + 1] = col[1] * g;
        d[k * 4 + 2] = col[2] * g;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // single fibres over the skin: along the batt is down the canvas
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, TEX, 350);
  ctx.clip();
  ctx.lineWidth = 1;
  for (let i = 0; i < 4200; i++) {
    const x = r() * TEX, y = r() * 360 - 8, len = 5 + r() * 11, lean = (r() - 0.5) * 6;
    ctx.strokeStyle = r() < 0.6 ? "rgba(232,206,204,0.34)" : "rgba(150,100,110,0.2)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.3 + (r() - 0.5) * 4, y + len / 2, x + lean, y + len);
    ctx.stroke();
  }
  ctx.restore();

  wisps(ctx, r);
  paperFlap(ctx, r);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// rows 354..398: a root at the top, thin strands trailing off it
function wisps(ctx, r) {
  const mask = document.createElement("canvas");
  mask.width = TEX;
  mask.height = 44;
  const m = mask.getContext("2d", { willReadFrequently: true });
  m.strokeStyle = m.fillStyle = "#000";
  m.lineCap = "round";
  m.fillRect(0, 0, TEX, 5);
  for (let x = -6; x < TEX + 6; x += 2.3) {
    const clump = 0.45 + noise(x / 34, 2, 5) * 0.9;
    const len = Math.min(43, (6 + r() * r() * 46) * clump);
    const lean = (r() - 0.5) * 34;
    const bend = (r() - 0.5) * 24;
    // two strokes: a thicker stem and a hair tip
    const mx = x + lean * 0.5 + bend, my = len * 0.55;
    m.lineWidth = 2.1;
    m.beginPath();
    m.moveTo(x, 0);
    m.quadraticCurveTo(x + bend * 0.5, my * 0.5, mx, my);
    m.stroke();
    m.lineWidth = 1.3;
    m.beginPath();
    m.moveTo(mx, my);
    m.lineTo(x + lean, len);
    m.stroke();
  }
  const a = m.getImageData(0, 0, TEX, 44).data;
  const img = ctx.createImageData(TEX, 48);
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < TEX; x++) {
      const k = (y * TEX + x) * 4;
      const t = noise(x / 2.6, y / 9, 17);
      const col = mix(mix(PINK, PALE, clamp(y / 44) * 0.6), ROSE, smooth(0.4, 0.8, t));
      const g = 0.95 + (r() - 0.5) * 0.09;
      img.data[k] = col[0] * g;
      img.data[k + 1] = col[1] * g;
      img.data[k + 2] = col[2] * g;
      img.data[k + 3] = y < 44 && a[k + 3] > 90 ? 255 : CUT;
    }
  }
  ctx.putImageData(img, 0, 354);
}

// rows 404..512, x 0..360: the root edge at the top, the free straight edge below
function paperFlap(ctx, r) {
  const W = 360, top = 404, H = TEX - top;
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let col = KRAFT.map((v) => v * (0.95 + fbm(x / 46, y / 30, 3) * 0.1));
      // one crease: a lit side and a shaded side
      const c = y - 48 - (noise(x / 40, 1, 1) - 0.5) * 3;
      col = col.map((v) => v * (1 + (c < 0 ? 0.14 : -0.13) * Math.exp(-Math.abs(c) / 3.5)));
      // dust from the dry end, water at the low end
      col = mix(col, DUST, smooth(150, 20, x + (fbm(x / 24, y / 24, 9) - 0.5) * 90) * 0.28);
      const edge = x + (fbm(x / 26, y / 26, 4) - 0.5) * 60;
      col = mix(col, [126, 94, 62], smooth(284, 292, edge) * 0.3 + Math.max(0, 1 - Math.abs(edge - 290) / 5) * 0.45);
      const g = 1 + (r() - 0.5) * 0.1 + (noise(x / 2, y / 6, 8) - 0.5) * 0.08;
      const k = (y * W + x) * 4;
      img.data[k] = col[0] * g;
      img.data[k + 1] = col[1] * g;
      img.data[k + 2] = col[2] * g;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, top);

  // a faint printed line: invented marks in words, no real letters
  ctx.strokeStyle = `rgba(${INK},0.62)`;
  ctx.lineWidth = 2;
  ctx.lineCap = "butt";
  const base = top + 86, cap = 12;
  let x = 48;
  for (const letters of [5, 3, 7, 4, 2, 5]) {
    for (let i = 0; i < letters && x < 318; i++) {
      const w = 5 + Math.floor(r() * 3);
      const bars = [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 0.5, 1, 0.5], [0, 1, 1, 1]];
      ctx.beginPath();
      bars.forEach(([ax, ay, bx, by], b) => {
        if (b === 0 || r() < 0.45) {
          ctx.moveTo(x + ax * w, base - cap + ay * cap);
          ctx.lineTo(x + bx * w, base - cap + by * cap);
        }
      });
      ctx.stroke();
      x += w + 3;
    }
    x += 9;
  }
}
