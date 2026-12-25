import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Junk record player: wood-look plinth, platter and mat, swung-off S arm, broken smoky lid.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// plinth
const HX = 0.21, HZ = 0.175, Y0 = 0.01, Y1 = 0.06, CH = 0.006, CUT = 0.012;
// platter
const PX = -0.047, PZ = 0.004, PR = 0.14, MR = 0.132, PY = 0.0775;
// lid
const LX = 0.209, LD = 0.346, LH = 0.034, LC = 0.007, LANG = THREE.MathUtils.degToRad(11.3), HINGE_Z = -0.173;
// tone arm
const PIV = V(0.158, 0.085, -0.048), SWING = THREE.MathUtils.degToRad(30);

// atlas rectangles, in pixels: x, y, w, h
const A = {
  top: [0, 0, 512, 427], mat: [512, 0, 512, 512], lidTop: [0, 430, 502, 424],
  lidFR: [512, 512, 512, 64], lidBL: [512, 576, 512, 64],
  metal: [520, 644, 248, 120], dark: [780, 644, 240, 120],
  rim: [520, 770, 310, 36], knob: [520, 812, 44, 44], edge: [580, 814, 90, 36],
  flap: [848, 772, 128, 80],
  sideFR: [0, 860, 1024, 64], sideBL: [0, 928, 1024, 64],
};

