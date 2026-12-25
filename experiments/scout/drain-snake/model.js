// Drum drain auger ("drain snake"), found junk. Built in millimetres, baked to metres.
// Local frame before posing: +X nose, +Y up, +Z side; origin at the drum's centre on its axis.
import * as THREE from "three";

const TEX = 1024;
const D2R = Math.PI / 180;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- texture atlas ---------------- */
const R = {
  shell: [0, 0, 1024, 300],
  cap: [0, 300, 256, 256],
  neck: [256, 300, 384, 256],
  grip: [640, 300, 256, 256],
  wire: [0, 556, 512, 64],
  liner: [0, 628, 512, 180],
  steel: [512, 556, 256, 256],
  broken: [768, 556, 128, 128],
  cable: [0, 830, 1024, 80],
  bulb: [0, 924, 512, 96],
};

// drum rings, back to front: [x, radius]
const RINGS = [[-50, 62], [-36, 96], [-7, 116], [7, 116], [36, 96], [49, 62]];
const ARC = [0];
for (let i = 1; i < RINGS.length; i++) ARC.push(ARC[i - 1] + Math.hypot(RINGS[i][0] - RINGS[i - 1][0], RINGS[i][1] - RINGS[i - 1][1]));
const PSI0 = 9;
const shellPx = (psi, s) => {
  const i = Math.min(Math.floor(s), RINGS.length - 2), f = s - i;
  return [(1 - (psi - PSI0) / 360) * 1024, 4 + ((ARC[i] + (ARC[i + 1] - ARC[i]) * f) / ARC[ARC.length - 1]) * 292];
};

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const rand = rng(41);

  const lattice = new Float32Array(256 * 256).map(() => rand());
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const a = (i, j) => lattice[((j & 255) << 8) | (i & 255)];
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (a(xi, yi) * (1 - u) + a(xi + 1, yi) * u) * (1 - v) + (a(xi, yi + 1) * (1 - u) + a(xi + 1, yi + 1) * u) * v;
  };

  // base colour with fine grain and slow unevenness
  function base([x0, y0, w, h], hex, grain = 0.045, slow = 0.09) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = 1 + (noise(x / 1.7 + x0, y / 1.7 + y0) - 0.5) * grain * 2.4
          + (noise(x / 46 + 9, y / 46 + y0 / 7) - 0.5) * slow
          + (noise(x / 15 + 71, y / 15 + 3) - 0.5) * slow * 0.55;
        const p = (y * w + x) * 4;
        img.data[p] = c[0] * k; img.data[p + 1] = c[1] * k; img.data[p + 2] = c[2] * k; img.data[p + 3] = 255;
      }
    g.putImageData(img, x0, y0);
  }

  function dab(x, y, r, rgb, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.65})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function cloud(x, y, rx, ry, n, rMin, rMax, rgb, a) {
    for (let i = 0; i < n; i++) {
      const t = rand() * Math.PI * 2, q = Math.sqrt(rand());
      dab(x + Math.cos(t) * q * rx, y + Math.sin(t) * q * ry, rMin + rand() * (rMax - rMin), rgb, a * (0.5 + rand()));
    }
  }
  const clip = ([x, y, w, h], fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };

  // a moulded groove: dark line with a soft light edge below it
  function groove(pts, w = 2.4, close = false) {
    const path = (dy) => {
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1] + dy) : g.moveTo(p[0], p[1] + dy)));
      if (close) g.closePath();
      g.stroke();
    };
    g.lineCap = "round";
    g.lineWidth = w; g.strokeStyle = "rgba(20,24,28,0.5)"; path(0);
    g.lineWidth = w * 0.8; g.strokeStyle = "rgba(190,200,208,0.3)"; path(w * 0.95);
  }
  function screw(x, y, r) {
    dab(x, y, r * 2, "25,28,32", 0.35);
    g.fillStyle = "#63625e"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = "rgba(200,200,195,0.45)"; g.beginPath(); g.arc(x, y, r - 0.8, 3.3, 5.6); g.stroke();
    g.strokeStyle = "rgba(20,20,20,0.7)"; g.beginPath(); g.moveTo(x - r * 0.6, y + r * 0.3); g.lineTo(x + r * 0.6, y - r * 0.3); g.stroke();
  }
  function crack(pts, w0) {
    // hairline that thins to nothing
    const all = [];
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < 6; k++) {
        const f = k / 6;
        all.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f + (rand() - 0.5) * 2.2, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f + (rand() - 0.5) * 2.2]);
      }
    all.push(pts[pts.length - 1]);
    g.lineCap = "round";
    for (let i = 1; i < all.length; i++) {
      const w = w0 * (1 - (i - 1) / all.length) + 0.35;
      for (const [dy, col, lw] of [[w * 0.8 + 0.5, "rgba(175,190,200,0.35)", w * 0.7], [0, "rgba(16,20,26,0.85)", w]]) {
        g.strokeStyle = col; g.lineWidth = lw;
        g.beginPath(); g.moveTo(all[i - 1][0], all[i - 1][1] + dy); g.lineTo(all[i][0], all[i][1] + dy); g.stroke();
      }
    }
  }
  function words(text, x, y, size, spacing) {
    g.save();
    g.font = `bold ${size}px "Arial Narrow", Arial, sans-serif`;
    g.textBaseline = "middle";
    g.letterSpacing = spacing + "px";
    const w = g.measureText(text).width;
    g.fillStyle = "rgba(25,30,36,0.45)"; g.fillText(text, x - w / 2 + 1.2, y + 1.4);
    g.fillStyle = "rgba(196,192,176,0.82)"; g.fillText(text, x - w / 2, y);
    g.restore();
    // worn print
    for (let i = 0; i < 30; i++) dab(x - w / 2 + rand() * w, y + (rand() - 0.5) * size, 2 + rand() * 6, "79,93,107", 0.24);
  }

  g.fillStyle = "#4f5d6b"; g.fillRect(0, 0, TEX, TEX);

  /* drum shell */
  base(R.shell, "#4f5d6b", 0.05, 0.13);
  clip(R.shell, () => {
    // slow sun fade on the faded blue
    for (let i = 0; i < 16; i++) dab(rand() * 1024, rand() * 300, 45 + rand() * 80, "108,122,134", 0.1);
    for (let i = 0; i < 10; i++) dab(rand() * 1024, rand() * 300, 40 + rand() * 60, "50,60,70", 0.1);
    const row = (s) => shellPx(PSI0, s)[1];
    groove([[0, row(2.5)], [1024, row(2.5)]], 2.6);
    groove([[0, row(2.02)], [1024, row(2.02)]], 2.4);
    groove([[0, row(2.98)], [1024, row(2.98)]], 2.4);
    groove([[0, row(0.82)], [1024, row(0.82)]], 2.2);
    groove([[0, row(4.18)], [1024, row(4.18)]], 2.2);
    // joint screws on the dishes, just inside the rim
    for (const psi of [20, 80, 196, 285]) for (const s of [1.7, 3.3]) if (!(s > 2 && psi < 90)) screw(shellPx(psi, s)[0], shellPx(psi, s)[1], 5.5);
    // print on the front dish: top, and again low on the near side
    const t = shellPx(335, 3.58);
    words("AUGER 25 FT", t[0], t[1], 28, 2);
    // the lower one turned over, so it reads the right way up there
    const t2 = shellPx(126, 3.58);
    g.save(); g.translate(t2[0], t2[1]); g.rotate(Math.PI);
    words("AUGER 25 FT", 0, 0, 28, 2);
    g.restore();
    // cracks from the broken edge
    const P = (psi, s) => shellPx(psi, s);
    crack([P(60, 3.72), P(68, 3.88), P(75, 3.82), P(83, 4.12), P(92, 4.3)], 3.6);
    crack([P(38, 2.22), P(32, 1.9), P(30, 1.6), P(23, 1.35), P(22, 1.05)], 3.0);
  });

  /* back cap (planar): 130 mm across the region */
  base(R.cap, "#4f5d6b");
  clip(R.cap, () => {
    const cx = 128, cy = 428;
    for (let i = 0; i < 6; i++) dab(cx + (rand() - 0.5) * 200, cy + (rand() - 0.5) * 200, 30 + rand() * 40, "108,122,134", 0.12);
    const ring = (r) => Array.from({ length: 40 }, (_, i) => [cx + Math.cos((i / 40) * 6.2832) * r, cy + Math.sin((i / 40) * 6.2832) * r]);
    groove(ring(100), 2.8, true);
    groove(ring(42), 2.8, true);
    for (let i = 0; i < 4; i++) screw(cx + Math.cos(i * 1.5708 + 0.8) * 82, cy + Math.sin(i * 1.5708 + 0.8) * 82, 6);
    words("25 FT", cx, cy - 66, 26, 2);
    words("TURN  \u21bb", cx, cy + 68, 19, 1);
  });

  /* neck: u around, v along x 48..212 */
  base(R.neck, "#484846", 0.055, 0.1);
  const nx = (x) => 300 + ((x - 48) / 164) * 256;
  clip(R.neck, () => {
    for (const x of [72, 130, 183]) groove([[256, nx(x)], [640, nx(x)]], 2.4);
    // knurled chuck: fine flutes
    for (let u = 260; u < 640; u += 16) {
      g.fillStyle = "rgba(15,15,15,0.38)"; g.fillRect(u, nx(145), 4, nx(178) - nx(145));
      g.fillStyle = "rgba(175,175,168,0.22)"; g.fillRect(u + 4, nx(145), 3, nx(178) - nx(145));
    }
    // dried grey-brown muck on the nose
    for (let i = 0; i < 1500; i++) {
      const u = 256 + rand() * 384, deep = 8 + 46 * Math.pow(noise(u / 34, 5), 1.6);
      const y = nx(212) - Math.pow(rand(), 1.4) * deep;
      if (noise(u / 9, y / 9) > 0.34) dab(u, y, 1.5 + rand() * 5.5, rand() < 0.55 ? "108,99,84" : rand() < 0.5 ? "76,67,54" : "130,121,103", 0.5);
    }
    cloud(448, nx(174), 100, 18, 120, 1.5, 6, "112,101,84", 0.26);
  });

  /* grip */
  base(R.grip, "#474745", 0.06, 0.1);
  clip(R.grip, () => {
    // moulded finger bands on the grip
    for (let y = 366; y <= 508; y += 20) groove([[640, y], [896, y]], 3.2);
    cloud(768, 430, 128, 80, 60, 8, 22, "24,23,21", 0.08);
  });

  /* dim coils inside the drum */
  base(R.liner, "#232321", 0.08, 0.1);
  clip(R.liner, () => {
    for (let y = 640; y < 808; y += 24) {
      g.strokeStyle = "#35342f"; g.lineWidth = 11; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + 8); g.stroke();
    }
  });
  base(R.wire, "#6b6861", 0.08, 0.14);
  clip(R.wire, () => {
    for (let x = -20; x < 540; x += 13) {
      g.strokeStyle = "rgba(14,14,13,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 556); g.lineTo(x + 14, 620); g.stroke();
      g.strokeStyle = "rgba(160,156,146,0.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 5, 556); g.lineTo(x + 19, 620); g.stroke();
    }
  });

  /* bare steel: crank, pin, thumb screw */
  base(R.steel, "#5e5c58", 0.05, 0.14);
  clip(R.steel, () => {
    cloud(580, 780, 80, 40, 130, 3, 13, "98,72,54", 0.16);
    cloud(700, 600, 60, 30, 50, 3, 10, "98,72,54", 0.12);
  });

  base(R.broken, "#687582", 0.09, 0.08);

  /* cable: u along 300 mm, v around */
  function spring([x0, y0, w, h], mmLong, pitch, depth) {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const ph = ((x / w) * mmLong) / pitch + y / h;
        const f = ph - Math.floor(ph);
        const c = Math.cos(f * Math.PI * 2);
        const k = 1 + c * depth - (f > 0.4 && f < 0.6 ? depth * 0.9 : 0) + (noise(x / 1.8, y / 1.8 + 99) - 0.5) * 0.1 + (noise(x / 38, y / 20) - 0.5) * 0.12;
        const p = (y * w + x) * 4;
        img.data[p] = 118 * k; img.data[p + 1] = 115 * k; img.data[p + 2] = 109 * k; img.data[p + 3] = 255;
      }
    g.putImageData(img, x0, y0);
  }
  spring(R.cable, 400, 5.4, 0.2);
  clip(R.cable, () => {
    g.globalCompositeOperation = "source-atop";
    // one ragged film of brown rust, thin near the chuck and heavier where it lay
    for (let x = 30; x < 1024; x += 3) {
      const t = x / 1024, n = noise(x / 55, 17);
      const strength = Math.min(1, 0.3 + t * 0.9) * (0.55 + n);
      for (let j = 0; j < 3; j++) dab(x + rand() * 8, 830 + 40 + (rand() - 0.5) * (30 + 50 * strength), 4 + rand() * 13 * strength, rand() < 0.3 ? "78,56,43" : "103,73,54", 0.34 * strength);
    }
    g.globalCompositeOperation = "source-over";
  });
  spring(R.bulb, 150, 8.5, 0.3);
  clip(R.bulb, () => {
    for (let i = 0; i < 260; i++) dab(rand() * 512, 924 + rand() * 96, 3 + rand() * 9, "105,76,55", 0.22);
    // muck packed over the bulb, thickest towards its end
    for (let i = 0; i < 560; i++) {
      const x = 512 * Math.pow(rand(), 0.55), y = 924 + rand() * 96;
      if (noise(x / 34, y / 30 + 40) > 0.27) dab(x, y, 3 + rand() * 11, rand() < 0.6 ? "110,101,86" : "78,68,55", 0.55);
    }
    for (let i = 0; i < 150; i++) dab(250 + rand() * 262, 924 + rand() * 96, 1 + rand() * 2.5, "66,56,44", 0.5);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- geometry ---------------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvOf = (px, py) => [px / TEX, 1 - py / TEX];
const inRect = (r, u, v, pad = 3) => uvOf(r[0] + pad + u * (r[2] - pad * 2), r[1] + pad + v * (r[3] - pad * 2));

class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // one triangle: points, normals (null = flat), uvs; wound to face "out"
  tri(pts, nrm, uvs, out) {
    const face = V(0, 0, 0).subVectors(pts[1], pts[0]).cross(V(0, 0, 0).subVectors(pts[2], pts[0]));
    const want = out || nrm[0].clone().add(nrm[1]).add(nrm[2]);
    const order = face.dot(want) < 0 ? [0, 2, 1] : [0, 1, 2];
    if (face.dot(want) < 0) face.negate();
    face.normalize();
    for (const i of order) {
      this.p.push(pts[i].x, pts[i].y, pts[i].z);
      const nn = nrm ? nrm[i] : face;
      this.n.push(nn.x, nn.y, nn.z);
      this.t.push(uvs[i][0], uvs[i][1]);
    }
  }
  quad(p, n, t, out) {
    this.tri([p[0], p[1], p[2]], n && [n[0], n[1], n[2]], [t[0], t[1], t[2]], out);
    this.tri([p[0], p[2], p[3]], n && [n[0], n[2], n[3]], [t[0], t[2], t[3]], out);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    return g;
  }
}

// Loft of rings. rings[i][j] = point, normals[i][j], uvs[i][j] (j has sides+1 entries)
function loft(b, pts, nrm, uvs) {
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = 0; j < pts[i].length - 1; j++)
      b.quad([pts[i][j], pts[i][j + 1], pts[i + 1][j + 1], pts[i + 1][j]],
        [nrm[i][0][j], nrm[i][0][j + 1], nrm[i][1][j + 1], nrm[i][1][j]],
        [uvs[i][j], uvs[i][j + 1], uvs[i + 1][j + 1], uvs[i + 1][j]]);
}
function fan(b, ring, out, uvFn) {
  for (let j = 1; j < ring.length - 1; j++)
    b.tri([ring[0], ring[j], ring[j + 1]], null, [uvFn(ring[0]), uvFn(ring[j]), uvFn(ring[j + 1])], out);
}

