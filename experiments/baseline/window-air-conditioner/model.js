import * as THREE from "three";

// Window air conditioner, built lean. Metres, Y up, front +Z.
const MM = 0.001;
const FW = 235, FH = 320;                 // front half width, height (mm)
const ZB = 145, ZM = 192, ZF = 200;       // front: back, bevel start, face
const RC = 22, BV = 8;                    // corner radius, front edge bevel
const OX = 200, OY0 = 224, OY1 = 290, ZR = 158;  // outlet opening and its back
const CW = 228, CH = 312, CH_C = 6, ZK = -200;   // cabinet half width, height, chamfer, back
const DS = 1;                             // side of the bent corner (+1 right, -1 left)

let rs = 7;
const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function dab(g, x, y, r, col, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.55, rgba(col, a * 0.7)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
// plain paint: slow soft unevenness and a very fine grain
function plain(g, x, y, w, h, col) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = rgba(col, 1); g.fillRect(x, y, w, h);
  const n = Math.ceil((w * h) / 5000);
  for (let i = 0; i < n; i++) {
    const d = rnd() < 0.55 ? -22 : 16;
    dab(g, x + rnd() * w, y + rnd() * h, rr(30, 90), [col[0] + d, col[1] + d, col[2] + d * 1.2], rr(0.08, 0.2));
  }
  g.restore();
}
function grain(g, W, H) {
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
}
function clipped(g, x, y, w, h, f) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); }

// a clump of mould or dust: many small faint dabs, thick in the middle
function clump(g, x, y, rx, ry, n, col, a) {
  for (let i = 0; i < 12; i++) dab(g, x + rr(-0.6, 0.6) * rx, y + rr(-0.5, 0.5) * ry, Math.min(rx, ry) * rr(0.6, 1.3), col, a * 0.3);
  for (let i = 0; i < n * 2; i++) {
    const t = rnd() * 6.283, d = Math.pow(rnd(), 0.9);
    dab(g, x + Math.cos(t) * rx * d, y + Math.sin(t) * ry * d, rr(2, 8), col, a * rr(0.2, 0.6));
  }
}

// mould settled in a corner: thick at (x, y), thinning raggedly towards dx, dy
function settle(g, x, y, dx, dy, n, col, a) {
  for (let i = 0; i < n; i++) {
    const u = -Math.log(1 - rnd() * 0.95) / 3, v = -Math.log(1 - rnd() * 0.95) / 3;
    dab(g, x + u * dx + rr(-3, 3), y + v * dy * (1 - 0.6 * u) + rr(-3, 3), rr(3, 14) * (1 - 0.4 * u), col, a * rr(0.3, 1) * (1 - 0.5 * u));
  }
}

const RUST = [104, 66, 40], RUSTD = [70, 45, 30], RUSTL = [132, 90, 52], MOULD = [22, 25, 18], DUST = [96, 86, 68];

// ragged rust along the line a-b, spreading `wd` px; drips run down
function rustLine(g, ax, ay, bx, by, wd, drips, dripLen) {
  const len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len * 1.4);
  let amp = 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n; amp = Math.max(0.35, Math.min(1.7, amp + rr(-0.13, 0.13)));
    const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, w = wd * amp;
    for (let k = 0; k < 3; k++) dab(g, x + rr(-w, w) * 0.7, y + rr(-w, w) * 0.7, rr(2.5, 7), rnd() < 0.55 ? RUST : RUSTD, rr(0.3, 0.6));
    if (rnd() < 0.5) dab(g, x + rr(-w, w) * 1.3, y + rr(-w, w) * 1.3, rr(4, 12), RUSTL, rr(0.12, 0.3));
    dab(g, x, y, w * 0.8, RUSTD, 0.3);
  }
  for (let i = 0; i < drips; i++) {
    let x = ax + (bx - ax) * rnd(), y = ay + (by - ay) * rnd();
    const L = rr(0.35, 1) * dripLen, r = rr(2, 5);
    for (let s = 0; s < L; s += 1.5) { x += rr(-0.35, 0.35); dab(g, x, y + s, r * (1 - 0.5 * s / L), RUST, 0.28 * (1 - s / L) + 0.03); }
  }
}

