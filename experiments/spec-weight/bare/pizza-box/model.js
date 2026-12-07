import * as THREE from "three";

// Abandoned pizza box: tray with a dented wall, lid flopped open and curling
// backwards with a chewed corner, and a moldy leftover slice inside.
// Metres. Y up, origin on the ground under the middle, front faces +Z.

const TEX = 1024;
// Atlas regions in canvas pixels: [x, y, w, h], y from the top.
const R = {
  print: [0, 0, 512, 512],
  floor: [512, 0, 512, 512],
  lidIn: [0, 512, 512, 512],
  pizza: [512, 512, 512, 320],
  crust: [512, 832, 512, 64],
  kraft: [512, 896, 512, 64],
  edge: [512, 960, 512, 64],
};

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = TEX; c.height = TEX;
    return c;
  }
  return new OffscreenCanvas(TEX, TEX);
}

function paintTexture() {
  const c = makeCanvas();
  const g = c.getContext("2d");
  const rnd = mulberry32(11);
  const rr = (a, b) => a + (b - a) * rnd();

  const region = (name, fn) => {
    const r = R[name];
    g.save();
    g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip();
    g.translate(r[0], r[1]);
    fn(r[2], r[3]);
    g.restore();
  };
  const speck = (w, h, n, cols, smax) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = rr(0.05, 0.35);
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = rr(0.6, smax);
      g.fillRect(rnd() * w, rnd() * h, s * rr(1, 4), s);
    }
    g.globalAlpha = 1;
  };
  const blob = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  const edgeGrime = (w, h, a, rgb) => {
    const e = 70;
    const sides = [[0, 0, w, 0, 0, e], [0, h, w, h, 0, h - e], [0, 0, 0, h, e, 0], [w, 0, w, h, w - e, 0]];
    for (const s of sides) {
      const gr = g.createLinearGradient(s[0], s[1], s[4], s[5]);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }
  };

  // ---------- printed lid top ----------
  region("print", (w, h) => {
    g.fillStyle = "#d9d0bb"; g.fillRect(0, 0, w, h);
    speck(w, h, 5000, ["#a8987a", "#f0e9d6", "#c4b898"], 2.2);
    // border
    g.strokeStyle = "#a9332a"; g.lineWidth = 9; g.strokeRect(24, 24, w - 48, h - 48);
    g.lineWidth = 2.5; g.strokeRect(40, 40, w - 80, h - 80);
    // emblem
    g.fillStyle = "#b53a2c"; g.beginPath(); g.arc(256, 190, 118, 0, 7); g.fill();
    g.fillStyle = "#e3d4a6"; g.beginPath(); g.arc(256, 190, 100, 0, 7); g.fill();
    // slice
    g.fillStyle = "#d89a36";
    g.beginPath(); g.moveTo(256, 280); g.lineTo(190, 120); g.quadraticCurveTo(256, 98, 322, 120); g.closePath(); g.fill();
    g.fillStyle = "#b53a2c";
    for (const [x, y] of [[245, 150], [275, 175], [250, 205], [262, 135]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); }
    g.fillStyle = "#7d4a1e";
    g.beginPath(); g.moveTo(190, 120); g.quadraticCurveTo(256, 98, 322, 120); g.lineTo(318, 134); g.quadraticCurveTo(256, 112, 194, 134); g.closePath(); g.fill();
    // text
    g.textAlign = "center";
    g.fillStyle = "#b53a2c";
    g.font = "bold 104px Impact, 'Arial Black', Arial, sans-serif";
    g.fillText("PIZZA", 256, 395);
    g.fillStyle = "#3a312a";
    g.font = "bold 30px Arial, sans-serif";
    g.fillText("HOT  •  FRESH  •  FAST", 256, 440);
    g.font = "20px Arial, sans-serif";
    g.fillText("LARGE 16 IN", 256, 470);
    // fade the print
    for (let i = 0; i < 260; i++) {
      g.globalAlpha = rr(0.06, 0.22);
      g.fillStyle = "#d4c8ae";
      g.fillRect(rnd() * w, rnd() * h, rr(6, 60), rr(2, 14));
    }
    g.globalAlpha = 1;
    // grease and dirt
    blob(380, 150, 80, "70,45,15", 0.45);
    blob(130, 400, 60, "70,45,15", 0.35);
    blob(300, 330, 36, "60,40,15", 0.35);
    // water ring
    g.strokeStyle = "rgba(110,80,40,0.45)"; g.lineWidth = 6;
    g.beginPath(); g.ellipse(120, 140, 52, 46, 0.3, 0.3, 5.9); g.stroke();
    g.strokeStyle = "rgba(110,80,40,0.25)"; g.lineWidth = 14;
    g.beginPath(); g.ellipse(120, 140, 46, 40, 0.3, 0.5, 5.2); g.stroke();
    // boot scuff
    g.fillStyle = "rgba(40,35,30,0.35)";
    for (let i = 0; i < 6; i++) {
      g.save(); g.translate(330 + i * 4, 300 + i * 22); g.rotate(-0.4);
      g.fillRect(0, 0, 90, 9); g.restore();
    }
    // creases
    g.strokeStyle = "rgba(255,255,240,0.5)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 270); g.stroke();
    g.strokeStyle = "rgba(60,45,30,0.35)";
    g.beginPath(); g.moveTo(0, 259); g.lineTo(512, 273); g.stroke();
    g.strokeStyle = "rgba(60,45,30,0.4)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(40, 500); g.lineTo(190, 380); g.stroke();
    edgeGrime(w, h, 0.5, "60,45,28");
    speck(w, h, 800, ["#2a2018", "#4b3a28"], 1.6);
  });

  // ---------- tray floor (inside) ----------
  region("floor", (w, h) => {
    g.fillStyle = "#b39466"; g.fillRect(0, 0, w, h);
    speck(w, h, 5000, ["#8a6d42", "#d3b88a", "#9c7d50"], 2.2);
    // faint pizza footprint ring
    g.strokeStyle = "rgba(90,60,25,0.35)"; g.lineWidth = 10;
    g.beginPath(); g.arc(256, 256, 190, 0, 7); g.stroke();
    blob(250, 262, 210, "88,55,18", 0.55);
    blob(190, 200, 90, "70,42,12", 0.45);
    blob(340, 320, 80, "70,42,12", 0.4);
    // oil drops
    for (let i = 0; i < 40; i++) blob(rr(40, 470), rr(40, 470), rr(6, 24), "70,45,15", rr(0.25, 0.5));
    // sauce and stuck cheese
    for (let i = 0; i < 9; i++) blob(rr(100, 420), rr(100, 420), rr(10, 28), "140,45,28", 0.5);
    g.fillStyle = "rgba(204,172,92,0.8)";
    for (let i = 0; i < 14; i++) { g.save(); g.translate(rr(90, 420), rr(90, 420)); g.rotate(rr(0, 3)); g.fillRect(0, 0, rr(8, 30), rr(4, 10)); g.restore(); }
    // burnt crumbs
    g.fillStyle = "#2b1d12";
    for (let i = 0; i < 40; i++) { g.globalAlpha = rr(0.4, 0.9); g.fillRect(rr(30, 480), rr(30, 480), rr(2, 7), rr(2, 6)); }
    g.globalAlpha = 1;
    edgeGrime(w, h, 0.7, "50,36,20");
  });

  // ---------- lid underside ----------
  region("lidIn", (w, h) => {
    g.fillStyle = "#c2a878"; g.fillRect(0, 0, w, h);
    speck(w, h, 5000, ["#9a8058", "#dec7a0", "#a88c60"], 2.2);
    // cheese pulled onto the lid
    for (let i = 0; i < 7; i++) {
      const x = rr(120, 400), y = rr(120, 400);
      g.fillStyle = "rgba(214,184,100,0.85)";
      g.beginPath(); g.ellipse(x, y, rr(18, 46), rr(8, 22), rr(0, 3), 0, 7); g.fill();
      g.fillStyle = "rgba(240,215,140,0.5)";
      g.beginPath(); g.ellipse(x - 4, y - 3, 10, 5, 0.3, 0, 7); g.fill();
    }
    for (let i = 0; i < 10; i++) blob(rr(60, 450), rr(60, 450), rr(8, 22), "150,50,30", 0.55);
    blob(256, 240, 200, "100,65,22", 0.45);
    blob(340, 120, 80, "80,50,16", 0.4);
    for (let i = 0; i < 30; i++) blob(rr(30, 480), rr(30, 480), rr(5, 18), "70,45,15", rr(0.2, 0.45));
    // mold specks
    for (let i = 0; i < 70; i++) {
      const x = rr(40, 470), y = rr(40, 470);
      blob(x, y, rr(5, 9), "200,210,190", 0.3);
      g.fillStyle = "rgba(95,120,92,0.55)"; g.beginPath(); g.arc(x, y, rr(1.5, 3.5), 0, 7); g.fill();
    }
    // creases (lid is bent)
    g.strokeStyle = "rgba(50,35,20,0.4)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 30); g.lineTo(512, 40); g.stroke();
    g.strokeStyle = "rgba(255,240,210,0.35)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 34); g.lineTo(512, 44); g.stroke();
    g.strokeStyle = "rgba(50,35,20,0.35)"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(300, 512); g.lineTo(240, 330); g.lineTo(280, 200); g.stroke();
    edgeGrime(w, h, 0.6, "55,40,22");
  });

  // ---------- pizza top (moldy) ----------
  region("pizza", (w, h) => {
    g.fillStyle = "#b99250"; g.fillRect(0, 0, w, h);
    speck(w, h, 3500, ["#8c6a30", "#dcc080", "#6e4f22"], 3);
    // sauce patches showing through
    for (let i = 0; i < 12; i++) blob(rr(0, w), rr(0, h), rr(25, 55), "135,48,28", 0.55);
    // shrivelled pepperoni
    for (const [x, y] of [[140, 90], [350, 120], [250, 220], [420, 250], [80, 240]]) {
      g.fillStyle = "#6c2a20"; g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill();
      g.fillStyle = "#8a3a2a"; g.beginPath(); g.arc(x - 6, y - 6, 28, 0, 7); g.fill();
      g.strokeStyle = "#3d1812"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 35, 0, 7); g.stroke();
    }
    // burnt spots
    g.fillStyle = "#2a1c10";
    for (let i = 0; i < 25; i++) { g.globalAlpha = rr(0.4, 0.8); g.beginPath(); g.arc(rr(0, w), rr(0, h), rr(3, 9), 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // mold colonies: grey-green fuzz with pale halo
    for (let i = 0; i < 16; i++) {
      const x = rr(0, w), y = rr(0, h), r = rr(14, 40);
      blob(x, y, r * 1.5, "225,230,215", 0.5);
      blob(x, y, r, "110,140,105", 0.75);
      for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(60,80,60,0.8)"; g.beginPath(); g.arc(x + rr(-r, r) * 0.6, y + rr(-r, r) * 0.6, rr(1.5, 4), 0, 7); g.fill(); }
    }
    // dust
    speck(w, h, 1200, ["#e8e2d0"], 2);
  });

  region("crust", (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#9a6a30"); gr.addColorStop(0.5, "#c08c48"); gr.addColorStop(1, "#8a5a28");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    speck(w, h, 1800, ["#5e3a18", "#e0b878", "#f0e0c0"], 2.5);
    for (let i = 0; i < 6; i++) blob(rr(0, w), rr(0, h), rr(8, 16), "120,140,110", 0.6);
  });

  region("kraft", (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#cdb88e"); gr.addColorStop(1, "#a98c5e");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    speck(w, h, 2500, ["#8a6f45", "#e6d4ac", "#a08254"], 2);
    for (let i = 0; i < 14; i++) blob(rr(0, w), rr(0, h), rr(8, 22), "70,45,15", 0.4);
    // faded printed stripe
    g.fillStyle = "rgba(168,51,42,0.35)"; g.fillRect(0, 26, w, 5);
    g.fillStyle = "rgba(40,30,20,0.18)"; g.fillRect(0, h - 8, w, 8);
  });

  region("edge", (w, h) => {
    g.fillStyle = "#8c7048"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#b99d6b"; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
    g.strokeStyle = "#d3b987"; g.lineWidth = 6; g.beginPath();
    for (let x = 0; x <= w; x += 4) { const y = h / 2 + Math.sin(x * 0.5) * 14; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    speck(w, h, 800, ["#5a4428", "#e0cc9c"], 2);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- mesh builder: unshared vertices, flat normals ----------
class Mesh {
  constructor() { this.p = []; this.uv = []; this.i = []; }
  uvOf(name, u, v, rng) {
    const r = R[name];
    if (rng) { u = rng[0] + u * (rng[2] - rng[0]); v = rng[1] + v * (rng[3] - rng[1]); }
    return [(r[0] + u * r[2]) / TEX, 1 - (r[1] + (1 - v) * r[3]) / TEX];
  }
  // a,b,c,d counter-clockwise from outside; uv (0,0),(1,0),(1,1),(0,1)
  quad(a, b, c, d, name, rng) {
    const n = this.p.length / 3;
    for (const [pt, uv] of [[a, [0, 0]], [b, [1, 0]], [c, [1, 1]], [d, [0, 1]]]) {
      this.p.push(pt[0], pt[1], pt[2]);
      this.uv.push(...this.uvOf(name, uv[0], uv[1], rng));
    }
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  tri(a, b, c, name, uvs) {
    const n = this.p.length / 3;
    [a, b, c].forEach((pt, k) => {
      this.p.push(pt[0], pt[1], pt[2]);
      this.uv.push(...this.uvOf(name, uvs[k][0], uvs[k][1]));
    });
    this.i.push(n, n + 1, n + 2);
  }
  // c: 8 corners (0-3 bottom, 4-7 top; -x-z, +x-z, +x+z, -x+z)
  prism(c, f) {
    if (f.top) this.quad(c[7], c[6], c[5], c[4], f.top[0], f.top[1]);
    if (f.bot) this.quad(c[0], c[1], c[2], c[3], f.bot[0], f.bot[1]);
    if (f.front) this.quad(c[3], c[2], c[6], c[7], f.front[0], f.front[1]);
    if (f.back) this.quad(c[1], c[0], c[4], c[5], f.back[0], f.back[1]);
    if (f.right) this.quad(c[2], c[1], c[5], c[6], f.right[0], f.right[1]);
    if (f.left) this.quad(c[0], c[3], c[7], c[4], f.left[0], f.left[1]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

export default function make() {
  const rnd = mulberry32(5);
  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(), roughness: 0.92, metalness: 0,
  });
  const root = new THREE.Group();
  root.name = "pizza-box";

  // ================= tray =================
  const tray = new Mesh();
  const HALF = 0.2, H = 0.04, T = 0.003, FT = 0.004;
  // floor
  tray.prism(
    [[-HALF, 0, -HALF], [HALF, 0, -HALF], [HALF, 0, HALF], [-HALF, 0, HALF],
     [-HALF, FT, -HALF], [HALF, FT, -HALF], [HALF, FT, HALF], [-HALF, FT, HALF]],
    { top: ["floor"], bot: ["kraft", [0, 0, 1, 1]], front: ["edge"], back: ["edge"], left: ["edge"], right: ["edge"] }
  );
  // walls: lean (outward at the top) varies along the length; the right wall is dented.
  const segs = 4;
  const wallRange = (k) => { const a = rnd() * 0.5; return [a, 0, a + 0.5, 1]; };
  function wallX(s, leans) { // wall running along x at z = s*HALF
    const len = 2 * HALF, step = len / segs;
    for (let k = 0; k < segs; k++) {
      const a0 = -HALF + k * step, a1 = a0 + step;
      const l0 = leans[k], l1 = leans[k + 1];
      const zo = s * HALF, zi = s * (HALF - T);
      const zlo = Math.min(zo, zi), zhi = Math.max(zo, zi);
      const c = [
        [a0, 0, zlo], [a1, 0, zlo], [a1, 0, zhi], [a0, 0, zhi],
        [a0, H, zlo + s * l0], [a1, H, zlo + s * l1], [a1, H, zhi + s * l1], [a0, H, zhi + s * l0],
      ];
      const rg = wallRange();
      const f = { top: ["edge"] };
      if (s > 0) { f.front = ["kraft", rg]; f.back = ["floor", [0, 0, 0.3, 0.1]]; }
      else { f.back = ["kraft", rg]; f.front = ["floor", [0, 0, 0.3, 0.1]]; }
      tray.prism(c, f);
    }
  }
  function wallZ(s, leans) { // wall running along z at x = s*HALF
    const lo = -HALF + T, hi = HALF - T, step = (hi - lo) / segs;
    for (let k = 0; k < segs; k++) {
      const a0 = lo + k * step, a1 = a0 + step;
      const l0 = leans[k], l1 = leans[k + 1];
      const xo = s * HALF, xi = s * (HALF - T);
      const xlo = Math.min(xo, xi), xhi = Math.max(xo, xi);
      const c = [
        [xlo, 0, a0], [xhi, 0, a0], [xhi, 0, a1], [xlo, 0, a1],
        [xlo + s * l0, H, a0], [xhi + s * l0, H, a0], [xhi + s * l1, H, a1], [xlo + s * l1, H, a1],
      ];
      const rg = wallRange();
      const f = { top: ["edge"] };
      if (s > 0) { f.right = ["kraft", rg]; f.left = ["floor", [0, 0, 0.3, 0.1]]; }
      else { f.left = ["kraft", rg]; f.right = ["floor", [0, 0, 0.3, 0.1]]; }
      tray.prism(c, f);
    }
  }
  wallX(1, [0.002, 0.007, 0.004, 0.009, 0.002]);   // front, bowed out
  wallX(-1, [0.002, 0.004, 0.008, 0.004, 0.002]);  // back
  wallZ(-1, [0.002, 0.006, 0.003, 0.007, 0.002]);  // left
  wallZ(1, [0.002, -0.004, -0.016, -0.006, 0.002]); // right, stomped inward
  root.add(new THREE.Mesh(tray.geometry(), mat));

  // ================= leftover slice =================
  const sl = new Mesh();
  const apexY = 0.0075, baseY = 0.011, botY = 0.0043;
  const A = [0, 0, 0], B = [-0.078, 0, 0.2], C = [0.078, 0, 0.2];
  const At = [A[0], apexY, A[2]], Bt = [B[0], baseY, B[2]], Ct = [C[0], baseY, C[2]];
  const Ab = [A[0], botY, A[2] + 0.004], Bb = [B[0], botY, B[2]], Cb = [C[0], botY, C[2]];
  // top, facing up (counter-clockwise seen from above)
  sl.tri(At, Bt, Ct, "pizza", [[0.5, 0], [0, 1], [1, 1]]);
  sl.tri(Ab, Cb, Bb, "crust", [[0, 0], [1, 0], [0, 1]]);
  // sides (cut faces)
  sl.quad(Ab, At, Bt, Bb, "crust", [0, 0, 1, 1]);
  sl.quad(Cb, Ab, At, Ct, "crust", [0, 0, 1, 1]);
  // crust roll along the base (8 sides), tapered at the ends
  {
    const rings = [[-0.088, 0.005], [-0.074, 0.0115], [0.074, 0.0125], [0.09, 0.005]];
    const sides = 8, cy = botY + 0.0095, cz = 0.208;
    const ring = (x, r, k) => {
      const out = [];
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2 + 0.3;
        const wob = 1 + 0.08 * Math.sin(s * 2.1 + k);
        out.push([x, cy + Math.sin(a) * r * wob * 0.95, cz + Math.cos(a) * r * wob]);
      }
      return out;
    };
    const rs = rings.map((q, k) => ring(q[0], q[1], k));
    for (let k = 0; k < rs.length - 1; k++) {
      for (let s = 0; s < sides; s++) {
        const s2 = (s + 1) % sides;
        const u0 = k / 3, u1 = (k + 1) / 3;
        sl.quad(rs[k][s], rs[k + 1][s], rs[k + 1][s2], rs[k][s2], "crust", [u0, s / sides, u1, (s + 1) / sides]);
      }
    }
    for (const [k, dir] of [[0, -1], [rs.length - 1, 1]]) {
      const cx = rings[k][0] + dir * 0.002;
      for (let s = 0; s < sides; s++) {
        const s2 = (s + 1) % sides;
        const a = rs[k][s], b = rs[k][s2];
        if (dir < 0) sl.tri([cx, cy, cz], b, a, "crust", [[0.5, 0.5], [0, 0], [1, 0]]);
        else sl.tri([cx, cy, cz], a, b, "crust", [[0.5, 0.5], [0, 0], [1, 0]]);
      }
    }
  }
  const slice = new THREE.Mesh(sl.geometry(), mat);
  slice.position.set(0.05, 0, 0.1);
  slice.rotation.y = Math.PI + 0.45;
  slice.rotation.z = 0.02;
  root.add(slice);

  // ================= lid =================
  const lid = new Mesh();
  const LW = 0.203, LD = 0.40, LT = 0.003, DROP = 0.036;
  const N = 8, M = 8;
  const curlK = 0.26;
  // panel surface height in the lid's own frame (+y = outer side)
  const lidY = (x, z) => curlK * z * z + 0.012 * (x / LW) * (z / LD) - 0.007 * Math.sin((z / LD) * Math.PI) * (1 - (x / LW) ** 2);
  const gx = (i) => -LW + (2 * LW * i) / N;
  const gz = (j) => (LD * j) / M;
  // vertex grid with jittered torn boundary
  const V = [];
  for (let i = 0; i <= N; i++) {
    V[i] = [];
    for (let j = 0; j <= M; j++) V[i][j] = [gx(i), gz(j)];
  }
  const tear = { "6,8": [-0.004, -0.012], "6,7": [0.012, -0.018], "7,7": [-0.006, -0.012], "7,6": [-0.014, 0.01], "8,6": [-0.012, 0.0], "7,8": [0, 0], "8,7": [0, 0] };
  for (const key in tear) {
    const [i, j] = key.split(",").map(Number);
    V[i][j] = [V[i][j][0] + tear[key][0], V[i][j][1] + tear[key][1]];
  }
  const gone = (i, j) => (i >= 6 && j >= 7) || (i === 7 && j === 6);
  const P = (i, j, off) => { const [x, z] = V[i][j]; return [x, lidY(x, z) + off, z]; };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      if (gone(i, j)) continue;
      // outer face (+y), text upright when closed: u along +x, v toward -z (hinge)
      lid.quad(P(i, j + 1, 0), P(i + 1, j + 1, 0), P(i + 1, j, 0), P(i, j, 0), "print",
        [(N - i) / N, (j + 1) / M, (N - i - 1) / N, j / M]);
      // underside (-y)
      lid.quad(P(i, j, -LT), P(i + 1, j, -LT), P(i + 1, j + 1, -LT), P(i, j + 1, -LT), "lidIn",
        [i / N, j / M, (i + 1) / N, (j + 1) / M]);
      // exposed cut edges around the torn notch and the free edges are thin; add edge strips at the tear
    }
  }
  // torn edge strips
  const stripEdge = (a, b) => lid.quad(a.slice(), b.slice(), [b[0], b[1] - LT, b[2]], [a[0], a[1] - LT, a[2]], "edge", [0, 0, 1, 1]);
  const tearPath = [[6, 8], [6, 7], [7, 7], [7, 6], [8, 6]];
  for (let k = 0; k < tearPath.length - 1; k++) {
    const a = P(tearPath[k][0], tearPath[k][1], 0), b = P(tearPath[k + 1][0], tearPath[k + 1][1], 0);
    // outward normal of the remaining sheet points into the notch (+x/+z); winding chosen to face it
    lid.quad(b, a, [a[0], a[1] - LT, a[2]], [b[0], b[1] - LT, b[2]], "edge", [0, 0, 1, 1]);
  }
  // side walls (x = +-LW) hanging down from the panel; right wall stops at the tear
  function lidSide(s, jEnd) {
    for (let j = 0; j < jEnd; j++) {
      const z0 = gz(j), z1 = gz(j + 1);
      const xo = s * LW, xi = s * (LW - LT);
      const xlo = Math.min(xo, xi), xhi = Math.max(xo, xi);
      const y = (x, z) => lidY(x, z);
      const c = [
        [xlo, y(xlo, z0) - DROP, z0], [xhi, y(xhi, z0) - DROP, z0], [xhi, y(xhi, z1) - DROP, z1], [xlo, y(xlo, z1) - DROP, z1],
        [xlo, y(xlo, z0), z0], [xhi, y(xhi, z0), z0], [xhi, y(xhi, z1), z1], [xlo, y(xlo, z1), z1],
      ];
      const f = { bot: ["edge"] };
      const rg = [(j % 4) / 4, 0, (j % 4) / 4 + 0.25, 1];
      if (s > 0) { f.right = ["kraft", rg]; f.left = ["lidIn", [0, 0, 0.4, 0.1]]; }
      else { f.left = ["kraft", rg]; f.right = ["lidIn", [0, 0, 0.4, 0.1]]; }
      lid.prism(c, f);
    }
  }
  lidSide(-1, M);
  lidSide(1, 6);
  // front wall (z = LD) up to the tear
  for (let i = 0; i < 6; i++) {
    const x0 = gx(i), x1 = gx(i + 1);
    const zo = LD, zi = LD - LT;
    const y = (x, z) => lidY(x, z);
    const c = [
      [x0, y(x0, zi) - DROP, zi], [x1, y(x1, zi) - DROP, zi], [x1, y(x1, zo) - DROP, zo], [x0, y(x0, zo) - DROP, zo],
      [x0, y(x0, zi), zi], [x1, y(x1, zi), zi], [x1, y(x1, zo), zo], [x0, y(x0, zo), zo],
    ];
    lid.prism(c, { bot: ["edge"], front: ["kraft", [(i % 3) / 3, 0, (i % 3) / 3 + 0.33, 1]], back: ["lidIn", [0, 0, 0.4, 0.1]] });
  }
  // hinge fold: a short strip that turns the lid into the tray's back wall
  {
    // thin hinge crease strip
    lid.quad([-LW, 0, 0], [LW, 0, 0], [LW, -0.012, 0.0], [-LW, -0.012, 0.0], "kraft", [0, 0, 1, 1]);
    lid.quad([-LW, -LT, 0], [-LW, -0.012, 0.0], [LW, -0.012, 0.0], [LW, -LT, 0], "lidIn", [0, 0, 1, 0.2]);
  }

  const lidMesh = new THREE.Mesh(lid.geometry(), mat);
  const hinge = new THREE.Group();
  hinge.position.set(0.0, H - 0.001, -HALF + 0.001);
  hinge.rotation.set(-1.72, 0.03, 0.045);
  hinge.add(lidMesh);
  root.add(hinge);

  return root;
}
