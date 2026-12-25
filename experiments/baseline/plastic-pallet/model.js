import * as THREE from "three";

// Plastic pallet baseline. 1.2 x 1.0 m deck, 150 mm tall plus a 7 mm lip. Y up, front +Z.
// The deck's four openings and the feet's thick rims are cut-outs in the texture.

const W = 1.2, D = 1.0;
const Y_DECK0 = 0.12, Y_DECK1 = 0.15, LIP = 0.007;
const FOOT_X = [-0.5, 0, 0.5], FOOT_Z = [-0.4, 0, 0.4];
const FOOT_TOP = 0.1, FOOT_BOT = 0.075, FOOT_T = 0.012;
const OPEN_X = [0.1, 0.4], OPEN_Z = [0.1, 0.3];
const BROKEN = [0.5, 0.4];
// spare corners of the texture's side strip: the underside (with its openings) and a foot's rim
const UNDER = { x: 716, y: 808, w: 256, h: 213 };
const RIM = { x: 975, y: 960, s: 48 };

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

// an opening's outline, corners cut
function octagon(sx, sz) {
  const x0 = Math.min(sx * OPEN_X[0], sx * OPEN_X[1]), x1 = Math.max(sx * OPEN_X[0], sx * OPEN_X[1]);
  const z0 = Math.min(sz * OPEN_Z[0], sz * OPEN_Z[1]), z1 = Math.max(sz * OPEN_Z[0], sz * OPEN_Z[1]);
  const c = 0.02;
  return [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]];
}

// the deck sags to the corner whose foot snapped off
const radialSag = (x, z) => 0.04 * Math.max(0, 1 - Math.hypot(x - W / 2, z - D / 2) / 0.62) ** 2;

// outline of the deck, two pieces to a corner
function outline() {
  const r = 0.035, out = [];
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (let k = 0; k <= 2; k++) {
      const a = THREE.MathUtils.degToRad(a0 + k * 45);
      out.push({ x: sx * (W / 2 - r) + r * Math.cos(a), z: sz * (D / 2 - r) + r * Math.sin(a), n: [Math.cos(a), 0, Math.sin(a)] });
    }
  }
  return out;
}
// The diagonal 3-11 is the fold: only the front right corner drops. Point 12, the front right opening's
// outer corner, keeps the deck's middle from sinking further than the detailed one.
const HUB = { x: OPEN_X[1], z: OPEN_Z[1] };
const FACE = [[3, 11, 12], [11, 0, 12], [0, 1, 12], [1, 2, 12], [2, 3, 12], [3, 4, 5], [3, 5, 6], [3, 6, 11], [6, 7, 8], [6, 8, 9], [6, 9, 11], [9, 10, 11]];

