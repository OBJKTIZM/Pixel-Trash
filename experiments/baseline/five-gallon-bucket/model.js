import * as THREE from "three";

// Five-gallon bucket, baseline: closed pail, lid with a raised panel, five tear tabs and a stub, two lugs, wire handle.
const BODY_SEG = 12, BODY_PHASE = Math.PI / 12, BODY_SCALE = [1.01, 1.01]; // flat faces at the sides, as the 14-sided original has
const LID_SEG = 14;
const W = 1024, H = 1024;
const TOP_R = 0.111, FOOT_R = 0.109, DISC_PX = 124; // the two flat ends, painted as discs in the spare patch
const TOP_C = [128, 896], FOOT_C = [896, 896];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// profile points (radius, height), outside going up from the middle of the base
const BODY = [
  [0, 0.004], [0.108, 0.0], [0.115, 0.006], [0.118, 0.020], [0.121, 0.025],
  [0.1385, 0.280],
  [0.1395, 0.283], [0.1445, 0.291], [0.1445, 0.298], [0.1385, 0.304],
  [0.1385, 0.308], [0.1445, 0.316], [0.1445, 0.322], [0.1400, 0.328],
  [0.1400, 0.331], [0.1485, 0.336], [0.1485, 0.352], [0.1440, 0.357],
];
const LID = [
  [0.1525, 0.329], [0.1525, 0.360], [0.1485, 0.366], [0.1380, 0.366],
  [0.1330, 0.358], [0.1200, 0.358], [0.1130, 0.368], [0.1080, 0.370], [0, 0.370],
];

function arc(P) {
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return L;
}
const BL = arc(BODY), LL = arc(LID);
// body occupies canvas rows 0..512 (v 0.5..1), lid rows 512..768 (v 0.25..0.5)
const bodyV = (i) => 0.5 + 0.5 * (BL[i] / BL[BL.length - 1]);
const lidV = (i) => 0.5 - 0.25 * (LL[i] / LL[LL.length - 1]);
function canvasYforHeight(h) { // body height -> canvas row
  for (let i = 1; i < BODY.length; i++) {
    if (h <= BODY[i][1] || i === BODY.length - 1) {
      const t = (h - BODY[i - 1][1]) / (BODY[i][1] - BODY[i - 1][1] || 1);
      const a = BL[i - 1] + t * (BL[i] - BL[i - 1]);
      return 512 * (1 - a / BL[BL.length - 1]);
    }
  }
}

