import * as THREE from "three";

// Old 125 mm angle grinder, lying on its motor body and the edge of its disc.
// Built in the tool's own frame first (mm): X = motor axis (head at +X),
// Z = spindle, Y = side handle. Then rolled, pitched, turned and set on the ground.

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = 512;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const jit = (a) => (rnd() - 0.5) * 2 * a;

/* ---------------- atlas layout (px: x, y, w, h) ---------------- */
const R = {
  body: [0, 0, 320, 256],
  head: [332, 0, 100, 256],
  nose: [442, 2, 64, 64],
  nut: [442, 74, 64, 64],
  steel: [442, 146, 64, 30],
  boss: [442, 184, 64, 30],
  rear: [442, 222, 64, 40],
  disc: [0, 268, 240, 240],
  discBack: [250, 268, 128, 128],
  rim: [250, 402, 128, 14],
  broke: [250, 422, 128, 14],
  guard: [250, 444, 200, 64],
  handle: [388, 268, 60, 168],
  swTop: [458, 270, 48, 22],
  swSide: [458, 298, 48, 12],
  cord: [458, 318, 48, 16],
  boot: [458, 342, 48, 16],
  copper: [458, 366, 48, 14],
};

/* ---------------- shape numbers (mm) ---------------- */
const BODY = [[-204, 24], [-192, 31.5], [-150, 28.5], [-82, 29], [-71, 33.5], [-29, 33]];
const HEAD = [[-30, 34.5, 33.5, 19], [17, 34, 32.5, 15], [30, 25, 24, 13]];
const HANDLE = [[32, 17.5], [41, 17], [46, 12], [103, 14]];
const DISC_R = 62.5, DISC_Z0 = 44, DISC_Z1 = 50;
const G0 = 80 * RAD, G1 = 238 * RAD, GSEG = 9;

