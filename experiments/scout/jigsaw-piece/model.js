import * as THREE from "three";

// A large cardboard jigsaw piece: square body, a knob left and right, a socket
// front and back. Built flat in millimetres, then the back side is curled up,
// the left knob is bent up at its neck, and the whole piece is turned a little.

const T = 3;                                   // card thickness
const HALF = 20;                               // square body, 40 mm
const CURL_FROM = 4, CURL_LEN = 24, CURL_ANG = 0.69;   // back edge rises 8 mm
const STRIPS = [4, -4, -12];                   // the bend: three strips to the back edge
const BEND = 0.61;                             // left knob, 35 degrees
const TURN = 20 * Math.PI / 180;

// ---------- outline ----------
const isKnobHead = (p) => p.tag === "head" && (p.side === "left" || p.side === "right");
// One knob as (along the side, outward): a 14 mm round head on an 8 mm neck.
// A socket is the same shape turned in.
const NECK = 1.0, HEAD_R = 7, HEAD_C = NECK + Math.sqrt(HEAD_R * HEAD_R - 16);
const KNOB = (() => {
  const a0 = Math.atan2(NECK - HEAD_C, -4) + 2 * Math.PI, a1 = Math.atan2(NECK - HEAD_C, 4);
  const pts = [["base", -4.6, 0], ["neck", -4, NECK]];
  for (let i = 1; i <= 9; i++) {
    const a = a0 + (a1 - a0) * i / 10;
    pts.push(["head", HEAD_R * Math.cos(a), HEAD_C + HEAD_R * Math.sin(a)]);
  }
  pts.push(["neck", 4, NECK], ["base", 4.6, 0]);
  return pts;
})();
const HINGE_X = -HALF - NECK;

function outline() {
  const pts = [];
  const side = (name, from, to, out, sign) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const t = [(to[0] - from[0]) / len, (to[1] - from[1]) / len];
    pts.push({ x: from[0], z: from[1], side: name, tag: "corner" });
    for (const [tag, du, v] of KNOB) {
      const u = len / 2 + du;
      pts.push({
        x: from[0] + t[0] * u + out[0] * v * sign,
        z: from[1] + t[1] * u + out[1] * v * sign,
        side: name, tag,
      });
    }
  };
  side("back", [-HALF, -HALF], [HALF, -HALF], [0, -1], -1);    // socket (curled)
  side("right", [HALF, -HALF], [HALF, HALF], [1, 0], 1);       // knob
  side("front", [HALF, HALF], [-HALF, HALF], [0, 1], -1);      // socket
  side("left", [-HALF, HALF], [-HALF, -HALF], [-1, 0], 1);     // knob (bent)
  // extra points where the strip lines cross the outline
  const out = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    out.push(p);
    if (isKnobHead(p) || isKnobHead(q)) return;
    STRIPS.filter((z) => (p.z - z) * (q.z - z) < -1e-6)
      .sort((a, b) => Math.abs(a - p.z) - Math.abs(b - p.z))
      .forEach((z) => out.push({ x: p.x + (q.x - p.x) * (z - p.z) / (q.z - p.z), z, side: p.side, tag: "cut" }));
  });
  return out;
}

// ---------- bending ----------
function curl(z) {
  if (z >= CURL_FROM) return { z, y: T / 2, a: 0 };
  const a = CURL_ANG * (CURL_FROM - z) / CURL_LEN, r = CURL_LEN / CURL_ANG;
  return { z: CURL_FROM - r * Math.sin(a), y: T / 2 + r * (1 - Math.cos(a)), a };
}
const bodyNormal = (a) => new THREE.Vector3(0, Math.cos(a), Math.sin(a));
const knobNormal = (a) => new THREE.Vector3(Math.sin(BEND) * Math.cos(a), Math.cos(BEND) * Math.cos(a), Math.sin(a)).normalize();