function plasticTex() {
  const W = 1024, H = 1024; const [c, g] = canvas(W, H);
  const CREAM = [187, 172, 132];
  plain(g, 0, 0, W, H, CREAM);
  const k = 1.6, X = (x) => (x + FW) * k, Y = (y) => (FH - y) * k;
  const box = (x0, y0, x1, y1, col, a = 1) => { g.fillStyle = rgba(col, a); g.fillRect(X(x0), Y(y1), (x1 - x0) * k, (y1 - y0) * k); };
  // groove with a soft light and dark edge
  const groove = (x0, y0, x1, y1) => {
    box(x0, y1, x1, y1 + 2.4, [112, 101, 76], 0.75); box(x0, y0 - 2.4, x1, y0, [228, 218, 186], 0.8);
    box(x0 - 2, y0, x0, y1, [120, 108, 82], 0.6); box(x1, y0, x1 + 2, y1, [224, 214, 182], 0.7);
  };
  for (const [x, y, r, a] of [[-210, 300, 190, 0.3], [200, 20, 170, 0.28], [120, 310, 140, 0.2], [-130, 8, 150, 0.18]]) dab(g, X(x), Y(y), r, [158, 124, 62], a);
  // intake grille
  groove(-214, 30, 84, 200); box(-214, 30, 84, 200, [150, 138, 106], 0.5);
  for (let y = 40; y < 190; y += 14) {
    box(-206, y, 76, y + 7, [52, 47, 36]); box(-206, y + 5, 76, y + 7, [28, 25, 20]);
    box(-206, y - 3, 76, y, [222, 212, 176], 0.9); box(-206, y + 7, 76, y + 9, [120, 108, 80], 0.8);
  }
  for (const x of [-112, -17]) { box(x - 3, 37, x + 3, 193, [168, 155, 120]); box(x - 3, 37, x - 1.5, 193, [216, 205, 170]); }
  // control panel
  groove(102, 52, 212, 200); box(102, 52, 212, 200, [160, 148, 116], 0.45);
  g.fillStyle = "#3b362a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 17px Arial, sans-serif";
  g.fillText("FAN", X(157), Y(189)); g.fillText("COOL", X(157), Y(122));
  g.font = "bold 12px Arial, sans-serif";
  for (const [cy, labs] of [[158, ["OFF", "HI"]], [90, ["1", "7"]]]) {
    [-1, 1].forEach((s, i) => g.fillText(labs[i], X(157 + s * 36), Y(cy + 14)));
    for (let a = -140; a <= 140; a += 35) {
      const t = (a * Math.PI) / 180; g.strokeStyle = "#453f30"; g.lineWidth = 2; g.beginPath();
      g.moveTo(X(157 + Math.sin(t) * 21), Y(cy + Math.cos(t) * 21)); g.lineTo(X(157 + Math.sin(t) * 25), Y(cy + Math.cos(t) * 25)); g.stroke();
    }
    dab(g, X(159), Y(cy - 4), 40, [60, 52, 36], 0.45);
  }
  // cord grommet
  dab(g, X(192), Y(40), 17, [30, 26, 20], 0.95);
  // outlet lip: mould settled in the two bottom corners, the rest left plain
  settle(g, X(-OX - 2), Y(OY0), 150, -22, 260, MOULD, 0.3);
  settle(g, X(-OX - 2), Y(OY0), -10, 22, 40, MOULD, 0.22);
  settle(g, X(-OX - 2), Y(OY0 - 2), 100, 30, 90, DUST, 0.2);
  settle(g, X(OX + 2), Y(OY0), -105, -18, 170, MOULD, 0.28);
  settle(g, X(OX + 2), Y(OY0), 8, 18, 25, MOULD, 0.2);
  box(-OX - 3, OY0 - 2, OX + 3, OY0, [120, 108, 80], 0.7);
  // edge strips of the front: two rows at y 520 and 610, a soft seam by the cabinet
  for (const y of [520, 610]) { g.fillStyle = "rgba(110,98,72,0.35)"; g.fillRect(0, y + 66, W, 3); g.fillStyle = "rgba(232,222,190,0.35)"; g.fillRect(0, y + 9, W, 3); }
  // outlet back: dark, vanes, mould
  g.fillStyle = "#26241c"; g.fillRect(0, 700, 640, 104);
  for (let x = 30; x < 640; x += 46) { g.fillStyle = "#4a463565"; g.fillRect(x, 700, 7, 104); g.fillStyle = "#6e68503a"; g.fillRect(x, 700, 2, 104); }
  clipped(g, 0, 700, 640, 104, () => {
    for (let i = 0; i < 700; i++) dab(g, rnd() * 640, 700 + rnd() * 104, rr(3, 12), rnd() < 0.6 ? MOULD : DUST, rr(0.1, 0.45));
    dab(g, 70, 750, 110, [6, 6, 4], 0.85); dab(g, 30, 760, 80, [4, 4, 3], 0.9);
  });
  // outlet floor, ceiling and cheeks
  plain(g, 0, 810, 640, 64, [112, 102, 76]); plain(g, 660, 700, 104, 64, [68, 62, 46]);
  clipped(g, 0, 810, 640, 64, () => {
    settle(g, 0, 874, 300, -58, 420, MOULD, 0.5); settle(g, 640, 874, -200, -52, 260, MOULD, 0.45);
    const gr = g.createLinearGradient(0, 810, 0, 874); gr.addColorStop(0, "rgba(15,14,10,0.7)"); gr.addColorStop(0.7, "rgba(15,14,10,0)"); g.fillStyle = gr; g.fillRect(0, 810, 640, 64);
  });
  clipped(g, 660, 700, 104, 64, () => { for (let i = 0; i < 160; i++) dab(g, 660 + rnd() * 104, 700 + rnd() * 64, rr(3, 9), MOULD, rr(0.15, 0.5)); });
  // louvre slats, a strip each: lit front (lower) edge at the bottom, mould settled along it from the ends
  [[0.8, 0.7], [1, 0.9], [1.3, 1.15]].forEach(([left, right], j) => {
    const y0 = 880 + j * 38;
    plain(g, 0, y0, 640, 36, [142, 130, 98]);
    clipped(g, 0, y0, 640, 36, () => {
      g.fillStyle = "rgba(206,194,156,0.8)"; g.fillRect(0, y0 + 30, 640, 6);
      g.fillStyle = "rgba(56,50,36,0.6)"; g.fillRect(0, y0, 640, 9);
      let amp = 1;
      for (let x = 0; x <= 640; x += 2) {
        amp = Math.max(0.15, Math.min(1.6, amp + rr(-0.22, 0.22)));
        const env = Math.min(1, left * Math.exp(-x / 190) + right * Math.exp(-(640 - x) / 130));
        const h = 24 * env * amp;
        for (let i = 0; i < 3; i++) dab(g, x + rr(-5, 5), y0 + 37 - Math.pow(rnd(), 1.4) * h, rr(2, 5) + 6 * env * rnd(), rnd() < 0.75 ? MOULD : DUST, env * rr(0.2, 0.65));
      }
      settle(g, 0, y0 + 36, 110 * left, -30, 90 * left, MOULD, 0.45);
      settle(g, 640, y0 + 36, -80 * right, -28, 70 * right, MOULD, 0.45);
    });
  });
  // knob cap (700,790) and side (800,790)
  plain(g, 700, 790, 96, 96, [184, 172, 136]);
  g.strokeStyle = "rgba(90,80,58,0.55)"; g.lineWidth = 6; g.beginPath(); g.arc(748, 838, 41, 0, 7); g.stroke();
  g.strokeStyle = "rgba(235,226,196,0.7)"; g.lineWidth = 3; g.beginPath(); g.arc(748, 838, 36, 3.3, 5.5); g.stroke();
  g.fillStyle = "#4a4332"; g.fillRect(743, 796, 10, 38);
  plain(g, 800, 790, 200, 40, [158, 146, 112]);
  for (let x = 800; x < 1000; x += 9) { g.fillStyle = "rgba(80,70,50,0.35)"; g.fillRect(x, 790, 3, 40); }
  // cord rubber, cut end, back of the front
  plain(g, 840, 880, 70, 60, [46, 43, 38]); plain(g, 920, 880, 60, 60, [40, 36, 30]);
  dab(g, 941, 912, 9, [170, 104, 58], 1); dab(g, 958, 912, 9, [160, 100, 56], 1); dab(g, 950, 900, 8, [176, 112, 62], 1);
  plain(g, 660, 940, 160, 80, [150, 140, 108]);
  grain(g, W, H);
  return c;
}

