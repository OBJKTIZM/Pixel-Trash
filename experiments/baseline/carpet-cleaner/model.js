import * as THREE from "three";

// Carpet cleaner, baseline. Metres, Y up, front +Z, origin on the ground under the middle.
// Same painting as the detailed model; one 1024 atlas of 4x4 tiles of 256 px.

const PAD = 0.004, T = 256;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const TILE = { body: 0, dark: 1, front: 2, rear: 3, bristle: 4, tape: 5, rubber: 6, tube: 7, head: 8, headTop: 9 };

function paintAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  const T = 256;
  const tile = (i, fn) => {
    g.save();
    g.translate((i % 4) * T, Math.floor(i / 4) * T);
    g.beginPath(); g.rect(0, 0, T, T); g.clip();
    fn();
    g.restore();
  };
  const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, T, T); };
  const speck = (col, n, a, s) => {
    g.fillStyle = col; g.globalAlpha = a;
    for (let k = 0; k < n; k++) g.fillRect(rnd() * T, rnd() * T, s * (0.5 + rnd()), s * (0.5 + rnd()));
    g.globalAlpha = 1;
  };
  const dabs = (cx, cy, rx, ry, cols, n, a) => {
    for (let k = 0; k < n; k++) {
      const ang = rnd() * 6.283, d = Math.sqrt(rnd());
      g.globalAlpha = a * (0.4 + rnd() * 0.6);
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      const r = 1.5 + rnd() * 3.5;
      g.beginPath(); g.arc(cx + Math.cos(ang) * rx * d, cy + Math.sin(ang) * ry * d, r, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  };
  const line = (pts, col, w, a = 1) => {
    g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = a; g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke(); g.globalAlpha = 1;
  };
  // v runs up the tile from the bottom: canvas y = T at v=0 (bottom), so "bottom" art sits at large y.

  tile(TILE.body, () => { // aged cream plastic, grimy
    fill("#c9c0a2"); speck("#a99f82", 900, 0.18, 3); speck("#e2dcc4", 500, 0.15, 2);
    const gr = g.createLinearGradient(0, 0, 0, T);
    gr.addColorStop(0, "rgba(90,80,55,0)"); gr.addColorStop(1, "rgba(80,70,50,0.35)");
    g.fillStyle = gr; g.fillRect(0, 0, T, T);
    for (let k = 0; k < 14; k++) { const x = rnd() * T; line([[x, 60 + rnd() * 100], [x + rnd() * 6 - 3, 200 + rnd() * 56]], "#7a6e52", 2 + rnd() * 3, 0.12); }
    line([[0, 8], [T, 8]], "#8c8268", 3, 0.4);
  });
  tile(TILE.dark, () => { // dark grey plastic
    fill("#58585a"); speck("#3f3f41", 700, 0.3, 3); speck("#7c7c7e", 400, 0.2, 2);
    for (let k = 0; k < 6; k++) { const y = rnd() * T; line([[0, y], [T, y + rnd() * 6]], "#8a8a8c", 1, 0.2); }
  });
  tile(TILE.front, () => { // cracked clear clean tank, now cloudy, dried tide marks
    fill("#a9b0a6"); speck("#c2c8bf", 600, 0.3, 4); speck("#9aa39c", 300, 0.2, 3);
    // dried water line, brown scum below
    for (let k = 0; k < 40; k++) {
      const x = k * 6.5; const y = 150 + Math.sin(k * 0.9) * 7 + rnd() * 6;
      g.fillStyle = "rgba(120,92,48,0.30)"; g.fillRect(x, y, 7, T - y);
    }
    line([[0, 150], [60, 146], [120, 154], [190, 148], [T, 152]], "#85693a", 2.5, 0.7);
    line([[0, 156], [90, 158], [160, 160], [T, 156]], "#a58a56", 2, 0.5);
    dabs(128, 215, 120, 35, ["#5a4426", "#6b5430", "#4a3a20"], 220, 0.25);
    // cracks
    line([[150, 10], [138, 60], [150, 90], [126, 140], [134, 180], [112, 222]], "#2c2c28", 2, 0.9);
    line([[138, 60], [100, 78], [86, 112]], "#2c2c28", 1.5, 0.8);
    line([[126, 140], [170, 150], [196, 190]], "#2c2c28", 1.5, 0.8);
    line([[151, 10], [139, 60], [151, 90], [127, 140]], "#eef2ee", 1, 0.6);
    // faded blue stripe near the top
    g.fillStyle = "rgba(92,118,140,0.55)"; g.fillRect(0, 14, T, 12);
  });
  tile(TILE.rear, () => { // dirty-water tank, smoky grey, dirt line
    fill("#6d706c"); speck("#575a56", 800, 0.3, 3); speck("#8d908a", 400, 0.2, 2);
    g.fillStyle = "rgba(70,56,34,0.45)"; g.fillRect(0, 120, T, 136);
    line([[0, 120], [70, 117], [150, 124], [T, 119]], "#4a3a24", 3, 0.7);
    dabs(128, 200, 120, 50, ["#3c2f1c", "#54432a"], 200, 0.25);
    g.fillStyle = "rgba(92,118,140,0.5)"; g.fillRect(0, 14, T, 10);
  });
  tile(TILE.bristle, () => { // brush roll clogged with fibres and hair
    fill("#3a3a3c");
    for (let k = 0; k < 80; k++) { const x = rnd() * T; line([[x, 0], [x + rnd() * 4 - 2, T]], k % 3 ? "#d2cdb4" : "#8b7f66", 2 + rnd() * 2, 0.8); }
    for (let k = 0; k < 60; k++) { const y = rnd() * T; const x = rnd() * T; line([[x, y], [x + 40 + rnd() * 80, y + rnd() * 16 - 8]], rnd() < 0.5 ? "#4a3c2c" : "#b8b2a0", 1.2, 0.7); }
    speck("#6c6a62", 400, 0.5, 3);
  });
  tile(TILE.tape, () => { // grey cloth tape, wound spiral, scruffy
    fill("#8c8e90"); speck("#6a6c6e", 500, 0.3, 3);
    for (let k = -4; k < 14; k++) { line([[0, k * 22 + 20], [T, k * 22 - 10]], "#5f6163", 1.5, 0.6); line([[0, k * 22 + 22], [T, k * 22 - 8]], "#b4b6b8", 1, 0.5); }
    dabs(128, 128, 128, 128, ["#4e4a40", "#6b655a"], 120, 0.15);
  });
  tile(TILE.rubber, () => { fill("#26262a"); speck("#3e3e44", 500, 0.4, 3); speck("#12121a", 300, 0.4, 2); });
  tile(TILE.tube, () => { // dull chrome handle, rust haze at both ends (v=0 and v=1)
    fill("#a7a9aa"); speck("#868889", 700, 0.3, 2); speck("#d0d2d2", 300, 0.3, 2);
    for (const y0 of [T - 1, 1]) {
      const sgn = y0 > 10 ? -1 : 1;
      for (let k = 0; k < 400; k++) {
        const y = y0 + sgn * Math.pow(rnd(), 2.2) * 62; const x = rnd() * T;
        g.globalAlpha = 0.18 * (1 - Math.abs(y - y0) / 70) + 0.05;
        g.fillStyle = ["#4a3220", "#5b3d25", "#6e4a2a", "#3b2a1c"][Math.floor(rnd() * 4)];
        g.beginPath(); g.arc(x, y, 1 + rnd() * 3, 0, 6.283); g.fill();
      }
      g.globalAlpha = 1;
      for (let k = 0; k < 5; k++) { const x = rnd() * T; line([[x, y0], [x + rnd() * 6 - 3, y0 + sgn * (30 + rnd() * 50)]], "#5a3d26", 2, 0.25); }
      speck("#b0612c", 14, 0.7, 2);
    }
  });
  tile(TILE.head, () => { // floor head: grey-cream, faded teal band, chipped and rusty low edge
    fill("#b8b4a0"); speck("#9a9684", 900, 0.2, 3); speck("#d6d2bc", 400, 0.15, 2);
    g.fillStyle = "rgba(78,116,116,0.55)"; g.fillRect(0, 70, T, 26);
    g.fillStyle = "rgba(60,50,35,0.35)"; g.fillRect(0, 200, T, 56);
    // chip at the bottom edge with rust growing from it
    for (const cx of [60, 170, 230]) {
      dabs(cx, 250, 20, 6, ["#4a3220", "#5b3d25", "#6e4a2a"], 70, 0.35);
      for (let k = 0; k < 3; k++) line([[cx + k * 8 - 8, 246], [cx + k * 8 - 6, 190 + rnd() * 30]], "#5b3d25", 2 + rnd() * 2, 0.2);
      speck("#a85a2a", 6, 0.6, 2);
    }
    line([[0, 4], [T, 4]], "#6a5a3c", 3, 0.5);
  });
  // The head's lid, seen from above. The detailed model's soft smudge by the body came from a centre
  // point that is gone here, so it is painted.
  tile(TILE.headTop, () => {
    fill("#b8b4a0"); speck("#9a9684", 900, 0.2, 2); speck("#d6d2bc", 400, 0.15, 2);
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 52);
    gr.addColorStop(0, "rgba(106,90,60,0.5)"); gr.addColorStop(1, "rgba(106,90,60,0)");
    g.fillStyle = gr; g.fillRect(0, 0, T, T);
  });
  // The body now has fewer rings, so its picture is laid out by height, not by ring number.
  byHeight(g, TILE.body, [0.08, 0.2, 0.45, 0.62, 0.74, 0.8]);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}