function paintCanvas() {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const R = rng(7);
  const blotch = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col.replace("A", a)); gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  // base: white gone yellow
  g.fillStyle = "#d8d2b8"; g.fillRect(0, 0, W, H);
  // body strip (rows 0..512)
  let gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#e0dcc6"); gr.addColorStop(0.5, "#d9d3b6"); gr.addColorStop(1, "#bdb598");
  g.fillStyle = gr; g.fillRect(0, 0, W, 512);
  // sun-bleached side, dirtier on the back
  for (let i = 0; i < 40; i++) blotch(R() * W, R() * 512, 30 + R() * 90, "rgba(120,100,60,A)", (0.05 + R() * 0.07).toFixed(3));
  for (let i = 0; i < 25; i++) blotch(R() * W, R() * 512, 30 + R() * 70, "rgba(240,238,225,A)", (0.08 + R() * 0.1).toFixed(3));
  // grime in the ring grooves and under the rim
  for (const h of [0.304, 0.328, 0.2845]) {
    const y = canvasYforHeight(h);
    gr = g.createLinearGradient(0, y - 14, 0, y + 14);
    gr.addColorStop(0, "rgba(70,60,40,0)"); gr.addColorStop(0.5, "rgba(70,60,40,0.42)"); gr.addColorStop(1, "rgba(70,60,40,0)");
    g.fillStyle = gr; g.fillRect(0, y - 14, W, 28);
  }
  // ring highlights (worn lighter on the raised bands)
  for (const h of [0.294, 0.319, 0.344]) {
    const y = canvasYforHeight(h);
    g.fillStyle = "rgba(255,252,235,0.16)"; g.fillRect(0, y - 6, W, 12);
  }
  // vertical grime streaks
  for (let i = 0; i < 70; i++) {
    const x = R() * W, y = R() * 300, w = 3 + R() * 10, l = 40 + R() * 160;
    gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(90,78,50,0.0)"); gr.addColorStop(0.3, "rgba(90,78,50,0.14)"); gr.addColorStop(1, "rgba(90,78,50,0)");
    g.fillStyle = gr; g.fillRect(x, y, w, l);
  }
  // dirt along the foot
  const fy = canvasYforHeight(0.03);
  gr = g.createLinearGradient(0, fy - 70, 0, 512);
  gr.addColorStop(0, "rgba(60,50,35,0)"); gr.addColorStop(1, "rgba(60,50,35,0.55)");
  g.fillStyle = gr; g.fillRect(0, fy - 70, W, 512 - fy + 70);
  // scuffs
  for (let i = 0; i < 90; i++) {
    const x = R() * W, y = 150 + R() * 360;
    g.strokeStyle = R() < 0.5 ? "rgba(110,110,105,0.28)" : "rgba(250,248,235,0.3)";
    g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 30, y + (R() - 0.5) * 8); g.stroke();
  }
  // faded printed panel on the front (u = 0.5): invented name, blue gone grey
  const cx = 512, py = canvasYforHeight(0.20);
  g.save();
  g.translate(cx, py);
  g.fillStyle = "rgba(70,100,150,0.5)";
  g.beginPath(); g.arc(-105, 8, 26, 0, 7); g.fill();
  g.fillStyle = "rgba(225,220,200,0.85)";
  g.beginPath(); g.moveTo(-105, -12); g.lineTo(-92, 14); g.lineTo(-118, 14); g.closePath(); g.fill();
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillStyle = "rgba(60,90,140,0.52)";
  g.font = "bold 42px Arial, Helvetica, sans-serif"; g.fillText("NORDVALE", -68, -2);
  g.fillStyle = "rgba(60,90,140,0.42)";
  g.font = "bold 17px Arial, Helvetica, sans-serif"; g.fillText("PAIL CO.  ·  5 GAL  ·  18.9 L", -68, 33);
  g.restore();
  // erase some print (wear)
  for (let i = 0; i < 40; i++) blotch(cx - 140 + R() * 280, py - 25 + R() * 70, 8 + R() * 18, "rgba(216,210,186,A)", (0.35 + R() * 0.3).toFixed(2));

  // dried grey paint run down the right side (u 0.58..0.70)
  const rim = canvasYforHeight(0.30);
  const paint = (x, y, w, h, a) => { g.fillStyle = `rgba(112,116,114,${a})`; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); };
  for (let i = 0; i < 28; i++) paint(640 + R() * 80, rim - 2 + R() * 18, 10 + R() * 16, 6 + R() * 8, 0.8);
  const drips = [[645, 200, 6], [664, 290, 8], [684, 160, 5], [700, 235, 6]];
  for (const [x, len, w] of drips) {
    const y0 = rim + 10;
    g.fillStyle = "rgba(112,116,114,0.88)";
    g.beginPath(); g.moveTo(x - w, y0);
    for (let t = 0; t <= 1; t += 0.1) g.lineTo(x - w * (1 - 0.35 * t) + Math.sin(t * 9 + x) * 1.2, y0 + (len - 10) * t * 0.55 + (len * 0.0));
    g.lineTo(x - w * 0.55, rim + len * 0.8); g.lineTo(x, rim + len + 4);
    g.lineTo(x + w * 0.55, rim + len * 0.8);
    for (let t = 1; t >= 0; t -= 0.1) g.lineTo(x + w * (1 - 0.35 * t) + Math.sin(t * 7 + x) * 1.2, y0 + (len - 10) * t * 0.55);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(112,116,114,0.9)"; g.beginPath(); g.ellipse(x, rim + len + 2, w * 0.7, w * 0.9, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(190,194,192,0.35)"; g.fillRect(x - w * 0.5, y0, w * 0.25, len * 0.7);
  }
  for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(100,104,102,0.7)"; g.beginPath(); g.arc(620 + R() * 120, rim + 30 + R() * 60, 1 + R() * 3, 0, 7); g.fill(); }
  // paint over the whole spot is flat; add a little crazing / dusty grime on it
  for (let i = 0; i < 20; i++) blotch(640 + R() * 80, rim + R() * 160, 12 + R() * 14, "rgba(70,64,48,A)", 0.12);

  // lid strip (rows 512..768): radial from skirt bottom (top row) to centre (bottom row)
  gr = g.createLinearGradient(0, 512, 0, 768);
  gr.addColorStop(0, "#ccc5a8"); gr.addColorStop(0.4, "#e2ddc6"); gr.addColorStop(1, "#d7d1b6");
  g.fillStyle = gr; g.fillRect(0, 512, W, 256);
  for (let i = 0; i < 40; i++) blotch(R() * W, 512 + R() * 256, 20 + R() * 50, R() < 0.5 ? "rgba(110,95,60,A)" : "rgba(245,242,228,A)", (0.07 + R() * 0.08).toFixed(3));
  // grime in the lid's channel and round the skirt
  g.fillStyle = "rgba(70,60,40,0.3)"; g.fillRect(0, 512 + 108, W, 22);
  gr = g.createLinearGradient(0, 512, 0, 560);
  gr.addColorStop(0, "rgba(60,50,35,0.5)"); gr.addColorStop(1, "rgba(60,50,35,0)");
  g.fillStyle = gr; g.fillRect(0, 512, W, 48);
  // spatter of grey paint on the lid, same side
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(112,116,114,0.75)"; g.beginPath(); g.ellipse(650 + R() * 100, 512 + 80 + R() * 110, 2 + R() * 5, 2 + R() * 4, 0, 0, 7); g.fill(); }
  // scuffs on the lid
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = "rgba(90,85,70,0.25)"; g.lineWidth = 1 + R() * 2;
    const x = R() * W, y = 512 + 60 + R() * 190; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + R() * 25, y + (R() - 0.5) * 6); g.stroke();
  }
  // moulded lid ring print on the central panel, faint
  g.fillStyle = "rgba(60,90,140,0.25)"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText("NORDVALE", 512, 512 + 228);

  // plain plastic patch for tabs and lugs (rows 768..1024)
  g.fillStyle = "#cfc8aa"; g.fillRect(0, 768, W, 256);
  for (let i = 0; i < 30; i++) blotch(R() * W, 768 + R() * 256, 20 + R() * 40, "rgba(90,78,50,A)", 0.1);

  // film grain over everything
  const id = g.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (R() - 0.5) * 12; d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(id, 0, 0);

  // lid top: trace the old 14-sided fan, so its print and grime land where they did
  const STEP = (Math.PI * 2) / LID_SEG, APOTHEM = Math.cos(STEP / 2), rowOf = (arc) => 512 + 256 * Math.min(arc / LL[LL.length - 1], 0.999);
  bakeDisc(g, TOP_C, TOP_R, (x, z) => {
    const turn = (Math.atan2(x, z) + Math.PI) / STEP, j = Math.floor(turn), d = (turn - j - 0.5) * STEP;
    const rho = Math.hypot(x, z), eq = (rho * Math.cos(d)) / APOTHEM; // radius of the 14-gon through this point
    if (eq >= 0.108) return [turn / LID_SEG, rowOf(LL[7] - (Math.min(eq - 0.108, 0.005) / 0.005) * (LL[7] - LL[6]))];
    const edge = eq / 0.108, wb = (edge * (Math.tan(d) / Math.tan(STEP / 2) + 1)) / 2;
    return [(j + 1 - (edge - wb)) / LID_SEG, rowOf(LL[7]) + (1 - edge) * (rowOf(LL[8]) - rowOf(LL[7]))];
  });
  bakeDisc(g, FOOT_C, FOOT_R, (x, z) => [Math.atan2(x, z) / (Math.PI * 2) + 0.5, 512 * (1 - Math.min(Math.hypot(x, z), BL[1]) / BL[BL.length - 1]) - 0.5]);
  return cv;
}