function steelTex() {
  const W = 1024, H = 1024; const [c, g] = canvas(W, H);
  const BEIGE = [160, 146, 114];
  plain(g, 0, 0, W, H, BEIGE);
  const k = 1.25, D = ZB - ZK;
  // sides: region x0, u = distance from the back (mm)
  for (const [x0, s] of [[0, 1], [440, -1]]) {
    const X = (z) => x0 + (s > 0 ? ZB - z : z - ZK) * k, Y = (y) => (CH - y) * k;
    clipped(g, x0, 0, D * k, CH * k, () => {
      // rows of vent slots
      for (const zc of [-105, -30]) for (let y = 92; y <= 254; y += 27) {
        const a = Math.min(X(zc - 27), X(zc + 27)), w = 54 * k;
        const pill = (dy, h, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(a, Y(y) + dy, w, h, h / 2); g.fill(); };
        pill(-7, 12, "rgba(92,80,58,0.75)"); pill(0, 10, "rgba(222,210,178,0.85)"); pill(-5, 9, "#2c271e");
      }
      rustLine(g, X(ZB), Y(4), X(ZK), Y(6), 13, 0, 0);
      rustLine(g, X(-60), Y(10), X(ZK), Y(16), 20, 0, 0);
      rustLine(g, X(ZK), Y(CH), X(ZK), Y(0), 10, 0, 0);
      rustLine(g, X(ZK), Y(CH - 6), X(ZK + s * 0 + 45), Y(CH - 4), 6, 7, 190);
      rustLine(g, X(ZK), Y(120), X(ZK), Y(0), 22, 5, 70);
      if (s > 0) { // the crease: rust below it, the paint worn pale along its ridge
        const crease = [[ZK + 94, 0], [ZK + 56, 56], [ZK, 94]];
        clump(g, X(ZK + 26), Y(24), 30, 26, 70, RUSTD, 0.4);
        for (let j = 0; j < 2; j++) {
          const [z0, y0] = crease[j], [z1, y1] = crease[j + 1];
          rustLine(g, X(z0 - 5), Y(y0 - 4), X(z1 - 5), Y(y1 - 4), 6, 2, 26);
          for (let i = 0; i <= 90; i++) {
            const t = i / 90, mid = Math.sin(Math.PI * (j + t) / 2), worn = 0.5 + 0.5 * Math.sin((j + t) * 9 + 1);
            dab(g, X(z0 + (z1 - z0) * t + 2) + rr(-2.5, 2.5), Y(y0 + (y1 - y0) * t + 2) + rr(-3, 3), rr(1.5, 4.5), [206, 192, 158], rr(0.15, 0.55) * mid * (0.3 + worn));
          }
        }
      }
    });
  }
  // back frame: region (0,400), seen from behind
  {
    const X = (x) => (CW - x) * k, Y = (y) => 400 + (CH - y) * k;
    clipped(g, 0, 400, 2 * CW * k, CH * k, () => {
      rustLine(g, X(-CW), Y(3), X(CW), Y(3), 14, 0, 0);
      for (const x of [-CW, CW]) {
        rustLine(g, X(x), Y(CH), X(x), Y(0), 11, 4, 120);
        rustLine(g, X(x), Y(CH - 2), X(x * 0.78), Y(CH - 2), 7, 5, 130);
        rustLine(g, X(x), Y(70), X(x * 0.82), Y(8), 17, 4, 40);
      }
      for (const x of [-CW + 16, CW - 16]) for (const y of [18, 160, CH - 16]) { dab(g, X(x), Y(y), 8, [60, 48, 34], 0.9); dab(g, X(x) - 1.5, Y(y) - 1.5, 4, [200, 188, 158], 0.8); }
      g.strokeStyle = "rgba(90,78,55,0.7)"; g.lineWidth = 4; g.strokeRect(X(CW - 47), Y(CH - 29), (2 * CW - 94) * k, (CH - 88) * k);
    });
  }
  // top (580,400): plain, rust only where it turns over the back corners
  {
    const q = 0.95, X = (x) => 580 + (x + CW) * q, Y = (z) => 400 + (z - ZK) * q;
    clipped(g, 580, 400, 2 * CW * q, D * q, () => {
      for (const x of [-CW, CW]) { rustLine(g, X(x), Y(ZK), X(x), Y(ZK + 90), 6, 0, 0); rustLine(g, X(x), Y(ZK), X(x * 0.75), Y(ZK), 6, 0, 0); }
      g.fillStyle = "rgba(96,84,62,0.5)"; g.fillRect(580, Y(ZB - 22), 2 * CW * q, 2.5);
      g.fillStyle = "rgba(214,202,170,0.6)"; g.fillRect(580, Y(ZB - 22) + 2.5, 2 * CW * q, 2.5);
    });
  }
  // underside (0,800)
  clipped(g, 0, 800, 274, 207, () => {
    rustLine(g, 3, 803, 271, 803, 14, 0, 0); rustLine(g, 3, 1004, 271, 1004, 8, 0, 0);
    rustLine(g, 3, 803, 3, 1004, 9, 0, 0); rustLine(g, 271, 803, 271, 1004, 9, 0, 0);
    rustLine(g, 3, 815, 271, 815, 9, 0, 0);
  });
  // coil (290,800) 400x220: fine fins, tube bends, brown dirt
  clipped(g, 290, 800, 400, 220, () => {
    g.fillStyle = "#3d362b"; g.fillRect(290, 800, 400, 220);
    for (let x = 292; x < 690; x += 5) { g.fillStyle = `rgba(${rr(118, 140)},${rr(108, 124)},${rr(84, 98)},0.85)`; g.fillRect(x + rr(-0.6, 0.6), 800, 2.2, 220); }
    for (let y = 828; y < 1010; y += 38) { g.fillStyle = "rgba(34,28,20,0.6)"; g.fillRect(290, y, 400, 6); g.fillStyle = "rgba(160,120,84,0.45)"; g.fillRect(290, y - 2, 400, 2.5); }
    for (let i = 0; i < 900; i++) { const x = 290 + rnd() * 400, y = 800 + 220 * (1 - Math.pow(rnd(), 1.5)); dab(g, x, y, rr(4, 18), rnd() < 0.7 ? [84, 54, 32] : [40, 30, 20], rr(0.1, 0.35)); }
    for (let i = 0; i < 7; i++) dab(g, 290 + rnd() * 400, 800 + rr(60, 220), rr(30, 70), [70, 46, 28], 0.55);
    const gr = g.createLinearGradient(0, 800, 0, 850); gr.addColorStop(0, "rgba(10,8,6,0.7)"); gr.addColorStop(1, "rgba(10,8,6,0)"); g.fillStyle = gr; g.fillRect(290, 800, 400, 50);
  });
  // dark face behind the front, and the recess walls
  g.fillStyle = "#2b2822"; g.fillRect(700, 800, 120, 120);
  plain(g, 830, 800, 190, 100, [92, 80, 58]);
  clipped(g, 830, 800, 190, 100, () => { for (let i = 0; i < 200; i++) dab(g, 830 + rnd() * 190, 800 + rnd() * 100, rr(3, 10), rnd() < 0.5 ? RUSTD : [50, 42, 30], rr(0.2, 0.5)); });
  grain(g, W, H);
  return c;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Mesh {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // verts: [pos(mm) Vector3, uv px [x,y], normal?]; out: direction the face looks
  tri(a, b, c, out) {
    const f = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0])).normalize();
    if (f.dot(out) < 0) { [b, c] = [c, b]; f.negate(); }
    for (const v of [a, b, c]) {
      this.p.push(v[0].x * MM, v[0].y * MM, v[0].z * MM);
      const n = v[2] || f; this.n.push(n.x, n.y, n.z);
      this.t.push(v[1][0] / 1024, 1 - v[1][1] / 1024);
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  make(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  }
}