// The old picture ran by ring number (v = j / last). Redraw a tile so v runs by height.
function byHeight(g, tile, ys) {
  const x = (tile % 4) * T, y = Math.floor(tile / 4) * T, n = ys.length - 1;
  const old = document.createElement("canvas");
  old.width = old.height = T;
  old.getContext("2d").drawImage(g.canvas, x, y, T, T, 0, 0, T, T);
  const span = T * (1 - 8 * PAD), lo = T * (1 - 4 * PAD);
  for (let row = 0; row < T; row++) {
    const v = Math.min(1, Math.max(0, (lo - row - 0.5) / span));
    const h = ys[0] + v * (ys[n] - ys[0]);
    let j = 0;
    while (j < n - 1 && h > ys[j + 1]) j++;
    const was = (j + (h - ys[j]) / (ys[j + 1] - ys[j])) / n;
    const from = Math.min(T - 1, Math.max(0, lo - was * span - 0.5));
    g.drawImage(old, 0, from, T, 1, x, y + row, T, 1);
  }
}

const V = (a) => new THREE.Vector3(...a);
const uvOf = (tile, u, v) => [
  ((tile % 4) + PAD * 4 + u * (1 - 8 * PAD)) / 4,
  1 - (Math.floor(tile / 4) + 1 - PAD * 4 - v * (1 - 8 * PAD)) / 4,
];

