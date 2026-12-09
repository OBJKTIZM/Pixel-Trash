import * as THREE from "three";

// A found nail polish bottle: 15 ml, thick square glass, the polish dried to a
// dark red mass, a crust round the neck under the tall black cap, one drip down the front.
// Metres. Y up, origin under the middle of the base, front +Z.

const N = 12;
const D2R = Math.PI / 180;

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

// ---- the body's rounded square, 12 points, as a ring in x/z --------------------------
const HALF = 0.0175, CR = 0.005;
const CC = HALF - CR * Math.cos(15 * D2R);
const SIGNS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
function phi(k) { return (Math.floor(k / 3) * 90 + 15 + (k % 3) * 30) * D2R; }
function squarePt(k, shrink) {
  const [sx, sz] = SIGNS[Math.floor(k / 3)];
  const c = CC - shrink, p = phi(k);
  return [sx * c + CR * Math.cos(p), sz * c + CR * Math.sin(p)];
}
function bodyRing(shrink, t, rc) {
  const out = [];
  for (let k = 0; k < N; k++) {
    const s = squarePt(k, shrink), p = phi(k);
    out.push([s[0] + (rc * Math.cos(p) - s[0]) * t, s[1] + (rc * Math.sin(p) - s[1]) * t]);
  }
  return out;
}
function circRing(r, jitter, rand) {
  const out = [];
  for (let k = 0; k < N; k++) {
    const p = (k * 30 + 15) * D2R, rr = r * (1 + (jitter ? (rand() - 0.5) * jitter : 0));
    out.push([rr * Math.cos(p), rr * Math.sin(p)]);
  }
  return out;
}

const BODY = [
  { y: 0.0, shrink: 0.0016, t: 0, rc: 0 },
  { y: 0.0016, shrink: 0, t: 0, rc: 0 },
  { y: 0.036, shrink: 0, t: 0, rc: 0 },
  { y: 0.0388, shrink: 0.002, t: 0.4, rc: 0.0115 },
  { y: 0.0412, shrink: 0, t: 1, rc: 0.0105 },
  { y: 0.0425, shrink: 0, t: 1, rc: 0.0095 },
  { y: 0.0455, shrink: 0, t: 1, rc: 0.0095 },
].map((r) => ({ ...r, pts: bodyRing(r.shrink, r.t, r.rc) }));

// perimeter, for the print strip
function perimeter() {
  const p = BODY[2].pts; let L = 0; const arc = [0];
  for (let k = 0; k < N; k++) {
    const a = p[k], b = p[(k + 1) % N];
    L += Math.hypot(b[0] - a[0], b[1] - a[1]);
    arc.push(L);
  }
  return { L, arc };
}
const { L: PERIM, arc: ARC } = perimeter();
const S = 512 / PERIM; // pixels per metre
const H = Math.round(0.0455 * S); // body strip height in px
const U_FRONT = 1 - (ARC[2] + ARC[3]) / 2 / PERIM; // front face's middle, as u (0..1)
const uBody = (j) => 1 - ARC[j] / PERIM; // j 0..12
const vBody = (y) => 1 - (H - y * S) / 512;

const CAP_TOP = 0.075, CAP_BOT = 0.0452;
const CAP_W = Math.round(2 * Math.PI * 0.0103 * S);
const CAP_H = Math.round((CAP_TOP - CAP_BOT) * S);
const CAP_X = 0, CAP_Y = H + 6;
const CR_X = CAP_W + 14, CR_Y = H + 6, CR_W = 512 - CR_X - 4, CR_H = CAP_H;
const uCap = (j) => (CAP_X + (1 - j / N) * CAP_W) / 512;
const vCap = (y) => 1 - (CAP_Y + (CAP_TOP - y) * S) / 512;
const uCrust = (j) => (CR_X + (1 - j / N) * CR_W) / 512;
const vCrust = (y) => 1 - (CR_Y + (0.0475 - y) / 0.0075 * (CR_H * 0.8)) / 512;

