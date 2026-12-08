import * as THREE from "three";

// Sardine tin, half opened: the lid is torn back and rolled up like a key-wound strip,
// three fish lie in oil. Metres, Y up, front +Z, origin on the ground under the middle.

const HX = 0.0525, HZ = 0.0375, RAD = 0.011, K = 3, XC = 0.0; // outer half sizes, corner radius, corner steps, cut line
const TOP = 0.025, WALL_TOP = 0.0235, PLATE = 0.0225, FLOOR = 0.003;

function rnd(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = rnd(7);
  g.fillStyle = "#222"; g.fillRect(0, 0, 512, 512);

  // ---- lid print (0,0)-(300,210): covers the whole lid, x -0.0485..+0.0485, z -0.034..+0.034
  g.save(); g.beginPath(); g.rect(0, 0, 300, 210); g.clip();
  g.fillStyle = "#27495f"; g.fillRect(0, 0, 300, 210);
  g.fillStyle = "#1d3a4d"; g.fillRect(0, 0, 300, 18); g.fillRect(0, 192, 300, 18);
  // cream band
  g.fillStyle = "#d9c795"; g.fillRect(0, 62, 300, 78);
  g.fillStyle = "#c2452b"; g.fillRect(0, 56, 300, 6); g.fillRect(0, 140, 300, 6);
  g.fillStyle = "#1d2f3c";
  g.textAlign = "center";
  g.font = "bold 30px Impact, 'Arial Black', sans-serif";
  g.fillText("NORTH", 78, 94); g.fillText("TIDE", 78, 126);
  g.font = "bold 13px Arial, sans-serif";
  g.fillStyle = "#e6d9b0";
  g.fillText("SARDINES", 78, 165); g.fillText("IN OLIVE OIL", 78, 181);
  g.font = "bold 10px Arial, sans-serif"; g.fillStyle = "#b9ab7e";
  g.fillText("NET WT 125 g", 78, 38); g.fillText("PRODUCT OF NOWHERE", 78, 28);
  // fish silhouette on the roll-up part
  g.fillStyle = "#1d2f3c";
  g.beginPath(); g.moveTo(170, 101); g.quadraticCurveTo(210, 72, 262, 101); g.lineTo(285, 82); g.lineTo(280, 101);
  g.lineTo(285, 120); g.lineTo(262, 101); g.quadraticCurveTo(210, 132, 170, 101); g.fill();
  g.fillStyle = "#d9c795"; g.beginPath(); g.arc(188, 98, 3, 0, 7); g.fill();
  // red circle badge
  g.fillStyle = "#c2452b"; g.beginPath(); g.arc(236, 36, 20, 0, 7); g.fill();
  g.fillStyle = "#e6d9b0"; g.font = "bold 12px Arial, sans-serif"; g.fillText("No.1", 236, 41);
  // embossed score line near the rim and pull end
  g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,0.28)"; g.strokeRect(6, 6, 288, 198);
  g.strokeStyle = "rgba(0,0,0,0.35)"; g.strokeRect(8, 8, 288, 198);
  // worn print and rust
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${150 + r() * 60},${90 + r() * 40},50,${0.08 + r() * 0.18})`;
    g.beginPath(); g.arc(r() * 300, r() * 210, 1 + r() * 4, 0, 7); g.fill();
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * 300, y = r() < 0.5 ? r() * 30 : 180 + r() * 30;
    const gr = g.createRadialGradient(x, y, 1, x, y, 14 + r() * 16);
    gr.addColorStop(0, "rgba(120,55,25,0.85)"); gr.addColorStop(1, "rgba(120,55,25,0)");
    g.fillStyle = gr; g.fillRect(x - 40, y - 40, 80, 80);
  }
  g.strokeStyle = "rgba(220,220,210,0.35)"; g.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const x = r() * 300, y = r() * 210; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 14); g.stroke();
  }
  g.restore();

  // ---- worn steel (320,0)-(512,128)
  g.fillStyle = "#8d9293"; g.fillRect(320, 0, 192, 128);
  for (let i = 0; i < 700; i++) {
    const v = 130 + r() * 40; g.fillStyle = `rgba(${v},${v + 3},${v + 4},0.25)`;
    g.fillRect(320 + r() * 192, r() * 128, 6 + r() * 30, 1);
  }
  for (let i = 0; i < 14; i++) {
    const x = 320 + r() * 192, y = r() * 128;
    const gr = g.createRadialGradient(x, y, 1, x, y, 8 + r() * 14);
    gr.addColorStop(0, "rgba(125,62,28,0.8)"); gr.addColorStop(1, "rgba(125,62,28,0)");
    g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60);
  }
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = r() < 0.5 ? "rgba(235,235,230,0.4)" : "rgba(40,40,40,0.35)";
    const x = 320 + r() * 192, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 20); g.stroke();
  }

  // ---- fish skin (320,140)-(512,260): across = u, tail (top) to head (bottom) = v
  const fx = 320, fy = 140, fw = 192, fh = 120;
  const gx = g.createLinearGradient(fx, 0, fx + fw, 0);
  gx.addColorStop(0, "#c7ccce"); gx.addColorStop(0.2, "#a3adb3"); gx.addColorStop(0.35, "#56697a");
  gx.addColorStop(0.5, "#3d4f60"); gx.addColorStop(0.65, "#56697a"); gx.addColorStop(0.8, "#a3adb3"); gx.addColorStop(1, "#c7ccce");
  g.fillStyle = gx; g.fillRect(fx, fy, fw, fh);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(10,20,30,0.12)";
    g.beginPath(); g.arc(fx + r() * fw, fy + r() * fh, 2 + r() * 3, 0, 7); g.fill();
  }
  g.fillStyle = "rgba(20,30,40,0.35)"; g.fillRect(fx + 90, fy, 12, fh); // dorsal line
  g.fillStyle = "rgba(255,235,170,0.3)"; g.fillRect(fx + 55, fy, 6, fh); g.fillRect(fx + 135, fy, 6, fh);
  // head: gill plate gold, brow dark, eye dots at the sides
  g.fillStyle = "rgba(190,150,80,0.65)"; g.fillRect(fx, fy + 78, fw, 14);
  g.fillStyle = "#6a5a48"; g.fillRect(fx, fy + 100, fw, 20);
  g.fillStyle = "#e8e4d2"; g.beginPath(); g.arc(fx + 38, fy + 108, 4, 0, 7); g.arc(fx + 154, fy + 108, 4, 0, 7); g.fill();
  g.fillStyle = "#1a1d20"; g.beginPath(); g.arc(fx + 38, fy + 108, 2, 0, 7); g.arc(fx + 154, fy + 108, 2, 0, 7); g.fill();
  // tail fin darker
  g.fillStyle = "rgba(40,45,52,0.55)"; g.fillRect(fx, fy, fw, 10);

  // ---- oil / lacquered interior (320,270)-(512,330)
  g.fillStyle = "#6b5520"; g.fillRect(320, 270, 192, 60);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(${200 + r() * 40},${160 + r() * 40},50,${0.1 + r() * 0.2})`;
    g.beginPath(); g.arc(320 + r() * 192, 270 + r() * 60, 2 + r() * 8, 0, 7); g.fill();
  }
  for (let i = 0; i < 25; i++) {
    g.fillStyle = "rgba(30,20,5,0.3)"; g.beginPath(); g.arc(320 + r() * 192, 270 + r() * 60, 2 + r() * 6, 0, 7); g.fill();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function builder() {
  const P = [], U = [], I = [];
  const b = {
    row(pts, uvf) {
      const base = P.length / 3;
      for (const p of pts) { P.push(p.x, p.y, p.z); const t = uvf(p); U.push(t[0] / 512, 1 - t[1] / 512); }
      return base;
    },
    tri(a, c, d, hint) {
      if (hint) {
        const A = new THREE.Vector3(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]);
        const B = new THREE.Vector3(P[c * 3], P[c * 3 + 1], P[c * 3 + 2]);
        const C = new THREE.Vector3(P[d * 3], P[d * 3 + 1], P[d * 3 + 2]);
        const n = B.clone().sub(A).cross(C.clone().sub(A));
        const h = hint(A.add(B).add(C).multiplyScalar(1 / 3));
        if (n.dot(h) < 0) { I.push(a, d, c); return; }
      }
      I.push(a, c, d);
    },
    strip(A, B, closed, uvf, hint) {
      const a = b.row(A, uvf), c = b.row(B, uvf), n = A.length, m = closed ? n : n - 1;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % n;
        b.tri(a + i, a + j, c + j, hint); b.tri(a + i, c + j, c + i, hint);
      }
    },
    fan(pts, uvf, hint) {
      const a = b.row(pts, uvf);
      for (let i = 1; i < pts.length - 1; i++) b.tri(a, a + i, a + i + 1, hint);
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      return g;
    },
    tris: () => I.length / 3,
  };
  return b;
}

