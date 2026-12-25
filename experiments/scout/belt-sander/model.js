import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Belt sander, local frame: +X is the nose, +Z the side shown to the viewer, metres.
const S = 512;
const HW = 0.046;                 // half width of the belt
const T = 0.0035;                 // belt thickness
const RC = [-0.073, 0.036], R1 = 0.036;   // rear roller
const FC = [0.128, 0.031], R2 = 0.031;    // front roller
const MC = [0.022, 0.108], MA = 0.047, MB = 0.033, MR = 0.019; // motor cross-section

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

const GREY = hex(0x6b6d68), DARK = hex(0x393835), BELT = hex(0x61584c), CLOTH = hex(0x6a604c);
const DUST = hex(0xa99779), ALU = hex(0x75736d), RUBBER = hex(0x2f2e2c);

// atlas regions [x, y, w, h]
const A = {
  belt: [6, 6, 500, 84],
  side: [6, 102, 244, 70],
  back: [262, 102, 244, 70],
  wrap: [6, 184, 250, 136],
  end: [268, 184, 140, 100],
  plain: [420, 184, 86, 100],
  dark: [6, 332, 190, 70],
  bag: [208, 332, 190, 128],
  inside: [410, 298, 96, 40],
  alu: [410, 350, 96, 40],
  rubber: [410, 402, 96, 40],
  flap: [6, 414, 90, 50],
  deckSide: [108, 414, 90, 50],
  drum: [410, 454, 96, 44],
};
const uv = (r, s, t) => [(A[r][0] + clamp(s) * A[r][2]) / S, 1 - (A[r][1] + clamp(t) * A[r][3]) / S];

// ---------- outline of the belt loop ----------
function outline(shrink) {
  const dx = FC[0] - RC[0], dy = FC[1] - RC[1];
  const phi = Math.atan2(dy, dx) + Math.acos((R1 - R2) / Math.hypot(dx, dy));
  const pts = [];
  const arc = (c, r, a0, a1, n) => {
    for (let i = 0; i <= n; i++) {
      const a = lerp(a0, a1, i / n);
      pts.push([c[0] + (r - shrink) * Math.cos(a), c[1] + (r - shrink) * Math.sin(a), a]);
    }
  };
  arc(FC, R2, -Math.PI / 2, phi, 8);
  arc(RC, R1, phi, Math.PI * 1.5, 7);
  return pts;
}