function buildGeometry() {
  const rim = outline(), P = [...rim, HUB];
  const S = P.map((p) => radialSag(p.x, p.z));
  // drop of the flat deck at any point in plan, so everything fixed to it stays on it
  const bary = (x, z, [i, j, k]) => {
    const a = P[i], b = P[j], c = P[k];
    const den = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / den;
    const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / den;
    return [u, v, 1 - u - v];
  };
  const deckSag = (x, z) => {
    let tri = FACE.find((t) => bary(x, z, t).every((w) => w > -1e-6)) || FACE[2];
    const w = bary(x, z, tri);
    return w[0] * S[tri[0]] + w[1] * S[tri[1]] + w[2] * S[tri[2]];
  };
  const bend = (x, y, z, s = deckSag(x, z)) => [x, y - s * (y / 0.15), z];

  const topUV = (x, y, z) => [(x + W / 2) / W, 1 - ((z + D / 2) * 800) / 1024];
  const sideUV = (x, y, z) => [
    0.35 * (x + W / 2) / W + 0.35 * (z + D / 2) / D,
    0.014 + 0.17 * Math.min(1, Math.max(0, y / 0.157)) + 0.012 * (x + W / 2) / W,
  ];
  // the openings' walls take the strip a little lower down, so they read as inside faces
  const wallUV = (x, y, z) => sideUV(x, y - 0.06, z);
  const underUV = (x, y, z) => [(UNDER.x + ((x + W / 2) / W) * UNDER.w) / 1024, 1 - (UNDER.y + ((z + D / 2) / D) * UNDER.h) / 1024];

  const pos = [], nor = [], uv = [], index = [], seen = new Map();
  // a corner: p is [x, y, z] before the sag
  const V = (p, uvf, s) => ({ p: bend(p[0], p[1], p[2], s), t: uvf(...p) });
  const vec = (a) => new THREE.Vector3(...a);
  // one triangle, wound to face "hint"; flat unless corner normals are given
  const tri = (a, b, c, hint, normals) => {
    let list = [a, b, c], ns = normals;
    const n = vec(b.p).sub(vec(a.p)).cross(vec(c.p).sub(vec(a.p))).normalize();
    if (n.dot(vec(hint)) < 0) {
      list = [a, c, b];
      if (ns) ns = [ns[0], ns[2], ns[1]];
      n.negate();
    }
    list.forEach((v, i) => {
      const m = ns ? vec(ns[i]).normalize() : n;
      const key = [...v.p, m.x, m.y, m.z, ...v.t].map((q) => Math.round(q * 1e4)).join();
      let id = seen.get(key);
      if (id === undefined) {
        id = pos.length / 3;
        seen.set(key, id);
        pos.push(...v.p); nor.push(m.x, m.y, m.z); uv.push(...v.t);
      }
      index.push(id);
    });
  };
  const quad = (a, b, c, d, hint, n) => {
    tri(a, b, c, hint, n && [n[0], n[1], n[2]]);
    tri(a, c, d, hint, n && [n[0], n[2], n[3]]);
  };

  // deck: top, underside, rounded edge
  for (const [i, j, k] of FACE) {
    const at = (y, f) => [i, j, k].map((m) => V([P[m].x, y, P[m].z], f, S[m]));
    tri(...at(Y_DECK1, topUV), [0, 1, 0]);
    tri(...at(Y_DECK0, underUV), [0, -1, 0]);
  }
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const c = (p, y, k) => V([p.x, y, p.z], sideUV, S[k]);
    const j = (i + 1) % rim.length;
    quad(c(a, Y_DECK1, i), c(b, Y_DECK1, j), c(b, Y_DECK0, j), c(a, Y_DECK0, i), [a.n[0] + b.n[0], 0, a.n[2] + b.n[2]], [a.n, b.n, b.n, a.n]);
  }
  // walls of the four openings; the cut corners are in the faces above and below
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const o = octagon(sx, sz);
    const x0 = o[6][0], x1 = o[2][0], z0 = o[0][1], z1 = o[4][1];
    const loop = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    loop.forEach(([ax, az], i) => {
      const [bx, bz] = loop[(i + 1) % loop.length];
      let nx = -(bz - az), nz = bx - ax;
      if (nx * (cx - ax) + nz * (cz - az) < 0) { nx = -nx; nz = -nz; }
      quad(V([ax, Y_DECK1, az], wallUV), V([bx, Y_DECK1, bz], wallUV), V([bx, Y_DECK0, bz], wallUV), V([ax, Y_DECK0, az], wallUV), [nx, 0, nz]);
    });
  }
  // lip: two leaning faces to a ridge, mitred at the corners
  const ring = (inset, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => V([sx * (W / 2 - inset), y, sz * (D / 2 - inset)], topUV));
  const out = ring(0.018, Y_DECK1 - 0.001), ridge = ring(0.025, Y_DECK1 + LIP), inn = ring(0.034, Y_DECK1 - 0.001);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const o = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][i];
    const no = [o[0] * 0.35, 1, o[2] * 0.35], ni = [-o[0] * 0.2, 1, -o[2] * 0.2];
    quad(out[i], out[j], ridge[j], ridge[i], [o[0], 1, o[2]], [no, no, no, no]);
    quad(ridge[i], ridge[j], inn[j], inn[i], [-o[0], 1, -o[2]], [ni, ni, ni, ni]);
  }

  // feet: one skin, seen from both sides
  const jag = [0.07, 0.092, 0.058, 0.082, 0.066, 0.1, 0.075, 0.056];
  const yTop = Y_DECK0 + 0.002;
  const hw = (y) => FOOT_BOT + (FOOT_TOP - FOOT_BOT) * (y / yTop);
  for (const fx of FOOT_X) for (const fz of FOOT_Z) {
    const broken = fx === BROKEN[0] && fz === BROKEN[1];
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const top = corners.map(([sx, sz]) => {
      let x = fx + sx * FOOT_TOP, z = fz + sz * FOOT_TOP;
      // a corner foot's top stays inside the deck's rounded corner; edges stay 1 mm in from the deck's side
      x = THREE.MathUtils.clamp(x, -W / 2 + 0.001, W / 2 - 0.001);
      z = THREE.MathUtils.clamp(z, -D / 2 + 0.001, D / 2 - 0.001);
      if (Math.abs(x) > 0.59 && Math.abs(z) > 0.49) { x = Math.sign(x) * 0.589; z = Math.sign(z) * 0.489; }
      return V([x, yTop, z], sideUV, radialSag(x, z));
    });
    const low = (sx, sz, y) => V([fx + sx * hw(y), y, fz + sz * hw(y)], sideUV, broken ? radialSag(fx + sx * hw(y), fz + sz * hw(y)) : 0);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const [ax, az] = corners[i], [bx, bz] = corners[j];
      const hint = [ax + bx, 0.3, az + bz];
      if (!broken) {
        quad(top[i], top[j], low(bx, bz, 0), low(ax, az, 0), hint);
      } else {
        // jag runs round the foot: corner, middle, corner ...
        const a = low(ax, az, jag[2 * i]), m = low((ax + bx) / 2, (az + bz) / 2, jag[2 * i + 1]), b = low(bx, bz, jag[(2 * i + 2) % 8]);
        tri(top[i], m, a, hint);
        tri(top[i], top[j], m, hint);
        tri(top[j], b, m, hint);
      }
    }
    if (!broken) {
      // the wall's thickness: a square with its middle cut out
      const r = corners.map(([sx, sz]) => ({
        p: [fx + sx * FOOT_BOT, 0, fz + sz * FOOT_BOT],
        t: [(RIM.x + ((sx + 1) / 2) * RIM.s) / 1024, 1 - (RIM.y + ((sz + 1) / 2) * RIM.s) / 1024],
      }));
      quad(r[0], r[1], r[2], r[3], [0, -1, 0]);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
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

  // ---- underside: the same grey the detailed model's underside shows ----
  c.fillStyle = "#8b8c85";
  c.fillRect(UNDER.x, 800, 1024 - UNDER.x, 224);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = R() < 0.5 ? "rgba(255,255,245,0.06)" : "rgba(20,20,15,0.09)";
    c.fillRect(UNDER.x + R() * (UNDER.w - 4), 808 + R() * 210, 1 + R() * 4, 1 + R() * 3);
  }
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(30,30,22,${0.08 + R() * 0.14})`;
    c.fillRect(UNDER.x + R() * (UNDER.w - 3), 810 + R() * 160, 1 + R() * 2, 20 + R() * 45);
  }
  c.fillStyle = "#4e4a40";
  c.fillRect(RIM.x - 3, RIM.y - 8, 1024 - RIM.x + 3, 1024 - RIM.y + 8);

  // ---- cut-outs: clear the alpha but keep the colour, so edges don't darken ----
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "rgba(0,0,0,0.8)";
  const punch = (pts) => {
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    punch(octagon(sx, sz).map(([x, z]) => [X(x), Y(z)]));
    punch(octagon(sx, sz).map(([x, z]) => [UNDER.x + ((x + W / 2) / W) * UNDER.w, UNDER.y + ((z + D / 2) / D) * UNDER.h]));
  }
  const t = (FOOT_T / (2 * FOOT_BOT)) * RIM.s;
  c.fillRect(RIM.x + t, RIM.y + t, RIM.s - 2 * t, RIM.s - 2 * t);
  c.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make(step) {
  if (step === "under") return null;
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.68, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "plastic pallet";
  group.add(mesh);
  return group;
}
