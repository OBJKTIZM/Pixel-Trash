import * as THREE from "three";

// Lever grease gun, lying flat on its barrel and lever. Built in millimetres in its own frame
// (x = length, head at +x; z = towards the lever; y = up off its side), then rolled, turned and dropped.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const S = 512;

// ---------- texture ----------
const REG = {
  barrel: [0, 0, 512, 256], head: [0, 256, 256, 128], cast: [256, 256, 128, 128], end: [384, 256, 128, 128],
  lever: [0, 384, 512, 48], rod: [0, 432, 256, 48], spout: [256, 432, 256, 48], grip: [0, 480, 256, 32], coupler: [256, 480, 256, 32],
};
const BX0 = -142, BX1 = 76, BR = 28; // barrel span along x and its radius
const HX0 = 76, HX1 = 132;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function textures() {
  const rand = rng(41);
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const base = { barrel: "#66725f", head: "#46443f", cast: "#46443f", end: "#606c5a", lever: "#77746d", rod: "#6c6a65", spout: "#6d6b66", grip: "#333230", coupler: "#55534e" };
  for (const k in REG) { g.fillStyle = base[k]; g.fillRect(...REG[k]); }

  const clip = (k, fn) => { g.save(); g.beginPath(); g.rect(...REG[k]); g.clip(); fn(...REG[k]); g.restore(); };
  const dab = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.7})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
  };
  // a cloud of small faint dabs: ragged, soft edged
  const cloud = (cx, cy, rx, ry, n, size, col, a) => {
    for (let i = 0; i < n; i++) {
      const t = rand() * TAU, r = Math.pow(rand(), 0.65);
      const s = size * (0.5 + rand());
      dab(cx + Math.cos(t) * r * rx, cy + Math.sin(t) * r * ry, s, s * 0.75, col, a * (0.6 + rand() * 0.7));
    }
  };

  const px = (x) => ((x - BX0) / (BX1 - BX0)) * 512;
  const py = (deg) => ((deg + 180) / 360) * 256;

  clip("barrel", () => {
    // rear cap crimp: soft dark seam and a light lip
    g.fillStyle = "rgba(20,22,16,0.45)"; g.fillRect(px(-126), 0, 4, 256);
    g.fillStyle = "rgba(190,196,170,0.16)"; g.fillRect(px(-128.5), 0, 4, 256);
    // knurled grip band between two turned shoulders
    const a = px(-108), b = px(-56);
    g.fillStyle = "rgba(160,162,146,0.14)"; g.fillRect(a, 0, b - a, 256);
    g.save(); g.beginPath(); g.rect(a, 0, b - a, 256); g.clip();
    g.lineWidth = 1.3;
    const stepX = 256 / 22;
    for (let i = -40; i < 60; i++) {
      for (const dir of [1, -1]) {
        g.strokeStyle = "rgba(28,32,24,0.34)";
        g.beginPath(); g.moveTo(a + i * stepX, 0); g.lineTo(a + i * stepX + dir * 256, 256); g.stroke();
      }
    }
    g.restore();
    for (const x of [a, b]) {
      g.fillStyle = "rgba(18,20,14,0.5)"; g.fillRect(x - 3, 0, 3, 256);
      g.fillStyle = "rgba(195,200,175,0.2)"; g.fillRect(x, 0, 3, 256);
    }
    // paint worn at the grip band: one soft, slightly paler rub, dull steel just under it
    const mid = (a + b) / 2;
    for (const [deg, w] of [[-10, 1], [30, 0.8], [-60, 0.7], [90, 0.45], [-130, 0.35]]) {
      cloud(mid, py(deg), 44, 30, Math.round(150 * w), 9, "128,128,115", 0.085);
    }
    // grease: one soft dark film spreading back from the head and fading away
    {
      const film = g.createImageData(512, 256), fd = film.data;
      const wob = rng(63), waves = [1, 2, 3, 5].map((f) => [f, wob() * TAU]);
      for (let y = 0; y < 256; y++) {
        const q = (y / 256) * TAU;
        const reach = 150 + waves.reduce((sum, [f, ph]) => sum + Math.sin(q * f + ph) * (16 / f), 0);
        for (let x = 0; x < 512; x++) {
          const t = Math.max(0, Math.min(1, 1 - (512 - x) / reach));
          const i = (y * 512 + x) * 4;
          fd[i] = 30; fd[i + 1] = 29; fd[i + 2] = 23;
          fd[i + 3] = 238 * Math.pow(t, 1.35) + (wob() - 0.5) * 10 * t;
        }
      }
      const fc = document.createElement("canvas");
      fc.width = 512; fc.height = 256;
      fc.getContext("2d").putImageData(film, 0, 0);
      g.drawImage(fc, 0, 0);
    }
    // the hollow of the dent gathers a little shade
    dab(px(24), py(22), 58, 30, "30,36,26", 0.3);
    dab(px(24), py(52), 50, 9, "158,166,142", 0.2);
    // print
    g.save();
    g.translate(px(-26), py(-3)); g.scale(1, 0.62);
    g.fillStyle = "rgba(196,188,160,0.86)"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 27px Arial, Helvetica, sans-serif"; g.fillText("GREASE", 0, -14);
    g.font = "bold 16px Arial, Helvetica, sans-serif"; g.fillText("400 cc  \u00b7  No. 2", 0, 13);
    g.fillRect(-52, 25, 104, 2.5);
    g.restore();
    // wear eats the print a little
    cloud(px(-10), py(1), 30, 12, 26, 4, "102,114,95", 0.5);
  });

  clip("head", (x0, y0, w, h) => {
    const hx = (x) => x0 + ((x - HX0) / (HX1 - HX0)) * w;
    // parting line and thread joint
    g.fillStyle = "rgba(12,11,9,0.5)"; g.fillRect(hx(96), y0, 3, h);
    g.fillStyle = "rgba(160,155,140,0.14)"; g.fillRect(hx(96) - 3, y0, 3, h);
    for (let y = y0; y <= y0 + h; y += 6) {
      cloud(hx(78), y, 12 + rand() * 20, 7, 20, 6, "15,13,10", 0.34);
      cloud(hx(130), y, 8 + rand() * 18, 7, 14, 5, "15,13,10", 0.32);
    }
    for (let i = 0; i < 7; i++) cloud(hx(90 + rand() * 30), y0 + rand() * h, 30, 20, 50, 10, "17,15,11", 0.13);
    // stamp
    g.save(); g.translate(hx(86), y0 + h * 0.46); g.scale(1, 0.7); g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 16px Arial, Helvetica, sans-serif";
    g.fillStyle = "rgba(10,9,7,0.7)"; g.fillText("M10", 1, 1.5);
    g.fillStyle = "rgba(150,145,130,0.45)"; g.fillText("M10", 0, 0);
    g.restore();
  });

  clip("cast", (x0, y0, w, h) => {
    for (let i = 0; i < 9; i++) cloud(x0 + rand() * w, y0 + rand() * h, 30, 30, 50, 12, "16,14,11", 0.14);
    cloud(x0 + w / 2, y0 + h / 2, 34, 34, 80, 9, "14,12,9", 0.2);
  });

  clip("end", (x0, y0, w, h) => {
    const cx = x0 + w / 2, cy = y0 + h / 2;
    g.lineWidth = 3;
    g.strokeStyle = "rgba(20,24,16,0.45)"; g.beginPath(); g.arc(cx, cy, 38, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(190,196,170,0.18)"; g.beginPath(); g.arc(cx, cy, 34.5, 0, TAU); g.stroke();
    cloud(cx, cy, 18, 18, 60, 6, "24,22,16", 0.18);
    g.fillStyle = "rgba(95,70,54,0.6)"; g.beginPath(); g.arc(cx, cy, 13, 0, TAU); g.fill();
  });

  clip("lever", (x0, y0, w, h) => {
    // front end of the lever (left of the strip) sits in the grease of the head
    cloud(x0 + 22, y0 + h / 2, 56, 40, 190, 9, "24,21,16", 0.15);
  });

  clip("rod", (x0, y0, w, h) => {
    // brown rust: a ragged film from both seats, leaving bare steel between
    for (let y = y0 - 4; y <= y0 + h + 4; y += 5) {
      cloud(x0 + 40, y, 62 + rand() * 40, 7, 60, 7, "95,71,56", 0.42);
      cloud(x0 + w - 24, y, 34 + rand() * 30, 7, 40, 7, "95,71,56", 0.4);
      cloud(x0 + 24, y, 36 + rand() * 22, 6, 25, 5, "95,70,54", 0.45);
    }
    for (let i = 0; i < 9; i++) cloud(x0 + rand() * w, y0 + rand() * h, 22, 10, 22, 4, "107,81,64", 0.3);
  });

  clip("spout", (x0, y0, w, h) => {
    cloud(x0 + 8, y0 + h / 2, 52, 40, 170, 7, "18,16,12", 0.3);
    cloud(x0 + w - 6, y0 + h / 2, 46, 40, 150, 7, "18,16,12", 0.3);
    // the kink: a tight shaded crease
    cloud(x0 + w * 0.52, y0 + h / 2, 9, 30, 50, 4, "24,22,18", 0.2);
  });

  clip("coupler", (x0, y0, w, h) => {
    for (let x = x0 + 40; x < x0 + 150; x += 9) { g.fillStyle = "rgba(14,13,10,0.45)"; g.fillRect(x, y0, 3, h); g.fillStyle = "rgba(160,156,140,0.16)"; g.fillRect(x + 3, y0, 3, h); }
    for (let i = 0; i < 6; i++) cloud(x0 + rand() * w, y0 + rand() * h, 30, 16, 40, 6, "14,12,9", 0.34);
    cloud(x0 + w - 20, y0 + h / 2, 60, 30, 120, 7, "14,12,9", 0.34);
  });

  clip("grip", (x0, y0, w, h) => {
    g.fillStyle = "rgba(0,0,0,0.3)";
    for (let x = x0 + 50; x < x0 + 190; x += 20) g.fillRect(x, y0, 4, h);
    g.fillStyle = "rgba(160,156,146,0.12)";
    for (let x = x0 + 50; x < x0 + 190; x += 20) g.fillRect(x + 4, y0, 3, h);
    cloud(x0 + w * 0.5, y0 + h * 0.5, 80, 14, 60, 6, "105,102,94", 0.1);
  });

  // grain and slow unevenness over everything
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const lattice = (cell, seed) => {
    const r = rng(seed), n = Math.ceil(S / cell) + 2, t = new Float32Array(n * n).map(() => r() * 2 - 1);
    return (x, y) => {
      const i = Math.floor(x / cell), j = Math.floor(y / cell);
      let fx = x / cell - i, fy = y / cell - j;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const q = (a, b) => t[b * n + a];
      return (q(i, j) * (1 - fx) + q(i + 1, j) * fx) * (1 - fy) + (q(i, j + 1) * (1 - fx) + q(i + 1, j + 1) * fx) * fy;
    };
  };
  const fine = lattice(2, 7), slow = lattice(38, 9), mid = lattice(13, 11);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const k = 1 + fine(x, y) * 0.065 + slow(x, y) * 0.075 + mid(x, y) * 0.028;
      const i = (y * S + x) * 4;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  // normal map: the knurl only
  const nv = document.createElement("canvas");
  nv.width = nv.height = S;
  const ng = nv.getContext("2d");
  const nimg = ng.createImageData(S, S), nd = nimg.data;
  const a = px(-108), b = px(-56), pitch = 256 / 22;
  const height = (x, y) => {
    if (y >= 256 || x < a || x > b) return 0;
    const f = (t) => { const m = ((t % pitch) + pitch) % pitch; return Math.min(1, Math.min(m, pitch - m) / 3.2); };
    return 1.5 * Math.min(f(x - a - y), f(x - a + y)) * Math.min(1, (x - a) / 3, (b - x) / 3);
  };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = V(-(height(x + 1, y) - height(x - 1, y)) / 2, (height(x, y + 1) - height(x, y - 1)) / 2, 1).normalize();
      const i = (y * S + x) * 4;
      nd[i] = (n.x * 0.5 + 0.5) * 255; nd[i + 1] = (n.y * 0.5 + 0.5) * 255; nd[i + 2] = (n.z * 0.5 + 0.5) * 255; nd[i + 3] = 255;
    }
  }
  ng.putImageData(nimg, 0, 0);
  const normalMap = new THREE.CanvasTexture(nv);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- geometry ----------