function frontShell() {
  const m = new Mesh();
  // rounded outline, anticlockwise from the bottom left, three points a corner
  const corners = [[FW - RC, RC, -90], [FW - RC, FH - RC, 0], [-FW + RC, FH - RC, 90], [-FW + RC, RC, 180]];
  const ring = [];
  for (const [cx, cy, a0] of corners) for (const da of [0, 45, 90]) {
    const a = ((a0 + da) * Math.PI) / 180;
    ring.push({ cx, cy, c: Math.cos(a), s: Math.sin(a) });
  }
  // start at the bottom left so the first half is bottom + right
  ring.unshift(ring.pop());
  const at = (q, r, z) => V(q.cx + q.c * r, q.cy + q.s * r, z);
  const radial = (q) => V(q.c, q.s, 0);
  const Zp = V(0, 0, 1);
  const dist = [0];
  for (let i = 1; i <= 12; i++) dist.push(dist[i - 1] + at(ring[i % 12], RC, 0).distanceTo(at(ring[i - 1], RC, 0)));
  let half = 0; while (dist[half] < dist[12] / 2 - 20) half++;
  const uvS = (i, row, depth) => { const base = row ? dist[half] : 0; return [8 + (dist[i] - base) * 1.25, (row ? 610 : 520) + depth * 1.2]; };
  for (let i = 0; i < 12; i++) {
    const a = ring[i], b = ring[(i + 1) % 12], row = i >= half ? 1 : 0;
    const out = radial(a).add(radial(b)).normalize();
    m.quad([at(a, RC, ZB), uvS(i, row, 62), radial(a)], [at(b, RC, ZB), uvS(i + 1, row, 62), radial(b)],
      [at(b, RC, ZM), uvS(i + 1, row, 12), radial(b)], [at(a, RC, ZM), uvS(i, row, 12), radial(a)], out);
    m.quad([at(a, RC, ZM), uvS(i, row, 12), radial(a)], [at(b, RC, ZM), uvS(i + 1, row, 12), radial(b)],
      [at(b, RC - BV, ZF), uvS(i + 1, row, 2), Zp], [at(a, RC - BV, ZF), uvS(i, row, 2), Zp], out.clone().add(Zp));
  }
  const fuv = (p) => [(p.x + FW) * 1.6, (FH - p.y) * 1.6];
  const outer = ring.map((q) => at(q, RC - BV, ZF));
  const hole = [V(-OX, OY0, ZF), V(OX, OY0, ZF), V(OX, OY1, ZF), V(-OX, OY1, ZF)];
  const all = [...outer, ...hole];
  const v2 = (p) => new THREE.Vector2(p.x, p.y);
  for (const f of THREE.ShapeUtils.triangulateShape(outer.map(v2), [hole.map(v2)]))
    m.tri(...f.map((i) => [all[i], fuv(all[i]), Zp]), Zp);
  // back of the front
  const back = ring.map((q) => at(q, RC, ZB));
  for (let i = 1; i < 11; i++) m.tri(...[back[0], back[i], back[i + 1]].map((p) => [p, [665 + (p.x + FW) * 0.3, 945 + (FH - p.y) * 0.2]]), V(0, 0, -1));
  // outlet recess
  const P = (x, y, z) => V(x, y, z);
  const bu = (x, y) => [(x + OX) * 1.6, 700 + (OY1 - y) * 1.575];
  m.quad([P(-OX, OY0, ZR), bu(-OX, OY0)], [P(OX, OY0, ZR), bu(OX, OY0)], [P(OX, OY1, ZR), bu(OX, OY1)], [P(-OX, OY1, ZR), bu(-OX, OY1)], Zp);
  for (const [y, ny] of [[OY0, 1], [OY1, -1]]) {
    const u = (x, z) => [(x + OX) * 1.6, 810 + ((z - ZR) / (ZF - ZR)) * 64];
    m.quad([P(-OX, y, ZR), u(-OX, ZR)], [P(OX, y, ZR), u(OX, ZR)], [P(OX, y, ZF), u(OX, ZF)], [P(-OX, y, ZF), u(-OX, ZF)], V(0, ny, 0));
  }
  for (const s of [-1, 1]) {
    const u = (y, z) => [660 + (y - OY0) * 1.57, 700 + ((z - ZR) / (ZF - ZR)) * 63];
    m.quad([P(s * OX, OY0, ZR), u(OY0, ZR)], [P(s * OX, OY1, ZR), u(OY1, ZR)], [P(s * OX, OY1, ZF), u(OY1, ZF)], [P(s * OX, OY0, ZF), u(OY0, ZF)], V(-s, 0, 0));
  }
  return m;
}