// sweep a round tube along a path; radii per point; uAt gives the u of each point
function tube(b, path, radii, sides, rect, uAt, { capEnd = true } = {}) {
  const T = path.map((p, i) => path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize());
  let N = V(0, 0, 1).sub(T[0].clone().multiplyScalar(T[0].z)).normalize();
  const rings = [], dirs = [];
  path.forEach((p, i) => {
    N = N.clone().sub(T[i].clone().multiplyScalar(N.dot(T[i]))).normalize();
    const B = T[i].clone().cross(N);
    const d = [], r = [];
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const v = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      d.push(v); r.push(p.clone().addScaledVector(v, radii[i]));
    }
    rings.push(r); dirs.push(d);
  });
  // tilt the normals where the radius changes
  const normals = dirs.map((d, i) => {
    const a = Math.max(i - 1, 0), c = Math.min(i + 1, path.length - 1);
    const slope = (radii[c] - radii[a]) / Math.max(path[c].distanceTo(path[a]), 1);
    return d.map((v) => v.clone().addScaledVector(T[i], -slope).normalize());
  });
  for (let i = 0; i < path.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const uv = (ii, jj) => inRect(rect, uAt(ii), jj / sides, 1);
      b.quad([rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]],
        [normals[i][j], normals[i][j + 1], normals[i + 1][j + 1], normals[i + 1][j]],
        [uv(i, j), uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j)]);
    }
  if (capEnd) {
    const last = path.length - 1;
    const ring = rings[last].slice(0, sides);
    for (let j = 1; j < sides - 1; j++)
      b.tri([ring[0], ring[j], ring[j + 1]], null, [inRect(rect, 0.98, 0.3), inRect(rect, 0.95, 0.6), inRect(rect, 0.97, 0.8)], T[last]);
  }
}