function bakeDisc(g, [cx, cy], radius, from) {
  const src = g.getImageData(0, 0, W, H).data, out = g.getImageData(cx - 128, cy - 128, 256, 256);
  for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
    const [u, v] = from(((px + 0.5 - 128) / DISC_PX) * radius, ((py + 0.5 - 128) / DISC_PX) * radius);
    const col = Math.max(0, Math.min(W - 1, Math.floor(u * W))), row = Math.max(0, Math.min(H - 1, Math.floor(v)));
    for (let c = 0; c < 4; c++) out.data[(py * 256 + px) * 4 + c] = src[(row * W + col) * 4 + c];
  }
  g.putImageData(out, cx - 128, cy - 128);
}

const discUV = ([cx, cy], radius) => (x, z) => [(cx + (x / radius) * DISC_PX) / W, 1 - (cy + (z / radius) * DISC_PX) / H];

function builder() {
  const pos = [], nor = [], uv = [], idx = [];
  const vert = (p, n, t) => { pos.push(...p); nor.push(...n); uv.push(...t); return pos.length / 3 - 1; };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };
  return { vert, idx, geometry };
}

// one band per profile step: smooth round the pail, hard at each fold, like the original
function bands(b, P, V, seg, phase, [sx, sz]) {
  for (let i = 0; i < P.length - 1; i++) {
    const [r0, y0] = P[i], [r1, y1] = P[i + 1];
    const len = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / len, ny = -(r1 - r0) / len;
    const ring = [];
    for (let j = 0; j <= seg; j++) {
      const th = (j / seg - 0.5) * Math.PI * 2 + phase, s = Math.sin(th), c = Math.cos(th), u = th / (Math.PI * 2) + 0.5;
      const n = [nr * s, ny, nr * c];
      ring.push([b.vert([r0 * sx * s, y0, r0 * sz * c], n, [u, V[i]]), b.vert([r1 * sx * s, y1, r1 * sz * c], n, [u, V[i + 1]])]);
    }
    for (let j = 0; j < seg; j++) {
      const [a, c] = ring[j], [bb, d] = ring[j + 1];
      b.idx.push(a, bb, d, a, d, c);
    }
  }
}

