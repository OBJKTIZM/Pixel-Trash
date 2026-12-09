import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Two-slice toaster, 28 x 17 x 19 cm. Faded mint enamel, lever on the +X end,
// browning dial on the front, one foot missing, front-left shoulder crushed.

const W = 0.28, D = 0.17, H = 0.19;
const HW = W / 2, HD = D / 2, RR = 0.028;
const TEX = 512, PPM = 800; // texels per metre on the body faces

// ---------------------------------------------------------------- texture
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REG = {
  front: [0, 0, 224, 144],
  left: [224, 0, 136, 144],
  right: [360, 0, 136, 144],
  back: [0, 144, 224, 144],
  top: [224, 144, 224, 136],
};
// small swatches in the lower part of the atlas
const SW = {
  dark: [24, 312],
  foot: [64, 312],
  lever: [128, 328],
  cord: [320, 312],
  bottom: [400, 344],
  dialCap: [256, 328],
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(2931);
  const rr = (a, b) => a + (b - a) * R();

  const rrect = (x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  const withReg = (reg, fn) => {
    g.save();
    g.beginPath();
    g.rect(reg[0], reg[1], reg[2], reg[3]);
    g.clip();
    g.translate(reg[0], reg[1]);
    fn(reg[2], reg[3]);
    g.restore();
  };
  const blob = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace("A", a));
    gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  g.fillStyle = "#2a2623";
  g.fillRect(0, 0, TEX, TEX);

  // ---- base paint for the body faces
  const BAND = 118; // chrome base trim starts here
  for (const k of ["front", "left", "right", "back"]) {
    withReg(REG[k], (w, h) => {
      g.fillStyle = "#9bb3a1";
      g.fillRect(0, 0, w, h);
      // sun fade: lighter and darker patches
      for (let i = 0; i < 40; i++)
        blob(rr(0, w), rr(0, h), rr(14, 44), i % 2 ? "rgba(190,206,176,A)" : "rgba(110,140,122,A)", 0.16);
      // lighter shoulder
      const sh = g.createLinearGradient(0, 0, 0, 20);
      sh.addColorStop(0, "rgba(205,220,200,0.55)");
      sh.addColorStop(1, "rgba(205,220,200,0)");
      g.fillStyle = sh;
      g.fillRect(0, 0, w, 20);
      // base trim
      g.fillStyle = "#858b8c";
      g.fillRect(0, BAND, w, h - BAND);
      g.fillStyle = "#b7bcba";
      g.fillRect(0, BAND, w, 2);
      g.fillStyle = "#4d5253";
      g.fillRect(0, BAND + 2, w, 1.5);
    });
  }

  // ---- top
  withReg(REG.top, (w, h) => {
    g.fillStyle = "#a8bdaa";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++)
      blob(rr(0, w), rr(0, h), rr(14, 40), i % 2 ? "rgba(205,214,190,A)" : "rgba(110,138,120,A)", 0.16);
    // front lip highlight and chrome rail between the slots
    g.fillStyle = "rgba(235,240,225,0.35)";
    g.fillRect(0, h - 14, w, 6);
    g.fillStyle = "#8c9293";
    rrect(30, 60, w - 60, 14, 5);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(34, 62, w - 68, 2);
    // slot rims: x 38..186, z-rows 30..54 and 82..106
    for (const y0 of [30, 82]) {
      g.fillStyle = "rgba(34,30,28,0.85)";
      rrect(35, y0 - 3, 154, 30, 4);
      g.fill();
      for (let i = 0; i < 18; i++) blob(rr(36, 188), rr(y0 - 3, y0 + 27), rr(3, 8), "rgba(140,66,26,A)", 0.5);
    }
  });

  // ---- front print
  withReg(REG.front, () => {
    // name plate
    g.fillStyle = "#d9d1b8";
    rrect(20, 34, 104, 38, 4);
    g.fill();
    g.strokeStyle = "#8a7a5a";
    g.lineWidth = 1.2;
    g.stroke();
    g.textAlign = "center";
    g.fillStyle = "#7d2b24";
    g.font = "bold 13px Georgia, serif";
    g.fillText("MORROWTONE", 72, 53);
    g.fillStyle = "#5a4a3a";
    g.font = "bold 8px Arial, sans-serif";
    g.fillText("2 SLICE  ELECTRIC", 72, 65);
    // pin stripes
    g.fillStyle = "rgba(217,209,184,0.85)";
    g.fillRect(12, 84, 122, 2.5);
    g.fillRect(12, 90, 122, 1.5);
    g.fillRect(12, 98, 122, 2.5);
    // dial plate
    const cx = 176, cy = 86;
    g.fillStyle = "#d9d1b8";
    g.beginPath(); g.arc(cx, cy, 31, 0, 7); g.fill();
    g.strokeStyle = "#8a7a5a"; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = "#5a2a22";
    g.strokeStyle = "#5a2a22";
    g.font = "bold 9px Arial, sans-serif";
    for (let k = 0; k < 5; k++) {
      const a = (135 + k * 67.5) * Math.PI / 180;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      g.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      g.stroke();
      g.fillText(String(k + 1), cx + Math.cos(a) * 26.5, cy + Math.sin(a) * 26.5 + 3);
    }
    // dent shadow, front-left shoulder
    blob(30, 24, 42, "rgba(25,20,16,A)", 0.5);
    g.strokeStyle = "rgba(235,238,225,0.5)";
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(8, 56); g.quadraticCurveTo(26, 36, 54, 20); g.stroke();
  });

  // ---- right end: lever track
  withReg(REG.right, () => {
    g.fillStyle = "#858b8c";
    rrect(52, 12, 32, 104, 8);
    g.fill();
    g.strokeStyle = "#4d5253"; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = "#13100e";
    rrect(64, 22, 8, 88, 4);
    g.fill();
    g.fillStyle = "#7d2b24";
    g.font = "bold 8px Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("DOWN", 68, 126 - 4);
    blob(68, 100, 24, "rgba(140,66,26,A)", 0.5);
  });

  // ---- left end: sticker
  withReg(REG.left, () => {
    g.fillStyle = "#d4cdb4";
    g.beginPath();
    g.moveTo(28, 44); g.lineTo(104, 44); g.lineTo(108, 70); g.lineTo(98, 84); g.lineTo(28, 84);
    g.closePath(); g.fill();
    g.fillStyle = "#6a3a30";
    g.textAlign = "left";
    g.font = "bold 8px Arial, sans-serif";
    g.fillText("MODEL 2-S", 34, 56);
    g.fillStyle = "rgba(80,70,55,0.7)";
    for (let i = 0; i < 4; i++) g.fillRect(34, 62 + i * 5, 52 - (i % 2) * 14, 2);
    // curled corner
    g.fillStyle = "#6e6a58";
    g.beginPath(); g.moveTo(98, 84); g.lineTo(108, 70); g.lineTo(104, 84); g.closePath(); g.fill();
    // dent shadow where the front corner was crushed
    blob(118, 24, 34, "rgba(25,20,16,A)", 0.4);
  });

  // ---- back: rating plate, cord hole
  withReg(REG.back, () => {
    g.fillStyle = "#d4cdb4";
    rrect(22, 34, 104, 48, 3);
    g.fill();
    g.fillStyle = "#6a3a30";
    g.textAlign = "left";
    g.font = "bold 9px Arial, sans-serif";
    g.fillText("MORROWTONE", 30, 48);
    g.font = "bold 7px Arial, sans-serif";
    g.fillText("120V ~ 850W  60HZ", 30, 60);
    g.fillStyle = "rgba(80,70,55,0.7)";
    g.fillRect(30, 66, 70, 2); g.fillRect(30, 72, 50, 2);
    g.fillStyle = "#7a7f80";
    g.beginPath(); g.arc(160, 104, 11, 0, 7); g.fill();
    g.fillStyle = "#14110f";
    g.beginPath(); g.arc(160, 104, 6.5, 0, 7); g.fill();
  });

  // ---- weathering on every body face
  const weather = (reg, big) => withReg(reg, (w, h) => {
    // soil climbing from the ground
    const dg = g.createLinearGradient(0, h, 0, h * 0.25);
    dg.addColorStop(0, "rgba(58,42,30,0.72)");
    dg.addColorStop(0.5, "rgba(70,52,36,0.25)");
    dg.addColorStop(1, "rgba(70,52,36,0)");
    g.fillStyle = dg;
    g.fillRect(0, 0, w, h);
    // mud splash
    for (let i = 0; i < 18; i++) blob(rr(0, w), rr(h - 40, h), rr(3, 12), "rgba(66,48,34,A)", 0.55);
    // rain streaks from the top
    for (let i = 0; i < 22; i++) {
      const x = rr(0, w), len = rr(16, 80);
      g.fillStyle = `rgba(70,62,44,${rr(0.06, 0.16)})`;
      g.fillRect(x, 0, rr(1, 3), len);
    }
    // rust: bottom edge heavy, then scattered, and rusty drips from the trim
    for (let i = 0; i < 46; i++) blob(rr(0, w), rr(BAND - 6, h), rr(2, 9), "rgba(150,70,28,A)", rr(0.4, 0.8));
    for (let i = 0; i < 12; i++) {
      const x = rr(0, w), y = BAND;
      g.fillStyle = `rgba(130,62,26,${rr(0.25, 0.5)})`;
      g.fillRect(x, y - rr(2, 30), rr(1, 2.5), rr(14, 36));
    }
    for (let i = 0; i < (big ? 14 : 9); i++) {
      const x = rr(0, w), y = rr(4, BAND);
      blob(x, y, rr(3, 9), "rgba(140,66,26,A)", 0.6);
      g.fillStyle = "rgba(60,30,16,0.7)";
      g.fillRect(x - 0.5, y - 0.5, 1.4, 1.4);
    }
    // chips along the edges, bare metal with a rusty rim
    for (let i = 0; i < 14; i++) {
      const edge = R();
      const x = edge < 0.5 ? rr(0, 10) : edge < 0.8 ? rr(w - 10, w) : rr(0, w);
      const y = edge < 0.8 ? rr(0, BAND) : rr(0, 8);
      const s = rr(1.5, 4.5);
      g.fillStyle = "rgba(120,58,26,0.8)";
      g.fillRect(x - 0.8, y - 0.8, s + 1.6, s * 0.7 + 1.6);
      g.fillStyle = "#8f8a84";
      g.fillRect(x, y, s, s * 0.7);
    }
    // scratches
    for (let i = 0; i < 30; i++) {
      const x = rr(0, w), y = rr(4, h), a = rr(-0.5, 0.5) + (R() < 0.3 ? 1.4 : 0), l = rr(6, 30);
      g.strokeStyle = R() < 0.6 ? "rgba(228,232,220,0.38)" : "rgba(40,30,24,0.4)";
      g.lineWidth = rr(0.6, 1.1);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // speckle
    for (let i = 0; i < 700; i++) {
      g.fillStyle = R() < 0.55 ? `rgba(40,32,26,${rr(0.1, 0.4)})` : `rgba(235,235,220,${rr(0.08, 0.25)})`;
      g.fillRect(rr(0, w), rr(0, h), 1, 1);
    }
    // darkened edges
    const eg = g.createLinearGradient(0, 0, 6, 0);
    eg.addColorStop(0, "rgba(0,0,0,0.22)"); eg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = eg; g.fillRect(0, 0, 6, h);
    const eg2 = g.createLinearGradient(w, 0, w - 6, 0);
    eg2.addColorStop(0, "rgba(0,0,0,0.22)"); eg2.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = eg2; g.fillRect(w - 6, 0, 6, h);
  });
  weather(REG.front, true);
  weather(REG.left);
  weather(REG.right);
  weather(REG.back);

  // ---- top weathering: dust, soot, rust at the slots
  withReg(REG.top, (w, h) => {
    blob(150, 50, 70, "rgba(40,34,30,A)", 0.45);
    blob(60, 100, 50, "rgba(190,190,176,A)", 0.28);
    for (let i = 0; i < 30; i++) blob(rr(0, w), rr(0, h), rr(4, 14), "rgba(70,56,40,A)", 0.3);
    for (let i = 0; i < 40; i++) blob(rr(0, w), rr(h - 40, h), rr(2, 7), "rgba(150,70,28,A)", 0.5);
    for (let i = 0; i < 16; i++) blob(rr(34, 190), rr(24, 112), rr(2, 6), "rgba(150,70,28,A)", 0.55);
    for (let i = 0; i < 24; i++) {
      const x = rr(0, w), y = rr(0, h), a = rr(0, 6.28), l = rr(5, 22);
      g.strokeStyle = R() < 0.6 ? "rgba(230,234,222,0.35)" : "rgba(40,30,24,0.4)";
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    for (let i = 0; i < 700; i++) {
      g.fillStyle = R() < 0.55 ? `rgba(40,32,26,${rr(0.1, 0.4)})` : `rgba(235,235,220,${rr(0.08, 0.25)})`;
      g.fillRect(rr(0, w), rr(0, h), 1, 1);
    }
  });

  // ---- swatches for the small parts
  const sw = (cx, cy, half, base, flecks) => {
    g.fillStyle = base;
    g.fillRect(cx - half, cy - half, half * 2, half * 2);
    for (const [col, n] of flecks)
      for (let i = 0; i < n; i++) {
        g.fillStyle = col;
        g.fillRect(cx + rr(-half, half), cy + rr(-half, half), rr(1, 3), rr(1, 3));
      }
  };
  sw(...SW.dark, 16, "#14110f", [["rgba(110,60,30,0.6)", 14]]);
  sw(...SW.foot, 16, "#1f1c1a", [["#4a4540", 24], ["rgba(90,70,50,0.7)", 8]]);
  sw(...SW.lever, 28, "#3d2c23", [["#5b4335", 120], ["#6d6250", 40], ["rgba(140,66,26,0.8)", 26]]);
  sw(...SW.cord, 16, "#171513", [["#4a4743", 30], ["#7a6a55", 8]]);
  sw(...SW.bottom, 40, "#5d5249", [["rgba(140,66,26,0.7)", 160], ["#2a2623", 80]]);

  // dial cap: knurled brown bakelite with a stuck pointer
  {
    const [cx, cy] = SW.dialCap;
    g.save();
    g.beginPath(); g.rect(cx - 32, cy - 32, 64, 64); g.clip();
    g.fillStyle = "#3d2c23";
    g.fillRect(cx - 32, cy - 32, 64, 64);
    blob(cx - 8, cy - 10, 24, "rgba(190,160,130,A)", 0.3);
    g.strokeStyle = "#5b4335"; g.lineWidth = 1.2;
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24); g.lineTo(cx + Math.cos(a) * 31, cy + Math.sin(a) * 31); g.stroke();
    }
    g.strokeStyle = "#d9cfb0"; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.moveTo(cx + 3, cy - 3); g.lineTo(cx + 17, cy - 17); g.stroke();
    for (let i = 0; i < 40; i++) {
      g.fillStyle = R() < 0.5 ? "rgba(235,225,200,0.3)" : "rgba(20,14,10,0.4)";
      g.fillRect(cx + rr(-30, 30), cy + rr(-30, 30), 1.5, 1.5);
    }
    g.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry
const px = (x, y) => [x / TEX, 1 - y / TEX];

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  v(x, y, z, nx, ny, nz, upx, upy) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz);
    const [u, v] = px(upx, upy); this.u.push(u, v);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    const P = this.p, N = this.n;
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const e1 = [P[b * 3] - ax, P[b * 3 + 1] - ay, P[b * 3 + 2] - az];
    const e2 = [P[c * 3] - ax, P[c * 3 + 1] - ay, P[c * 3 + 2] - az];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    let d = 0;
    for (let k = 0; k < 3; k++) d += cr[k] * (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
    if (d < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    return g;
  }
}