// flat point -> middle of the card
function mid(x, z, bent) {
  const c = curl(z);
  if (!bent) return new THREE.Vector3(x, c.y, c.z);
  const d = HINGE_X - x;
  return new THREE.Vector3(HINGE_X - d * Math.cos(BEND), c.y + d * Math.sin(BEND), c.z);
}
// top (k=1) or bottom (k=-1) surface
function surf(p, k, bent) {
  const c = curl(p.z);
  if (p.crease) {
    const b = bodyNormal(c.a), n = b.clone().add(knobNormal(c.a)).normalize();
    return mid(p.x, p.z, false).addScaledVector(n, k * (T / 2) / n.dot(b));
  }
  return mid(p.x, p.z, bent).addScaledVector(bent ? knobNormal(c.a) : bodyNormal(c.a), k * T / 2);
}

// ---------- triangulation: no triangle may cross a strip line ----------
function triangulate(P, lines = []) {
  const n = P.length;
  const cross = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  let area = 0;
  for (let i = 0; i < n; i++) area += P[i].x * P[(i + 1) % n].z - P[(i + 1) % n].x * P[i].z;
  const sg = Math.sign(area);
  const hits = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < -1e-9 && cross(c, d, a) * cross(c, d, b) < -1e-9;
  const inside = (x, z) => {
    let r = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = P[i], b = P[j];
      if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) / (b.z - a.z) * (b.x - a.x)) r = !r;
    }
    return r;
  };
  const ok = (i, j) => {
    if (Math.abs(i - j) === 1 || Math.abs(i - j) === n - 1) return true;
    for (let k = 0; k < n; k++) if (hits(P[i], P[j], P[k], P[(k + 1) % n])) return false;
    return inside((P[i].x + P[j].x) / 2, (P[i].z + P[j].z) / 2);
  };
  const cost = (a, b, c) => {
    const ar = cross(a, b, c) * sg / 2;
    if (ar < 0.05) return Infinity;
    const lo = Math.min(a.z, b.z, c.z), hi = Math.max(a.z, b.z, c.z);
    if (lines.some((z) => lo < z - 0.01 && hi > z + 0.01)) return Infinity;
    const e = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2;
    return (e(a, b) + e(b, c) + e(c, a)) / ar;
  };
  const best = [], pick = [];
  for (let i = 0; i < n; i++) { best.push(new Array(n).fill(0)); pick.push(new Array(n).fill(-1)); }
  for (let g = 2; g < n; g++) for (let i = 0; i + g < n; i++) {
    const j = i + g;
    best[i][j] = Infinity;
    if (!ok(i, j)) continue;
    for (let k = i + 1; k < j; k++) {
      const c = best[i][k] + best[k][j] + cost(P[i], P[k], P[j]);
      if (c < best[i][j]) { best[i][j] = c; pick[i][j] = k; }
    }
  }
  const out = [];
  (function walk(i, j) {
    if (j - i < 2) return;
    const k = pick[i][j];
    if (k < 0) throw new Error("no triangulation");
    out.push([P[i], P[k], P[j]]);
    walk(i, k); walk(k, j);
  })(0, n - 1);
  return out;
}

