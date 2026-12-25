import * as THREE from "three";

// Slow cooker, baseline. Same object as experiments/scout/slow-cooker, fewest triangles.
// Metres. Y up, origin under the middle, front is +Z.
// The ovals have 16 corners, put where the oval turns fastest, with one flat face at the front.
// The detailed model's painting is drawn as it was, then moved onto the new faces.

const RX = 0.166; // half length of the shell
const RZ = 0.13; // half width of the shell
const TEX = 1024; // width of the old painting and of the new texture
const TH = 512; // height of the new texture

// corners of one quarter of the oval, as shares of the half sizes
const Q16 = [[0.987, 0.2794], [0.8789, 0.63], [0.6514, 0.8574], [0.3551, 0.9834]];
const Q12 = [[0.9848, 0.3369], [0.7908, 0.7495], [0.4112, 0.9813]];
const Q8 = [[0.9663, 0.4844], [0.5215, 0.9571]];
const oval = (q) => {
  const r = [...q].reverse();
  return [...q, ...r.map(([x, z]) => [-x, z]), ...q.map(([x, z]) => [-x, -z]), ...r.map(([x, z]) => [x, -z])];
};
const O16 = oval(Q16);
const O12 = oval(Q12);
const O8 = oval(Q8);
const CHIP = 2; // the corner of O16 where the crock's rim is chipped

