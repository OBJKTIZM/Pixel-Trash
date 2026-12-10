import * as THREE from "three";

// Plastic pallet, found: one corner foot snapped off (deck sags there), cracked deck, sun-faded and grimy.
// 1.2 x 1.0 m deck, 150 mm tall. Y up, front +Z.

const W = 1.2, D = 1.0;
const Y_DECK0 = 0.12, Y_DECK1 = 0.15, LIP = 0.007;
const FOOT_X = [-0.5, 0, 0.5], FOOT_Z = [-0.4, 0, 0.4];
const FOOT_TOP = 0.1, FOOT_BOT = 0.075, FOOT_T = 0.012;
const OPEN_X = [0.1, 0.4], OPEN_Z = [0.1, 0.3];
const BROKEN = [0.5, 0.4];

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

// ---------- triangle soup helpers ----------
function Soup() { this.p = []; }
Soup.prototype.tri = function (a, b, c) { this.p.push(...a, ...b, ...c); };
Soup.prototype.orient = function (a, b, c, mode, ctr) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  let ok;
  if (mode === "down") ok = n[1] < 0;
  else {
    const g = [(a[0] + b[0] + c[0]) / 3 - ctr[0], (a[1] + b[1] + c[1]) / 3 - ctr[1], (a[2] + b[2] + c[2]) / 3 - ctr[2]];
    const d = n[0] * g[0] + n[1] * g[1] + n[2] * g[2];
    ok = mode === "out" ? d > 0 : d < 0;
  }
  if (ok) this.tri(a, b, c); else this.tri(a, c, b);
};
Soup.prototype.quad = function (a, b, c, d, mode, ctr) {
  this.orient(a, b, c, mode, ctr);
  this.orient(a, c, d, mode, ctr);
};
Soup.prototype.box = function (x0, x1, y0, y1, z0, z1) {
  const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const v = (x, y, z) => [x, y, z];
  const P = [v(x0, y0, z0), v(x1, y0, z0), v(x1, y0, z1), v(x0, y0, z1), v(x0, y1, z0), v(x1, y1, z0), v(x1, y1, z1), v(x0, y1, z1)];
  const f = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]];
  for (const q of f) this.quad(P[q[0]], P[q[1]], P[q[2]], P[q[3]], "out", c);
};

