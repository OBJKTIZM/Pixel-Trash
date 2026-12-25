// Wheel alignment console, abandoned. Metres, Y up, front +Z, one 1024 atlas.
import * as THREE from "three";

const S = 1024;
const PPM = 577; // texture pixels per metre on the big painted faces
const R = {
  front: [0, 0, 300, 473],
  side: [304, 0, 272, 473],
  glass: [580, 0, 320, 240],
  keys: [580, 244, 440, 134],
  headA: [580, 382, 128, 128],
  headB: [712, 382, 128, 128],
  headC: [844, 382, 128, 128],
  wheel: [580, 516, 80, 80],
  tread: [664, 516, 80, 40],
  steel: [750, 516, 120, 64],
  iron: [876, 516, 120, 64],
  plastic: [0, 480, 256, 200],
  vents: [260, 480, 256, 200],
  paint: [520, 600, 250, 240],
  shelf: [774, 600, 250, 200],
  inside: [0, 690, 200, 150],
  pc: [204, 690, 160, 120],
  wedge: [0, 850, 300, 42],
  book: [370, 690, 48, 88],
  kcase: [504, 690, 12, 120],
};

// ---------------------------------------------------------------- texture
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();

function soft(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function clip(g, [x, y, w, h], fn, pad = 2) {
  g.save();
  g.beginPath();
  g.rect(x - pad, y - pad, w + 2 * pad, h + 2 * pad);
  g.clip();
  fn(x, y, w, h);
  g.restore();
}

// plain old material: base, slow unevenness, fine grain
function plain(g, reg, col, grain = 7, uneven = 0.07) {
  clip(g, reg, (x, y, w, h) => {
    g.fillStyle = col;
    g.fillRect(x - 2, y - 2, w + 4, h + 4);
    const n = Math.ceil((w * h) / 2200);
    for (let i = 0; i < n; i++) {
      const dark = rnd() < 0.55;
      soft(g, x + rnd() * w, y + rnd() * h, rr(18, 60), dark ? "30,28,24" : "210,208,196", rr(0.3, 1) * uneven);
    }
    const d = g.getImageData(x - 2, y - 2, w + 4, h + 4);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = (rnd() + rnd() - 1) * grain;
      d.data[i] += v;
      d.data[i + 1] += v;
      d.data[i + 2] += v;
    }
    g.putImageData(d, x - 2, y - 2);
  });
}

// one continuous ragged rust film rising from a bottom edge (yb in pixels)
function rust(g, x0, x1, yb, hgt) {
  const k = [];
  for (let i = 0; i <= 60; i++) k.push(rr(0.35, 1) * (rnd() < 0.12 ? 1.7 : 1));
  const at = (x) => {
    const t = (x - x0) / 14;
    const i = Math.max(0, Math.floor(t)) % 59;
    const f = t - Math.floor(t);
    return (k[i] * (1 - f) + k[i + 1] * f) * hgt;
  };
  g.save();
  g.beginPath();
  g.rect(x0, yb - hgt * 3, x1 - x0, hgt * 3 + 3);
  g.clip();
  for (let x = x0; x <= x1; x += 2) {
    const h = at(x);
    const gr = g.createLinearGradient(0, yb, 0, yb - h);
    gr.addColorStop(0, "rgba(93,66,48,0.88)");
    gr.addColorStop(0.45, "rgba(102,77,58,0.55)");
    gr.addColorStop(1, "rgba(107,81,64,0)");
    g.fillStyle = gr;
    g.fillRect(x, yb - h, 2, h + 3);
  }
  for (let i = 0; i < (x1 - x0) * 3.2; i++) {
    const x = rr(x0, x1);
    const h = at(x);
    const u = rnd() * rnd();
    soft(g, x + rr(-3, 3), yb - u * h * 1.35, rr(1.5, 5), rnd() < 0.6 ? "95,70,54" : "107,81,64", rr(0.12, 0.38) * (1 - u * 0.6));
  }
  for (let i = 0; i < (x1 - x0) * 0.8; i++) {
    const x = rr(x0, x1);
    g.fillStyle = `rgba(62,44,34,${rr(0.15, 0.4)})`;
    g.fillRect(x, yb - rnd() * rnd() * at(x) * 0.7, 1.3, 1.3);
  }
  g.restore();
}

// painted groove with soft dark and light edges
function groove(g, x, y, w, h, a = 1) {
  g.lineWidth = 1.5;
  g.strokeStyle = `rgba(30,28,24,${0.35 * a})`;
  g.strokeRect(x, y, w, h);
  g.strokeStyle = `rgba(220,218,205,${0.16 * a})`;
  g.strokeRect(x + 1.5, y + 1.5, w, h);
}

