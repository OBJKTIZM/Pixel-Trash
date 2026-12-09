import * as THREE from "three";

// ---------- texture atlas (1024) ----------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const R = (a, b) => a + (b - a) * rnd();

// regions of the atlas, in pixels: x, y, w, h
const RG = {
  body: { x: 0, y: 0, w: 1024, h: 384 },
  poleLo: { x: 0, y: 384, w: 128, h: 640 },
  poleHi: { x: 128, y: 384, w: 128, h: 640 },
  hose: { x: 256, y: 384, w: 256, h: 320 },
  dark: { x: 256, y: 704, w: 120, h: 300 },
  grey: { x: 512, y: 384, w: 256, h: 320 },
  accent: { x: 512, y: 704, w: 256, h: 320 },
  chrome: { x: 768, y: 384, w: 256, h: 320 },
  cream: { x: 768, y: 704, w: 256, h: 320 },
  foot: { x: 270, y: 900, w: 40, h: 40 },
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  g.fillStyle = "#777"; g.fillRect(0, 0, 1024, 1024);

  const dabs = (r, n, cols, rmin, rmax, alpha) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = R(alpha[0], alpha[1]);
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = R(rmin, rmax);
      g.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, s, s * R(0.6, 1.6));
    }
    g.globalAlpha = 1;
  };
  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); fn(); g.restore(); };
  // rust patch growing from a seed point: dull browns, orange only as flecks, streak below
  const rust = (r, cx, cy, rad, streak) => clip(r, () => {
    for (let i = 0; i < rad * 6; i++) {
      const a = rnd() * 6.283, d = Math.pow(rnd(), 0.8) * rad;
      const x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * 0.8;
      const core = 1 - d / rad;
      g.globalAlpha = R(0.12, 0.3);
      g.fillStyle = core > 0.5 ? "#4a2a18" : core > 0.2 ? "#6b3c20" : "#7a4a28";
      g.fillRect(x, y, R(1.5, 4), R(1.5, 4));
      if (rnd() < 0.08) { g.globalAlpha = 0.5; g.fillStyle = "#b8662c"; g.fillRect(x, y, 1.5, 1.5); }
    }
    for (let k = 0; k < streak; k++) {
      const sx = cx + R(-rad, rad), len = R(rad * 0.6, rad * 2.2);
      for (let y = 0; y < len; y += 2) {
        g.globalAlpha = 0.16 * (1 - y / len);
        g.fillStyle = "#5a3220";
        g.fillRect(sx + R(-0.8, 0.8), cy + y, R(1, 2.5), 2);
      }
    }
    g.globalAlpha = 1;
  });

  // --- body: aged cream plastic, tank window ---
  const b = RG.body;
  g.fillStyle = "#d3c9a6"; g.fillRect(b.x, b.y, b.w, b.h);
  dabs(b, 1800, ["#c4b88f", "#dcd3b3", "#bfb386", "#e3dcc0"], 2, 7, [0.05, 0.14]);
  // grime near bottom, soot near top
  let gr = g.createLinearGradient(0, b.y + 250, 0, b.y + 384);
  gr.addColorStop(0, "rgba(90,78,50,0)"); gr.addColorStop(1, "rgba(90,78,50,0.45)");
  g.fillStyle = gr; g.fillRect(b.x, b.y + 250, b.w, 134);
  // vertical drip streaks
  for (let i = 0; i < 60; i++) {
    const x = rnd() * 1024, y0 = R(0, 200), len = R(40, 160);
    for (let y = 0; y < len; y += 3) { g.globalAlpha = 0.08 * (1 - y / len); g.fillStyle = "#6a5a35"; g.fillRect(x, y0 + y, R(1, 3), 3); }
  }
  g.globalAlpha = 1;
  // faded teal band near the top
  g.fillStyle = "rgba(120,160,150,0.55)"; g.fillRect(0, 28, 1024, 18);
  dabs({ x: 0, y: 28, w: 1024, h: 18 }, 200, ["#cfc6a4", "#9db8ac"], 2, 6, [0.2, 0.5]);
  // window bezel (front is u=0.25 -> x 256)
  g.fillStyle = "#9c9578"; g.fillRect(160, 62, 192, 256);
  g.fillStyle = "#847d62"; g.fillRect(166, 68, 180, 244);
  // cloudy window with scale
  const wx = 172, wy = 74, ww = 168, wh = 232;
  g.fillStyle = "#dedbc9"; g.fillRect(wx, wy, ww, wh);
  dabs({ x: wx, y: wy, w: ww, h: wh }, 900, ["#f2efe0", "#c8c3a8", "#e8e4d0"], 3, 9, [0.1, 0.25]);
  // scale: heavy tan crust below the old water line, patchy above
  const wl = wy + 120;
  for (let i = 0; i < 1500; i++) {
    const y = wl + Math.pow(rnd(), 0.7) * (wy + wh - wl), x = wx + rnd() * ww;
    g.globalAlpha = R(0.1, 0.3); g.fillStyle = rnd() < 0.5 ? "#a58c5a" : "#8a7446"; g.fillRect(x, y, R(2, 6), R(2, 5));
  }
  for (let i = 0; i < 300; i++) { g.globalAlpha = R(0.08, 0.2); g.fillStyle = "#b9a577"; g.fillRect(wx + rnd() * ww, wy + rnd() * 120, R(2, 6), R(2, 5)); }
  g.globalAlpha = 0.5; g.fillStyle = "#6e5a34"; g.fillRect(wx, wl - 1, ww, 3);
  g.globalAlpha = 1;
  // marks and words (invented)
  g.fillStyle = "#5d5640"; g.font = "bold 16px sans-serif"; g.textBaseline = "middle";
  for (let i = 0; i < 7; i++) g.fillRect(wx + ww - 22, wy + 20 + i * 30, i % 3 === 0 ? 18 : 10, 2);
  g.fillText("MAX", wx + 8, wy + 22); g.fillText("MIN", wx + 8, wy + wh - 20);
  g.font = "bold 20px sans-serif"; g.fillStyle = "#7e8f86"; g.fillText("STEAM-ON", 560, 190);
  g.font = "13px sans-serif"; g.fillStyle = "#8c8566"; g.fillText("WATER TANK  700 ML", 560, 218);
  // scuffs
  dabs(b, 300, ["#8f845f", "#f1ebd4"], 1, 4, [0.2, 0.45]);

  // --- cream (spine) ---
  const c = RG.cream;
  g.fillStyle = "#d1c7a3"; g.fillRect(c.x, c.y, c.w, c.h);
  dabs(c, 700, ["#c1b58a", "#e0d8ba", "#b6a97c"], 2, 8, [0.05, 0.14]);
  gr = g.createLinearGradient(0, c.y + 200, 0, c.y + c.h);
  gr.addColorStop(0, "rgba(90,78,50,0)"); gr.addColorStop(1, "rgba(90,78,50,0.35)");
  g.fillStyle = gr; g.fillRect(c.x, c.y + 200, c.w, c.h - 200);

  // --- poles: dull chrome, brown haze at the ends and seams, fine pitting ---
  for (const r of [RG.poleLo, RG.poleHi]) {
    g.fillStyle = "#a9a9a1"; g.fillRect(r.x, r.y, r.w, r.h);
    for (let x = 0; x < r.w; x += 2) { g.globalAlpha = R(0.05, 0.16); g.fillStyle = rnd() < 0.5 ? "#d8d8d0" : "#80807a"; g.fillRect(r.x + x, r.y, 2, r.h); }
    g.globalAlpha = 1;
    dabs(r, 500, ["#6f6a58", "#c9c9c0"], 1, 3, [0.1, 0.3]);
    for (const [y0, dir] of [[r.y, 1], [r.y + r.h, -1]]) {
      const hz = g.createLinearGradient(0, y0, 0, y0 + dir * 50);
      hz.addColorStop(0, "rgba(96,60,34,0.4)"); hz.addColorStop(1, "rgba(96,60,34,0)");
      g.fillStyle = hz; g.fillRect(r.x, Math.min(y0, y0 + dir * 50), r.w, 50);
    }
  }
  // rust gathered at the lower pole's seams (the ends, image bottom) and the upper pole's joint
  rust(RG.poleLo, 40, 384 + 600, 40, 5); rust(RG.poleLo, 100, 384 + 560, 26, 3);
  rust(RG.poleHi, 190, 384 + 610, 34, 4);
  // dents/scratches along the bend
  g.globalAlpha = 0.5; g.fillStyle = "#6f6a58"; g.fillRect(RG.poleHi.x + 30, RG.poleHi.y + 300, 2, 40); g.globalAlpha = 1;

  // --- hose: ribbed grey ---
  const h = RG.hose;
  g.fillStyle = "#77786f"; g.fillRect(h.x, h.y, h.w, h.h);
  for (let y = 0; y < h.h; y += 8) {
    const gg = g.createLinearGradient(0, h.y + y, 0, h.y + y + 8);
    gg.addColorStop(0, "#8d8d84"); gg.addColorStop(0.5, "#4f504a"); gg.addColorStop(1, "#8d8d84");
    g.fillStyle = gg; g.fillRect(h.x, h.y + y, h.w, 8);
  }
  g.fillStyle = "rgba(120,155,145,0.6)"; g.fillRect(h.x + 120, h.y, 20, h.h); // faded teal stripe
  dabs(h, 700, ["#3d3b34", "#aaa89a"], 2, 6, [0.08, 0.2]);

  // --- dark plastic / cord ---
  const d = RG.dark;
  g.fillStyle = "#2f2e2b"; g.fillRect(d.x, d.y, d.w, d.h);
  dabs(d, 200, ["#46443f", "#1e1d1b"], 2, 6, [0.1, 0.3]);
  g.fillStyle = "#b07a44"; g.fillRect(d.x + 60, d.y + 20, 40, 40); // copper at the cut end
  dabs({ x: d.x + 60, y: d.y + 20, w: 40, h: 40 }, 80, ["#d79a5a", "#7a4a26"], 2, 5, [0.3, 0.6]);

  // --- grey plastic: skirt, rust at bottom edges and seams ---
  const gy = RG.grey;
  g.fillStyle = "#8a8983"; g.fillRect(gy.x, gy.y, gy.w, gy.h);
  dabs(gy, 700, ["#7b7a74", "#9a9992", "#6f6e68"], 2, 7, [0.06, 0.16]);
  gr = g.createLinearGradient(0, gy.y + 200, 0, gy.y + gy.h);
  gr.addColorStop(0, "rgba(60,52,38,0)"); gr.addColorStop(1, "rgba(60,52,38,0.5)");
  g.fillStyle = gr; g.fillRect(gy.x, gy.y + 200, gy.w, gy.h - 200);
  // paint is plastic here; the "rust" is rust stain from the steel screws and the feet rusting on it
  rust(gy, gy.x + 60, gy.y + 312, 36, 4); rust(gy, gy.x + 170, gy.y + 316, 28, 3); rust(gy, gy.x + 225, gy.y + 306, 22, 2);
  dabs({ x: gy.x, y: gy.y + 296, w: gy.w, h: 24 }, 120, ["#5a3a22", "#44301f"], 2, 5, [0.1, 0.3]);

  // --- faded teal accent ---
  const a = RG.accent;
  g.fillStyle = "#86a69d"; g.fillRect(a.x, a.y, a.w, a.h);
  dabs(a, 600, ["#759489", "#97b4aa", "#6c8a80"], 2, 7, [0.08, 0.2]);
  dabs(a, 150, ["#d5cdac"], 1, 4, [0.2, 0.5]);

  // --- dull chrome (hanger bar) ---
  const ch = RG.chrome;
  g.fillStyle = "#b0b0a8"; g.fillRect(ch.x, ch.y, ch.w, ch.h);
  for (let y = 0; y < ch.h; y += 2) { g.globalAlpha = R(0.05, 0.15); g.fillStyle = rnd() < 0.5 ? "#dcdcd4" : "#85857f"; g.fillRect(ch.x, ch.y + y, ch.w, 2); }
  g.globalAlpha = 1;
  dabs(ch, 600, ["#6f6a58", "#d0d0c8"], 1, 3, [0.1, 0.3]);
  rust(ch, ch.x + 30, ch.y + 150, 36, 2); rust(ch, ch.x + 225, ch.y + 160, 30, 2);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ----------