// ---------- texture ----------
function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d");
  g.fillStyle = "#6b6d68"; g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S);

  function region(name, fn, grain = 0.075, uneven = 0.11) {
    const [x0, y0, w, h] = A[name];
    for (let y = y0 - 5; y < y0 + h + 5; y++) for (let x = x0 - 5; x < x0 + w + 5; x++) {
      if (x < 0 || y < 0 || x >= S || y >= S) continue;
      const c = fn(clamp((x + 0.5 - x0) / w), clamp((y + 0.5 - y0) / h), x, y);
      const k = 1 + (noise(x / 1.6, y / 1.6) - 0.5) * grain + (noise(x / 23 + 9, y / 23 + 4) - 0.5) * uneven;
      const i = (y * S + x) * 4;
      img.data[i] = c[0] * k; img.data[i + 1] = c[1] * k; img.data[i + 2] = c[2] * k; img.data[i + 3] = 255;
    }
  }
  // wood dust: thin pale haze, thickest at the lowest edge, ragged and soft
  const dusty = (c, y, top, x, py) => {
    const n = (noise(x / 14, py / 14) - 0.5) * 0.9 + (noise(x / 4, py / 4) - 0.5) * 0.45;
    const d = clamp((top - y) / 0.022 + n * 0.6);
    return mix(c, DUST, smooth(0, 1, d) * 0.82);
  };

  region("belt", (s, t, x, y) => {
    const off = Math.abs(t - 0.5) * 2 + (noise(x / 5, y / 5) - 0.5) * 0.16;
    const c = mix(BELT, hex(0x70665a), 1 - smooth(0.28, 0.78, off));
    const grit = (hash(x, y) - 0.5) * 0.09;
    return c.map(v => v * (1 + grit));
  }, 0.06, 0.02);

  // side plate: casting inside the loop, platen along the bottom, a hub at each roller
  const sidePaint = (mirror, rim) => (s, t) => {
    const s2 = mirror ? 1 - s : s;
    const x = lerp(-0.109, 0.159, s2), y = lerp(0.073, 0, t);
    let c = mix(GREY, DARK, 0.45);
    if (y < 0.017) c = hex(0x4a4946);                                  // platen
    if (Math.abs(y - 0.018) < 0.0012) c = hex(0x77766f);
    if (Math.abs(y - 0.0158) < 0.0012) c = hex(0x2f2e2b);
    // long pocket in the casting
    const px = Math.max(Math.abs(x - 0.028) - 0.05, 0), pd = Math.hypot(px, y - 0.040);
    if (pd < 0.011) c = mix(c, DARK, 0.6);
    if (pd >= 0.011 && pd < 0.0128) c = y > 0.040 ? hex(0x383734) : hex(0x75746d);
    if (rim) {   // the belt's own edge, painted on the far side
      let inside = 1;
      if (x < RC[0]) inside = Math.hypot(x - RC[0], y - RC[1]) < R1 - T;
      else if (x > FC[0]) inside = Math.hypot(x - FC[0], y - FC[1]) < R2 - T;
      else inside = y > T && y < lerp(2 * R1, 2 * R2, (x - RC[0]) / (FC[0] - RC[0])) - T;
      if (!inside) c = BELT;
    }
    return c;
  };
  region("side", sidePaint(false, false));
  region("back", sidePaint(true, true));

  // motor wrap: s runs round the section (from +X, anticlockwise), t runs from +Z to -Z
  const sec = section();
  region("wrap", (s, t, px, py) => {
    const f = s * sec.length, i = Math.min(Math.floor(f), sec.length - 1);
    const y = lerp(sec[i][1], sec[(i + 1) % sec.length][1], f - i);
    const z = lerp(0.082, -0.078, t);
    let c = GREY;
    for (const zz of [0.047, -0.047]) {   // joints of the end housings
      if (Math.abs(z - zz) < 0.0011) c = hex(0x3f403d);
      else if (Math.abs(z - zz + 0.0022) < 0.0011) c = hex(0x8a8c85);
    }
    return dusty(c, y, 0.107, px, py);
  });
  region("end", (s, t, px, py) => {
    const x = lerp(MC[0] - MA, MC[0] + MA, s), y = lerp(MC[1] + MB, MC[1] - MB, t);
    return dusty(GREY, y, 0.107, px, py);
  });
  region("plain", () => GREY);
  region("deckSide", (s, t, px, py) => dusty(GREY, lerp(0.094, 0.062, t), 0.080, px, py));
  region("dark", () => DARK, 0.09, 0.12);
  region("bag", (s, t, x, y) => {
    const weave = (x % 3 === 0 ? -0.025 : 0.008) + (y % 3 === 0 ? -0.025 : 0.008);
    const fold = (noise(s * 7 + 3, t * 2) - 0.5) * 0.16 + (noise(s * 2, t * 6) - 0.5) * 0.08;
    let c = CLOTH.map(v => v * (1 + weave + fold));
    for (const tt of [0.13, 0.9]) {       // hems
      if (Math.abs(t - tt) < 0.012) c = c.map(v => v * 0.8);
      else if (Math.abs(t - tt - 0.022) < 0.01) c = c.map(v => v * 1.08);
    }
    return c;
  }, 0.07, 0.07);
  region("inside", (s, t, x, y) => mix(hex(0x2b2720), hex(0x6a614f), smooth(0.55, 0.05, Math.abs(t - 0.5) * 2 + noise(x / 5, y / 5) * 0.4 - 0.2)), 0.1, 0.08);
  region("alu", () => ALU);
  region("drum", (s, t) => mix(hex(0x55524c), hex(0x36342f), smooth(0.1, 0.9, s)), 0.1, 0.1);
  region("rubber", () => RUBBER);
  region("flap", () => hex(0x7b705f), 0.08, 0.03);
  g.putImageData(img, 0, 0);

  // crisp details, each with a soft light and dark edge
  const bar = (x, y, w, h, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, Math.min(w, h) / 2); g.fill(); };

  // motor end: screws, vent slots and a rating plate
  {
    const [x0, y0, w, h] = A.end;
    const X = x => x0 + (x - MC[0] + MA) / (2 * MA) * w, Y = y => y0 + (MC[1] + MB - y) / (2 * MB) * h;
    g.strokeStyle = "rgba(40,40,37,0.55)"; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x0 + 13, y0 + 11, w - 26, h - 22, 22); g.stroke();
    for (let i = 0; i < 5; i++) {
      const x = X(-0.008) + i * 10;
      bar(x, Y(0.131) + 1.5, 5, 28, "rgba(150,152,144,0.8)");
      bar(x, Y(0.131), 5, 28, "#2e2f2c");
    }
    for (const [sx, sy] of [[-0.014, 0.090], [0.058, 0.126]]) {
      g.fillStyle = "#8b8d86"; g.beginPath(); g.arc(X(sx), Y(sy) + 1, 4.5, 0, 7); g.fill();
      g.fillStyle = "#45463f"; g.beginPath(); g.arc(X(sx), Y(sy), 4, 0, 7); g.fill();
      g.strokeStyle = "#1f201d"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(sx) - 3, Y(sy) + 2); g.lineTo(X(sx) + 3, Y(sy) - 2); g.stroke();
    }
    const lx = X(-0.004), ly = Y(0.108), lw = 80, lh = 34;
    g.fillStyle = "#3b3c37"; g.fillRect(lx - 1, ly - 1, lw + 2, lh + 2);
    g.fillStyle = "#a49c84"; g.fillRect(lx, ly, lw, lh);
    g.fillStyle = "#2c2b26"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 15px Arial, sans-serif"; g.fillText("950 W", lx + lw / 2, ly + 10);
    g.font = "bold 10px Arial, sans-serif"; g.fillText("BELT 75 × 533", lx + lw / 2, ly + 25);
    g.fillStyle = "rgba(125,112,86,0.25)"; g.fillRect(lx, ly + lh - 9, lw, 9);
  }
  // a hub and its bolt at each roller, both faces
  for (const [name, mirror] of [["side", false], ["back", true]]) {
    const [x0, y0, w, h] = A[name];
    for (const [c, r] of [[RC, 0.020], [FC, 0.017]]) {
      const u = (c[0] + 0.109) / 0.268, px = x0 + (mirror ? 1 - u : u) * w, py = y0 + (0.073 - c[1]) / 0.073 * h;
      const disc = (rm, dy, col) => {
        g.fillStyle = col; g.beginPath();
        g.ellipse(px, py + dy, rm / 0.268 * w, rm / 0.073 * h, 0, 0, 7); g.fill();
      };
      disc(r, -1.3, "#85837a"); disc(r, 1.3, "#32312e"); disc(r - 0.0006, 0, "#66645e");
      disc(0.0075, 0, "#3b3a37"); disc(0.0035, -0.5, "#85837a");
    }
  }
  // belt splice: one slanted joint across the loop
  {
    const [x0, y0, , h] = A.belt;
    for (const [dx, col] of [[0, "rgba(45,38,30,0.45)"], [3, "rgba(140,128,110,0.4)"]]) {
      g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath();
      g.moveTo(x0 + 118 + dx, y0 - 3); g.lineTo(x0 + 152 + dx, y0 + h + 3); g.stroke();
    }
  }
  // moulding joint down each side of the grip
  {
    const [x0, y0, w, h] = A.dark;
    for (const t of [0.02, 0.5]) {
      g.fillStyle = "rgba(14,14,12,0.6)"; g.fillRect(x0, y0 + h * t, w, 1.5);
      g.fillStyle = "rgba(140,137,126,0.35)"; g.fillRect(x0, y0 + h * t + 1.5, w, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function section() {
  const pts = [];
  const corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  for (const [sx, sy, a0] of corners) for (let i = 0; i < 3; i++) {
    const a = (a0 + i * 45) * Math.PI / 180;
    pts.push([MC[0] + sx * (MA - MR) + MR * Math.cos(a), MC[1] + sy * (MB - MR) + MR * Math.sin(a)]);
  }
  return pts;
}

// ---------- geometry helpers ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Part {
  constructor() { this.p = []; this.t = []; }
  // triangle turned so its face points away from `from` (or towards it when `toward`)
  tri(a, b, c, ua, ub, uc, from, toward = false) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-13) return;
    if (from) {
      const out = a.clone().add(b).add(c).divideScalar(3).sub(from);
      if ((n.dot(out) < 0) !== toward) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    }
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.t.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud, from, toward) {
    this.tri(a, b, c, ua, ub, uc, from, toward);
    this.tri(a, c, d, ua, uc, ud, from, toward);
  }
  // flat polygon, no centre point
  cap(pts, uvs, from) {
    const flat = pts.map(p => new THREE.Vector2(...(Math.abs(pts[0].z - pts[1].z) + Math.abs(pts[0].z - pts[2].z) < 1e-6 ? [p.x, p.y] : [p.z, p.y])));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, []))
      this.tri(pts[i], pts[j], pts[k], uvs[i], uvs[j], uvs[k], from);
  }
  mesh(name, mat, crease = 50) {
    let g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.computeVertexNormals();
    g = toCreasedNormals(g, crease * Math.PI / 180);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}