function part(name, mat) {
  const P = [], N = [], UV = [], I = [];
  const vert = (p, n, tile, u, v) => {
    P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); UV.push(...uvOf(tile, u, v));
    return P.length / 3 - 1;
  };
  const mesh = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
    g.setIndex(I);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  };
  return { vert, I, mesh };
}

// A point of a horizontal superellipse ring, at angle a (degrees; 0 = +X, 90 = front).
function onRing(s, a) {
  const c = Math.cos((a * Math.PI) / 180), sn = Math.sin((a * Math.PI) / 180), e = 2 / s.n;
  const cl = (t) => (Math.abs(t) < 1e-9 ? 0 : t);
  return new THREE.Vector3(
    s.x + s.rx * Math.sign(cl(c)) * Math.pow(Math.abs(cl(c)), e),
    s.y,
    s.z + s.rz * Math.sign(cl(sn)) * Math.pow(Math.abs(cl(sn)), e));
}
// The detailed shape's smooth normal there: all its rings are used, also the ones left out here.
function ringNormal(secs, j, a) {
  const up = onRing(secs[Math.min(secs.length - 1, j + 1)], a).sub(onRing(secs[Math.max(0, j - 1)], a));
  const round = onRing(secs[j], a + 6).sub(onRing(secs[j], a - 6));
  return up.cross(round).normalize();
}