const uvOf = (r, s, t) => [(r.x + s * r.w) / 1024, 1 - (r.y + (1 - t) * r.h) / 1024];

function build(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Loft through superellipse rings. ring: {y, a, b, n, cx, cz}
function loft(rings, seg, rect, capBottom = true, capTop = true) {
  const pos = [], uv = [], idx = [];
  const y0 = rings[0].y, y1 = rings[rings.length - 1].y;
  const ringPts = (r) => {
    const p = [];
    for (let j = 0; j <= seg; j++) {
      const th = (j / seg) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), e = 2 / (r.n || 2);
      p.push([(r.cx || 0) + r.a * Math.sign(c) * Math.pow(Math.abs(c), e), r.y, (r.cz || 0) + r.b * Math.sign(s) * Math.pow(Math.abs(s), e)]);
    }
    return p;
  };
  rings.forEach((r, i) => {
    const t = (r.y - y0) / (y1 - y0 || 1);
    ringPts(r).forEach((p, j) => { pos.push(...p); uv.push(...uvOf(rect, j / seg, t)); });
  });
  const W = seg + 1;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const cap = (r, up) => {
    const base = pos.length / 3, pts = ringPts(r);
    pos.push(r.cx || 0, r.y, r.cz || 0); uv.push(...uvOf(rect, 0.5, 0.5));
    pts.forEach((p) => { pos.push(...p); uv.push(...uvOf(rect, 0.5, 0.5)); });
    for (let j = 0; j < seg; j++) up ? idx.push(base, base + 1 + j + 1, base + 1 + j) : idx.push(base, base + 1 + j, base + 1 + j + 1);
  };
  if (capBottom) cap(rings[0], false);
  if (capTop) cap(rings[rings.length - 1], true);
  return build(pos, uv, idx);
}