function buildBody() {
  const b = new Builder();
  const rings = [
    { y: 0.012, ins: 0.007 },
    { y: 0.026, ins: 0 },
    { y: 0.162, ins: 0 },
    { y: 0.181, ins: 0.009 },
    { y: 0.19, ins: 0.022 },
  ];
  const sgn = { R: 1, L: -1, F: 1, B: -1 };
  const faces = [
    { cols: [["LF", 135], ["LF", 90], ["RF", 90], ["RF", 45]], uv: (x, z, y) => [(x + HW) * PPM, (H - y) * PPM] },
    { cols: [["RF", 45], ["RF", 0], ["RB", 0], ["RB", -45]], uv: (x, z, y) => [360 + (HD - z) * PPM, (H - y) * PPM] },
    { cols: [["RB", -45], ["RB", -90], ["LB", -90], ["LB", -135]], uv: (x, z, y) => [(HW - x) * PPM, 144 + (H - y) * PPM] },
    { cols: [["LB", -135], ["LB", -180], ["LF", 180], ["LF", 135]], uv: (x, z, y) => [224 + (z + HD) * PPM, (H - y) * PPM] },
  ];
  // the crushed front-left shoulder: z pulled inward on the upper rings
  const dent = { 2: -0.010, 3: -0.006 };

  const grid = [];
  const pos = []; // pos[ri][fi][ci] = [x,y,z] actually used (after dent)
  rings.forEach((ring, ri) => {
    const prev = rings[Math.max(ri - 1, 0)], next = rings[Math.min(ri + 1, rings.length - 1)];
    const dr = -next.ins + prev.ins, dy = next.y - prev.y, len = Math.hypot(dr, dy);
    const pr = dy / len, py = -dr / len;
    const hx = HW - ring.ins, hz = HD - ring.ins;
    grid[ri] = []; pos[ri] = [];
    faces.forEach((f, fi) => {
      grid[ri][fi] = []; pos[ri][fi] = [];
      f.cols.forEach(([corner, ang], ci) => {
        const cx = sgn[corner[0]] * (hx - RR), cz = sgn[corner[1]] * (hz - RR);
        const a = ang * Math.PI / 180, nx = Math.cos(a), nz = Math.sin(a);
        const x = cx + RR * nx, z = cz + RR * nz, y = ring.y;
        const dented = dent[ri] && ((fi === 0 && ci <= 1) || (fi === 3 && ci === 3));
        const zz = dented ? z + dent[ri] : z;
        const [u, v] = f.uv(x, z, y);
        grid[ri][fi][ci] = b.v(x, y, zz, nx * pr, py, nz * pr, u, v);
        pos[ri][fi][ci] = [x, y, zz];
      });
    });
  });
  for (let ri = 0; ri < rings.length - 1; ri++)
    for (let fi = 0; fi < 4; fi++)
      for (let ci = 0; ci < 3; ci++)
        b.quad(grid[ri][fi][ci], grid[ri][fi][ci + 1], grid[ri + 1][fi][ci + 1], grid[ri + 1][fi][ci]);

  // outline of one ring, 12 unique points around
  const outline = (ri) => {
    const q = pos[ri];
    return [q[0][0], q[0][1], q[0][2], q[0][3], q[1][1], q[1][2], q[1][3], q[2][1], q[2][2], q[2][3], q[3][1], q[3][2]];
  };

  // bottom
  {
    const o = outline(0), s = SW.bottom;
    const c = b.v(0, 0.012, 0, 0, -1, 0, s[0], s[1]);
    const ids = o.map(([x, y, z]) => b.v(x, y, z, 0, -1, 0, s[0] + (x / W) * 60, s[1] + (z / D) * 60));
    for (let i = 0; i < ids.length; i++) b.tri(c, ids[i], ids[(i + 1) % ids.length]);
  }

  // top plate with two real slots
  const slots = [[-0.092, 0.092, 0.017, 0.047], [-0.092, 0.092, -0.047, -0.017]];
  {
    const o = outline(4);
    const contour = o.map(([x, , z]) => new THREE.Vector2(x, -z));
    const holes = slots.map(([x0, x1, z0, z1]) => [
      new THREE.Vector2(x0, -z0), new THREE.Vector2(x1, -z0), new THREE.Vector2(x1, -z1), new THREE.Vector2(x0, -z1),
    ]);
    const all = contour.concat(...holes);
    const ids = all.map((p) => b.v(p.x, H, -p.y, 0, 1, 0, 224 + (p.x + HW) * PPM, 144 + (-p.y + HD) * PPM));
    for (const [a, c, d] of THREE.ShapeUtils.triangulateShape(contour, holes)) b.tri(ids[a], ids[c], ids[d]);
  }
  // slot inner walls and floor
  for (const [x0, x1, z0, z1] of slots) {
    const yb = 0.145, [su, sv] = SW.dark;
    const V = (x, y, z, n) => b.v(x, y, z, n[0], n[1], n[2], su, sv);
    b.quad(V(x0, H, z0, [0, 0, 1]), V(x1, H, z0, [0, 0, 1]), V(x1, yb, z0, [0, 0, 1]), V(x0, yb, z0, [0, 0, 1]));
    b.quad(V(x0, H, z1, [0, 0, -1]), V(x1, H, z1, [0, 0, -1]), V(x1, yb, z1, [0, 0, -1]), V(x0, yb, z1, [0, 0, -1]));
    b.quad(V(x0, H, z0, [1, 0, 0]), V(x0, H, z1, [1, 0, 0]), V(x0, yb, z1, [1, 0, 0]), V(x0, yb, z0, [1, 0, 0]));
    b.quad(V(x1, H, z0, [-1, 0, 0]), V(x1, H, z1, [-1, 0, 0]), V(x1, yb, z1, [-1, 0, 0]), V(x1, yb, z0, [-1, 0, 0]));
    b.quad(V(x0, yb, z0, [0, 1, 0]), V(x1, yb, z0, [0, 1, 0]), V(x1, yb, z1, [0, 1, 0]), V(x0, yb, z1, [0, 1, 0]));
  }
  return b.geometry();
}