/* drum */
const SIDES = 20;
const polar = (x, r, psi) => V(x, r * Math.cos(psi * D2R), r * Math.sin(psi * D2R));
// which rings are folds (hard) and which are smooth
const SMOOTH = [false, true, false, false, true, false];
function profNormal(i) {
  const dx = RINGS[i + 1][0] - RINGS[i][0], dr = RINGS[i + 1][1] - RINGS[i][1], l = Math.hypot(dx, dr);
  return [-dr / l, dx / l];
}
function ringNormal(band, ring, psi) {
  let [nx, nr] = profNormal(band);
  if (SMOOTH[ring]) {
    const [ax, ar] = profNormal(ring - 1), [bx, br] = profNormal(ring);
    nx = ax + bx; nr = ar + br;
  }
  return V(nx, nr * Math.cos(psi * D2R), nr * Math.sin(psi * D2R)).normalize();
}
// point on the faceted shell at (psi, s)
function shellPoint(psi, s, inset = 0) {
  const i = Math.min(Math.floor(s + 1e-6), RINGS.length - 2), f = s - i;
  const step = 360 / SIDES;
  const k = Math.floor((psi - PSI0) / step + 1e-6), g = (psi - PSI0) / step - k;
  const x = RINGS[i][0] + (RINGS[i + 1][0] - RINGS[i][0]) * f;
  const r = RINGS[i][1] + (RINGS[i + 1][1] - RINGS[i][1]) * f - inset;
  return polar(x, r, PSI0 + k * step).lerp(polar(x, r, PSI0 + (k + 1) * step), Math.max(0, g));
}