// Tube along a curve between parameters t0..t1. rad: number or fn(t01).
function tube(curve, t0, t1, rings, sides, rad, rect, capA = true, capB = true, capUV = null, arc = true) {
  const pos = [], uv = [], idx = [];
  const P = [], T = [];
  for (let i = 0; i <= rings; i++) {
    const t = t0 + ((t1 - t0) * i) / rings;
    P.push(arc ? curve.getPointAt(t) : curve.getPoint(t));
    T.push((arc ? curve.getTangentAt(t) : curve.getTangent(t)).normalize());
  }
  let N = new THREE.Vector3(0, 0, 1);
  if (Math.abs(T[0].dot(N)) > 0.9) N.set(1, 0, 0);
  const frames = [];
  for (let i = 0; i <= rings; i++) {
    N = N.clone().sub(T[i].clone().multiplyScalar(N.dot(T[i]))).normalize();
    frames.push({ N: N.clone(), B: new THREE.Vector3().crossVectors(T[i], N) });
  }
  const rr = (i) => (typeof rad === "function" ? rad(i / rings) : rad);
  const ringV = (i, j) => {
    const ph = (j / sides) * Math.PI * 2;
    return P[i].clone().add(frames[i].N.clone().multiplyScalar(Math.cos(ph) * rr(i))).add(frames[i].B.clone().multiplyScalar(Math.sin(ph) * rr(i)));
  };
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) {
    const v = ringV(i, j); pos.push(v.x, v.y, v.z); uv.push(...uvOf(rect, j / sides, i / rings));
  }
  const W = sides + 1;
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const cap = (i, end) => {
    const base = pos.length / 3;
    pos.push(P[i].x, P[i].y, P[i].z); uv.push(...uvOf(capUV || rect, 0.5, 0.5));
    for (let j = 0; j < sides; j++) { const v = ringV(i, j); pos.push(v.x, v.y, v.z); uv.push(...uvOf(capUV || rect, 0.5, 0.5)); }
    for (let j = 0; j < sides; j++) {
      const a = base + 1 + j, b = base + 1 + ((j + 1) % sides);
      end ? idx.push(base, a, b) : idx.push(base, b, a);
    }
  };
  if (capA) cap(0, false);
  if (capB) cap(rings, true);
  return build(pos, uv, idx);
}