// tapered hollow cup, open at the bottom
function foot(s, cx, cz, yTop, jag) {
  const pts = jag
    ? [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]
    : [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const n = pts.length;
  const hw = (y) => FOOT_BOT + (FOOT_TOP - FOOT_BOT) * (y / yTop);
  const ctr = [cx, yTop * 0.5, cz];
  const To = [], Bo = [], Ti = [], Bi = [];
  for (let i = 0; i < n; i++) {
    const by = jag ? jag[i] : 0;
    const [sx, sz] = pts[i];
    To.push([cx + sx * FOOT_TOP, yTop, cz + sz * FOOT_TOP]);
    Bo.push([cx + sx * hw(by), by, cz + sz * hw(by)]);
    Ti.push([cx + sx * (FOOT_TOP - FOOT_T), yTop, cz + sz * (FOOT_TOP - FOOT_T)]);
    Bi.push([cx + sx * (hw(by) - FOOT_T), by, cz + sz * (hw(by) - FOOT_T)]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    s.quad(To[i], To[j], Bo[j], Bo[i], "out", ctr);
    s.quad(Ti[i], Ti[j], Bi[j], Bi[i], "in", ctr);
    s.quad(Bo[i], Bo[j], Bi[j], Bi[i], "down");
  }
}

function deckGeometry() {
  const r = 0.035, hx = W / 2, hz = D / 2;
  const sh = new THREE.Shape();
  const corners = [[hx - r, hz - r, 0], [-hx + r, hz - r, 90], [-hx + r, -hz + r, 180], [hx - r, -hz + r, 270]];
  let first = true;
  for (const [cx, cz, a0] of corners) {
    for (let k = 0; k <= 3; k++) {
      const a = THREE.MathUtils.degToRad(a0 + k * 30);
      // shape y = -z
      const px = cx + r * Math.cos(a), pz = cz + r * Math.sin(a);
      if (first) { sh.moveTo(px, -pz); first = false; } else sh.lineTo(px, -pz);
    }
  }
  sh.closePath();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = Math.min(sx * OPEN_X[0], sx * OPEN_X[1]), x1 = Math.max(sx * OPEN_X[0], sx * OPEN_X[1]);
    const z0 = Math.min(sz * OPEN_Z[0], sz * OPEN_Z[1]), z1 = Math.max(sz * OPEN_Z[0], sz * OPEN_Z[1]);
    const c = 0.02;
    const loop = [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]];
    const h = new THREE.Path();
    loop.forEach(([x, z], i) => (i ? h.lineTo(x, -z) : h.moveTo(x, -z)));
    h.closePath();
    sh.holes.push(h);
  }
  let g = new THREE.ExtrudeGeometry(sh, { depth: Y_DECK1 - Y_DECK0, bevelEnabled: false, steps: 1, curveSegments: 2 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, Y_DECK0, 0);
  g = g.index ? g.toNonIndexed() : g;
  return g;
}

function buildGeometry() {
  // deck
  const deck = deckGeometry();
  const arr = Array.from(deck.attributes.position.array);
  const s = new Soup();
  s.p.push(...arr);
  // top lip
  const a = 0.018, b = 0.034, y0 = Y_DECK1 - 0.001, y1 = Y_DECK1 + LIP;
  s.box(-W / 2 + a, W / 2 - a, y0, y1, -D / 2 + a, -D / 2 + b);
  s.box(-W / 2 + a, W / 2 - a, y0, y1, D / 2 - b, D / 2 - a);
  s.box(-W / 2 + a, -W / 2 + b, y0, y1, -D / 2 + b, D / 2 - b);
  s.box(W / 2 - b, W / 2 - a, y0, y1, -D / 2 + b, D / 2 - b);
  // feet
  const jag = [0.07, 0.092, 0.058, 0.082, 0.066, 0.1, 0.075, 0.056];
  for (const fx of FOOT_X) for (const fz of FOOT_Z) {
    if (fx === BROKEN[0] && fz === BROKEN[1]) foot(s, fx, fz, Y_DECK0 + 0.002, jag);
    else foot(s, fx, fz, Y_DECK0 + 0.002, null);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(s.p, 3));
  g.computeVertexNormals();

  // uvs by face direction
  const pos = g.attributes.position, nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (nor.getY(i) > 0.9 && y > 0.145) {
      uv[i * 2] = (x + W / 2) / W;
      uv[i * 2 + 1] = 1 - ((z + D / 2) * 800) / 1024;
    } else {
      uv[i * 2] = 0.15 + 0.35 * (x + W / 2) / W + 0.35 * (z + D / 2) / D;
      uv[i * 2 + 1] = clamp(0.014 + 0.17 * clamp(y / 0.157, 0, 1) + 0.012 * (x + W / 2) / W, 0.012, 0.2);
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));

  // the deck sags where the foot snapped off
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const d = Math.hypot(x - W / 2, z - D / 2);
    let f = Math.max(0, 1 - d / 0.62);
    f *= f;
    pos.setY(i, y - 0.04 * f * (y / 0.15));
  }
  g.computeVertexNormals();
  return g;
}

