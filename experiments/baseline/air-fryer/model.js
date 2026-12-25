import * as THREE from "three";

// Basket air fryer, baseline of experiments/scout/air-fryer. Built in millimetres, emitted in metres.
// Y up, front faces +Z. The painting code is the detailed model's; the mesh is rebuilt.

const AW = 1024;
// Texture atlas regions: [x, y, w, h] in pixels from the top left.
const R = {
  body: [0, 0, 640, 480],
  top: [0, 480, 320, 244],
  tray: [0, 724, 310, 300],
  wall: [320, 480, 320, 200],
  panel: [640, 0, 384, 184],
  drawer: [640, 184, 320, 300],
  handle: [640, 484, 192, 64],
  cavity: [832, 484, 192, 64],
  misc: [640, 548, 128, 64],
  swatch: [728, 548, 40, 64],
};

// u, v (v counted down from the region's top, both 0..1) to texture coordinates
const U = (r, u, vd) => [(r[0] + u * r[2]) / AW, 1 - (r[1] + vd * r[3]) / AW];

const rngf = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// rounded rectangle outline, counter-clockwise seen from +Z
function rrect(cx, cy, w2, h2, r, seg) {
  const pts = [];
  const cs = [
    [w2 - r, -h2 + r, -90],
    [w2 - r, h2 - r, 0],
    [-(w2 - r), h2 - r, 90],
    [-(w2 - r), -h2 + r, 180],
  ];
  for (const [ox, oy, a0] of cs)
    for (let i = 0; i <= seg; i++) {
      const t = ((a0 + (90 * i) / seg) * Math.PI) / 180;
      pts.push([cx + ox + r * Math.cos(t), cy + oy + r * Math.sin(t)]);
    }
  return pts;
}