// round or oval sweep along a path; rings share their starting corner
function sweep(part, path, radii, sides, reg, u0 = 0, u1 = 1) {
  const rings = path.map((c, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const side = V(0, 0, 1).addScaledVector(t, -t.z).normalize();
    const up = t.clone().cross(side).normalize();
    const [ra, rb] = radii[i];
    return Array.from({ length: sides }, (_, k) => {
      const a = k / sides * Math.PI * 2;
      return c.clone().addScaledVector(side, Math.cos(a) * rb).addScaledVector(up, Math.sin(a) * ra);
    });
  });
  for (let i = 0; i < path.length - 1; i++) {
    const mid = path[i].clone().add(path[i + 1]).multiplyScalar(0.5);
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides;
      const s0 = lerp(u0, u1, i / (path.length - 1)), s1 = lerp(u0, u1, (i + 1) / (path.length - 1));
      part.quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k],
        uv(reg, s0, k / sides), uv(reg, s0, (k + 1) / sides), uv(reg, s1, (k + 1) / sides), uv(reg, s1, k / sides), mid);
    }
  }
  return rings;
}
const endCap = (part, ring, reg, from) =>
  part.cap(ring, ring.map((_, k) => uv(reg, 0.5 + 0.4 * Math.cos(k / ring.length * 6.283), 0.5 + 0.4 * Math.sin(k / ring.length * 6.283))), from);