function louvres() {
  const m = new Mesh();
  const up = V(0, 0.866, 0.5);
  // a point on a slat: x, the slat's middle height, f = 1 front edge, 0 back edge
  const pt = (x, y, f, drop = 0) => [V(x, y + 5.5 - 11 * f - drop, 178 + 19 * f), [(x + OX) * 1.6, 881 + Math.round((276 - y) / 17.5) * 38 + f * 34], up];
  const R = OX;
  // whole slats from the right, snapped off short of the left end
  // top: a slanted, ragged break
  m.tri(pt(-100, 276, 1), pt(R, 276, 1), pt(R, 276, 0), up);
  m.tri(pt(-100, 276, 1), pt(R, 276, 0), pt(-126, 276, 0), up);
  m.tri(pt(-100, 276, 1), pt(-126, 276, 0), pt(-134, 276, 0.6), up);
  // middle: its end sags
  m.quad(pt(-70, 259, 1), pt(R, 259, 1), pt(R, 259, 0), pt(-80, 259, 0), up);
  // its end hangs out over the lip, painted from a cleaner stretch of the slat
  const hang = (x, y, z, f) => [V(x, y, z), [(x + 620) * 0.9, 919 + f * 34], V(0, 0.5, 0.866)];
  m.quad(hang(-158, 216, 204, 1), pt(-70, 259, 1), pt(-80, 259, 0), hang(-166, 229, 202, 0), up);
  // bottom: whole to nearer the end, with a stub left on the far wall
  m.quad(pt(-122, 241, 1), pt(R, 241, 1), pt(R, 241, 0), pt(-106, 241, 0), up);
  m.tri(pt(-R, 241, 1), pt(-178, 241, 0), pt(-R, 241, 0), up);
  return m;
}

