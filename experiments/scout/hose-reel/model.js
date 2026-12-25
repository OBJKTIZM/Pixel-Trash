import * as THREE from "three";

// Hose reel cart. Axle of the drum runs along X, +Z is the front (the foot),
// the two wheels and the arched push handle are behind.
const AY = 0.44, AZ = 0.02;            // drum axle
const FR = 0.18;                       // flange radius
const FIN = 0.126, FOUT = 0.141;       // flange faces (|x|)
const TX = 0.158;                      // frame tubes (|x|)
const WR = 0.10, WZ = -0.16;           // wheels
const TURNS = 6, HR = 0.127, HV = 0.105;

/* ---------------- texture ---------------- */
const SIZE = 1024;
const AT = {
  flA:   [2, 2, 384, 384],
  flB:   [394, 2, 384, 384],
  wheel: [786, 2, 232, 232],
  coil:  [2, 394, 768, 270],
  rim:   [2, 672, 760, 48],
  brk:   [2, 728, 256, 40],
  tread: [2, 776, 720, 64],
  hose:  [2, 848, 512, 64],
  frame: [2, 920, 640, 64],
  steel: [650, 920, 96, 64],
  dim:   [754, 920, 64, 64],
};

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}
function makeNoise(seed) {
  const r = rng(seed), N = 256, t = new Float32Array(N * N);
  for (let i = 0; i < t.length; i++) t[i] = r();
  const at = (x, y) => t[((y & 255) << 8) | (x & 255)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
}
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const PAPER = "#99907c", GREEN = "#515a4a", FRAME = "#373834";
const FS = 185 / FR;                   // flange px per metre

function drawTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d");
  const fill = (k, col) => {
    const [x, y, w, h] = AT[k];
    g.fillStyle = col;
    g.fillRect(x - 2, y - 2, w + 4, h + 4);
  };
  fill("flA", PAPER); fill("flB", PAPER); fill("wheel", PAPER); fill("coil", GREEN);
  fill("rim", "#857e6c"); fill("brk", "#777060"); fill("tread", "#8d8472");
  fill("hose", GREEN); fill("frame", FRAME); fill("steel", "#6a6862"); fill("dim", "#3c3830");

  // moulded recess: darker floor, shadow under the top lip, light on the lower lip
  const recess = (path, depth = 1) => {
    g.save();
    path(); g.fillStyle = `rgba(52,46,36,${0.36 * depth})`; g.fill(); g.clip();
    g.lineWidth = 7;
    g.translate(0, 3); path(); g.strokeStyle = "rgba(30,26,20,0.35)"; g.stroke();
    g.restore();
    g.save(); g.translate(0, 2.5); g.lineWidth = 2.5; g.lineCap = "round";
    g.globalCompositeOperation = "source-atop";
    path(); g.strokeStyle = "rgba(225,217,196,0.22)"; g.stroke();
    g.restore();
  };
  const ring = (cx, cy, r, w) => {
    g.lineWidth = w;
    g.strokeStyle = "rgba(48,42,32,0.34)";
    g.beginPath(); g.arc(cx, cy + 2, r, 0, 7); g.stroke();
    g.strokeStyle = "rgba(226,218,196,0.30)";
    g.beginPath(); g.arc(cx, cy - 1.5, r, 0, 7); g.stroke();
  };
  for (const k of ["flA", "flB"]) {
    const cx = AT[k][0] + 192, cy = AT[k][1] + 192;
    ring(cx, cy, 164, 5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.12;
      recess(() => {
        g.beginPath();
        g.arc(cx, cy, 146, a + 0.14, a + 0.90);
        g.arc(cx, cy, 72, a + 0.83, a + 0.21, true);
        g.closePath();
      });
    }
    ring(cx, cy, 52, 6);
    ring(cx, cy, 24, 4);
  }
  // hairline cracks running in from the broken notch
  {
    const cx = AT.flB[0] + 192, cy = AT.flB[1] + 192;
    const P = (deg, r) => [cx + Math.cos(deg * Math.PI / 180) * r * FS, cy - Math.sin(deg * Math.PI / 180) * r * FS];
    const crack = (pts, w) => {
      g.lineCap = "round";
      for (let i = 0; i < pts.length - 1; i++) {
        g.strokeStyle = `rgba(38,32,24,${0.85 - i * 0.1})`;
        g.lineWidth = w * (1 - i / pts.length);
        g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke();
      }
    };
    crack([P(52, 0.108), P(50, 0.092), P(53, 0.077), P(48, 0.062), P(49, 0.048), P(46, 0.038)], 4.5);
    crack([P(70, 0.180), P(75, 0.166), P(77, 0.150), P(82, 0.138)], 3);
  }
  // wheel face: moulded disc with five recesses and a steel axle end
  {
    const cx = AT.wheel[0] + 116, cy = AT.wheel[1] + 116;
    ring(cx, cy, 90, 7);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2 + 0.2;
      recess(() => {
        g.beginPath();
        g.arc(cx, cy, 72, a + 0.13, a + 1.12);
        g.arc(cx, cy, 36, a + 0.95, a + 0.30, true);
        g.closePath();
      }, 1.2);
    }
    ring(cx, cy, 25, 5);
    g.fillStyle = "#55534c"; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill();
    ring(cx, cy, 12, 2);
  }
  // tread: two moulded grooves round the wheel
  {
    const [x, y, w, h] = AT.tread;
    for (const f of [0.36, 0.68]) {
      g.fillStyle = "rgba(48,42,32,0.34)"; g.fillRect(x, y + h * f - 2, w, 4);
      g.fillStyle = "rgba(226,218,196,0.22)"; g.fillRect(x, y + h * f + 2, w, 2);
    }
  }
  // wound hose: each turn rounds off into a soft dark gap
  {
    const [x, y, w, h] = AT.coil, p = h / TURNS;
    for (let i = 0; i < TURNS; i++) {
      const gr = g.createLinearGradient(0, y + i * p, 0, y + (i + 1) * p);
      gr.addColorStop(0, "rgba(14,18,12,0.72)");
      gr.addColorStop(0.16, "rgba(14,18,12,0.22)");
      gr.addColorStop(0.42, "rgba(196,204,180,0.09)");
      gr.addColorStop(0.84, "rgba(14,18,12,0.22)");
      gr.addColorStop(1, "rgba(14,18,12,0.72)");
      g.fillStyle = gr;
      g.fillRect(x - 2, y + i * p, w + 4, p + 0.5);
    }
  }
  // break edge: two thin plastic walls, dim between them
  {
    const [x, y, w, h] = AT.brk;
    g.fillStyle = "#4f493d"; g.fillRect(x - 2, y + 10, w + 4, h - 20);
    g.fillStyle = "#948c79"; g.fillRect(x - 2, y - 2, w + 4, 9); g.fillRect(x - 2, y + h - 7, w + 4, 9);
  }
  // rubber sleeve on the top of the push handle (middle of the frame strip)
  {
    const [x, y, w, h] = AT.frame;
    g.fillStyle = "#20201f"; g.fillRect(x + w * 0.40, y - 2, w * 0.20, h + 4);
  }

  /* grain, soft unevenness, algae and dry soil, pixel by pixel */
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const slow = makeNoise(11), mid = makeNoise(29), fine = makeNoise(53);
  const mix = (i, col, a) => {
    d[i] += (col[0] - d[i]) * a; d[i + 1] += (col[1] - d[i + 1]) * a; d[i + 2] += (col[2] - d[i + 2]) * a;
  };
  const ALGAE = [78, 91, 62], SOIL = [92, 79, 64];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const k = 1 + (slow(x / 70, y / 70) - 0.5) * 0.11 + (mid(x / 19, y / 19) - 0.5) * 0.035
      + (fine(x / 1.7, y / 1.7) - 0.5) * 0.09;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  const region = (k, fn) => {
    const [rx, ry, w, h] = AT[k];
    for (let y = -2; y < h + 2; y++) for (let x = -2; x < w + 2; x++) {
      const px = rx + x, py = ry + y;
      if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) continue;
      const n = (slow(px / 33 + 7, py / 33) - 0.5) * 1.0 + (mid(px / 9, py / 9 + 3) - 0.5) * 0.5
        + (fine(px / 3, py / 3) - 0.5) * 0.28;
      fn((py * SIZE + px) * 4, x / w, y / h, n, fine(px / 2.3 + 40, py / 2.3));
    }
  };
  // algae: low on both flanges, one side damper than the other
  for (const [k, lean] of [["flA", -0.12], ["flB", 0.1]]) {
    region(k, (i, u, v, n, f) => {
      const low = v + (u - 0.5) * lean + n * 0.34;
      const a = smooth(0.50, 0.96, low);
      mix(i, ALGAE, a * (0.70 + (f - 0.5) * 0.3));
    });
  }
  region("rim", (i, u, v, n, f) => {
    const down = Math.max(0, -Math.sin(u * 380 * Math.PI / 180));   // u = angle / 380
    mix(i, ALGAE, smooth(0.25, 1.0, down + n * 0.4) * 0.68);
  });
  // dry soil film: thick toward the tyre and the lower half of the wheel face
  region("wheel", (i, u, v, n, f) => {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2;
    const a = smooth(0.58, 1.04, r + n * 0.42 + (v - 0.5) * 0.5);
    mix(i, SOIL, a * (0.74 + (f - 0.5) * 0.5));
  });
  region("tread", (i, u, v, n, f) => {
    mix(i, SOIL, (0.56 + smooth(-0.3, 0.4, n) * 0.3) * (0.95 + (f - 0.5) * 0.45));
  });
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------- geometry helpers ---------------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UV = (k, u, v) => {
  const [x, y, w, h] = AT[k];
  return [(x + u * w) / SIZE, 1 - (y + v * h) / SIZE];
};