// the detailed model's 20-sided oval: its painting runs by corner number
const OLD = Array.from({ length: 20 }, (_, i) => {
  const c = Math.cos((i / 10) * Math.PI);
  const s = Math.sin((i / 10) * Math.PI);
  const e = 2 / 2.6;
  return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e];
});
// where a direction from the middle meets the old oval: [corner number and share, distance out (1 = on it)]
function oldAt(u, w) {
  if (u * u + w * w < 1e-12) return [0, 0];
  for (let i = 0; i < 20; i++) {
    const [ax, az] = OLD[i];
    const [bx, bz] = OLD[(i + 1) % 20];
    const ca = ax * w - az * u;
    const cb = u * bz - w * bx;
    if (ca >= -1e-9 && cb >= -1e-9 && ax * u + az * w > 0) {
      const f = ca / (ca + cb || 1);
      const px = ax + (bx - ax) * f;
      const pz = az + (bz - az) * f;
      return [i + f, Math.hypot(u, w) / Math.hypot(px, pz)];
    }
  }
  return [0, 0];
}
const interp = (knots, x) => {
  for (let k = 0; k < knots.length - 1; k++) {
    const [x0, y0] = knots[k];
    const [x1, y1] = knots[k + 1];
    if (x <= x1 || k === knots.length - 2) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- mesh helpers ----------
class Mesh {
  constructor() {
    this.p = [];
    this.n = [];
    this.t = [];
    this.i = [];
  }
  v(p, n, uv) {
    const l = Math.hypot(...n) || 1;
    this.p.push(...p);
    this.n.push(n[0] / l, n[1] / l, n[2] / l);
    this.t.push(uv[0] / TEX, 1 - uv[1] / TH);
    return this.p.length / 3 - 1;
  }
  // one triangle, turned to face the way its corners' normals point
  tri(a, b, c) {
    const P = (k) => new THREE.Vector3().fromArray(this.p, k * 3);
    const N = (k) => new THREE.Vector3().fromArray(this.n, k * 3);
    const f = P(b).sub(P(a)).cross(P(c).sub(P(a)));
    if (f.dot(N(a).add(N(b)).add(N(c))) < 0) this.i.push(a, c, b);
    else this.i.push(a, b, c);
  }
  fan(r) {
    for (let k = 1; k < r.length - 1; k++) this.tri(r[0], r[k], r[k + 1]);
  }
  // skin between two rows of corners; A and B may have different counts (closed rings with angles)
  strip(A, B) {
    for (let k = 0; k < A.length - 1; k++) {
      this.tri(A[k], A[k + 1], B[k]);
      this.tri(A[k + 1], B[k + 1], B[k]);
    }
  }
  zip(A, B, angA, angB) {
    let i = 0;
    let j = 0;
    const a = (k) => angA[k % A.length] + (k >= A.length ? 2 * Math.PI : 0);
    const b = (k) => angB[k % B.length] + (k >= B.length ? 2 * Math.PI : 0);
    while (i < A.length || j < B.length) {
      const stepA = j >= B.length || (i < A.length && a(i) + a(i + 1) <= b(j) + b(j + 1));
      const pa = A[i % A.length];
      const pb = B[j % B.length];
      if (stepA) this.tri(pa, A[++i % A.length], pb);
      else this.tri(pa, B[++j % B.length], pb);
    }
  }
  build(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}
const angles = (O) => O.map(([u, w]) => (Math.atan2(w, u) + 2 * Math.PI) % (2 * Math.PI));
// the way the true, round oval faces at a corner; tilt in degrees up from level
function facing([u, w], tilt, inward) {
  const x = (Math.sign(u) * Math.abs(u) ** 1.6) / RX;
  const z = (Math.sign(w) * Math.abs(w) ** 1.6) / RZ;
  const l = Math.hypot(x, z);
  const c = (Math.cos((tilt * Math.PI) / 180) / l) * (inward ? -1 : 1);
  return [x * c, Math.sin((tilt * Math.PI) / 180), z * c];
}
// how far round the 16-sided oval each corner is, in texture pixels (17 of them)
const ROUND = [0];
for (let k = 0; k < 16; k++) {
  const a = O16[k];
  const b = O16[(k + 1) % 16];
  ROUND.push(ROUND[k] + Math.hypot((b[0] - a[0]) * RX, (b[1] - a[1]) * RZ));
}
const PER = ROUND[16];
for (let k = 0; k <= 16; k++) ROUND[k] *= TEX / PER;

// ---------- where things sit in the new texture ----------
const S0 = 2; // shell strip
const SHELL = [[0, 0.033], [0.01, 0.02], [0.05, 0.0045], [0.147, 0]]; // height, distance in from RX/RZ
const SV = [S0];
for (let k = 1; k < 4; k++)
  SV.push(SV[k - 1] + 1000 * Math.hypot(SHELL[k][0] - SHELL[k - 1][0], SHELL[k][1] - SHELL[k - 1][1]));
const shellV = (y) => interp(SHELL.map(([h], k) => [h, SV[k]]), y);
const C0 = 170; // crock outside: flange 10, wall 20, rim top 6
const CV = [C0, C0 + 10, C0 + 30, C0 + 36];
const B0 = 216; // lid band: side 10, top 6
const BV = [B0, B0 + 10, B0 + 16];
const GLASS = { x: 160, y: 374, rx: 152, ry: 124 }; // the glass laid flat, seen from above
const BOWL = { x: 470, y: 374, rx: 150, ry: 124 }; // the crock's inside laid flat
const DIAL = { x: 710, y: 312 };
const PLASTIC = [710, 425];
const CORD = [830, 425];
const METAL = [950, 425];
const SOCK = { x: 900, y: 300, r: 40 }; // top of the knob socket

export default function make(step) {
  if (step === "under") return null;
  const group = new THREE.Group();
  group.name = "slow cooker";

  const canvas = document.createElement("canvas");
  canvas.width = TEX;
  canvas.height = TH;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  paint(canvas);

  const mat = (o) => new THREE.MeshStandardMaterial({ map: tex, ...o });
  const shellMat = mat({ roughness: 0.55, metalness: 0.2 });
  const crockMat = mat({ roughness: 0.32, metalness: 0 });
  const bandMat = mat({ roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide });
  const plasticMat = mat({ roughness: 0.6, metalness: 0 });
  const glassMat = mat({ roughness: 0.15, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  glassMat.userData.name = "glass";

  // a 16-sided ring with a seam (17 corners), for the wrapped strips
  const wrap = (m, y, d, v, tilt, dip = 0) =>
    Array.from({ length: 17 }, (_, k) => {
      const o = O16[k % 16];
      const yy = y - (k === CHIP ? dip : 0);
      return m.v([o[0] * (RX - d), yy, o[1] * (RZ - d)], facing(o, tilt), [ROUND[k], v]);
    });
  // a closed ring on a picture laid flat; f is how far out on that picture
  const flat = (m, O, y, rx, rz, pic, f, tilt, inward, dip = 0) =>
    O.map((o, k) =>
      m.v([o[0] * rx, y - (k === CHIP ? dip : 0), o[1] * rz], facing(o, tilt, inward), [
        pic.x + o[0] * pic.rx * f,
        pic.y + o[1] * pic.ry * f,
      ])
    );

  // ---------- shell: base 14, foot 32, body 64 ----------
  {
    const m = new Mesh();
    const foot = SHELL[0];
    m.fan(O16.map((o) => m.v([o[0] * (RX - foot[1]), 0, o[1] * (RZ - foot[1])], [0, -1, 0], [PLASTIC[0] + o[0] * 40, PLASTIC[1] + o[1] * 20])));
    m.strip(wrap(m, ...SHELL[0], SV[0], -15), wrap(m, ...SHELL[1], SV[1], -15));
    const mid = wrap(m, ...SHELL[2], SV[2], -9);
    m.strip(wrap(m, ...SHELL[1], SV[1], -22), mid);
    m.strip(mid, wrap(m, ...SHELL[3], SV[3], 0));
    group.add(m.build(shellMat, "shell body"));
  }

  // ---------- crock: flange 32, wall 32, rim 32, inside 28 + 20 + 6 ----------
  {
    const m = new Mesh();
    m.strip(wrap(m, 0.147, 0, CV[0], 48), wrap(m, 0.152, 0.0085, CV[1], 48));
    m.strip(wrap(m, 0.152, 0.0085, CV[1], 0), wrap(m, 0.172, 0.01, CV[2], 0, 0.007));
    m.strip(wrap(m, 0.172, 0.01, CV[2], 90, 0.007), wrap(m, 0.172, 0.016, CV[3], 90, 0.007));
    const a = flat(m, O16, 0.172, RX - 0.016, RZ - 0.016, BOWL, BOWL_F[3], 8, true, 0.007);
    const b = flat(m, O12, 0.12, RX - 0.024, RZ - 0.024, BOWL, BOWL_F[2], 24, true);
    const c = flat(m, O8, 0.076, RX - 0.056, RZ - 0.056, BOWL, BOWL_F[1], 66, true);
    m.zip(a, b, angles(O16), angles(O12));
    m.zip(b, c, angles(O12), angles(O8));
    m.fan(c);
    group.add(m.build(crockMat, "crock"));
  }

  // ---------- lid: band 64, glass 86, knob socket 22 ----------
  const lid = new THREE.Group();
  lid.name = "lid";
  group.add(lid);
  {
    const m = new Mesh();
    m.strip(wrap(m, 0.172, 0.006, BV[0], 0), wrap(m, 0.182, 0.006, BV[1], 0));
    m.strip(wrap(m, 0.182, 0.006, BV[1], 90), wrap(m, 0.182, 0.012, BV[2], 90));
    lid.add(m.build(bandMat, "lid band"));
  }
  {
    const m = new Mesh();
    const ring = (k, O, tilt) => {
      const [s, y] = DOME[k];
      return flat(m, O, y, (RX - 0.012) * s, (RZ - 0.012) * s, GLASS, DOME_F[k], tilt);
    };
    const a = ring(4, O16, 6);
    const b = ring(3, O16, 26);
    const c = ring(2, O12, 52);
    const d = ring(1, O8, 80);
    m.zip(a, b, angles(O16), angles(O16));
    m.zip(b, c, angles(O16), angles(O12));
    m.zip(c, d, angles(O12), angles(O8));
    m.fan(d);
    lid.add(m.build(glassMat, "glass lid"));
  }
  {
    const m = new Mesh();
    const ring = (r, y, up) =>
      Array.from({ length: up ? 8 : 9 }, (_, k) => {
        const c = Math.cos((k / 4) * Math.PI);
        const s = Math.sin((k / 4) * Math.PI);
        const uv = up ? [SOCK.x + c * SOCK.r * 0.95, SOCK.y + s * SOCK.r * 0.95] : [METAL[0] - 40 + k * 10, METAL[1] + (y > 0.26 ? -18 : 18)];
        return m.v([c * r, y, s * r], up ? [0, 1, 0] : [c, 0.14, s], uv);
      });
    m.strip(ring(0.0133, 0.255), ring(0.0113, 0.27));
    m.fan(ring(0.0113, 0.27, true));
    lid.add(m.build(bandMat, "knob socket"));
  }

  // ---------- side handles: 6 pieces, 4 sides, 48 each ----------
  for (const sg of [1, -1]) {
    const m = new Mesh();
    const path = [[0.16, 0.1345], [0.1718, 0.1338], [0.1838, 0.1238], [0.1896, 0.1075], [0.1875, 0.0915], [0.1772, 0.0788], [0.157, 0.071]];
    const rings = path.map(([x, y], k) => {
      const p = path[Math.max(k - 1, 0)];
      const q = path[Math.min(k + 1, 6)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ox = -(q[1] - p[1]) / l; // outward, away from the loop's hole
      const oy = (q[0] - p[0]) / l;
      const f = 1 + 0.32 * (Math.abs(k - 3) / 3) ** 1.5;
      const corner = (o, z, u) =>
        m.v([(x + ox * o * f) * sg, y + oy * o * f, z * f], [ox * o * sg * 140, oy * o * 140, z * 45], [PLASTIC[0] - 45 + k * 15, PLASTIC[1] - 18 + u]);
      const r = [corner(0.0054, -0.0088, 0), corner(0.0054, 0.0088, 18), corner(-0.0046, 0.0112, 30), corner(-0.0046, -0.0112, 12)];
      return [...r, r[0]];
    });
    for (let k = 0; k < 6; k++) m.strip(rings[k], rings[k + 1]);
    group.add(m.build(plasticMat, sg > 0 ? "handle right" : "handle left"));
  }

  // ---------- front dial: side 20, face 8 (its bezel is painted on the shell) ----------
  {
    const m = new Mesh();
    const ring = (z, face) =>
      Array.from({ length: face ? 10 : 11 }, (_, k) => {
        const c = Math.cos(((k + 0.5) / 5) * Math.PI);
        const s = Math.sin(((k + 0.5) / 5) * Math.PI);
        const x = c * 0.0213;
        const y = s * 0.0213;
        return m.v([x, DY + y, z], face ? [0, 0, 1] : [c, s, 0], [DIAL.x + x * 3200, DIAL.y - y * 3200]);
      });
    m.strip(ring(0.118), ring(0.1372));
    m.fan(ring(0.1372, true));
    group.add(m.build(plasticMat, "dial"));
  }

  // ---------- cord: 3 pieces lying on the shell, open where they touch it, 18 + 4 for the ends ----------
  {
    const m = new Mesh();
    const e = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const back = O16.slice(12).map((o) => o); // from the middle of the back round to +x
    const pts = [[-0.018, back[0][1]], back[0], back[1], e(back[1], back[2], 0.88)];
    const at = (o, y, off) => {
      const d = interp(SHELL, y) - off;
      return [o[0] * (RX - d), y, o[1] * (RZ - d)];
    };
    const rows = pts.map((o, k) => {
      const f = facing(o, 0);
      const uv = (v) => [CORD[0] - 40 + k * 26, CORD[1] + v];
      return [
        m.v(at(o, 0.0382, -0.001), [f[0] * 0.5, -0.8, f[2] * 0.5], uv(18)),
        m.v(at(o, 0.0412, 0.0074), [f[0], -0.45, f[2]], uv(6)),
        m.v(at(o, 0.0472, 0.0074), [f[0], 0.45, f[2]], uv(-6)),
        m.v(at(o, 0.0502, -0.001), [f[0] * 0.5, 0.8, f[2] * 0.5], uv(-18)),
      ];
    });
    for (let k = 0; k < 3; k++) m.strip(rows[k], rows[k + 1]);
    for (const [k, way] of [[0, -1], [3, 1]]) {
      const a = new THREE.Vector3(...at(pts[k ? 2 : 0], 0.044, 0));
      const b = new THREE.Vector3(...at(pts[k ? 3 : 1], 0.044, 0));
      const n = b.sub(a).multiplyScalar(way).toArray();
      const c = rows[k].map((q, j) => m.v(m.p.slice(q * 3, q * 3 + 3), n, [CORD[0] - 44 + j * 3, CORD[1] + 21]));
      m.fan(c);
    }
    group.add(m.build(plasticMat, "cord"));
  }
  return group;
}

const DY = 0.062; // height of the dial
// dome rings from the middle out: share of the oval, height; then how far out on the flat picture
const DOME = [[0, 0.2575], [0.4, 0.2575], [0.8, 0.2395], [0.96, 0.211], [1, 0.182]];
const DOME_F = [0];
for (let k = 1; k < 5; k++)
  DOME_F.push(DOME_F[k - 1] + Math.hypot((DOME[k][0] - DOME[k - 1][0]) * 0.154, DOME[k][1] - DOME[k - 1][1]));
for (let k = 1; k < 5; k++) DOME_F[k] /= DOME_F[4] / 1;
// the crock's inside from the middle out, the same way
const BOWL_F = [0, 0.51, 0.765, 1];

// ---------- the painting ----------
function paint(out) {
  // First the detailed model's painting, at twice the size, laid out as it was there.
  const big = document.createElement("canvas");
  big.width = big.height = TEX * 2;
  const ctx = big.getContext("2d", { willReadFrequently: true });
  ctx.scale(2, 2);

  // the detailed model's rings, only as far as the painting needs them: distance along the wall
  const ringOf = (y, rx, rz) => OLD.map(([u, w]) => [u * rx, y, w * rz]);
  const D = (y, d) => ringOf(y, RX - d, RZ - d);
  const run = (y0, ...rings) => {
    const vs = [y0];
    for (let j = 1; j < rings.length; j++) {
      let s = 0;
      for (let i = 0; i < 20; i++) s += Math.hypot(...[0, 1, 2].map((q) => rings[j][i][q] - rings[j - 1][i][q]));
      vs.push(vs[j - 1] + (s / 20) * 1000);
    }
    return { vs, end: vs[vs.length - 1] };
  };
  const foot = run(0, D(0, 0.035), D(0.01, 0.035));
  const ledge = run(foot.end, D(0.01, 0.035), D(0.01, 0.02));
  const bodyYs = [0.01, 0.04, 0.09, 0.125, 0.146];
  const body = run(ledge.end, D(0.01, 0.02), D(0.04, 0.007), D(0.09, 0.001), D(0.125, 0), D(0.146, 0));
  const shellEnd = body.end + 10;
  const vOfY = (y) => interp(bodyYs.map((h, k) => [h, body.vs[k]]), y);
  const CY0 = 200;
  const k1 = run(CY0, D(0.146, 0.003), D(0.152, 0.003));
  const k2 = run(k1.end, D(0.152, 0.003), D(0.152, 0.01));
  const k3 = run(k2.end, D(0.152, 0.01), D(0.172, 0.01));
  const k4 = run(k3.end, D(0.172, 0.01), D(0.172, 0.016));
  const k5 = run(k4.end, D(0.172, 0.016), D(0.15, 0.018), D(0.115, 0.026), D(0.085, 0.045), D(0.074, 0.065), ringOf(0.07, 0, 0));
  const crockEnd = k5.end;
  const BY0 = Math.ceil(crockEnd) + 14;
  const b1 = run(BY0, D(0.172, 0.006), D(0.182, 0.006));
  const b2 = run(b1.end, D(0.182, 0.006), D(0.182, 0.012));
  const bandEnd = b2.end;
  const GY0 = Math.ceil(bandEnd) + 14;
  const dome = (y, s) => ringOf(y, (RX - 0.012) * s, (RZ - 0.012) * s);
  const glass = run(GY0, dome(0.182, 1), dome(0.198, 0.985), dome(0.22, 0.92), dome(0.24, 0.78), dome(0.253, 0.52), dome(0.259, 0.22), dome(0.2595, 0));
  const N = 20;

  const [PLASTIC, CORD, METAL] = [[250, 900], [370, 900], [520, 900]]; // out of the way; drawn again below
  // ================= texture =================
  const rnd = rng(7);
  const R = (a, b) => a + (b - a) * rnd();
  ctx.fillStyle = "#26221f";
  ctx.fillRect(0, 0, TEX, TEX);

  const speckles = (x, y, w, h, count, cols, rmax) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
      const r = R(0.5, rmax);
      ctx.fillRect(x + rnd() * w, y + rnd() * h, r, r);
    }
  };
  const blob = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const wrapBlob = (x, y, r, rgb, a) => {
    blob(x, y, r, rgb, a);
    if (x - r < 0) blob(x + TEX, y, r, rgb, a);
    if (x + r > TEX) blob(x - TEX, y, r, rgb, a);
  };

  // plastic patch (handles, bezel, shell underside)
  ctx.fillStyle = "#24201d";
  ctx.fillRect(PLASTIC[0] - 50, PLASTIC[1] - 25, 100, 50);
  speckles(PLASTIC[0] - 50, PLASTIC[1] - 25, 100, 50, 500, ["#3a342f", "#15120f", "#4a423a"], 2);
  // cord patch: yellowed cream
  ctx.fillStyle = "#cdbf98";
  ctx.fillRect(CORD[0] - 50, CORD[1] - 25, 100, 50);
  speckles(CORD[0] - 50, CORD[1] - 25, 100, 50, 300, ["#b4a57c", "#ddd0ab", "#8d7d57"], 2);
  // metal patch
  ctx.fillStyle = "#a9aaa8";
  ctx.fillRect(METAL[0] - 50, METAL[1] - 25, 100, 50);
  speckles(METAL[0] - 50, METAL[1] - 25, 100, 50, 300, ["#8f9092", "#c4c4c0", "#7a5a40"], 2);

  // ---- shell strip ----
  {
    const h = Math.ceil(shellEnd) + 4;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#8a6420");
    g.addColorStop(0.35, "#b48a30");
    g.addColorStop(1, "#c79f43");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TEX, h);
    // dust and tone patches
    for (let i = 0; i < 40; i++) wrapBlob(R(0, TEX), R(10, shellEnd), R(25, 70), "92,66,24", 0.14);
    for (let i = 0; i < 18; i++) wrapBlob(R(0, TEX), R(30, shellEnd), R(15, 40), "226,196,120", 0.1);
    speckles(0, 0, TEX, h, 5000, ["rgba(40,24,6,0.18)", "rgba(255,235,180,0.12)", "rgba(0,0,0,0.1)"], 2.2);
    // dark foot band
    ctx.fillStyle = "#2a2623";
    ctx.fillRect(0, 0, TEX, ledge.end + 1);
    speckles(0, 0, TEX, ledge.end, 300, ["#3d3732", "#171412"], 2);
    // rust at the foot and lip, and scattered
    for (let i = 0; i < 26; i++) wrapBlob(R(0, TEX), R(ledge.end, ledge.end + 40), R(8, 26), "122,54,18", R(0.5, 0.85));
    for (let i = 0; i < 12; i++) wrapBlob(R(0, TEX), R(body.end - 12, shellEnd), R(6, 18), "110,48,16", R(0.5, 0.8));
    for (let i = 0; i < 9; i++) wrapBlob(R(0, TEX), R(40, 140), R(5, 14), "128,60,22", R(0.5, 0.8));
    // rust runs and grime drips from the lip
    for (let i = 0; i < 26; i++) {
      const x = R(0, TEX);
      const len = R(30, 90);
      const gr = ctx.createLinearGradient(0, body.end, 0, body.end - len);
      gr.addColorStop(0, "rgba(96,44,16,0.5)");
      gr.addColorStop(1, "rgba(96,44,16,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(x, body.end - len, R(1.5, 4), len);
    }
    // scratches
    ctx.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = rnd() < 0.5 ? "rgba(240,222,170,0.4)" : "rgba(40,24,6,0.35)";
      const x = R(0, TEX);
      const y = R(ledge.end + 5, body.end);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + R(-26, 26), y + R(-8, 8));
      ctx.stroke();
    }
    // front label (u 0.25 is the middle of the front; the oval's UVs run narrower there)
    ctx.save();
    ctx.translate(256, vOfY(0.112));
    ctx.rotate(Math.PI);
    ctx.scale(0.74, 1);
    ctx.fillStyle = "#e4d9b8";
    ctx.fillRect(-62, -14, 124, 28);
    ctx.strokeStyle = "#5a3a1a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-60, -12, 120, 24);
    ctx.fillStyle = "#4a2f16";
    ctx.font = "bold 17px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SIMMERLY", 0, -1);
    ctx.font = "bold 7px sans-serif";
    ctx.fillText("3.5 L  ·  LOW  HIGH  WARM", 0, 9);
    speckles(-62, -14, 124, 28, 80, ["rgba(90,60,30,0.35)", "rgba(40,24,6,0.3)"], 1.6);
    ctx.fillStyle = "rgba(122,54,18,0.5)";
    ctx.fillRect(40, -14, 22, 6);
    ctx.restore();
    // dial marks on the shell
    ctx.save();
    ctx.translate(256, vOfY(DY));
    ctx.rotate(Math.PI);
    ctx.scale(0.74, 1);
    ctx.fillStyle = "#3b2a14";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HIGH", -62, 0);
    ctx.fillText("LOW", 62, 0);
    ctx.restore();
  }

  // ---- crock ----
  {
    const top = CY0 - 4;
    const bot = Math.ceil(crockEnd) + 4;
    ctx.fillStyle = "#e3d8ba";
    ctx.fillRect(0, top, TEX, bot - top);
    // tone: outer wall (k1..k3) a little warmer and grimy
    ctx.fillStyle = "#d8c9a3";
    ctx.fillRect(0, CY0, TEX, k3.end - CY0);
    ctx.fillStyle = "rgba(90,60,30,0.2)";
    ctx.fillRect(0, CY0, TEX, k1.end - CY0);
    // rim top: brown unglazed rim
    ctx.fillStyle = "#8a6a46";
    ctx.fillRect(0, k3.end, TEX, k4.end - k3.end);
    // glaze speckle
    speckles(0, top, TEX, bot - top, 5000, ["rgba(110,70,40,0.35)", "rgba(255,255,255,0.25)", "rgba(80,50,30,0.2)"], 1.8);
    // burnt-on food: a ring on the wall and a stain on the floor
    const wallV = k5.vs[2];
    const floorV = k5.vs[4];
    for (let i = 0; i < 30; i++) wrapBlob(R(0, TEX), R(wallV - 6, floorV), R(15, 40), "96,58,26", R(0.18, 0.4));
    const g = ctx.createLinearGradient(0, k5.vs[1], 0, floorV);
    g.addColorStop(0, "rgba(110,70,34,0)");
    g.addColorStop(0.5, "rgba(110,70,34,0.45)");
    g.addColorStop(1, "rgba(110,70,34,0.15)");
    ctx.fillStyle = g;
    ctx.fillRect(0, k5.vs[1], TEX, floorV - k5.vs[1]);
    for (let i = 0; i < 25; i++) wrapBlob(R(0, TEX), R(floorV, crockEnd), R(10, 28), "70,40,18", R(0.35, 0.65));
    // crazing
    ctx.strokeStyle = "rgba(100,70,40,0.4)";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 90; i++) {
      let x = R(0, TEX);
      let y = R(k3.end, crockEnd);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += R(-14, 14);
        y += R(-10, 10);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // chips: bare bisque at the rim near index 3, and a nick on the flange
    const cu = (3 / N) * TEX;
    ctx.fillStyle = "#7a5436";
    ctx.beginPath();
    ctx.ellipse(cu, k3.end + 6, 38, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c5a881";
    ctx.beginPath();
    ctx.ellipse(cu + 3, k3.end + 4, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5436";
    ctx.beginPath();
    ctx.ellipse((13 / N) * TEX, k1.vs[0] + 6, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse((9.2 / N) * TEX, k3.end + 3, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // hairline crack from the rim chip
    ctx.strokeStyle = "rgba(70,45,25,0.7)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cu + 6, k3.end + 14);
    ctx.lineTo(cu + 12, k3.end + 40);
    ctx.lineTo(cu + 6, k3.end + 70);
    ctx.stroke();
  }

  // ---- lid band ----
  {
    const top = BY0 - 3;
    const bot = Math.ceil(bandEnd) + 3;
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, "#8f908e");
    g.addColorStop(0.5, "#c3c3bf");
    g.addColorStop(1, "#8a8b89");
    ctx.fillStyle = g;
    ctx.fillRect(0, top, TEX, bot - top);
    speckles(0, top, TEX, bot - top, 700, ["rgba(110,70,40,0.5)", "rgba(40,40,40,0.35)", "rgba(255,255,255,0.3)"], 1.8);
    for (let i = 0; i < 14; i++) wrapBlob(R(0, TEX), R(top, bot), R(5, 12), "130,66,28", 0.6);
  }

  // ---- glass lid: alpha is the see-through; cracks radiate from the empty knob hole ----
  {
    const top = GY0 - 3;
    const bot = Math.ceil(glass.end) + 3;
    ctx.clearRect(0, top, TEX, bot - top);
    ctx.fillStyle = "rgba(198,222,216,0.26)";
    ctx.fillRect(0, top, TEX, bot - top);
    // smudges and dried mineral rings
    for (let i = 0; i < 30; i++) wrapBlob(R(0, TEX), R(top, bot), R(20, 55), "90,80,56", R(0.1, 0.22));
    for (let i = 0; i < 8; i++) wrapBlob(R(0, TEX), R(top, bot), R(14, 30), "255,255,255", R(0.15, 0.3));
    // dirtier toward the rim
    const gr = ctx.createLinearGradient(0, top, 0, top + 40);
    gr.addColorStop(0, "rgba(80,70,50,0.35)");
    gr.addColorStop(1, "rgba(80,70,50,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, top, TEX, 40);
    const crack = (u0, len, wob, w) => {
      // from the centre (end of the strip) toward the rim at column u0
      let x = u0;
      let y = glass.end - 2;
      const pts = [[x, y]];
      const steps = Math.ceil(len / 14);
      for (let s = 0; s < steps; s++) {
        x += R(-wob, wob);
        y -= len / steps;
        pts.push([x, y]);
      }
      for (const [col, lw, dx] of [["rgba(20,28,28,0.55)", w + 1.2, 1.2], ["rgba(240,250,248,0.95)", w, 0]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py)));
        ctx.stroke();
      }
      return pts;
    };
    const full = glass.end - glass.vs[0];
    const main = crack(150, full * 0.98, 7, 3);
    // a branch off the long crack
    {
      const [bx, by] = main[Math.floor(main.length * 0.45)];
      ctx.strokeStyle = "rgba(240,250,248,0.9)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 30, by - 34);
      ctx.lineTo(bx + 52, by - 40);
      ctx.lineTo(bx + 92, by - 70);
      ctx.stroke();
    }
    crack(70, full * 0.55, 8, 2.6);
    crack(320, full * 0.4, 8, 2.4);
    crack(500, full * 0.7, 8, 2.6);
    crack(670, full * 0.3, 6, 1.6);
    crack(820, full * 0.5, 8, 2.4);
    crack(950, full * 0.35, 6, 1.6);
    // a ring crack around the hole
    ctx.strokeStyle = "rgba(240,250,248,0.8)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, glass.end - 22);
    ctx.lineTo(TEX, glass.end - 22);
    ctx.stroke();
  }

  // ================= moved onto the new faces =================
  const src = ctx.getImageData(0, 0, TEX * 2, TEX * 2).data;
  const g = out.getContext("2d");
  const img = g.createImageData(TEX, TH);
  // the old painting at a corner number and a height, averaged over four pixels, see-through edges and all
  const put = (x, y, idx, v) => {
    const sx = Math.floor((idx / 20) * TEX * 2 - 0.5);
    const sy = Math.floor(v * 2 - 0.5);
    let r = 0, gr = 0, b = 0, a = 0;
    for (let q = 0; q < 4; q++) {
      const k = (Math.min(2047, Math.max(0, sy + (q >> 1))) * 2048 + ((sx + (q & 1) + 2048) % 2048)) * 4;
      const w = src[k + 3];
      r += src[k] * w;
      gr += src[k + 1] * w;
      b += src[k + 2] * w;
      a += w;
    }
    const o = (y * TEX + x) * 4;
    img.data[o] = r / (a || 1);
    img.data[o + 1] = gr / (a || 1);
    img.data[o + 2] = b / (a || 1);
    img.data[o + 3] = a / 4;
  };
  const cols = Array.from({ length: TEX }, (_, x) => {
    let k = 0;
    while (ROUND[k + 1] < x + 0.5) k++;
    const f = (x + 0.5 - ROUND[k]) / (ROUND[k + 1] - ROUND[k]);
    const a = O16[k];
    const b = O16[(k + 1) % 16];
    return oldAt(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)[0];
  });
  const strip = (y0, y1, knots) => {
    for (let y = y0; y < y1; y++) for (let x = 0; x < TEX; x++) put(x, y, cols[x], interp(knots, y + 0.5));
  };
  strip(0, Math.ceil(SV[3]) + 3, [
    [SV[0], 0], [SV[1], ledge.end],
    ...[0.04, 0.09, 0.125, 0.146].map((y) => [shellV(y === 0.146 ? 0.147 : y), vOfY(y)]),
  ]);
  strip(C0 - 3, C0 + 39, [[CV[0], CY0], [CV[1], k2.end], [CV[2], k3.end], [CV[3], k4.end]]);
  strip(B0 - 3, B0 + 19, [[BV[0], BY0], [BV[1], b1.end], [BV[2], bandEnd]]);
  const laid = (pic, knots) => {
    for (let y = pic.y - pic.ry - 3; y < Math.min(TH, pic.y + pic.ry + 3); y++)
      for (let x = pic.x - pic.rx - 3; x < pic.x + pic.rx + 3; x++) {
        // near the middle one pixel covers many old ones, so take 25 samples, or thin cracks break up
        let sum = [0, 0, 0, 0];
        const o = (y * TEX + x) * 4;
        for (let q = 0; q < 25; q++) {
          const [idx, r] = oldAt((x + 0.1 + 0.2 * (q % 5) - pic.x) / pic.rx, (y + 0.1 + 0.2 * Math.floor(q / 5) - pic.y) / pic.ry);
          put(x, y, idx, interp(knots, Math.min(r, 1)));
          const a = img.data[o + 3];
          sum = [sum[0] + img.data[o] * a, sum[1] + img.data[o + 1] * a, sum[2] + img.data[o + 2] * a, sum[3] + a];
        }
        for (let c = 0; c < 3; c++) img.data[o + c] = sum[c] / (sum[3] || 1);
        img.data[o + 3] = sum[3] / 25;
      }
  };
  laid(GLASS, [[0, glass.end], [DOME_F[1], (glass.vs[4] + glass.vs[5]) / 2 - 8], [DOME_F[2], glass.vs[3]], [DOME_F[3], glass.vs[1] + 14], [1, glass.vs[0]]]);
  laid(BOWL, [[0, crockEnd], [BOWL_F[1], (k5.vs[3] + k5.vs[4]) / 2], [BOWL_F[2], k5.vs[2] - 5], [1, k5.vs[0]]]);
  g.putImageData(img, 0, 0);
  paintSmall(g, rnd, cols);
}

function paintSmall(ctx, rnd, cols) {
  const R = (a, b) => a + (b - a) * rnd();
  const speckles = (x, y, w, h, count, list, rmax) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = list[Math.floor(rnd() * list.length)];
      const r = R(0.5, rmax);
      ctx.fillRect(x + rnd() * w, y + rnd() * h, r, r);
    }
  };
  // the shell's lip: a worn edge, then the dark joint under the crock's flange
  ctx.fillStyle = "rgba(236,208,132,0.35)";
  ctx.fillRect(0, SV[3] - 2, TEX, 1.4);
  ctx.fillStyle = "rgba(74,46,18,0.75)";
  ctx.fillRect(0, C0 - 3, TEX, 4.6);
  ctx.fillStyle = "rgba(96,74,46,0.24)"; // the flange is grimier than the wall
  ctx.fillRect(0, CV[0], TEX, CV[1] - CV[0]);
  // the crock's floor: glaze and stains over the pinched middle of the old painting
  const spot = (x, y, r, rgb, a) => {
    const sg = ctx.createRadialGradient(x, y, 0, x, y, r);
    sg.addColorStop(0, `rgba(${rgb},${a})`);
    sg.addColorStop(0.5, `rgba(${rgb},${a * 0.8})`);
    sg.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = sg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  spot(BOWL.x, BOWL.y, 62, "205,190,156", 0.95);
  for (const [x, y, r, a] of [[-22, 8, 20, 0.4], [16, -14, 15, 0.35], [30, 16, 18, 0.3], [2, 24, 12, 0.35], [-10, -20, 10, 0.3]])
    spot(BOWL.x + x, BOWL.y + y, r, "84,52,26", a);
  speckles(BOWL.x - 45, BOWL.y - 35, 90, 70, 90, ["rgba(110,70,40,0.4)", "rgba(80,50,30,0.3)"], 1.6);
  ctx.fillStyle = "rgba(90,60,30,0.28)"; // shade where the wall meets the flange
  ctx.fillRect(0, CV[1] - 1, TEX, 2.6);

  // bezel, 58 mm across, round the dial
  const bx = cols.findIndex((c) => c >= 5);
  const by = shellV(DY);
  const px = (TEX / PER) * 0.029 * 1.03;
  const round = (sx, sy, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(bx, by, sx, sy, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.save();
  ctx.translate(0, -1.6); // down is up here: the shadow falls below
  round(px + 1.6, 30.4, "rgba(30,18,8,0.55)");
  ctx.restore();
  round(px, 29, "#4a433c");
  ctx.save();
  ctx.translate(0, -1);
  round(px - 0.8, 28, "#24201d");
  ctx.restore();
  round(px * 0.78, 22.8, "#15120f");

  // flat patches
  const patch = ([x, y], base, n, list) => {
    ctx.fillStyle = base;
    ctx.fillRect(x - 50, y - 25, 100, 50);
    speckles(x - 50, y - 25, 100, 50, n, list, 2);
  };
  patch(PLASTIC, "#24201d", 500, ["#3a342f", "#15120f", "#4a423a"]);
  patch(CORD, "#cdbf98", 300, ["#b4a57c", "#ddd0ab", "#8d7d57"]);
  patch(METAL, "#a9aaa8", 300, ["#8f9092", "#c4c4c0", "#7a5a40"]);

  // top of the knob socket, with its hole
  ctx.fillStyle = "#b2b3b0";
  ctx.fillRect(SOCK.x - 44, SOCK.y - 44, 88, 88);
  speckles(SOCK.x - 44, SOCK.y - 44, 88, 88, 160, ["#8f9092", "#cfcfca", "#7a5a40"], 3);
  const h = ctx.createRadialGradient(SOCK.x, SOCK.y + 5, 4, SOCK.x, SOCK.y, 23);
  h.addColorStop(0, "#8d8983");
  h.addColorStop(0.75, "#6e6a65");
  h.addColorStop(1, "#3d3a37");
  ctx.fillStyle = h;
  ctx.beginPath();
  ctx.arc(SOCK.x, SOCK.y, 23, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(DIAL.x - 80, DIAL.y - 920);
  // ---- dial face ----
  {
    const cx = 80;
    const cy = 920;
    ctx.fillStyle = "#26211d";
    ctx.fillRect(10, 850, 140, 140);
    ctx.fillStyle = "#312b26";
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e1a17";
    ctx.beginPath();
    ctx.arc(cx, cy, 53, 0, Math.PI * 2);
    ctx.fill();
    // ticks
    ctx.strokeStyle = "#cbbf9a";
    ctx.lineWidth = 2.5;
    for (let k = 0; k <= 4; k++) {
      const a = (-215 + k * 62) * (Math.PI / 180);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
      ctx.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
      ctx.stroke();
    }
    // pointer
    ctx.strokeStyle = "#e9dcb4";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 6);
    ctx.lineTo(cx - 36, cy - 14);
    ctx.stroke();
    speckles(10, 850, 140, 140, 300, ["rgba(255,255,255,0.12)", "rgba(0,0,0,0.25)"], 1.8);
  }
  // the light edge of the face
  ctx.strokeStyle = "#5a5148";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(80, 920, 62, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
}