// outline loop of 18 points; indices 4..13 are the part under the closed lid, 13..17,0..4 the open part
function loop(d, y, dent) {
  const hx = HX - d, hz = HZ - d, r = RAD - d, cx = hx - r, cz = hz - r, pts = [];
  const arc = (sx, sz, a0) => {
    for (let i = 0; i <= K; i++) {
      const a = a0 + (i * Math.PI) / 2 / K;
      pts.push(new THREE.Vector3(sx * cx + r * Math.cos(a), y, sz * cz + r * Math.sin(a)));
    }
  };
  arc(1, 1, 0);
  pts.push(new THREE.Vector3(XC, y, hz));
  arc(-1, 1, Math.PI / 2);
  arc(-1, -1, Math.PI);
  pts.push(new THREE.Vector3(XC, y, -hz));
  arc(1, -1, 1.5 * Math.PI);
  if (dent) for (const i of [1, 2]) { // a crushed front-right corner
    pts[i].x *= 0.965; pts[i].z *= 0.955; pts[i].y -= dent;
  }
  return pts;
}
const sub = (arr, ids) => ids.map((i) => arr[i].clone());
const LEFT = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const RIGHT = [13, 14, 15, 16, 17, 0, 1, 2, 3, 4];

export default function make() {
  const tex = makeTexture();
  const tinMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.5, side: THREE.DoubleSide });
  const fishMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.15, roughness: 0.35, side: THREE.DoubleSide });
  const out = (p) => new THREE.Vector3(p.x, 0, p.z);
  const inn = (p) => new THREE.Vector3(-p.x, 0, -p.z);
  const up = () => new THREE.Vector3(0, 1, 0);
  const down = () => new THREE.Vector3(0, -1, 0);

  const T = builder();
  // uv helpers
  const steel = (p) => [416 + ((p.x * 0.8 + p.z * 0.6) / 0.065) * 76, 14 + (p.y / 0.03) * 100];
  const oil = (p) => [330 + ((p.x + 0.055) / 0.11) * 170 + p.z * 200, 282 + (p.y / 0.03) * 36 + p.x * 80];
  const lid = (p) => [((p.x + 0.0485) / 0.097) * 300, ((p.z + 0.034) / 0.068) * 210];

  const O0 = loop(0, 0), O1 = loop(0, WALL_TOP, 0.0016);
  T.fan(O0, steel, down);                                   // bottom
  T.strip(O0.map((p) => p.clone().setY(0.0012)), O1, true, steel, out); // wall
  const TT = loop(0.003, TOP, 0.0016);
  T.strip(O1.map((p) => p.clone()), TT, true, steel, up);   // rim bevel
  // drop inside the rim: closed lid on the left, down to the floor on the right
  const DL = loop(0.0035, PLATE);
  T.strip(sub(TT, LEFT), sub(DL, LEFT), false, steel, inn);
  const DR = loop(0.0035, FLOOR);
  T.strip(sub(TT, RIGHT), sub(DR, RIGHT), false, oil, inn);
  T.fan(sub(DL, LEFT), lid, up);                             // lid plate under the print
  T.fan(sub(DR, RIGHT), oil, up);                            // oily floor
  // the edge of the lid plate where it was cut away
  const e1 = new THREE.Vector3(XC, FLOOR, 0.0345), e2 = new THREE.Vector3(XC, FLOOR, -0.0345);
  T.strip([e1, e2], [e1.clone().setY(PLATE), e2.clone().setY(PLATE)], false, oil, () => new THREE.Vector3(1, 0, 0));

  // rolled-up lid: a spiral coil of ribbon starting flat at the cut edge
  const coil = [], R0 = 0.0095, R1 = 0.0065, CY = PLATE + R0, N = 9, TURN = 1.12 * Math.PI * 2;
  let len = 0, prev = null;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = -Math.PI / 2 + t * TURN, rr = R0 + (R1 - R0) * t;
    const p = new THREE.Vector3(Math.cos(a) * rr, CY + Math.sin(a) * rr, 0);
    if (prev) len += p.distanceTo(prev);
    p.s = len; prev = p; coil.push(p);
  }
  const ribbon = (z) => coil.map((p) => { const q = new THREE.Vector3(p.x, p.y, z); q.s = p.s; return q; });
  const ribUV = (p) => [150 + (p.s / len) * 150, ((p.z + 0.034) / 0.068) * 210];
  T.strip(ribbon(-0.0335), ribbon(0.0335), false, ribUV, null);
  // ring pull on the end of the ribbon
  const end = coil[N], pr = coil[N - 1];
  const tang = new THREE.Vector3(end.x - pr.x, end.y - pr.y, 0).normalize();
  const ang = Math.atan2(tang.y, tang.x) + 0.2;
  const ringPts = (ax, az, off) => {
    const arr = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, x = Math.cos(a) * ax, z = Math.sin(a) * az;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      arr.push(new THREE.Vector3(end.x + tang.x * off + x * cs, end.y + tang.y * off + x * sn - 0.0008, z));
    }
    return arr;
  };
  T.strip(ringPts(0.0145, 0.0105, 0.012), ringPts(0.0092, 0.0062, 0.012), true, (p) => [336 + (p.x + 0.02) * 2000 % 150, 20 + (p.z + 0.01) * 3000], null);

  // ---- fish
  const F = builder();
  const zs = [-0.029, -0.019, -0.002, 0.015, 0.029], ws = [0.0018, 0.0048, 0.0068, 0.0072, 0.0046], hs = [0.0075, 0.0135, 0.0175, 0.0182, 0.0135];
  const fish = [
    { x: 0.0085, f: 1, rot: 0.03, hh: 1.0 },
    { x: 0.0245, f: -1, rot: -0.04, hh: 0.94 },
    { x: 0.0395, f: 1, rot: 0.02, hh: 1.03 },
  ];
  const cts = [0, 0.2, 0.8, 1];
  for (const fi of fish) {
    const stn = zs.map((z, s) => {
      const w = ws[s] * 1.05, h = hs[s] * fi.hh, pts = [];
      const xs = [-w, -0.55 * w, 0.55 * w, w], ys = [FLOOR, FLOOR + h - 0.003, FLOOR + h - 0.003, FLOOR];
      // base corners sit lower than the flat back
      for (let c = 0; c < 4; c++) {
        const zz = z * fi.f, x = fi.x + xs[c] + zz * fi.rot;
        const p = new THREE.Vector3(x, c === 0 || c === 3 ? FLOOR + h * 0.35 : FLOOR + h, zz);
        p.ct = cts[c]; p.t = (z + 0.029) / 0.058;
        pts.push(p);
      }
      return pts;
    });
    const fuv = (p) => [330 + p.ct * 172, 142 + p.t * 116];
    for (let s = 0; s < 4; s++) F.strip(stn[s], stn[s + 1], false, fuv, up);
    F.fan(stn[0], fuv, (p) => new THREE.Vector3(0, 0, -fi.f));
    F.fan(stn[4], fuv, (p) => new THREE.Vector3(0, 0, fi.f));
  }

  const g = new THREE.Group();
  const tin = new THREE.Mesh(T.geo(), tinMat); tin.name = "tin";
  const fm = new THREE.Mesh(F.geo(), fishMat); fm.name = "fish";
  g.add(tin, fm);
  g.userData.tris = T.tris() + F.tris();
  return g;
}
