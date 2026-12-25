// Seed packet: a torn paper envelope lying on its back. Units below are mm, scaled to metres.
import * as THREE from "three";

const MM = 0.001;
const HW = 41, HL = 57.5;              // half width, half length
const TEX = 512;
const FW = 357, FH = 500;              // front print area in the atlas (4.35 px per mm)

// Atlas areas, with clear space between them.
const R_FLAP = { x: 376, y: 4, w: 128, h: 128 };
const R_IN = { x: 376, y: 152, w: 128, h: 160 };
const R_BACK = { x: 376, y: 332, w: 128, h: 172 };
const R_EDGE = { x: 8, y: 505, w: 340, h: 5 };

// Torn edges, left to right: [x, z]
const TEAR_FRONT = [[-41, -43], [-33, -46.5], [-25, -40.5], [-15, -44], [-6, -38], [3, -41], [13, -37], [23, -43], [31, -40], [41, -46]];
const TEAR_BACK = [[-41, -53], [-31, -57.5], [-23, -52.5], [-12, -55.5], [-3, -51], [9, -54.5], [18, -50], [28, -55.5], [35, -52], [41, -54]];

// ---------------- texture ----------------

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(seed) {
  const r = rng(seed), g = [];
  for (let i = 0; i < 4096; i++) g.push(r());
  const at = (x, y) => g[((y & 63) << 6) | (x & 63)];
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

const PAPER = "#a89c84";
const RED = "#7a4840";
const GREEN = "#5a6555";

const px = (x) => (x + HW) * (FW / (2 * HW));
const py = (z) => (z + HL) * (FH / (2 * HL));

function spaced(ctx, text, cx, y, gap) {
  const widths = [...text].map((c) => ctx.measureText(c).width);
  let x = cx - (widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1)) / 2;
  ctx.textAlign = "left";
  [...text].forEach((c, i) => { ctx.fillText(c, x, y); x += widths[i] + gap; });
}

function leaf(ctx, x0, y0, x1, y1, wide, bend) {
  // stalk, then a broad wavy-edged radish leaf
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const at = (t, s) => [x0 + dx * t + nx * (s + bend * Math.sin(t * Math.PI)), y0 + dy * t + ny * (s + bend * Math.sin(t * Math.PI))];
  const half = [[0.24, 0.06], [0.34, 0.42], [0.44, 0.3], [0.56, 0.82], [0.66, 0.68], [0.78, 1], [0.92, 0.76], [1, 0]];
  ctx.fillStyle = GREEN;
  ctx.beginPath();
  ctx.moveTo(...at(0.2, 0));
  for (const [t, s] of half) ctx.lineTo(...at(t, s * wide));
  for (const [t, s] of [...half].reverse().slice(1)) ctx.lineTo(...at(t, -s * wide));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(...at(0.3, 0), ...at(0.45, 0)); ctx.stroke();
  // midrib and veins in the paper colour
  ctx.strokeStyle = "rgba(168,156,132,0.65)";
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(...at(0.3, 0)); ctx.quadraticCurveTo(...at(0.6, 0), ...at(0.9, 0)); ctx.stroke();
  ctx.lineWidth = 1.6;
  for (const t of [0.46, 0.62]) for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(...at(t, 0)); ctx.lineTo(...at(t + 0.15, s * wide * 0.55)); ctx.stroke();
  }
}