function dot(g, x, y, r, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

function text(g, s, x, y, px, col, maxW, weight = "bold") {
  g.fillStyle = col;
  g.font = `${weight} ${px}px Arial, Helvetica, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, maxW);
}

const GREY = "#6f706a";

function atlas() {
  seed = 7;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = GREY;
  g.fillRect(0, 0, S, S);

  // cabinet front and sides, with the one blue band
  for (const reg of [R.front, R.side]) {
    plain(g, reg, GREY);
    const [x, y, w, h] = reg;
    const Y = (m) => y + (0.955 - m) * PPM;
    clip(g, [x, Y(0.644), w, Y(0.582) - Y(0.644)], (bx, by, bw, bh) => {
      plain(g, [bx, Math.round(by), bw, Math.round(bh)], "#4b5a69", 6, 0.06);
    }, 0);
  }
  {
    const [x, y, w] = R.front;
    const X = (m) => x + (m + 0.26) * PPM;
    const Y = (m) => y + (0.955 - m) * PPM;
    text(g, "4-WHEEL ALIGNMENT", X(0), Y(0.612), 24, "#b0a993", w - 40);
    // drawer face plates
    for (const [y0, y1, label] of [[0.792, 0.915, "CLAMPS  ·  LEADS"], [0.655, 0.778, "TARGETS  ·  MANUAL"]]) {
      groove(g, X(-0.226), Y(y1 - 0.01), 0.452 * PPM, (y1 - y0 - 0.02) * PPM, 0.8);
      g.fillStyle = "#a59f8b";
      g.fillRect(X(-0.11), Y(y0 + 0.064), 0.22 * PPM, 0.038 * PPM);
      text(g, label, X(0), Y(y0 + 0.045), 14, "#2d2b26", 0.205 * PPM);
    }
    // door: pressed panel, small warning plate
    groove(g, X(-0.19), Y(0.535), 0.38 * PPM, 0.33 * PPM);
    g.fillStyle = "#978257";
    g.fillRect(X(-0.085), Y(0.485), 0.17 * PPM, 0.075 * PPM);
    g.fillStyle = "#7d6b48";
    g.fillRect(X(-0.085), Y(0.485), 0.17 * PPM, 0.075 * PPM);
    text(g, "CAUTION", X(0), Y(0.466), 15, "#24221e", 90);
    text(g, "CHOCK WHEELS", X(0), Y(0.442), 10, "#24221e", 90);
    text(g, "BEFORE CLAMPING", X(0), Y(0.425), 10, "#24221e", 90);
    rust(g, x - 2, x + w + 2, Y(0.135), 0.058 * PPM);
    rust(g, X(-0.232), X(0.232), Y(0.165), 0.045 * PPM);
  }
  {
    const [x, y, w] = R.side;
    const Y = (m) => y + (0.955 - m) * PPM;
    groove(g, x + 22, Y(0.54), w - 44, 0.3 * PPM, 0.55);
    rust(g, x - 2, x + w + 2, Y(0.135), 0.062 * PPM);
  }

  // screen: dark glass, faint burnt-in car plan, one crack from the top right corner
  plain(g, R.glass, "#232a2b", 3, 0.05);
  clip(g, R.glass, (x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x + w * 0.7, y + h);
    gr.addColorStop(0, "rgba(150,170,175,0.20)");
    gr.addColorStop(0.45, "rgba(150,170,175,0.04)");
    gr.addColorStop(1, "rgba(0,0,0,0.15)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(140,165,150,0.16)";
    g.lineWidth = 3;
    g.strokeRect(x + 130, y + 62, 60, 128);
    g.strokeRect(x + 140, y + 92, 40, 58);
    for (const [wx, wy] of [[108, 68], [196, 68], [108, 150], [196, 150]]) {
      g.strokeRect(x + wx, y + wy, 16, 34);
      g.strokeRect(x + (wx < 160 ? wx - 76 : wx + 34), y + wy + 4, 58, 24);
    }
    text(g, "TOE   CAMBER   CASTER", x + w / 2, y + 30, 18, "rgba(140,165,150,0.30)", 280);
    const crack = (pts, w0, a) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const t = i / (pts.length - 1);
        g.lineWidth = w0 * (1 - t) + 0.25;
        g.strokeStyle = `rgba(165,178,178,${a * (1 - t * 0.6)})`;
        g.beginPath();
        g.moveTo(x + pts[i][0], y + pts[i][1]);
        g.lineTo(x + pts[i + 1][0], y + pts[i + 1][1]);
        g.stroke();
      }
    };
    crack([[320, 0], [297, 19], [271, 36], [252, 55], [222, 73], [200, 95], [170, 113], [150, 134], [121, 150], [99, 171], [72, 188], [52, 207]], 2.4, 0.85);
    crack([[297, 19], [290, 44], [281, 68], [276, 92]], 1.2, 0.6);
    crack([[320, 0], [288, 8], [256, 12], [226, 19]], 1.2, 0.55);
    soft(g, x + 318, y + 2, 16, "170,184,184", 0.45);
  });

  // keyboard: old-paper plastic, keys with their print worn off
  plain(g, R.keys, "#7f796a", 6, 0.08);
  clip(g, R.keys, (x, y) => {
    const rows = ["ESC 1 2 3 4 5 6 7 8 9 0 - BKSP", "TAB Q W E R T Y U I O P [ ]", "CAPS A S D F G H J K L ; ENTER", "SHIFT Z X C V B N M , . / SHIFT", "CTRL ALT  SPACE  ALT F1 F2 CTRL"];
    const gone = new Set(["W", "E", "A", "S", "D", "R", "T", "N", "I", "O", "L", "ENTER", "1", "2", "3", "4", "SPACE"]);
    rows.forEach((row, j) => {
      const ks = row.split(/ +/);
      const wt = ks.map((k) => (k === "SPACE" ? 5 : k.length > 2 ? 1.6 : 1));
      const u = 424 / wt.reduce((s, v) => s + v, 0);
      let px = x + 8;
      const py = y + 7 + j * 24.5;
      ks.forEach((k, i) => {
        const kw = wt[i] * u - 3;
        g.fillStyle = "rgba(38,34,28,0.75)";
        g.fillRect(px - 1, py - 1, kw + 2, 23);
        g.fillStyle = "#948d7b";
        g.fillRect(px, py, kw, 21);
        g.fillStyle = "rgba(225,220,200,0.35)";
        g.fillRect(px, py, kw, 2);
        g.fillStyle = "rgba(40,36,28,0.22)";
        g.fillRect(px, py + 17, kw, 4);
        if (gone.has(k)) {
          soft(g, px + kw / 2, py + 10, 13, "196,190,170", 0.5);
          if (rnd() < 0.3) text(g, k, px + kw / 2, py + 10, k.length > 1 ? 8 : 12, "rgba(50,46,38,0.2)", kw - 3);
        } else if (k !== "SPACE") text(g, k, px + kw / 2, py + 10, k.length > 1 ? 8 : 13, `rgba(40,36,30,${rr(0.55, 0.95)})`, kw - 3);
        px += wt[i] * u;
      });
    });
  });

  // sensor heads: face plate, hub, level vial and wheel position
  [["headA", "FL"], ["headB", "RL"], ["headC", "FR"]].forEach(([key, tag]) => {
    plain(g, R[key], "#43423f", 6, 0.08);
    const [x, y] = R[key];
    const cx = x + 64, cy = y + 64;
    dot(g, cx + 1, cy + 1.5, 54, "rgba(20,19,17,0.55)");
    dot(g, cx, cy, 53, "#85837c");
    for (let i = 0; i < 14; i++) soft(g, cx + rr(-38, 38), cy + rr(-38, 38), rr(10, 22), "60,56,50", 0.1);
    dot(g, cx, cy, 20, "#2f2e2b");
    dot(g, cx, cy, 11, "#62605c");
    dot(g, cx, cy, 4, "#2f2e2b");
    g.fillStyle = "#33322e";
    g.fillRect(cx - 22, cy - 43, 44, 15);
    g.fillStyle = "#7f8560";
    g.fillRect(cx - 17, cy - 40, 34, 9);
    dot(g, cx + 2, cy - 35.5, 4, "#b9bd9c");
    text(g, tag, cx, cy + 36, 24, "#1e1d1a", 50);
    dot(g, cx - 34, cy, 5, "#87473f");
    dot(g, cx + 34, cy, 5, "#66725f");
  });

  plain(g, R.wheel, "#31302e", 5, 0.07);
  {
    const [x, y] = R.wheel;
    dot(g, x + 40, y + 40, 23, "#1f1e1c");
    dot(g, x + 40, y + 40, 20, "#6d6b66");
    dot(g, x + 40, y + 40, 6, "#34332f");
  }
  plain(g, R.tread, "#333230", 6, 0.08);
  plain(g, R.steel, "#605e59", 7, 0.09);
  plain(g, R.iron, "#46443f", 6, 0.08);
  plain(g, R.plastic, "#54544f", 7, 0.07);
  plain(g, R.vents, "#4e4e4a", 7, 0.07);
  {
    const [x, y, w, h] = R.vents;
    for (let i = 0; i < 9; i++) {
      g.fillStyle = "rgba(20,20,18,0.7)";
      g.fillRect(x + 40, y + 34 + i * 15, w - 80, 5);
      g.fillStyle = "rgba(200,198,186,0.18)";
      g.fillRect(x + 40, y + 39 + i * 15, w - 80, 2);
    }
  }
  plain(g, R.paint, GREY);
  plain(g, R.shelf, GREY);
  {
    const [x, y, w, h] = R.shelf; // ribbed rubber mat
    g.fillStyle = "#3b3a37";
    g.fillRect(x + 18, y + 14, w - 36, h - 40);
    groove(g, x + 26, y + 22, w - 52, h - 56, 0.7);
    g.fillStyle = "#98927f";
    g.fillRect(x + 140, y + 66, 68, 90);
    text(g, "ADJUST", x + 174, y + 80, 13, "#35332e", 60);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = "rgba(53,51,46,0.55)";
      g.fillRect(x + 148, y + 92 + i * 10, rr(30, 52), 3);
    }
  }
  plain(g, R.inside, "#33332f", 5, 0.09);
  plain(g, R.pc, "#77725f", 6, 0.09);
  {
    const [x, y] = R.pc;
    g.fillStyle = "#2b2a26";
    g.fillRect(x + 14, y + 16, 90, 9);
    g.fillRect(x + 14, y + 36, 90, 9);
    dot(g, x + 130, y + 30, 8, "#3d3c38");
    for (let i = 0; i < 7; i++) g.fillRect(x + 16 + i * 11, y + 68, 4, 34);
  }
  plain(g, R.book, "#6f3a33", 6, 0.09);
  text(g, "SPECS", R.book[0] + 24, R.book[1] + 28, 13, "#b0a993", 40);
  text(g, "VOL. 2", R.book[0] + 24, R.book[1] + 48, 10, "#b0a993", 40);
  plain(g, R.kcase, "#837c6c", 6, 0.08);
  plain(g, R.wedge, GREY);
  {
    const [x, y, w] = R.wedge;
    groove(g, x + 8, y + 6, w - 16, 30, 0.7);
    dot(g, x + 30, y + 21, 6, "#87473f");
    dot(g, x + 50, y + 21, 6, "#66725f");
    text(g, "POWER", x + 92, y + 22, 11, "#24231f", 50);
    text(g, "UNIT 2  ·  230 V  6 A", x + 225, y + 22, 11, "#24231f", 120);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry
const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Build {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // convex polygon; uv in atlas pixels; `out` is any direction on the outer side
  poly(pts, uv, out, normals) {
    const fn = V(0, 0, 0);
    for (let i = 1; i < pts.length - 1; i++)
      fn.add(pts[i].clone().sub(pts[0]).cross(pts[i + 1].clone().sub(pts[0])));
    fn.normalize();
    const flip = fn.dot(out) < 0;
    if (flip) fn.negate();
    for (let i = 1; i < pts.length - 1; i++) {
      for (const k of flip ? [0, i + 1, i] : [0, i, i + 1]) {
        const n = normals ? normals[k] : fn;
        this.p.push(pts[k].x, pts[k].y, pts[k].z);
        this.n.push(n.x, n.y, n.z);
        this.u.push(uv[k][0] / S, 1 - uv[k][1] / S);
      }
    }
  }
  // planar face: fit its own extent into the middle of a region, at most `ppm` px/m
  face(pts, out, reg, ppm = PPM) {
    const ax = Math.abs(out.x), ay = Math.abs(out.y), az = Math.abs(out.z);
    const pr = ax >= ay && ax >= az ? (p) => [-Math.sign(out.x) * p.z, p.y]
      : ay >= az ? (p) => [p.x, -Math.sign(out.y) * p.z]
      : (p) => [Math.sign(out.z) * p.x, p.y];
    const q = pts.map(pr);
    const lo = [0, 1].map((i) => Math.min(...q.map((v) => v[i])));
    const hi = [0, 1].map((i) => Math.max(...q.map((v) => v[i])));
    const [x, y, w, h] = reg;
    const s = Math.min(ppm, (w - 2) / (hi[0] - lo[0] || 1), (h - 2) / (hi[1] - lo[1] || 1));
    const uv = q.map(([a, b]) => [x + w / 2 + (a - (lo[0] + hi[0]) / 2) * s, y + h / 2 - (b - (lo[1] + hi[1]) / 2) * s]);
    this.poly(pts, uv, out);
  }
  // eight-corner solid: c = [back0..3, front0..3] each as bottom-left, bottom-right, top-right, top-left
  hexa(c, regs, skip = "") {
    const [a, b, cc, d, e, f, g, h] = c;
    const mid = c.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(8);
    const faces = { back: [a, b, cc, d], front: [e, f, g, h], left: [a, e, h, d], right: [b, f, g, cc], bottom: [a, b, f, e], top: [d, cc, g, h] };
    for (const [name, pts] of Object.entries(faces)) {
      if (skip.includes(name)) continue;
      const out = pts.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(4).sub(mid);
      const reg = regs[name] || regs.all;
      this.face(pts, out, reg);
    }
  }
  box(x0, x1, y0, y1, z0, z1, regs, skip) {
    this.hexa([V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)], regs, skip);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// front-region mapping by world position (front face, drawers, door)
const fuv = (x, y) => [R.front[0] + (x + 0.26) * PPM, R.front[1] + (0.955 - y) * PPM];
function fquad(b, x0, x1, y0, y1, z) {
  b.poly([V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], [fuv(x0, y0), fuv(x1, y0), fuv(x1, y1), fuv(x0, y1)], V(0, 0, 1));
}

export default function make() {
  const map = atlas();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ map, roughness: 0.38, metalness: 0.05 });
  const root = new THREE.Group();
  root.name = "alignment machine";
  const add = (b, name, m = mat) => { const o = b.mesh(name, m); root.add(o); return o; };
  const all = (r) => ({ all: r });

  const W = 0.26, ZB = -0.26, ZF = 0.21, Y0 = 0.135, Y1 = 0.955;

  // ---- cabinet shell with an open lower compartment
  let b = new Build();
  for (const s of [-1, 1]) {
    const x = s * W;
    const su = (z, y) => [R.side[0] + (s > 0 ? ZF - z : z - ZB) * PPM, R.side[1] + (Y1 - y) * PPM];
    b.poly([V(x, Y0, ZB), V(x, Y0, ZF), V(x, Y1, ZF), V(x, Y1, ZB)], [su(ZB, Y0), su(ZF, Y0), su(ZF, Y1), su(ZB, Y1)], V(s, 0, 0));
  }
  {
    const bu = (x, y) => [R.side[0] + 1 + (W - x) / (2 * W) * (R.side[2] - 2), R.side[1] + (Y1 - y) * PPM];
    b.poly([V(-W, Y0, ZB), V(W, Y0, ZB), V(W, Y1, ZB), V(-W, Y1, ZB)], [bu(-W, Y0), bu(W, Y0), bu(W, Y1), bu(-W, Y1)], V(0, 0, -1));
  }
  b.face([V(-W, Y0, ZB), V(W, Y0, ZB), V(W, Y0, ZF), V(-W, Y0, ZF)], V(0, -1, 0), R.paint);
  const OX = 0.232, OY0 = 0.165, OY1 = 0.575, IZ = -0.12;
  fquad(b, -W, W, Y0, OY0, ZF);
  fquad(b, -W, -OX, OY0, OY1, ZF);
  fquad(b, OX, W, OY0, OY1, ZF);
  fquad(b, -W, W, OY1, Y1, ZF);
  b.face([V(-OX, OY0, IZ), V(OX, OY0, IZ), V(OX, OY1, IZ), V(-OX, OY1, IZ)], V(0, 0, 1), R.inside);
  b.face([V(-OX, OY0, IZ), V(-OX, OY0, ZF), V(-OX, OY1, ZF), V(-OX, OY1, IZ)], V(1, 0, 0), R.inside);
  b.face([V(OX, OY0, IZ), V(OX, OY0, ZF), V(OX, OY1, ZF), V(OX, OY1, IZ)], V(-1, 0, 0), R.inside);
  b.face([V(-OX, OY0, IZ), V(OX, OY0, IZ), V(OX, OY0, ZF), V(-OX, OY0, ZF)], V(0, 1, 0), R.inside);
  b.face([V(-OX, OY1, IZ), V(OX, OY1, IZ), V(OX, OY1, ZF), V(-OX, OY1, ZF)], V(0, -1, 0), R.inside);
  // inner shelf, the old computer on the floor of the bay, a data book above
  b.face([V(-OX, 0.385, IZ), V(OX, 0.385, IZ), V(OX, 0.385, 0.18), V(-OX, 0.385, 0.18)], V(0, 1, 0), R.steel);
  b.face([V(-OX, 0.367, 0.18), V(OX, 0.367, 0.18), V(OX, 0.385, 0.18), V(-OX, 0.385, 0.18)], V(0, 0, 1), R.steel);
  b.box(-0.03, 0.2, OY0, 0.335, IZ, 0.165, { all: R.iron, front: R.pc }, "back bottom");
  b.box(0.13, 0.21, 0.385, 0.535, IZ + 0.05, 0.15, { all: R.steel, front: R.book, right: R.book, left: R.book }, "back bottom");
  // stump of the broken lower hinge
  b.box(-0.248, -0.228, 0.2, 0.235, ZF, ZF + 0.012, all(R.steel), "back");
  add(b, "cabinet");

  // ---- drawers
  [[0.792, 0.915, "drawer_top"], [0.655, 0.778, "drawer_bottom"]].forEach(([y0, y1, name]) => {
    const d = new Build();
    const z = ZF + 0.014, x = 0.238;
    fquad(d, -x, x, y0, y1, z);
    d.box(-x, x, y0, y1, ZF, z, all(R.paint), "back front");
    d.box(-0.11, 0.11, y1 - 0.038, y1 - 0.018, z, z + 0.022, all(R.steel), "back");
    add(d, name);
  });

  // ---- door, hanging from the top hinge alone
  {
    const d = new Build();
    const w = 0.462, h = OY1 - OY0, t = 0.018;
    const x0 = -0.231;
    const front = [V(0, -h, t), V(w, -h, t), V(w, 0, t), V(0, 0, t)];
    d.poly(front, [fuv(x0, OY0), fuv(x0 + w, OY0), fuv(x0 + w, OY1), fuv(x0, OY1)], V(0, 0, 1));
    d.box(0, w, -h, 0, 0, t, { all: R.paint, back: R.paint }, "front");
    d.box(w - 0.055, w - 0.028, -0.15, -0.06, t, t + 0.022, all(R.steel), "back");
    d.box(-0.014, 0.012, -0.06, -0.008, t - 0.006, t + 0.012, all(R.steel), "back");
    const m = add(d, "door");
    m.position.set(x0, OY1 - 0.004, ZF + 0.004);
    m.rotation.set(0, THREE.MathUtils.degToRad(-27), THREE.MathUtils.degToRad(-7), "YXZ");
  }

  // ---- slanted shelf top
  {
    const d = new Build();
    const prof = [[ZF, Y1], [ZF, 1.025], [-0.02, 1.125], [ZB, 1.125], [ZB, Y1]]; // z, y
    const regs = [R.wedge, R.shelf, R.paint, R.paint];
    const outs = [V(0, 0, 1), V(0, 0.92, 0.39), V(0, 1, 0), V(0, 0, -1)];
    for (let i = 0; i < 4; i++) {
      const [za, ya] = prof[i], [zb, yb] = prof[i + 1];
      const pts = [V(-W, ya, za), V(W, ya, za), V(W, yb, zb), V(-W, yb, zb)];
      if (i === 1) {
        const [x, y, w, h] = R.shelf;
        d.poly(pts, [[x, y + h], [x + w, y + h], [x + w, y], [x, y]], outs[i]);
      } else d.face(pts, outs[i], regs[i]);
    }
    for (const s of [-1, 1]) d.face(prof.map(([z, y]) => V(s * W, y, z)), V(s, 0, 0), R.paint);
    d.box(-0.245, 0.245, 1.012, 1.042, 0.192, 0.214, all(R.steel), "bottom back");
    add(d, "shelf");
  }

  // ---- keyboard tray and keyboard
  {
    const d = new Build();
    d.box(-0.245, 0.245, 0.918, 0.94, ZF, 0.36, all(R.paint), "back");
    add(d, "keyboard_tray");
    const k = new Build();
    const x = 0.222, za = 0.218, zb = 0.352;
    const top = [V(-x, 0.958, zb), V(x, 0.958, zb), V(x, 0.983, za), V(-x, 0.983, za)];
    const [u, v, w, h] = R.keys;
    k.poly(top, [[u, v + h], [u + w, v + h], [u + w, v], [u, v]], V(0, 1, 0));
    k.hexa([V(-x, 0.94, za), V(x, 0.94, za), V(x, 0.983, za), V(-x, 0.983, za), V(-x, 0.94, zb), V(x, 0.94, zb), V(x, 0.958, zb), V(-x, 0.958, zb)], all(R.kcase), "top bottom");
    add(k, "keyboard");
  }

  // ---- deep-backed screen on its swivel
  {
    const d = new Build();
    const cy = 1.37, zf = 0.085, zm = -0.035, zk = -0.29;
    const rect = (hw, hh, z, y = cy) => [V(-hw, y - hh, z), V(hw, y - hh, z), V(hw, y + hh, z), V(-hw, y + hh, z)];
    const o = rect(0.25, 0.2, zf), i1 = rect(0.215, 0.163, zf), i2 = rect(0.2, 0.149, zf - 0.02);
    const om = rect(0.25, 0.2, zm), ok = rect(0.15, 0.125, zk, cy + 0.01);
    const sideOut = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      d.face([o[i], o[j], i1[j], i1[i]], V(0, 0, 1), R.plastic);
      d.face([i1[i], i1[j], i2[j], i2[i]], sideOut[i].clone().negate().add(V(0, 0, 0.8)), R.plastic);
      d.face([om[i], om[j], o[j], o[i]], sideOut[i], i === 2 ? R.iron : R.plastic);
      d.face([ok[i], ok[j], om[j], om[i]], sideOut[i], R.plastic);
    }
    d.face(ok, V(0, 0, -1), R.vents);
    // swivel neck
    const n = 8, rad = 0.11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = ((i + 1) / n) * Math.PI * 2;
      const na = V(Math.cos(a), 0, Math.sin(a)), nb = V(Math.cos(c), 0, Math.sin(c));
      const p = (v, top) => {
        const z = -0.09 + v.z * rad; // the top rim follows the screen's underside
        return V(v.x * rad, top ? 1.173 + Math.max(0, -0.035 - z) * 0.333 : 1.125, z);
      };
      const [x, y, w, h] = R.iron;
      d.poly([p(na, 0), p(nb, 0), p(nb, 1), p(na, 1)], [[x + i * 10, y + 60], [x + i * 10 + 10, y + 60], [x + i * 10 + 10, y + 16], [x + i * 10, y + 16]], na.clone().add(nb), [na, nb, nb, na]);
    }
    add(d, "screen");

    // glass, gently bulged
    const gl = new Build();
    const [u, v, w, h] = R.glass;
    const at = (i, j) => {
      const s = i / 2, t = j / 2;
      const bx = i === 1 ? 1 : 0, by = j === 1 ? 1 : 0;
      return { p: V(-0.2 + 0.4 * s, cy - 0.149 + 0.298 * t, zf - 0.02 + 0.014 * bx * by), uv: [u + w * s, v + h * (1 - t)],
        n: V((s - 0.5) * 0.2, (t - 0.5) * 0.2, 1).normalize() };
    };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      gl.poly(q.map((e) => e.p), q.map((e) => e.uv), V(0, 0, 1), q.map((e) => e.n));
    }
    add(gl, "screen_glass", glassMat);
  }

  // ---- hood over the screen: one folded U of plate, front edge raked
  {
    const d = new Build();
    const yb = 1.335, yt = 1.65, zb = -0.075;
    const zf = (y) => 0.11 + ((y - yb) / (yt - yb)) * 0.085;
    const o = 0.27, i = 0.249, yi = 1.628;
    const prof = [[-o, yb], [-o, yt], [o, yt], [o, yb], [i, yb], [i, yi], [-i, yi], [-i, yb]];
    const P = (k, front) => V(prof[k][0], prof[k][1], front ? zf(prof[k][1]) : zb);
    const outs = [V(-1, 0, 0), V(0, 1, 0), V(1, 0, 0), V(0, -1, 0), V(-1, 0, 0), V(0, -1, 0), V(1, 0, 0), V(0, -1, 0)];
    for (let k = 0; k < 8; k++) {
      const l = (k + 1) % 8;
      d.face([P(k, 0), P(l, 0), P(l, 1), P(k, 1)], outs[k], k < 3 ? R.paint : R.iron);
    }
    for (const front of [0, 1]) {
      for (const q of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]])
        d.face(q.map((k) => P(k, front)), V(0, 0, front ? 1 : -1), R.paint);
    }
    add(d, "hood");
  }

  // ---- casters
  [[-0.205, 0.155, 0.25, "front_left"], [0.205, 0.155, -0.35, "front_right"], [-0.205, -0.205, -0.12, "rear_left"], [0.205, -0.205, 0.15, "rear_right"]].forEach(([x, z, yaw, name]) => {
    const d = new Build();
    const n = 10, r = 0.058, t = 0.019, cy = r;
    const ring = (sx) => Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return V(sx, cy + Math.sin(a) * r, Math.cos(a) * r);
    });
    const L = ring(-t), Rr = ring(t);
    const [u, v, w, h] = R.tread;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const na = V(0, L[i].y - cy, L[i].z).normalize(), nb = V(0, L[j].y - cy, L[j].z).normalize();
      d.poly([L[i], Rr[i], Rr[j], L[j]], [[u + i * 8, v + 4], [u + i * 8, v + 36], [u + i * 8 + 8, v + 36], [u + i * 8 + 8, v + 4]], na.clone().add(nb), [na, na, nb, nb]);
    }
    for (const [pts, s] of [[L, -1], [Rr, 1]]) {
      const [a, c, wd] = R.wheel;
      d.poly(pts, pts.map((p) => [a + 40 + (s * -p.z / r) * 38, c + 40 - ((p.y - cy) / r) * 38]), V(s, 0, 0));
    }
    d.hexa([V(-0.029, cy - 0.008, -0.022), V(0.029, cy - 0.008, -0.022), V(0.029, Y0, -0.043), V(-0.029, Y0, -0.043), V(-0.029, cy - 0.008, 0.022), V(0.029, cy - 0.008, 0.022), V(0.029, Y0, 0.043), V(-0.029, Y0, 0.043)], all(R.steel), "top");
    const m = add(d, "caster_" + name);
    m.position.set(x, 0, z);
    m.rotation.y = yaw;
  });

  // ---- hooks on both sides; three sensor heads left
  const HX = 0.37, HZ = 0.13;
  const hooks = new Build();
  const stations = [[-1, 0.765, "headA", "front_left"], [-1, 0.415, "headB", "rear_left"], [1, 0.765, "headC", "front_right"], [1, 0.415, null, "rear_right"]];
  for (const [s, y, face] of stations) {
    const yh = y + 0.028;
    const span = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)];
    if (face) {
      hooks.box(...span(W, HX), yh - 0.012, yh + 0.012, HZ - 0.052, HZ - 0.03, all(R.steel), "left right");
    } else {
      // empty: the bar and its two upturned hooks
      hooks.box(...span(W, 0.453), yh - 0.016, yh + 0.016, HZ - 0.062, HZ - 0.03, all(R.iron), s > 0 ? "left" : "right");
      for (const hx of [0.315, 0.44]) {
        hooks.box(...span(hx - 0.012, hx + 0.012), yh - 0.016, yh + 0.008, HZ - 0.03, HZ + 0.07, all(R.iron), "back");
        hooks.box(...span(hx - 0.012, hx + 0.012), yh + 0.008, yh + 0.08, HZ + 0.046, HZ + 0.07, all(R.iron), "bottom");
      }
    }
  }
  add(hooks, "hooks");

  for (const [s, y, face, name] of stations) {
    if (!face) continue;
    const d = new Build();
    const n = 12, r = 0.072, zb = -0.03, zf = 0.03;
    const reg = R[face];
    const ang = (i) => Math.PI / 2 + (i / n) * Math.PI * 2;
    const P = (i, z) => V(Math.cos(ang(i)) * r, Math.sin(ang(i)) * r, z);
    const [iu, iv] = R.iron;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const na = P(i, 0).normalize(), nb = P(j, 0).normalize();
      d.poly([P(i, zb), P(j, zb), P(j, zf), P(i, zf)], [[iu + i * 8, iv + 50], [iu + i * 8 + 8, iv + 50], [iu + i * 8 + 8, iv + 12], [iu + i * 8, iv + 12]], na.clone().add(nb), [na, nb, nb, na]);
    }
    for (const [z, rg, out] of [[zf, reg, 1], [zb, R.iron, -1]]) {
      const pts = Array.from({ length: n }, (_, i) => P(i, z));
      const sx = out > 0 ? 62 / r : 30 / r;
      d.poly(pts, pts.map((p) => [rg[0] + rg[2] / 2 + p.x * sx * out, rg[1] + rg[3] / 2 - p.y * sx]), V(0, 0, out));
    }
    for (let k = 0; k < 3; k++) {
      const a = Math.PI / 2 + (k / 3) * Math.PI * 2;
      const dir = V(Math.cos(a), Math.sin(a), 0), side = V(-Math.sin(a), Math.cos(a), 0);
      const arm = (r0, r1, w0, w1, z0, z1, skip) => {
        const q = (rad, wd, z) => dir.clone().multiplyScalar(rad).addScaledVector(side, wd).setZ(z);
        d.hexa([q(r0, -w0, z0), q(r0, w0, z0), q(r1, w1, z0), q(r1, -w1, z0), q(r0, -w0, z1), q(r0, w0, z1), q(r1, w1, z1), q(r1, -w1, z1)], all(R.iron), skip);
      };
      arm(0.064, 0.106, 0.02, 0.016, -0.022, 0.014, "bottom top");
      arm(0.104, 0.126, 0.026, 0.026, -0.038, 0.024, "");
    }
    const m = add(d, "sensor_head_" + name);
    m.position.set(s * HX, y, HZ);
    m.rotation.z = s * (name.startsWith("rear") ? 0.07 : -0.03);
  }

  root.rotation.y = THREE.MathUtils.degToRad(15);
  return root;
}
