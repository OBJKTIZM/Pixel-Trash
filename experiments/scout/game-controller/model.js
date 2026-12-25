import * as THREE from "three";

// An invented game pad from the old toy set. Built in millimetres, returned in metres.
// +Z is the player's side (the handles), -Z the back edge with the shoulder buttons and cord.

const S = 512, K = 0.001;

// ---------- texture layout (pixels) ----------
const topPx = (x, z) => [(x + 80) * 3, (z + 52) * 3];
const botPx = (x, z) => [(x + 80) * 0.93, 412 + (z + 52) * 0.93];
const SIDE = { y1: 332, y2: 356, y3: 384, y4: 407 };
const SW = {
  red: [172, 434, 19], green: [214, 434, 19], blue: [256, 434, 19], ochre: [298, 434, 19],
  dpad: [356, 448, 32], cap: [424, 444, 28], stalk: [468, 428, 12], well: [496, 428, 12],
  shoulder: [156, 462, 120, 30], mid: [300, 478, 14], cord: [156, 498, 180, 12], hole: [370, 476, 60, 32],
};

// ---------- random and noise ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function valueNoise(seed, cell) {
  const n = Math.ceil(S / cell) + 2, r = rng(seed), g = Array.from({ length: n * n }, r);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, i = fx | 0, j = fy | 0;
    let u = fx - i, v = fy - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = g[j * n + i], b = g[j * n + i + 1], c = g[(j + 1) * n + i], d = g[(j + 1) * n + i + 1];
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v - 0.5;
  };
}