class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(a, b, c) {                       // each: [pos, normal, uv]
    const face = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]));
    if (face.dot(a[1].clone().add(b[1]).add(c[1])) < 0) [b, c] = [c, b];
    for (const [p, n, t] of [a, b, c]) {
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(...t);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}

// mitred tube along a polyline
function tube(B, pts, radius, sides, key, opt = {}) {
  const dirs = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize());
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = len[len.length - 1];
  let ref = opt.ref ? opt.ref.clone() : V(1, 0, 0);
  if (Math.abs(ref.dot(dirs[0])) > 0.9) ref = V(0, 0, 1);
  ref.sub(dirs[0].clone().multiplyScalar(ref.dot(dirs[0]))).normalize();
  const rings = [];
  let prev = dirs[0];
  for (let i = 0; i < pts.length; i++) {
    const din = dirs[Math.max(0, i - 1)], dout = dirs[Math.min(dirs.length - 1, i)];
    const tan = din.clone().add(dout).normalize();
    ref.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(prev, tan));
    prev = tan;
    const bi = tan.clone().cross(ref).normalize();
    const bend = din.clone().sub(dout);
    const cos = Math.max(0.5, tan.dot(din));
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2 + (opt.phase ?? 0);
      const nrm = ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
      const off = nrm.clone().multiplyScalar(radius);
      if (bend.lengthSq() > 1e-6) {
        const b = bend.clone().normalize();
        off.addScaledVector(b, off.dot(b) * (1 / cos - 1));
      }
      ring.push({ p: pts[i].clone().add(off), n: nrm });
    }
    rings.push(ring);
  }
  const [u0, u1] = opt.u ?? [0, 1];
  const U = i => u0 + (u1 - u0) * len[i] / total;
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    const c = (r, jj, ii, vv) => [rings[r][jj].p, rings[r][jj].n, UV(key, U(ii), vv)];
    B.quad(c(i, j, i, j / sides), c(i + 1, j, i + 1, j / sides),
      c(i + 1, k, i + 1, (j + 1) / sides), c(i, k, i, (j + 1) / sides));
  }
  const cap = (r, n, k) => {
    const v = rings[r].map((q, j) => {
      const a = (j / sides) * Math.PI * 2;
      return [q.p, n, UV(k, 0.5 + Math.cos(a) * 0.4, 0.5 + Math.sin(a) * 0.4)];
    });
    for (let j = 1; j < sides - 1; j++) B.tri(v[0], v[j], v[j + 1]);
  };
  if (opt.capStart) cap(0, dirs[0].clone().negate(), opt.capStart);
  if (opt.capEnd) cap(pts.length - 1, dirs[dirs.length - 1], opt.capEnd);
}