function knobs() {
  const m = new Mesh();
  const N = 8;
  for (const [cy, turn] of [[158, 0.5], [90, -0.9]]) {
    const q = (i, r, z) => { const a = (i + 0.5) / N * Math.PI * 2; return V(157 + Math.cos(a) * r, cy + Math.sin(a) * r, z); };
    const nr = (i) => { const a = (i + 0.5) / N * Math.PI * 2; return V(Math.cos(a), Math.sin(a), 0.2).normalize(); };
    const cap = (p) => { const x = p.x - 157, y = p.y - cy, c = Math.cos(turn), s = Math.sin(turn); return [748 + (x * c - y * s) * 2.5, 838 - (x * s + y * c) * 2.5]; };
    for (let i = 0; i < N; i++) {
      const u0 = 800 + i * 25, u1 = u0 + 25;
      m.quad([q(i, 19, ZF), [u0, 828], nr(i)], [q(i + 1, 19, ZF), [u1, 828], nr(i + 1)], [q(i + 1, 16.5, ZF + 17), [u1, 792], nr(i + 1)], [q(i, 16.5, ZF + 17), [u0, 792], nr(i)], nr(i).add(nr(i + 1)));
    }
    const top = [...Array(N)].map((_, i) => q(i, 16.5, ZF + 17));
    for (let i = 1; i < N - 1; i++) m.tri(...[top[0], top[i], top[i + 1]].map((p) => [p, cap(p), V(0, 0, 1)]), V(0, 0, 1));
  }
  return m;
}

