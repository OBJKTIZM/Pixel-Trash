// Brake drum and disc lathe on its bench stand, found as junk. Metres, Y up, front +Z.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = 1024;

// ---------------------------------------------------------------- texture
function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function noise(x, y, seed) {
  const h = (i, j) => {
    let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 982451653);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// plain but not smooth: slow unevenness and 1 to 3 px grain
function ground(g, x, y, w, h, hex, seed) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const img = g.createImageData(w, h), r = rand(seed);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = 1 + (noise(i / 110, j / 110, seed) - 0.5) * 0.05 + (noise(i / 40, j / 40, seed + 1) - 0.5) * 0.02
        + (noise(i / 2.2, j / 2.2, seed + 2) - 0.5) * 0.09 + (r() - 0.5) * 0.035;
      const o = (j * w + i) * 4;
      img.data[o] = c[0] * k; img.data[o + 1] = c[1] * k; img.data[o + 2] = c[2] * k; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, x, y);
}

function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
// a pressed or cut groove: dark line with a soft lit lip below it
function groove(g, x, y, w, h, r) {
  g.lineWidth = 3;
  g.strokeStyle = "rgba(20,24,18,0.42)";
  rrect(g, x, y, w, h, r); g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = "rgba(190,195,170,0.20)";
  rrect(g, x + 1, y + 2.5, w, h, r); g.stroke();
}
function screw(g, x, y, r, ang) {
  dab(g, x + 1, y + 2, r * 1.9, "20,22,18", 0.4);
  g.fillStyle = "#64625c";
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = "rgba(190,188,175,0.35)"; g.lineWidth = 1.5;
  g.beginPath(); g.arc(x, y, r - 1, Math.PI * 0.9, Math.PI * 1.8); g.stroke();
  g.strokeStyle = "#33322e"; g.lineWidth = Math.max(2, r * 0.32);
  g.beginPath();
  g.moveTo(x - Math.cos(ang) * r * 0.75, y - Math.sin(ang) * r * 0.75);
  g.lineTo(x + Math.cos(ang) * r * 0.75, y + Math.sin(ang) * r * 0.75);
  g.stroke();
}