const uvAt = (reg, s, t) => {
  const [x, y, w, h] = REG[reg];
  return [(x + 0.75 + s * (w - 1.5)) / S, 1 - (y + 0.75 + t * (h - 1.5)) / S];
};

class Part {
  constructor() { this.tris = []; }
  // v: [{p, uv, n?}], out: a direction the face should look; group: smoothing group
  tri(v, out, group) {
    const n = v[1].p.clone().sub(v[0].p).cross(v[2].p.clone().sub(v[0].p));
    if (n.dot(out) < 0) { v = [v[0], v[2], v[1]]; n.negate(); }
    this.tris.push({ v, n, group });
  }
  quad(a, b, c, d, out, group) { this.tri([a, b, c], out, group); this.tri([a, c, d], out, group); }
  geometry() {
    const key = (g, p) => `${g}|${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
    const sum = new Map();
    for (const t of this.tris) t.v.forEach((v, i) => {
      const k = key(t.group, v.p);
      if (!sum.has(k)) sum.set(k, V(0, 0, 0));
      const a = t.v[(i + 1) % 3].p.clone().sub(v.p), b = t.v[(i + 2) % 3].p.clone().sub(v.p);
      sum.get(k).addScaledVector(t.n.clone().normalize(), a.angleTo(b));
    });
    const pos = [], nor = [], uv = [];
    for (const t of this.tris) for (const v of t.v) {
      const n = v.n ? v.n : sum.get(key(t.group, v.p)).clone().normalize();
      pos.push(v.p.x, v.p.y, v.p.z); nor.push(n.x, n.y, n.z); uv.push(...v.uv);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }

  // sweep a cross-section along a path lying in the x-z plane. r: per point [up, side] radii
  sweep(path, r, sides, reg, { s0 = 0, s1 = 1, capA = false, capB = false, group = "sw", section, phase = 0, sAt } = {}) {
    const up = V(0, 1, 0);
    const sec = section || Array.from({ length: sides }, (_, k) => {
      const a = phase + (k / sides) * TAU;
      return [Math.cos(a), Math.sin(a)];
    });
    const n = sec.length;
    const len = [0];
    for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
    const L = len[len.length - 1];
    const rings = path.map((p, i) => {
      const d0 = i > 0 ? p.clone().sub(path[i - 1]).normalize() : null;
      const d1 = i < path.length - 1 ? path[i + 1].clone().sub(p).normalize() : null;
      const t = (d0 && d1 ? d0.clone().add(d1) : (d0 || d1).clone()).normalize();
      const miter = d0 && d1 ? 1 / Math.max(0.5, t.dot(d0)) : 1;
      const side = t.clone().cross(up).normalize();
      return Array.from({ length: n + 1 }, (_, k) => {
        const [c, s] = sec[k % n];
        return {
          p: p.clone().addScaledVector(up, c * r[i][0]).addScaledVector(side, s * r[i][1] * miter),
          uv: uvAt(reg, sAt ? sAt[i] : s0 + (s1 - s0) * (len[i] / L), k / n),
        };
      });
    });
    for (let i = 0; i < path.length - 1; i++) {
      const c = path[i].clone().add(path[i + 1]).multiplyScalar(0.5);
      for (let k = 0; k < n; k++) {
        const a = rings[i][k], b = rings[i][k + 1], d = rings[i + 1][k], e = rings[i + 1][k + 1];
        const mid = a.p.clone().add(b.p).add(d.p).add(e.p).multiplyScalar(0.25);
        this.quad(a, b, e, d, mid.sub(c), section ? `${group}f${k}` : group);
      }
    }
    const cap = (i, j, dirFrom, capReg, capS) => {
      const out = path[i].clone().sub(path[j]);
      const vs = rings[i].slice(0, n).map((v, k) => ({ p: v.p, uv: uvAt(reg, capS + sec[k % n][0] * 0.02, 0.5 + sec[k % n][1] * 0.3) }));
      for (let k = 1; k < n - 1; k++) this.tri([vs[0], vs[k], vs[k + 1]], out, `${group}cap${i}`);
    };
    if (capA) cap(0, 1, -1, reg, s0 + 0.03);
    if (capB) cap(path.length - 1, path.length - 2, 1, reg, s1 - 0.03);
  }
}

// point on a lathe round the x axis: deg measured from +y (up) towards +z (lever side)
const rad = (x, r, deg) => {
  const a = THREE.MathUtils.degToRad(deg);
  return V(x, Math.cos(a) * r, Math.sin(a) * r);
};
const radial = (deg) => rad(0, 1, deg);
const K = Array.from({ length: 17 }, (_, k) => -180 + k * 22.5);

function barrel(part) {
  const at = (x, r, deg, n) => ({ p: rad(x, r, deg), uv: uvAt("barrel", (x - BX0) / (BX1 - BX0), (deg + 180) / 360), n });
  const band = (x0, r0, x1, r1, group, outX, smooth) => {
    for (let k = 0; k < 16; k++) {
      const a = K[k], b = K[k + 1];
      const nn = (d) => (smooth ? radial(d) : undefined);
      const out = radial((a + b) / 2).add(V(outX, 0, 0));
      part.quad(at(x0, r0, a, nn(a)), at(x0, r0, b, nn(b)), at(x1, r1, b, nn(b)), at(x1, r1, a, nn(a)), out, group);
    }
  };
  // rear cap: end face, bevel, crimped skirt, step down to the tube
  const endV = K.slice(0, 16).map((d) => ({ p: rad(-142, 26.5, d), uv: uvAt("end", 0.5 + Math.sin(d * Math.PI / 180) * 0.4, 0.5 - Math.cos(d * Math.PI / 180) * 0.4), n: V(-1, 0, 0) }));
  for (let k = 1; k < 15; k++) part.tri([endV[0], endV[k], endV[k + 1]], V(-1, 0, 0), "end");
  band(-142, 26.5, -138.5, 30, "bev", -1, false);
  band(-138.5, 30, -125, BR, "skirt", 0.15, false);

  // tube, with one smooth hollow dent let into a quarter of it
  const x0 = -125, x1 = BX1;
  for (let k = 0; k < 16; k++) {
    const a = K[k], b = K[k + 1];
    if (a >= -22.5 && b <= 67.5) continue;
    part.quad(at(x0, BR, a, radial(a)), at(x0, BR, b, radial(b)), at(x1, BR, b, radial(b)), at(x1, BR, a, radial(a)), radial((a + b) / 2), "tube");
  }
  const rows = [-18, 4, 24, 45, 67], cols = [0, 22.5, 45];
  const depth = [[0, 0, 0], [3.2, 6, 3.6], [5.6, 10.5, 6.4], [3, 5.6, 3.4], [0, 0, 0]];
  const dv = rows.map((x, i) => cols.map((d, j) => at(x, BR - depth[i][j], d, depth[i][j] ? undefined : radial(d))));
  const lo = [-22.5, 0, 22.5, 45, 67.5].map((d) => at(x0, BR, d, radial(d)));
  const hi = [-22.5, 0, 22.5, 45, 67.5].map((d) => at(x1, BR, d, radial(d)));
  const T = (a, b, c) => part.tri([a, b, c], radial(22.5), "tube");
  // the two ends of the patch
  for (const [end, row] of [[lo, dv[0]], [hi, dv[4]]]) {
    T(end[0], end[1], row[0]);
    T(end[1], end[2], row[1]); T(end[1], row[1], row[0]);
    T(end[2], end[3], row[1]); T(end[3], row[2], row[1]);
    T(end[3], end[4], row[2]);
  }
  // the hollow, diagonals turned towards its deepest point
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const a = dv[i][j], b = dv[i][j + 1], c = dv[i + 1][j + 1], d = dv[i + 1][j];
    if ((i < 2) === (j === 0)) { T(a, b, c); T(a, c, d); } else { T(a, b, d); T(b, c, d); }
  }
  // the two long sides
  for (const [e, j] of [[0, 0], [4, 2]]) {
    for (let i = 0; i < 2; i++) T(lo[e], dv[i][j], dv[i + 1][j]);
    T(lo[e], dv[2][j], hi[e]);
    for (let i = 2; i < 4; i++) T(hi[e], dv[i][j], dv[i + 1][j]);
  }
}

function head(part) {
  const at = (x, r, deg, n) => ({ p: rad(x, r, deg), uv: uvAt("head", (x - HX0) / (HX1 - HX0), (deg + 180) / 360), n });
  const prof = [[76, BR], [79, 31.5], [97, 31.5], [106, 23.5], [132, 19.5]];
  for (let i = 0; i < prof.length - 1; i++) {
    const [xa, ra] = prof[i], [xb, rb] = prof[i + 1];
    const slope = V(ra - rb, 0, 0).x / Math.hypot(ra - rb, xb - xa);
    for (let k = 0; k < 16; k++) {
      const a = K[k], b = K[k + 1];
      const out = radial((a + b) / 2).add(V(slope, 0, 0));
      part.quad(at(xa, ra, a), at(xa, ra, b), at(xb, rb, b), at(xb, rb, a), out, `h${i}`);
    }
  }
  const face = K.slice(0, 16).map((d) => ({ p: rad(132, 19.5, d), uv: uvAt("cast", 0.5 + Math.sin(d * Math.PI / 180) * 0.4, 0.5 - Math.cos(d * Math.PI / 180) * 0.4), n: V(1, 0, 0) }));
  for (let k = 1; k < 15; k++) part.tri([face[0], face[k], face[k + 1]], V(1, 0, 0), "face");

  // pump housing cast on the lever side, chamfered at the top
  const bx = [[104, 127, 17], [107, 124, 37]]; // x from, x to, z
  const corners = bx.map(([xa, xb, z], i) => {
    const w = i ? 9 : 13;
    return [V(xa, w, z), V(xb, w, z), V(xb, -w, z), V(xa, -w, z)];
  });
  const cv = (p, s, t) => ({ p, uv: uvAt("cast", s, t) });
  const [b, t] = corners;
  const outs = [V(0, 1, 0.2), V(1, 0, 0.2), V(0, -1, 0.2), V(-1, 0, 0.2)];
  for (let k = 0; k < 4; k++) {
    const l = (k + 1) % 4;
    part.quad(cv(b[k], 0.15, 0.15 + k * 0.1), cv(b[l], 0.55, 0.15 + k * 0.1), cv(t[l], 0.55, 0.45 + k * 0.1), cv(t[k], 0.15, 0.45 + k * 0.1), outs[k], `bx${k}`);
  }
  part.quad(cv(t[0], 0.5, 0.5), cv(t[1], 0.85, 0.5), cv(t[2], 0.85, 0.85), cv(t[3], 0.5, 0.85), V(0, 0, 1), "bxt");
}

// a flat-ended plate or block: ends along z are left open (they are buried)
function link(part) {
  const x0 = 88, x1 = 97, z0 = 28, z1 = 54, h = 7.5;
  const P = (x, y, z) => ({ p: V(x, y, z), uv: uvAt("spout", 0.3 + ((z - z0) / (z1 - z0)) * 0.2, 0.2 + ((x - x0) / (x1 - x0)) * 0.3) });
  part.quad(P(x0, h, z0), P(x1, h, z0), P(x1, h, z1), P(x0, h, z1), V(0, 1, 0), "lt");
  part.quad(P(x0, -h, z0), P(x1, -h, z0), P(x1, -h, z1), P(x0, -h, z1), V(0, -1, 0), "lb");
  part.quad(P(x0, -h, z0), P(x0, h, z0), P(x0, h, z1), P(x0, -h, z1), V(-1, 0, 0), "la");
  part.quad(P(x1, -h, z0), P(x1, h, z0), P(x1, h, z1), P(x1, -h, z1), V(1, 0, 0), "lc");
  part.quad(P(x0, -h, z1), P(x1, -h, z1), P(x1, h, z1), P(x0, h, z1), V(0, 0, 1), "le");
}

export default function make() {
  const { map, normalMap } = textures();
  const paint = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.68, metalness: 0.18, name: "paint" });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.42, name: "steel" });

  const body = new Part(), cast = new Part(), lever = new Part(), grip = new Part(), rod = new Part(), spout = new Part();
  barrel(body);
  head(cast);

  // plunger and link that carry the lever
  cast.sweep([V(114, 0, 35), V(114, 0, 50)], [[6.5, 6.5], [6.5, 6.5]], 6, "spout", { s0: 0.3, s1: 0.45, group: "pl" });
  link(cast);

  // lever: one flat bar with bevelled edges, cranked out to the hand
  const bar = [[1, 0.55], [1, -0.55], [0.45, -1], [-0.45, -1], [-1, -0.55], [-1, 0.55], [-0.45, 1], [0.45, 1]];
  const hex = [[1, 0], [0.55, -1], [-0.55, -1], [-1, 0], [-0.55, 1], [0.55, 1]];
  const lp = [V(123, 0, 49), V(92, 0, 50), V(36, 0, 55), V(8, 0, 65), V(-80, 0, 105)];
  lever.sweep(lp, lp.map(() => [6.5, 4.2]), 6, "lever", { section: hex, capA: true, group: "lv" });
  // hand grip: a swelling oval sleeve
  grip.sweep(
    [V(-74, 0, 103.5), V(-101, 0, 108), V(-147, 0, 108)],
    [[8, 8], [13.5, 12], [10, 9]], 10, "grip", { capA: true, capB: true, group: "gr" });

  // pull rod, its seat on the cap, and the T
  rod.sweep([V(-141.8, 0, 0), V(-187, 0, 0)], [[4.8, 4.8], [4.8, 4.8]], 5, "rod", { group: "pr" });
  rod.sweep([V(-189, 0, -28), V(-189, 0, 28)], [[6, 6], [6, 6]], 6, "rod", { s0: 0.7, s1: 1, capA: true, capB: true, group: "tee" });

  // spout: rigid tube knocked crooked, then the nozzle coupler
  spout.sweep([V(131.8, 0, -3), V(160, 0, -4.5), V(181, 0, -25)],
    [[4.6, 4.6], [5.2, 3.3], [4.6, 4.6]], 5, "spout", { group: "tb" });
  spout.sweep([V(132, 0, -3), V(138, 0, -3.15)], [[8, 8], [8, 8]], 6, "coupler", { s0: 0, s1: 0.12, capB: true, group: "nut" });
  const c0 = V(179, 0, -23), dir = V(1, 0, -1).normalize();
  const along = (d) => c0.clone().addScaledVector(dir, d);
  spout.sweep([along(0), along(14), along(18.5)], [[8, 8], [8, 8], [5, 5]], 6, "coupler", { s0: 0.1, s1: 0.95, capA: true, capB: true, group: "cp" });

  const meshes = [
    ["barrel", body, paint], ["head", cast, metal], ["lever", lever, metal], ["grip", grip, paint], ["pull_rod", rod, metal], ["spout", spout, metal],
  ].map(([name, part, mat]) => {
    const m = new THREE.Mesh(part.geometry(), mat);
    m.name = name;
    return m;
  });

  // settle: barrel and lever grip both on the ground, then turn the head a little to the front
  const pitch = new THREE.Matrix4().makeRotationZ(Math.atan2(1.5, 222));
  const lowest = (names, m) => {
    let y = Infinity;
    const p = V(0, 0, 0);
    for (const mesh of meshes) {
      if (!names.includes(mesh.name)) continue;
      const a = mesh.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) y = Math.min(y, p.fromBufferAttribute(a, i).applyMatrix4(m).y);
    }
    return y;
  };
  let lo = 0, hi = 0.6;
  for (let i = 0; i < 40; i++) {
    const t = (lo + hi) / 2;
    const m = pitch.clone().multiply(new THREE.Matrix4().makeRotationX(t));
    if (lowest(["grip"], m) > lowest(["barrel", "head"], m)) lo = t; else hi = t;
  }
  const lay = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(-15)).multiply(pitch).multiply(new THREE.Matrix4().makeRotationX(lo));
  const box = new THREE.Box3();
  for (const m of meshes) { m.geometry.applyMatrix4(lay); m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const c = box.getCenter(V(0, 0, 0));
  const group = new THREE.Group();
  group.name = "grease_gun";
  for (const m of meshes) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.scale(0.001, 0.001, 0.001);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