// point every vertex of a primitive at a swatch in the atlas
function swatchUV(geo, [cx, cy], half) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = px(cx + (uv.getX(i) - 0.5) * half * 2, cy + (0.5 - uv.getY(i)) * half * 2);
    uv.setXY(i, u, v);
  }
  return geo;
}

function placed(geo, x, y, z, rx = 0, ry = 0, rz = 0) {
  geo.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(1, 1, 1)));
  return geo;
}

function buildDial() {
  const rt = 0.0165;
  const geo = new THREE.CylinderGeometry(rt, 0.0185, 0.016, 10, 1, false);
  const keep = geo.groups[0].count + geo.groups[1].count; // sides and top, no back cap
  geo.setIndex(Array.from(geo.index.array.slice(0, keep)));
  geo.clearGroups();
  const uv = geo.attributes.uv, nrm = geo.attributes.normal, p = geo.attributes.position;
  const side = [], cap = SW.dialCap;
  for (let i = 0; i < uv.count; i++) {
    let u, v;
    if (nrm.getY(i) > 0.9) { // top cap
      [u, v] = px(cap[0] + (p.getX(i) / rt) * 30, cap[1] + (p.getZ(i) / rt) * 30);
    } else {
      [u, v] = px(SW.lever[0] + (uv.getX(i) - 0.5) * 20, SW.lever[1] + (0.5 - uv.getY(i)) * 20);
    }
    uv.setXY(i, u, v);
  }
  geo.rotateX(Math.PI / 2);
  return placed(geo, 0.08, 0.0825, HD + 0.007);
}