// a flat round end as one polygon, n - 2 triangles
function cap(b, r, y, seg, phase, [sx, sz], up, uvAt) {
  const ids = [];
  for (let j = 0; j < seg; j++) {
    const th = (j / seg - 0.5) * Math.PI * 2 + phase, x = r * sx * Math.sin(th), z = r * sz * Math.cos(th);
    ids.push(b.vert([x, y, z], [0, up, 0], uvAt(x, z)));
  }
  // zigzag across, so no long thin fan
  let lo = 0, hi = seg - 1, turn = true;
  while (hi - lo > 1) {
    const t = turn ? [lo, lo + 1, hi] : [lo, hi - 1, hi];
    if (up > 0) b.idx.push(ids[t[0]], ids[t[1]], ids[t[2]]); else b.idx.push(ids[t[0]], ids[t[2]], ids[t[1]]);
    if (turn) lo++; else hi--;
    turn = !turn;
  }
}

// a small convex solid with flat faces, each turned to face outward
function solid(points, faces) {
  const mid = points.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(points.length);
  const b = builder();
  for (const f of faces) {
    const q = f.map((i) => points[i]);
    const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
    if (n.dot(q[0].clone().sub(mid)) < 0) { q.reverse(); n.negate(); }
    const ids = q.map((p) => b.vert(p.toArray(), n.toArray(), [0.5, 0.12]));
    for (let k = 1; k < ids.length - 1; k++) b.idx.push(ids[0], ids[k], ids[k + 1]);
  }
  return b.geometry();
}

function wallR(y) {
  if (y >= 0.28) return 0.1445;
  return 0.121 + (0.1385 - 0.121) * (Math.max(y, 0.025) - 0.025) / 0.255;
}

// three-sided wire with the side against the pail left out; drawn from both faces
function handleGeometry(segments, R) {
  const pts = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1;
    const th = t * Math.PI / 2;
    const y = 0.290 - 0.150 * (1 - t * t);
    const r = i === 0 || i === N ? 0.1545 : wallR(y) + 0.0055 + 0.003 * Math.max(0, Math.abs(t) - 0.6);
    pts.push(new THREE.Vector3(r * Math.sin(th), y, r * Math.cos(th)));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  // joints where it turns most
  const M = 400, cost = [0];
  for (let i = 1; i <= M; i++) cost.push(cost[i - 1] + curve.getTangent((i - 1) / M).angleTo(curve.getTangent(i / M)) + 1.5 / M);
  const at = [0];
  for (let k = 1, i = 0; k < segments; k++) {
    while (cost[i] < (cost[M] * k) / segments) i++;
    at.push(i / M);
  }
  at.push(1);
  const b = builder();
  const rings = at.map((u) => {
    const p = curve.getPoint(u), t = curve.getTangent(u);
    const out = new THREE.Vector3(p.x, 0, p.z).normalize();
    out.addScaledVector(t, -out.dot(t)).normalize();
    const side = t.clone().cross(out).normalize();
    const dir = (a) => out.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
    return { p, dir };
  });
  for (const [a0, a1] of [[0, (Math.PI * 2) / 3], [(-Math.PI * 2) / 3, 0]]) {
    const ids = rings.map(({ p, dir }) => [a0, a1].map((a) => {
      const n = dir(a).lerp(dir((a0 + a1) / 2), 0.35).normalize();
      return b.vert(dir(a).multiplyScalar(R).add(p).toArray(), n.toArray(), [0, 0]);
    }));
    for (let i = 0; i < segments; i++) {
      const [a, c] = ids[i], [d, e] = ids[i + 1];
      // wind so the front face looks out
      const va = rings[i].dir(a0).multiplyScalar(R).add(rings[i].p), vc = rings[i].dir(a1).multiplyScalar(R).add(rings[i].p);
      const vd = rings[i + 1].dir(a0).multiplyScalar(R).add(rings[i + 1].p);
      const fn = vc.clone().sub(va).cross(vd.clone().sub(va));
      if (fn.dot(rings[i].dir((a0 + a1) / 2)) > 0) b.idx.push(a, c, d, c, e, d);
      else b.idx.push(a, d, c, c, d, e);
    }
  }
  return b.geometry();
}