function makeTexture() {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const R = rng(1210);
  const X = (x) => ((x + W / 2) / W) * S;
  const Y = (z) => (z + D / 2) * 800;

  // ---- top region ----
  c.fillStyle = "#8d908d";
  c.fillRect(0, 0, S, 800);
  // sun-faded middle, yellow-grey
  let g = c.createRadialGradient(560, 380, 40, 520, 400, 620);
  g.addColorStop(0, "rgba(205,200,170,0.38)");
  g.addColorStop(1, "rgba(205,200,170,0)");
  c.fillStyle = g; c.fillRect(0, 0, S, 800);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = R() < 0.5 ? "rgba(255,255,245,0.05)" : "rgba(30,30,25,0.05)";
    const w = 1 + R() * 5;
    c.fillRect(R() * S, R() * 800, w, 1 + R() * 3);
  }

  // moulded rim groove near the lip
  c.strokeStyle = "rgba(40,42,40,0.5)"; c.lineWidth = 2;
  c.strokeRect(X(-0.566) , Y(-0.466), X(0.566) - X(-0.566), Y(0.466) - Y(-0.466));
  c.strokeStyle = "rgba(255,255,250,0.18)";
  c.strokeRect(X(-0.566) + 2, Y(-0.466) + 2, X(0.566) - X(-0.566), Y(0.466) - Y(-0.466));

  // foot tops pressed into the deck
  const inFootTop = (x, z) => FOOT_X.some((fx) => Math.abs(x - fx) < 0.115) && FOOT_Z.some((fz) => Math.abs(z - fz) < 0.115);
  for (const fx of FOOT_X) for (const fz of FOOT_Z) {
    const x0 = X(fx - 0.095), x1 = X(fx + 0.095), y0 = Y(fz - 0.095), y1 = Y(fz + 0.095);
    c.fillStyle = "rgba(255,255,250,0.07)"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.strokeStyle = "rgba(35,37,35,0.55)"; c.lineWidth = 3; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.strokeStyle = "rgba(255,255,250,0.25)"; c.lineWidth = 2; c.strokeRect(x0 + 3, y0 + 3, x1 - x0, y1 - y0);
    c.strokeStyle = "rgba(40,42,40,0.35)"; c.lineWidth = 2;
    c.strokeRect(x0 + 16, y0 + 16, x1 - x0 - 32, y1 - y0 - 32);
  }

  // painted grid of small holes (only big openings are cut)
  const nearOpen = (x, z, m) => {
    const ax = Math.abs(x), az = Math.abs(z);
    return ax > OPEN_X[0] - m && ax < OPEN_X[1] + m && az > OPEN_Z[0] - m && az < OPEN_Z[1] + m;
  };
  for (let x = -0.56; x <= 0.561; x += 0.04) {
    for (let z = -0.44; z <= 0.441; z += 0.04) {
      if (nearOpen(x, z, 0.03) || inFootTop(x, z)) continue;
      if (Math.abs(z + 0.4) < 0.035 && Math.abs(x) < 0.42) continue;
      const px = X(x) - 9, py = Y(z) - 9;
      c.fillStyle = "rgba(255,255,250,0.22)"; c.fillRect(px + 1, py + 2, 18, 18);
      c.fillStyle = "#262826"; c.fillRect(px, py, 18, 18);
      c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(px, py, 18, 5);
    }
  }

  // invented stencil print, one dull blue-grey
  c.save();
  c.fillStyle = "rgba(78,98,122,0.62)";
  c.font = "bold 26px Arial, sans-serif";
  c.textAlign = "center";
  c.fillText("RACKING 1000 KG   STATIC 4000 KG", X(0), Y(-0.4) + 9);
  c.font = "bold 16px Arial, sans-serif";
  c.fillText("PE-HD   1200 x 1000   TYPE 3", X(0), Y(-0.4) + 30);
  c.restore();
  // worn print: scrub it back
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(141,144,141,${0.25 + R() * 0.35})`;
    c.fillRect(X(-0.38) + R() * 650, Y(-0.4) - 14 + R() * 48, 2 + R() * 9, 2 + R() * 5);
  }

  // water stain ring and general grime
  const stain = (cx, cy, rx, ry, a) => {
    for (let i = 0; i < 90; i++) {
      const t = R() * Math.PI * 2, rr = 0.88 + R() * 0.16;
      c.fillStyle = `rgba(95,80,50,${a * (0.4 + R() * 0.6)})`;
      c.beginPath(); c.arc(cx + Math.cos(t) * rx * rr, cy + Math.sin(t) * ry * rr, 4 + R() * 10, 0, 7); c.fill();
    }
    g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, "rgba(120,100,60,0)"); g.addColorStop(1, `rgba(120,100,60,${a * 0.5})`);
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fill();
  };
  stain(X(-0.25), Y(0.2), 150, 105, 0.10);
  stain(X(0.1), Y(-0.15), 90, 60, 0.07);

  // edge grime
  const edge = (x0, y0, x1, y1, vert, flip) => {
    const gr = c.createLinearGradient(x0, y0, vert ? x1 : x0, vert ? y0 : y1);
    gr.addColorStop(0, "rgba(50,42,28,0.55)"); gr.addColorStop(1, "rgba(50,42,28,0)");
    c.fillStyle = gr; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || 60, Math.abs(y1 - y0) || 60);
  };
  let gg = c.createLinearGradient(0, 0, 70, 0); gg.addColorStop(0, "rgba(50,42,28,0.55)"); gg.addColorStop(1, "rgba(50,42,28,0)");
  c.fillStyle = gg; c.fillRect(0, 0, 70, 800);
  gg = c.createLinearGradient(S, 0, S - 70, 0); gg.addColorStop(0, "rgba(50,42,28,0.5)"); gg.addColorStop(1, "rgba(50,42,28,0)");
  c.fillStyle = gg; c.fillRect(S - 70, 0, 70, 800);
  gg = c.createLinearGradient(0, 800, 0, 740); gg.addColorStop(0, "rgba(50,42,28,0.6)"); gg.addColorStop(1, "rgba(50,42,28,0)");
  c.fillStyle = gg; c.fillRect(0, 740, S, 60);
  gg = c.createLinearGradient(0, 0, 0, 50); gg.addColorStop(0, "rgba(50,42,28,0.45)"); gg.addColorStop(1, "rgba(50,42,28,0)");
  c.fillStyle = gg; c.fillRect(0, 0, S, 50);
  // dirt packed in the lip corners and around holes
  for (let i = 0; i < 700; i++) {
    const t = R();
    const x = R() < 0.5 ? R() * S : (R() < 0.5 ? R() * 60 : S - R() * 60);
    const y = R() < 0.5 ? R() * 800 : (R() < 0.5 ? R() * 40 : 800 - R() * 50);
    c.fillStyle = `rgba(55,45,30,${0.05 + t * 0.12})`;
    c.beginPath(); c.arc(x, y, 2 + R() * 7, 0, 7); c.fill();
  }
  // tyre-ish scuff smear
  c.strokeStyle = "rgba(30,28,24,0.22)"; c.lineWidth = 22; c.lineCap = "round";
  c.beginPath(); c.moveTo(X(-0.55), Y(0.12)); c.quadraticCurveTo(X(-0.1), Y(0.0), X(0.3), Y(0.28)); c.stroke();
  c.strokeStyle = "rgba(30,28,24,0.18)"; c.lineWidth = 8;
  c.beginPath(); c.moveTo(X(-0.55), Y(0.17)); c.quadraticCurveTo(X(-0.1), Y(0.05), X(0.3), Y(0.33)); c.stroke();
  // mildew, green-grey, clustered in damp low corner
  for (let i = 0; i < 260; i++) {
    const cx = X(-0.45) + (R() - 0.5) * 260, cy = Y(0.38) + (R() - 0.5) * 140;
    c.fillStyle = `rgba(70,88,60,${0.06 + R() * 0.16})`;
    c.beginPath(); c.arc(cx, cy, 1.5 + R() * 5, 0, 7); c.fill();
  }

  // crack: jagged, from the snapped corner across the deck, with a pale stressed halo and a short branch
  const crack = (pts, w) => {
    c.lineJoin = "round";
    c.strokeStyle = "rgba(235,235,225,0.4)"; c.lineWidth = w * 3.2;
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.strokeStyle = "rgba(14,14,12,0.95)"; c.lineWidth = w;
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  };
  const walk = (x, z, ex, ez, steps, jit) => {
    const p = [[X(x), Y(z)]];
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      p.push([X(x + (ex - x) * t + (R() - 0.5) * jit), Y(z + (ez - z) * t + (R() - 0.5) * jit * 0.8)]);
    }
    return p;
  };
  const main = walk(0.6, 0.2, -0.05, 0.02, 26, 0.035);
  crack(main, 3.2);
  crack(walk(0.28, 0.12, 0.2, -0.1, 7, 0.03), 2);
  crack(walk(0.35, 0.17, 0.5, 0.36, 8, 0.025), 2.2);
  // stress whitening around the broken foot's top
  for (let i = 0; i < 160; i++) {
    c.fillStyle = `rgba(235,235,225,${0.04 + R() * 0.1})`;
    c.beginPath(); c.arc(X(0.5) + (R() - 0.5) * 150, Y(0.4) + (R() - 0.5) * 140, 2 + R() * 7, 0, 7); c.fill();
  }

  // ---- side / foot / underside strip (y 810 to 1024): clean at top, grimy at bottom ----
  g = c.createLinearGradient(0, 812, 0, 1024);
  g.addColorStop(0, "#a2a49f");
  g.addColorStop(0.35, "#85867f");
  g.addColorStop(1, "#4a463c");
  c.fillStyle = g; c.fillRect(0, 800, S, 224);
  for (let i = 0; i < 6000; i++) {
    c.fillStyle = R() < 0.5 ? "rgba(255,255,245,0.05)" : "rgba(20,20,15,0.07)";
    c.fillRect(R() * S, 806 + R() * 218, 1 + R() * 5, 1 + R() * 4);
  }
  for (let i = 0; i < 90; i++) {
    const x = R() * S, y = 880 + R() * 140;
    c.fillStyle = `rgba(40,34,22,${0.08 + R() * 0.12})`;
    c.fillRect(x, y - R() * 90, 1 + R() * 3, 20 + R() * 90);
  }
  for (let i = 0; i < 160; i++) {
    c.fillStyle = `rgba(70,88,60,${0.05 + R() * 0.12})`;
    c.beginPath(); c.arc(R() * S, 900 + R() * 120, 1.5 + R() * 5, 0, 7); c.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.68, metalness: 0 });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "plastic pallet";
  group.add(mesh);
  return group;
}