function drum() {
  const b = new Builder();
  const step = 360 / SIDES;
  const uv = (psi, s) => uvOf(...shellPx(psi, s));
  const holeCols = [1, 2]; // segments 27 .. 63
  const holeBands = [2, 3];
  for (let i = 0; i < RINGS.length - 1; i++)
    for (let k = 0; k < SIDES; k++) {
      if (holeBands.includes(i) && holeCols.includes(k)) continue;
      const a = PSI0 + k * step, c = a + step;
      b.quad([polar(...RINGS[i], a), polar(...RINGS[i], c), polar(...RINGS[i + 1], c), polar(...RINGS[i + 1], a)],
        [ringNormal(i, i, a), ringNormal(i, i, c), ringNormal(i, i + 1, c), ringNormal(i, i + 1, a)],
        [uv(a, i), uv(c, i), uv(c, i + 1), uv(a, i + 1)]);
    }

  // a piece gone from the rim and the front dish. (angle, ring) pairs
  const [c0, c1, c2] = [27, 45, 63];
  const A = [29, 2], H = [38, 2.22], G = [61, 2];
  const B = [35, 3.25], C = [31, 3.66], D = [44, 3.94], E = [51, 3.58], F = [60, 3.72];
  const P1 = [33.5, 3], P2 = [60.4, 3];
  const patch = (poly, band) => {
    const flat = poly.map((p) => new THREE.Vector2(p[0] / 10, p[1] * 2));
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const q = t.map((i) => poly[i]);
      b.tri(q.map((p) => shellPoint(...p)),
        q.map((p) => ringNormal(band, p[1] - band < 0.5 ? band : band + 1, p[0])),
        q.map((p) => uv(...p)));
    }
  };
  patch([[c0, 2], A, P1, [c0, 3]], 2);
  patch([[c2, 2], [c2, 3], P2, G], 2);
  patch([A, [c1, 2], G, H], 2);
  patch([[c0, 3], P1, B, C, D, E, F, P2, [c2, 3], [c2, 4], [c1, 4], [c0, 4]], 3);

  // the broken wall, 3 mm thick
  const edge = [A, P1, B, C, D, E, F, P2, G, H];
  const mid = shellPoint(46, 3);
  edge.forEach((p, i) => {
    const q = edge[(i + 1) % edge.length];
    const a = shellPoint(...p), c = shellPoint(...q);
    const toward = mid.clone().sub(a.clone().add(c).multiplyScalar(0.5));
    b.quad([a, c, shellPoint(q[0], q[1], 3), shellPoint(p[0], p[1], 3)], null,
      [inRect(R.broken, 0.2, 0.2), inRect(R.broken, 0.8, 0.2), inRect(R.broken, 0.8, 0.8), inRect(R.broken, 0.2, 0.8)], toward);
  });

  // flat back and front
  const capUv = (p) => uvOf(128 - (p.z / 130) * 252 * (p.x < 0 ? -1 : 1), 428 - (p.y / 130) * 252);
  for (const [ring, out] of [[RINGS[0], V(-1, 0, 0)], [RINGS[RINGS.length - 1], V(1, 0, 0)]]) {
    const pts = Array.from({ length: SIDES }, (_, k) => polar(...ring, PSI0 + k * step));
    fan(b, pts, out, capUv);
  }
  return b.geometry();
}

