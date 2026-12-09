import * as THREE from "three";

// Rice cooker, found as junk: lid open 60 degrees on its back hinge, inner pot gone, one dented side.
const SEGS = 12;
const TAU = Math.PI * 2;

// ---- texture atlas layout (512 x 512) ----
const REG = {
  body: [0, 0, 512, 128],      // outer drum band, front centred
  lip: [0, 128, 512, 16],      // rim of the drum
  wall: [0, 144, 512, 64],     // inside wall, pot gone
  lid: [0, 208, 256, 256],     // lid top, planar, span 0.27 m
  liner: [256, 208, 128, 128], // lid underside, planar, span 0.27 m
  floor: [384, 208, 128, 128], // heater floor, planar, span 0.22 m
  handle: [260, 340, 24, 24],
  hinge: [290, 340, 24, 24],
  latch: [320, 340, 24, 24],
  cord: [350, 340, 24, 24],
};
function U(reg, u, v) {
  const [x, y, w, h] = reg;
  return [(x + 1 + u * (w - 2)) / 512, 1 - (y + 1 + (1 - v) * (h - 2)) / 512];
}
function rng(seed) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function makeTexture() {
  const mk = typeof document !== "undefined"
    ? () => { const c = document.createElement("canvas"); c.width = c.height = 512; return c; }
    : () => new OffscreenCanvas(512, 512);
  const cv = mk();
  const g = cv.getContext("2d");
  const rand = rng(7);
  g.fillStyle = "#3a3a3a"; g.fillRect(0, 0, 512, 512);

  const speckle = (x, y, w, h, n, cols, rmax = 2) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rand() * cols.length) | 0];
      g.globalAlpha = 0.35 + rand() * 0.3;
      const r = 0.5 + rand() * rmax * 0.6;
      g.fillRect(x + rand() * w, y + rand() * h, r, r);
    }
    g.globalAlpha = 1;
  };
  const streaks = (x, y, w, h, n, col, len) => {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) g.fillRect(x + rand() * w, y + rand() * (h * 0.5), 1 + rand() * 2, len * (0.3 + rand()));
  };

  // --- body band (v: bottom of profile at the bottom of the region) ---
  let [bx, by, bw, bh] = REG.body;
  let gr = g.createLinearGradient(0, by, 0, by + bh);
  gr.addColorStop(0, "#cfc7a8"); gr.addColorStop(1, "#b9b08e");
  g.fillStyle = gr; g.fillRect(bx, by, bw, bh);
  // dark foot (lowest 22%) and top seam
  g.fillStyle = "#4a4640"; g.fillRect(bx, by + bh * 0.78, bw, bh * 0.22);
  g.fillStyle = "#2f2d2a"; g.fillRect(bx, by + bh * 0.78, bw, 3);
  g.fillStyle = "#6b6657"; g.fillRect(bx, by, bw, 5);
  g.fillStyle = "#26231f"; g.fillRect(bx, by + 5, bw, 2);
  // accent stripe
  g.fillStyle = "#5c8580"; g.fillRect(bx, by + 18, bw, 9);
  g.fillStyle = "#44645f"; g.fillRect(bx, by + 27, bw, 2);
  // front panel: lever slot, lamps, invented words
  g.fillStyle = "#34322e"; g.fillRect(206, by + 44, 100, 36);
  g.fillStyle = "#59564f"; g.fillRect(208, by + 46, 96, 32);
  g.fillStyle = "#1f1e1c"; g.fillRect(214, by + 56, 44, 12);
  g.fillStyle = "#b8452f"; g.beginPath(); g.arc(280, by + 56, 5, 0, TAU); g.fill();
  g.fillStyle = "#4f6f4a"; g.beginPath(); g.arc(280, by + 70, 5, 0, TAU); g.fill();
  g.fillStyle = "#e8e2c8"; g.font = "bold 10px sans-serif"; g.textAlign = "left";
  g.fillText("COOK", 216, by + 53);
  g.font = "bold 9px sans-serif"; g.fillText("WARM", 258, by + 77);
  // side print
  g.fillStyle = "#6f6a58"; g.font = "bold 16px sans-serif"; g.textAlign = "center";
  g.fillText("HOMEPOT", 90, by + 62); g.fillText("HOMEPOT", 422, by + 62);
  g.font = "bold 10px sans-serif"; g.fillText("5.5 CUP RICE COOKER", 90, by + 78); g.fillText("5.5 CUP RICE COOKER", 422, by + 78);
  // yellowing and dirt
  g.fillStyle = "rgba(170,130,40,0.22)"; g.fillRect(bx, by, bw, bh * 0.78);
  speckle(bx, by, bw, bh, 450, ["#7d7456", "#a39a78", "#5a5342"], 2);
  streaks(bx, by + 8, bw, bh * 0.75, 40, "rgba(90,70,40,0.35)", 50);
  // dent smudge (front-left, u about 0.33)
  const dg = g.createRadialGradient(171, by + 60, 2, 171, by + 60, 40);
  dg.addColorStop(0, "rgba(60,45,30,0.6)"); dg.addColorStop(1, "rgba(60,45,30,0)");
  g.fillStyle = dg; g.fillRect(120, by + 20, 100, 90);
  g.strokeStyle = "rgba(40,30,20,0.6)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(155, by + 45); g.lineTo(168, by + 62); g.lineTo(160, by + 80); g.stroke();
  // rust at the foot
  speckle(bx, by + bh * 0.6, bw, bh * 0.4, 180, ["#8a4a22", "#a55a2a", "#5d3418"], 3);

  // --- lip ---
  g.fillStyle = "#b3aa88"; g.fillRect(...REG.lip);
  speckle(...REG.lip, 120, ["#6a6247", "#d0c7a4"], 1.5);

  // --- inner wall (top of region = rim) ---
  const [wx, wy, ww, wh] = REG.wall;
  gr = g.createLinearGradient(0, wy, 0, wy + wh);
  gr.addColorStop(0, "#8f908a"); gr.addColorStop(1, "#4b4a44");
  g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
  speckle(wx, wy, ww, wh, 300, ["#6c5230", "#3a2c1a", "#a8a39a"], 2);
  streaks(wx, wy, ww, wh, 50, "rgba(95,65,30,0.45)", 40);
  g.fillStyle = "rgba(20,15,10,0.55)"; g.fillRect(wx, wy + wh * 0.78, ww, wh * 0.22);

  // --- lid top, planar, span 0.27 m over 256 px ---
  const [lx, ly, lw, lh] = REG.lid;
  const P = (reg, span, x, z) => [reg[0] + (0.5 + x / span) * reg[2], reg[1] + (0.5 - z / span) * reg[3]];
  g.fillStyle = "#d1c9aa"; g.fillRect(lx, ly, lw, lh);
  speckle(lx, ly, lw, lh, 500, ["#8d8461", "#b3aa86", "#e0d9bd"], 2);
  let [cx, cy] = P(REG.lid, 0.27, 0, 0);
  const ring = (r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r / 0.27 * lw, 0, TAU); g.stroke(); };
  ring(0.128, "#6e6959", 5);
  ring(0.112, "#5c8580", 7);
  ring(0.098, "#bdb494", 2);
  // steam vent (back of lid)
  const [vx, vy] = P(REG.lid, 0.27, 0, -0.05);
  g.fillStyle = "#6d6a5e"; g.beginPath(); g.arc(vx, vy, 20, 0, TAU); g.fill();
  g.fillStyle = "#26231f"; g.beginPath(); g.arc(vx, vy, 12, 0, TAU); g.fill();
  g.fillStyle = "rgba(150,110,40,0.28)"; g.beginPath(); g.arc(cx + 24, cy - 40, 70, 0, TAU); g.fill();
  // grime and rust at rim
  g.strokeStyle = "rgba(120,60,25,0.6)"; g.lineWidth = 6; g.setLineDash([14, 40, 6, 70]);
  g.beginPath(); g.arc(cx, cy, 0.135 / 0.27 * lw, 0.2, 2.6); g.stroke(); g.setLineDash([]);
  speckle(lx, ly, lw, lh, 120, ["#6e4624", "#3a3a36"], 3);

  // --- liner (underside of the lid) ---
  const [ix, iy, iw, ih] = REG.liner;
  g.fillStyle = "#a7a8a2"; g.fillRect(ix, iy, iw, ih);
  [cx, cy] = P(REG.liner, 0.27, 0, 0);
  g.fillStyle = "#74756f"; g.beginPath(); g.arc(cx, cy, 0.124 / 0.27 * iw, 0, TAU); g.fill();
  g.fillStyle = "#8d8e88"; g.beginPath(); g.arc(cx, cy, 0.1 / 0.27 * iw, 0, TAU); g.fill();
  const [lvx, lvy] = P(REG.liner, 0.27, 0, -0.05);
  g.fillStyle = "#1f1d1a"; g.beginPath(); g.arc(lvx, lvy, 6, 0, TAU); g.fill();
  speckle(ix, iy, iw, ih, 120, ["#5d4326", "#47341d", "#b9b8b0"], 2);
  g.fillStyle = "rgba(100,65,25,0.4)"; g.beginPath(); g.arc(cx + 14, cy + 10, 26, 0, TAU); g.fill();

  // --- floor and heater plate (planar span 0.22) ---
  const [fx, fy, fw, fh] = REG.floor;
  g.fillStyle = "#3d3a35"; g.fillRect(fx, fy, fw, fh);
  [cx, cy] = P(REG.floor, 0.22, 0, 0);
  g.fillStyle = "#2a2723"; g.beginPath(); g.arc(cx, cy, 0.105 / 0.22 * fw, 0, TAU); g.fill();
  g.fillStyle = "#6b3b1c"; g.beginPath(); g.arc(cx, cy, 0.07 / 0.22 * fw, 0, TAU); g.fill();
  g.fillStyle = "#a9aaa4"; g.beginPath(); g.arc(cx, cy, 0.05 / 0.22 * fw, 0, TAU); g.fill();
  g.fillStyle = "#c9cac4"; g.beginPath(); g.arc(cx - 4, cy - 4, 0.02 / 0.22 * fw, 0, TAU); g.fill();
  speckle(fx, fy, fw, fh, 90, ["#7a4f24", "#1d1b18"], 2);

  // --- swatches ---
  const sw = (reg, col) => { g.fillStyle = col; g.fillRect(...reg); };
  sw(REG.handle, "#3c3b38"); sw(REG.hinge, "#8f8a76"); sw(REG.latch, "#5a5851"); sw(REG.cord, "#1b1a19");

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- tiny mesh builder ----
class B {
  constructor() { this.p = []; this.uv = []; this.i = []; }
  v(x, y, z, uv) { this.p.push(x, y, z); this.uv.push(uv[0], uv[1]); return this.p.length / 3 - 1; }
  tri(a, b, c) {
    const P = this.p;
    const same = (m, n) => P[m * 3] === P[n * 3] && P[m * 3 + 1] === P[n * 3 + 1] && P[m * 3 + 2] === P[n * 3 + 2];
    if (same(a, b) || same(b, c) || same(a, c)) return;
    this.i.push(a, b, c);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

// Surface of revolution, each profile segment with its own vertices (crisp along the profile, smooth around).
// prof: [[r, y], ...] traversed so that (dy, -dr) is the outward normal.
function lathe(b, prof, uvf, adj) {
  const len = [0];
  for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const tot = len[len.length - 1];
  const pt = (i, k) => {
    let r = prof[i][0], y = prof[i][1];
    if (adj) { const d = adj(i, ((k % SEGS) + SEGS) % SEGS); r += d[0]; y += d[1]; }
    const th = -Math.PI + (k * TAU) / SEGS;
    return [r * Math.sin(th), y, r * Math.cos(th), uvf(k / SEGS, len[i] / tot, r, th, y)];
  };
  for (let i = 0; i < prof.length - 1; i++) {
    for (let k = 0; k < SEGS; k++) {
      const q = (ii, kk) => { const a = pt(ii, kk); return b.v(a[0], a[1], a[2], a[3]); };
      const p00 = q(i, k), p10 = q(i, k + 1), p11 = q(i + 1, k + 1), p01 = q(i + 1, k);
      b.tri(p00, p10, p11); b.tri(p00, p11, p01);
    }
  }
}

function box(b, cx, cy, cz, sx, sy, sz, reg) {
  const uv = U(reg, 0.5, 0.5);
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
  const face = (a, bb, c, d) => {
    const ia = b.v(...a, uv), ib = b.v(...bb, uv), ic = b.v(...c, uv), id = b.v(...d, uv);
    b.tri(ia, ib, ic); b.tri(ia, ic, id);
  };
  face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); // +z
  face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); // -z
  face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); // +x
  face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); // -x
  face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); // +y
  face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); // -y
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.05 });
  const root = new THREE.Group();

  // ---- body ----
  const bb = new B();
  const SEAM_Y = 0.15;
  const outer = [[0.10, 0], [0.125, 0.025], [0.132, 0.10], [0.128, SEAM_Y]];
  // dented side, front left
  const dent = (i, k) => {
    if (i === 2) { if (k === 4) return [-0.02, -0.01]; if (k === 5) return [-0.012, -0.004]; if (k === 3) return [-0.008, 0]; }
    if (i === 3 && k === 4) return [-0.006, -0.002];
    if (i === 1 && k === 4) return [-0.005, 0];
    return [0, 0];
  };
  const bandUV = (reg) => (u, t) => U(reg, u, t);
  lathe(bb, outer, (u, t) => U(REG.body, u, t), dent);
  // lip: flat ring on top, then down the inside wall, across the floor, up the heater plate
  lathe(bb, [[0.128, SEAM_Y], [0.112, SEAM_Y]], (u, t) => U(REG.lip, u, t));
  lathe(bb, [[0.112, SEAM_Y], [0.105, 0.07]], (u, t) => U(REG.wall, u, 1 - t));
  const flo = (r, th, y) => U(REG.floor, 0.5 + (r * Math.sin(th)) / 0.22, 0.5 + (r * Math.cos(th)) / 0.22);
  lathe(bb, [[0.105, 0.07], [0.05, 0.07], [0, 0.08]], (u, t, r, th) => flo(r, th));
  // hinge bump at the back, in the seam; latch button at the front, in the seam; cut-short cord
  box(bb, 0, SEAM_Y, -0.14, 0.05, 0.026, 0.026, REG.hinge);
  box(bb, 0, 0.138, 0.132, 0.034, 0.022, 0.014, REG.latch);
  box(bb, 0, 0.032, -0.18, 0.016, 0.016, 0.11, REG.cord);
  const body = new THREE.Mesh(bb.geo(), mat);
  root.add(body);

  // ---- lid on its back hinge, open 60 degrees ----
  const pivot = new THREE.Group();
  pivot.position.set(0, SEAM_Y, -0.132);
  pivot.rotation.x = -Math.PI / 3;
  const lb = new B();
  const lidP = [[0.132, 0], [0.118, 0.04], [0.06, 0.07], [0, 0.078]];
  const plan = (reg, span) => (u, t, r, th) => U(reg, 0.5 + (r * Math.sin(th)) / span, 0.5 + (r * Math.cos(th)) / span);
  lathe(lb, lidP.slice(0, 2), (u, t) => U(REG.body, u, 0.9 - 0.25 * t)); // rim continues the body's band
  lathe(lb, lidP.slice(1), plan(REG.lid, 0.27));
  lathe(lb, [[0, 0], [0.128, 0]], plan(REG.liner, 0.27)); // underside, faces down
  box(lb, 0, 0.08, 0, 0.12, 0.016, 0.024, REG.handle);    // carry handle folded flat on the lid
  const lid = new THREE.Mesh(lb.geo(), mat);
  lid.position.set(0, 0, 0.132);
  pivot.add(lid);
  root.add(pivot);

  return root;
}
