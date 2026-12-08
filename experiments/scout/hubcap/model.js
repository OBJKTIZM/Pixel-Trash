import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A dented, rusted five-vent steel hubcap, lying face up on the ground.
// About 0.385 m across and 0.096 m tall. Y up, origin under the middle.
// (A hubcap is a disc, so "front" is its face: here the face looks up, +Y;
// turn the group to stand it on edge if a scene needs the face toward +Z.)

const N = 40; // segments around
const SPAN = 0.4; // the texture square covers 0.4 m, centred on the origin

// Outer to centre: [radius, height]
const FRONT = [
  [0.1905, 0.0075], // rolled lip
  [0.185, 0.015],
  [0.17, 0.0195], // flat rim band
  [0.149, 0.034], // raised ridge
  [0.138, 0.03],
  [0.105, 0.034], // vent zone, rising
  [0.078, 0.043],
  [0.063, 0.054], // centre cap wall
  [0.053, 0.066],
  [0.03, 0.074],
  [0, 0.077],
];
// Underside, centre to rim
const BACK = [
  [0, 0.073],
  [0.052, 0.062],
  [0.11, 0.03],
  [0.16, 0.012],
  [0.181, 0.0],
];
const LIP = [0.1925, 0.002];

const A0 = (18 * Math.PI) / 180; // angle of the first spoke
const VENT_IN = 0.088;
const VENT_OUT = 0.133;
const SPOKE_HW = 0.014;
const VENT_MARGIN = 0.007;
const BITE_AT = 2.35; // where the rim is bent and bitten

