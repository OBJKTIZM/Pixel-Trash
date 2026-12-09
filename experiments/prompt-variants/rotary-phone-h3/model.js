import * as THREE from "three";

// Rotary phone, junk. Real size in metres, Y up, front +Z.
// One 512 px atlas: top-left body paint, top-right dial, bottom-left rubber, bottom-right metal.

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function drawAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const blot = (x0, y0, w, h, col, n, amax, rmax) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = rnd() * amax;
      g.fillStyle = col;
      g.beginPath();
      g.arc(x0 + rnd() * w, y0 + rnd() * h, 2 + rnd() * rmax, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  // body paint: faded oxblood enamel, dust on top, drip grime, scuffs, cracks
  g.fillStyle = "#6f2a23"; g.fillRect(0, 0, 256, 256);
  blot(0, 0, 256, 256, "#8a3a2e", 120, 0.18, 22);
  blot(0, 0, 256, 256, "#3d140f", 120, 0.2, 18);
  g.strokeStyle = "#2a0e0b";
  for (let i = 0; i < 40; i++) {
    g.globalAlpha = 0.1 + rnd() * 0.2; g.lineWidth = 1 + rnd() * 3;
    const x = rnd() * 256, y = rnd() * 120;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 4 - 2, y + 40 + rnd() * 110); g.stroke();
  }
  g.globalAlpha = 0.28; g.fillStyle = "#b8a98a";
  g.fillRect(0, 0, 256, 20);
  blot(0, 0, 256, 60, "#c9bb9c", 80, 0.25, 12);
  g.globalAlpha = 0.4; g.fillStyle = "#1a0b08"; g.fillRect(0, 236, 256, 20);
  g.globalAlpha = 1;
  g.strokeStyle = "#b09a74";
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.3 + rnd() * 0.4; g.lineWidth = 1;
    const x = rnd() * 256, y = rnd() * 256, a = rnd() * 6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (8 + rnd() * 24), y + Math.sin(a) * (8 + rnd() * 24)); g.stroke();
  }
  g.globalAlpha = 0.7; g.strokeStyle = "#140706"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(190, 60); g.lineTo(205, 90); g.lineTo(198, 115); g.lineTo(214, 150); g.stroke();
  g.globalAlpha = 1;

  // dial face (top-right 256x256)
  const cx = 384, cy = 128, R = 124;
  g.fillStyle = "#6b6a62"; g.fillRect(256, 0, 256, 256);
  g.fillStyle = "#a7a69a"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  blot(256, 0, 256, 256, "#55544c", 80, 0.25, 12);
  blot(256, 0, 256, 256, "#d9d6c4", 50, 0.15, 10);
  g.strokeStyle = "#7a7a6f"; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, R * 0.9, 0, 7); g.stroke();
  // number card seen through the finger holes
  for (let k = 1; k <= 10; k++) {
    const a = (20 - 30 * (k - 1)) * Math.PI / 180, hx = cx + Math.cos(a) * R * 0.68, hy = cy - Math.sin(a) * R * 0.68;
    g.fillStyle = "#16130f"; g.beginPath(); g.arc(hx, hy, R * 0.15, 0, 7); g.fill();
    g.fillStyle = "#d8cfb0"; g.beginPath(); g.arc(hx, hy, R * 0.125, 0, 7); g.fill();
    g.fillStyle = "#1b1812"; g.font = "bold 20px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(k % 10), hx, hy + 1);
  }
  g.fillStyle = "#cfc6a4"; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, 7); g.fill();
  g.strokeStyle = "#2b2a24"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * 0.25, 0, 7); g.stroke();
  g.fillStyle = "#3a352a"; g.font = "bold 14px sans-serif"; g.fillText("KRN", cx, cy - 7); g.fillText("4417", cx, cy + 9);
  g.globalAlpha = 0.5; g.strokeStyle = "#30302a"; g.lineWidth = 1;
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r0 = rnd() * R * 0.9; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + 0.5) * (r0 + 12), cy + Math.sin(a + 0.5) * (r0 + 12)); g.stroke(); }
  g.globalAlpha = 1;

  // rubber cord (bottom-left)
  g.fillStyle = "#1d1b19"; g.fillRect(0, 256, 256, 256);
  blot(0, 256, 256, 256, "#383430", 60, 0.3, 10);

  // metal (bottom-right): dull chrome with rust
  g.fillStyle = "#8d8c84"; g.fillRect(256, 256, 256, 256);
  blot(256, 256, 256, 256, "#5b5a52", 80, 0.3, 14);
  blot(256, 256, 256, 256, "#8a4a22", 60, 0.35, 8);
  return c;
}