// one flange: flat outline (angle, radius) given thickness along X
function flange(B, x0, x1, outline, key) {
  const pt = ([deg, r]) => new THREE.Vector2(r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180));
  const flat = outline.map(pt);       // x = toward front (z), y = up
  const faces = THREE.ShapeUtils.triangulateShape(flat, []);
  for (const [x, nx] of [[x0, -1], [x1, 1]]) {
    const n = V(nx, 0, 0);
    const vert = q => [V(x, AY + q.y, AZ + q.x), n,
      UV(key, 0.5 + q.x * FS / AT[key][2], 0.5 - q.y * FS / AT[key][3])];
    for (const f of faces) B.tri(vert(flat[f[0]]), vert(flat[f[1]]), vert(flat[f[2]]));
  }
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const a = flat[i], b = flat[j];
    const round = outline[i][1] === FR && outline[j][1] === FR;
    let na, nb, ua, ub, strip;
    if (round) {
      na = V(0, a.y, a.x).normalize(); nb = V(0, b.y, b.x).normalize();
      ua = outline[i][0] / 380; ub = (j === 0 ? 360 + outline[j][0] : outline[j][0]) / 380;
      strip = "rim";
    } else {
      na = nb = V(0, -(b.x - a.x), b.y - a.y).normalize();   // outward for a CCW outline
      ua = 0.1; ub = 0.1 + a.distanceTo(b) * 8; strip = "brk";
    }
    const c = (q, x, n, u, v) => [V(x, AY + q.y, AZ + q.x), n, UV(strip, u, v)];
    B.quad(c(a, x0, na, ua, 0), c(b, x0, nb, ub, 0), c(b, x1, nb, ub, 1), c(a, x1, na, ua, 1));
  }
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: drawTexture(), roughness: 0.74, metalness: 0.08 });
  const root = new THREE.Group();
  root.name = "hose_reel";
  const cart = new THREE.Group();
  cart.rotation.y = -THREE.MathUtils.degToRad(15);
  root.add(cart);

  /* flanges */
  const whole = [];
  for (let i = 0; i < 18; i++) whole.push([i * 20 + 10, FR]);
  const broken = [];
  for (const [d, r] of whole) {
    if (d === 50) { broken.push([37, 0.140], [52, 0.108], [57, 0.132], [66, 0.141]); continue; }
    broken.push([d, r]);
  }
  let B = new Builder();
  flange(B, -FOUT, -FIN, whole, "flA");
  cart.add(B.mesh(mat, "flange_left"));
  B = new Builder();
  flange(B, FIN, FOUT, broken, "flB");
  cart.add(B.mesh(mat, "flange_right"));

  /* wound hose: one ridged body, each turn shaded round */
  B = new Builder();
  {
    const SIDES = 12, p = (FIN * 2) / TURNS;
    const node = (x, r, tilt, j) => {
      const a = (j / SIDES) * Math.PI * 2;
      const radial = V(0, Math.sin(a), Math.cos(a));
      return [V(x, AY + radial.y * r, AZ + radial.z * r),
        radial.multiplyScalar(Math.cos(tilt)).add(V(Math.sin(tilt), 0, 0)),
        UV("coil", j / SIDES, (x + FIN) / (FIN * 2))];
    };
    for (let i = 0; i < TURNS; i++) {
      const a = -FIN + i * p, m = a + p / 2, b = a + p;
      for (let j = 0; j < SIDES; j++) {
        B.quad(node(a, HV, -0.95, j), node(m, HR, 0, j), node(m, HR, 0, j + 1), node(a, HV, -0.95, j + 1));
        B.quad(node(m, HR, 0, j), node(b, HV, 0.95, j), node(b, HV, 0.95, j + 1), node(m, HR, 0, j + 1));
      }
    }
  }
  cart.add(B.mesh(mat, "drum_hose"));

  /* the free end, off the front of the drum and straight down */
  B = new Builder();
  {
    const x = -FIN + (FIN * 2 / TURNS) * 4.5;
    const at = (y, z) => V(x, y, z);
    tube(B, [
      at(AY + 0.084, AZ + 0.058), at(AY + 0.078, AZ + 0.112), at(AY + 0.032, AZ + 0.141),
      at(AY - 0.040, AZ + 0.147), at(0.125, AZ + 0.147),
    ], 0.0175, 5, "hose");
    tube(B, [at(0.132, AZ + 0.147), at(0.076, AZ + 0.147)], 0.0225, 6, "steel",
      { capStart: "steel", capEnd: "dim" });
  }
  cart.add(B.mesh(mat, "hose_end"));

  /* frame */
  B = new Builder();
  {
    const half = [V(TX, WR, WZ), V(TX, AY, AZ), V(TX, 0.800, -0.138), V(TX - 0.014, 0.850, -0.161), V(TX - 0.058, 0.871, -0.171)];
    const mirror = list => list.slice().reverse().map(q => V(-q.x, q.y, q.z));
    tube(B, [...half, ...mirror(half)], 0.0128, 5, "frame");
    const foot = [V(TX, AY, AZ), V(TX, 0.040, 0.228), V(TX - 0.030, 0.0099, 0.249)];
    tube(B, [...foot, ...mirror(foot)], 0.014, 4, "frame", { phase: Math.PI / 4, u: [0, 0.34] });
    tube(B, [V(-0.205, WR, WZ), V(0.205, WR, WZ)], 0.0095, 4, "frame", { u: [0, 0.3] });
    for (const s of [-1, 1]) {
      tube(B, [V(s * (FOUT - 0.002), AY, AZ), V(s * 0.178, AY, AZ)], 0.028, 6, "frame",
        { capEnd: "frame", u: [0.7, 0.8] });
    }
  }
  const frame = B.mesh(mat, "frame");
  // settle the foot bar flat on the ground
  const fp = frame.geometry.attributes.position;
  for (let i = 0; i < fp.count; i++) if (fp.getY(i) < 0.004) fp.setY(i, 0);
  cart.add(frame);

  /* crank: arm and a bare pin where the knob was */
  B = new Builder();
  {
    const x = 0.187;
    const end = V(x, AY - 0.008, AZ + 0.108);
    const dir = end.clone().sub(V(x, AY, AZ)).normalize();
    tube(B, [V(x, AY, AZ).addScaledVector(dir, -0.018), end.clone().addScaledVector(dir, 0.014)], 0.0135, 4, "frame",
      { capStart: "frame", capEnd: "frame", u: [0.1, 0.3], phase: Math.PI / 4 });
    tube(B, [end.clone(), V(0.237, end.y, end.z)], 0.0068, 5, "steel", { capEnd: "steel" });
  }
  cart.add(B.mesh(mat, "crank"));

  /* wheels */
  for (const s of [-1, 1]) {
    B = new Builder();
    const N = 14, cx = s * 0.215;
    const node = (dx, r, j, n, uv) => {
      const a = (j / N) * Math.PI * 2 - Math.PI / 2;
      return [V(cx + s * dx, WR + Math.sin(a) * r, WZ + Math.cos(a) * r), n(a), uv(a)];
    };
    const faceUV = r => a => UV("wheel", 0.5 + Math.cos(a) * 0.5 * r / WR, 0.5 + Math.sin(a) * 0.5 * r / WR);
    const radial = tilt => a => V(s * Math.sin(tilt), Math.sin(a) * Math.cos(tilt), Math.cos(a) * Math.cos(tilt));
    const flatN = d => () => V(s * d, 0, 0);
    const outer = [], inner = [];
    for (let j = 0; j < N; j++) {
      outer.push(node(0.025, 0.084, j, flatN(1), faceUV(0.092)));
      inner.push(node(-0.025, WR, j, flatN(-1), faceUV(WR)));
      const u = j / N, v = (j + 1) / N;
      const tread = (dx, jj, uu, vv) => node(dx, WR, jj, radial(0), () => UV("tread", uu, vv));
      B.quad(tread(-0.025, j, u, 1), tread(0.012, j, u, 0.2), tread(0.012, j + 1, v, 0.2), tread(-0.025, j + 1, v, 1));
      B.quad(node(0.012, WR, j, radial(0.15), () => UV("tread", u, 0.2)),
        node(0.025, 0.084, j, radial(1.0), () => UV("tread", u, 0)),
        node(0.025, 0.084, j + 1, radial(1.0), () => UV("tread", v, 0)),
        node(0.012, WR, j + 1, radial(0.15), () => UV("tread", v, 0.2)));
    }
    for (let j = 1; j < N - 1; j++) {
      B.tri(outer[0], outer[j], outer[j + 1]);
      B.tri(inner[0], inner[j], inner[j + 1]);
    }
    cart.add(B.mesh(mat, s < 0 ? "wheel_left" : "wheel_right"));
  }

  // stand the origin under the middle
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true);
  cart.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  return root;
}