function innerCoils() {
  const b = new Builder();
  // backing, far enough in that the hole never shows through
  const prof = [[-16, 108], [4, 78], [46, 56]];
  const psis = [0, 30, 60, 90];
  for (let i = 0; i < prof.length - 1; i++)
    for (let k = 0; k < psis.length - 1; k++) {
      const a = psis[k], c = psis[k + 1];
      const n = (q) => V(0.6, Math.cos(q * D2R), Math.sin(q * D2R)).normalize();
      const uv = (q, ii) => inRect(R.liner, q / 90, ii / (prof.length - 1));
      b.quad([polar(...prof[i], a), polar(...prof[i], c), polar(...prof[i + 1], c), polar(...prof[i + 1], a)],
        [n(a), n(c), n(c), n(a)], [uv(a, i), uv(c, i), uv(c, i + 1), uv(a, i + 1)]);
    }
  // three turns, only the two faces that can be seen
  const at = [0, 25, 47, 68, 92];
  [[1, 102, 5.5], [15, 89, 5.5], [27, 74, 5.5]].forEach(([x, r, t], turn) => {
    const sec = [[x - 0.8 * t, r + 0.6 * t], [x + 0.6 * t, r + 0.8 * t], [x + 0.8 * t, r - 0.6 * t]];
    for (let k = 0; k < at.length - 1; k++)
      for (let e = 0; e < 2; e++) {
        const n = (q, m) => V((sec[m][0] - x) / t, ((sec[m][1] - r) / t) * Math.cos(q * D2R), ((sec[m][1] - r) / t) * Math.sin(q * D2R));
        const uv = (q, m) => inRect(R.wire, (q / 92) * 0.9 + turn * 0.04, m / 2);
        const a = at[k], c = at[k + 1];
        b.quad([polar(...sec[e], a), polar(...sec[e], c), polar(...sec[e + 1], c), polar(...sec[e + 1], a)],
          [n(a, e), n(c, e), n(c, e + 1), n(a, e + 1)], [uv(a, e), uv(c, e), uv(c, e + 1), uv(a, e + 1)]);
      }
  });
  return b.geometry();
}