// ---------- paint ----------
function paint(G) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const R = rng(71);
  const rect = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const dab = (x, y, r, rgb, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // many faint dabs filling a soft ellipse
  const cloud = (x, y, rx, ry, rgb, a, n, r) => {
    for (let i = 0; i < n; i++) {
      const t = R() * Math.PI * 2, d = Math.sqrt(R());
      dab(x + Math.cos(t) * d * rx, y + Math.sin(t) * d * ry, r * (0.6 + R() * 0.9), rgb, a * (0.5 + R()));
    }
  };

  const GRIME = "118,101,76", DARK = "24,20,15", DUST = "160,161,158", PALE = "134,135,132";

  // base colours: top a little faded, sides fuller
  rect("#414346", 0, 0, S, 328);
  {
    const g = c.createLinearGradient(0, SIDE.y1, 0, SIDE.y4);
    g.addColorStop(0, "#414346"); g.addColorStop(1, "#3b3d40");
    rect(g, 0, 328, S, 84);
  }
  rect("#38393c", 0, 412, S, 100);

  // broad soft tone changes, added per pixel later (faint canvas washes would band)
  const washes = []; // [x, y, rx, ry, lift]
  washes.push([330, 80, 210, 120, 4]); // sun fade, toward the back right
  for (const sx of [-1, 1]) {
    // handles rubbed about a tenth paler: top, then the matching stretch of the side
    const [px, py] = topPx(sx * 63, 33);
    washes.push([px, py, 44, 72, 15]);
    washes.push([G.sideU[sx > 0 ? 5 : 15], 350, 46, 26, 9]);
  }
  // thin pale dust along the back
  washes.push([topPx(0, -40)[0], topPx(0, -40)[1], 250, 46, 7]);

  // a soft, thin ring of dirt: many overlapping faint dabs, strength drifting slowly round it
  const ring = (px, py, pr, w, rgb, a) => {
    const p1 = R() * 6, p2 = R() * 6, n = Math.ceil(pr * 7);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const k = 0.8 + 0.22 * Math.sin(t + p1) + 0.14 * Math.sin(2 * t + p2) + 0.15 * Math.sin(t);
      dab(px + Math.cos(t) * pr, py + Math.sin(t) * pr, w * (0.8 + 0.3 * k), rgb, a * k);
    }
  };
  // the two round dished wells the sticks sit in: shadow under the back lip, light on the front slope
  for (const sx of [-1, 1]) {
    const [px, py] = topPx(sx * 23, G.stickZ), pr = 14.2 * 3;
    const g = c.createLinearGradient(0, py - pr, 0, py + pr);
    g.addColorStop(0, "rgba(14,13,11,0.7)"); g.addColorStop(0.45, "rgba(20,19,17,0.3)"); g.addColorStop(1, "rgba(125,126,122,0.2)");
    c.fillStyle = g; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill();
    for (let i = 0; i < 160; i++) {
      const t = (i / 160) * Math.PI * 2, low = Math.sin(t);
      dab(px + Math.cos(t) * (pr + 1.5), py + low * (pr + 1.5), 3, low > 0 ? "136,137,132" : DARK, 0.02 + (low > 0 ? 0.05 : 0.12) * Math.abs(low));
    }
    ring(px, py, pr + 3.5, 4.5, "126,119,104", 0.06);
    ring(px, py, 11, 6, "122,118,106", 0.04);
  }
  for (const [dx, dz] of G.btn) {
    const [px, py] = topPx(G.btnX + dx, -16 + dz);
    ring(px, py, 20.5, 5, "128,116,95", 0.075);
    ring(px, py, 18, 2.6, DARK, 0.12);
  }
  {
    const [px, py] = topPx(-51, -16);
    ring(px, py, 39, 6, "126,117,99", 0.05);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) cloud(px + dx * 34, py + dy * 34, 11, 11, DARK, 0.04, 16, 6);
  }
  for (const sx of [-1, 1]) {
    const [px, py] = topPx(sx * 9.5, -23);
    cloud(px, py, 20, 11, DARK, 0.1, 50, 4);
    cloud(px, py, 24, 14, GRIME, 0.05, 50, 5);
  }

  // print under the two middle buttons
  c.font = "bold 13px Arial, Helvetica, sans-serif";
  c.textAlign = "center"; c.textBaseline = "middle";
  for (const [word, x] of [["BACK", -9.5], ["GO", 9.5]]) {
    const [px, py] = topPx(x, -17);
    c.fillStyle = "rgba(178,178,170,0.82)";
    c.fillText(word, px, py);
    for (let i = 0; i < 6; i++) dab(px - 14 + R() * 28, py - 5 + R() * 10, 1.5 + R() * 1.8, "74,76,79", 0.45);
  }

  // shell seam round the side, with dirt sitting in it and under the foot
  c.lineWidth = 2;
  c.strokeStyle = "rgba(18,17,15,0.7)"; c.beginPath(); c.moveTo(0, SIDE.y2); c.lineTo(S, SIDE.y2); c.stroke();
  c.strokeStyle = "rgba(150,150,146,0.18)"; c.beginPath(); c.moveTo(0, SIDE.y2 + 2.5); c.lineTo(S, SIDE.y2 + 2.5); c.stroke();
  for (let i = 0; i < 700; i++) {
    const x = R() * S, low = R() < 0.55;
    const y = low ? SIDE.y4 - Math.pow(R(), 2) * 16 : SIDE.y2 - 3 + (R() - 0.5) * 8;
    dab(x, y, 2 + R() * 5, R() < 0.6 ? GRIME : DARK, 0.1);
  }

  // shadow gap under the two shoulder buttons
  for (const ids of [[17, 18, 19], [0, 1]]) {
    for (let k = 0; k < ids.length - (ids[0] === 0 ? 1 : 1); k++) {
      const a = G.sideU[ids[k]], b = G.sideU[ids[k] + 1];
      for (let i = 0; i < 30; i++) dab(a + (b - a) * (i / 30), SIDE.y1 + 11 + R() * 2, 3 + R() * 2, DARK, 0.13);
    }
  }

  // underside: a battery door, four screw holes, dirt round the edge
  {
    const [x0, y0] = botPx(-22, -30), [x1, y1] = botPx(22, -2);
    c.strokeStyle = "rgba(15,14,12,0.7)"; c.lineWidth = 1.5; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    for (const [x, z] of [[-48, -28], [48, -28], [-62, 30], [62, 30]]) {
      const [px, py] = botPx(x, z); dab(px, py, 6, DARK, 0.9); dab(px, py, 2.5, DARK, 1);
    }
    cloud(75, 462, 70, 45, GRIME, 0.03, 140, 9);
  }

  // the broken corner: a thin, barely paler edge round the opening and one hairline from it
  {
    const h = G.hole.map((v) => topPx(v[0], v[2]));
    c.lineJoin = "round"; c.lineWidth = 2.4; c.strokeStyle = "rgba(128,128,121,0.55)";
    c.beginPath(); h.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
    const [x0, y0] = h.reduce((a, b) => (b[1] < a[1] ? b : a));
    const pts = [[x0, y0], [x0 - 5, y0 - 8], [x0 - 6, y0 - 17], [x0 - 12, y0 - 24], [x0 - 13, y0 - 34], [x0 - 18, y0 - 42]];
    c.lineCap = "round";
    for (let i = 0; i < pts.length - 1; i++) {
      const f = i / (pts.length - 1), [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      c.lineWidth = 2.6 * (1 - f) + 0.6;
      c.strokeStyle = `rgba(140,139,132,${0.3 * (1 - f)})`;
      c.beginPath(); c.moveTo(ax + 1.8, ay + 0.6); c.lineTo(bx + 1.8, by + 0.6); c.stroke();
      c.strokeStyle = `rgba(14,13,11,${0.92 - 0.4 * f})`;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
    // inside: the wall's thickness at the rim, then dim and dusty
    const [x, y, w, hh] = SW.hole;
    const g = c.createLinearGradient(0, y, 0, y + hh);
    g.addColorStop(0, "#66675f"); g.addColorStop(0.3, "#57574f"); g.addColorStop(0.38, "#25231f"); g.addColorStop(1, "#343029");
    rect(g, x - 2, y - 2, w + 4, hh + 4);
  }

  // ----- swatches for the separate parts -----
  const disc = (name, base) => {
    const [x, y, r] = SW[name];
    rect(base, x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4);
    return [x, y, r];
  };
  for (const [name, col] of [["red", "#7e534b"], ["green", "#5c6a55"], ["blue", "#536476"], ["ochre", "#8d7b53"]]) {
    const [x, y, r] = disc(name, col);
    const g = c.createRadialGradient(x - 1, y - 2, r * 0.3, x, y, r * 1.05);
    g.addColorStop(0, "rgba(70,60,46,0)"); g.addColorStop(0.55, "rgba(70,60,46,0.14)"); g.addColorStop(1, "rgba(44,37,27,0.7)");
    c.fillStyle = g; c.fillRect(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4);
    cloud(x + 2, y + 4, r * 0.6, r * 0.45, "96,86,66", 0.05, 30, 6);
    cloud(x - 3, y - 4, r * 0.4, r * 0.35, "160,156,146", 0.022, 20, 6);
  }
  {
    const [x, y, r] = disc("dpad", "#2f3033");
    cloud(x, y, 10, 10, "112,113,110", 0.07, 30, 7);
    for (let i = 0; i < 90; i++) dab(x - r + R() * 2 * r, y - r + R() * 2 * r, 2 + R() * 4, GRIME, 0.07);
    dab(x, y, 8, DARK, 0.6);
    c.fillStyle = "rgba(130,131,128,0.55)";
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      c.beginPath();
      c.moveTo(x + dx * 24, y + dy * 24);
      c.lineTo(x + dx * 17 - dy * 5, y + dy * 17 + dx * 5);
      c.lineTo(x + dx * 17 + dy * 5, y + dy * 17 - dx * 5);
      c.fill();
    }
  }
  {
    const [x, y, r] = disc("cap", "#36373a");
    const g = c.createRadialGradient(x, y - 4, 0, x, y, r * 0.86);
    g.addColorStop(0, "rgba(16,15,13,0.55)"); g.addColorStop(0.75, "rgba(16,15,13,0.3)"); g.addColorStop(1, "rgba(16,15,13,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.86, 0, 7); c.fill();
    for (let i = 0; i < 150; i++) {
      const t = (i / 150) * Math.PI * 2;
      dab(x + Math.cos(t) * r * 0.85, y + Math.sin(t) * r * 0.85, 2.8, "124,124,118", 0.09 + 0.05 * Math.sin(t));
    }
  }
  {
    const [x, y] = disc("stalk", "#75746e");
    for (let i = 0; i < 40; i++) dab(x - 12 + R() * 24, y + R() * 12, 2 + R() * 3, "70,58,42", 0.22);
    disc("well", "#2a2723");
  }
  {
    const [x, y, w, h] = SW.shoulder;
    rect("#303235", x - 2, y - 2, w + 4, h + 4);
    cloud(x + w / 2, y + h * 0.4, w * 0.4, h * 0.3, PALE, 0.035, 60, 6);
    for (let i = 0; i < w; i += 2) {
      dab(x + i, y + h, 6, GRIME, 0.07);
      dab(x + i, y, 4, DARK, 0.08);
    }
    const [mx, my] = disc("mid", "#333437");
    cloud(mx, my - 3, 9, 4, PALE, 0.09, 20, 4);
    const [cx, cy, cw, ch] = SW.cord;
    rect("#2b2b2e", cx - 2, cy - 2, cw + 4, ch + 4);
    for (let i = 0; i < 60; i++) dab(cx + R() * cw, cy + R() * ch, 2 + R() * 4, R() < 0.5 ? GRIME : PALE, 0.16);
    // torn end of the cord
    rect("#6e5c48", cx + cw + 6, cy - 2, 16, 16);
  }

  // fine grain and slow unevenness over everything
  const img = c.getImageData(0, 0, S, S), d = img.data;
  const speck = rng(5), white = Float32Array.from({ length: (S + 1) * (S + 1) }, speck);
  const fine = (x, y) => { const k = y * (S + 1) + x; return (white[k] + white[k + 1] + white[k + S + 1] + white[k + S + 2]) / 4 - 0.5; };
  const mid = valueNoise(9, 11), slow = valueNoise(13, 54);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      let n = fine(x, y) * 13 + mid(x, y) * 6 + slow(x, y) * 10;
      for (const [wx, wy, rx, ry, lift] of washes) {
        const q = ((x - wx) / rx) ** 2 + ((y - wy) / ry) ** 2;
        if (q < 1) n += lift * (1 - q) * (1 - q * 0.4) * (1 + mid(x, y) * 0.7);
      }
      d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.95;
    }
  }
  c.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- mesh builder: corners carry their own UVs, normals shared by smoothing group ----------