const R_BODY = [0, 0, 256, 256], R_DIAL = [256, 0, 512, 256], R_CORD = [0, 256, 256, 512], R_METAL = [256, 256, 512, 512];
const uvIn = (r, t, s) => [(r[0] + 3 + t * (r[2] - r[0] - 6)) / 512, 1 - (r[1] + 3 + (1 - s) * (r[3] - r[1] - 6)) / 512];

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function addTri(list, a, b, c, ref) {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  const m = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3).sub(ref);
  if (n.dot(m) < 0) list.push(a, c, b); else list.push(a, b, c);
}
function addQuad(list, a, b, c, d, ref) { addTri(list, a, b, c, ref); addTri(list, a, c, d, ref); }

function frustum(list, mat, rt, rb, h, n, capT, capB) {
  const top = [], bot = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2;
    top.push(V(Math.cos(a) * rt, h / 2, Math.sin(a) * rt).applyMatrix4(mat));
    bot.push(V(Math.cos(a) * rb, -h / 2, Math.sin(a) * rb).applyMatrix4(mat));
  }
  const ctr = V(0, 0, 0).applyMatrix4(mat), ct = V(0, h / 2, 0).applyMatrix4(mat), cb = V(0, -h / 2, 0).applyMatrix4(mat);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    addQuad(list, top[i], top[j], bot[j], bot[i], ctr);
    if (capT) addTri(list, ct, top[i], top[j], ctr);
    if (capB) addTri(list, cb, bot[i], bot[j], ctr);
  }
}

function tube(list, pts, r, n, caps) {
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
    const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const u = Math.abs(d.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0);
    const right = d.clone().cross(u).normalize(), up = right.clone().cross(d);
    const ring = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + 0.4;
      ring.push(pts[i].clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r));
    }
    rings.push(ring);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const mid = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5);
    for (let k = 0; k < n; k++) {
      const l = (k + 1) % n;
      addQuad(list, rings[i][k], rings[i][l], rings[i + 1][l], rings[i + 1][k], mid);
    }
  }
  if (caps) for (const [i, ref] of [[0, pts[1]], [pts.length - 1, pts[pts.length - 2]]])
    for (let k = 1; k < n - 1; k++) addTri(list, rings[i][0], rings[i][k], rings[i][k + 1], ref);
}

function box(list, c, sx, sy, sz, skipBottom) {
  const h = [sx / 2, sy / 2, sz / 2], p = [];
  for (let i = 0; i < 8; i++) p.push(V(c.x + (i & 1 ? h[0] : -h[0]), c.y + (i & 2 ? h[1] : -h[1]), c.z + (i & 4 ? h[2] : -h[2])));
  const f = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  f.forEach((q, i) => { if (skipBottom && i === 2) return; addQuad(list, p[q[0]], p[q[1]], p[q[2]], p[q[3]], c); });
}