function neck() {
  const b = new Builder();
  const sides = 10;
  const bands = [[[48, 39], [136, 29]], [[136, 29], [141, 36]], [[141, 36], [187, 36]], [[187, 36], [212, 17]]];
  const uvx = (x, j) => inRect(R.neck, j / sides, (x - 48) / 164, 0);
  for (const [[x0, r0], [x1, r1]] of bands) {
    const l = Math.hypot(x1 - x0, r1 - r0), nx = -(r1 - r0) / l, nr = (x1 - x0) / l;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * 360, c = ((j + 1) / sides) * 360;
      const n = (p) => V(nx, nr * Math.cos(p * D2R), nr * Math.sin(p * D2R));
      b.quad([polar(x0, r0, a), polar(x0, r0, c), polar(x1, r1, c), polar(x1, r1, a)],
        [n(a), n(c), n(c), n(a)], [uvx(x0, j), uvx(x0, j + 1), uvx(x1, j + 1), uvx(x1, j)]);
    }
  }
  fan(b, Array.from({ length: sides }, (_, j) => polar(212, 17, (j / sides) * 360)), V(1, 0, 0), (p) => uvOf(448 + p.z * 4, 540 + p.y * 0.8));
  return b.geometry();
}

function grip(flat) {
  const b = new Builder();
  const sides = 8;
  // centre x, y, half depth (x), half width (z)
  const st = [[108, -22, 17, 13], [101, -60, 17.5, 14], [94, -96, 22, 17], [86, flat(86, 0), 20, 15]];
  const pts = st.map(([x, y, a, c]) => Array.from({ length: sides + 1 }, (_, j) => {
    const t = (j / sides) * Math.PI * 2 + Math.PI / 8;
    const px = x + Math.cos(t) * a, pz = Math.sin(t) * c;
    return V(px, y === st[st.length - 1][1] ? flat(px, pz) : y - Math.cos(t) * a * 0.12, pz);
  }));
  const nrm = st.map(([x, y, a, c]) => Array.from({ length: sides + 1 }, (_, j) => {
    const t = (j / sides) * Math.PI * 2 + Math.PI / 8;
    return V(Math.cos(t) / a, -0.004 * Math.cos(t), Math.sin(t) / c).normalize();
  }));
  for (let i = 0; i < st.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const uv = (ii, jj) => inRect(R.grip, jj / sides, ii / (st.length - 1));
      b.quad([pts[i][j], pts[i][j + 1], pts[i + 1][j + 1], pts[i + 1][j]],
        [nrm[i][j], nrm[i][j + 1], nrm[i + 1][j + 1], nrm[i + 1][j]],
        [uv(i, j), uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j)]);
    }
  fan(b, pts[st.length - 1].slice(0, sides), V(0, -1, 0), (p) => uvOf(768 + p.z * 2, 540 + (p.x - 86) * 0.5));
  return b.geometry();
}