// extruded side outline with its top edges chamfered at both faces
function slab(part, pts, z0, z1, ch, faceUV, open = []) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const at = (p, z, k) => V(p[0] + (cx - p[0]) * k, p[1] + (cy - p[1]) * k, z);
  const layers = ch ? [[z0, 0], [z1 - 0.005, 0], [z1, ch]] : [[z0, 0], [z1, 0]];
  const from = V(cx, cy, (z0 + z1) / 2);
  for (let l = 0; l < layers.length - 1; l++) {
    let run = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!open.includes(i)) {
        const u = run / 0.45, v = (run + len) / 0.45, a = l / layers.length, b = (l + 1) / layers.length;
        part.quad(at(p, ...layers[l]), at(q, ...layers[l]), at(q, ...layers[l + 1]), at(p, ...layers[l + 1]),
          uv("plain", u, a), uv("plain", v, a), uv("plain", v, b), uv("plain", u, b), from);
      }
      run += len;
    }
  }
  for (const [z, k] of [layers[0], layers[layers.length - 1]]) {
    const ring = pts.map(p => at(p, z, k));
    part.cap(ring, ring.map(faceUV), from);
  }
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.1 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const model = new THREE.Group();
  const inner = new THREE.Group();
  model.add(inner);

  // ----- belt, rollers' side plates and the torn edge -----
  const belt = new Part();
  const out = outline(0), inn = outline(T), N = out.length;
  const len = [0];
  for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(out[i % N][0] - out[i - 1][0], out[i % N][1] - out[i - 1][1]));
  const L = len[N];
  const buv = (i, z) => uv("belt", len[i] / L, (HW - z) / (2 * HW));
  const suv = p => uv("side", (p.x + 0.109) / 0.268, (0.073 - p.y) / 0.073);
  const notch = { 4: HW, 5: 0.027, 6: 0.017, 7: 0.020 };   // how deep the tear runs at each point
  const P = (o, i, z) => V(o[i % N][0], o[i % N][1], z);
  const mid = i => V((out[i][0] + out[(i + 1) % N][0]) / 2 < RC[0] ? RC[0] : Math.min(FC[0], (out[i][0] + out[(i + 1) % N][0]) / 2), 0.034, 0);
  for (let i = 0; i < N; i++) {
    const j = i + 1, c = mid(i);
    const torn = i >= 4 && i <= 6;
    if (!torn) {
      belt.quad(P(out, i, -HW), P(out, j, -HW), P(out, j, HW), P(out, i, HW), buv(i, -HW), buv(j, -HW), buv(j, HW), buv(i, HW), c);
      // near edge: the belt's thickness
      belt.quad(P(out, i, HW), P(out, j, HW), P(inn, j, HW), P(inn, i, HW),
        buv(i, HW), buv(j, HW), buv(j, HW - 0.004), buv(i, HW - 0.004), V(c.x, c.y, 0));
    } else {
      const a = notch[i], b = notch[j];
      belt.quad(P(out, i, -HW), P(out, j, -HW), P(out, j, b), P(out, i, a), buv(i, -HW), buv(j, -HW), buv(j, b), buv(i, a), c);
      // the bare roller showing through, and the torn thickness of the belt
      belt.quad(P(inn, i, a), P(inn, j, b), P(inn, j, HW), P(inn, i, HW),
        uv("drum", 0.9, 0.2), uv("drum", 0.9, 0.8), uv("drum", 0.1, 0.8), uv("drum", 0.1, 0.2), c);
      belt.quad(P(out, i, a), P(out, j, b), P(inn, j, b), P(inn, i, a),
        uv("flap", 0.1, 0.1), uv("flap", 0.3, 0.1), uv("flap", 0.3, 0.3), uv("flap", 0.1, 0.3), V(c.x, c.y, -0.3), false);
    }
  }
  const front = inn.map(p => V(p[0], p[1], HW));
  belt.cap(front, front.map(suv), V(0, 0.03, 0));
  const rear = out.map(p => V(p[0], p[1], -HW));
  belt.cap(rear, rear.map(p => uv("back", (0.159 - p.x) / 0.268, (0.073 - p.y) / 0.073)), V(0, 0.03, 0));
  inner.add(belt.mesh("belt", mat, 45));

  // the torn flap: the belt's own edge peeling up and curling back
  const flap = new Part();
  const curl = [
    [out[7][2], R2, notch[7], HW],
    [0.82, R2 + 0.007, 0.021, HW + 0.002],
    [0.60, R2 + 0.019, 0.022, HW + 0.005],
    [0.62, R2 + 0.033, 0.025, HW + 0.007],
    [0.86, R2 + 0.037, 0.028, HW + 0.007],
    [1.02, R2 + 0.029, 0.033, HW + 0.005],
  ].map(([a, r, za, zb]) => [za, zb].map(z => V(FC[0] + r * Math.cos(a), FC[1] + r * Math.sin(a), z)));
  let run = len[7];
  for (let i = 0; i < curl.length - 1; i++) {
    // same paint as the belt, carried on from where it leaves the roller
    const next = run - curl[i + 1][0].distanceTo(curl[i][0]);
    const at = (d, v) => uv("belt", d / L, (HW - v.z) / (2 * HW));
    const paint = i < 2
      ? [at(run, curl[i][0]), at(run, curl[i][1]), at(next, curl[i + 1][1]), at(next, curl[i + 1][0])]
      : [uv("flap", 0.2, 0.2), uv("flap", 0.2, 0.8), uv("flap", 0.8, 0.8), uv("flap", 0.8, 0.2)];
    flap.quad(curl[i][0], curl[i][1], curl[i + 1][1], curl[i + 1][0], ...paint);
    run = next;
  }
  inner.add(flap.mesh("belt flap", sheet, 60));

  // ----- body: deck casting, motor lying across, drive cover, dust spout -----
  const body = new Part();
  const deckUV = p => uv("deckSide", (p.x + 0.095) / 0.21, (0.094 - p.y) / 0.032);
  slab(body, [[-0.082, 0.0705], [0.106, 0.0608], [0.114, 0.072], [0.108, 0.084], [0.088, 0.091], [-0.066, 0.097], [-0.090, 0.090], [-0.092, 0.078]],
    -0.044, 0.044, 0.07, deckUV, [0]);
  const sec = section(), n = sec.length;
  const layers = [[0.082, 0.82], [0.073, 1], [-0.069, 1], [-0.078, 0.82]];
  const mpt = (i, [z, k]) => V(MC[0] + (sec[i % n][0] - MC[0]) * k, MC[1] + (sec[i % n][1] - MC[1]) * k, z);
  const wt = z => (0.082 - z) / 0.16;
  for (let l = 0; l < 3; l++) for (let i = 0; i < n; i++) {
    body.quad(mpt(i, layers[l]), mpt(i + 1, layers[l]), mpt(i + 1, layers[l + 1]), mpt(i, layers[l + 1]),
      uv("wrap", i / n, wt(layers[l][0])), uv("wrap", (i + 1) / n, wt(layers[l][0])),
      uv("wrap", (i + 1) / n, wt(layers[l + 1][0])), uv("wrap", i / n, wt(layers[l + 1][0])), V(MC[0], MC[1], 0));
  }
  const planar = p => uv("end", (p.x - MC[0] + MA) / (2 * MA), (MC[1] + MB - p.y) / (2 * MB));
  const e0 = sec.map((_, i) => mpt(i, layers[0])), e1 = sec.map((_, i) => mpt(i, layers[3]));
  body.cap(e0, e0.map(planar), V(MC[0], MC[1], 0));
  body.cap(e1, e1.map(p => uv("plain", (p.x - MC[0] + MA) / (2 * MA), (MC[1] + MB - p.y) / (2 * MB))), V(MC[0], MC[1], 0));
  // drive cover on the far side, motor down to the rear roller
  slab(body, [[-0.099, 0.033], [-0.083, 0.015], [-0.056, 0.019], [0.038, 0.084], [0.047, 0.110], [0.028, 0.133], [-0.002, 0.130], [-0.095, 0.064]],
    -0.064, -0.045, 0, p => uv("plain", (p.x + 0.094) / 0.14, (0.13 - p.y) / 0.115));
  sweep(body, [V(-0.082, 0.083, 0.022), V(-0.117, 0.083, 0.031)], [[0.015, 0.015], [0.015, 0.015]], 8, "rubber");
  inner.add(body.mesh("body", mat, 50));

  // ----- D handle -----
  const handle = new Part();
  const hp = [[0.022, 0.128], [-0.004, 0.158], [-0.034, 0.1655], [-0.070, 0.1658], [-0.096, 0.155], [-0.106, 0.131], [-0.097, 0.104], [-0.070, 0.088]].map(p => V(p[0], p[1], 0));
  sweep(handle, hp, [[0.017, 0.022], [0.015, 0.018], [0.0130, 0.016], [0.0148, 0.0185], [0.0145, 0.018], [0.012, 0.015], [0.0115, 0.0145], [0.013, 0.019]], 8, "dark");
  inner.add(handle.mesh("handle", mat, 60));

  const trigger = new Part();
  const tp = [[-0.020, 0.156], [-0.052, 0.156], [-0.049, 0.146], [-0.040, 0.137], [-0.029, 0.1355], [-0.031, 0.143], [-0.025, 0.149]];
  const tc = V(-0.037, 0.147, 0);
  for (let i = 0; i < tp.length; i++) {
    const p = tp[i], q = tp[(i + 1) % tp.length];
    if (i === 0) continue;   // top edge is inside the grip
    trigger.quad(V(...p, -0.0065), V(...q, -0.0065), V(...q, 0.0065), V(...p, 0.0065),
      uv("alu", 0.1, 0.1), uv("alu", 0.9, 0.1), uv("alu", 0.9, 0.9), uv("alu", 0.1, 0.9), tc);
  }
  for (const z of [-0.0065, 0.0065]) {
    const ring = tp.map(p => V(...p, z));
    trigger.cap(ring, ring.map(p => uv("rubber", (p.x + 0.055) / 0.04, (0.16 - p.y) / 0.03)), tc);
  }
  inner.add(trigger.mesh("trigger", mat, 40));

  // ----- front knob, leaning a little forward -----
  const knob = new Part();
  const base = V(0.090, 0.082, 0), axis = V(0.2, 1, 0).normalize();
  const prof = [[0, 0.016], [0.017, 0.0115], [0.031, 0.023], [0.044, 0.0245], [0.055, 0.016]];
  const kr = prof.map(([h, r]) => {
    const c = base.clone().addScaledVector(axis, h), sx = V(axis.y, -axis.x, 0);
    return Array.from({ length: 10 }, (_, k) => {
      const a = k / 10 * Math.PI * 2;
      return c.clone().addScaledVector(sx, Math.cos(a) * r).addScaledVector(V(0, 0, 1), Math.sin(a) * r);
    });
  });
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 10; k++) {
    const j = (k + 1) % 10;
    const c = base.clone().addScaledVector(axis, (prof[i][0] + prof[i + 1][0]) / 2);
    const v = i / 4, w = (i + 1) / 4;
    knob.quad(kr[i][k], kr[i][j], kr[i + 1][j], kr[i + 1][k],
      uv("dark", k / 40, v), uv("dark", (k + 1) / 40, v), uv("dark", (k + 1) / 40, w), uv("dark", k / 40, w), c);
  }
  endCap(knob, kr[4], "rubber", base);
  inner.add(knob.mesh("knob", mat, 55));

  // ----- dust bag: slumped on the ground, seam split -----
  const bag = new Part();
  const path = [V(-0.114, 0.083, 0.030), V(-0.127, 0.081, 0.033), V(-0.141, 0.061, 0.038),
    V(-0.149, 0.034, 0.042), V(-0.157, 0.017, 0.045), V(-0.169, 0.016, 0.047)];
  const size = [[0.0165, 0.0165], [0.022, 0.027], [0.025, 0.037], [0.025, 0.045], [0.020, 0.046], [0.015, 0.033]]; // [height, width]
  const open = [0, 0.48, 0.70, 0.64, 0.36, 0];
  const last = path.length - 1;
  const rings = path.map((c, i) => {
    const t = path[Math.min(i + 1, last)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const side = V(0, 0, 1).addScaledVector(t, -t.z).normalize();
    let up = side.clone().cross(t).normalize();
    if (up.y < 0) up.negate();
    const [ra, rb] = size[i];
    const at = (turn, k = 1) => {
      const a = turn - 0.38;
      const p = c.clone().addScaledVector(side, Math.cos(a) * rb * k).addScaledVector(up, Math.sin(a) * ra * k);
      p.y = Math.max(p.y, 0);
      return p;
    };
    // slack cloth: every corner sits a little in or out
    const ring = Array.from({ length: 8 }, (_, k) => at(k * Math.PI / 4, i ? 1 + (hash(i * 3.1, k * 7.7) - 0.5) * 0.34 : 1));
    const o = open[i], a = Math.PI / 4;
    ring.lipA = o ? at(a - o, 1.12) : ring[1];
    ring.lipB = o ? at(a + o, 1.02) : ring[1];
    ring.deep = o ? at(a, 0.45) : ring[1];
    return ring;
  });
  for (let i = 0; i < last; i++) {
    const c = path[i].clone().add(path[i + 1]).multiplyScalar(0.5);
    const r = rings[i], q = rings[i + 1], v0 = i / last, v1 = (i + 1) / last;
    for (let k = 0; k < 8; k++) {
      const a = k === 1 ? r.lipB : r[k], b = k === 0 ? r.lipA : r[(k + 1) % 8];
      const d = k === 1 ? q.lipB : q[k], e = k === 0 ? q.lipA : q[(k + 1) % 8];
      bag.quad(a, b, e, d, uv("bag", k / 8, v0), uv("bag", (k + 1) / 8, v0), uv("bag", (k + 1) / 8, v1), uv("bag", k / 8, v1), c);
    }
    bag.quad(r.lipA, r.deep, q.deep, q.lipA, uv("inside", v0, 0), uv("inside", v0, 0.5), uv("inside", v1, 0.5), uv("inside", v1, 0), c);
    bag.quad(r.deep, r.lipB, q.lipB, q.deep, uv("inside", v0, 0.5), uv("inside", v0, 1), uv("inside", v1, 1), uv("inside", v1, 0.5), c);
  }
  endCap(bag, rings[last], "bag", path[last - 1]);
  inner.add(bag.mesh("dust bag", mat, 55));

  // ----- cord stub hanging from the heel of the handle -----
  const cord = new Part();
  const cp = [V(-0.106, 0.137, -0.003), V(-0.123, 0.134, -0.008), V(-0.133, 0.122, -0.012), V(-0.135, 0.106, -0.015)];
  const cr = sweep(cord, cp, [[0.0085, 0.0085], [0.0055, 0.0055], [0.005, 0.005], [0.005, 0.005]], 4, "rubber");
  endCap(cord, cr[3], "alu", cp[2]);
  inner.add(cord.mesh("cord", mat, 80));

  // pose: nose a little towards the viewer, origin under the middle
  inner.rotation.y = -15 * Math.PI / 180;
  const box = new THREE.Box3().setFromObject(inner, true);
  inner.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  return model;
}