// plan outline of the pod, starting at the back middle, going round by the right side
function outline(a, b, r, cz, seg) {
  const pts = [{ x: 0, z: cz - b }];
  const cs = [
    [a - r, cz - b + r, -90],
    [a - r, cz + b - r, 0],
    [-(a - r), cz + b - r, 90],
    [-(a - r), cz - b + r, 180],
  ];
  for (const [ox, oz, a0] of cs)
    for (let i = 0; i <= seg; i++) {
      const t = ((a0 + (90 * i) / seg) * Math.PI) / 180;
      pts.push({ x: ox + r * Math.cos(t), z: oz + r * Math.sin(t) });
    }
  pts.push({ x: 0, z: cz - b });
  return pts;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// polygons with their own corners; the compare tool and the exporter join exact doubles
class B {
  constructor() {
    this.p = [];
    this.t = [];
    this.nm = [];
    this.i = [];
  }
  // a flat or smooth polygon, counter-clockwise from outside, as n - 2 triangles
  poly(pts, uvs, nms) {
    const n0 = this.p.length / 3;
    let flat;
    if (!nms) flat = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    pts.forEach((p, k) => {
      this.p.push(p.x * 0.001, p.y * 0.001, p.z * 0.001);
      this.t.push(uvs[k][0], uvs[k][1]);
      const n = nms ? nms[k] : flat;
      this.nm.push(n.x, n.y, n.z);
    });
    for (let k = 1; k < pts.length - 1; k++) this.i.push(n0, n0 + k, n0 + k + 1);
  }
  // the same, turned to face the given way
  facing(out, pts, uvs, nms) {
    const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
    if (n.dot(out) >= 0) this.poly(pts, uvs, nms);
    else this.poly([...pts].reverse(), [...uvs].reverse(), nms && [...nms].reverse());
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    return g;
  }
}

export default function make(step) {
  if (step === "under") return null;
  const rnd = rngf(11);
  const rr = (a, b) => a + (b - a) * rnd();

  const A = 140; // half width
  const BH = 117.5; // half depth of the pod
  const CZ = -47.5; // pod centre in z (front face at z = 70, back at -165)
  const RC = 40; // plan corner radius
  const SEG = 6;
  const SLOPE = 0.5; // top slopes down toward the front
  const ZF = CZ + BH; // 70
  const OX = 76; // half width of the drawer opening
  const OY0 = 54;
  const OY1 = 204;
  const FX = A - RC; // flat front half width, 100

  // vertical profile of the pod, bottom to top
  const prof = [
    { y: 0, inset: 24, w: 0 },
    { y: 5, inset: 12, w: 0 },
    { y: 14, inset: 4, w: 0 },
    { y: 40, inset: 0, w: 0 },
    { y: 220, inset: 0, w: 0 },
  ];
  for (let k = 1; k <= 5; k++) {
    const t = ((k / 5) * Math.PI) / 2;
    prof.push({ y: 220 + 100 * Math.sin(t), inset: 46 * (1 - Math.cos(t)), w: Math.sin(t) });
  }
  const drop = (z) => Math.max(0, SLOPE * (z - CZ));

  // arc length round the plan, and up the side profile (for texture coordinates)
  const base = outline(A, BH, RC, CZ, SEG);
  const Lc = [0];
  for (let j = 1; j < base.length; j++)
    Lc.push(Lc[j - 1] + Math.hypot(base[j].x - base[j - 1].x, base[j].z - base[j - 1].z));
  const P = Lc[Lc.length - 1];
  const sk = [0];
  for (let k = 1; k < prof.length; k++)
    sk.push(sk[k - 1] + Math.hypot(prof[k].inset - prof[k - 1].inset, prof[k].y - prof[k - 1].y));
  const S = sk[sk.length - 1];
  const sOf = (y) => sk[3] + (y - 40);
  const L14 = Lc[14];
  const frontL = (x) => L14 + (FX - x);
  // ---------------- texture ----------------
  const cv = document.createElement("canvas");
  cv.width = cv.height = AW;
  const main = cv.getContext("2d");
  let g = main;
  g.fillStyle = "#222";
  g.fillRect(0, 0, AW, AW);
  const CREAM = "#d2c8a0";

  const clip = (r) => {
    g.save();
    g.beginPath();
    g.rect(r[0], r[1], r[2], r[3]);
    g.clip();
  };
  const blob = (x, y, rx, ry, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, 1);
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gg.addColorStop(0, `rgba(${col},${a})`);
    gg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gg;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
    void gr;
  };
  const speckle = (n, w, h, cols, amin, amax, s0, s1) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${cols[(rnd() * cols.length) | 0]},${rr(amin, amax)})`;
      const sz = rr(s0, s1);
      g.fillRect(rr(0, w), rr(0, h), sz, sz * rr(0.6, 1.6));
    }
  };


  // --- body sides, painted on their own canvas in millimetres: x along the plan, y up the profile
  const PAD = 6;
  const off = document.createElement("canvas");
  off.width = R.body[2] - 2 * PAD;
  off.height = R.body[3];

  g = off.getContext("2d");
  g.setTransform(off.width / P, 0, 0, -off.height / S, 0, off.height);
  g.fillStyle = CREAM;
  g.fillRect(0, 0, P, S);
  for (let i = 0; i < 70; i++) {
    const bx = rr(0, P), by = rr(0, S), brx = rr(12, 50), bry = rr(8, 30), bc = rnd() < 0.5 ? "120,95,45" : "90,80,60", ba = rr(0.05, 0.14);
    for (const o of [-P, 0, P]) blob(bx + o, by, brx, bry, bc, ba);
  }
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, "rgba(40,30,20,0.7)");
  grad.addColorStop(0.1, "rgba(60,45,30,0.3)");
  grad.addColorStop(0.28, "rgba(60,45,30,0)");
  grad.addColorStop(0.85, "rgba(60,45,30,0)");
  grad.addColorStop(1, "rgba(80,60,30,0.3)");
  g.fillStyle = grad;
  g.fillRect(0, 0, P, S);
  speckle(1500, P, S, ["40,30,20", "70,55,35", "120,100,60"], 0.08, 0.3, 0.3, 1.0);
  for (let i = 0; i < 45; i++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(255,250,230,0.25)" : "rgba(50,40,30,0.3)";
    g.lineWidth = 0.35;
    g.beginPath();
    const x = rr(0, P);
    const y = rr(0, S);
    const a = rr(0, Math.PI);
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * rr(8, 40), y + Math.sin(a) * rr(8, 40));
    g.stroke();
  }
  // shell seam near the top of the wall
  g.fillStyle = "rgba(60,50,35,0.4)";
  g.fillRect(0, sOf(212), P, 0.9);
  // rust round the foot
  for (let i = 0; i < 70; i++) {
    const x = rr(0, P);
    const y = rr(0, 22);
    g.fillStyle = `rgba(${rr(130, 170) | 0},${rr(60, 85) | 0},25,${rr(0.2, 0.6)})`;
    g.beginPath();
    g.ellipse(x, y, rr(0.8, 3.5), rr(0.8, 3), 0, 0, 7);
    g.fill();
  }
  // burnt-on grease round the drawer opening and the strips above and below it
  const gx = (x) => frontL(x);
  for (let i = 0; i < 16; i++) {
    const x = rr(-95, 95);
    const len = rr(10, 44);
    const w = rr(1.5, 4.5);
    g.fillStyle = `rgba(48,30,14,${rr(0.55, 0.85)})`;
    g.fillRect(gx(x) - w / 2, sOf(220) - len, w, len);
    g.beginPath();
    g.arc(gx(x), sOf(220) - len, w * 0.75, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 160; i++) {
    const side = rnd();
    let x;
    let y;
    if (side < 0.35) {
      x = rr(-100, 100);
      y = rr(200, 220);
    } else if (side < 0.6) {
      x = rr(-100, 100);
      y = rr(40, 58);
    } else {
      x = (rnd() < 0.5 ? -1 : 1) * rr(74, 100);
      y = rr(54, 204);
    }
    g.fillStyle = `rgba(${rr(30, 70) | 0},${rr(18, 40) | 0},10,${rr(0.35, 0.8)})`;
    g.beginPath();
    g.arc(gx(x), sOf(y), rr(0.5, 2.2), 0, 7);
    g.fill();
  }
  blob(gx(-60), sOf(47), 50, 8, "50,32,14", 0.6);
  blob(gx(70), sOf(212), 40, 7, "50,32,14", 0.5);
  // a printed rating plate on the right side, words invented
  const Lrs = (Lc[7] + Lc[8]) / 2;
  const ly = sOf(110);
  g.fillStyle = "#e6e1cf";
  g.fillRect(Lrs - 27, ly, 54, 34);
  g.strokeStyle = "rgba(90,85,70,0.8)";
  g.lineWidth = 0.6;
  g.strokeRect(Lrs - 27, ly, 54, 34);
  g.fillStyle = "rgba(60,58,50,0.85)";
  for (let i = 0; i < 6; i++) g.fillRect(Lrs - 24, ly + 5 + i * 4.2, rr(22, 40), 1.4);
  for (let i = 0; i < 22; i++) g.fillRect(Lrs + 6 + i * 0.9, ly + 2, rr(0.3, 0.7), 5);
  g.save();
  g.translate(Lrs - 24, ly + 31);
  g.scale(1, -1);
  g.font = "bold 5px sans-serif";
  g.fillText("AIR 4.2L", 0, 0);
  g.restore();
  blob(Lrs + 10, ly + 8, 22, 14, "90,60,25", 0.45);
  // a scorch mark on the left side
  blob(Lc[21] / 2 + Lc[22] / 2, sOf(90), 30, 34, "60,45,30", 0.35);

  // lay the side painting round the pod, the seam moved to the back right corner, wrapped into the margins
  g = main;
  clip(R.body);
  {
    const W = off.width;
    const x0 = R.body[0] + PAD - Math.round((Lc[1] / P) * W);
    for (const o of [-1, 0, 1, 2]) g.drawImage(off, x0 + o * W, R.body[1], W, R.body[3]);
  }
  g.restore();

  // --- top
  clip(R.top);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const tx = R.top[0];
  const ty = R.top[1];
  g.fillStyle = CREAM;
  g.fillRect(tx, ty, R.top[2], R.top[3]);
  for (let i = 0; i < 30; i++) blob(tx + rr(0, 320), ty + rr(0, 244), rr(15, 50), rr(10, 30), "110,90,45", rr(0.05, 0.14));
  // exhaust slots across the back
  g.fillStyle = "#2a241c";
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 14; i++) {
      g.fillRect(tx + 34 + i * 18, ty + 16 + row * 11, 12, 4.5);
    }
  g.fillStyle = "rgba(255,255,240,0.25)";
  g.fillRect(tx + 28, ty + 10, 264, 1.5);
  g.fillStyle = "rgba(60,50,35,0.4)";
  g.fillRect(tx + 28, ty + 56, 264, 1.5);
  // the dark seat of the control plate and grease round it
  for (let i = 0; i < 10; i++) blob(tx + rr(40, 280), ty + rr(110, 240), rr(8, 28), rr(6, 18), "50,32,14", rr(0.3, 0.6));
  speckle(900, 320, 244, ["40,30,20", "100,80,50"], 0.1, 0.4, 0.8, 2.4);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${rr(40, 70) | 0},25,10,${rr(0.4, 0.8)})`;
    g.beginPath();
    g.arc(tx + rr(10, 310), ty + rr(150, 240), rr(1, 4), 0, 7);
    g.fill();
  }
  g.restore();

  // --- control plate with a cracked screen
  clip(R.panel);
  g.setTransform(1, 0, 0, 1, R.panel[0], R.panel[1]);
  g.fillStyle = "#18191b";
  g.fillRect(0, 0, 384, 184);
  g.fillStyle = "rgba(255,255,255,0.08)";
  g.fillRect(0, 0, 384, 3);
  g.fillStyle = "#070d11";
  g.fillRect(16, 22, 214, 140);
  const sg = g.createLinearGradient(0, 22, 214, 162);
  sg.addColorStop(0, "rgba(40,80,90,0.30)");
  sg.addColorStop(0.5, "rgba(10,20,25,0.0)");
  sg.addColorStop(1, "rgba(60,90,80,0.18)");
  g.fillStyle = sg;
  g.fillRect(16, 22, 214, 140);
  g.fillStyle = "rgba(110,190,180,0.20)";
  g.font = "bold 62px monospace";
  g.fillText("180", 36, 92);
  g.font = "bold 36px monospace";
  g.fillText("15:00", 40, 140);
  g.font = "20px monospace";
  g.fillText("C", 168, 60);
  // six preset buttons and a power button
  for (let i = 0; i < 6; i++) {
    const cx = 270 + (i % 3) * 38;
    const cy = 56 + ((i / 3) | 0) * 44;
    g.fillStyle = "#2b2d31";
    g.beginPath();
    g.arc(cx, cy, 15, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(160,160,150,0.35)";
    g.lineWidth = 2;
    g.stroke();
    g.strokeStyle = "rgba(190,190,180,0.35)";
    g.lineWidth = 2.4;
    g.beginPath();
    if (i % 3 === 0) {
      g.moveTo(cx - 7, cy - 4);
      g.bezierCurveTo(cx - 2, cy - 9, cx + 2, cy + 1, cx + 7, cy - 4);
      g.moveTo(cx - 7, cy + 4);
      g.bezierCurveTo(cx - 2, cy - 1, cx + 2, cy + 9, cx + 7, cy + 4);
    } else if (i % 3 === 1) {
      g.moveTo(cx - 7, cy);
      g.lineTo(cx + 3, cy - 5);
      g.lineTo(cx + 3, cy + 5);
      g.closePath();
      g.moveTo(cx + 3, cy);
      g.lineTo(cx + 8, cy - 4);
      g.moveTo(cx + 3, cy);
      g.lineTo(cx + 8, cy + 4);
    } else {
      g.arc(cx, cy, 7, 0, 7);
      g.moveTo(cx, cy);
      g.lineTo(cx, cy - 5);
    }
    g.stroke();
  }
  g.fillStyle = "#4a2622";
  g.beginPath();
  g.arc(350, 100, 16, 0, 7);
  g.fill();
  g.strokeStyle = "rgba(220,170,160,0.45)";
  g.lineWidth = 2.6;
  g.beginPath();
  g.arc(350, 100, 7, -1.1, 4.25);
  g.moveTo(350, 90);
  g.lineTo(350, 100);
  g.stroke();
  // the crack: lines running out from where something hit it, and rings across them
  const ix = 150;
  const iy = 78;
  g.lineCap = "round";
  const spokes = [];
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2 + rr(-0.2, 0.2);
    const len = rr(60, 150);
    spokes.push([a, len]);
    g.strokeStyle = `rgba(235,240,240,${rr(0.55, 0.9)})`;
    g.lineWidth = rr(0.8, 1.8);
    g.beginPath();
    let x = ix;
    let y = iy;
    g.moveTo(x, y);
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const aa = a + rr(-0.12, 0.12);
      x += (Math.cos(aa) * len) / steps;
      y += (Math.sin(aa) * len) / steps;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let ring = 1; ring <= 3; ring++) {
    g.strokeStyle = `rgba(235,240,240,${0.55 - ring * 0.1})`;
    g.lineWidth = 1;
    g.beginPath();
    for (let k = 0; k <= 11; k++) {
      const [a, len] = spokes[k % 11];
      const d = ring * 20 + rr(-3, 3);
      const x = ix + Math.cos(a) * Math.min(d, len);
      const y = iy + Math.sin(a) * Math.min(d, len);
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  g.fillStyle = "rgba(0,0,0,0.9)";
  g.beginPath();
  g.moveTo(ix - 8, iy - 4);
  g.lineTo(ix + 5, iy - 10);
  g.lineTo(ix + 10, iy + 4);
  g.lineTo(ix - 2, iy + 10);
  g.closePath();
  g.fill();
  speckle(300, 384, 184, ["200,205,205"], 0.05, 0.2, 0.5, 1.4);
  blob(60, 170, 70, 20, "60,40,18", 0.5);
  blob(330, 20, 40, 14, "60,40,18", 0.4);
  g.restore();

  // --- drawer front, 196 x 180 mm over 320 x 300 px
  clip(R.drawer);
  g.setTransform(1, 0, 0, 1, R.drawer[0], R.drawer[1]);
  g.fillStyle = CREAM;
  g.fillRect(0, 0, 320, 300);
  for (let i = 0; i < 30; i++) blob(rr(0, 320), rr(0, 300), rr(20, 60), rr(15, 40), rnd() < 0.5 ? "120,95,45" : "90,80,60", rr(0.06, 0.15));
  g.fillStyle = "rgba(50,40,30,0.5)";
  g.fillRect(0, 0, 320, 4);
  g.fillRect(0, 296, 320, 4);
  // printed air-flow marks and a rating
  g.strokeStyle = "rgba(90,86,74,0.7)";
  g.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(112, 190 + i * 18);
    g.bezierCurveTo(140, 175 + i * 18, 170, 205 + i * 18, 208, 190 + i * 18);
    g.stroke();
  }
  g.fillStyle = "rgba(90,86,74,0.75)";
  g.font = "bold 20px sans-serif";
  g.fillText("4.2 L", 125, 258);
  // burnt-on grease: heavy streaks from the top and splashes
  for (let i = 0; i < 14; i++) {
    const x = rr(10, 310);
    const len = rr(30, 150);
    const w = rr(4, 11);
    g.fillStyle = `rgba(46,28,12,${rr(0.5, 0.85)})`;
    g.fillRect(x, 0, w, len);
    g.beginPath();
    g.arc(x + w / 2, len, w * 0.75, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${rr(30, 70) | 0},${rr(18, 40) | 0},10,${rr(0.25, 0.6)})`;
    g.beginPath();
    g.arc(rr(0, 320), rr(0, 300), rr(0.8, 2.6), 0, 7);
    g.fill();
  }
  blob(160, 20, 120, 40, "40,24,10", 0.6);
  speckle(900, 320, 300, ["40,30,20", "110,90,55"], 0.08, 0.3, 0.6, 1.6);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(255,250,230,0.3)" : "rgba(40,30,20,0.35)";
    g.lineWidth = 0.7;
    g.beginPath();
    const x = rr(0, 320);
    const y = rr(0, 300);
    const a = rr(0, Math.PI);
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * rr(10, 50), y + Math.sin(a) * rr(10, 50));
    g.stroke();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${rr(130, 170) | 0},${rr(60, 85) | 0},25,${rr(0.25, 0.6)})`;
    g.beginPath();
    g.arc(rr(0, 320), rr(250, 300), rr(1, 4), 0, 7);
    g.fill();
  }
  // the slab's rounded front edge, painted: a light line inside a dark one
  g.lineWidth = 4;
  g.strokeStyle = "rgba(255,252,232,0.2)";
  g.beginPath();
  g.roundRect(7, 7, 306, 286, 32);
  g.stroke();
  g.strokeStyle = "rgba(40,30,20,0.65)";
  g.beginPath();
  g.roundRect(2, 2, 316, 296, 36);
  g.stroke();
  g.restore();

  // --- handle, dark plastic
  clip(R.handle);
  g.setTransform(1, 0, 0, 1, R.handle[0], R.handle[1]);
  g.fillStyle = "#2a2a2c";
  g.fillRect(0, 0, 192, 64);
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fillRect(0, 12, 192, 4);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = `rgba(60,38,16,${rr(0.4, 0.8)})`;
    g.fillRect(rr(0, 190), 0, rr(2, 6), rr(20, 64));
  }
  speckle(300, 192, 64, ["150,140,120", "10,10,10"], 0.1, 0.3, 0.6, 1.6);
  g.restore();

  // --- the cavity inside the pod, near black
  clip(R.cavity);
  g.setTransform(1, 0, 0, 1, R.cavity[0], R.cavity[1]);
  g.fillStyle = "#0e0b09";
  g.fillRect(0, 0, 192, 64);
  for (let i = 0; i < 8; i++) blob(rr(0, 192), rr(0, 64), rr(15, 40), rr(8, 20), "70,45,20", rr(0.15, 0.35));
  g.restore();

  // --- copper and grey for the cut end of the cord
  clip(R.misc);
  g.setTransform(1, 0, 0, 1, R.misc[0], R.misc[1]);
  g.fillStyle = "#b9743c";
  g.fillRect(0, 0, 40, 64);
  g.fillStyle = "#8d8a82";
  g.fillRect(40, 0, 40, 64);
  g.fillStyle = "#c9bf98";
  g.fillRect(88, 0, 40, 64);
  g.restore();

  // --- basket floor: perforated sheet with burnt-on crust
  clip(R.tray);
  g.setTransform(1, 0, 0, 1, R.tray[0], R.tray[1]);
  g.fillStyle = "#585b5d";
  g.fillRect(0, 0, 310, 300);
  g.fillStyle = "#0c0c0c";
  for (let row = 0; row < 21; row++)
    for (let col = 0; col < 21; col++) {
      const x = 14 + col * 14 + (row % 2) * 7;
      const y = 14 + row * 13;
      if (x > 296 || y > 290) continue;
      g.beginPath();
      g.arc(x, y, 3.8, 0, 7);
      g.fill();
    }
  g.fillStyle = "rgba(25,22,20,0.55)";
  g.fillRect(0, 0, 310, 10);
  g.fillRect(0, 290, 310, 10);
  g.fillRect(0, 0, 10, 300);
  g.fillRect(300, 0, 10, 300);
  for (let i = 0; i < 26; i++) blob(rr(0, 310), rr(0, 300), rr(10, 38), rr(8, 28), rnd() < 0.7 ? "34,20,8" : "12,10,8", rr(0.5, 0.9));
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${rr(90, 140) | 0},${rr(55, 85) | 0},25,${rr(0.4, 0.8)})`;
    g.beginPath();
    g.arc(rr(10, 300), rr(10, 290), rr(1, 4.5), 0, 7);
    g.fill();
  }
  for (let i = 0; i < 8; i++) blob(rr(0, 310), rr(0, 300), rr(12, 30), rr(6, 14), "210,170,80", 0.12);
  g.restore();

  // --- basket walls
  clip(R.wall);
  g.setTransform(1, 0, 0, 1, R.wall[0], R.wall[1]);
  g.fillStyle = "#5c5f60";
  g.fillRect(0, 0, 320, 200);
  for (let i = 0; i < 22; i++) {
    g.fillStyle = `rgba(48,30,12,${rr(0.35, 0.75)})`;
    g.fillRect(rr(0, 316), rr(0, 40), rr(3, 9), rr(40, 160));
  }
  for (let i = 0; i < 14; i++) blob(rr(0, 320), rr(60, 200), rr(15, 40), rr(10, 30), "30,18,8", rr(0.4, 0.7));
  speckle(700, 320, 200, ["20,16,12", "150,120,70", "200,200,200"], 0.1, 0.4, 0.6, 2);
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(220,220,215,0.35)" : "rgba(20,20,20,0.4)";
    g.lineWidth = 0.8;
    g.beginPath();
    const x = rr(0, 320);
    const y = rr(0, 200);
    g.moveTo(x, y);
    g.lineTo(x + rr(-40, 40), y + rr(-10, 10));
    g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.fillRect(0, 0, 320, 3);
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------------- geometry ----------------
  const body = new B();

  // the pod: seven bands, each corner in three pieces, shaded from the round shape
  const PIECES = 3;
  const sh = (deg) => {
    const t = (deg * Math.PI) / 180;
    const k = Math.min(4, Math.floor(deg / 18));
    const s = sk[4 + k] + ((deg - 18 * k) / 18) * ((sk[5 + k] ?? sk[4 + k]) - sk[4 + k]);
    return {
      y: 220 + 100 * Math.sin(t), inset: 46 * (1 - Math.cos(t)), w: Math.sin(t), s,
      d: [46 * Math.sin(t), 100 * Math.cos(t), Math.cos(t)],
    };
  };
  const low = (y, inset, s, di, dy) => ({ y, inset, w: 0, s, d: [di, dy, 0] });
  const rings = [
    low(0, 24, 0, -12, 5),
    low(10, 6.5, sk[1] + 0.6 * (sk[2] - sk[1]), -8, 9),
    low(40, 0, sk[3], 0, 1),
    low(220, 0, sk[4], 0, 1),
    sh(30),
    sh(55),
    sh(74),
    sh(90),
  ];
  const at = (c, th, inset, y, w) => {
    const sx = c < 2 ? 1 : -1;
    const sz = c === 1 || c === 2 ? 1 : -1;
    const x = sx * (A - inset - RC) + RC * Math.cos(th);
    const z = CZ + sz * (BH - inset - RC) + RC * Math.sin(th);
    return V(x, y - w * drop(z), z);
  };
  const plan = [];
  for (let c = 0; c < 4; c++)
    for (let i = 0; i <= PIECES; i++) {
      const th = ((-90 + 90 * c + (90 * i) / PIECES) * Math.PI) / 180;
      plan.push({ c, th, L: Lc[1 + c * (SEG + 1) + i * (SEG / PIECES)] });
    }
  const N = plan.length;
  for (const r of rings)
    r.v = plan.map(({ c, th }) => {
      const p = at(c, th, r.inset, r.y, r.w);
      const along = at(c, th + 1e-3, r.inset, r.y, r.w).sub(at(c, th - 1e-3, r.inset, r.y, r.w));
      const [di, dy, dw] = r.d;
      const e = 1e-4;
      const up = at(c, th, r.inset + e * di, r.y + e * dy, r.w + e * dw).sub(at(c, th, r.inset - e * di, r.y - e * dy, r.w - e * dw));
      return { p, n: up.cross(along).normalize() };
    });
  const bu = (L, s) => [(R.body[0] + PAD + ((L - Lc[1]) / P) * (R.body[2] - 2 * PAD)) / AW, 1 - (R.body[1] + (1 - s / S) * R.body[3]) / AW];
  const FR = 2 * PIECES + 1; // the last point of the front right corner: the flat front runs from here to the next
  for (let k = 0; k < rings.length - 1; k++)
    for (let j = 0; j < N; j++) {
      if (k === 2 && j === FR) continue; // the front face, with its opening
      const q = (j + 1) % N;
      const Lq = plan[q].L + (q === 0 ? P : 0);
      const a = rings[k];
      const b = rings[k + 1];
      body.poly(
        [a.v[j].p, b.v[j].p, b.v[q].p, a.v[q].p],
        [bu(plan[j].L, a.s), bu(plan[j].L, b.s), bu(Lq, b.s), bu(Lq, a.s)],
        [a.v[j].n, b.v[j].n, b.v[q].n, a.v[q].n]
      );
    }

  // top, a fan round the point where the flat back breaks into the slope
  {
    const top = rings[rings.length - 1].v;
    const topUV = (p) => U(R.top, (p.x + 94) / 188, Math.min(1, Math.max(0, (p.z + 119) / 143)));
    const c = V(0, 320, CZ);
    const cn = V(0, 1, 0).add(V(0, 1, SLOPE).normalize()).normalize();
    for (let j = 0; j < N; j++) {
      const a = top[j];
      const b = top[(j + 1) % N];
      body.poly([a.p, c, b.p], [topUV(a.p), topUV(c), topUV(b.p)], [a.n, cn, b.n]);
    }
  }
  // underside
  {
    const cu = U(R.cavity, 0.5, 0.5);
    const foot = rings[0].v.map((o) => o.p);
    body.poly(foot, foot.map(() => cu));
  }

  // front face: a frame round the drawer opening, sharing the pod's corners
  {
    const fu = (p) => bu(L14 + (FX - p.x), sOf(p.y));
    const l = FR + 1;
    const o = [rings[2].v[l].p, rings[2].v[FR].p, rings[3].v[FR].p, rings[3].v[l].p]; // bottom left, bottom right, top right, top left
    const n = [V(-OX, OY0, ZF), V(OX, OY0, ZF), V(OX, OY1, ZF), V(-OX, OY1, ZF)];
    for (let i = 0; i < 4; i++) {
      const pts = [o[i], o[(i + 1) % 4], n[(i + 1) % 4], n[i]];
      body.poly(pts, pts.map(fu), pts.map(() => V(0, 0, 1)));
    }
  }

  // the dark box the drawer slides into
  const rect = (r) => [U(r, 0, 1), U(r, 1, 1), U(r, 1, 0), U(r, 0, 0)];
  const quad = (b, r, ...pts) => b.poly(pts.map((p) => V(...p)), rect(r));
  const CB = ZF - 130;
  quad(body, R.cavity, [-OX, OY0, ZF], [-OX, OY0, CB], [-OX, OY1, CB], [-OX, OY1, ZF]);
  quad(body, R.cavity, [OX, OY0, CB], [OX, OY0, ZF], [OX, OY1, ZF], [OX, OY1, CB]);
  quad(body, R.cavity, [-OX, OY1, CB], [OX, OY1, CB], [OX, OY1, ZF], [-OX, OY1, ZF]);
  quad(body, R.cavity, [-OX, OY0, ZF], [OX, OY0, ZF], [OX, OY0, CB], [-OX, OY0, CB]);
  quad(body, R.cavity, [-OX, OY0, CB], [OX, OY0, CB], [OX, OY1, CB], [-OX, OY1, CB]);

  // cut cord on the back: three sides, the one against the wall left out
  {
    const path = [[-31, 58], [-7, 53], [33, 53], [62, 67], [72, 93], [58, 116], [32, 124]];
    const r = 4.7;
    const view = V(0, 0, -1);
    const dir = path.slice(1).map((p, i) => V(p[0] - path[i][0], p[1] - path[i][1], 0).normalize());
    const ring = path.map((p, i) => {
      const a = dir[Math.max(i - 1, 0)];
      const t = a.clone().add(dir[Math.min(i, dir.length - 1)]).normalize();
      const side = t.clone().cross(view);
      const c = V(p[0], p[1], -167.5);
      const half = side.clone().multiplyScalar((r * 0.866) / t.dot(a));
      return [
        { p: c.clone().add(half).addScaledVector(view, -r / 2), n: side.clone() },
        { p: c.clone().addScaledVector(view, r), n: view },
        { p: c.clone().sub(half).addScaledVector(view, -r / 2), n: side.clone().negate() },
      ];
    });
    const cu = (k, i) => U(R.handle, [0.1, 0.5, 0.9][k], i / (path.length - 1));
    for (let i = 0; i < path.length - 1; i++)
      for (let k = 0; k < 2; k++) {
        const v = [ring[i][k], ring[i + 1][k], ring[i + 1][k + 1], ring[i][k + 1]];
        const out = v.reduce((s, o) => s.add(o.n), V(0, 0, 0));
        body.facing(out, v.map((o) => o.p), [cu(k, i), cu(k, i + 1), cu(k + 1, i + 1), cu(k + 1, i)], v.map((o) => o.n));
      }
    const end = ring[ring.length - 1];
    const cop = U([R.misc[0], R.misc[1], 40, 64], 0.5, 0.5);
    body.facing(dir[dir.length - 1], end.map((o) => o.p), [cop, cop, cop]);
    const blunt = cu(1, 0);
    body.facing(dir[0].clone().negate(), ring[0].map((o) => o.p), [blunt, blunt, blunt]);
  }

  // control plate: one face just proud of the slope
  const plate = new B();
  {
    const zc = -3;
    const o = V(0, 320 - SLOPE * (zc - CZ), zc);
    const up = V(0, SLOPE, -1).normalize();
    const nrm = V(1, 0, 0).cross(up);
    const pts = [[-62, -28], [62, -28], [62, 28], [-62, 28]];
    plate.poly(
      pts.map(([x, y]) => o.clone().add(V(x, 0, 0)).addScaledVector(up, y).addScaledVector(nrm, 1.3)),
      pts.map(([x, y]) => U(R.panel, (x + 62) / 124, (28 - y) / 56))
    );
  }

  // drawer front: a rounded slab, two pieces to a corner
  const front = new B();
  const zb = ZF + 55;
  const zt = zb + 20;
  {
    const pts = rrect(0, 126, 98, 90, 22, 2);
    const nrm = pts.map((_, j) => {
      const t = ((-90 + 90 * ((j / 3) | 0) + 45 * (j % 3)) * Math.PI) / 180;
      return V(Math.cos(t), Math.sin(t), 0);
    });
    const sf = (p) => U(R.drawer, (p.x + 98) / 196, Math.min(1, Math.max(0, (216 - p.y) / 180)));
    const sw = U(R.swatch, 0.5, 0.5);
    const f = pts.map((q) => V(q[0], q[1], zt));
    const k = pts.map((q) => V(q[0], q[1], zb));
    front.poly(f, f.map(sf));
    front.poly([...k].reverse(), k.map(() => sw));
    for (let j = 0; j < pts.length; j++) {
      const m = (j + 1) % pts.length;
      front.poly([k[j], k[m], f[m], f[j]], [sw, sw, sw, sw], [nrm[j], nrm[m], nrm[m], nrm[j]]);
    }
  }
  // handle: a six sided bar on two three sided posts
  {
    const hy = 188;
    const zbar = zt + 13;
    const bar = (p0, p1, r, sides, a0, caps) => {
      const axis = p1.clone().sub(p0).normalize();
      const e1 = Math.abs(axis.x) > 0.9 ? V(0, 1, 0) : V(1, 0, 0);
      const e2 = axis.clone().cross(e1);
      const n = [];
      for (let j = 0; j < sides; j++) {
        const t = a0 + (j / sides) * Math.PI * 2;
        n.push(e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t)));
      }
      const lo = n.map((d) => p0.clone().addScaledVector(d, r));
      const hi = n.map((d) => p1.clone().addScaledVector(d, r));
      for (let j = 0; j < sides; j++) {
        const m = (j + 1) % sides;
        front.facing(n[j].clone().add(n[m]), [lo[j], lo[m], hi[m], hi[j]],
          [U(R.handle, j / sides, 0), U(R.handle, (j + 1) / sides, 0), U(R.handle, (j + 1) / sides, 1), U(R.handle, j / sides, 1)],
          [n[j], n[m], n[m], n[j]]);
      }
      if (caps) {
        const c = U(R.handle, 0.5, 0.5);
        front.facing(axis.clone().negate(), lo, lo.map(() => c));
        front.facing(axis, hi, hi.map(() => c));
      }
    };
    bar(V(-62, hy, zbar), V(62, hy, zbar), 7.6, 6, 0, true);
    for (const x of [-48, 48]) bar(V(x, hy, zt - 1), V(x, hy, zbar), 6.6, 3, Math.PI / 2, false);
  }

  // the basket: thin walls, outside and inside meeting in one edge at the top
  const tray = new B();
  {
    const x0 = -70, x1 = 70, y0 = 62, y1 = 185, z0 = -10, z1 = zb, t = 3;
    const a = x0 + t, b = x1 - t, f = y0 + t, k = z0 + t;
    const wall = R.wall;
    quad(tray, wall, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    quad(tray, wall, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    quad(tray, wall, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    quad(tray, wall, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    const fl = (p) => U(R.tray, (p.x + 67) / 134, Math.min(1, Math.max(0, (p.z + 7) / 129)));
    const floor = [V(a, f, z1), V(b, f, z1), V(b, f, k), V(a, f, k)];
    tray.poly(floor, floor.map(fl));
    quad(tray, wall, [a, f, z1], [a, f, k], [x0, y1, z0], [x0, y1, z1]);
    quad(tray, wall, [b, f, k], [b, f, z1], [x1, y1, z1], [x1, y1, z0]);
    quad(tray, wall, [a, f, k], [b, f, k], [x1, y1, z0], [x0, y1, z0]);
    quad(tray, wall, [b, f, z1 - 2], [a, f, z1 - 2], [x0, y1, z1 - 2], [x1, y1, z1 - 2]);
  }

  const mMain = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.02 });
  const mTray = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.4 });
  const mPanel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.1 });
  const mesh = (b, m, name) => {
    const o = new THREE.Mesh(b.geo(), m);
    o.name = name;
    return o;
  };
  const drawer = new THREE.Group();
  drawer.name = "drawer";
  drawer.add(mesh(front, mMain, "drawer front"), mesh(tray, mTray, "basket"));
  const grp = new THREE.Group();
  grp.add(mesh(body, mMain, "body"), mesh(plate, mPanel, "panel"), drawer);
  grp.name = "air fryer";
  return grp;
}