// convex prism from a 2D outline, extruded between two points along an axis
function prism(b, outline, place, depth, rect, capBack = true) {
  const n = outline.length;
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const mnx = Math.min(...xs), mny = Math.min(...ys), w = Math.max(...xs) - mnx, h = Math.max(...ys) - mny;
  const uv = (p) => inRect(rect, (p[0] - mnx) / w, (p[1] - mny) / h);
  const front = outline.map((p) => place(p[0], p[1], depth / 2)), back = outline.map((p) => place(p[0], p[1], -depth / 2));
  const axis = place(0, 0, 1).sub(place(0, 0, 0)).normalize();
  const centre = front.concat(back).reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(n * 2);
  for (let j = 1; j < n - 1; j++) {
    b.tri([front[0], front[j], front[j + 1]], null, [uv(outline[0]), uv(outline[j]), uv(outline[j + 1])], axis);
    if (capBack) b.tri([back[0], back[j], back[j + 1]], null, [uv(outline[0]), uv(outline[j]), uv(outline[j + 1])], axis.clone().negate());
  }
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    const out = front[j].clone().add(back[k]).multiplyScalar(0.5).sub(centre);
    b.quad([front[j], front[k], back[k], back[j]], null, [uv(outline[j]), uv(outline[k]), uv(outline[k]), uv(outline[j])], out);
  }
}

function thumbScrew() {
  const b = new Builder();
  const x = 168;
  tube(b, [V(x, 33, 0), V(x, 66, 0)], [6, 6], 6, R.steel, (i) => i * 0.3, { capEnd: false });
  const yaw = 38 * D2R;
  const outline = [[-6, 62], [6, 62], [20, 72], [18, 87], [-18, 87], [-20, 72]];
  prism(b, outline, (u, v, d) => V(x + u * Math.cos(yaw) + d * Math.sin(yaw), v, -u * Math.sin(yaw) + d * Math.cos(yaw)), 8, R.steel);
  return b.geometry();
}

function crank() {
  const b = new Builder();
  const reach = 133, lean = 22 * D2R; // from straight up, towards -Z
  // hub (its end is covered by the bar)
  tube(b, [V(-49, 0, 0), V(-64, 0, 0)], [21, 19], 8, R.steel, (i) => 0.1 + i * 0.3, { capEnd: false });
  const dir = V(0, Math.cos(lean), -Math.sin(lean)), side = V(0, Math.sin(lean), Math.cos(lean));
  const place = (u, v, d) => V(-66.5 + d, 0, 0).addScaledVector(dir, v).addScaledVector(side, u);
  prism(b, [[-8, -16], [8, -16], [13, -6], [9, reach + 10], [-9, reach + 10], [-13, -6]], place, 8, R.steel);
  // the bare pin that carried the knob
  const at = (x) => V(x, 0, 0).addScaledVector(dir, reach);
  tube(b, [at(-69), at(-115)], [6.4, 6], 6, R.steel, (i) => [0.4, 0.98][i]);
  return b.geometry();
}