// disc face region: centre and scale
const DC = { x: 170, y: 690, s: 1150 };

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const PAINT = "#4f5749";
  ground(g, 0, 0, S, S, PAINT, 3);

  ground(g, 848, 0, 176, 244, "#76736c", 11); // steel
  ground(g, 848, 248, 176, 156, "#403e3a", 17); // black oxide
  ground(g, 848, 408, 176, 100, "#a29b87", 23); // bulb glass
  dab(g, 936, 458, 46, "92,82,64", 0.35);

  // thread on the arbor end
  for (let i = 0; i < 9; i++) {
    g.fillStyle = "rgba(30,28,24,0.42)";
    g.fillRect(852 + i * 9, 188, 4, 52);
    g.fillStyle = "rgba(190,186,170,0.2)";
    g.fillRect(856 + i * 9, 188, 2, 52);
  }

  // ---- door: x 520..840, y 0..480
  ground(g, 520, 0, 320, 480, PAINT, 31);
  groove(g, 548, 30, 264, 420, 18);
  for (let i = 0; i < 4; i++) {
    const y = 368 + i * 17;
    g.fillStyle = "rgba(22,24,18,0.72)"; rrect(g, 600, y, 150, 6, 3); g.fill();
    g.fillStyle = "rgba(195,200,175,0.24)"; g.fillRect(603, y + 6.5, 144, 2);
  }
  for (const hy of [70, 380]) {
    g.fillStyle = "rgba(20,22,18,0.35)"; rrect(g, 523, hy, 15, 56, 4); g.fill();
    g.fillStyle = "#5d6055"; rrect(g, 523, hy, 11, 52, 4); g.fill();
    screw(g, 529, hy + 11, 3.5, 0.5); screw(g, 529, hy + 40, 3.5, 2.1);
  }
  dab(g, 690, 285, 62, "18,22,14", 0.12);
  dab(g, 690, 340, 58, "185,192,165", 0.07);
  // warning plate
  g.fillStyle = "rgba(15,18,12,0.3)"; rrect(g, 598, 70, 176, 92, 7); g.fill();
  g.fillStyle = "#9c9580"; rrect(g, 596, 66, 176, 92, 7); g.fill();
  g.fillStyle = "#33322e"; g.fillRect(602, 72, 164, 26);
  g.fillStyle = "#a9a28c"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 20px sans-serif"; g.fillText("CAUTION", 684, 86);
  g.fillStyle = "#33322e"; g.font = "bold 17px sans-serif";
  g.fillText("WEAR EYE", 684, 115); g.fillText("PROTECTION", 684, 138);
  for (let i = 0; i < 60; i++) {
    const r = rand(900 + i);
    dab(g, 598 + r() * 172, 68 + r() * 88, 5 + r() * 14, "105,95,72", 0.07);
  }

  // ---- head front: x 350..650, y 798..1024
  ground(g, 350, 798, 300, 226, PAINT, 41);
  groove(g, 368, 828, 196, 150, 22);
  screw(g, 383, 843, 6, 0.3); screw(g, 549, 843, 6, 1.9); screw(g, 383, 963, 6, 2.5); screw(g, 549, 963, 6, 1.1);
  g.fillStyle = "rgba(15,18,12,0.3)"; rrect(g, 562, 842, 74, 62, 5); g.fill();
  g.fillStyle = "#3d3c3a"; rrect(g, 560, 839, 74, 62, 5); g.fill();
  g.fillStyle = "#aaa38f"; g.font = "bold 13px sans-serif"; g.fillText("SPINDLE", 597, 854);
  g.font = "bold 23px sans-serif"; g.fillText("150", 597, 874);
  g.font = "bold 12px sans-serif"; g.fillText("RPM", 597, 891);

  // ---- cabinet top: x 350..840, y 512..790 (x -0.45..0.45, z -0.28..0.26)
  ground(g, 350, 512, 492, 280, PAINT, 51);
  g.save(); g.beginPath(); g.rect(350, 512, 492, 280); g.clip();
  g.save();
  g.translate(752, 660); g.scale(1, 0.8);
  const haze = g.createRadialGradient(0, 0, 30, 0, 0, 340);
  haze.addColorStop(0, "rgba(144,143,136,0.74)");
  haze.addColorStop(0.45, "rgba(144,143,136,0.48)");
  haze.addColorStop(1, "rgba(140,139,132,0)");
  g.fillStyle = haze;
  g.fillRect(-420, -420, 840, 840);
  g.restore();
  const r = rand(77);
  for (let i = 0; i < 1500; i++) { // fine metal grit, thickest by the disc
    const x = 350 + r() * 492, y = 512 + r() * 280;
    if (r() > 1 - Math.hypot(x - 752, y - 660) / 360) continue;
    g.fillStyle = r() < 0.6 ? "rgba(168,167,160,0.22)" : "rgba(50,50,46,0.16)";
    g.fillRect(x, y, 1.5, 1.5);
  }
  g.restore();

  // ---- disc face: x 0..340, y 520..860
  ground(g, 0, 516, 344, 348, "#79766f", 61);
  const R = 0.14 * DC.s;
  for (let i = 0; i < 46; i++) { // faint turning marks
    g.strokeStyle = i % 2 ? "rgba(40,38,34,0.07)" : "rgba(200,196,182,0.07)";
    g.lineWidth = 1 + (i % 3) * 0.6;
    g.beginPath(); g.arc(DC.x, DC.y, 86 + i * 1.7 + noise(i, 1, 4) * 2, 0, 7); g.stroke();
  }
  const img = g.getImageData(0, 520, 340, 340);
  for (let j = 0; j < 340; j++) {
    for (let i = 0; i < 340; i++) {
      const dx = i - DC.x, dy = j + 520 - DC.y, d = Math.hypot(dx, dy) / R;
      if (d < 0.5 || d > 1.06) continue;
      const n = (noise(i / 34, j / 34, 9) - 0.5) * 0.34 + (noise(i / 11, j / 11, 10) - 0.5) * 0.17
        + (noise(i / 3.5, j / 3.5, 12) - 0.5) * 0.1;
      const film = smooth(0.55, 1.0, d + n) * 0.8;
      const heavy = smooth(0.82, 0.98, d + n * 0.8);
      const a = Math.min(0.96, film + heavy * 0.4);
      const shade = 1 + (noise(i / 6, j / 6, 13) - 0.5) * 0.14 + (noise(i / 2, j / 2, 14) - 0.5) * 0.1;
      const rust = [89 - heavy * 8, 71 - heavy * 7, 59 - heavy * 6];
      const o = (j * 340 + i) * 4;
      for (let k = 0; k < 3; k++) img.data[o + k] = img.data[o + k] * (1 - a) + rust[k] * shade * a;
    }
  }
  g.putImageData(img, 0, 520);
  // inner step of the friction ring, and the hat corner
  for (const [rr, w] of [[0.079, 4], [0.135, 2.5]]) {
    g.lineWidth = w; g.strokeStyle = "rgba(30,24,18,0.35)";
    g.beginPath(); g.arc(DC.x, DC.y, rr * DC.s, 0, 7); g.stroke();
  }
  for (let i = 0; i < 5; i++) { // wheel stud holes
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5 + 0.25;
    const x = DC.x + Math.cos(a) * 0.063 * DC.s, y = DC.y + Math.sin(a) * 0.063 * DC.s;
    g.fillStyle = "rgba(200,196,180,0.3)"; g.beginPath(); g.arc(x, y + 1.5, 8.5, 0, 7); g.fill();
    g.fillStyle = "#24221f"; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill();
  }

  // ---- disc rim: x 0..340, y 868..924, vented, rusted
  ground(g, 0, 868, 344, 60, "#54453a", 71);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = "rgba(20,16,12,0.8)";
    rrect(g, 3 + i * 11.33, 888, 7, 17, 3); g.fill();
  }
  g.fillStyle = "rgba(150,142,128,0.14)";
  g.fillRect(0, 877, 344, 4); g.fillRect(0, 908, 344, 4);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- mesh builder
