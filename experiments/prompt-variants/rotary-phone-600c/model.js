import * as THREE from "three";

// Rotary desk phone, left as junk. Front faces +Z, handset lies across the top.
// One mesh, one material, one 512 px atlas:
//   A (top-left)  body grime     B (top-right) dial face
//   C (bottom-left) plain metal/cord   D (bottom-right) paper label

export default function make() {
  // ---------- texture ----------
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R = (a, b) => a + rnd() * (b - a);

  function grime(x0, y0, w, h, base, streaks) {
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgba(60,50,40,${R(0.03, 0.10)})`;
      g.fillRect(x0 + R(0, w), y0 + R(0, h), R(1, 3), R(1, 3));
    }
    for (let i = 0; i < streaks; i++) {
      const x = x0 + R(0, w), sw = R(5, 18);
      const gr = g.createLinearGradient(0, y0, 0, y0 + h);
      gr.addColorStop(0, "rgba(70,55,35,0)");
      gr.addColorStop(R(0.3, 0.7), `rgba(70,55,35,${R(0.08, 0.2)})`);
      gr.addColorStop(1, "rgba(70,55,35,0)");
      g.fillStyle = gr; g.fillRect(x, y0, sw, h);
    }
    for (let i = 0; i < 9; i++) {
      const x = x0 + R(0, w), y = y0 + R(0, h), r = R(14, 44);
      const rust = rnd() < 0.4;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, rust ? "rgba(140,80,40,0.30)" : "rgba(40,32,24,0.30)");
      gr.addColorStop(1, "rgba(40,32,24,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 46; i++) {
      const x = x0 + R(0, w), y = y0 + R(0, h), a = R(0, Math.PI), l = R(8, 46);
      g.strokeStyle = rnd() < 0.7 ? "rgba(255,250,235,0.35)" : "rgba(20,15,10,0.35)";
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.restore();
  }

  grime(0, 0, 256, 256, "#e6e1d6", 16);        // A
  grime(0, 256, 256, 256, "#d2cec4", 6);       // C

  // B: dial face, centre (384,128), edge radius 120
  g.fillStyle = "#121212"; g.fillRect(256, 0, 256, 256);
  const cx = 384, cy = 128;
  let gr = g.createRadialGradient(cx - 20, cy - 20, 10, cx, cy, 122);
  gr.addColorStop(0, "#e2dfd4"); gr.addColorStop(1, "#b9b4a4");
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 120, 0, 7); g.fill();
  g.strokeStyle = "#6e6a5e"; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, 112, 0, 7); g.stroke();
  g.font = "bold 22px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let k = 1; k <= 10; k++) {
    const th = (60 + (k - 1) * 30) * Math.PI / 180;
    const hx = cx + Math.cos(th) * 82, hy = cy - Math.sin(th) * 82;
    g.fillStyle = "#0e0e0e"; g.beginPath(); g.arc(hx, hy, 21, 0, 7); g.fill();
    g.strokeStyle = "#f2efe4"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#e9e1c4"; g.fillText(String(k % 10), hx, hy + 1);
  }
  g.fillStyle = "#8f8b7e"; g.beginPath(); g.arc(cx, cy, 36, 0, 7); g.fill();
  g.strokeStyle = "#4a473f"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#d8d2bc"; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
  g.fillStyle = "#5a2a22"; g.font = "bold 14px sans-serif"; g.fillText("7-5", cx, cy + 1);
  g.save(); g.beginPath(); g.arc(cx, cy, 120, 0, 7); g.clip();
  for (let i = 0; i < 6; i++) {
    const x = cx + R(-100, 100), y = cy + R(-100, 100), r = R(14, 40);
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, "rgba(70,50,30,0.30)"); q.addColorStop(1, "rgba(70,50,30,0)");
    g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 26; i++) {
    const x = cx + R(-100, 100), y = cy + R(-100, 100), a = R(0, 6.3), l = R(8, 30);
    g.strokeStyle = "rgba(40,30,20,0.35)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();

  // D: paper label strip, v 0.20..0.29 -> canvas y 364..410
  g.fillStyle = "#e3d9b8"; g.fillRect(256, 364, 256, 46);
  g.fillStyle = "rgba(90,60,30,0.25)"; g.fillRect(256, 364, 256, 6); g.fillRect(256, 404, 256, 6);
  g.fillStyle = "#3b2a22"; g.font = "bold 26px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("VOLTEX   MODEL 7", 384, 388);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(60,40,20,${R(0.05, 0.2)})`; g.fillRect(256 + R(0, 256), 364 + R(0, 46), R(1, 4), R(1, 3));
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- geometry builder ----------
  const P = [], N = [], U = [], C = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const planar = (ou, ov) => (p, n) => {
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    let a, b;
    if (ax >= ay && ax >= az) { a = p.z; b = p.y; }
    else if (ay >= az) { a = p.x; b = p.z; }
    else { a = p.x; b = p.y; }
    return [ou + 0.01 + clamp((a + 0.15) / 0.3, 0, 1) * 0.48, ov + 0.01 + clamp((b + 0.15) / 0.3, 0, 1) * 0.48];
  };
  const uvA = planar(0, 0.5), uvC = planar(0, 0);
  const uvConst = (u, v) => () => [u, v];

  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3();
  // one triangle; "inside" is a point the normal must point away from
  function tri(a, b, c, inside, col, uvf) {
    _a.subVectors(b, a); _b.subVectors(c, a); _n.crossVectors(_a, _b);
    _c.copy(a).add(b).add(c).multiplyScalar(1 / 3).sub(inside);
    if (_n.dot(_c) < 0) { const t = b; b = c; c = t; _n.negate(); }
    _n.normalize();
    const cc = new THREE.Color(col);
    for (const p of [a, b, c]) {
      P.push(p.x, p.y, p.z); N.push(_n.x, _n.y, _n.z); C.push(cc.r, cc.g, cc.b);
      const uv = uvf(p, _n); U.push(uv[0], uv[1]);
    }
  }
  const quad = (a, b, c, d, inside, col, uvf) => { tri(a, b, c, inside, col, uvf); tri(a, c, d, inside, col, uvf); };

  // box in a frame: centre c, axes ex ey ez, half sizes
  function boxF(c, ex, ey, ez, hx, hy, hz, col, uvf) {
    const pt = (sx, sy, sz) => c.clone().addScaledVector(ex, sx * hx).addScaledVector(ey, sy * hy).addScaledVector(ez, sz * hz);
    const q = (a, b, cc, d) => quad(a, b, cc, d, c, col, uvf);
    q(pt(1, -1, -1), pt(1, 1, -1), pt(1, 1, 1), pt(1, -1, 1));
    q(pt(-1, -1, -1), pt(-1, 1, -1), pt(-1, 1, 1), pt(-1, -1, 1));
    q(pt(-1, 1, -1), pt(1, 1, -1), pt(1, 1, 1), pt(-1, 1, 1));
    q(pt(-1, -1, -1), pt(1, -1, -1), pt(1, -1, 1), pt(-1, -1, 1));
    q(pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1));
    q(pt(-1, -1, -1), pt(1, -1, -1), pt(1, 1, -1), pt(-1, 1, -1));
  }
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const box = (x0, x1, y0, y1, z0, z1, col, uvf) =>
    boxF(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), X, Y, Z, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, col, uvf);

  // ---------- body: lofted profile with chamfered ends ----------
  const BODY = 0x8c3a2c, DARK = 0x1f1c1a, HORN = 0x2b2623, METAL = 0xc2bdae, CORD = 0x1c1a19, COPPER = 0xb4703c;
  const prof = [[-0.08, 0], [0.09, 0], [0.09, 0.025], [0.005, 0.105], [-0.065, 0.105], [-0.08, 0.075]];
  const rings = [[-0.108, 0.9, 0.82], [-0.096, 1, 1], [0.096, 1, 1], [0.108, 0.9, 0.82]];
  const zc = 0.005;
  const rp = rings.map(([x, sz, sy]) => prof.map(([z, y]) => V(x, y * sy, zc + (z - zc) * sz)));
  const bc = V(0, 0.05, 0);
  for (let r = 0; r < 3; r++)
    for (let j = 0; j < prof.length; j++) {
      const j2 = (j + 1) % prof.length;
      quad(rp[r][j], rp[r][j2], rp[r + 1][j2], rp[r + 1][j], bc, BODY, uvA);
    }
  for (const r of [0, 3])
    for (let j = 1; j < prof.length - 1; j++) tri(rp[r][0], rp[r][j], rp[r][j + 1], bc, BODY, uvA);

  // base plate
  box(-0.113, 0.113, 0, 0.011, -0.086, 0.095, DARK, uvC);
  // paper label on the low front face
  quad(V(-0.04, 0.005 + 0.011, 0.0925), V(0.04, 0.016, 0.0925), V(0.04, 0.0235, 0.0925), V(-0.04, 0.0235, 0.0925), V(0, 0.015, 0), 0xffffff,
    (p) => [0.5 + ((p.x + 0.04) / 0.08) * 0.5, 0.20 + ((p.y - 0.016) / 0.0075) * 0.09]);

  // ---------- dial on the sloped front ----------
  const ex = V(1, 0, 0), ey = V(0, 0.685, -0.728), en = V(0, 0.728, 0.685);
  const O = V(0, 0.0645, 0.0475).addScaledVector(en, 0.0015);
  const pol = (r, a) => O.clone().addScaledVector(ex, Math.cos(a) * r).addScaledVector(ey, Math.sin(a) * r);
  const hOf = (p, h) => p.clone().addScaledVector(en, h);
  const RING_O = 0.047, RING_I = 0.040, RING_H = 0.009, DISC_H = 0.004, SIDES = 16;
  for (let k = 0; k < SIDES; k++) {
    const a0 = (k / SIDES) * Math.PI * 2, a1 = ((k + 1) / SIDES) * Math.PI * 2;
    const o0 = pol(RING_O, a0), o1 = pol(RING_O, a1), i0 = pol(RING_I, a0), i1 = pol(RING_I, a1);
    quad(hOf(o0, RING_H), hOf(o1, RING_H), hOf(i1, RING_H), hOf(i0, RING_H), O, METAL, uvC);
    quad(o0, o1, hOf(o1, RING_H), hOf(o0, RING_H), O, METAL, uvC);
    const outside = pol(RING_O + 0.01, (a0 + a1) / 2);
    quad(hOf(i0, DISC_H), hOf(i1, DISC_H), hOf(i1, RING_H), hOf(i0, RING_H), outside, METAL, uvC);
    // finger disc: top face fan, uv from local position
    const uvB = (p) => {
      const d = p.clone().sub(O);
      return [0.75 + (d.dot(ex) / RING_I) * 0.235, 0.75 + (d.dot(ey) / RING_I) * 0.235];
    };
    tri(hOf(O, DISC_H), hOf(i0, DISC_H), hOf(i1, DISC_H), O, 0xffffff, uvB);
  }
  // raised hub
  {
    const HS = 8, HR = 0.011, HH = 0.008;
    const uvB = (p) => {
      const d = p.clone().sub(O);
      return [0.75 + (d.dot(ex) / RING_I) * 0.235, 0.75 + (d.dot(ey) / RING_I) * 0.235];
    };
    for (let k = 0; k < HS; k++) {
      const a0 = (k / HS) * Math.PI * 2, a1 = ((k + 1) / HS) * Math.PI * 2;
      const p0 = pol(HR, a0), p1 = pol(HR, a1);
      tri(hOf(O, DISC_H + HH), hOf(p0, DISC_H + HH), hOf(p1, DISC_H + HH), O, 0xffffff, uvB);
      quad(hOf(p0, DISC_H), hOf(p1, DISC_H), hOf(p1, DISC_H + HH), hOf(p0, DISC_H + HH), O, 0xffffff, uvB);
    }
  }
  // finger stop at about 5 o'clock
  {
    const a = -52 * Math.PI / 180;
    const rr = ex.clone().multiplyScalar(Math.cos(a)).addScaledVector(ey, Math.sin(a));
    const tt = ex.clone().multiplyScalar(-Math.sin(a)).addScaledVector(ey, Math.cos(a));
    const c = pol(0.0455, a).addScaledVector(en, 0.011);
    boxF(c, rr, tt, en, 0.011, 0.0045, 0.0065, METAL, uvC);
  }

  // ---------- cradle horns ----------
  box(-0.098, -0.062, 0.105, 0.117, -0.048, -0.012, HORN, uvC);
  box(0.062, 0.098, 0.105, 0.117, -0.048, -0.012, HORN, uvC);

  // ---------- handset ----------
  function frustum(cx, cz, y0, y1, rb, rt, sides, col, uvf) {
    const ctr = V(cx, (y0 + y1) / 2, cz);
    for (let k = 0; k < sides; k++) {
      const a0 = (k / sides) * Math.PI * 2, a1 = ((k + 1) / sides) * Math.PI * 2;
      const b0 = V(cx + Math.cos(a0) * rb, y0, cz + Math.sin(a0) * rb), b1 = V(cx + Math.cos(a1) * rb, y0, cz + Math.sin(a1) * rb);
      const t0 = V(cx + Math.cos(a0) * rt, y1, cz + Math.sin(a0) * rt), t1 = V(cx + Math.cos(a1) * rt, y1, cz + Math.sin(a1) * rt);
      quad(b0, b1, t1, t0, ctr, col, uvf);
      tri(V(cx, y1, cz), t0, t1, ctr, col, uvf);
      tri(V(cx, y0, cz), b0, b1, ctr, col, uvf);
    }
  }
  const HZ = -0.03;
  frustum(-0.08, HZ, 0.117, 0.153, 0.030, 0.025, 12, BODY, uvA);   // earpiece
  frustum(0.08, HZ, 0.117, 0.153, 0.027, 0.023, 12, BODY, uvA);    // mouthpiece

  // generic square-ish tube along a polyline (parallel-transport frames)
  function tube(pts, rad, sides, col, uvf, ref) {
    const T = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      return b.clone().sub(a).normalize();
    });
    let nrm = ref.clone().addScaledVector(T[0], -ref.dot(T[0])).normalize();
    const rings = [];
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) nrm.addScaledVector(T[i], -nrm.dot(T[i])).normalize();
      const bin = new THREE.Vector3().crossVectors(T[i], nrm);
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const a = ((k + 0.5) / sides) * Math.PI * 2;
        ring.push(pts[i].clone().addScaledVector(nrm, Math.cos(a) * rad).addScaledVector(bin, Math.sin(a) * rad));
      }
      rings.push(ring);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const mid = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5);
      for (let k = 0; k < sides; k++) {
        const k2 = (k + 1) % sides;
        quad(rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k], mid, col, uvf);
      }
    }
  }
  tube([V(-0.076, 0.138, HZ), V(-0.040, 0.151, HZ), V(0.040, 0.151, HZ), V(0.076, 0.138, HZ)], 0.0115, 8, BODY, uvA, Z);

  // ---------- cords ----------
  // handset cord: base left side up into the earpiece, a loop of slack
  tube([V(-0.098, 0.036, -0.02), V(-0.132, 0.026, -0.012), V(-0.15, 0.050, -0.03), V(-0.138, 0.088, -0.045),
        V(-0.118, 0.112, -0.03), V(-0.100, 0.126, -0.03)], 0.0042, 4, CORD, uvC, Y);
  // wall cord: out of the back, along the floor, cut off
  const w = [V(0.05, 0.030, -0.072), V(0.06, 0.010, -0.115), V(0.012, 0.0045, -0.175), V(-0.045, 0.0045, -0.225)];
  tube(w, 0.0045, 4, CORD, uvC, Y);
  boxF(V(-0.049, 0.0045, -0.2345), V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), 0.0035, 0.0035, 0.0065, COPPER, uvC);

  // ---------- assemble ----------
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.55, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "rotary-phone";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "rotary-phone-600c";
  group.add(mesh);
  return group;
}