function radish(ctx, cx, cy) {
  const r = 58;
  leaf(ctx, cx - 6, cy - r + 6, cx - 82, cy - 122, 30, -8);
  leaf(ctx, cx + 8, cy - r + 6, cx + 80, cy - 116, 28, 9);
  leaf(ctx, cx, cy - r + 4, cx + 4, cy - 142, 32, 3);
  // root
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.bezierCurveTo(cx + 36, cy - r - 4, cx + r + 8, cy - 30, cx + r + 4, cy + 4);
  ctx.bezierCurveTo(cx + r, cy + 40, cx + 30, cy + 50, cx + 6, cy + 62);
  ctx.quadraticCurveTo(cx + 1, cy + 68, cx, cy + 76);
  ctx.quadraticCurveTo(cx - 3, cy + 66, cx - 10, cy + 61);
  ctx.bezierCurveTo(cx - 36, cy + 50, cx - r, cy + 38, cx - r - 3, cy + 2);
  ctx.bezierCurveTo(cx - r - 6, cy - 32, cx - 34, cy - r - 4, cx, cy - r);
  ctx.fill();
  // tail
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(cx, cy + 73); ctx.bezierCurveTo(cx + 3, cy + 84, cx - 9, cy + 87, cx - 5, cy + 97); ctx.stroke();
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, TEX, TEX);

  // print
  ctx.fillStyle = RED;
  ctx.textBaseline = "alphabetic";
  ctx.font = "bold 64px Georgia, 'Times New Roman', serif";
  spaced(ctx, "RADISH", FW / 2, py(-18.5), 3);
  ctx.save();
  ctx.translate(FW / 2 - 1, py(18.5));
  ctx.scale(0.92, 0.92);
  radish(ctx, 0, 0);
  ctx.restore();
  ctx.fillStyle = GREEN;
  ctx.font = "bold 42px Georgia, 'Times New Roman', serif";
  spaced(ctx, "SEEDS", FW / 2 - 4, py(50), 7);
  ctx.strokeStyle = "rgba(122,72,64,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(48, py(-14.5)); ctx.lineTo(FW - 48, py(-14.5)); ctx.stroke();

  // inside of the packet: dim, darker the deeper it goes (top of this area = torn edge)
  let g = ctx.createLinearGradient(0, R_IN.y, 0, R_IN.y + R_IN.h);
  g.addColorStop(0, "#6c614d");
  g.addColorStop(0.45, "#514838");
  g.addColorStop(1, "#383127");
  ctx.fillStyle = g;
  ctx.fillRect(R_IN.x - 6, R_IN.y - 6, R_IN.w + 12, R_IN.h + 12);
  // a few seeds left in the bottom of the mouth
  const rs = rng(5);
  for (const [fx, fy] of [[0.37, 0.4], [0.44, 0.47], [0.52, 0.38], [0.6, 0.5], [0.67, 0.43], [0.49, 0.56]]) {
    const x = R_IN.x + fx * R_IN.w, y = R_IN.y + fy * R_IN.h;
    ctx.fillStyle = "rgba(30,24,18,0.5)";
    ctx.beginPath(); ctx.ellipse(x + 1.2, y + 2.4, 4.4, 4.6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = rs() > 0.5 ? "#8c6c4a" : "#7c5c42";
    ctx.beginPath(); ctx.ellipse(x, y, 3.9, 4.4, rs() * 3, 0, 7); ctx.fill();
  }

  // pixel pass: grain, unevenness, stain, worn folds
  const img = ctx.getImageData(0, 0, TEX, TEX), d = img.data;
  const fine = noise(11), mid = noise(23), slow = noise(37), edge = noise(51), edge2 = noise(67);
  const k = FW / (2 * HW);
  const inRect = (x, y, r) => x >= r.x - 6 && x < r.x + r.w + 6 && y >= r.y - 6 && y < r.y + r.h + 6;

  const tearZ = (x) => {
    for (let i = 1; i < TEAR_FRONT.length; i++) if (x <= TEAR_FRONT[i][0]) {
      const [x0, z0] = TEAR_FRONT[i - 1], [x1, z1] = TEAR_FRONT[i];
      return z0 + (z1 - z0) * ((x - x0) / (x1 - x0));
    }
    return TEAR_FRONT[TEAR_FRONT.length - 1][1];
  };

  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = (y * TEX + x) * 4;
    let c = [d[i], d[i + 1], d[i + 2]];
    const mix = (col, a) => { c = c.map((v, n) => v + (col[n] - v) * a); };
    const front = x < FW && y < FH;
    const inside = inRect(x, y, R_IN);

    // faded print: ink lets the paper show through unevenly
    if (front) {
      const ink = Math.abs(c[0] - 168) + Math.abs(c[1] - 156) + Math.abs(c[2] - 132);
      if (ink > 12) mix([168, 156, 132], 0.05 + 0.13 * smooth(0.35, 0.8, mid(x / 44, y / 44)));
    }

    const f = 1 + (fine(x / 1.7, y / 1.7) - 0.5) * 0.085 + (slow(x / 70, y / 70) - 0.5) * 0.11 + (mid(x / 19, y / 19) - 0.5) * 0.045;
    c = c.map((v) => v * f);

    if (front) {
      const mx = x / k - HW, mz = y / k - HL;           // mm on the packet
      const wob = (edge(x / 13, y / 13) - 0.5) * 2;

      // side seams and bottom fold: a soft dark line with a light one beside it
      const seam = (dist) => {
        mix([96, 87, 70], 0.34 * Math.exp(-(dist * dist) / 0.22));
        mix([188, 178, 158], 0.34 * Math.exp(-((dist - 0.85) ** 2) / 0.25));
      };
      seam(HW - Math.abs(mx) - 5.5);
      seam(HL - mz - 7);

      // folds worn pale
      const rim = Math.min(HW - Math.abs(mx), HL - mz);
      const wear = 1 - smooth(0.4, 3.2 + wob * 1.8, rim);
      mix([186, 176, 156], wear * (0.45 + 0.4 * edge2(x / 6, y / 6)));
      // corners wear a little further in
      const cor = Math.hypot(HW - Math.abs(mx), HL - mz);
      mix([184, 174, 154], (1 - smooth(1, 9 + wob * 3, cor)) * 0.45);

      // one water stain across the lower left corner
      const sd = Math.hypot((mx + HW + 3) * 0.92, (mz - HL - 2) * 1.0)
        + (edge(x / 62, y / 62) - 0.5) * 6 + (edge2(x / 17, y / 17) - 0.5) * 2;
      const R = 37;
      if (sd < R + 3) {
        const body = 1 - smooth(R - 2.2, R + 2.2, sd);
        const line = smooth(R - 6, R - 0.8, sd) * (1 - smooth(R - 0.6, R + 2, sd));
        const tone = [c[0] * 0.8, c[1] * 0.74, c[2] * 0.62];
        mix(tone, body * (0.56 + 0.08 * slow(x / 60, y / 60)));
        mix([104, 86, 62], line * (0.2 + 0.1 * edge2(x / 40, y / 40)));
      }

      // soft shade under the lifted flap, along its two free edges
      const inFlap = mx > 21.2 && mz > 37.7;
      if (!inFlap) {
        const d1 = Math.hypot(mx - 21.2, Math.max(0, 37.7 - mz, mz - HL));
        const d2 = Math.hypot(Math.max(0, 21.2 - mx, mx - HW), mz - 37.7);
        mix([70, 60, 45], 0.4 * (1 - smooth(0, 4, Math.min(d1, d2))));
      }

      // the sheet rounds down to its seams
      mix([92, 82, 62], 0.13 * smooth(24, 35, Math.abs(mx)) * (1 - smooth(35, 39, Math.abs(mx))));

      // the torn edge: thin, barely paler fibres
      if (Math.abs(mx) <= HW) {
        const below = mz - tearZ(mx);
        mix([184, 174, 153], (1 - smooth(0.3, 1.7 + wob * 0.9, below)) * 0.6);
      }
    } else if (!inside) {
      if (inRect(x, y, R_EDGE)) mix([172, 162, 142], 0.4 * edge2(x / 7, y / 3) + 0.1);
      if (inRect(x, y, R_FLAP)) {
        // back of the packet: the crease (diagonal) is worn pale
        const u = (x - R_FLAP.x) / R_FLAP.w, v = (y - R_FLAP.y) / R_FLAP.h;
        const crease = (1 - u - v) * 0.707 * 28;   // mm from the fold
        const wob = (edge(x / 13, y / 13) - 0.5) * 2;
        mix([188, 178, 158], (1 - smooth(0.3, 3 + wob * 1.6, Math.abs(crease))) * 0.7);
      }
      if (inRect(x, y, R_BACK)) {
        const u = (x - R_BACK.x) / R_BACK.w;
        const s = (u - 0.5) * 82;
        mix([96, 87, 70], 0.28 * Math.exp(-(s * s) / 0.5));
        mix([188, 178, 158], 0.28 * Math.exp(-((s - 1.2) ** 2) / 0.5));
      }
    }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------- geometry ----------------

const uvPx = (x, y) => [x / TEX, 1 - y / TEX];
const inArea = (r, u, v) => uvPx(r.x + u * r.w, r.y + v * r.h);
const frontUV = (p) => uvPx(px(p[0]), py(p[2]));

export default function make() {
  const pos = [], nor = [], uv = [];
  const V = (p) => new THREE.Vector3(...p);

  // flat triangle, wound so its normal agrees with `toward`
  function tri(p, t, toward) {
    const a = V(p[0]), n = V(p[1]).sub(a).cross(V(p[2]).sub(a)).normalize();
    let order = [0, 1, 2];
    if (n.dot(V(toward)) < 0) { order = [0, 2, 1]; n.negate(); }
    for (const i of order) {
      pos.push(p[i][0] * MM, p[i][1] * MM, p[i][2] * MM);
      nor.push(n.x, n.y, n.z);
      uv.push(...t[i]);
    }
  }
  const quad = (p, t, toward) => {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], toward);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], toward);
  };

  // triangles joining two left-to-right rows of different length
  function zip(a, b) {
    const out = [];
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const nextA = i < a.length - 1 ? a[i + 1][0] : Infinity;
      const nextB = j < b.length - 1 ? b[j + 1][0] : Infinity;
      if (nextA <= nextB) { out.push([a[i], a[i + 1], b[j]]); i++; }
      else { out.push([a[i], b[j + 1], b[j]]); j++; }
    }
    return out;
  }

  // smooth sheet: averaged normals over shared points
  function sheet(tris, uvOf, up) {
    const sum = new Map();
    const faces = tris.map((f) => {
      let [a, b, c] = f;
      let n = V(b).sub(V(a)).cross(V(c).sub(V(a)));
      if (n.y * up < 0) { [b, c] = [c, b]; n.negate(); }
      for (const p of [a, b, c]) {
        if (!sum.has(p)) sum.set(p, new THREE.Vector3());
        sum.get(p).add(n.clone().normalize());
      }
      return [a, b, c];
    });
    for (const f of faces) for (const p of f) {
      const n = sum.get(p).clone().normalize();
      pos.push(p[0] * MM, p[1] * MM, p[2] * MM);
      nor.push(n.x, n.y, n.z);
      uv.push(...uvOf(p));
    }
  }

  const EDGE = 1.5;
  const row = (z, h, lean = 0) => [
    [-HW, EDGE, z], [-29, h * 0.74, z + lean * 0.5], [-1, h, z + lean], [29, h * 0.7, z + lean * 0.5], [HW, EDGE, z],
  ];
  // torn front edge stands open, highest in the middle
  const torn = TEAR_FRONT.map(([x, z]) => [x, EDGE + 7.9 * Math.pow(Math.max(0, 1 - (x / HW) ** 2), 0.6), z]);
  const r1 = row(-28, 6.4), r2 = row(-3, 8.4, 2), r3 = row(23, 7.0);
  const A = [HW, EDGE, 37], B = [20.5, EDGE, HL];
  const r4 = [[-HW, EDGE, HL], [-29, EDGE, HL], [-1, EDGE, HL], B, A];

  const mouth = zip(torn, r1);
  const body = [...mouth, ...zip(r1, r2), ...zip(r2, r3), ...zip(r3, r4)];
  sheet(body, frontUV, 1);

  // inner face of the raised top sheet (dim)
  const drop = new Map();
  const low = (p, by) => [p[0], Math.max(0.3, p[1] - by), p[2]];
  const under = mouth.map((f) => f.map((p) => {
    if (!drop.has(p)) drop.set(p, low(p, 0.4));
    return drop.get(p);
  }));
  const inUV = (p) => inArea(R_IN, (p[0] + HW) / (2 * HW), Math.min(1, Math.max(0, (p[2] + 57.5) / 32)));
  sheet(under, inUV, -1);

  // inner face of the back sheet, rising into the pocket to close it
  const back = TEAR_BACK.map(([x, z]) => [x, 0.25, z]);
  const deep = r1.map((p) => low(p, 0.5));
  sheet(zip(back, deep), inUV, 1);

  // thin folded side seams and bottom end
  const eu = (s, t) => inArea(R_EDGE, s, t);
  const side = (top, bot, out) => {
    for (let i = 0; i < top.length - 1; i++) {
      const s0 = i / top.length, s1 = (i + 1) / top.length;
      quad([top[i], top[i + 1], bot[i + 1], bot[i]], [eu(s0, 0), eu(s1, 0), eu(s1, 1), eu(s0, 1)], out);
    }
  };
  const ground = (p) => [p[0], 0, p[2]];
  const b0 = [-HW, 0, TEAR_BACK[0][1]], bN = [HW, 0, TEAR_BACK[TEAR_BACK.length - 1][1]];
  side([torn[0], r1[0], r2[0], r3[0], r4[0]], [b0, ground(r1[0]), ground(r2[0]), ground(r3[0]), ground(r4[0])], [-1, 0, 0]);
  side([torn[torn.length - 1], r1[4], r2[4], r3[4], A], [bN, ground(r1[4]), ground(r2[4]), ground(r3[4]), ground(A)], [1, 0, 0]);
  side([r4[0], r4[1], r4[2], B], [ground(r4[0]), ground(r4[1]), ground(r4[2]), ground(B)], [0, 0, 1]);

  // underside of the packet, one flat face
  const outline = [
    ...TEAR_BACK.map(([x, z]) => [x, 0, z]),
    ground(r1[4]), ground(r2[4]), ground(r3[4]), ground(A), ground(B),
    ground(r4[2]), ground(r4[1]), ground(r4[0]), ground(r3[0]), ground(r2[0]), ground(r1[0]),
  ];
  const bu = (p) => inArea(R_BACK, (HW - p[0]) / (2 * HW), (p[2] + HL) / (2 * HL));
  for (const f of THREE.ShapeUtils.triangulateShape(outline.map((p) => new THREE.Vector2(p[0], p[2])), [])) {
    const p = f.map((i) => outline[i]);
    tri(p, p.map(bu), [0, -1, 0]);
  }

  // corner folded over onto the front, with the thickness of both sheets
  const surf = (x, z) => {
    for (const [a, b, c] of body) {
      const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
      const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l1 + l2 <= 1 + 1e-6) return l1 * a[1] + l2 * b[1] + (1 - l1 - l2) * c[1];
    }
    return EDGE;
  };
  const A1 = [HW, 3.7, A[2]], B1 = [B[0], 3.7, HL];
  const C = [21.2, surf(21.2, 37.7) + 2.3, 37.7];
  const n = Math.SQRT1_2 * 1.1;
  const Am = [HW + n * 0.6, 1.9, A[2] + n], Bm = [B[0] + n, 1.9, HL + n * 0.6];
  // UV in the flap area: the crease runs corner to corner, the tip sits bottom-right
  const fa = inArea(R_FLAP, 1, 0), fb = inArea(R_FLAP, 0, 1), fc = inArea(R_FLAP, 1, 1);
  const am = inArea(R_FLAP, 0.95, 0), bm = inArea(R_FLAP, 0, 0.95);
  const a0 = inArea(R_FLAP, 0.88, 0), b0f = inArea(R_FLAP, 0, 0.88);
  quad([ground(A), ground(B), Bm, Am], [a0, b0f, bm, am], [1, -0.3, 1]);
  quad([Am, Bm, B1, A1], [am, bm, fb, fa], [1, 0.6, 1]);
  tri([A1, B1, C], [fa, fb, fc], [0, 1, 0]);
  const foot = (p) => [p[0], surf(p[0], p[2]) - 0.1, p[2]];
  const Bf = [B[0], EDGE, HL], Af = [HW, EDGE, A[2]], Cf = foot(C);
  quad([B1, C, Cf, Bf], [eu(0, 0), eu(0.3, 0), eu(0.3, 1), eu(0, 1)], [-1, 0, 0]);
  quad([C, A1, Af, Cf], [eu(0.4, 0), eu(0.7, 0), eu(0.7, 1), eu(0.4, 1)], [0, 0, -1]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.92, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "packet";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.rotation.y = -0.07;

  const group = new THREE.Group();
  group.name = "seed packet";
  group.add(mesh);
  return group;
}