function findU(curve, y) {
  let lo = 0, hi = 1;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (curve.getPointAt(m).y < y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export default function make() {
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.45 });
  const group = new THREE.Group();
  const add = (geo, mat = plastic) => { const m = new THREE.Mesh(geo, mat); group.add(m); return m; };

  // grey skirt (foot plate), 4 feet
  add(loft([
    { y: 0.014, a: 0.138, b: 0.138, n: 4 },
    { y: 0.03, a: 0.15, b: 0.15, n: 4 },
    { y: 0.092, a: 0.15, b: 0.15, n: 4 },
    { y: 0.102, a: 0.146, b: 0.146, n: 4 },
  ], 16, RG.grey));
  for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) {
    add(loft([{ y: 0, a: 0.02, b: 0.02, cx: x, cz: z }, { y: 0.016, a: 0.022, b: 0.022, cx: x, cz: z }], 6, RG.foot, false, true));
  }

  // tank: one lofted form, fuller at the front where the window sits, narrowing to the shoulder
  add(loft([
    { y: 0.1, a: 0.148, b: 0.148, n: 4, cz: 0 },
    { y: 0.125, a: 0.152, b: 0.152, n: 4, cz: 0.0 },
    { y: 0.2, a: 0.143, b: 0.148, n: 3.6, cz: 0.004 },
    { y: 0.24, a: 0.122, b: 0.125, n: 3, cz: 0.014 },
    { y: 0.262, a: 0.095, b: 0.09, n: 2.6, cz: 0.025 },
  ], 20, RG.body, false, true));

  // spine rising from the back of the tank, holding the pole
  add(loft([
    { y: 0.12, a: 0.056, b: 0.05, n: 2.6, cz: -0.1 },
    { y: 0.24, a: 0.042, b: 0.036, n: 2.4, cz: -0.092 },
    { y: 0.33, a: 0.032, b: 0.032, n: 2, cz: -0.09 },
    { y: 0.345, a: 0.03, b: 0.03, n: 2, cz: -0.09 },
  ], 12, RG.cream, false, true));

  // tank cap, faded teal
  add(loft([
    { y: 0.255, a: 0.033, b: 0.033, cz: 0.03 },
    { y: 0.282, a: 0.033, b: 0.033, cz: 0.03 },
    { y: 0.288, a: 0.027, b: 0.027, cz: 0.03 },
  ], 12, RG.accent, false, true));

  // pole: slightly bent above its collar
  const pole = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, -0.09), new THREE.Vector3(0, 0.5, -0.09), new THREE.Vector3(0, 0.86, -0.09),
    new THREE.Vector3(0.012, 1.0, -0.086), new THREE.Vector3(0.03, 1.2, -0.075), new THREE.Vector3(0.05, 1.395, -0.062),
  ], false, "catmullrom", 0.5);
  const uA = findU(pole, 0.32), uC0 = findU(pole, 0.84), uC1 = findU(pole, 0.89), uTop = 1;
  add(tube(pole, uA, uC0, 4, 8, 0.016, RG.poleLo, false, false), metal);
  add(tube(pole, uC1, uTop, 8, 8, 0.0125, RG.poleHi, false, true), metal);
  add(tube(pole, uC0, uC1, 1, 8, 0.0225, RG.grey, true, true));
  // hose clip: a ring on the pole
  const uK0 = findU(pole, 0.47), uK1 = findU(pole, 0.52);
  add(tube(pole, uK0, uK1, 1, 8, 0.024, RG.grey, true, true));

  // hanger: mount block and the bar with two upturned tips, the left one knocked forward
  const top = pole.getPointAt(1);
  add(loft([
    { y: 1.372, a: 0.034, b: 0.022, n: 3, cx: top.x, cz: top.z },
    { y: 1.414, a: 0.03, b: 0.02, n: 3, cx: top.x, cz: top.z },
  ], 12, RG.accent, true, true));
  const bar = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.13, 0.024, 0.034), new THREE.Vector3(-0.126, 0.007, 0.012), new THREE.Vector3(-0.1, 0, 0),
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 0, 0),
    new THREE.Vector3(0.126, 0.008, 0), new THREE.Vector3(0.13, 0.028, 0),
  ].map((v) => v.add(new THREE.Vector3(top.x, 1.414, top.z))));
  add(tube(bar, 0, 1, 10, 6, 0.0065, RG.chrome, true, true), metal);

  // hose socket and hose: cut short, looping up to the clip on the pole, end hanging
  const sock = new THREE.LineCurve3(new THREE.Vector3(0.14, 0.14, 0.05), new THREE.Vector3(0.176, 0.14, 0.05));
  add(tube(sock, 0, 1, 1, 8, 0.02, RG.grey, false, true));
  const hose = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.17, 0.14, 0.05), new THREE.Vector3(0.18, 0.15, 0.05), new THREE.Vector3(0.18, 0.27, 0.0),
    new THREE.Vector3(0.15, 0.4, -0.05), new THREE.Vector3(0.07, 0.49, -0.074), new THREE.Vector3(0.0, 0.5, -0.045),
    new THREE.Vector3(-0.025, 0.485, -0.035),
  ]);
  add(tube(hose, 0, 1, 12, 8, 0.011, RG.hose, false, true, RG.dark));
  add(tube(hose, 0.7, 0.76, 1, 8, 0.0155, RG.grey, true, true)); // clamp on the hose

  // cord, cut to a stub that curls along the back
  const cord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.06, 0.07, -0.14), new THREE.Vector3(-0.08, 0.07, -0.158), new THREE.Vector3(-0.11, 0.07, -0.16),
    new THREE.Vector3(-0.14, 0.072, -0.14), new THREE.Vector3(-0.145, 0.075, -0.115),
  ]);
  add(tube(cord, 0, 1, 8, 6, 0.0065, RG.dark, false, true, { x: 256 + 60, y: 704 + 20, w: 40, h: 40 }));

  return group;
}