/* ---------------- cable ---------------- */
function cableGeometry(start, dir) {
  const b = new Builder(), bulb = new Builder();
  const fwd = V(dir.x, 0, dir.z).normalize(), side = V(-fwd.z, 0, fwd.x); // side points to +Z-ish
  const H = start.y, T = 4.5; // nose height, cable radius
  const at = (f, y, s = 0) => V(start.x, y, start.z).addScaledVector(fwd, f).addScaledVector(side, s);
  const main = [
    start.clone().addScaledVector(dir, -8),
    start.clone().addScaledVector(dir, 13),
    at(30, H - 15), at(43, H * 0.56), at(50, H * 0.2),
    at(58, 13), at(72, T),
    at(95, T, 4), at(117, T, 16), at(133, T, 36), at(142, T, 60), at(143, T, 86),
  ];
  const run = [0];
  for (let i = 1; i < main.length; i++) run.push(run[i - 1] + main[i].distanceTo(main[i - 1]));
  const len = run[run.length - 1];
  tube(b, main, main.map(() => T), 4, R.cable, (i) => run[i] / 400, { capEnd: false });
  const end = main[main.length - 1];
  const endDir = end.clone().sub(main[main.length - 2]).normalize();

  // wider bulb coil lying on the ground
  const along = [0, 9, 34, 50], radii = [T, 12, 12, 4];
  const turn = fwd.clone().multiplyScalar(-0.4).addScaledVector(side, 1).normalize();
  let p = end.clone(), prev = 0;
  const path = along.map((s, i) => {
    const d = endDir.clone().lerp(turn, i / 3).normalize();
    p = p.clone().addScaledVector(d, s - prev);
    prev = s;
    const q = p.clone();
    q.y = i === 0 ? T : i === 3 ? 8 : radii[i] * 0.97;
    return q;
  });
  tube(bulb, path, radii, 6, R.bulb, (i) => along[i] / 50);
  return [b.geometry(), bulb.geometry(), len + 50];
}

/* ---------------- assembly ---------------- */
export default function make() {
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.63, metalness: 0.35 });
  const inside = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.1 });

  // settle it, nose up ten degrees, on the drum's rim and the grip's end
  const M = new THREE.Matrix4().makeRotationY(6 * D2R).multiply(new THREE.Matrix4().makeRotationZ(10 * D2R));
  const body = drum();
  body.computeBoundingBox();
  const posed = body.clone().applyMatrix4(M);
  posed.computeBoundingBox();
  const ground = posed.boundingBox.min.y;
  const e = M.elements; // world y = e[1] x + e[5] y + e[9] z
  const flat = (x, z) => (ground - e[1] * x - e[9] * z) / e[5];

  const geoms = { drum: body, coils: innerCoils(), neck: neck(), grip: grip(flat), thumbscrew: thumbScrew(), crank: crank() };
  for (const k in geoms) geoms[k].applyMatrix4(M).translate(0, -ground, 0);
  const tip = V(212, 0, 0).applyMatrix4(M); tip.y -= ground;
  const dir = V(1, 0, 0).applyMatrix4(M).normalize();
  const [cable, bulb] = cableGeometry(tip, dir);
  geoms.cable = cable;
  geoms.bulb = bulb;

  const mats = { drum: plastic, coils: inside, neck: plastic, grip: plastic, thumbscrew: steel, crank: steel, cable: steel, bulb: plastic };
  const group = new THREE.Group();
  group.name = "drain snake";
  const box = new THREE.Box3();
  for (const k in geoms) { geoms[k].computeBoundingBox(); box.union(geoms[k].boundingBox); }
  const c = box.getCenter(V(0, 0, 0));
  for (const k in geoms) {
    geoms[k].translate(-c.x, 0, -c.z).scale(0.001, 0.001, 0.001);
    const mesh = new THREE.Mesh(geoms[k], mats[k]);
    mesh.name = k;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