function cord() {
  const m = new Mesh();
  const path = [V(192, 40, 198), V(193, 38, 215), V(195, 25, 228), V(198, 3, 232)];
  const R = 6.2;
  const rings = path.map((p, i) => {
    const d = (path[Math.min(i + 1, 3)].clone().sub(path[Math.max(i - 1, 0)])).normalize();
    const a = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), b = d.clone().cross(a);
    return [0, 1, 2].map((k) => { const t = (k / 3) * Math.PI * 2 + Math.PI / 2; const n = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); return { p: p.clone().addScaledVector(n, R), n }; });
  });
  const low = Math.min(...rings[3].map((v) => v.p.y)); rings[3].forEach((v) => (v.p.y -= low));
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
    const k1 = (k + 1) % 3;
    const face = rings[i][k].n.clone().add(rings[i][k1].n).normalize();
    const v = (j, kk, u) => [rings[j][kk].p, [u, 885 + j * 16], rings[j][kk].n.clone().lerp(face, 0.3).normalize()];
    m.quad(v(i, k, 845), v(i, k1, 900), v(i + 1, k1, 900), v(i + 1, k, 845), face);
  }
  const end = rings[3];
  m.tri([end[0].p, [950, 892]], [end[1].p, [968, 922]], [end[2].p, [932, 922]], path[3].clone().sub(path[2]));
  return m;
}