function mulberry(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ventHalfAngle(r) {
  return Math.PI / 5 - Math.asin((SPOKE_HW + VENT_MARGIN) / r);
}

function paintTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const K = S / SPAN;
  const C = S / 2;
  const rnd = mulberry(7);
  const P = (r, a) => [C + r * Math.cos(a) * K, C + r * Math.sin(a) * K];
  const circle = (r) => {
    g.beginPath();
    g.arc(C, C, r * K, 0, Math.PI * 2);
  };

  // base steel
  const grad = g.createRadialGradient(C, C, 0, C, C, 0.2 * K);
  grad.addColorStop(0, "#cfd2d3");
  grad.addColorStop(0.5, "#b3b7b8");
  grad.addColorStop(1, "#8f9495");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  // fine speckle
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)";
    g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2);
  }

  // spun-metal circular scratches
  for (let i = 0; i < 1800; i++) {
    const r = 0.012 + rnd() * 0.18;
    const a0 = rnd() * Math.PI * 2;
    const len = (0.05 + rnd() * 1.4) / (1 + r * 6);
    g.strokeStyle =
      rnd() < 0.5
        ? `rgba(255,255,255,${0.05 + rnd() * 0.12})`
        : `rgba(0,0,0,${0.04 + rnd() * 0.1})`;
    g.lineWidth = 0.6 + rnd() * 1.2;
    g.beginPath();
    g.arc(C, C, r * K, a0, a0 + len);
    g.stroke();
  }
  // a few deep gouges
  g.lineCap = "round";
  for (let i = 0; i < 40; i++) {
    const [x, y] = P(0.06 + rnd() * 0.13, rnd() * Math.PI * 2);
    const a = rnd() * Math.PI * 2;
    const l = 14 + rnd() * 50;
    g.strokeStyle = rnd() < 0.5 ? "rgba(40,40,40,0.5)" : "rgba(235,235,235,0.5)";
    g.lineWidth = 1 + rnd() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }

  // rim band, ridge and groove lines
  g.lineWidth = 7;
  g.strokeStyle = "rgba(30,30,30,0.55)";
  circle(0.1425);
  g.stroke();
  g.lineWidth = 4;
  g.strokeStyle = "rgba(255,255,255,0.45)";
  circle(0.1495);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(20,20,20,0.5)";
  circle(0.1625);
  g.stroke();
  g.lineWidth = 10;
  g.strokeStyle = "rgba(40,35,30,0.55)";
  circle(0.189);
  g.stroke();

  // centre cap: darker steel, seam, faded three-lobe badge
  const cap = g.createRadialGradient(C - 12, C - 12, 2, C, C, 0.063 * K);
  cap.addColorStop(0, "#d8dadb");
  cap.addColorStop(1, "#9ea2a4");
  g.fillStyle = cap;
  circle(0.062);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = "rgba(25,25,25,0.7)";
  circle(0.0625);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(255,255,255,0.5)";
  circle(0.0575);
  g.stroke();
  g.lineWidth = 9;
  g.strokeStyle = "#8a2f24";
  circle(0.032);
  g.stroke();
  g.fillStyle = "#8a2f24";
  for (let k = 0; k < 3; k++) {
    g.save();
    g.translate(C, C);
    g.rotate(k * ((Math.PI * 2) / 3) - Math.PI / 2);
    g.beginPath();
    g.ellipse(0, -0.0165 * K, 0.0075 * K, 0.0165 * K, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.fillStyle = "#cfd2d3";
  g.beginPath();
  g.arc(C, C, 0.006 * K, 0, Math.PI * 2);
  g.fill();
  // paint worn off the badge
  for (let i = 0; i < 70; i++) {
    const [x, y] = P(rnd() * 0.04, rnd() * Math.PI * 2);
    g.fillStyle = `rgba(170,174,176,${0.4 + rnd() * 0.4})`;
    g.fillRect(x, y, 2 + rnd() * 6, 2 + rnd() * 5);
  }

  // grime toward the rim
  const gr = g.createRadialGradient(C, C, 0.08 * K, C, C, 0.2 * K);
  gr.addColorStop(0, "rgba(70,55,35,0)");
  gr.addColorStop(0.6, "rgba(70,55,35,0.2)");
  gr.addColorStop(1, "rgba(60,45,28,0.55)");
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) {
    const [x, y] = P(rnd() * 0.19, rnd() * Math.PI * 2);
    const rr = 10 + rnd() * 50;
    const b = g.createRadialGradient(x, y, 0, x, y, rr);
    b.addColorStop(0, `rgba(60,45,30,${0.08 + rnd() * 0.12})`);
    b.addColorStop(1, "rgba(60,45,30,0)");
    g.fillStyle = b;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }

  // rust: clusters on the rim, ridge, around the vents and the damaged side
  const rust = (x, y, rr, a) => {
    const b = g.createRadialGradient(x, y, 0, x, y, rr);
    b.addColorStop(0, `rgba(100,46,20,${a})`);
    b.addColorStop(0.6, `rgba(128,62,26,${a * 0.6})`);
    b.addColorStop(1, "rgba(128,62,26,0)");
    g.fillStyle = b;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  };
  for (let i = 0; i < 150; i++) {
    const nearBite = rnd() < 0.3;
    const r = nearBite ? 0.14 + rnd() * 0.055 : rnd() < 0.55 ? 0.15 + rnd() * 0.043 : 0.07 + rnd() * 0.08;
    const a = nearBite ? BITE_AT + (rnd() - 0.5) * 1.2 : rnd() * Math.PI * 2;
    const [x, y] = P(r, a);
    rust(x, y, 8 + rnd() * 34, 0.25 + rnd() * 0.4);
    for (let j = 0; j < 3; j++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(150,80,34,0.6)" : "rgba(55,28,14,0.6)";
      g.fillRect(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 40, 2 + rnd() * 5, 2 + rnd() * 5);
    }
  }
  // lip edge gets the heaviest rust
  g.lineWidth = 8;
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    g.strokeStyle = `rgba(100,48,22,${0.2 + rnd() * 0.4})`;
    g.beginPath();
    g.arc(C, C, 0.1885 * K, a, a + 0.04 + rnd() * 0.18);
    g.stroke();
  }

  // cut the five vents: a rusty fringe, then the hole itself
  g.lineJoin = "round";
  for (let k = 0; k < 5; k++) {
    const ac = A0 + k * ((Math.PI * 2) / 5) + Math.PI / 5;
    g.beginPath();
    let h = ventHalfAngle(VENT_OUT);
    for (let s = 0; s <= 6; s++) {
      const [x, y] = P(VENT_OUT, ac - h + (s / 6) * 2 * h);
      s ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    for (let s = 0; s <= 14; s++) {
      const r = VENT_OUT - (s / 14) * (VENT_OUT - VENT_IN);
      const [x, y] = P(r, ac + ventHalfAngle(r));
      g.lineTo(x, y);
    }
    h = ventHalfAngle(VENT_IN);
    for (let s = 0; s <= 6; s++) {
      const [x, y] = P(VENT_IN, ac + h - (s / 6) * 2 * h);
      g.lineTo(x, y);
    }
    for (let s = 0; s <= 14; s++) {
      const r = VENT_IN + (s / 14) * (VENT_OUT - VENT_IN);
      const [x, y] = P(r, ac - ventHalfAngle(r));
      g.lineTo(x, y);
    }
    g.closePath();
    g.lineWidth = 18;
    g.strokeStyle = "rgba(105,48,20,0.95)";
    g.stroke();
    g.lineWidth = 7;
    g.strokeStyle = "rgba(60,30,14,0.9)";
    g.stroke();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.fill();
    g.globalCompositeOperation = "source-over";
  }

  // the bite out of the rim
  const bite = [
    [0.205, -0.2],
    [0.183, -0.14],
    [0.172, -0.09],
    [0.178, -0.04],
    [0.166, 0.01],
    [0.173, 0.07],
    [0.186, 0.1],
    [0.18, 0.16],
    [0.205, 0.21],
  ];
  g.beginPath();
  bite.forEach(([r, da], i) => {
    const [x, y] = P(r, BITE_AT + da);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.closePath();
  g.lineWidth = 16;
  g.strokeStyle = "rgba(100,45,18,0.95)";
  g.stroke();
  g.globalCompositeOperation = "destination-out";
  g.fill();
  g.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Bends and dents, applied to every point so ribs follow the shell.
function deform(p) {
  let [x, y, z] = p;
  const r = Math.hypot(x, z);
  const phi = Math.atan2(z, x);
  const rimW = smooth(0.12, 0.19, r);

  // rim bent up and in where it was bitten
  let d = phi - BITE_AT;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const w = Math.exp(-((d / 0.5) * (d / 0.5))) * rimW;
  y += 0.016 * w;
  x *= 1 - 0.05 * w;
  z *= 1 - 0.05 * w;

  // slightly out of round and warped
  y += 0.0022 * Math.sin(2 * phi + 0.5) * rimW;
  const e = 1 + 0.01 * Math.cos(2 * phi - 0.4) * rimW;
  x *= e;
  z *= e;

  // a hard dent in the dish
  const dx = x - 0.095 * Math.cos(-0.75);
  const dz = z - 0.095 * Math.sin(-0.75);
  const dd = (dx * dx + dz * dz) / (0.04 * 0.04);
  y -= 0.011 * Math.exp(-dd) * smooth(0.058, 0.07, r);
  // and a smaller one on the cap
  const cx = x - 0.018;
  const cz = z + 0.012;
  y -= 0.004 * Math.exp(-(cx * cx + cz * cz) / (0.016 * 0.016));
  return [x, y, z];
}

export default function make() {
  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];
  const WHITE = [1, 1, 1];
  const UNDER = [0.5, 0.42, 0.37];

  const addV = (x, y, z, c) => {
    pos.push(x, y, z);
    uv.push((x + SPAN / 2) / SPAN, 1 - (z + SPAN / 2) / SPAN);
    col.push(c[0], c[1], c[2]);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c, out) => {
    const A = new THREE.Vector3().fromArray(pos, a * 3);
    const B = new THREE.Vector3().fromArray(pos, b * 3);
    const Cc = new THREE.Vector3().fromArray(pos, c * 3);
    const n = B.sub(A).cross(Cc.sub(A));
    if (n.dot(out) < 0) idx.push(a, c, b);
    else idx.push(a, b, c);
  };

  // --- the shell, spun round
  const prof = [];
  FRONT.forEach(([r, y]) => prof.push({ r, y, c: WHITE }));
  BACK.forEach(([r, y]) => prof.push({ r, y, c: UNDER }));
  prof.push({ r: LIP[0], y: LIP[1], c: WHITE });
  const M = prof.length;
  const vid = [];
  prof.forEach((p) => {
    const row = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      row.push(addV(p.r * Math.cos(a), p.y, p.r * Math.sin(a), p.c));
    }
    vid.push(row);
  });
  for (let j = 0; j < M; j++) {
    const jn = (j + 1) % M;
    const r0 = prof[j].r;
    const r1 = prof[jn].r;
    if (r0 === 0 && r1 === 0) continue;
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N;
      const A = vid[j][i];
      const B = vid[j][i2];
      const Cc = vid[jn][i];
      const D = vid[jn][i2];
      // outward normal of the profile curve (moving inward on the face points up)
      const dr = r1 - r0;
      const dy = prof[jn].y - prof[j].y;
      const ma = ((i + 0.5) / N) * Math.PI * 2;
      const out = new THREE.Vector3(dy * Math.cos(ma), -dr, dy * Math.sin(ma));
      // a pole ring collapses to a point: one triangle instead of two
      if (r1 !== 0) tri(A, Cc, D, out);
      if (r0 !== 0) tri(A, D, B, out);
    }
  }

  // --- five raised ribs between the vents
  const yF = (r) => {
    for (let k = 0; k < FRONT.length - 1; k++) {
      const [r0, y0] = FRONT[k];
      const [r1, y1] = FRONT[k + 1];
      if (r <= r0 && r >= r1) return y0 + ((y1 - y0) * (r0 - r)) / (r0 - r1);
    }
    return FRONT[FRONT.length - 1][1];
  };
  const RS = [0.066, 0.09, 0.118, 0.146];
  const HT = [0.004, 0.007, 0.007, 0.003];
  const TW = 0.009;
  for (let k = 0; k < 5; k++) {
    const a = A0 + (k * Math.PI * 2) / 5;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const lat = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const st = RS.map((r, s) =>
      [
        [-SPOKE_HW, 0],
        [-TW, HT[s]],
        [TW, HT[s]],
        [SPOKE_HW, 0],
      ].map(([o, h]) => {
        const x = dir.x * r + lat.x * o;
        const z = dir.z * r + lat.z * o;
        return addV(x, yF(Math.hypot(x, z)) - 0.0015 + h, z, WHITE);
      }),
    );
    const outs = [lat.clone().negate(), new THREE.Vector3(0, 1, 0), lat.clone()];
    for (let s = 0; s < 3; s++) {
      for (let e = 0; e < 3; e++) {
        tri(st[s][e], st[s + 1][e], st[s + 1][e + 1], outs[e]);
        tri(st[s][e], st[s + 1][e + 1], st[s][e + 1], outs[e]);
      }
    }
    const back = dir.clone().negate();
    tri(st[0][0], st[0][1], st[0][2], back);
    tri(st[0][0], st[0][2], st[0][3], back);
    tri(st[3][0], st[3][1], st[3][2], dir);
    tri(st[3][0], st[3][2], st[3][3], dir);
  }

  // --- bend, dent, then settle on the ground
  let minY = Infinity;
  for (let v = 0; v < pos.length / 3; v++) {
    const q = deform([pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]);
    pos[v * 3] = q[0];
    pos[v * 3 + 1] = q[1];
    pos[v * 3 + 2] = q[2];
    if (q[1] < minY) minY = q[1];
  }
  for (let v = 0; v < pos.length / 3; v++) pos[v * 3 + 1] -= minY;

  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo = toCreasedNormals(geo, 0.7);

  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(),
    vertexColors: true,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    metalness: 0.55,
    roughness: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "hubcap";
  const group = new THREE.Group();
  group.name = "hubcap";
  group.add(mesh);
  return group;
}