// secs: the detailed rings. keep: which of them stay. angles: rising, in degrees.
// open: leave out the last face (it is buried in the body).
function loft(p, secs, keep, angles, tile, { open = false, bottom = true, top = true, lid = null, vByHeight = false } = {}) {
  const first = secs[0].y, height = secs[secs.length - 1].y - first;
  const vOf = (j) => (vByHeight ? (secs[j].y - first) / height : j / (secs.length - 1));
  const round = open ? angles : [...angles, angles[0] + 360];
  const made = new Map();
  const at = (j, a, turns) => {
    const key = j + " " + a + " " + turns;
    if (!made.has(key)) made.set(key, p.vert(onRing(secs[j], a), ringNormal(secs, j, a), tile, a / 360 - turns, vOf(j)));
    return made.get(key);
  };
  for (let k = 0; k < keep.length - 1; k++)
    for (let i = 0; i < round.length - 1; i++) {
      const t = Math.floor((round[i] + round[i + 1]) / 720); // which turn this face is on, so the picture wraps
      const A = at(keep[k], round[i], t), B = at(keep[k], round[i + 1], t);
      const C = at(keep[k + 1], round[i + 1], t), D = at(keep[k + 1], round[i], t);
      p.I.push(A, D, B, B, D, C);
    }
  const cap = (j, down) => {
    const n = new THREE.Vector3(0, down ? -1 : 1, 0);
    const ring = angles.map((a) => p.vert(onRing(secs[j], a), n, tile, 0.5 + Math.cos((a * Math.PI) / 180) * 0.1, down ? 0.02 : 0.98));
    for (let i = 1; i < ring.length - 1; i++)
      down ? p.I.push(ring[0], ring[i], ring[i + 1]) : p.I.push(ring[0], ring[i + 1], ring[i]);
  };
  if (bottom) cap(keep[0], true);
  if (top && lid === null) cap(keep[keep.length - 1], false);
  if (top && lid !== null) {
    const s = secs[keep[keep.length - 1]], up = new THREE.Vector3(0, 1, 0);
    const ring = angles.map((a) => {
      const q = onRing(s, a);
      return p.vert(q, up, lid, 0.5 + (q.x - s.x) / 0.3, 0.5 - (q.z - s.z) / 0.3);
    });
    for (let i = 1; i < ring.length - 1; i++) p.I.push(ring[0], ring[i + 1], ring[i]);
  }
}

// A tube along a path. lean: how far each corner's normal turns back to its flat face.
function tube(p, path, r, sides, tile, { capA = false, capB = false, lean = 0, turn = 0, round = 0 } = {}) {
  const pts = path.map(V);
  const tans = pts.map((_, i) => pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  const nrm = new THREE.Vector3(0, 0, 1);
  if (Math.abs(tans[0].dot(nrm)) > 0.9) nrm.set(1, 0, 0);
  const frames = pts.map((_, j) => {
    nrm.addScaledVector(tans[j], -nrm.dot(tans[j])).normalize();
    return [nrm.clone(), new THREE.Vector3().crossVectors(tans[j], nrm)];
  });
  const dir = (j, a) => frames[j][0].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames[j][1], Math.sin(a));
  const at = (j, i) => pts[j].clone().addScaledVector(dir(j, turn + (i / sides) * Math.PI * 2), r);
  // one strip per face, so each corner can lean toward its own face
  for (let i = 0; i < sides; i++) {
    const rows = pts.map((_, j) => [i, i + 1].map((k) => {
      const a = turn + (k / sides) * Math.PI * 2, mid = turn + ((i + 0.5) / sides) * Math.PI * 2;
      return p.vert(at(j, k), dir(j, a).lerp(dir(j, mid), lean).normalize(), tile, k / sides, j / (pts.length - 1));
    }));
    for (let j = 0; j < pts.length - 1; j++) {
      const [A, B] = rows[j], [D, C] = rows[j + 1];
      p.I.push(A, B, D, B, C, D);
    }
  }
  const cap = (j, s) => {
    const n = tans[j].clone().multiplyScalar(s);
    const ring = Array.from({ length: sides }, (_, i) => p.vert(at(j, i),
      n.clone().addScaledVector(dir(j, turn + (i / sides) * Math.PI * 2), round).normalize(), tile, 0.5 + 0.1 * Math.cos((i / sides) * 6.283), s > 0 ? 1 : 0));
    for (let i = 1; i < sides - 1; i++) s > 0 ? p.I.push(ring[0], ring[i], ring[i + 1]) : p.I.push(ring[0], ring[i + 1], ring[i]);
  };
  if (capA) cap(0, -1);
  if (capB) cap(pts.length - 1, 1);
}

