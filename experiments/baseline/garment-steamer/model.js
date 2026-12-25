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
  // the lettering is drawn mirrored here so that it reads the right way on the tank
  const word = (s, x, y) => { g.save(); g.translate(x + g.measureText(s).width / 2, y); g.scale(-1, 1); g.fillText(s, -g.measureText(s).width / 2, 0); g.restore(); };
  word("MAX", wx + 8, wy + 22); word("MIN", wx + 8, wy + wh - 20);
  g.font = "bold 20px sans-serif"; g.fillStyle = "#7e8f86"; word("STEAM-ON", 560, 190);
  g.font = "13px sans-serif"; g.fillStyle = "#8c8566"; word("WATER TANK  700 ML", 560, 218);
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
  tex.wrapS = THREE.RepeatWrapping; // the tank's seam face runs past the right edge
  return tex;
}

// ---------- geometry helpers ----------
const uvOf = (r, s, t) => [(r.x + s * r.w) / 1024, 1 - (r.y + (1 - t) * r.h) / 1024];

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, DEG = Math.PI / 180;

// a list of triangles, each corner with its own place, normal and picture position
function mesh(tris) {
  const pos = [], nor = [], uv = [];
  for (const t of tris) for (const c of t) { pos.push(c.p.x, c.p.y, c.p.z); nor.push(c.n.x, c.n.y, c.n.z); uv.push(...c.t); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

const superPt = (r, th) => {
  const c = Math.cos(th), s = Math.sin(th), e = 2 / (r.n || 2);
  return V((r.cx || 0) + r.a * Math.sign(c) * Math.pow(Math.abs(c), e), r.y, (r.cz || 0) + r.b * Math.sign(s) * Math.pow(Math.abs(s), e));
};

// the detailed model's smooth normals, looked up by angle and height
function normalsOf(rings, seg) {
  const W = seg + 1, pos = [], idx = [];
  for (const r of rings) for (let j = 0; j <= seg; j++) { const p = superPt(r, (j / seg) * TAU); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  return (th, y) => {
    let i = 0;
    while (i < rings.length - 2 && y > rings[i + 1].y) i++;
    const f = THREE.MathUtils.clamp((y - rings[i].y) / (rings[i + 1].y - rings[i].y), 0, 1);
    const jf = ((((th / TAU) % 1) + 1) % 1) * seg, j = Math.floor(jf), h = jf - j;
    const at = (ri, rj) => V(0, 0, 0).fromBufferAttribute(n, ri * W + rj);
    return at(i, j).lerp(at(i, j + 1), h).lerp(at(i + 1, j).lerp(at(i + 1, j + 1), h), f).normalize();
  };
}

// bands between rings at chosen angles (degrees). ring: superellipse, ny = height to take the normal from,
// at = its own angles where it has more corners than the ring below
function shell(rings, angles, nrm, uvAt) {
  const tris = [];
  const list = (r) => { const l = r.at || angles; return [...l, l[0] + 360]; };
  const corner = (r, deg, face) => {
    const th = deg * DEG;
    return { p: superPt(r, th), n: nrm(th, r.ny ?? r.y), t: uvAt(th / TAU, r.y, face) };
  };
  for (let i = 0; i < rings.length - 1; i++) {
    const lo = list(rings[i]), hi = list(rings[i + 1]);
    for (let j = 0; j < lo.length - 1; j++) {
      const a = corner(rings[i], lo[j], j), b = corner(rings[i], lo[j + 1], j);
      // corners of the upper ring over this face, also across the seam
      const U = [...hi.slice(0, -1), ...hi.map((d) => d + 360)].filter((d) => d >= lo[j] && d <= lo[j + 1]);
      const u = [...new Set(U)].map((d) => corner(rings[i + 1], d, j));
      const mid = u.length > 2 ? 1 : 0;
      if (mid) tris.push([a, u[0], u[1]], [a, u[1], b]);
      else tris.push([a, u[0], b]);
      tris.push([b, u[mid], u[mid + 1]]);
    }
  }
  return tris;
}
function lid(ring, angles, up, t) {
  const n = V(0, up ? 1 : -1, 0);
  const P = angles.map((d) => ({ p: superPt(ring, d * DEG), n, t }));
  const tris = [];
  for (let k = 1; k < P.length - 1; k++) tris.push(up ? [P[0], P[k + 1], P[k]] : [P[0], P[k], P[k + 1]]);
  return tris;
}

// a tube along a few straight pieces, mitred at the joints. lean: how far the normals turn back to the flat faces
function tube(P, rad, sides, rect, { phase = 0, lean = 0.2, capA = false, capB = false, capRect = null, ref = null } = {}) {
  const D = [];
  for (let i = 0; i < P.length - 1; i++) D.push(P[i + 1].clone().sub(P[i]).normalize());
  let N = ref ? ref.clone() : V(0, 0, 1);
  if (Math.abs(D[0].dot(N)) > 0.9) N.set(1, 0, 0);
  N.sub(D[0].clone().multiplyScalar(N.dot(D[0]))).normalize();
  const B = V(0, 0, 0).crossVectors(D[0], N);
  const rings = [[]];
  for (let j = 0; j < sides; j++) {
    const ph = phase + (j / sides) * TAU;
    rings[0].push(P[0].clone().addScaledVector(N, Math.cos(ph) * rad).addScaledVector(B, Math.sin(ph) * rad));
  }
  const len = [0];
  for (let i = 1; i < P.length; i++) {
    len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
    const d = D[i - 1], m = i < D.length ? d.clone().add(D[i]).normalize() : d;
    rings.push(rings[i - 1].map((v) => v.clone().addScaledVector(d, P[i].clone().sub(v).dot(m) / d.dot(m))));
  }
  const total = len[len.length - 1], tris = [];
  const radial = (i, j) => rings[i][j % sides].clone().sub(P[i]).normalize();
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < sides; j++) {
    const face = radial(i, j).add(radial(i, j + 1)).add(radial(i + 1, j)).add(radial(i + 1, j + 1)).normalize();
    const c = (k, l) => ({ p: rings[k][l % sides], n: radial(k, l).lerp(face, lean).normalize(), t: uvOf(rect, l / sides, len[k] / total) });
    tris.push([c(i, j), c(i, j + 1), c(i + 1, j)], [c(i, j + 1), c(i + 1, j + 1), c(i + 1, j)]);
  }
  const cap = (i, end) => {
    const n = end ? D[D.length - 1].clone() : D[0].clone().negate();
    const Q = rings[i].map((p) => ({ p, n, t: uvOf(capRect || rect, 0.5, 0.5) }));
    for (let k = 1; k < sides - 1; k++) tris.push(end ? [Q[0], Q[k], Q[k + 1]] : [Q[0], Q[k + 1], Q[k]]);
  };
  if (capA) cap(0, false);
  if (capB) cap(P.length - 1, true);
  return mesh(tris);
}

function findU(curve, y) {
  let lo = 0, hi = 1;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (curve.getPointAt(m).y < y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export default function make(step) {
  if (step === "under") return null;
  seed = 7;
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.45 });
  const group = new THREE.Group();
  const add = (name, geo, mat = plastic) => { const m = new THREE.Mesh(geo, mat); m.name = name; group.add(m); return m; };

  // ---- tank with its grey foot plate: one shell, 12 corners round
  const skirtN = normalsOf([
    { y: 0.014, a: 0.138, b: 0.138, n: 4 }, { y: 0.03, a: 0.15, b: 0.15, n: 4 },
    { y: 0.092, a: 0.15, b: 0.15, n: 4 }, { y: 0.102, a: 0.146, b: 0.146, n: 4 },
  ], 16);
  const tankN = normalsOf([
    { y: 0.1, a: 0.148, b: 0.148, n: 4 }, { y: 0.125, a: 0.152, b: 0.152, n: 4 },
    { y: 0.2, a: 0.143, b: 0.148, n: 3.6, cz: 0.004 }, { y: 0.24, a: 0.122, b: 0.125, n: 3, cz: 0.014 },
    { y: 0.262, a: 0.095, b: 0.09, n: 2.6, cz: 0.025 },
  ], 20);
  // the detailed rings, a little bigger to make up for the flat faces
  const ring = (y, a, b, n, cz, k, ny) => ({ y, a: a * k, b: b * k, n, cz, ny });
  const skirt = [ring(0.014, 0.138, 0.138, 4, 0, 1.02), ring(0.03, 0.15, 0.15, 4, 0, 1.02), ring(0.1, 0.15, 0.15, 4, 0, 1.02, 0.08)];
  // the three upper rings have a corner in the middle of each face too, so the shoulder stays round from above
  const full = [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5];
  const tank = [
    ring(0.1, 0.15, 0.15, 4, 0, 1.02, 0.125),
    { ...ring(0.2, 0.144, 0.149, 3.6, 0.004, 1.015), at: full }, { ...ring(0.24, 0.122, 0.125, 3, 0.014, 1.015), at: full },
    { ...ring(0.262, 0.095, 0.09, 2.6, 0.025, 1.02), at: full },
  ];
  const round = [22.5, 45, 67.5, 112.5, 135, 157.5, 202.5, 225, 247.5, 292.5, 315, 337.5];
  add("tank", mesh([
    // the grey picture has no room past its edge, so the seam face steps back half a face
    ...shell(skirt, round, skirtN, (u, y, face) => uvOf(RG.grey, face === 11 ? u - 0.0625 : u, (y - 0.014) / 0.088)),
    ...shell(tank, round, tankN, (u, y) => uvOf(RG.body, u, (y - 0.1) / 0.162)),
    ...lid(tank[3], full, true, uvOf(RG.body, 0.5, 0.5)),
    ...lid(skirt[0], round, false, uvOf(RG.grey, 0.5, 0.5)),
  ]));

  // ---- four feet, open where they meet the plate
  for (const [name, x, z] of [["foot_back_left", -0.1, -0.1], ["foot_back_right", 0.1, -0.1], ["foot_front_left", -0.1, 0.1], ["foot_front_right", 0.1, 0.1]]) {
    const rings = [{ y: 0, a: 0.024, b: 0.024, cx: x, cz: z }, { y: 0.016, a: 0.026, b: 0.026, cx: x, cz: z }];
    const at = [45, 135, 225, 315];
    const nrm = (th) => V(Math.cos(th), 0, Math.sin(th));
    add(name, mesh([...shell(rings, at, nrm, (u) => uvOf(RG.foot, ((u % 1) + 1) % 1, 0.5)), ...lid(rings[0], at, false, uvOf(RG.foot, 0.5, 0.5))]));
  }

  // ---- spine: one band from inside the tank to the pole
  {
    const full = [
      { y: 0.12, a: 0.056, b: 0.05, n: 2.6, cz: -0.1 }, { y: 0.24, a: 0.042, b: 0.036, n: 2.4, cz: -0.092 },
      { y: 0.33, a: 0.032, b: 0.032, n: 2, cz: -0.09 }, { y: 0.345, a: 0.03, b: 0.03, n: 2, cz: -0.09 },
    ];
    const rings = [{ y: 0.19, a: 0.048, b: 0.042, n: 2.5, cz: -0.095 }, { y: 0.345, a: 0.0315, b: 0.0315, n: 2, cz: -0.09, ny: 0.33 }];
    const at = [0, 45, 90, 135, 180, 225, 270, 315];
    add("spine", mesh([...shell(rings, at, normalsOf(full, 12), (u, y) => uvOf(RG.cream, u, (y - 0.12) / 0.225)), ...lid(rings[1], at, true, uvOf(RG.cream, 0.5, 0.5))]));
  }

  // ---- tank cap
  {
    const rings = [
      { y: 0.258, a: 0.0338, b: 0.0338, cz: 0.03 }, { y: 0.282, a: 0.0338, b: 0.0338, cz: 0.03 },
      { y: 0.288, a: 0.0277, b: 0.0277, cz: 0.03 },
    ];
    const at = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];
    const nrm = normalsOf([{ y: 0.255, a: 0.033, b: 0.033 }, { y: 0.282, a: 0.033, b: 0.033 }, { y: 0.288, a: 0.027, b: 0.027 }], 12);
    add("tank_cap", mesh([...shell(rings, at, nrm, (u, y) => uvOf(RG.accent, u, (y - 0.255) / 0.033)), ...lid(rings[2], at, true, uvOf(RG.accent, 0.5, 0.5))]));
  }

  // ---- pole, with its collar and the hose clip
  const pole = new THREE.CatmullRomCurve3([
    V(0, 0.2, -0.09), V(0, 0.5, -0.09), V(0, 0.86, -0.09), V(0.012, 1.0, -0.086), V(0.03, 1.2, -0.075), V(0.05, 1.395, -0.062),
  ], false, "catmullrom", 0.5);
  const at = (u) => pole.getPointAt(u);
  const uA = findU(pole, 0.32), uC0 = findU(pole, 0.84), uC1 = findU(pole, 0.89);
  add("pole_lower", tube([at(uA), at(uC0)], 0.0167, 5, RG.poleLo, { lean: 0.15 }), metal);
  add("pole_upper", tube([at(uC1), at(findU(pole, 1.11)), at(1)], 0.0131, 5, RG.poleHi, { lean: 0.15 }), metal);
  add("pole_collar", tube([at(uC0), at(uC1)], 0.0232, 7, RG.grey, { capA: true, capB: true }));
  add("hose_clip", tube([at(findU(pole, 0.47)), at(findU(pole, 0.52))], 0.0247, 7, RG.grey, { capA: true, capB: true }));

  // ---- hanger mount and bar
  const top = at(1);
  {
    const rings = [
      { y: 1.372, a: 0.034, b: 0.022, n: 3, cx: top.x, cz: top.z }, { y: 1.414, a: 0.03, b: 0.02, n: 3, cx: top.x, cz: top.z },
    ];
    const ang = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
    const big = rings.map((r) => ({ ...r, a: r.a * 1.03, b: r.b * 1.03 }));
    add("hanger_mount", mesh([
      ...shell(big, ang, normalsOf(rings, 12), (u, y) => uvOf(RG.accent, ((u % 1) + 1) % 1, (y - 1.372) / 0.042)),
      ...lid(big[1], ang, true, uvOf(RG.accent, 0.5, 0.5)), ...lid(big[0], ang, false, uvOf(RG.accent, 0.5, 0.5)),
    ]));
  }
  const bar = [V(-0.13, 0.024, 0.034), V(-0.126, 0.007, 0.012), V(-0.1, 0, 0), V(0.1, 0, 0), V(0.126, 0.008, 0), V(0.13, 0.028, 0)]
    .map((v) => v.add(V(top.x, 1.414, top.z)));
  add("hanger_bar", tube(bar, 0.0076, 3, RG.chrome, { phase: 15 * DEG, lean: 0.25, capA: true, capB: true }), metal);

  // ---- hose socket, hose and clamp
  add("hose_socket", tube([V(0.14, 0.14, 0.05), V(0.176, 0.14, 0.05)], 0.0207, 6, RG.grey, { capB: true }));
  const hose = new THREE.CatmullRomCurve3([
    V(0.17, 0.14, 0.05), V(0.18, 0.15, 0.05), V(0.18, 0.27, 0.0), V(0.15, 0.4, -0.05), V(0.07, 0.49, -0.074), V(0.0, 0.5, -0.045), V(-0.025, 0.485, -0.035),
  ]);
  // joints by how much the hose turns
  const N = 200, w = [0];
  for (let i = 1; i <= N; i++) w.push(w[i - 1] + hose.getTangentAt((i - 1) / N).angleTo(hose.getTangentAt(i / N)) + 1.8 / N);
  const path = [], PIECES = 12;
  for (let k = 0; k <= PIECES; k++) {
    let i = 0;
    while (i < N && w[i] < (w[N] * k) / PIECES - 1e-9) i++;
    path.push(hose.getPointAt(i / N));
  }
  add("hose", tube(path, 0.0128, 3, RG.hose, { phase: 15 * DEG, lean: 0.35, capB: true, capRect: RG.dark }));
  const lens = [0];
  for (let i = 1; i < path.length; i++) lens.push(lens[i - 1] + path[i].distanceTo(path[i - 1]));
  const along = (f) => {
    const s = f * lens[PIECES];
    let i = 1;
    while (i < PIECES && lens[i] < s) i++;
    return path[i - 1].clone().lerp(path[i], (s - lens[i - 1]) / (lens[i] - lens[i - 1]));
  };
  add("hose_clamp", tube([along(0.695), along(0.765)], 0.016, 5, RG.grey, { capA: true, capB: true }));

  // ---- cut cord stub
  const cord = new THREE.CatmullRomCurve3([V(-0.06, 0.07, -0.14), V(-0.08, 0.07, -0.158), V(-0.11, 0.07, -0.16), V(-0.14, 0.072, -0.14), V(-0.145, 0.075, -0.115)]);
  add("cord", tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => cord.getPointAt(t)), 0.0076, 3, RG.dark,
    { phase: 90 * DEG, lean: 0.35, capB: true, capRect: { x: 316, y: 724, w: 40, h: 40 }, ref: V(0, 1, 0) }));

  return group;
}