// ---- the one texture ----------------------------------------------------------------
function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 512;
  const g = cv.getContext("2d");
  const R = rng(7);
  g.clearRect(0, 0, 512, 512);
  const py = (y) => H - y * S;

  // --- glass body strip (alpha carries the see-through) ---
  g.fillStyle = "rgba(205,232,226,0.2)";
  g.fillRect(0, 0, 512, H);
  // dried polish, shrunk down to a ragged level
  const base = 0.0056, level = 0.0292;
  for (let x = 0; x < 512; x += 2) {
    const lv = level + Math.sin(x * 0.09) * 0.0012 + Math.sin(x * 0.31 + 2) * 0.0007 + (R() - 0.5) * 0.0006;
    const top = py(lv), bot = py(base);
    const grd = g.createLinearGradient(0, top, 0, bot);
    grd.addColorStop(0, "rgba(120,14,40,0.93)");
    grd.addColorStop(0.5, "rgba(88,8,30,0.97)");
    grd.addColorStop(1, "rgba(66,5,24,0.98)");
    g.fillStyle = grd;
    g.fillRect(x, top, 2, bot - top);
  }
  // pale meniscus ring and dry crust at the top of the polish
  g.fillStyle = "rgba(150,40,60,0.7)";
  for (let x = 0; x < 512; x += 2) {
    const lv = level + Math.sin(x * 0.09) * 0.0012 + Math.sin(x * 0.31 + 2) * 0.0007;
    g.fillRect(x, py(lv), 2, 3);
  }
  // cracks in the dried polish
  g.strokeStyle = "rgba(190,90,100,0.35)"; g.lineWidth = 1;
  for (let i = 0; i < 46; i++) {
    let x = R() * 512, y = py(base) - R() * (py(base) - py(level));
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += (R() - 0.5) * 16; y += (R() - 0.5) * 12; g.lineTo(x, y); }
    g.stroke();
  }
  // streaks of dried polish on the glass above its level
  for (let i = 0; i < 38; i++) {
    const x = R() * 512, w = 1 + R() * 3, y0 = py(0.0358), y1 = py(level) + 2 + R() * 6;
    g.fillStyle = `rgba(${90 + R() * 40},${8 + R() * 14},${30 + R() * 14},${0.35 + R() * 0.4})`;
    g.fillRect(x, y0, w, Math.max(10, y1 - y0));
  }
  // the thick glass base
  const bgr = g.createLinearGradient(0, py(base), 0, py(0));
  bgr.addColorStop(0, "rgba(150,206,198,0.7)");
  bgr.addColorStop(1, "rgba(130,184,180,0.82)");
  g.fillStyle = bgr; g.fillRect(0, py(base), 512, py(0) - py(base));
  g.fillStyle = "rgba(235,252,248,0.9)"; g.fillRect(0, py(base) - 1, 512, 2);
  g.fillStyle = "rgba(40,80,76,0.45)"; g.fillRect(0, py(0.0016) - 1, 512, 2);
  // the glass's corner highlights
  for (const j of [1, 4, 7, 10]) {
    const u = uBody(j) * 512;
    g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(u - 2, 0, 3, py(0.0016));
    g.fillStyle = "rgba(20,60,56,0.25)"; g.fillRect(u + 2, 0, 3, py(0.0016));
  }
  // scuffs on the glass
  for (let i = 0; i < 70; i++) {
    const x = R() * 512, y = py(0.0358) + R() * (py(0) - py(0.0358)), a = R() * Math.PI, l = 4 + R() * 18;
    g.strokeStyle = `rgba(255,255,255,${0.12 + R() * 0.25})`;
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }

  // --- the paper label on the front, worn ---
  const lw = Math.round(0.0262 * S), lh = Math.round(0.0165 * S);
  const lx = Math.round(U_FRONT * 512 - lw / 2), ly = Math.round(py(0.0082) - lh);
  const lc = document.createElement("canvas"); lc.width = 512; lc.height = H;
  const l = lc.getContext("2d");
  l.fillStyle = "rgb(228,216,188)"; l.fillRect(lx, ly, lw, lh);
  l.fillStyle = "rgb(60,12,28)"; l.fillRect(lx, ly + lh - 14, lw, 14);
  l.fillStyle = "rgb(214,170,120)"; l.fillRect(lx, ly + lh - 16, lw, 2);
  l.textAlign = "center"; l.textBaseline = "middle";
  l.fillStyle = "rgb(70,24,36)";
  l.font = "bold 10px sans-serif"; l.fillText("LUMA LACQUER", lx + lw / 2, ly + 9);
  l.font = "italic bold 17px serif"; l.fillText("Plum Noir", lx + lw / 2, ly + 28);
  l.font = "8px sans-serif"; l.fillText("No. 14  ·  15 ml / 0.5 fl oz", lx + lw / 2, ly + 43);
  l.fillStyle = "rgb(228,216,188)"; l.font = "bold 8px sans-serif";
  l.fillText("QUICK DRY", lx + lw / 2, ly + lh - 7);
  // stains and wear
  for (let i = 0; i < 16; i++) {
    l.fillStyle = `rgba(${110 + R() * 30},${70 + R() * 20},${40},${0.12 + R() * 0.2})`;
    l.beginPath(); l.arc(lx + R() * lw, ly + R() * lh, 3 + R() * 9, 0, 7); l.fill();
  }
  l.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 26; i++) {
    l.fillStyle = `rgba(0,0,0,${0.5 + R() * 0.5})`;
    const bx = lx + R() * lw, by = ly + R() * lh;
    l.beginPath(); l.ellipse(bx, by, 2 + R() * 7, 1 + R() * 4, R() * 3, 0, 7); l.fill();
  }
  l.fillRect(lx, ly, 14, 5); l.fillRect(lx + lw - 10, ly + lh - 9, 10, 9);
  for (let i = 0; i < 22; i++) {
    l.strokeStyle = "rgba(0,0,0,0.7)"; l.lineWidth = 1;
    const x = lx + R() * lw, y = ly + R() * lh, a = R() * 3;
    l.beginPath(); l.moveTo(x, y); l.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); l.stroke();
  }
  g.drawImage(lc, 0, 0);

  // --- cap: black, fluted, a gold collar, worn ---
  g.fillStyle = "rgb(30,28,32)"; g.fillRect(CAP_X, CAP_Y, CAP_W, CAP_H);
  for (let j = 0; j < N; j++) {
    const x = CAP_X + (j / N) * CAP_W;
    g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(x + 2, CAP_Y, 2, CAP_H);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x, CAP_Y, 1, CAP_H);
  }
  g.fillStyle = "rgb(186,154,84)";
  g.fillRect(CAP_X, CAP_Y + CAP_H - 9, CAP_W, 9);
  g.fillStyle = "rgb(120,98,50)"; g.fillRect(CAP_X, CAP_Y + CAP_H - 9, CAP_W, 1);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(${120 + R() * 80},${116 + R() * 70},${116 + R() * 70},${0.1 + R() * 0.3})`;
    const x = CAP_X + R() * CAP_W, y = CAP_Y + R() * CAP_H;
    g.fillRect(x, y, 1 + R() * 9, 1);
  }
  g.fillStyle = "rgba(96,92,96,0.8)";
  g.beginPath(); g.ellipse(CAP_X + CAP_W * 0.3, CAP_Y + 10, 9, 5, 0.4, 0, 7); g.fill();
  // dried polish smeared up from the collar
  for (let i = 0; i < 24; i++) {
    g.fillStyle = `rgba(${80 + R() * 40},8,${26 + R() * 12},${0.5 + R() * 0.4})`;
    const x = CAP_X + R() * CAP_W;
    g.fillRect(x, CAP_Y + CAP_H - 9 - R() * 12, 1 + R() * 4, 12);
  }

  // --- dried polish crust and drip ---
  g.fillStyle = "rgb(82,9,30)"; g.fillRect(CR_X, CR_Y, CR_W, CR_H);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${60 + R() * 70},${4 + R() * 14},${20 + R() * 20},0.55)`;
    g.beginPath(); g.arc(CR_X + R() * CR_W, CR_Y + R() * CR_H, 2 + R() * 7, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(20,0,6,0.7)"; g.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    let x = CR_X + R() * CR_W, y = CR_Y + R() * CR_H;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 3; s++) { x += (R() - 0.5) * 14; y += (R() - 0.5) * 14; g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 30; i++) {
    g.fillStyle = "rgba(190,90,100,0.35)";
    g.fillRect(CR_X + R() * CR_W, CR_Y + R() * CR_H, 1 + R() * 4, 1 + R() * 2);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers -----------------------------------------------------------------
// rings: [{ y, pts:[[x,z] x12], uvf:(j,y)=>[u,v] }]; lofts them into one surface.
function loft(rings, bottomDisc, topDisc) {
  const pos = [], uv = [], idx = [];
  for (const r of rings) {
    for (let j = 0; j <= N; j++) {
      const p = r.pts[j % N];
      pos.push(p[0], r.y + (p[2] || 0), p[1]);
      uv.push(...r.uvf(j, r.y));
    }
  }
  const W = N + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const addDisc = (ri, up, uvc) => {
    const r = rings[ri];
    let cx = 0, cz = 0;
    for (const p of r.pts) { cx += p[0] / N; cz += p[1] / N; }
    pos.push(cx, r.y, cz); uv.push(...uvc);
    const ci = pos.length / 3 - 1;
    for (let j = 0; j < N; j++) {
      const a = ri * W + j, b = a + 1;
      if (up) idx.push(ci, b, a); else idx.push(ci, a, b);
    }
  };
  if (bottomDisc) addDisc(0, false, bottomDisc);
  if (topDisc) addDisc(rings.length - 1, true, topDisc);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // close the shading seam
  const n = geo.getAttribute("normal");
  for (let i = 0; i < rings.length; i++) {
    const a = i * W, b = i * W + N;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
    const m = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / m, y / m, z / m); n.setXYZ(b, x / m, y / m, z / m);
  }
  return geo;
}