/* ---------------- texture ---------------- */
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");

  const fill = (r, col, pad = 4) => {
    g.fillStyle = col;
    g.fillRect(r[0] - pad, r[1] - pad, r[2] + pad * 2, r[3] + pad * 2);
  };
  g.fillStyle = "#454543";
  g.fillRect(0, 0, S, S);
  fill(R.body, "#464644", 5);
  fill(R.head, "#807e77", 5);
  fill(R.nose, "#807e77");
  fill(R.nut, "#6b6964", 3);
  fill(R.steel, "#66645f", 3);
  fill(R.boss, "#5a5853", 3);
  fill(R.rear, "#3a3a39", 3);
  fill(R.disc, "#4e4a42", 4);
  fill(R.discBack, "#4b473f");
  fill(R.rim, "#3e3a34", 3);
  fill(R.broke, "#5d584e", 3);
  fill(R.guard, "#3f3e3b", 4);
  fill(R.handle, "#625740", 4);
  fill(R.swTop, "#2a2a29", 3);
  fill(R.swSide, "#232322", 3);
  fill(R.cord, "#2c2b2a", 3);
  fill(R.boot, "#30302e", 3);
  fill(R.copper, "#76503a", 3);

  // fine grain and a slow unevenness over everything
  const img = g.getImageData(0, 0, S, S);
  const lattice = (n) => Array.from({ length: (n + 1) * (n + 1) }, rnd);
  const sample = (L, n, u, v) => {
    const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y);
    const fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (a, b) => L[b * (n + 1) + a];
    return (at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy;
  };
  const L1 = lattice(14), L2 = lattice(44), L3 = lattice(256);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      const k = 1 + (sample(L1, 14, u, v) - 0.5) * 0.13 + (sample(L2, 44, u, v) - 0.5) * 0.07
        + (sample(L3, 256, u, v) - 0.5) * 0.11;
      const o = (y * S + x) * 4;
      for (let q = 0; q < 3; q++) img.data[o + q] = Math.max(0, Math.min(255, img.data[o + q] * k));
    }
  }
  g.putImageData(img, 0, 0);

  const clip = (r, fn, pad = 4) => {
    g.save();
    g.beginPath();
    g.rect(r[0] - pad, r[1] - pad, r[2] + pad * 2, r[3] + pad * 2);
    g.clip();
    fn();
    g.restore();
  };
  // one soft faint dab
  const dab = (x, y, rx, ry, rgb, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.65})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  // film made of many small dabs, gathered round a centre
  const film = (x, y, rx, ry, n, size, rgb, a) => {
    for (let i = 0; i < n; i++) {
      const t = rnd() * TAU, d = Math.pow(rnd(), 0.7);
      const s = size * (0.5 + rnd());
      dab(x + Math.cos(t) * d * rx, y + Math.sin(t) * d * ry, s, s * (0.6 + rnd() * 0.6), rgb, a * (0.5 + rnd()));
    }
  };
  const pill = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(w, h) / 2);
    g.fill();
  };
  const screw = (x, y, rx, ry, ang) => {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    g.fillStyle = "rgba(190,186,176,0.45)";
    g.beginPath(); g.arc(0, 1.2, rx + 1, 0, TAU); g.fill();
    g.fillStyle = "#34322f";
    g.beginPath(); g.arc(0, 0, rx + 0.5, 0, TAU); g.fill();
    g.fillStyle = "#68665f";
    g.beginPath(); g.arc(0, 0, rx - 1.2, 0, TAU); g.fill();
    g.rotate(ang);
    g.fillStyle = "#282725";
    g.fillRect(-rx + 2, -1, rx * 2 - 4, 2);
    g.fillRect(-1, -rx + 2, 2, rx * 2 - 4);
    g.restore();
  };

  /* motor body: x along, angle round (0 = facing the front) */
  const bx = (mm) => R.body[0] + ((mm + 204) / 178) * R.body[2];
  const by = (deg) => R.body[1] + R.body[3] * (0.5 - deg / 360);
  clip(R.body, () => {
    // moulded seams where the three shells meet
    for (const mm of [-157, -72]) {
      g.fillStyle = "rgba(15,15,14,0.75)";
      g.fillRect(bx(mm) - 1.5, 0, 2.5, 256);
      g.fillStyle = "rgba(150,148,140,0.4)";
      g.fillRect(bx(mm) + 1, 0, 1.5, 256);
    }
    // dust round the vents, under the slots
    for (const deg of [10, 165, -165]) {
      film(bx(-176), by(deg), 34, 50, 120, 9, "17,16,15", 0.2);
      film(bx(-50), by(deg), 36, 54, 140, 10, "17,16,15", 0.22);
    }
    film(bx(-28), 128, 13, 140, 170, 9, "15,14,13", 0.17);
    const slots = [-62, -38, -14, 10, 34, 116, 142, 168, -168, -142, -116];
    for (const deg of slots) {
      for (const [mm, len] of [[-188, 25], [-62, 28]]) {
        const x = bx(mm), y = by(deg) - 3, w = (len / 178) * 320;
        pill(x, y + 1.6, w, 6, "rgba(146,143,134,0.34)");
        pill(x, y, w, 6, "#151514");
      }
    }
    // rating plate, drawn at true proportions
    g.save();
    g.translate(bx(-112), by(-9));
    g.scale(1.8, 1.31); // px per mm
    g.fillStyle = "#918a79";
    g.beginPath(); g.roundRect(-24, -11, 48, 22, 2); g.fill();
    g.strokeStyle = "rgba(20,20,18,0.55)";
    g.lineWidth = 0.7;
    g.stroke();
    g.fillStyle = "#282623";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 9px Arial, sans-serif";
    g.fillText("850 W", 0, -4.5);
    g.font = "bold 5.2px Arial, sans-serif";
    g.fillText("230 V ~ 50 Hz", 0, 2.6);
    g.fillText("\u00d8125  11000/min", 0, 8);
    g.restore();
    // recess under the slide switch
    const sy = by(48);
    pill(bx(-145), sy - 10, 66, 21, "rgba(160,157,148,0.45)");
    pill(bx(-145), sy - 11, 66, 20, "#232322");
    g.fillStyle = "#97928a";
    g.font = "bold 10px Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("0", bx(-150), sy + 4);
    g.fillText("I", bx(-103), sy + 4);
  }, 5);

  /* gear head: x along, angle round */
  const H0 = headRing(HEAD[1]).psi0;
  const hx = (mm) => R.head[0] + ((mm + 30) / 60) * R.head[2];
  const hy = (deg) => {
    let t = (deg * RAD - H0) / TAU;
    t -= Math.floor(t);
    return R.head[1] + R.head[3] * (1 - t);
  };
  clip(R.head, () => {
    // black grinding dust, thick at the motor joint and round the spindle side
    const joint = g.createLinearGradient(hx(-30), 0, hx(-4), 0);
    joint.addColorStop(0, "rgba(24,23,21,0.74)");
    joint.addColorStop(0.5, "rgba(24,23,21,0.36)");
    joint.addColorStop(1, "rgba(24,23,21,0)");
    g.fillStyle = joint;
    g.fillRect(R.head[0] - 5, 0, R.head[2], 262);
    for (let y = 0; y < 262; y += 6) dab(hx(-20) + jit(5), y, 8 + rnd() * 6, 8, "24,23,21", 0.2);
    for (const d of [-10, 25, 70]) film(hx(2), hy(d), 34, 26, 70, 14, "24,23,21", 0.095);
    // gear cover joint
    g.fillStyle = "rgba(20,19,17,0.65)";
    g.fillRect(hx(14), 0, 2, 256);
    g.fillStyle = "rgba(195,190,180,0.3)";
    g.fillRect(hx(14) + 2, 0, 1.5, 256);
    for (const d of [42, -42, 138, -138]) screw(hx(22), hy(d), 6, 4.2, 0.4 + jit(0.7));
    // empty handle thread on the back, and the spindle lock button
    screw(hx(-6), hy(180), 9, 6.5, 0.3);
    g.fillStyle = "#1e1d1b";
    g.beginPath(); g.ellipse(hx(-6), hy(180), 6, 4.5, 0, 0, TAU); g.fill();
  }, 5);

  clip(R.nose, () => {
    const [x, y] = [R.nose[0] + 32, R.nose[1] + 32];
    film(x, y + 14, 30, 18, 50, 11, "24,23,21", 0.15);
    film(x - 20, y, 16, 30, 30, 11, "24,23,21", 0.13);
    g.strokeStyle = "rgba(30,29,27,0.6)";
    g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 16, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(200,196,186,0.35)";
    g.lineWidth = 1.2;
    g.beginPath(); g.arc(x, y + 1, 14.5, 0, TAU); g.stroke();
    screw(x - 17, y - 14, 5, 5, 0.9);
    screw(x + 17, y + 14, 5, 5, 0.2);
  });
  clip(R.boss, () => film(R.boss[0] + 32, R.boss[1] + 15, 44, 20, 60, 8, "20,19,18", 0.2), 3);
  clip(R.nut, () => {
    const [x, y] = [R.nut[0] + 32, R.nut[1] + 32];
    g.strokeStyle = "rgba(25,24,22,0.7)";
    g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, 21, 0, TAU); g.stroke();
    g.fillStyle = "#47453f";
    g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fill();
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = "#2a2926";
      g.lineWidth = 1;
      g.beginPath(); g.arc(x, y, 3 + i * 1.4, i, i + 2.2); g.stroke();
    }
    for (const d of [-19, 19]) pill(x + d * 0.86 - 4, y + d * 0.2 - 4, 8, 8, "#22211f");
  }, 3);

  /* disc: plain bonded grit, very fine and even */
  for (const r of [R.disc, R.discBack]) {
    const x = r[0] - 4, y = r[1] - 4, w = r[2] + 8, h = r[3] + 8;
    const grit = g.getImageData(x, y, w, h);
    for (let o = 0; o < grit.data.length; o += 4) {
      const k = 1 + (rnd() - 0.5) * 0.17;
      for (let q = 0; q < 3; q++) grit.data[o + q] = Math.min(255, grit.data[o + q] * k);
    }
    g.putImageData(grit, x, y);
  }

  /* disc face: a round paper label */
  clip(R.disc, () => {
    const cx = R.disc[0] + 120, cy = R.disc[1] + 120;
    g.fillStyle = "#837b69";
    g.beginPath(); g.arc(cx, cy, 65, 0, TAU); g.fill();
    g.strokeStyle = "#564239";
    g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, 60, 0, TAU); g.stroke();
    g.fillStyle = "#2b2723";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 19px Arial, sans-serif";
    g.fillText("METAL", cx - 3, cy - 36);
    g.font = "bold 8px Arial, sans-serif";
    g.fillText("GRINDING DISC", cx - 6, cy - 49);
    g.font = "bold 13px Arial, sans-serif";
    g.fillText("125\u00d76\u00d722", cx, cy + 34);
    g.font = "bold 8.5px Arial, sans-serif";
    g.fillText("max 80 m/s", cx, cy + 47);
    g.font = "bold 8px Arial, sans-serif";
    g.fillText("A 24", cx - 42, cy + 1);
    g.strokeStyle = "rgba(40,36,32,0.6)";
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, 25, 0, TAU); g.stroke();
  });

  /* guard: along = round the arc, down = back plate, skirt, lip */
  clip(R.guard, () => {
    const [x0, y0, w, h] = R.guard;
    const rimY = y0 + h * (49 / 76), lipY = y0 + h * (64 / 76);
    // soft brown film where the bare steel begins
    for (let x = x0; x < x0 + w; x += 2.5) {
      dab(x + jit(2), rimY - 7 + jit(2), 6 + rnd() * 3, 4 + rnd() * 3, "92,68,52", 0.14);
    }
    g.fillStyle = "rgba(20,20,19,0.4)";
    g.fillRect(x0 - 4, lipY + 1, w + 8, y0 + h + 4 - lipY);
    // one ragged band of bare steel over the corner of the rim
    for (let x = x0 - 3; x < x0 + w + 3; x += 0.9) {
      const swell = 1 + 0.4 * Math.sin(x * 0.047 + 1.3) * Math.sin(x * 0.113);
      for (let k = 0; k < 3; k++) {
        dab(x + jit(1.5), rimY + jit(2.6 * swell), 2 + rnd() * 2, 2 + rnd() * 2.2 * swell, "128,125,117", 0.5);
      }
      dab(x + jit(1), lipY + jit(1), 2 + rnd() * 1.5, 1.6 + rnd() * 1.4 * swell, "124,121,113", 0.45);
    }
    // worn ends of the sheet
    for (const x of [x0, x0 + w]) film(x, y0 + 44, 6, 26, 40, 3, "125,122,114", 0.3);
    // two rivets on the back plate
    for (const f of [0.28, 0.72]) screw(x0 + w * f, y0 + 14, 4.5, 4.5, rnd());
  });

  /* side handle: round = across, along = down (collar at the top) */
  clip(R.handle, () => {
    const [x0, y0, w, h] = R.handle;
    const at = (mm) => y0 + h * ((mm - 32) / (107 - 32));
    g.fillStyle = "#3a3936";
    g.fillRect(x0 - 4, y0 - 4, w + 8, at(45.5) - y0 + 4);
    g.fillStyle = "rgba(35,26,14,0.5)";
    g.fillRect(x0 - 4, at(46), w + 8, 3);
    for (const mm of [58, 66, 74, 82]) {
      g.fillStyle = "rgba(38,29,15,0.6)";
      g.fillRect(x0 - 4, at(mm), w + 8, 3);
      g.fillStyle = "rgba(168,156,126,0.26)";
      g.fillRect(x0 - 4, at(mm) + 3, w + 8, 1.6);
      for (let x = x0 - 2; x < x0 + w + 2; x += 3.5) dab(x + jit(2), at(mm) + 1.5 + jit(2), 5 + rnd() * 3, 4 + rnd() * 3, "28,24,17", 0.2);
    }
    for (let x = x0 - 2; x < x0 + w + 2; x += 3.5) dab(x + jit(2), at(48) + jit(3), 6 + rnd() * 3, 6 + rnd() * 5, "28,24,17", 0.2);
  });

  clip(R.swTop, () => {
    const [x0, y0, w, h] = R.swTop;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = "#121212";
      g.fillRect(x0 + 24 + i * 5, y0 + 2, 2, h - 4);
      g.fillStyle = "rgba(170,167,156,0.6)";
      g.fillRect(x0 + 26 + i * 5, y0 + 2, 1.4, h - 4);
    }
    g.strokeStyle = "rgba(150,147,138,0.55)";
    g.lineWidth = 2;
    g.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);
  }, 2);
  clip(R.rear, () => film(R.rear[0] + 32, R.rear[1] + 20, 40, 28, 40, 8, "17,16,15", 0.14), 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- geometry helpers ---------------- */
class Geo {
  constructor() { this.p = []; this.u = []; }
  tri(a, b, c, ua, ub, uc) {
    this.p.push(a.clone(), b.clone(), c.clone());
    this.u.push(ua, ub, uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud) {
    this.tri(a, b, c, ua, ub, uc);
    this.tri(a, c, d, ua, uc, ud);
  }
  // matrix takes mm in the tool frame to metres in the world
  build(matrix, crease = 44) {
    const p = this.p.map((v) => (matrix ? v.clone().applyMatrix4(matrix) : v));
    const fn = [];
    for (let i = 0; i < p.length; i += 3) {
      fn.push(p[i + 1].clone().sub(p[i]).cross(p[i + 2].clone().sub(p[i])).normalize());
    }
    const key = (v) => `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`;
    const at = new Map();
    p.forEach((v, i) => {
      const k = key(v);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push(Math.floor(i / 3));
    });
    const lim = Math.cos(crease * RAD);
    const pos = [], nor = [], uv = [];
    p.forEach((v, i) => {
      const own = fn[Math.floor(i / 3)];
      const n = V(0, 0, 0);
      for (const f of at.get(key(v))) if (fn[f].dot(own) > lim) n.add(fn[f]);
      n.normalize();
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
      uv.push(this.u[i][0] / S, 1 - this.u[i][1] / S);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
}

// rings run along +X, points go round from the back, under, front, over
function loft(geo, rings, uvAt) {
  for (let i = 0; i < rings.length - 1; i++) {
    const n = rings[i].length;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      geo.quad(rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k],
        uvAt(i, j), uvAt(i + 1, j), uvAt(i + 1, j + 1), uvAt(i, j + 1));
    }
  }
}
// close a ring; dir = +1 faces +X, -1 faces -X
function cap(geo, ring, dir, uvOf) {
  for (let k = 1; k < ring.length - 1; k++) {
    const [b, c] = dir > 0 ? [ring[k + 1], ring[k]] : [ring[k], ring[k + 1]];
    geo.tri(ring[0], b, c, uvOf(ring[0]), uvOf(b), uvOf(c));
  }
}
const circle = (x, r, n) => Array.from({ length: n }, (_, j) => {
  const a = -Math.PI + (TAU * j) / n;
  return V(x, r * Math.sin(a), r * Math.cos(a));
});
function headRing([x, hy, hz, rc]) {
  const pts = [];
  [[-1, -1, -180], [-1, 1, -90], [1, 1, 0], [1, -1, 90]].forEach(([sy, sz, a0]) => {
    for (let q = 0; q < 3; q++) {
      const a = (a0 + q * 45) * RAD;
      pts.push(V(x, sy * (hy - rc) + rc * Math.sin(a), sz * (hz - rc) + rc * Math.cos(a)));
    }
  });
  const psi = [];
  pts.forEach((p, i) => {
    let a = Math.atan2(p.y, p.z);
    if (i && a < psi[i - 1]) a += TAU;
    psi.push(a);
  });
  return { pts, psi, psi0: psi[0] };
}
const lerp = (a, b, t) => a + (b - a) * t;
const inRect = (r, u, v) => [r[0] + r[2] * u, r[1] + r[3] * v];

/* ---------------- the tool ---------------- */
export default function make() {
  seed = 7;
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.18 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.64, metalness: 0.25, side: THREE.DoubleSide });

  const parts = {};
  const part = (name) => (parts[name] ||= new Geo());

  /* motor body */
  {
    const geo = part("motor body");
    const n = 14;
    const rings = BODY.map(([x, r]) => circle(x, r, n));
    loft(geo, rings, (i, j) => [R.body[0] + ((BODY[i][0] + 204) / 178) * R.body[2], R.body[1] + R.body[3] * (1 - j / n)]);
    cap(geo, rings[0], -1, (p) => inRect(R.rear, 0.5 + p.z / 64, 0.5 - p.y / 64));
  }

  /* gear head with its spindle boss */
  {
    const geo = part("gear head");
    const rs = HEAD.map(headRing);
    const psi = rs[1].psi;
    cap(geo, rs[0].pts, -1, (p) => inRect(R.boss, 0.5 + p.z / 72, 0.5 - p.y / 72));
    loft(geo, rs.map((r) => r.pts), (i, j) => {
      const t = j === psi.length ? 1 : (psi[j] - psi[0]) / TAU;
      return [R.head[0] + ((HEAD[i][0] + 30) / 60) * R.head[2], R.head[1] + R.head[3] * (1 - t)];
    });
    cap(geo, rs[rs.length - 1].pts, 1, (p) => inRect(R.nose, 0.5 - p.z / 56, 0.5 - p.y / 56));

    const toZ = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
    const rings = [[29, 22], [44.3, 15]].map(([x, r]) => circle(x, r, 10).map((p) => p.applyMatrix4(toZ)));
    loft(geo, rings, (i, j) => inRect(R.boss, j / 10, i));
  }

  /* flange nut */
  {
    const geo = part("nut");
    const toZ = new THREE.Matrix4().makeRotationY(-Math.PI / 2);
    const rings = [[DISC_Z1 - 0.3, 12.5], [56.5, 11]].map(([x, r]) => circle(x, r, 10).map((p) => p.applyMatrix4(toZ)));
    loft(geo, rings, (i, j) => inRect(R.steel, j / 10, i));
    cap(geo, rings[1], 1, (p) => inRect(R.nut, 0.5 + p.x / 24, 0.5 - p.y / 24));
  }

  /* disc, with a wedge broken out */
  {
    const geo = part("disc");
    const polar = (r, deg) => new THREE.Vector2(r * Math.cos(deg * RAD), r * Math.sin(deg * RAD));
    const out = [];
    for (let d = 72; d <= 360; d += 18) out.push(polar(DISC_R, d));
    const arc = out.length - 1; // edges before this one are the rim
    out.push(polar(46, 11), polar(27, 29), polar(45, 48), polar(47, 63));
    const tris = THREE.ShapeUtils.triangulateShape(out, []);
    const front = (p) => [R.disc[0] + 120 + p.x * 1.92, R.disc[1] + 120 - p.y * 1.92];
    const back = (p) => inRect(R.discBack, 0.5 - p.x / 128, 0.5 - p.y / 128);
    const at = (p, z) => V(p.x, p.y, z);
    for (let [a, b, c] of tris) {
      const A = out[a];
      let B = out[b], C = out[c];
      if ((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) < 0) [B, C] = [C, B];
      geo.tri(at(A, DISC_Z1), at(B, DISC_Z1), at(C, DISC_Z1), front(A), front(B), front(C));
      geo.tri(at(A, DISC_Z0), at(C, DISC_Z0), at(B, DISC_Z0), back(A), back(C), back(B));
    }
    out.forEach((p, i) => {
      const q = out[(i + 1) % out.length];
      const r = i < arc ? R.rim : R.broke;
      const u0 = (i % 8) / 8, u1 = u0 + 1 / 8;
      geo.quad(at(p, DISC_Z0), at(q, DISC_Z0), at(q, DISC_Z1), at(p, DISC_Z1),
        inRect(r, u0, 1), inRect(r, u1, 1), inRect(r, u1, 0), inRect(r, u0, 0));
    });
  }

  /* guard: one bent sheet */
  {
    const geo = part("guard");
    // [radius, z, distance across the sheet]
    const prof = [[18, 37, 0], [67, 37, 49], [67, 53.5, 64], [55, 54.5, 76]];
    const pt = (r, z, a) => V(r * Math.cos(a), r * Math.sin(a), z);
    const uv = (s, d) => inRect(R.guard, s / GSEG, d / 76);
    for (let s = 0; s < GSEG; s++) {
      const a = lerp(G0, G1, s / GSEG), b = lerp(G0, G1, (s + 1) / GSEG);
      for (let k = 0; k < prof.length - 1; k++) {
        const [r0, z0, d0] = prof[k], [r1, z1, d1] = prof[k + 1];
        geo.quad(pt(r0, z0, a), pt(r1, z1, a), pt(r1, z1, b), pt(r0, z0, b),
          uv(s, d0), uv(s, d1), uv(s + 1, d1), uv(s + 1, d0));
      }
    }
  }

  /* side handle, screwed into the head */
  {
    const geo = part("side handle");
    const toY = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
    const rings = HANDLE.map(([x, r]) => circle(x, r, 10).map((p) => p.applyMatrix4(toY).add(V(-3, 0, 0))));
    const v = (i) => (HANDLE[i][0] - 32) / 75;
    loft(geo, rings, (i, j) => inRect(R.handle, j / 10, v(i)));
    const top = rings[rings.length - 1];
    for (let k = 1; k < top.length - 1; k++) {
      const uv = (p) => inRect(R.handle, 0.5 + (p.x + 3) / 30, 0.9 + p.z / 200);
      const tri = [top[0], top[k], top[k + 1]];
      const n = tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0]));
      if (n.y < 0) [tri[1], tri[2]] = [tri[2], tri[1]];
      geo.tri(...tri, ...tri.map(uv));
    }
  }

  /* slide switch */
  {
    const geo = part("switch");
    const a = 48 * RAD;
    const n = V(0, Math.sin(a), Math.cos(a)), t = V(0, Math.cos(a), -Math.sin(a));
    const P = (x, side, h) => V(x, 0, 0).addScaledVector(t, side).addScaledVector(n, h);
    const x0 = -135, x1 = -108;
    const lo = [P(x0 - 2, -7, 26.5), P(x1 + 2, -7, 26.5), P(x1 + 2, 7, 26.5), P(x0 - 2, 7, 26.5)];
    const hi = [P(x0, -5.5, 34), P(x1, -5.5, 35), P(x1, 5.5, 35), P(x0, 5.5, 34)];
    geo.quad(hi[0], hi[1], hi[2], hi[3], inRect(R.swTop, 0, 1), inRect(R.swTop, 1, 1), inRect(R.swTop, 1, 0), inRect(R.swTop, 0, 0));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      geo.quad(lo[i], lo[j], hi[j], hi[i], inRect(R.swSide, 0, 1), inRect(R.swSide, 1, 1), inRect(R.swSide, 1, 0), inRect(R.swSide, 0, 0));
    }
  }

  /* cord boot at the tail */
  const BOOT_END = -219;
  {
    const geo = part("cord boot");
    const rings = [[BOOT_END, 6], [-203.5, 12]].map(([x, r]) => circle(x, r, 6));
    loft(geo, rings, (i, j) => inRect(R.boot, j / 6, i));
    cap(geo, rings[0], -1, (p) => inRect(R.boot, 0.5 + p.z / 40, 0.5 + p.y / 40));
  }

  /* ---------- pose ---------- */
  const roll = new THREE.Matrix4().makeRotationX(-24 * RAD);
  // pitch so the tail of the body and the disc edge touch together
  const discLow = V(0, -DISC_R, DISC_Z0).applyMatrix4(roll);
  const tail = circle(-192, 31.5, 14).map((p) => p.applyMatrix4(roll)).reduce((a, b) => (b.y < a.y ? b : a));
  const pitch = Math.atan2(tail.y - discLow.y, discLow.x - tail.x);
  const M = new THREE.Matrix4().makeRotationY(-15 * RAD)
    .multiply(new THREE.Matrix4().makeRotationZ(pitch))
    .multiply(roll);
  M.premultiply(new THREE.Matrix4().makeScale(0.001, 0.001, 0.001));

  let minY = Infinity;
  const box = new THREE.Box3();
  for (const g of Object.values(parts)) {
    for (const p of g.p) {
      const w = p.clone().applyMatrix4(M);
      box.expandByPoint(w);
      minY = Math.min(minY, w.y);
    }
  }

  /* torn cord, in world space so it lies on the ground */
  const P0 = V(BOOT_END + 3, 0, 0).applyMatrix4(M);
  P0.y -= minY;
  const back = V(-1, 0, 0).transformDirection(M).setY(0).normalize();
  const side = V(back.z, 0, -back.x); // towards the viewer
  if (side.z < 0) side.negate();
  const r = 0.0046;
  const go = (d, s, y) => V(P0.x, 0, P0.z).addScaledVector(back, d).addScaledVector(side, s).setY(y);
  const path = new THREE.CatmullRomCurve3(
    [P0, go(0.011, 0, P0.y - 0.004), go(0.022, 0.001, P0.y * 0.42), go(0.031, 0.005, r), go(0.043, 0.015, r)],
    false, "centripetal").getSpacedPoints(5);
  for (const p of path) p.y = Math.max(p.y, r);
  const cordGeo = new Geo();
  {
    const n = 3;
    const rings = path.map((p, i) => {
      const t = (path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)])).normalize();
      const a = V(0, 1, 0).cross(t).normalize(), b = t.clone().cross(a);
      return Array.from({ length: n }, (_, j) => {
        const q = (TAU * j) / n - Math.PI / 2;
        return p.clone().addScaledVector(a, r * Math.cos(q)).addScaledVector(b, r * Math.sin(q));
      });
    });
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        cordGeo.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j],
          inRect(R.cord, j / n, i / 5), inRect(R.cord, (j + 1) / n, i / 5),
          inRect(R.cord, (j + 1) / n, (i + 1) / 5), inRect(R.cord, j / n, (i + 1) / 5));
      }
    }
    const e = rings[rings.length - 1];
    cordGeo.tri(e[0], e[1], e[2], inRect(R.cord, 0.1, 0.1), inRect(R.cord, 0.9, 0.1), inRect(R.cord, 0.5, 0.9));
    // two bare strands sticking out of the torn end
    const end = path[path.length - 1];
    const dir = end.clone().sub(path[path.length - 2]).normalize();
    const a = V(0, 1, 0).cross(dir).normalize();
    for (const [off, bend] of [[-0.0018, -0.55], [0.0019, 0.4]]) {
      const base = end.clone().addScaledVector(a, off);
      const tip = base.clone().addScaledVector(dir, 0.01).addScaledVector(a, bend * 0.009);
      tip.y = 0.0012;
      const c = [0, 1, 2].map((j) => {
        const q = (TAU * j) / 3 + Math.PI / 2;
        return base.clone().addScaledVector(a, 0.0014 * Math.cos(q)).add(V(0, 0.0014 * Math.sin(q), 0));
      });
      const mid = base.clone().lerp(tip, 0.3);
      for (let j = 0; j < 3; j++) {
        let p = c[j], q = c[(j + 1) % 3];
        const n2 = q.clone().sub(p).cross(tip.clone().sub(p));
        if (n2.dot(p.clone().add(q).multiplyScalar(0.5).sub(mid)) < 0) [p, q] = [q, p];
        cordGeo.tri(p, q, tip, inRect(R.copper, 0.2, 0.8), inRect(R.copper, 0.8, 0.8), inRect(R.copper, 0.5, 0.2));
      }
    }
    for (const p of cordGeo.p) box.expandByPoint(V(p.x, p.y + minY, p.z));
  }

  const shift = V(-(box.min.x + box.max.x) / 2, -minY, -(box.min.z + box.max.z) / 2);
  const T = new THREE.Matrix4().makeTranslation(shift).multiply(M);

  const group = new THREE.Group();
  group.name = "angle grinder";
  const add = (name, geometry, m) => {
    const mesh = new THREE.Mesh(geometry, m);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  for (const [name, g] of Object.entries(parts)) add(name, g.build(T), name === "guard" ? sheet : mat);
  add("cord", cordGeo.build(new THREE.Matrix4().makeTranslation(shift.x, 0, shift.z)), mat);
  return group;
}