export default function make(step) {
  if (step === "under") return null;
  const group = new THREE.Group();
  group.name = "five-gallon bucket";
  const tex = new THREE.CanvasTexture(paintCanvas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.0 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x8e9294, roughness: 0.45, metalness: 0.8, side: THREE.DoubleSide });
  const add = (geo, m, name) => { const mesh = new THREE.Mesh(geo, m); mesh.name = name; group.add(mesh); return mesh; };
  const vAt = (h) => 1 - canvasYforHeight(h) / H;

  // body: foot chamfer, foot, step, wall, two stacking rings
  const P = [
    [FOOT_R, 0.0], [0.1158, 0.0065], [0.118, 0.020], [0.121, 0.025], [0.1385, 0.282],
    [0.1448, 0.295], [0.1385, 0.306], [0.1448, 0.319], [0.1392, 0.331],
  ];
  const body = builder();
  cap(body, FOOT_R, 0.0, BODY_SEG, BODY_PHASE, BODY_SCALE, -1, discUV(FOOT_C, FOOT_R * BODY_SCALE[1]));
  bands(body, P, P.map(([, y]) => vAt(y)), BODY_SEG, BODY_PHASE, BODY_SCALE);
  add(body.geometry(), mat, "body");

  // lid: skirt, rounded edge, rim, channel, raised panel; closed underneath
  const Q = [[0.1525, 0.329], [0.1525, 0.360], [0.1485, 0.366], [0.1380, 0.366], [0.1330, 0.358], [0.1200, 0.358], [TOP_R, 0.370]];
  const arcs = [LL[0], LL[1], LL[2], LL[3], LL[4], LL[5], (LL[6] + LL[7]) / 2];
  const lid = builder();
  bands(lid, Q, arcs.map((a) => 0.5 - 0.25 * (a / LL[LL.length - 1])), LID_SEG, 0, [1, 1]);
  cap(lid, TOP_R, 0.370, LID_SEG, 0, [1, 1], 1, discUV(TOP_C, TOP_R));
  cap(lid, 0.1525, 0.329, LID_SEG, 0, [1, 1], -1, () => [0.3, 0.4925]);
  add(lid.geometry(), mat, "lid");

  // tear tabs: wedges, thick at the free end, running into the lid
  for (let k = 0; k < 6; k++) {
    const th = (k / 6) * Math.PI * 2 + 0.2;
    const stub = k === 1;
    const w = (stub ? 0.010 : 0.030) / 2, rIn = 0.140, rOut = stub ? 0.1538 : 0.1665, yc = stub ? 0.340 : 0.345;
    const at = (x, y, r) => new THREE.Vector3(x * Math.cos(th) + r * Math.sin(th), y, -x * Math.sin(th) + r * Math.cos(th));
    const p = [at(-w, yc + 0.002, rIn), at(w, yc + 0.002, rIn), at(w, yc + 0.002, rOut), at(-w, yc + 0.002, rOut), at(-w, yc - 0.002, rOut), at(w, yc - 0.002, rOut)];
    add(solid(p, [[0, 1, 2, 3], [3, 2, 5, 4], [4, 5, 1, 0], [0, 3, 4], [1, 5, 2]]), mat, stub ? "tab stub" : "tear tab");
  }
  // lugs, reaching into the wall
  for (const sgn of [-1, 1]) {
    const p = [];
    for (const x of [0.135, 0.1615]) for (const y of [0.278, 0.302]) for (const z of [-0.012, 0.012]) p.push(new THREE.Vector3(sgn * x, y, z));
    add(solid(p, [[4, 5, 7, 6], [2, 3, 7, 6], [0, 1, 5, 4], [1, 3, 7, 5], [0, 2, 6, 4]]), mat, "lug");
  }
  add(handleGeometry(12, 0.0026), wireMat, "handle");
  return group;
}