// ---------- texture ----------
const TS = 512, TOP = { x: 4, y: 4, k: 5.5 }, BOT = { x: 4, y: 342, k: 2.6 };
const FX = -34.2, FZ = -20.4;
const topUV = (p) => [TOP.x + (p.x - FX) * TOP.k, TOP.y + (p.z - FZ) * TOP.k];
const botUV = (p) => [BOT.x + (p.x - FX) * BOT.k, BOT.y + (p.z - FZ) * BOT.k];
const FLAP = { x: 394, y: 8, w: 110, h: 60 };
const PEEL = { x: -28.0, z: 1.0 };                      // hinge of the lifted layer, on the left knob
const WALL = { x: 204, y: 344, w: 304, k: 5, h: 15 };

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
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3, y * 2.3) * 0.3 + noise(x * 5.1, y * 5.1) * 0.15;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function paint(P) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const g = cv.getContext("2d");
  const R = rng(7);
  g.fillStyle = "#857764";
  g.fillRect(0, 0, TS, TS);

  const dab = (x, y, rx, ry, rot, color, alpha) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${color},${alpha})`);
    gr.addColorStop(0.55, `rgba(${color},${alpha * 0.8})`);
    gr.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };

  // ---- the picture, in millimetres ----
  g.save();
  g.translate(TOP.x, TOP.y); g.scale(TOP.k, TOP.k); g.translate(-FX, -FZ);
  const sky = g.createLinearGradient(0, -21, 0, 14);
  sky.addColorStop(0, "#536a7d"); sky.addColorStop(1, "#6f8089");
  g.fillStyle = sky; g.fillRect(-36, -22, 72, 44);
  for (let i = 0; i < 220; i++)                         // brush marks in the sky
    dab(-35 + R() * 70, -21 + R() * 40, 2 + R() * 5, 0.5 + R() * 1.1, -0.15 + R() * 0.2,
      R() < 0.5 ? "126,142,152" : "68,90,110", 0.09);
  for (const [cx, cz, cr] of [[-16, -10, 3.5], [-11.5, -11.5, 4.5], [-7.5, -10, 2.5]])   // one quiet cloud
    for (let i = 0; i < 28; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * cr;
      dab(cx + Math.cos(a) * r, Math.min(cz + Math.sin(a) * r * 0.75, -8.5), 1 + R() * 1.8, 0.8 + R() * 1.2, 0,
        "150,154,150", 0.19);
    }

  // tree, running off the front right
  const clumps = [[14, 8, 7], [20, 13, 8], [10, 14, 5], [19, 2.5, 5], [14, 19, 7], [23, 19, 6]];
  for (const [cx, cz, cr] of clumps) {
    for (let i = 0; i < 110; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * cr;
      dab(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.9 + R() * 1.4, 0.7 + R() * 1, R() * 3,
        "70,83,56", 0.85);
    }
    for (let i = 0; i < 40; i++)
      dab(cx - cr * 0.25 + (R() - 0.5) * cr, cz - cr * 0.3 + (R() - 0.5) * cr, 0.7 + R(), 0.5 + R() * 0.7, R() * 3,
        "108,115,76", 0.55);
    for (let i = 0; i < 35; i++)
      dab(cx + cr * 0.2 + (R() - 0.5) * cr, cz + cr * 0.35 + (R() - 0.5) * cr * 0.8, 0.8 + R(), 0.6 + R() * 0.8, R() * 3,
        "42,52,40", 0.55);
  }

  // house: a gable roof with chimney, a little wall under it
  const poly = (pts, color) => {
    g.fillStyle = color; g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath(); g.fill();
  };
  poly([[-18.5, 8], [-18.3, -0.5], [-14.6, -0.3], [-14.5, 6]], "#6d4e42");   // chimney
  poly([[-19.1, -0.5], [-19.1, -1.9], [-14, -1.7], [-14, -0.2]], "#564640");
  poly([[-21.5, 11], [1, 11], [1, 22], [-21.5, 22]], "#948d7b");              // wall
  poly([[-15, 12], [-10, 12], [-10, 18], [-15, 18]], "#4b4a48");              // window
  g.strokeStyle = "#8f8775"; g.lineWidth = 0.6;
  g.beginPath(); g.moveTo(-12.5, 12); g.lineTo(-12.5, 18); g.moveTo(-15, 15); g.lineTo(-10, 15); g.stroke();
  const roof = [[-25, 12.5], [-10, 0.8], [5, 12.7]];
  poly(roof, "#684c3b");
  g.save(); g.beginPath(); roof.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
  for (let z = 3.4; z < 13; z += 2.4) {                 // tile courses
    for (let x = -25 + R() * 2; x < 5; x += 2 + R()) {
      dab(x, z + R() * 0.3, 1.5, 0.5, 0, "74,50,40", 0.55);
      dab(x + 0.5, z - 0.8 + R() * 0.3, 1.2, 0.5, 0, R() < 0.5 ? "134,104,82" : "114,82,64", 0.45);
    }
  }
  g.restore();
  g.lineCap = "round";
  g.strokeStyle = "rgba(68,47,39,0.85)"; g.lineWidth = 1.5;                   // barge boards
  g.beginPath(); g.moveTo(-25, 12.8); g.lineTo(-10, 1.1); g.lineTo(5, 13); g.stroke();
  g.strokeStyle = "rgba(58,44,36,0.55)"; g.lineWidth = 1.3;                   // eave shadow
  g.beginPath(); g.moveTo(-21.5, 12); g.lineTo(1, 12); g.stroke();
  for (let i = 0; i < 70; i++)                          // leaves hang over the roof end
    dab(3 + (R() - 0.3) * 6, 14 + (R() - 0.5) * 7, 0.8 + R(), 0.6 + R() * 0.8, R() * 3,
      R() < 0.6 ? "70,83,56" : "48,60,44", 0.85);

  // ---- wear: picture rubbed pale at the knobs, mostly round the edge of each head ----
  const rub = (cx, cz, rx, rz, n) => {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, r = Math.sqrt(R());
      dab(cx + Math.cos(a) * r * rx, cz + Math.sin(a) * r * rz, 0.3 + R() * 1.3, 0.25 + R() * 0.7, R() * 3,
        R() < 0.7 ? "154,148,132" : "134,122,102", 0.24);
    }
  };
  for (const s of [-1, 1]) {
    rub(s * 32.3, -0.5, 1.6, 5.5, 75); rub(s * 28.5, -5.6, 3.2, 1.4, 30); rub(s * 28, 5.6, 3.2, 1.4, 30);
  }

  // die-cut rim, pressed a touch darker
  g.strokeStyle = "rgba(58,50,40,0.2)"; g.lineWidth = 1; g.lineJoin = "round";
  g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z))); g.closePath(); g.stroke();

  g.restore();

  // ---- underside of the peeled layer ----
  g.fillStyle = "#756b59"; g.fillRect(FLAP.x - 6, FLAP.y - 6, FLAP.w + 12, FLAP.h + 12);
  for (let i = 0; i < 260; i++)
    dab(FLAP.x + R() * FLAP.w, FLAP.y + R() * FLAP.h, 2 + R() * 6, 0.8 + R() * 1.2, R() * 0.5,
      R() < 0.5 ? "140,130,112" : "92,82,68", 0.25);
  for (let i = 0; i < 40; i++)                          // picture colour curling round the free edge
    dab(FLAP.x + R() * FLAP.w, FLAP.y + FLAP.h - R() * 5, 5 + R() * 6, 3 + R() * 4, 0, "78,98,116", 0.65);

  // ---- per pixel: stain, crease, grain, unevenness ----
  const img = g.getImageData(0, 0, TS, TS), d = img.data;
  const mix = (i, col, a) => { for (let c = 0; c < 3; c++) d[i + c] += (col[c] - d[i + c]) * a; };
  for (let py = 0; py < TS; py++) for (let px = 0; px < TS; px++) {
    const i = (py * TS + px) * 4;
    const onTop = px < 390 && py < 336, onBot = px < 196 && py >= 338;
    if (onTop || onBot) {
      const S = onTop ? TOP : BOT;
      const x = (px - S.x) / S.k + FX, z = (py - S.y) / S.k + FZ;
      // water stain, run in from the curled edge
      const dx = (x - 15.5) / 8.5, dz = (z + 15) / 8;
      const q = Math.hypot(dx, dz) + (fbm(x * 0.17 + 3, z * 0.17) - 0.5) * 0.65;
      const body = 1 - smooth(0.68, 1.1, q);
      const tide = Math.exp(-(((q - 0.9) / 0.11) ** 2)) * (0.35 + 1.1 * noise(x * 0.24, z * 0.24 + 9));
      const s = onTop ? 1 : 0.6;
      mix(i, [88, 56, 24], Math.min(0.85, body * (0.34 + 0.3 * fbm(x * 0.3, z * 0.3 + 4)) + tide * 0.56) * s);
      if (onTop) {
        // the picture layer gone in one small soft patch on the bent knob
        const hz = (z - PEEL.z) / 3.1;
        const pq = Math.hypot((x - (PEEL.x - 1.5)) / 2.6, hz * 1.15) + (fbm(x * 0.8, z * 0.8) - 0.5) * 0.7;
        const bare = 1 - smooth(0.75, 1.12, pq);
        mix(i, [122, 108, 88], bare);
        mix(i, [52, 44, 34], bare * 0.4 * (1 - smooth(0.2, 1.8, Math.abs(x - PEEL.x))));
        // crease across the bent neck: broken pale card hairline, shade beside it
        const cx = x - HINGE_X - (fbm(z * 0.9, 2.2) - 0.5) * 1.1;
        const along = 1 - smooth(2.4, 4.2, Math.abs(z));
        const broke = 0.35 + 0.65 * smooth(0.3, 0.6, noise(z * 1.3, 5));
        mix(i, [160, 150, 130], Math.exp(-((cx / 0.42) ** 2)) * broke * (0.35 + 0.65 * along) * (Math.abs(z) < 4.4 ? 0.85 : 0));
        mix(i, [40, 36, 32], Math.exp(-(((cx - 0.9) / 0.6) ** 2)) * along * 0.55);
        // thin grey dust, a little more at the back
        mix(i, [150, 148, 140], 0.11 * (1 - smooth(-20, 6, z)) * (1 - 0.8 * body) * (0.6 + 0.4 * noise(x * 0.12, z * 0.12)));
      } else {
        const e = Math.min(x + HALF, HALF - x, z + HALF, HALF - z);
        mix(i, [106, 100, 90], 0.3);
        mix(i, [78, 70, 60], 0.22 * (1 - smooth(0, 9, e)) * fbm(x * 0.25, z * 0.25));
      }
    }
    const grain = (noise(px / 1.7, py / 1.7) - 0.5) * 17 + (hash(px, py) - 0.5) * 7;
    const slow = (fbm(px / 46, py / 46) - 0.5) * 17;
    for (let c = 0; c < 3; c++) d[i + c] += grain + slow;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

function paintWall(g) {
  g.fillStyle = "#74675a";
  g.fillRect(WALL.x - 4, WALL.y - 4, WALL.w + 4, WALL.h + 8);
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const tri = (v) => {   // v: three of {p, n, t}; wound to agree with the normals
    const face = v[1].p.clone().sub(v[0].p).cross(v[2].p.clone().sub(v[0].p));
    const n = v[0].n.clone().add(v[1].n).add(v[2].n);
    if (face.dot(n) < 0) v = [v[0], v[2], v[1]];
    for (const q of v) {
      pos.push(q.p.x / 1000, q.p.y / 1000, q.p.z / 1000);
      nor.push(q.n.x, q.n.y, q.n.z);
      uv.push(q.t[0] / TS, 1 - q.t[1] / TS);
    }
  };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, geo };
}

export default function make() {
  const P = outline();
  for (const p of P) if (p.side === "left" && p.tag === "neck") p.crease = true;
  const knob = (side) => P.filter((p) => p.side === side && (p.tag === "head" || p.tag === "neck"));

  const B = builder();

  // top and bottom faces
  const faces = [
    ...triangulate(P.filter((p) => !isKnobHead(p)), STRIPS).map((t) => ({ t, bent: false })),
    ...triangulate(knob("right")).map((t) => ({ t, bent: false })),
    ...triangulate(knob("left")).map((t) => ({ t, bent: true })),
  ];
  for (const { t, bent } of faces) for (const k of [1, -1]) {
    B.tri(t.map((p) => {
      const a = curl(p.z).a;
      return {
        p: surf(p, k, bent),
        n: (bent ? knobNormal(a) : bodyNormal(a)).multiplyScalar(k),
        t: k > 0 ? topUV(p) : botUV(p),
      };
    }));
  }

  // cut edge
  const N = P.length;
  const en = P.map((p, i) => {          // outward normal of edge i, flat
    const q = P[(i + 1) % N];
    const l = Math.hypot(q.x - p.x, q.z - p.z);
    return new THREE.Vector2((q.z - p.z) / l, -(q.x - p.x) / l);
  });
  let run = 0;
  for (let i = 0; i < N; i++) {
    const p = P[i], q = P[(i + 1) % N];
    const w = Math.hypot(q.x - p.x, q.z - p.z) * WALL.k;
    if (run + w > WALL.w - 8) run = 0;
    const x = WALL.x + run;
    run += w;
    const bent = p.side === "left" && (isKnobHead(p) || isKnobHead(q));
    const norm = (v, j) => {            // smooth round the knobs, hard at corners
      const m = en[i].dot(en[j]) > Math.cos(1.36) ? en[i].clone().add(en[j]).normalize() : en[i];
      const a = curl(v.z).a;
      const n = new THREE.Vector3(m.x, -m.y * Math.sin(a), m.y * Math.cos(a));
      if (bent) { n.x = m.x * Math.cos(BEND); n.y -= m.x * Math.sin(BEND); }
      return n.normalize();
    };
    const np = norm(p, (i + N - 1) % N), nq = norm(q, (i + 1) % N);
    const a = { p: surf(p, 1, bent), n: np, t: [x, WALL.y] };
    const b = { p: surf(q, 1, bent), n: nq, t: [x + w, WALL.y] };
    const c = { p: surf(q, -1, bent), n: nq, t: [x + w, WALL.y + WALL.h] };
    const e = { p: surf(p, -1, bent), n: np, t: [x, WALL.y + WALL.h] };
    B.tri([a, b, c]); B.tri([a, c, e]);
  }

  // the small curl of picture layer still hanging on at the edge of the bare patch
  const RAD = 1.1;
  const fv = [];
  [[0, 3.6], [1.1, 3.0], [2.1, 1.6]].forEach(([d, width], row) => {
    for (const side of [-0.5, 0.5]) {
      const th = d / RAD;
      const q = { x: PEEL.x + RAD * Math.sin(th), z: PEEL.z + side * width };
      const w = surf(q, 1, true).addScaledVector(knobNormal(curl(q.z).a), RAD * (1 - Math.cos(th)) + 0.04);
      fv.push({ p: w, t: [FLAP.x + (side + 0.5) * FLAP.w, FLAP.y + row / 2 * FLAP.h] });
    }
  });
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.Float32BufferAttribute(fv.flatMap((v) => v.p.toArray().map((n) => n / 1000)), 3));
  fg.setAttribute("uv", new THREE.Float32BufferAttribute(fv.flatMap((v) => [v.t[0] / TS, 1 - v.t[1] / TS]), 2));
  fg.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]);
  fg.computeVertexNormals();

  const cv = paint(P);
  paintWall(cv.getContext("2d"));
  const g2 = cv.getContext("2d"), R = rng(31);          // the same fine grain on the edge
  for (let i = 0; i < 2200; i++) {
    g2.fillStyle = R() < 0.5 ? "rgba(140,128,110,0.16)" : "rgba(74,64,52,0.16)";
    g2.fillRect(WALL.x + R() * (WALL.w - 2), WALL.y + R() * (WALL.h - 1), 2, 1);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const card = new THREE.MeshStandardMaterial({ name: "printed card", map: tex, roughness: 0.86, metalness: 0 });
  const sheet = new THREE.MeshStandardMaterial({ name: "peeled layer", map: tex, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });

  const bg = B.geo();
  bg.rotateY(TURN); fg.rotateY(TURN);
  bg.computeBoundingBox();
  const c = bg.boundingBox.getCenter(new THREE.Vector3()), y0 = bg.boundingBox.min.y;
  bg.translate(-c.x, -y0, -c.z);
  fg.translate(-c.x, -y0, -c.z);

  const group = new THREE.Group();
  group.name = "jigsaw piece";
  const piece = new THREE.Mesh(bg, card); piece.name = "piece";
  const flap = new THREE.Mesh(fg, sheet); flap.name = "peeled layer";
  group.add(piece, flap);
  return group;
}
