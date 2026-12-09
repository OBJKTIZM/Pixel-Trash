import * as THREE from "three";

// Rotary phone, found junk. Real size in metres, front +Z, origin on the ground under the middle.
// One 512 px atlas: body paint (0,0), dial plate (256,0), finger wheel (0,256), cord (256,256), metal (384,256).

const S = 512;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const rnd = rng(7);
  const ri = (a, b) => a + rnd() * (b - a);

  c.fillStyle = "#222";
  c.fillRect(0, 0, S, S);

  // speckle helper inside a box
  const speckle = (x, y, w, h, n) => {
    for (let i = 0; i < n; i++) {
      const dark = rnd() < 0.55;
      c.fillStyle = dark ? `rgba(0,0,0,${ri(0.05, 0.14)})` : `rgba(255,235,215,${ri(0.02, 0.07)})`;
      c.fillRect(x + rnd() * w, y + rnd() * h, ri(1, 3), ri(1, 3));
    }
  };

  // ---- A: body paint, faded oxblood plastic (0,0,256,256)
  c.fillStyle = "#6f2a22";
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    const x = ri(0, 256), y = ri(0, 256), r = ri(14, 70);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const light = rnd() < 0.5;
    g.addColorStop(0, light ? "rgba(160,90,70,0.28)" : "rgba(30,8,6,0.30)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  }
  speckle(0, 0, 256, 256, 3500);
  // grime streaks
  for (let i = 0; i < 16; i++) {
    const x = ri(4, 252);
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "rgba(20,12,8,0.32)");
    g.addColorStop(1, "rgba(20,12,8,0)");
    c.fillStyle = g;
    c.fillRect(x, 0, ri(2, 7), ri(60, 256));
  }
  // scratches
  c.lineWidth = 1;
  for (let i = 0; i < 30; i++) {
    c.strokeStyle = `rgba(215,175,150,${ri(0.2, 0.5)})`;
    const x = ri(0, 256), y = ri(0, 256), a = ri(0, 6.28), l = ri(6, 24);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
  // chips down to dark grey primer and rust
  for (let i = 0; i < 14; i++) {
    const x = ri(8, 248), y = ri(8, 248), r = ri(2, 6);
    c.fillStyle = rnd() < 0.5 ? "#3a3532" : "#7a4a28";
    c.beginPath();
    c.arc(x, y, r, 0, 6.28);
    c.fill();
  }
  // crack, branching
  c.strokeStyle = "rgba(14,6,4,0.75)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(60, 30); c.lineTo(72, 52); c.lineTo(68, 76); c.lineTo(86, 98);
  c.moveTo(72, 52); c.lineTo(92, 58);
  c.stroke();
  c.strokeStyle = "rgba(255,210,190,0.35)";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(62, 30); c.lineTo(74, 52); c.lineTo(70, 76);
  c.stroke();

  // ---- B: dial plate (256,0,256,256), centre (384,128), circle radius 124
  c.fillStyle = "#8e8d86";
  c.fillRect(256, 0, 256, 256);
  c.fillStyle = "#cbbf9a";
  c.beginPath(); c.arc(384, 128, 108, 0, 6.28); c.fill();
  for (let i = 0; i < 22; i++) {
    const x = ri(300, 468), y = ri(50, 206), r = ri(10, 36);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(90,60,25,0.35)");
    g.addColorStop(1, "rgba(90,60,25,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // finger stop at 125 degrees clockwise from the top
  {
    const a = (125 * Math.PI) / 180;
    c.save();
    c.translate(384, 128);
    c.rotate(a);
    c.fillStyle = "#3c3b39";
    c.fillRect(-7, -123, 14, 26);
    c.fillStyle = "rgba(255,255,255,0.4)";
    c.fillRect(-7, -123, 3, 26);
    c.restore();
  }
  // rim shine, grime
  c.strokeStyle = "rgba(255,255,255,0.35)";
  c.lineWidth = 2;
  c.beginPath(); c.arc(384, 128, 118, 0, 6.28); c.stroke();
  c.strokeStyle = "rgba(0,0,0,0.35)";
  c.beginPath(); c.arc(384, 128, 109, 0, 6.28); c.stroke();
  speckle(256, 0, 256, 256, 1200);

  // ---- C: finger wheel (0,256,256,256), centre (128,384), circle radius 124
  c.fillStyle = "#8f8f89";
  c.fillRect(0, 256, 256, 256);
  c.fillStyle = "#a9a9a2";
  c.beginPath(); c.arc(128, 384, 122, 0, 6.28); c.fill();
  // brushed rings
  for (let i = 0; i < 18; i++) {
    c.strokeStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},${ri(0.06, 0.16)})`;
    c.lineWidth = ri(1, 2);
    c.beginPath(); c.arc(128, 384, ri(40, 120), 0, 6.28); c.stroke();
  }
  // holes with numbers behind them
  c.font = "bold 30px Arial, Helvetica, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const nums = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
  for (let k = 0; k < 10; k++) {
    const ang = ((60 - 30 * k) * Math.PI) / 180;
    const hx = 128 + Math.sin(ang) * 86;
    const hy = 384 - Math.cos(ang) * 86;
    c.fillStyle = "#1b1917";
    c.beginPath(); c.arc(hx, hy, 24, 0, 6.28); c.fill();
    c.fillStyle = "#d4c8a0";
    c.beginPath(); c.arc(hx, hy, 21, 0, 6.28); c.fill();
    c.fillStyle = "#2a2724";
    c.fillText(nums[k], hx, hy + 2);
  }
  // hub card
  c.fillStyle = "#2c2a27";
  c.beginPath(); c.arc(128, 384, 32, 0, 6.28); c.fill();
  c.fillStyle = "#cfc39a";
  c.beginPath(); c.arc(128, 384, 26, 0, 6.28); c.fill();
  c.fillStyle = "#6a3a2a";
  c.fillRect(110, 378, 36, 3);
  c.fillRect(114, 386, 28, 3);
  // rust bloom and grime on the wheel
  for (let i = 0; i < 9; i++) {
    const a = ri(0, 6.28), d = ri(60, 122);
    const x = 128 + Math.cos(a) * d, y = 384 + Math.sin(a) * d, r = ri(10, 26);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(120,62,25,0.55)");
    g.addColorStop(1, "rgba(120,62,25,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(0, 256, 256, 256, 1600);
  c.strokeStyle = "rgba(0,0,0,0.5)";
  c.lineWidth = 3;
  c.beginPath(); c.arc(128, 384, 121, 0, 6.28); c.stroke();

  // ---- D: coiled cord (256,256,128,128): coils run across u
  c.fillStyle = "#1d1c1b";
  c.fillRect(256, 256, 128, 128);
  for (let i = 0; i < 20; i++) {
    const x = 256 + i * 6.4;
    c.fillStyle = "#3b3836";
    c.fillRect(x, 256, 3.2, 128);
    c.fillStyle = "rgba(0,0,0,0.55)";
    c.fillRect(x + 3.2, 256, 1.4, 128);
  }
  speckle(256, 256, 128, 128, 300);

  // ---- E: worn metal (384,256,128,128)
  c.fillStyle = "#85847e";
  c.fillRect(384, 256, 128, 128);
  speckle(384, 256, 128, 128, 700);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const uvPx = (x, y) => [x / S, 1 - y / S];
const clampPx = (v) => Math.min(246, Math.max(10, v));
const METAL_UV = uvPx(448, 320);

// body paint, projected on the dominant axis of the face
function uvBody(p, n) {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  let a, b;
  if (ay >= ax && ay >= az) { a = p.x; b = p.z; }
  else if (ax >= az) { a = p.z; b = p.y; }
  else { a = p.x; b = p.y; }
  return uvPx(clampPx(128 + a * 590), clampPx(128 - b * 590));
}

// Convex hull by brute force (few points): one polygon per supporting plane, fan-triangulated.
function hull(points) {
  const V = THREE.Vector3;
  const planes = [];
  const n = points.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const nm = new V().subVectors(points[j], points[i]).cross(new V().subVectors(points[k], points[i]));
    if (nm.length() < 1e-9) continue;
    nm.normalize();
    let d = nm.dot(points[i]);
    let pos = 0, neg = 0;
    for (const p of points) {
      const s = nm.dot(p) - d;
      if (s > 1e-6) pos++;
      else if (s < -1e-6) neg++;
    }
    if (pos && neg) continue;
    if (pos) { nm.negate(); d = -d; }
    if (planes.some((q) => q.n.dot(nm) > 0.99999 && Math.abs(q.d - d) < 1e-6)) continue;
    planes.push({ n: nm, d });
  }
  const P = [], N = [], U = [];
  for (const { n: nm, d } of planes) {
    const on = points.filter((p) => Math.abs(nm.dot(p) - d) < 1e-6);
    const c = on.reduce((a, p) => a.add(p), new V()).multiplyScalar(1 / on.length);
    const ax = new V().subVectors(on[0], c).normalize();
    const ay = new V().crossVectors(nm, ax);
    on.sort((a, b) => {
      const da = new V().subVectors(a, c), db = new V().subVectors(b, c);
      return Math.atan2(da.dot(ay), da.dot(ax)) - Math.atan2(db.dot(ay), db.dot(ax));
    });
    for (let t = 1; t < on.length - 1; t++) {
      const tri = [on[0], on[t], on[t + 1]];
      const cr = new V().subVectors(tri[1], tri[0]).cross(new V().subVectors(tri[2], tri[0]));
      if (cr.length() < 1e-9) continue;
      if (cr.dot(nm) < 0) tri.reverse();
      for (const p of tri) {
        P.push(p.x, p.y, p.z); N.push(nm.x, nm.y, nm.z);
        const uv = uvBody(p, nm);
        U.push(uv[0], uv[1]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return g;
}

// Round part: frustum with optional top and bottom fans, smooth sides.
function round({ rt, rb, h, y0 = 0, seg, top = true, bottom = false, sides = true, sideUV, topUV, smooth = true }) {
  const P = [], N = [], U = [];
  const pt = (a, r, y) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
  const push = (p, n, uv) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(uv[0], uv[1]); };
  const y1 = y0 + h;
  for (let k = 0; k < seg; k++) {
    const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
    const b0 = pt(a0, rb, y0), b1 = pt(a1, rb, y0), t0 = pt(a0, rt, y1), t1 = pt(a1, rt, y1);
    const slope = (rb - rt) / h;
    const nOf = (a) => new THREE.Vector3(Math.sin(a), slope, Math.cos(a)).normalize();
    const nm = nOf((a0 + a1) / 2);
    const n0 = smooth ? nOf(a0) : nm, n1 = smooth ? nOf(a1) : nm;
    const sUV = (p, n) => (sideUV ? sideUV(p, n) : uvBody(p, n));
    if (sides) {
      push(b0, n0, sUV(b0, n0)); push(b1, n1, sUV(b1, n1)); push(t1, n1, sUV(t1, n1));
      push(b0, n0, sUV(b0, n0)); push(t1, n1, sUV(t1, n1)); push(t0, n0, sUV(t0, n0));
    }
    if (top) {
      const c = new THREE.Vector3(0, y1, 0), up = new THREE.Vector3(0, 1, 0);
      const f = topUV || uvBody;
      push(c, up, f(c, up)); push(t0, up, f(t0, up)); push(t1, up, f(t1, up));
    }
    if (bottom) {
      const c = new THREE.Vector3(0, y0, 0), dn = new THREE.Vector3(0, -1, 0);
      const f = topUV || uvBody;
      push(c, dn, f(c, dn)); push(b1, dn, f(b1, dn)); push(b0, dn, f(b0, dn));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return g;
}

// remap a cord tube's uv into the cord patch
function cordTube(pts, segs) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, segs, 0.0045, 3, false);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const t = uvPx(260 + u * 120, 260 + v * 120);
    uv.setXY(i, t[0], t[1]);
  }
  return g;
}

export default function make() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.6, metalness: 0.05 });
  const add = (g, parent = group) => {
    const m = new THREE.Mesh(g, mat);
    parent.add(m);
    return m;
  };

  // ---- body: convex shell, wide at the foot, sloped front for the dial
  const prof = [
    [-0.1, 0.0], [0.105, 0.0], [0.105, 0.02], [0.025, 0.085], [-0.065, 0.092], [-0.1, 0.07],
  ];
  const hw = (y) => 0.108 - (0.032 * y) / 0.092;
  const bp = [];
  for (const [z, y] of prof) {
    bp.push(new THREE.Vector3(-hw(y), y, z), new THREE.Vector3(hw(y), y, z));
  }
  add(hull(bp));
  // base plate, a little wider than the shell
  add(hull([-0.109, 0.109].flatMap((x) => [-0.106, 0.108].flatMap((z) => [0, 0.011].map((y) => new THREE.Vector3(x, y, z))))));

  // ---- cradle horns
  for (const sx of [-1, 1]) {
    const cx = sx * 0.062, cz = -0.03;
    const pts = [];
    for (const [hx, hz, y] of [[0.014, 0.029, 0.084], [0.01, 0.024, 0.107]]) {
      for (const ex of [-1, 1]) for (const ez of [-1, 1]) pts.push(new THREE.Vector3(cx + ex * hx, y, cz + ez * hz));
    }
    add(hull(pts));
  }

  // ---- dial on the sloped face
  const nz = 0.065 / 0.1031, ny = 0.08 / 0.1031; // slope normal (z, y)
  const dial = new THREE.Group();
  dial.position.set(0, 0.0525 + ny * 0.001, 0.065 + nz * 0.001);
  dial.rotation.x = Math.atan2(nz, ny);
  group.add(dial);
  const plateR = 0.047, wheelR = 0.041;
  const plateUV = (p) => uvPx(384 + (p.x / plateR) * 124, 128 + (p.z / plateR) * 124);
  const wheelUV = (p) => uvPx(128 + (p.x / wheelR) * 124, 384 + (p.z / wheelR) * 124);
  const side = () => METAL_UV;
  add(round({ rt: plateR, rb: plateR, h: 0.0001, seg: 12, top: true, sides: false, topUV: plateUV, sideUV: side }), dial);
  add(round({ rt: wheelR, rb: wheelR, h: 0.008, y0: 0.0, seg: 12, top: true, topUV: wheelUV, sideUV: side }), dial);

  // ---- handset
  const hs = new THREE.Group();
  hs.position.set(0, 0, -0.03);
  hs.rotation.y = -0.1;
  group.add(hs);
  const hp = [];
  for (const sx of [-1, 1]) {
    for (const [z, y] of [[-0.013, 0.126], [0.013, 0.126], [-0.011, 0.15], [0.011, 0.15]]) hp.push(new THREE.Vector3(sx * 0.07, y, z));
    for (const z of [-0.011, 0.011]) hp.push(new THREE.Vector3(sx * 0.036, 0.16, z));
  }
  for (const z of [-0.011, 0.011]) hp.push(new THREE.Vector3(0, 0.164, z));
  add(hull(hp), hs);
  // earpiece (left) and mouthpiece (right) cups
  const ear = add(round({ rt: 0.029, rb: 0.033, h: 0.034, y0: 0.106, seg: 10, top: true }), hs);
  ear.position.x = -0.07;
  const mouth = add(round({ rt: 0.026, rb: 0.03, h: 0.034, y0: 0.106, seg: 10, top: true }), hs);
  mouth.position.x = 0.07;

  // ---- cords: handset cord to the body, a torn line cord out the back
  add(cordTube([[-0.1, 0.12, -0.03], [-0.124, 0.104, -0.03], [-0.128, 0.07, -0.026], [-0.118, 0.045, -0.02], [-0.094, 0.036, -0.02]], 5));
  add(cordTube([[0.03, 0.025, -0.098], [0.04, 0.012, -0.125], [0.075, 0.0045, -0.15], [0.12, 0.0045, -0.14]], 5));

  return group;
}