export default function make(step) {
  if (step === "under") return null;
  seed = 7;
  const mat = new THREE.MeshStandardMaterial({ map: paintAtlas(), roughness: 0.75, metalness: 0.05 });
  const group = new THREE.Group();
  group.name = "carpet cleaner";
  const add = (name, fn) => { const p = part(name, mat); fn(p); group.add(p.mesh()); };

  const spine = (y) => -0.03 - 0.07 * ((y - 0.08) / 0.7);
  const ring = (y, rx, rz, dz = 0, n = 3) => ({ x: 0, y, z: spine(y) + dz, rx, rz, n });
  const every = (n) => Array.from({ length: n }, (_, i) => (i * 360) / n);

  add("floor head", (p) => loft(p, [
    { x: 0, y: 0.012, z: 0.06, rx: 0.155, rz: 0.125, n: 4 },
    { x: 0, y: 0.03, z: 0.06, rx: 0.165, rz: 0.14, n: 4 },
    { x: 0, y: 0.06, z: 0.06, rx: 0.165, rz: 0.14, n: 4 },
    { x: 0, y: 0.092, z: 0.045, rx: 0.14, rz: 0.1, n: 3.4 },
  ], [0, 1, 2, 3], every(12), TILE.head, { lid: TILE.headTop }));

  add("brush", (p) => loft(p, [
    { x: 0, y: 0.0, z: 0.176, rx: 0.145, rz: 0.03, n: 4 },
    { x: 0, y: 0.03, z: 0.176, rx: 0.15, rz: 0.034, n: 4 },
  ], [0, 1], [0, 45, 135, 180, 225, 315], TILE.bristle, { top: false }));

  add("body", (p) => loft(p, [0.08, 0.2, 0.45, 0.62, 0.74, 0.8].map((y, i) =>
    ring(y, [0.1, 0.105, 0.1, 0.085, 0.065, 0.055][i], [0.09, 0.085, 0.075, 0.065, 0.055, 0.045][i])),
    [0, 3, 5], every(8), TILE.body, { top: false, vByHeight: true }));

  // the tanks: the outer half as before; the side toward the body is inside it and left open
  add("clean tank", (p) => loft(p, [
    ring(0.13, 0.1, 0.06, 0.045), ring(0.2, 0.118, 0.075, 0.062), ring(0.4, 0.118, 0.075, 0.058),
    ring(0.58, 0.1, 0.062, 0.045), ring(0.64, 0.075, 0.045, 0.03),
  ], [0, 1, 2, 3, 4], [-50, 0, 30, 60, 90, 120, 150, 180, 230], TILE.front, { open: true }));

  add("dirty tank", (p) => loft(p, [
    ring(0.12, 0.1, 0.075, -0.05), ring(0.18, 0.115, 0.08, -0.06), ring(0.4, 0.115, 0.08, -0.052),
    ring(0.54, 0.095, 0.07, -0.05), ring(0.6, 0.07, 0.05, -0.03),
  ], [0, 1, 2, 3, 4], [130, 180, 210, 240, 270, 300, 330, 360, 410], TILE.rear, { open: true }));

  add("collar", (p) => loft(p, [ring(0.78, 0.075, 0.058), ring(0.83, 0.07, 0.052)], [0, 1], every(8), TILE.dark));

  const hz = spine;
  add("handle", (p) => {
    for (const s of [-1, 1]) {
      const path = [[s * 0.058, 0.822, hz(0.822)], [s * 0.066, 1.0, hz(1.0)], [s * 0.046, 1.02, hz(1.0)]];
      tube(p, s < 0 ? path : path.reverse(), 0.0164, 5, TILE.tube, { lean: 0.25 });
    }
  });
  add("grip", (p) => tube(p, [[-0.052, 1.017, hz(1.0)], [0, 1.0245, hz(1.0)], [0.052, 1.017, hz(1.0)]],
    0.0225, 6, TILE.tape, { capA: true, capB: true }));
  add("cross bar", (p) => tube(p, [[-0.06, 0.9, hz(0.9)], [0.06, 0.9, hz(0.9)]], 0.0125, 4, TILE.dark,
    { lean: 0.6, turn: Math.PI / 4 }));

  add("wheels", (p) => {
    for (const s of [-1, 1])
      tube(p, [[s * 0.145, 0.036, -0.045], [s * 0.163, 0.036, -0.045]], 0.0366, 10, TILE.rubber, { capA: true, capB: true, round: 0.7 });
  });

  const cz = spine(0.7) - 0.045;
  add("cord", (p) => tube(p, [[0.03, 0.7, cz + 0.02], [0.04, 0.7, cz - 0.02], [0.05, 0.62, cz - 0.035], [0.05, 0.56, cz - 0.03]],
    0.0082, 3, TILE.dark, { lean: 0.4 }));

  return group;
}