function mesh(name, material, tris) {
  // tris: [{ p:[v,v,v], uv:[[px,py]x3], g:group }]
  const sum = new Map();
  const key = (v, g) => `${v[0].toFixed(3)},${v[1].toFixed(3)},${v[2].toFixed(3)}|${g}`;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const t of tris) {
    a.fromArray(t.p[0]); b.fromArray(t.p[1]); c.fromArray(t.p[2]);
    t.n = b.clone().sub(a).cross(c.clone().sub(a));
    for (const v of t.p) {
      const k = key(v, t.g);
      if (!sum.has(k)) sum.set(k, new THREE.Vector3());
      sum.get(k).add(t.n);
    }
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    for (let i = 0; i < 3; i++) {
      const v = t.p[i];
      pos.push(v[0] * K, v[1] * K, v[2] * K);
      const n = t.nm ? new THREE.Vector3(...t.nm[i]).normalize() : sum.get(key(v, t.g)).clone().normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(t.uv[i][0] / S, 1 - t.uv[i][1] / S);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  return m;
}

// height of the flat face of the pad, which leans a little toward the player
const face = (z) => 41 - 0.1 * (z + 6);

export default function make() {
  // ----- body outline, right half from back corner to front, mm: [x, z, top, bottom] -----
  const half = [
    [46, -42, null, 1.5],  // A back corner
    [68, -35, null, 0],    // B
    [77, -17, null, 2],    // C
    [80, 8, null, 3],      // D
    [80, 30, 34, 0],       // E the handle swells
    [74, 45, 29, 2],       // F
    [62, 53, 26, 6],       // G round end
    [49.5, 46, 29, 2],     // H
    [40, 29, 35, 6],       // I
    [28, 14, null, 14],    // J
  ];
  const loop = [...half, [0, 10, null, 15], ...half.slice().reverse().map((p) => [-p[0], ...p.slice(1)])];
  const N = loop.length; // 21
  const inset = (i, d) => {
    const p = loop[i], a = loop[(i + N - 1) % N], b = loop[(i + 1) % N];
    const nrm = (u, v) => { const dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
    const n1 = nrm(a, p), n2 = nrm(p, b);
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const l = Math.hypot(mx, mz); mx /= l; mz /= l;
    const k = d / Math.max(0.6, mx * n1[0] + mz * n1[1]);
    return [p[0] + mx * k, p[1] + mz * k];
  };
  // top, shoulder, widest, lower, bottom: a rounded section all the way round
  const rings = [[], [], [], [], []];
  for (let i = 0; i < N; i++) {
    const [, , top, bot] = loop[i];
    const [x0, z0] = inset(i, 9);
    const ty = top ?? face(z0), H = ty - bot;
    [[9, ty], [3, ty - 0.13 * H], [0, bot + 0.55 * H], [2.2, bot + 0.19 * H], [9.5, bot]].forEach(([d, y], r) => {
      const [x, z] = inset(i, d);
      rings[r].push([x, y, z]);
    });
  }
  // a spine point lifts each handle's back into a swell
  const spine = [60, 41.5, 30];

  // the hole broken out of the right handle's corner, on the shoulder between F and G
  const Q = [rings[0][5], rings[0][6], rings[1][6], rings[1][5]];
  const onQ = (u, v) => [0, 1, 2].map((k) => (Q[0][k] * (1 - u) + Q[1][k] * u) * (1 - v) + (Q[3][k] * (1 - u) + Q[2][k] * u) * v);
  const hole = [onQ(0.22, 0.14), onQ(0.93, 0.42), onQ(0.4, 0.93)];

  // side UVs run round the edge
  const arc = [0];
  for (let i = 0; i < N; i++) {
    const a = rings[2][i], b = rings[2][(i + 1) % N];
    arc.push(arc[i] + Math.hypot(b[0] - a[0], b[2] - a[2]));
  }
  const sideU = arc.map((s) => 2 + (s / arc[N]) * 508);

  const btn = [[0, -11.2], [11.2, 0], [0, 11.2], [-11.2, 0]];
  const btnX = 51, brokenX = 23, stickZ = -8;
  const tex = paint({ sideU, btn, btnX, stickZ, hole });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0 });

  const group = new THREE.Group();
  group.name = "game_controller";

  // ----- body shell -----
  {
    const T = [];
    const planar = (fn, v) => fn(v[0], v[2]);
    const top = (ids, ring, fn, up) => {
      const p = ids.map((i) => ring[i]);
      const ny = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]);
      if (ny > 0 !== up) p.reverse();
      T.push({ p, uv: p.map((v) => planar(fn, v)), g: "b" });
    };
    const m = (i) => 20 - i; // mirrored index
    const [A, B, C, D, E, F, Gg, H, I, J, Kc] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const right = [[A, B, C], [A, C, D], [A, D, J], [D, E, J], [E, I, J], [E, F, I], [F, H, I], [F, Gg, H]];
    // [A,..] face triangles, then each handle fanned about its spine point
    for (const t of [[A, B, C], [A, C, D], [A, D, J]]) { top(t, rings[0], topPx, true); top(t.map(m), rings[0], topPx, true); }
    for (const t of [[A, J, Kc], [A, Kc, m(A)], [m(A), Kc, m(J)]]) top(t, rings[0], topPx, true);
    const handle = [D, E, F, Gg, H, I, J];
    for (const s of [1, -1]) {
      for (let k = 0; k < handle.length; k++) {
        const a = rings[0][s > 0 ? handle[k] : m(handle[k])], next = handle[(k + 1) % handle.length];
        const b = rings[0][s > 0 ? next : m(next)], c = [s * spine[0], spine[1], spine[2]];
        const p = [a, b, c];
        if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) p.reverse();
        T.push({ p, uv: p.map((v) => topPx(v[0], v[2])), g: "b" });
      }
    }

    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      // shoulder, mapped from above
      const a = rings[0][i], b = rings[0][j], c = rings[1][j], d = rings[1][i];
      const flat = (p) => T.push({ p, uv: p.map((v) => topPx(v[0], v[2])), g: "b" });
      if (i === 5) {
        const [p, q, r] = hole, [q0, q1, q2, q3] = Q;
        for (const t of [[q0, q1, p], [q1, q, p], [q1, q2, q], [q2, r, q], [q2, q3, r], [q3, p, r], [q3, q0, p]]) flat(t);
        // the pit behind it
        const va = new THREE.Vector3(...q), vb = new THREE.Vector3(...r);
        const o = new THREE.Vector3(...p), nrm = va.sub(o).cross(vb.sub(o)).normalize();
        const deep = [0, 1, 2].map((k) => (p[k] + q[k] + r[k]) / 3 - nrm.getComponent(k) * 4.5);
        const [sx, sy, sw, sh] = SW.hole;
        [[p, q], [q, r], [r, p]].forEach(([e0, e1], n) => {
          T.push({ p: [e0, e1, deep], uv: [[sx, sy], [sx + sw, sy], [sx + sw / 2, sy + sh]], g: "pit" + n });
        });
      } else {
        flat([a, b, c]); flat([a, c, d]);
      }
      // the two side bands down to the lower ring
      const u0 = sideU[i], u1 = sideU[i + 1];
      for (const [r, y0, y1] of [[1, SIDE.y1, SIDE.y2], [2, SIDE.y2, SIDE.y3]]) {
        const e = rings[r][i], f = rings[r][j], g = rings[r + 1][j], h = rings[r + 1][i];
        T.push({ p: [e, f, g], uv: [[u0, y0], [u1, y0], [u1, y1]], g: "b" });
        T.push({ p: [e, g, h], uv: [[u0, y0], [u1, y1], [u0, y1]], g: "b" });
      }
    }
    // lower shell: 21 points down to 9
    const low = [1, 4, 6, 9, 10, 11, 14, 16, 19];
    for (let k = 0; k < low.length; k++) {
      const a = low[k], b = k + 1 < low.length ? low[k + 1] : low[0] + N;
      const mid = Math.ceil((a + b) / 2);
      for (let i = a; i < b; i++) {
        const apex = i < mid ? a : b % N;
        const u0 = sideU[i % N], u1 = sideU[(i % N) + 1];
        T.push({ p: [rings[3][i % N], rings[3][(i + 1) % N], rings[4][apex]], uv: [[u0, SIDE.y3], [u1, SIDE.y3], [(u0 + u1) / 2, SIDE.y4]], g: "b" });
      }
      const u = sideU[mid % N];
      T.push({ p: [rings[3][mid % N], rings[4][b % N], rings[4][a]], uv: [[u, SIDE.y3], [u + 7, SIDE.y4], [u - 7, SIDE.y4]], g: "b" });
    }
    // flat-ish underside
    for (const t of [[1, 4, 6], [1, 6, 9]]) { top(t, rings[4], botPx, false); top(t.map(m), rings[4], botPx, false); }
    for (const t of [[1, 9, 10], [1, 10, 19], [19, 10, 11]]) top(t, rings[4], botPx, false);
    group.add(mesh("body", mat, T));
  }

  // ----- round parts on the face -----
  const ringAt = (cx, cz, r, h, n, turn = 0) => Array.from({ length: n }, (_, i) => {
    const t = turn - (i / n) * Math.PI * 2;
    const x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r;
    return { p: [x, face(z) + h, z], c: Math.cos(t), s: Math.sin(t) };
  });
  // join two rings (lower then upper), UVs as discs in a swatch
  const band = (T, lo, hi, sw, rlo, rhi, g) => {
    const [sx, sy, sr] = SW[sw];
    const uv = (v, r) => [sx + v.c * sr * r, sy + v.s * sr * r];
    const n = lo.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      T.push({ p: [lo[i].p, lo[j].p, hi[j].p], uv: [uv(lo[i], rlo), uv(lo[j], rlo), uv(hi[j], rhi)], g });
      T.push({ p: [lo[i].p, hi[j].p, hi[i].p], uv: [uv(lo[i], rlo), uv(hi[j], rhi), uv(hi[i], rhi)], g });
    }
  };
  const lid = (T, ring, sw, r, g) => {
    const [sx, sy, sr] = SW[sw];
    const uv = (v) => [sx + v.c * sr * r, sy + v.s * sr * r];
    for (let i = 1; i < ring.length - 1; i++) {
      T.push({ p: [ring[0].p, ring[i].p, ring[i + 1].p], uv: [uv(ring[0]), uv(ring[i]), uv(ring[i + 1])], g });
    }
  };

  // four low domed buttons: ochre top, red right, blue near, green left
  ["ochre", "red", "blue", "green"].forEach((col, k) => {
    const [dx, dz] = btn[k], cx = btnX + dx, cz = -16 + dz, T = [];
    const lo = ringAt(cx, cz, 6.2, -0.4, 12), hi = ringAt(cx, cz, 4.3, 3.4, 12);
    band(T, lo, hi, col, 1, 0.7, "d");
    lid(T, hi, col, 0.7, "d");
    // rounded shading: normals lean outward more the further down the dome
    for (const t of T) {
      t.nm = t.p.map((v) => {
        const x = v[0] - cx, z = v[2] - cz, r = Math.hypot(x, z), lean = r > 5 ? 1.25 : 0.42;
        return [(x / r) * lean, 1, (z / r) * lean + 0.1];
      });
    }
    group.add(mesh("button_" + col, mat, T));
  });

  // a thin five-sided stalk, the same under the cap as where the cap is gone
  const stalk = (T, cx, cz, h, rags, sw) => {
    const lo = ringAt(cx, cz, 3.4, -0.4, 5, 0.3), hi = ringAt(cx, cz, 2.5, h, 5, 0.3);
    rags.forEach((dh, i) => (hi[i].p[1] += dh));
    const [sx, sy] = SW[sw];
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5, u0 = sx - 9 + i * 3.6, u1 = u0 + 3.6;
      T.push({ p: [lo[i].p, lo[j].p, hi[j].p], uv: [[u0, sy + 9], [u1, sy + 9], [u1, sy - 8]], g: "stem" });
      T.push({ p: [lo[i].p, hi[j].p, hi[i].p], uv: [[u0, sy + 9], [u1, sy - 8], [u0, sy - 8]], g: "stem" });
    }
    return hi;
  };
  // the stick that still has its cap: wide, round, dished, on a short stalk
  {
    const T = [], cx = -23, cz = stickZ;
    stalk(T, cx, cz, 11, [], "mid");
    const rim = ringAt(cx, cz, 11.3, 12.8, 14), lip = ringAt(cx, cz, 10.2, 16.8, 14);
    const point = (h) => ({ p: [cx, face(cz) + h, cz], c: 0, s: 0 });
    const under = point(9.8), dish = point(14.6);
    band(T, rim, lip, "cap", 1, 0.9, "rim");
    const [sx, sy, sr] = SW.cap;
    const uv = (v, r) => [sx + v.c * sr * r, sy + v.s * sr * r];
    for (let i = 0; i < 14; i++) {
      const j = (i + 1) % 14;
      T.push({ p: [under.p, rim[j].p, rim[i].p], uv: [uv(under, 0), uv(rim[j], 0.9), uv(rim[i], 0.9)], g: "neck" });
      T.push({ p: [lip[i].p, lip[j].p, dish.p], uv: [uv(lip[i], 0.9), uv(lip[j], 0.9), uv(dish, 0)], g: "top" });
    }
    group.add(mesh("thumbstick", mat, T));
  }
  // the one that lost its cap: the bare stalk, snapped unevenly
  {
    const T = [], [sx, sy] = SW.stalk;
    const hi = stalk(T, brokenX, stickZ, 11.5, [0, 1.8, 0.4, -0.9, 1], "stalk");
    for (let i = 1; i < 4; i++) {
      T.push({ p: [hi[0].p, hi[i].p, hi[i + 1].p], uv: [[sx - 3, sy - 4], [sx + 3, sy - 2], [sx, sy + 2]], g: "end" + i });
    }
    group.add(mesh("stalk", mat, T));
  }

  // ----- flat extruded parts: cross pad and middle buttons -----
  const slab = (name, pts, h, sw, scale, taper) => {
    const T = [], n = pts.length;
    const cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n;
    const lo = pts.map(([x, z]) => [x, face(z) - 0.4, z]);
    const hi = pts.map(([x, z]) => {
      const tx = cx + (x - cx) * taper, tz = cz + (z - cz) * taper;
      return [tx, face(tz) + h, tz];
    });
    const [sx, sy] = SW[sw];
    const uv = (v) => [sx + (v[0] - cx) * scale, sy + (v[2] - cz) * scale];
    const uvLo = (v) => [sx + (v[0] - cx) * scale * 1.12, sy + (v[2] - cz) * scale * 1.12];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      T.push({ p: [lo[i], lo[j], hi[j]], uv: [uvLo(lo[i]), uvLo(lo[j]), uv(hi[j])], g: "s" + i });
      T.push({ p: [lo[i], hi[j], hi[i]], uv: [uvLo(lo[i]), uv(hi[j]), uv(hi[i])], g: "s" + i });
    }
    const cont = hi.map((v) => new THREE.Vector2(v[0], v[2]));
    for (const f of THREE.ShapeUtils.triangulateShape(cont, [])) {
      const p = f.map((i) => hi[i]);
      const ny = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]);
      if (ny < 0) p.reverse();
      T.push({ p, uv: p.map(uv), g: "top" });
    }
    group.add(mesh(name, mat, T));
  };
  {
    const a = 12.5, w = 4.3, x = -51, z = -16;
        const pts = [[-w, -a], [w, -a], [w, -w], [a, -w], [a, w], [w, w], [w, a], [-w, a], [-w, w], [-a, w], [-a, -w], [-w, -w]];
    slab("d_pad", pts.map(([px, pz]) => [x + px, z + pz]).reverse(), 4.2, "dpad", 2.4, 0.93);
  }
  for (const [name, x] of [["button_back", -9.5], ["button_go", 9.5]]) {
    const z = -23;
    const pts = [[-4.6, -2.3], [4.6, -2.3], [4.6, 2.3], [-4.6, 2.3]];
    slab(name, pts.map(([px, pz]) => [x + px, z + pz]).reverse(), 2.8, "mid", 2.3, 0.8);
  }

  // ----- shoulder buttons along the back edge -----
  for (const s of [1, -1]) {
    const T = [];
    // [x, z of the back edge, outward x, outward z]
    const path = [[37, -41.5, 0, -1], [50.5, -41, 0.16, -0.99], [62.5, -36.5, 0.45, -0.89]];
    // cross-section: [outward, height]
    const sec = [[-8, 41], [1.2, 43.6], [3.8, 35.5], [-2, 33]];
    const P = path.map(([x, z, nx, nz], k) => sec.map(([o, y]) => [s * (x + nx * o), y - (k === 2 ? 1.6 : 0), z + nz * o]));
    const [sx, sy, sw, sh] = SW.shoulder;
    const V = [0, 0.4, 0.78, 1];
    const tri = (p, uv, g) => {
      if (s > 0) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; }
      T.push({ p, uv, g });
    };
    for (let k = 0; k < 2; k++) {
      for (let q = 0; q < 3; q++) {
        const a = P[k][q], b = P[k + 1][q], c = P[k + 1][q + 1], d = P[k][q + 1];
        const u0 = sx + (k / 2) * sw, u1 = sx + ((k + 1) / 2) * sw, v0 = sy + V[q] * sh, v1 = sy + V[q + 1] * sh;
        const g = q === 2 ? "under" : "top";
        tri([a, c, b], [[u0, v0], [u1, v1], [u1, v0]], g);
        tri([a, d, c], [[u0, v0], [u0, v1], [u1, v1]], g);
      }
    }
    for (const [k, flip] of [[0, true], [2, false]]) {
      const e = P[k], u = sx + (k / 2) * (sw - 10);
      const uv = [[u, sy], [u + 10, sy + 4], [u + 9, sy + sh - 2], [u + 1, sy + sh]];
      for (const f of [[0, 1, 2], [0, 2, 3]]) {
        const ids = flip ? [f[0], f[2], f[1]] : f;
        tri(ids.map((i) => e[i]), ids.map((i) => uv[i]), "end" + k);
      }
    }
    group.add(mesh(s > 0 ? "shoulder_right" : "shoulder_left", mat, T));
  }

  // ----- the cut cord: out of the back, sagging to the ground -----
  {
    const T = [], r = 2.3;
    const pts = [[0, 30, -40], [1, 26, -48], [3, 18, -53], [7, 9, -54], [14.5, r * 0.6, -52.5]].map((p) => new THREE.Vector3(...p));
    const rings = pts.map((p, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const a = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize();
      const b = t.clone().cross(a);
      return [0, 1, 2].map((k) => {
        // one side of the triangle lies flat downward at the free end
        const th = (k / 3) * Math.PI * 2 + Math.PI / 2;
        return p.clone().addScaledVector(a, Math.cos(th) * r).addScaledVector(b, Math.sin(th) * r).toArray();
      });
    });
    const low = Math.min(...rings[4].map((v) => v[1]));
    rings[4].forEach((v) => (v[1] -= low));
    const [sx, sy, sw, sh] = SW.cord;
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3;
        const u0 = sx + (i / 4) * sw, u1 = sx + ((i + 1) / 4) * sw, v0 = sy + (k / 3) * sh, v1 = sy + ((k + 1) / 3) * sh;
        T.push({ p: [rings[i][k], rings[i][j], rings[i + 1][j]], uv: [[u0, v0], [u0, v1], [u1, v1]], g: "c" });
        T.push({ p: [rings[i][k], rings[i + 1][j], rings[i + 1][k]], uv: [[u0, v0], [u1, v1], [u1, v0]], g: "c" });
      }
    }
    const e = sx + sw + 8;
    T.push({ p: [rings[4][0], rings[4][1], rings[4][2]], uv: [[e, sy], [e + 10, sy + 2], [e + 4, sy + 10]], g: "end" });
    group.add(mesh("cord", mat, T));
  }

  return group;
}