function build(list, uvFn, mat) {
  const pos = [], uv = [];
  for (let i = 0; i < list.length; i += 3) {
    const a = list[i], b = list[i + 1], c = list[i + 2];
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); uv.push(...uvFn(p, n)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  return m;
}

const paintUV = (p, n) => {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  let t, s;
  if (ax >= ay && ax >= az) { t = (p.z + 0.15) / 0.3; s = p.y / 0.2; }
  else if (ay >= az) { t = (p.x + 0.15) / 0.3; s = (p.z + 0.15) / 0.3; }
  else { t = (p.x + 0.15) / 0.3; s = p.y / 0.2; }
  return uvIn(R_BODY, t, s);
};
const flatUV = (r) => (p) => uvIn(r, (p.x * 7 + p.z * 5 + p.y * 3) % 1 * 0.5 + 0.25, (p.y * 9 + p.x * 4) % 1 * 0.5 + 0.25);

export default function make() {
  const tex = new THREE.CanvasTexture(drawAtlas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mk = (o) => new THREE.MeshStandardMaterial({ map: tex, ...o });
  const mBody = mk({ roughness: 0.5, metalness: 0.0 });
  const mDial = mk({ roughness: 0.55, metalness: 0.25 });
  const mMetal = mk({ roughness: 0.45, metalness: 0.6 });
  const mCord = mk({ roughness: 0.9, metalness: 0.0 });

  const g = new THREE.Group();

  // ---- body: lofted along z, sloped front for the dial
  const st = [[-0.13, 0.17, 0.075], [-0.06, 0.215, 0.118], [0.03, 0.225, 0.106], [0.125, 0.24, 0.034]];
  const ring = ([z, w, h]) => [V(-w / 2, 0, z), V(w / 2, 0, z), V(w / 2, 0.55 * h, z), V(0.4 * w, h, z), V(-0.4 * w, h, z), V(-w / 2, 0.55 * h, z)];
  const rs = st.map(ring), body = [], bc = V(0, 0.05, 0);
  for (let s = 0; s < 3; s++) for (let k = 0; k < 6; k++) {
    const l = (k + 1) % 6;
    addQuad(body, rs[s][k], rs[s][l], rs[s + 1][l], rs[s + 1][k], bc);
  }
  for (const r of [rs[0], rs[3]]) for (let k = 1; k < 5; k++) addTri(body, r[0], r[k], r[k + 1], bc);
  // cradle supports (two hooks the handset rests on)
  box(body, V(-0.074, 0.115, -0.06), 0.038, 0.04, 0.07, true);
  box(body, V(0.074, 0.115, -0.06), 0.038, 0.04, 0.07, true);
  g.add(build(body, paintUV, mBody));

  // ---- dial on the sloped front
  const dz = 0.0775, dy = 0.0705;
  const tilt = -Math.atan2(0.09, 0.072) + 0; // face normal tips up and forward
  const m4 = new THREE.Matrix4().compose(V(0, dy, dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.94, 0, 0)), V(1, 1, 1));
  const inv = m4.clone().invert();
  const bez = [];
  frustum(bez, m4.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.004, 0)).multiply(new THREE.Matrix4().makeRotationX(0)), 0.049, 0.051, 0.012, 14, true, false);
  // rotate bezel cylinder so its axis follows the face normal: Y axis of frustum -> local z of m4
  bez.length = 0;
  const mb = m4.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0));
  frustum(bez, new THREE.Matrix4().compose(V(0, 0, 0.0), new THREE.Quaternion(), V(1, 1, 1)).premultiply(mb), 0.049, 0.051, 0.012, 14, true, false);
  // finger stop on the rim
  const stopC = V(0.036, -0.036, 0.007).applyMatrix4(m4);
  box(bez, stopC, 0.012, 0.012, 0.012, false);
  g.add(build(bez, flatUV(R_METAL), mMetal));

  const face = [], fc = V(0, 0, 0.0095).applyMatrix4(m4), fn = V(0, 0, 1).transformDirection(m4);
  const nF = 14, fr = 0.0445;
  for (let i = 0; i < nF; i++) {
    const a0 = (i / nF) * Math.PI * 2, a1 = ((i + 1) / nF) * Math.PI * 2;
    const p0 = V(Math.cos(a0) * fr, Math.sin(a0) * fr, 0.0095).applyMatrix4(m4), p1 = V(Math.cos(a1) * fr, Math.sin(a1) * fr, 0.0095).applyMatrix4(m4);
    addTri(face, fc, p0, p1, fc.clone().sub(fn));
  }
  const dialUV = (p) => {
    const l = p.clone().applyMatrix4(inv);
    return uvIn(R_DIAL, (l.x / 0.0445) * 0.5 * (121 / 124) + 0.5, (l.y / 0.0445) * 0.5 * (121 / 124) + 0.5);
  };
  g.add(build(face, dialUV, mDial));

  // ---- handset, resting askew on the cradle
  const hs = new THREE.Group();
  const hl = [];
  const hy = (y) => y;
  tube(hl, [V(-0.074, -0.028, 0), V(-0.064, -0.002, 0), V(0.064, -0.002, 0), V(0.074, -0.028, 0)], 0.0125, 6, false);
  for (const sx of [-1, 1]) {
    const cm = new THREE.Matrix4().makeTranslation(sx * 0.074, -0.042, 0);
    frustum(hl, cm, sx < 0 ? 0.023 : 0.021, sx < 0 ? 0.029 : 0.027, 0.034, 8, false, true);
  }
  hs.add(build(hl, (p, n) => paintUV(V(p.x, p.y + 0.18, p.z - 0.06), n), mBody));
  hs.position.set(0.0, 0.135 + 0.059, -0.06);
  hs.rotation.set(0, 0.07, 0.025);
  g.add(hs);

  // ---- cords (rubber)
  const cd = [];
  // handset cord looping down to the body side
  tube(cd, [V(-0.085, 0.15, -0.058), V(-0.128, 0.115, -0.045), V(-0.133, 0.07, -0.01), V(-0.108, 0.04, 0.02)], 0.0045, 4, false);
  // wall cord torn off at the back, trailing on the floor
  tube(cd, [V(0.03, 0.03, -0.128), V(0.045, 0.006, -0.17), V(-0.02, 0.005, -0.225), V(-0.1, 0.005, -0.23)], 0.005, 4, true);
  g.add(build(cd, flatUV(R_CORD), mCord));

  return g;
}