function cabinet() {
  const m = new Mesh();
  const s = DS, w = CW, h = CH, c = CH_C, k = 1.25;
  const Xp = V(s, 0, 0), Zm = V(0, 0, -1), Yp = V(0, 1, 0), Ym = V(0, -1, 0);
  const side = (sx) => (p, n) => [p, [sx > 0 ? (ZB - p.z) * k : 440 + (p.z - ZK) * k, (h - p.y) * k], n];
  const bk = (p, n) => [p, [(w - p.x) * k, 400 + (h - p.y) * k], n];
  const top = (p, n) => [p, [580 + (p.x + w) * 0.95, 400 + (p.z - ZK) * 0.95], n];
  const bot = (p, n) => [p, [(p.x + w) * 0.6, 800 + (p.z - ZK) * 0.6], n];
  // the bent corner and the points that hold the bend
  const A = V(s * w, 0, ZK + 94), B = V(s * w, 94, ZK), C = V(s * (w - 18), 17, ZK + 16), D = V(s * (w - 84), 0, ZK), E = V(s * w, 56, ZK + 56);
  const F0 = V(s * w, 0, ZB), F1 = V(s * w, h - c, ZB), R1 = V(s * w, h - c, ZK);
  // bent side: flat up to the crease A-E-B, the corner below it pushed in
  const S = side(s);
  m.tri(S(F0, Xp), S(F1, Xp), S(A, Xp), Xp);
  m.tri(S(F1, Xp), S(E, Xp), S(A, Xp), Xp);
  m.tri(S(F1, Xp), S(B, Xp), S(E, Xp), Xp);
  m.tri(S(F1, Xp), S(R1, Xp), S(B, Xp), Xp);
  m.tri(S(A), S(E), S(C), Xp);
  m.tri(S(E), S(B), S(C), Xp);
  // other side
  const T = side(-s), Xm = V(-s, 0, 0);
  m.quad(T(V(-s * w, 0, ZB), Xm), T(V(-s * w, h - c, ZB), Xm), T(V(-s * w, h - c, ZK), Xm), T(V(-s * w, 0, ZK), Xm), Xm);
  // top with a small chamfer each side
  for (const sx of [-1, 1]) {
    const n = V(sx, 0, 0);
    m.quad(top(V(sx * w, h - c, ZB), n), top(V(sx * w, h - c, ZK), n), top(V(sx * (w - c), h, ZK), Yp), top(V(sx * (w - c), h, ZB), Yp), V(sx, 1, 0));
  }
  m.quad(top(V(-w + c, h, ZB), Yp), top(V(w - c, h, ZB), Yp), top(V(w - c, h, ZK), Yp), top(V(-w + c, h, ZK), Yp), Yp);
  // underside
  const G0 = V(-s * w, 0, ZB), G1 = V(-s * w, 0, ZK);
  m.tri(bot(G0, Ym), bot(F0, Ym), bot(A, Ym), Ym);
  m.tri(bot(G0, Ym), bot(A, Ym), bot(D, Ym), Ym);
  m.tri(bot(G0, Ym), bot(D, Ym), bot(G1, Ym), Ym);
  m.tri(bot(A), bot(C), bot(D), Ym);
  // back frame round the opening
  const ix = w - 52, iy0 = 64, iy1 = h - 34, zi = ZK + 30;
  const i0 = V(s * ix, iy0, ZK), i1 = V(s * ix, iy1, ZK), i2 = V(-s * ix, iy1, ZK), i3 = V(-s * ix, iy0, ZK);
  const T1 = R1, T2 = V(s * (w - c), h, ZK), T3 = V(-s * (w - c), h, ZK), T4 = V(-s * w, h - c, ZK);
  for (const f of [[G1, D, i3], [i3, D, i0], [D, C, i0], [C, B, i0], [i0, B, i1], [B, T1, i1], [i1, T1, T2], [i1, T2, i2], [i2, T2, T3], [i2, T3, T4], [i2, T4, i3], [i3, T4, G1]])
    m.tri(...f.map((p) => bk(p, f.includes(C) ? undefined : Zm)), Zm);
  // recess walls
  const loop = [i0, i1, i2, i3];
  const mid = V(0, (iy0 + iy1) / 2, ZK);
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % 4], A2 = V(a.x, a.y, zi), B2 = V(b.x, b.y, zi);
    const inward = mid.clone().sub(a.clone().add(b).multiplyScalar(0.5)); inward.z = 0;
    m.quad([a, [835, 805]], [b, [1015, 805]], [B2, [1015, 895]], [A2, [835, 895]], inward);
  });
  // dark face behind the front
  const fr = [V(-w, 0, ZB), V(w, 0, ZB), V(w, h - c, ZB), V(w - c, h, ZB), V(-w + c, h, ZB), V(-w, h - c, ZB)];
  for (let i = 1; i < 5; i++) m.tri(...[fr[0], fr[i], fr[i + 1]].map((p) => [p, [705 + (p.x + w) * 0.24, 805 + p.y * 0.3]]), V(0, 0, 1));

  const coil = new Mesh();
  const cu = (x, y) => [290 + ((ix - x) / (2 * ix)) * 400, 800 + ((iy1 - y) / (iy1 - iy0)) * 220];
  coil.quad(...[[-ix, iy0], [ix, iy0], [ix, iy1], [-ix, iy1]].map(([x, y]) => [V(x, y, zi), cu(x, y)]), Zm);
  return [m, coil];
}

export default function make(step) {
  if (step === "under") return null;
  rs = 7;
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const pt = tex(plasticTex()), st = tex(steelTex());
  const plastic = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.6, metalness: 0 });
  const slats = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  const steel = new THREE.MeshStandardMaterial({ map: st, roughness: 0.62, metalness: 0.2 });
  const root = new THREE.Group(); root.name = "window-air-conditioner";
  const [cab, coil] = cabinet();
  root.add(cab.make("cabinet", steel), coil.make("coil", steel));
  const front = new THREE.Group(); front.name = "front";
  front.add(frontShell().make("front-panel", plastic), louvres().make("louvres", slats), knobs().make("knobs", plastic), cord().make("cord", plastic));
  root.add(front);
  return root;
}