// ---------------------------------------------------------------- texture
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const R = rng(71);

  // grain (1-3 px) plus slow unevenness over a flat colour; wood adds long streaks
  function fill([x0, y0, w, h], col, { alpha = 1, grain = 0.045, soft = 0.09, wood = false, pad = 3 } = {}) {
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    w = Math.min(1024 - x0, w + pad * 2); h = Math.min(1024 - y0, h + pad * 2);
    const img = g.createImageData(w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + i, y = y0 + j;
      let k = 1 + (noise(x / 1.7, y / 1.7) - 0.5) * grain * 2
        + (noise(x / 90 + 7, y / 70) - 0.5) * soft + (noise(x / 27, y / 31 + 9) - 0.5) * soft * 0.5;
      if (wood) {
        const wy = y + (noise(x / 160, y / 60) - 0.5) * 22 + (noise(x / 47, y / 40) - 0.5) * 5;
        k += (noise(x / 210 + 3, wy / 7.5) - 0.5) * 0.34 + (noise(x / 60, wy / 2.3) - 0.5) * 0.17;
        const pore = noise(x / 9, wy / 1.6);
        if (pore > 0.74) k -= (pore - 0.74) * 0.55;
      }
      const p = (j * w + i) * 4;
      d[p] = col[0] * k; d[p + 1] = col[1] * k; d[p + 2] = col[2] * k; d[p + 3] = alpha * 255;
    }
    g.putImageData(img, x0, y0);
  }

  const clip = ([x, y, w, h], fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  function dab(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // a soft irregular patch made of many faint dabs
  function patch(cx, cy, rx, ry, n, r, col, a) {
    for (let i = 0; i < n; i++) {
      const t = R() * TAU, s = Math.pow(R(), 0.7);
      dab(cx + Math.cos(t) * s * rx, cy + Math.sin(t) * s * ry, r * (0.35 + R()), col, a * (0.4 + R()));
    }
  }
  const line = (pts, style, width) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineCap = "round";
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
  };

  g.fillStyle = "#4a3c30"; g.fillRect(0, 0, 1024, 1024);
  g.clearRect(0, 429, 506, 428); g.clearRect(512, 512, 512, 128);

  const WOOD = [113, 84, 60];
  fill(A.top, WOOD, { wood: true });
  fill(A.sideFR, WOOD, { wood: true });
  fill(A.sideBL, WOOD, { wood: true });
  fill(A.flap, [120, 90, 65], { wood: true });

  // ---- plinth top
  const T = (x, z) => [((x + HX) / (2 * HX)) * 512, ((z + HZ) / (2 * HZ)) * 427];
  clip(A.top, () => {
    g.strokeStyle = "rgba(214,184,148,0.34)"; g.lineWidth = 3;
    g.strokeRect(6, 6, 500, 415);
    // platter well
    const [cx, cy] = T(PX, PZ), rr = PR * 1220;
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = "rgba(25,16,10,0.11)"; g.lineWidth = 3 + i * 3;
      g.beginPath(); g.ellipse(cx, cy, rr + 1, rr + 1, 0, 0, TAU); g.stroke();
    }
    g.fillStyle = "rgba(228,214,190,0.74)"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 11px Arial, sans-serif";
    const k1 = T(0.133, 0.128), k2 = T(0.178, 0.128);
    g.fillText("33  45", k1[0], k1[1] + 29);
    g.fillText("VOLUME", k2[0], k2[1] + 29);
    for (const k of [k1, k2]) {
      g.strokeStyle = "rgba(20,12,8,0.45)"; g.lineWidth = 4;
      g.beginPath(); g.arc(k[0], k[1], 20, 0, TAU); g.stroke();
    }
  });

  // chipboard where the veneer has lifted (front-left corner)
  const chip = [T(-0.215, 0.085), T(-0.19, 0.103), T(-0.183, 0.112), T(-0.166, 0.118), T(-0.155, 0.135),
    T(-0.135, 0.146), T(-0.128, 0.160), T(-0.108, 0.180), T(-0.215, 0.180)];
  const chipFill = (region, pts) => clip(region, () => {
    g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
    g.fillStyle = "#8b775b"; g.fillRect(...region);
    for (let i = 0; i < 2600; i++) {
      const x = pts[0][0] - 10 + R() * 190, y = pts[0][1] - 10 + R() * 130;
      g.fillStyle = R() < 0.55 ? "rgba(74,54,34,0.35)" : "rgba(190,172,140,0.35)";
      g.fillRect(x, y, 1 + R() * 2.5, 1 + R() * 1.5);
    }
    g.restore();
    for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 7; s++) {
      const t = (s + R()) / 7;
      dab(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, 2 + R() * 3.5, "52,34,22", 0.34);
    }
  });
  chipFill(A.top, chip);

  // ---- plinth sides
  const S = 1024 / (2 * CUT * Math.SQRT2 / 2 + CUT * 0 + (2 * HX - 2 * CUT) + CUT * Math.SQRT2 + (2 * HZ - 2 * CUT));
  for (const reg of [A.sideFR, A.sideBL]) clip(reg, () => {
    const y = reg[1];
    g.fillStyle = "rgba(216,186,150,0.30)"; g.fillRect(0, y + 6, 1024, 2);
    g.fillStyle = "rgba(20,12,8,0.34)"; g.fillRect(0, y + 8, 1024, 1.5);
    g.fillStyle = "rgba(220,190,155,0.22)"; g.fillRect(0, y + 52, 1024, 1.5);
    g.fillStyle = "rgba(28,20,15,0.62)"; g.fillRect(0, y + 54, 1024, 10);
  });
  clip(A.sideFR, () => {
    const y = A.sideFR[1];
    // chipboard along the top of the front corner, and the split running on from it
    const pts = [[0, y - 2], [112, y - 2], [88, y + 9], [66, y + 11], [52, y + 19], [30, y + 22], [20, y + 30], [0, y + 33]];
    g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
    g.fillStyle = "#846f54"; g.fillRect(0, y, 130, 40);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = R() < 0.55 ? "rgba(70,50,32,0.4)" : "rgba(200,182,148,0.4)";
      g.fillRect(R() * 120, y + R() * 36, 1 + R() * 2.5, 1 + R());
    }
    g.restore();
    for (let i = 1; i < pts.length - 1; i++) for (let s = 0; s < 6; s++) {
      const t = (s + R()) / 6;
      dab(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, 1.5 + R() * 2.5, "46,30,20", 0.45);
    }
    line([[110, y + 1], [131, y + 4], [152, y + 5]], "rgba(36,22,14,0.8)", 1.6);
    line([[152, y + 5], [185, y + 7]], "rgba(36,22,14,0.55)", 0.8);
    // maker's plate and name, plain
    g.fillStyle = "rgba(20,12,8,0.5)"; g.fillRect(168, y + 24, 118, 23);
    g.fillStyle = "#8d8980"; g.fillRect(169, y + 23, 116, 22);
    patch(227, y + 34, 55, 9, 60, 7, "70,66,58", 0.12);
    g.fillStyle = "#2b2824"; g.font = "bold 16px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("LORVANE", 227, y + 35);
    g.fillStyle = "rgba(228,214,190,0.62)"; g.font = "bold 11px Arial, sans-serif";
    g.fillText("STEREO  TWO-SPEED", 372, y + 36);
  });

  // ---- platter rim and mat
  fill(A.mat, [56, 56, 59], { grain: 0.06, soft: 0.12, pad: 0 });
  clip(A.mat, () => {
    const cx = 768, cy = 256, k = 256 / PR;
    const ring = (r, style, w) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); };
    ring((PR + MR) / 2 * k + 4, "#64646a", (PR - MR) * k + 10);
    ring(256 - 2, "rgba(176,176,174,0.5)", 3);
    ring(MR * k - 1, "rgba(14,14,16,0.85)", 4);
    for (const r of [0.112, 0.087, 0.064]) {
      ring(r * k - 2, "rgba(150,150,152,0.42)", 2.5);
      ring(r * k + 1, "rgba(16,16,18,0.7)", 3);
    }
    ring(0.04 * k, "rgba(16,16,18,0.6)", 4);
    g.fillStyle = "rgba(20,20,22,0.35)"; g.beginPath(); g.arc(cx, cy, 0.039 * k, 0, TAU); g.fill();
    // dust: heavy over the back and left, the front right left plain
    const dust = "174,173,168";
    patch(660, 150, 140, 105, 760, 17, dust, 0.12);
    patch(600, 265, 75, 125, 380, 14, dust, 0.12);
    patch(800, 80, 130, 55, 260, 14, dust, 0.1);
    patch(850, 300, 60, 80, 120, 12, dust, 0.06);
    patch(690, 390, 70, 50, 90, 12, dust, 0.05);
    for (let i = 0; i < 1300; i++) {
      const x = 540 + R() * 330, y = 25 + R() * 380;
      if (noise(x / 45, y / 45) < 0.48) continue;
      g.fillStyle = `rgba(196,194,188,${0.12 + R() * 0.22})`; g.fillRect(x, y, 1 + R() * 1.6, 1 + R() * 1.6);
    }
  });

  fill(A.rim, [84, 84, 89], { grain: 0.05, soft: 0.14 });
  clip(A.rim, () => {
    const y = A.rim[1];
    g.fillStyle = "rgba(190,190,188,0.4)"; g.fillRect(520, y + 3, 310, 3);
    g.fillStyle = "rgba(15,15,18,0.35)"; g.fillRect(520, y + 15, 310, 3);
    g.fillStyle = "rgba(14,12,12,0.82)"; g.fillRect(517, y + 26, 316, 13);
  });

  // ---- arm metal: dull aluminium, chalky bloom and tiny pits in places
  fill(A.metal, [146, 144, 138], { grain: 0.04, soft: 0.1 });
  clip(A.metal, () => {
    for (const [x, y, rx] of [[556, 694, 34], [644, 726, 26], [724, 678, 38]]) {
      patch(x, y, rx, 40, 70, 9, "196,196,190", 0.17);
      patch(x + 8, y + 12, rx * 0.8, 34, 40, 8, "88,82,72", 0.2);
      for (let i = 0; i < 190; i++) {
        const t = R() * TAU, s = R();
        const px = x + Math.cos(t) * s * rx, py = y + Math.sin(t) * s * 46;
        g.fillStyle = "rgba(62,57,50,0.82)"; g.fillRect(px, py, 1.6 + R() * 1.7, 1.6 + R() * 1.2);
        g.fillStyle = "rgba(220,220,212,0.45)"; g.fillRect(px, py + 2, 1.5, 1);
      }
    }
  });
  fill(A.dark, [58, 56, 55], { grain: 0.05, soft: 0.14 });
  fill(A.knob, [146, 144, 138], { grain: 0.04, soft: 0.1, pad: 2 });
  clip(A.knob, () => {
    const [x, y] = A.knob, cx = x + 22, cy = y + 22;
    g.strokeStyle = "rgba(40,36,32,0.6)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 17, 0, TAU); g.stroke();
    line([[cx, cy], [cx - 8, cy - 14]], "#2c2a27", 4);
  });
  fill(A.edge, [166, 144, 118], { grain: 0.08, soft: 0.2 });

  // flap: pale split edge along its free end
  clip(A.flap, () => {
    const [x, y, w] = A.flap;
    g.fillStyle = "rgba(188,166,130,0.95)"; g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + 8);
    for (let i = 7; i >= 0; i--) g.lineTo(x + (i * w) / 8, y + 3 + R() * 9);
    g.fill();
  });

  // ---- smoky lid (alpha carries the smoke)
  const SMOKE = [78, 50, 30];
  fill(A.lidTop, SMOKE, { alpha: 0.46, grain: 0.03, soft: 0.12, pad: 0 });
  fill(A.lidFR, SMOKE, { alpha: 0.6, grain: 0.03, soft: 0.12, pad: 0 });
  fill(A.lidBL, SMOKE, { alpha: 0.6, grain: 0.03, soft: 0.12, pad: 0 });
  const L = (x, z) => at(A.lidTop, (x + LX) / (2 * LX), z / LD);
  clip(A.lidTop, () => {
    g.strokeStyle = "rgba(220,196,166,0.34)"; g.lineWidth = 4; g.strokeRect(7, 437, 488, 410);
    const dust = "174,170,160";
    patch(150, 505, 180, 85, 620, 18, dust, 0.058);
    patch(65, 620, 75, 150, 330, 15, dust, 0.052);
    patch(380, 470, 120, 45, 160, 13, dust, 0.06);
    patch(220, 815, 160, 28, 130, 10, dust, 0.05);
    for (let i = 0; i < 1100; i++) {
      const x = R() * 420, y = 432 + R() * 320;
      if (noise(x / 40, y / 40) < 0.52) continue;
      g.fillStyle = `rgba(200,196,186,${0.12 + R() * 0.26})`; g.fillRect(x, y, 1 + R() * 1.5, 1 + R() * 1.5);
    }
    // hairline cracks running in from the break, thinning to nothing
    const crack = (pts, w) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const f = 1 - i / (pts.length - 1);
        line([L(...pts[i]), L(...pts[i + 1])], `rgba(214,196,170,${0.3 + 0.55 * f})`, Math.max(0.5, w * f));
      }
    };
    crack([[0.098, 0.302], [0.074, 0.272], [0.064, 0.255], [0.038, 0.226], [0.031, 0.205], [0.008, 0.184], [-0.008, 0.162]], 2.4);
    crack([[0.156, 0.236], [0.147, 0.205], [0.153, 0.18], [0.146, 0.148]], 1.6);
  });
  for (const reg of [A.lidFR, A.lidBL]) clip(reg, () => {
    const [x, y, w] = reg;
    g.fillStyle = "rgba(214,190,160,0.55)"; g.fillRect(x - 2, y + 58, w + 4, 6);
    g.fillStyle = "rgba(222,200,172,0.28)"; g.fillRect(x - 2, y, w + 4, 5);
    patch(x + 90, y + 52, 110, 12, 70, 9, "178,176,170", 0.07);
    patch(x + 380, y + 56, 90, 10, 50, 8, "178,176,170", 0.06);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry helpers
class Part {
  constructor() { this.p = []; this.uv = []; }
  tri(a, b, c, ua, ub, uc) {
    for (const v of [a, b, c]) this.p.push(v.x, v.y, v.z);
    for (const [x, y] of [ua, ub, uc]) this.uv.push(x / 1024, 1 - y / 1024);
  }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  geo(crease = 35) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.scale(100, 100, 100); // the addon hashes positions to 0.01 units
    g.computeVertexNormals();
    return toCreasedNormals(g, THREE.MathUtils.degToRad(crease)).scale(0.01, 0.01, 0.01);
  }
}
const at = ([x, y, w, h], s, t) => [x + s * w, y + t * h];

// round body from base to base + axis*len
function cyl(base, axis, r0, r1, len, n, rect, { bottom = false, top = true, cap = rect, spin = 0 } = {}) {
  const part = new Part();
  const a = axis.clone().normalize();
  const u = (Math.abs(a.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(a).normalize();
  const v = a.clone().cross(u);
  const pt = (i, r, h) => {
    const t = (i / n) * TAU + spin;
    return base.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r).addScaledVector(a, h);
  };
  const cuv = (i) => { const t = (i / n) * TAU + spin; return at(cap, 0.5 + 0.46 * Math.cos(t), 0.5 + 0.46 * Math.sin(t)); };
  for (let i = 0; i < n; i++) {
    part.quad(pt(i, r0, 0), pt(i + 1, r0, 0), pt(i + 1, r1, len), pt(i, r1, len),
      at(rect, i / n, 1), at(rect, (i + 1) / n, 1), at(rect, (i + 1) / n, 0), at(rect, i / n, 0));
  }
  for (let i = 1; i < n - 1; i++) {
    if (top) part.tri(pt(0, r1, len), pt(i, r1, len), pt(i + 1, r1, len), cuv(0), cuv(i), cuv(i + 1));
    if (bottom) part.tri(pt(0, r0, 0), pt(i + 1, r0, 0), pt(i, r0, 0), cuv(0), cuv(i + 1), cuv(i));
  }
  return part;
}

// box from 8 corners: 0-3 bottom (CCW seen from above), 4-7 top
function hexa(c, rect, skip = []) {
  const part = new Part();
  const faces = { bottom: [3, 2, 1, 0], top: [4, 5, 6, 7], front: [0, 1, 5, 4], right: [1, 2, 6, 5], back: [2, 3, 7, 6], left: [3, 0, 4, 7] };
  for (const [name, f] of Object.entries(faces)) {
    if (skip.includes(name)) continue;
    part.quad(c[f[0]], c[f[1]], c[f[2]], c[f[3]], at(rect, 0.1, 0.9), at(rect, 0.9, 0.9), at(rect, 0.9, 0.1), at(rect, 0.1, 0.1));
  }
  return part;
}
function box(cx, cy, cz, w, h, d, rect, skip) {
  const c = [];
  for (const y of [cy - h / 2, cy + h / 2])
    c.push(V(cx - w / 2, y, cz + d / 2), V(cx + w / 2, y, cz + d / 2), V(cx + w / 2, y, cz - d / 2), V(cx - w / 2, y, cz - d / 2));
  return hexa(c, rect, skip);
}

// ---------------------------------------------------------------- model
export default function make() {
  const tex = makeTexture();
  const solid = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.35 });
  const sheet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0, side: THREE.DoubleSide });
  const smoke = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "record player";
  const add = (name, mat, geos) => {
    const m = new THREE.Mesh(mergeGeometries(geos), mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // ---- plinth
  const plinth = new Part();
  const outline = (hx, hz, k) => [[-hx, hz - k], [-hx + k, hz], [hx - k, hz], [hx, hz - k], [hx, -hz + k], [hx - k, -hz], [-hx + k, -hz], [-hx, -hz + k]];
  const O = outline(HX, HZ, CUT), I = outline(HX - CH, HZ - CH, CUT - CH * 0.6);
  const low = O.map(([x, z]) => V(x, Y0, z)), mid = O.map(([x, z]) => V(x, Y1 - CH, z)), topR = I.map(([x, z]) => V(x, Y1, z));
  const tuv = (v) => at(A.top, (v.x + HX) / (2 * HX), (v.z + HZ) / (2 * HZ));
  const len = (i) => Math.hypot(O[(i + 1) % 8][0] - O[i][0], O[(i + 1) % 8][1] - O[i][1]);
  const halfLen = len(0) + len(1) + len(2) + len(3);
  let run = 0;
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    if (i === 4) run = 0;
    const reg = i < 4 ? A.sideFR : A.sideBL;
    const s0 = run / halfLen, s1 = (run += len(i)) / halfLen;
    const tm = CH / (Y1 - Y0);
    plinth.quad(low[i], low[j], mid[j], mid[i], at(reg, s0, 1), at(reg, s1, 1), at(reg, s1, tm), at(reg, s0, tm));
    plinth.quad(mid[i], mid[j], topR[j], topR[i], at(reg, s0, tm), at(reg, s1, tm), at(reg, s1, 0), at(reg, s0, 0));
  }
  for (let i = 1; i < 7; i++) {
    plinth.tri(topR[0], topR[i], topR[i + 1], tuv(topR[0]), tuv(topR[i]), tuv(topR[i + 1]));
    plinth.tri(low[0], low[i + 1], low[i], at(A.dark, 0.1, 0.1), at(A.dark, 0.9, 0.9), at(A.dark, 0.1, 0.9));
  }
  const body = [plinth.geo(30)];
  // feet
  for (const [x, z] of [[-0.172, 0.14], [0.172, 0.14], [0.172, -0.14], [-0.172, -0.14]])
    body.push(box(x, Y0 / 2, z, 0.036, Y0, 0.032, A.dark, ["top"]).geo(30));
  // hinges at the back
  for (const x of [-0.13, 0.13]) body.push(box(x, 0.054, -HZ - 0.003, 0.034, 0.02, 0.01, A.dark, ["front"]).geo(30));
  add("plinth", solid, body);

  // ---- platter and rubber mat
  const N = 16;
  const ringP = (i, r, y) => V(PX + Math.cos((-i / N) * TAU) * r, y, PZ + Math.sin((-i / N) * TAU) * r);
  const muv = (v) => at(A.mat, 0.5 + (v.x - PX) / (2 * PR), 0.5 + (v.z - PZ) / (2 * PR));
  const platter = new Part();
  for (let i = 0; i < N; i++) {
    platter.quad(ringP(i, PR, Y1), ringP(i + 1, PR, Y1), ringP(i + 1, PR, PY - 0.0045), ringP(i, PR, PY - 0.0045),
      at(A.rim, i / N, 1), at(A.rim, (i + 1) / N, 1), at(A.rim, (i + 1) / N, 0), at(A.rim, i / N, 0));
    const q = [ringP(i, PR, PY - 0.0045), ringP(i + 1, PR, PY - 0.0045), ringP(i + 1, MR, PY), ringP(i, MR, PY)];
    platter.quad(...q, ...q.map(muv));
  }
  for (let i = 1; i < N - 1; i++) {
    const t = [ringP(0, MR, PY), ringP(i, MR, PY), ringP(i + 1, MR, PY)];
    platter.tri(...t, ...t.map(muv));
  }
  add("platter", solid, [platter.geo(32)]);
  add("spindle", metal, [cyl(V(PX, PY, PZ), V(0, 1, 0), 0.0044, 0.0034, 0.015, 4, A.metal).geo(65)]);

  // ---- tone arm base and empty rest
  const rest = V(PIV.x + 0.006, 0, PIV.z + 0.128);
  add("arm_base", metal, [
    cyl(V(PIV.x, Y1, PIV.z), V(0, 1, 0), 0.028, 0.026, 0.011, 10, A.metal, { cap: A.metal }).geo(40),
    cyl(V(PIV.x, Y1 + 0.011, PIV.z), V(0, 1, 0), 0.0095, 0.0095, PIV.y - Y1 - 0.011, 6, A.dark, { top: false }).geo(65),
    hexa([
      V(rest.x - 0.0045, Y1, rest.z + 0.0045), V(rest.x + 0.0045, Y1, rest.z + 0.0045), V(rest.x + 0.0045, Y1, rest.z - 0.0045), V(rest.x - 0.0045, Y1, rest.z - 0.0045),
      V(rest.x - 0.009, Y1 + 0.027, rest.z + 0.0045), V(rest.x + 0.009, Y1 + 0.027, rest.z + 0.0045), V(rest.x + 0.009, Y1 + 0.027, rest.z - 0.0045), V(rest.x - 0.009, Y1 + 0.027, rest.z - 0.0045),
    ], A.metal, ["bottom"]).geo(30),
  ]);

  // ---- the arm, swung off and hanging over the right edge
  const fwd = V(Math.sin(SWING), 0, Math.cos(SWING)), side = V(Math.cos(SWING), 0, -Math.sin(SWING));
  // slope set so the tube lies on the plinth's edge
  const slope = (PIV.y - (Y1 + 0.0042)) / 0.084;
  const P = (s, t, lift = 0) => PIV.clone().addScaledVector(fwd, s).addScaledVector(side, t).add(V(0, -s * slope + lift, 0));
  const path = [P(-0.046, 0), P(0.012, 0), P(0.058, 0.003), P(0.094, 0.010), P(0.128, 0.007), P(0.16, -0.006), P(0.19, -0.015)];
  const tube = new Part();
  const TS = 4, TR = 0.0046;
  const rings = path.map((p, i) => {
    const d = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const u = V(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u);
    return Array.from({ length: TS }, (_, k) => {
      const t = (k / TS) * TAU;
      return p.clone().addScaledVector(u, Math.cos(t) * TR).addScaledVector(v, Math.sin(t) * TR);
    });
  });
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < TS; k++) {
    const k1 = (k + 1) % TS, s0 = i / (path.length - 1), s1 = (i + 1) / (path.length - 1);
    tube.quad(rings[i][k], rings[i][k1], rings[i + 1][k1], rings[i + 1][k],
      at(A.metal, s0, k / TS), at(A.metal, s0, (k + 1) / TS), at(A.metal, s1, (k + 1) / TS), at(A.metal, s1, k / TS));
  }
  const back = path[0].clone().sub(path[1]).normalize();
  const cw = cyl(path[0].clone().addScaledVector(back, -0.02), back, 0.0125, 0.0125, 0.025, 10, A.metal, { bottom: true });
  // gimbal at the pivot
  const block = (s0, s1, w0, w1, b0, b1, h0, h1, t0, t1) => [
    P(s1, t1 - w1, b1), P(s1, t1 + w1, b1), P(s0, t0 + w0, b0), P(s0, t0 - w0, b0),
    P(s1, t1 - w1, h1), P(s1, t1 + w1, h1), P(s0, t0 + w0, h0), P(s0, t0 - w0, h0),
  ];
  // seen along the arm, "right" of the block is +t
  const gimbal = hexa(block(-0.009, 0.011, 0.0105, 0.0105, -0.007, -0.007, 0.0075, 0.0075, 0, 0), A.dark);
  const shell = hexa(block(0.185, 0.228, 0.0075, 0.0112, -0.005, -0.0055, 0.006, 0.0025, -0.0165, -0.024), A.metal);
  const cart = hexa(block(0.199, 0.222, 0.0065, 0.0065, -0.0165, -0.0165, -0.0052, -0.0054, -0.019, -0.023), A.dark, ["top"]);
  add("tonearm", metal, [tube.geo(100), cw.geo(40), gimbal.geo(30), shell.geo(30), cart.geo(30)]);

  // ---- two knobs
  [[0.133, 0.128, 0.3], [0.178, 0.128, -1.1]].forEach(([x, z, spin], i) => {
    add("knob_" + (i + 1), metal, [cyl(V(x, Y1, z), V(0, 1, 0), 0.0155, 0.0137, 0.015, 10, A.metal, { cap: A.knob, spin }).geo(40)]);
  });

  // ---- lifted veneer at the front-left corner
  const v = new Part();
  const y = Y1 + 0.0007;
  const a0 = V(-0.126, y, HZ - CH), b0 = V(-HX + CH, y, 0.108);
  const a1 = V(-0.163, Y1 + 0.006, HZ - 0.004), b1 = V(-HX + 0.006, Y1 + 0.007, 0.137);
  const a2 = V(-0.191, Y1 + 0.025, HZ + 0.001), b2 = V(-HX - 0.001, Y1 + 0.019, 0.159);
  const f = (s, t) => at(A.flap, s, t);
  v.quad(a0, b0, b1, a1, f(0, 1), f(1, 1), f(1, 0.5), f(0, 0.5));
  v.quad(a1, b1, b2, a2, f(0, 0.5), f(1, 0.5), f(1, 0), f(0, 0));
  add("veneer", sheet, [v.geo(50)]);

  // ---- the lid, local: hinge line at z = 0, rim at y = 0
  const lt = new Part();
  const x1 = LX - LC, z0 = LC, z1 = LD - LC, hw = LH - LC;
  const luv = (p) => at(A.lidTop, (p.x + LX) / (2 * LX), p.z / LD);
  // the break across the front-right corner
  const jag = [[0.058, z1], [0.098, 0.302], [0.136, 0.288], [0.156, 0.236], [x1, 0.204]];
  const topPts = [[-x1, z0], [-x1, z1], ...jag, [x1, z0]];
  const flat = topPts.map(([x, z]) => new THREE.Vector2(x, -z));
  for (const tri of THREE.ShapeUtils.triangulateShape(flat.slice(), [])) {
    let [a, b, c] = tri;
    const cr = (flat[b].x - flat[a].x) * (flat[c].y - flat[a].y) - (flat[b].y - flat[a].y) * (flat[c].x - flat[a].x);
    if (cr < 0) [b, c] = [c, b];
    const q = [a, b, c].map((i) => V(topPts[i][0], LH, topPts[i][1]));
    lt.tri(...q, ...q.map(luv));
  }
  const strip = (reg, s0, s1, t0, t1) => [at(reg, s0, t0), at(reg, s1, t0), at(reg, s1, t1), at(reg, s0, t1)];
  const band = (a, b, c, d, reg, s0, s1, tLow, tHigh) => {
    lt.quad(a, b, c, d, at(reg, s0[0], tLow), at(reg, s1[0], tLow), at(reg, s1[1], tHigh), at(reg, s0[1], tHigh));
  };
  const tc = LC / LH;
  // front wall and its bevel, cut at the break
  const fx0 = 0.038, fx1 = jag[0][0];
  const sf = (x) => ((x + LX) / (2 * LX)) * 0.55;
  band(V(-LX, 0, LD), V(fx0, 0, LD), V(fx1, hw, LD), V(-LX, hw, LD), A.lidFR, [sf(-LX), sf(-LX)], [sf(fx0), sf(fx1)], 1, tc);
  band(V(-LX, hw, LD), V(fx1, hw, LD), V(fx1, LH, z1), V(-x1, LH, z1), A.lidFR, [sf(-LX), sf(-x1)], [sf(fx1), sf(fx1)], tc, 0);
  // right wall
  const rz0 = 0.176, rz1 = jag[jag.length - 1][1];
  const sr = (z) => 0.55 + (1 - z / LD) * 0.45;
  band(V(LX, 0, rz0), V(LX, 0, 0), V(LX, hw, 0), V(LX, hw, rz1), A.lidFR, [sr(rz0), sr(rz1)], [sr(0), sr(0)], 1, tc);
  band(V(LX, hw, rz1), V(LX, hw, 0), V(x1, LH, z0), V(x1, LH, rz1), A.lidFR, [sr(rz1), sr(rz1)], [sr(0), sr(z0)], tc, 0);
  // back and left walls
  const sb = (x) => ((LX - x) / (2 * LX)) * 0.55, sl = (z) => 0.55 + (z / LD) * 0.45;
  band(V(LX, 0, 0), V(-LX, 0, 0), V(-LX, hw, 0), V(LX, hw, 0), A.lidBL, [sb(LX), sb(LX)], [sb(-LX), sb(-LX)], 1, tc);
  band(V(LX, hw, 0), V(-LX, hw, 0), V(-x1, LH, z0), V(x1, LH, z0), A.lidBL, [sb(LX), sb(x1)], [sb(-LX), sb(-x1)], tc, 0);
  band(V(-LX, 0, 0), V(-LX, 0, LD), V(-LX, hw, LD), V(-LX, hw, 0), A.lidBL, [sl(0), sl(0)], [sl(LD), sl(LD)], 1, tc);
  band(V(-LX, hw, 0), V(-LX, hw, LD), V(-x1, LH, z1), V(-x1, LH, z0), A.lidBL, [sl(0), sl(z0)], [sl(LD), sl(z1)], tc, 0);

  // pale broken edge: the plastic's own thickness along the break
  const TH = 0.0032;
  const brk = [
    [V(fx0, 0, LD), V(0, 0, -1)], [V(fx1, hw, LD), V(0, 0, -1)],
    ...jag.map(([x, z]) => [V(x, LH, z), V(0, -1, 0)]),
    [V(LX, hw, rz1), V(-1, 0, 0)], [V(LX, 0, rz0), V(-1, 0, 0)],
  ];
  const edge = new Part();
  for (let i = 0; i < brk.length - 1; i++) {
    const [a, na] = brk[i], [b, nb] = brk[i + 1];
    edge.quad(a, b, b.clone().addScaledVector(nb, TH), a.clone().addScaledVector(na, TH),
      at(A.edge, 0.1, 0.1), at(A.edge, 0.9, 0.1), at(A.edge, 0.9, 0.9), at(A.edge, 0.1, 0.9));
  }

  const lid = new THREE.Group();
  lid.name = "lid";
  const glass = new THREE.Mesh(lt.geo(30), smoke);
  glass.name = "lid_shell"; glass.renderOrder = 2;
  const rimMesh = new THREE.Mesh(edge.geo(30), sheet);
  rimMesh.name = "lid_broken_edge";
  lid.add(glass, rimMesh);
  lid.position.set(0, Y1 + 0.0006, HINGE_Z);
  lid.rotation.x = -LANG;
  group.add(lid);

  return group;
}