function frontZ(y) { // the body's front face, by height
  for (let i = 0; i < BODY.length - 1; i++) {
    const a = BODY[i], b = BODY[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / (b.y - a.y);
      return a.pts[2][1] + (b.pts[2][1] - a.pts[2][1]) * t;
    }
  }
  return BODY[BODY.length - 1].pts[2][1];
}

export default function make() {
  const tex = makeTexture();
  const group = new THREE.Group();
  group.name = "nail polish bottle";

  // glass body: one transparent surface; the print and polish live in the texture's alpha
  const glassMat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, depthWrite: false, roughness: 0.12, metalness: 0.0,
  });
  const bodyRings = BODY.map((r) => ({
    y: r.y, pts: r.pts, uvf: (j, y) => [uBody(j), vBody(y)],
  }));
  const body = new THREE.Mesh(loft(bodyRings, [U_FRONT, vBody(0.002)], null), glassMat);
  body.name = "glass";
  body.renderOrder = 2;
  group.add(body);

  // the dried crust round the neck, lumpy and oozing out under the cap
  const rc = rng(31);
  const crustSpec = [
    [0.0408, 0.0109, 0.1], [0.0424, 0.0129, 0.22], [0.0444, 0.0125, 0.24], [0.0459, 0.0114, 0.1],
  ];
  const crustRings = crustSpec.map(([y, r, jit]) => {
    const pts = circRing(r, jit * 1.5, rc).map((q) => [q[0], q[1], (rc() - 0.5) * 0.0016]);
    // a fat lump at the front-right, where the drip starts
    if (r > 0.0120) { pts[1] = [pts[1][0] * 1.08, pts[1][1] * 1.08, -0.0006]; pts[2] = [pts[2][0] * 1.06, pts[2][1] * 1.06, -0.0009]; }
    return { y, pts, uvf: (j, yy) => [uCrust(j), vCrust(yy)] };
  });
  const crustMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0 });
  const crust = new THREE.Mesh(loft(crustRings, null, null), crustMat);
  crust.name = "crust";
  group.add(crust);

  // the drip down the front
  const dst = [
    [0.0430, 0.0000, 0.0020, 0.0007],
    [0.0412, 0.0003, 0.0022, 0.0009],
    [0.0388, 0.0005, 0.0019, 0.0009],
    [0.0345, 0.0002, 0.0016, 0.0008],
    [0.0305, 0.0004, 0.0014, 0.0008],
    [0.0282, 0.0004, 0.0025, 0.0014],
    [0.0262, 0.0004, 0.0012, 0.0008],
  ];
  {
    const pos = [], uv = [], idx = [];
    const uvAt = (x, y) => [(CR_X + CR_W / 2 + x * S * 0.8) / 512, 1 - (CR_Y + CR_H / 2 - (y - 0.034) * S * 0.8) / 512];
    for (const [y, xc, hw, th] of dst) {
      const z = frontZ(y);
      pos.push(xc - hw, y, z + 0.0002, xc, y, z + th, xc + hw, y, z + 0.0002);
      uv.push(...uvAt(xc - hw, y), ...uvAt(xc, y), ...uvAt(xc + hw, y));
    }
    const ty = 0.0250;
    pos.push(0.0004, ty, frontZ(ty) + 0.0003);
    uv.push(...uvAt(0.0004, ty));
    for (let i = 0; i < dst.length - 1; i++) {
      const a = i * 3, c = a + 3;
      // left strip (a,a+1) and right strip (a+1,a+2)
      idx.push(a, c, a + 1, a + 1, c, c + 1);
      idx.push(a + 1, c + 1, a + 2, a + 2, c + 1, c + 2);
    }
    const last = (dst.length - 1) * 3, tip = dst.length * 3;
    idx.push(last, tip, last + 1, last + 1, tip, last + 2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const drip = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.4, metalness: 0.0, side: THREE.DoubleSide,
    }));
    drip.name = "drip";
    group.add(drip);
  }

  // the tall black brush cap
  const capSpec = [
    [0.0452, 0.0113], [0.0470, 0.0113], [0.0473, 0.0103], [0.0725, 0.0097],
    [0.0742, 0.0092], [0.0750, 0.0070],
  ];
  const capRings = capSpec.map(([y, r]) => ({
    y, pts: circRing(r, 0, null), uvf: (j, yy) => [uCap(j), vCap(yy)],
  }));
  const capMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.0 });
  const cap = new THREE.Mesh(loft(capRings, null, [uCap(6), vCap(0.0742)]), capMat);
  cap.name = "cap";
  group.add(cap);

  return group;
}