class Part {
  constructor() { this.t = []; }
  tri(a, b, c, uv, hint) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-14) return;
    if (hint && n.dot(hint) < 0) { [b, c] = [c, b]; n.negate(); }
    n.normalize();
    this.t.push({ p: [a, b, c], n, uv: [a, b, c].map((p) => uv(p, n)) });
  }
  quad(a, b, c, d, uv, hint) {
    this.tri(a, b, c, uv, hint);
    this.tri(a, c, d, uv, hint);
  }
  poly(ring, uv, hint) {
    for (let i = 1; i < ring.length - 1; i++) this.tri(ring[0], ring[i], ring[i + 1], uv, hint);
  }
  mesh(mat, name, origin = V(0, 0, 0), crease = 42) {
    const cos = Math.cos((crease * Math.PI) / 180), at = new Map();
    const key = (p) => `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)},${Math.round(p.z * 1e4)}`;
    for (const f of this.t) {
      f.p.forEach((p, i) => {
        const a = p.clone(), e1 = f.p[(i + 1) % 3].clone().sub(a), e2 = f.p[(i + 2) % 3].clone().sub(a);
        const k = key(p);
        if (!at.has(k)) at.set(k, []);
        at.get(k).push({ n: f.n, w: e1.angleTo(e2) });
      });
    }
    const pos = [], nor = [], uv = [];
    for (const f of this.t) {
      f.p.forEach((p, i) => {
        const n = V(0, 0, 0);
        for (const o of at.get(key(p))) if (o.n.dot(f.n) > cos) n.addScaledVector(o.n, o.w);
        n.normalize();
        pos.push(p.x - origin.x, p.y - origin.y, p.z - origin.z);
        nor.push(n.x, n.y, n.z);
        uv.push(f.uv[i][0] / S, 1 - f.uv[i][1] / S);
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.copy(origin);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// box projection into a plain region
const boxUV = (cx, cy, scale, mid) => (p, n) => {
  const d = p.clone().sub(mid);
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  let u, v;
  if (ax >= ay && ax >= az) { u = -d.z * Math.sign(n.x); v = d.y; }
  else if (ay >= az) { u = d.x; v = -d.z; }
  else { u = d.x * Math.sign(n.z); v = d.y; }
  return [cx + u * scale, cy - v * scale];
};
const paint = (x, y, z) => boxUV(256, 256, 640, V(x, y, z));
const steel = (x, y, z) => boxUV(936, 94, 340, V(x, y, z));
const dark = (x, y, z) => boxUV(936, 326, 340, V(x, y, z));

// surface of revolution; the profile's order says which side is out
function lathe(part, o, axis, prof, n, uv, phase = 0) {
  const d = axis.clone().normalize();
  const e1 = Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  e1.addScaledVector(d, -e1.dot(d)).normalize();
  const e2 = d.clone().cross(e1);
  const rad = (a) => e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
  const pt = ([t, r], i) => o.clone().addScaledVector(d, t).addScaledVector(rad(phase + (i / n) * Math.PI * 2), r);
  for (let s = 0; s < prof.length - 1; s++) {
    const a = prof[s], b = prof[s + 1];
    for (let i = 0; i < n; i++) {
      const hint = d.clone().multiplyScalar(-(b[1] - a[1])).addScaledVector(rad(phase + ((i + 0.5) / n) * Math.PI * 2), b[0] - a[0]);
      part.quad(pt(a, i), pt(a, i + 1), pt(b, i + 1), pt(b, i), uv, hint);
    }
  }
  return (k) => Array.from({ length: n }, (_, i) => pt(prof[k < 0 ? prof.length + k : k], i));
}

// prism from a 2D outline; map(u, v, w) puts it in space
function prism(part, outline, w0, w1, map, uv, caps = [true, true], buried = -1) {
  const c = outline.reduce((a, [u, v]) => [a[0] + u / outline.length, a[1] + v / outline.length], [0, 0]);
  const faces = THREE.ShapeUtils.triangulateShape(outline.map(([u, v]) => new THREE.Vector2(u, v)), []);
  const axis = map(c[0], c[1], w1).sub(map(c[0], c[1], w0));
  const area = THREE.ShapeUtils.area(outline.map(([u, v]) => new THREE.Vector2(u, v)));
  for (let i = 0; i < outline.length; i++) {
    if (i === buried) continue;
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const s = area > 0 ? 1 : -1;
    const nu = (b[1] - a[1]) * s, nv = -(b[0] - a[0]) * s;
    const hint = map(a[0] + nu, a[1] + nv, w0).sub(map(a[0], a[1], w0));
    part.quad(map(a[0], a[1], w0), map(b[0], b[1], w0), map(b[0], b[1], w1), map(a[0], a[1], w1), uv, hint);
  }
  for (const [w, on, sign] of [[w0, caps[0], -1], [w1, caps[1], 1]]) {
    if (!on) continue;
    for (const f of faces) {
      const [a, b, d] = f.map((i) => map(outline[i][0], outline[i][1], w));
      part.tri(a, b, d, uv, axis.clone().multiplyScalar(sign));
    }
  }
}
const alongX = (u, v, w) => V(w, v, u); // outline in (z, y)
const alongY = (u, v, w) => V(u, w, v); // outline in (x, z)
const alongZ = (u, v, w) => V(u, v, w); // outline in (x, y)

// round bar along a path, in a plane or not
function tube(part, pts, r, sides, uv, caps = [false, false], closed = false) {
  const n = pts.length;
  const tan = pts.map((p, i) => {
    const a = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    return b.clone().sub(a).normalize();
  });
  let e = Math.abs(tan[0].z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0);
  const rings = pts.map((p, i) => {
    e = e.clone().addScaledVector(tan[i], -e.dot(tan[i])).normalize();
    const f = tan[i].clone().cross(e);
    return Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return p.clone().addScaledVector(e, Math.cos(a) * r).addScaledVector(f, Math.sin(a) * r);
    });
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < sides; k++) {
      const l = (k + 1) % sides;
      const q = [rings[i][k], rings[i][l], rings[j][l], rings[j][k]];
      const hint = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25).sub(pts[i].clone().add(pts[j]).multiplyScalar(0.5));
      part.quad(...q, uv, hint);
    }
  }
  if (caps[0]) part.poly(rings[0], uv, tan[0].clone().negate());
  if (caps[1]) part.poly(rings[n - 1], uv, tan[n - 1]);
}

// ---------------------------------------------------------------- the machine
export default function make() {
  const tex = makeTexture();
  const paintMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0.12 });
  const steelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.35 });
  const model = new THREE.Group();
  const add = (part, mat, name, origin, crease) => model.add(part.mesh(mat, name, origin, crease));

  // ---- cabinet stand
  const cab = new Part();
  const X0 = -0.42, X1 = 0.28, Z0 = -0.25, Z1 = 0.22, Y0 = 0.055, Y1 = 0.80;
  const cuv = paint((X0 + X1) / 2, (Y0 + Y1) / 2, (Z0 + Z1) / 2);
  const box = (x0, x1, z, y) => [V(x0, y, z[1]), V(x1, y, z[1]), V(x1, y, z[0]), V(x0, y, z[0])];
  const lo4 = box(X0, X1, [Z0, Z1], Y0), hi4 = box(X0, X1, [Z0, Z1], Y1);
  const sides = [V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)];
  for (const i of [1, 2, 3]) { // the front is built round the door
    const j = (i + 1) % 4;
    cab.quad(lo4[i], lo4[j], hi4[j], hi4[i], cuv, sides[i]);
  }
  cab.poly(lo4, cuv, V(0, -1, 0));
  const D = { x0: -0.375, x1: 0.125, y0: 0.115, y1: 0.745, z: Z1 + 0.009 };
  const front = [lo4[0], lo4[1], hi4[1], hi4[0]];
  const hole = [V(D.x0, D.y0, Z1), V(D.x1, D.y0, Z1), V(D.x1, D.y1, Z1), V(D.x0, D.y1, Z1)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    cab.quad(front[i], front[j], hole[j], hole[i], cuv, V(0, 0, 1));
  }
  // two skid feet, front to back
  for (const fx of [X0 + 0.055, X1 - 0.055]) {
    const hi = box(fx - 0.035, fx + 0.035, [Z0 + 0.025, Z1 - 0.025], Y0);
    const lo = box(fx - 0.045, fx + 0.045, [Z0 + 0.01, Z1 - 0.01], 0);
    const uv = dark(fx, 0.03, 0);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      cab.quad(lo[i], lo[j], hi[j], hi[i], uv, sides[i]);
    }
    cab.poly(lo, uv, V(0, -1, 0));
  }
  add(cab, paintMat, "cabinet", undefined, 30);

  // ---- cabinet top: a thick plate with a chamfered upper edge
  const top = new Part();
  const T = { x0: -0.45, x1: 0.43, z0: -0.28, z1: 0.26, y0: 0.80, y1: 0.845, c: 0.01 };
  const tuv = (p, n) => (n.y > 0.5
    ? [350 + ((p.x + 0.45) / 0.9) * 492, 512 + ((p.z + 0.28) / 0.55) * 280]
    : paint(0, 0.82, 0)(p, n));
  const rect = (x0, x1, z0, z1, y) => [V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0)];
  const r0 = rect(T.x0, T.x1, T.z0, T.z1, T.y0);
  const r1 = rect(T.x0, T.x1, T.z0, T.z1, T.y1 - T.c);
  const r2 = rect(T.x0 + T.c, T.x1 - T.c, T.z0 + T.c, T.z1 - T.c, T.y1);
  const outs = [V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    top.quad(r0[i], r0[j], r1[j], r1[i], tuv, outs[i]);
    top.quad(r1[i], r1[j], r2[j], r2[i], tuv, outs[i].clone().add(V(0, 1, 0)));
  }
  top.poly(r2, tuv, V(0, 1, 0));
  top.poly(r0, tuv, V(0, -1, 0));
  add(top, paintMat, "cabinet_top", undefined, 30);

  // ---- door, dented
  const door = new Part();
  const duv = (p) => [520 + ((p.x - D.x0) / (D.x1 - D.x0)) * 320, ((D.y1 - p.y) / (D.y1 - D.y0)) * 480];
  const us = [0, 0.34, 0.68, 1], vs = [0, 0.37, 0.63, 1];
  const shift = { // [du, dv, depth] for the inner points
    "1,1": [0.06, -0.03, -0.022], "2,1": [-0.02, 0.04, -0.03],
    "1,2": [-0.02, -0.01, 0], "2,2": [0.04, -0.02, -0.01],
  };
  const grid = us.map((u, i) => vs.map((v, j) => {
    const [du, dv, dz] = shift[`${i},${j}`] || [0, 0, 0];
    return V(D.x0 + (u + du) * (D.x1 - D.x0), D.y0 + (v + dv) * (D.y1 - D.y0), D.z + dz);
  }));
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
      if ((i + j) % 2 === 0) door.quad(a, b, c, d, duv, V(0, 0, 1));
      else door.quad(b, c, d, a, duv, V(0, 0, 1));
    }
  }
  const eu = paint(-0.12, 0.43, 0.22);
  const corners = [V(D.x0, D.y0, D.z), V(D.x1, D.y0, D.z), V(D.x1, D.y1, D.z), V(D.x0, D.y1, D.z)];
  const sideOut = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    door.quad(corners[i], corners[j], hole[j], hole[i], eu, sideOut[i]);
  }
  // pull handle
  const hx = D.x1 - 0.05;
  prism(door, [[D.z - 0.002, 0.53], [D.z + 0.024, 0.543], [D.z + 0.024, 0.637], [D.z - 0.002, 0.65]], hx - 0.011, hx + 0.011, alongX, steel(hx, 0.59, D.z));
  add(door, paintMat, "door", V(D.x0, D.y0, Z1), 9);

  // ---- lathe head: cast body from sections along X
  const head = new Part();
  const sec = [[0.147, 0.845], [0.142, 1.115], [0.108, 1.17], [0.045, 1.19],
    [-0.045, 1.19], [-0.108, 1.17], [-0.142, 1.115], [-0.147, 0.845]];
  const stations = [[-0.385, 0.9, 0.93], [-0.345, 1, 1], [-0.02, 1, 1], [0.05, 0.76, 0.91]];
  const rings = stations.map(([x, sz, sy]) => sec.map(([z, y]) => V(x, 0.845 + (y - 0.845) * sy, z * sz)));
  const gen = paint(-0.17, 1.02, 0);
  const huv = (p, n) => (n.z > 0.75
    ? [350 + ((p.x + 0.385) / 0.435) * 300, 798 + ((1.19 - p.y) / 0.345) * 226]
    : gen(p, n));
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < sec.length - 1; j++) {
      const l = j + 1;
      const q = [rings[i][j], rings[i][l], rings[i + 1][l], rings[i + 1][j]];
      const h = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25);
      head.quad(...q, huv, V(0, h.y - 1.01, h.z));
    }
  }
  head.poly(rings[0], gen, V(-1, 0, 0));
  head.poly(rings[rings.length - 1], gen, V(1, 0, 0));
  // spindle bearing nose
  const AY = 1.06;
  const nose = lathe(head, V(0, AY, 0), V(1, 0, 0), [[0.05, 0.084], [0.106, 0.072]], 12, paint(0.08, AY, 0));
  head.poly(nose(-1), paint(0.1, AY, 0), V(1, 0, 0));
  add(head, paintMat, "lathe_head", undefined, 38);

  // ---- motor behind, and the belt cover on the left end
  const motor = new Part();
  const mo = V(0, 0.985, -0.188);
  const m = lathe(motor, mo, V(1, 0, 0), [[-0.385, 0.096], [-0.11, 0.096]], 10, paint(-0.25, 0.985, -0.19));
  motor.poly(m(-1), paint(-0.11, 0.985, -0.19), V(1, 0, 0));
  const cover = [[0.02, 0.975], [0.085, 1.03], [0.085, 1.10], [0.02, 1.15], [-0.22, 1.09], [-0.29, 1.02], [-0.275, 0.915], [-0.19, 0.885]];
  prism(motor, cover, -0.455, -0.38, alongX, paint(-0.42, 1.02, -0.1));
  add(motor, paintMat, "motor_and_belt_cover", undefined, 40);

  // ---- arbor, cone washers and nut
  const sp = new Part();
  const ax = V(0, AY, 0), X = V(1, 0, 0);
  lathe(sp, ax, X, [[0.106, 0.033], [0.212, 0.033], [0.288, 0.072]], 12, steel(0.2, AY, 0));
  lathe(sp, ax, X, [[0.345, 0.058], [0.395, 0.035]], 12, steel(0.37, AY, 0));
  const nut = lathe(sp, ax, X, [[0.394, 0.038], [0.428, 0.038]], 6, dark(0.41, AY, 0));
  sp.poly(nut(-1), dark(0.43, AY, 0), X);
  const thread = (p) => [852 + (p.x - 0.428) * 1300, 214 - (p.y - AY) * 1000];
  const end = lathe(sp, ax, X, [[0.428, 0.02], [0.488, 0.02]], 6, thread);
  sp.poly(end(-1), steel(0.49, AY, 0), X);
  add(sp, steelMat, "arbor", undefined, 35);

  // ---- brake disc, 280 across, hat outward
  const disc = new Part();
  const face = (p) => [DC.x - p.z * DC.s, DC.y - (p.y - AY) * DC.s];
  const rimUV = (p) => {
    let a = Math.atan2(p.z, p.y - AY) / (Math.PI * 2);
    return [(a < 0 ? a + 1 : a) * 340, 896 - (p.x - 0.30) * 1900];
  };
  const N = 18;
  const circ = (x, r) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(x, AY + Math.cos(a) * r, Math.sin(a) * r);
  });
  const oB = circ(0.287, 0.14), oF = circ(0.313, 0.14), hB = circ(0.313, 0.074), hF = circ(0.345, 0.072);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, am = ((i + 0.5) / N) * Math.PI * 2, out = V(0, Math.cos(am), Math.sin(am));
    // the rim: keep the last step from wrapping back across the strip
    const seam = (p, n) => {
      const uv = rimUV(p, n);
      if (i === N - 1 && uv[0] < 1) uv[0] = 340;
      return uv;
    };
    disc.quad(oB[i], oB[j], oF[j], oF[i], seam, out);
    disc.quad(oF[i], oF[j], hB[j], hB[i], face, X);
    disc.quad(hB[i], hB[j], hF[j], hF[i], steel(0.33, AY, 0), out);
  }
  disc.poly(hF, face, X);
  disc.poly(oB, face, V(-1, 0, 0));
  add(disc, steelMat, "disc", V(0.30, AY, 0), 35);

  // ---- cross feed: dovetail bed, carriage, two tool arms and bits
  const bed = new Part();
  const rail = [[0.232, 0.845], [0.252, 0.878], [0.348, 0.878], [0.368, 0.845]];
  const r2d = (z) => rail.map(([x, y]) => V(x, y, z));
  for (let i = 0; i < 3; i++) {
    const a = r2d(-0.15), b = r2d(0.248);
    bed.quad(a[i], a[i + 1], b[i + 1], b[i], dark(0.3, 0.86, 0.05), V([-1, 0, 1][i], [0.5, 1, 0.5][i], 0));
  }
  bed.poly(r2d(-0.15), dark(0.3, 0.86, -0.15), V(0, 0, -1));
  bed.poly(r2d(0.248), dark(0.3, 0.86, 0.25), V(0, 0, 1));
  prism(bed, [[0.208, 0.874], [0.392, 0.874], [0.392, 0.906], [0.208, 0.906]], 0.02, 0.135, alongZ, paint(0.3, 0.89, 0.07));
  const jaw = [[0.045, 0.904], [0.125, 0.904], [0.108, 0.962], [0.052, 0.962]];
  prism(bed, jaw, 0.216, 0.248, alongX, dark(0.23, 0.93, 0.08), [true, true], 0);
  prism(bed, jaw, 0.352, 0.384, alongX, dark(0.37, 0.93, 0.08), [true, true], 0);
  for (const [from, to] of [[0.204, 0.2875], [0.396, 0.3125]]) {
    // square bit clamped on top of its holder, ground to a point at the disc face
    const way = Math.sign(to - from), mid = to - way * 0.022, y = 0.972, z = 0.08, h = 0.012;
    const sq = (x) => [V(x, y - h, z - h), V(x, y - h, z + h), V(x, y + h, z + h), V(x, y + h, z - h)];
    const a = sq(from), b = sq(mid), tip = V(to, y + 0.004, z);
    const uv = steel(0.3, y, z);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const out = a[i].clone().add(a[j]).multiplyScalar(0.5).sub(V(from, y, z));
      bed.quad(a[i], a[j], b[j], b[i], uv, out);
      bed.tri(b[i], b[j], tip, uv, out.clone().add(V(way * h, 0, 0)));
    }
    bed.poly(a, uv, V(-way, 0, 0));
  }
  add(bed, paintMat, "cross_feed", undefined, 32);

  // ---- hand wheels
  const wheel = (name, c, R, r, segs, have, start, hubBack, spokeAt) => {
    const w = new Part();
    const ang = (i) => start + (i / segs) * Math.PI * 2;
    const at = (a, rr, dz = 0) => V(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr, c.z + dz);
    const rim = Array.from({ length: have === segs ? segs : have + 1 }, (_, i) => at(ang(i), R));
    const uv = dark(c.x, c.y, c.z);
    tube(w, rim, r, 3, uv, [have < segs, have < segs], have === segs);
    const hr = R * 0.25;
    const hub = lathe(w, c, V(0, 0, 1), [[hubBack - c.z, hr * 0.85], [0.015, hr]], 6, uv);
    w.poly(hub(-1), steel(c.x, c.y, c.z), V(0, 0, 1));
    for (const a of spokeAt) {
      const on = have === segs || (((a - start) / (Math.PI * 2)) % 1 + 1) % 1 <= have / segs;
      // a spoke whose rim is gone ends in a short bent stump
      const len = on ? R : R * 0.72;
      tube(w, [at(a, hr * 0.7, 0), at(a, len, on ? 0 : 0.008)], r * 0.9, 3, uv, [false, !on]);
    }
    add(w, steelMat, name, c, 50);
  };
  const D2R = Math.PI / 180;
  // the big feed wheel on the head: a third of its rim broken away, upper left
  wheel("hand_wheel_feed", V(-0.195, 1.005, 0.197), 0.108, 0.014, 18, 12, 190 * D2R, 0.14, [95 * D2R, 215 * D2R, 335 * D2R]);
  wheel("hand_wheel_cross", V(0.30, 0.862, 0.292), 0.072, 0.011, 12, 12, 0, 0.246, [90 * D2R, 210 * D2R, 330 * D2R]);

  // ---- lamp on a bent arm, shade gone
  const lamp = new Part();
  const curve = new THREE.CatmullRomCurve3([V(-0.31, 1.18, -0.05), V(-0.315, 1.29, -0.065), V(-0.27, 1.37, -0.05),
    V(-0.17, 1.392, -0.01), V(-0.07, 1.385, 0.04), V(-0.015, 1.35, 0.07)]);
  const luv = dark(-0.17, 1.3, 0);
  tube(lamp, curve.getSpacedPoints(7), 0.0105, 3, luv);
  const lo = V(-0.015, 1.352, 0.07), ld = V(0.42, -0.86, 0.28).normalize();
  // socket, with the bare collar where the shade sat
  const s = lathe(lamp, lo, ld, [[-0.012, 0.018], [0.056, 0.033]], 6, luv);
  lamp.poly(s(0), luv, ld.clone().negate());
  lamp.poly(s(-1), luv, ld);
  const bulb = (p, n) => boxUV(936, 458, 300, V(0.02, 1.27, 0.09))(p, n);
  const b = lathe(lamp, lo, ld, [[0.056, 0.015], [0.095, 0.031], [0.122, 0.02]], 6, bulb);
  lamp.poly(b(-1), bulb, ld);
  add(lamp, steelMat, "lamp", V(-0.31, 1.18, -0.05), 50);

  // turn a little so the working end faces the viewer, then centre on the origin
  model.rotation.y = -13 * D2R;
  model.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(model, true);
  model.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  const g = new THREE.Group();
  g.name = "brake_lathe";
  g.add(model);
  return g;
}