function buildCord(start) {
  const pts = [
    start.clone(),
    new THREE.Vector3(start.x - 0.004, start.y - 0.012, -0.125),
    new THREE.Vector3(start.x - 0.035, 0.0045, -0.165),
    new THREE.Vector3(start.x - 0.06, 0.0045, -0.2),
  ];
  const sides = 5, rad = 0.0045;
  const b = new Builder();
  const rings = pts.map((p, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const n = new THREE.Vector3(0, 1, 0).cross(t).normalize();
    const bn = t.clone().cross(n).normalize();
    const r = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const d = n.clone().multiplyScalar(Math.cos(a)).add(bn.clone().multiplyScalar(Math.sin(a)));
      const q = p.clone().addScaledVector(d, rad);
      const [u, v] = SW.cord;
      r.push(b.v(q.x, q.y, q.z, d.x, d.y, d.z, u + k, v + i * 2));
    }
    return r;
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < sides; k++)
      b.quad(rings[i][k], rings[i][(k + 1) % sides], rings[i + 1][(k + 1) % sides], rings[i + 1][k]);
  return b.geometry();
}

// ---------------------------------------------------------------- the toaster
export default function make() {
  const root = new THREE.Group();
  root.name = "toaster";
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.78, metalness: 0.08 });

  const parts = [buildBody()];
  // feet: three of four, the front-right one is gone
  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1]])
    parts.push(swatchUV(placed(new THREE.CylinderGeometry(0.010, 0.012, 0.014, 6, 1, true), fx * 0.108, 0.007, fz * 0.052), SW.foot, 12));
  parts.push(buildDial());
  // lever, pushed down and a little bent
  parts.push(swatchUV(placed(new THREE.BoxGeometry(0.028, 0.008, 0.012), HW + 0.010, 0.075, 0), SW.lever, 24));
  parts.push(swatchUV(placed(new THREE.BoxGeometry(0.012, 0.016, 0.040), HW + 0.027, 0.075, 0.001, 0, 0, 0.12), SW.lever, 24));

  const body = new THREE.Mesh(mergeGeometries(parts), material);
  body.name = "toaster-body";
  const bodyGroup = new THREE.Group();
  bodyGroup.add(body);

  // lean onto the corner where the foot is missing: pivot on the diagonal of the other feet
  const P = new THREE.Vector3(0.108, 0, -0.052);
  const axis = new THREE.Vector3(-0.216, 0, 0.104).normalize();
  const q = new THREE.Quaternion().setFromAxisAngle(axis, -0.085);
  bodyGroup.quaternion.copy(q);
  bodyGroup.position.copy(P.clone().sub(P.clone().applyQuaternion(q)));
  bodyGroup.updateMatrixWorld(true);
  const minY = new THREE.Box3().setFromObject(bodyGroup, true).min.y;
  bodyGroup.position.y -= minY;
  bodyGroup.updateMatrixWorld(true);
  root.add(bodyGroup);

  // cord stub from the back plate, lying on the ground
  const start = new THREE.Vector3(-0.06, 0.06, -HD).applyMatrix4(bodyGroup.matrixWorld);
  const cord = new THREE.Mesh(buildCord(start), material);
  cord.name = "cord";
  root.add(cord);

  return root;
}
