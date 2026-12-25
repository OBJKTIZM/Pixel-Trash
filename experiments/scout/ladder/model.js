import * as THREE from "three";

// One section of an aluminium ladder, lying flat along X: feet at +X, caps at -X.
const H = 0.075, F = 0.028, TW = 0.004, T = 0.006;   // rail: depth, flange, web, flange thickness
const IN = 0.182;                                    // |z| of a rail's inner web face
const RR = 0.016, SIDES = 10;                        // rung radius
const RUNG_X = [...Array(8)].map((_, i) => -1.05 + 0.3 * i);
const TORN = 4;                                      // torn out of the near rail
const BEND0 = -0.74, BEND_A = 0.1;
const bend = x => x < BEND0 ? BEND_A * ((BEND0 - x) / (BEND0 + 1.2)) ** 2 : 0;
const slope = x => x < BEND0 ? -2 * BEND_A * (BEND0 - x) / (BEND0 + 1.2) ** 2 : 0;
const droop = x => x < BEND0 ? 0.0155 * ((BEND0 - x) / (BEND0 + 1.205)) ** 2 : 0;
const LABEL = { x0: -0.425, x1: -0.175, y0: 0.007, y1: 0.069 };

// ground plane under the three points it rests on
const GB = 0.004 / 2.4, GC = -0.012 / 0.38, GMIN = -GB * 1.2 + GC * 0.21;

// ---------- texture layout (pixels) ----------
const S = 1024, PXM = S / 2.5;
const uAt = x => (x + 1.25) * PXM;
// per rail: face rows [top, height, v0, v1] (v in metres across the face)
function rows(base) {
  return {
    inner: [base + 2, 66, 0, H],
    chan: [base + 72, 58, T, H - T],
    top: [base + 134, 30, 0, F],
    under: [base + 168, 24, TW, F],
    floor: [base + 196, 26, TW, F],
    bottom: [base + 226, 20, 0, F],
    tip: [base + 250, 8, 0, T],
  };
}
const RAIL = { near: rows(0), far: rows(262) };
const R_LABEL = [4, 530, 384, 92];
const R_RUBBER = [396, 530, 120, 92];
const R_PLASTIC = [524, 530, 120, 92];
const R_END = [652, 530, 92, 92];
const R_SOLE = [756, 530, 120, 92];
const R_BARE = [884, 530, 130, 92];
const rungRect = i => [4 + (i % 2) * 512, 632 + Math.floor(i / 2) * 72, 504, 66];

// ---------- painting ----------
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

  const ALU = "#868885";
  g.fillStyle = ALU; g.fillRect(0, 0, S, S);
  const fill = (r, col) => { g.fillStyle = col; g.fillRect(r[0] - 4, r[1] - 4, r[2] + 8, r[3] + 8); };
  fill(R_RUBBER, "#242321"); fill(R_SOLE, "#242321"); fill(R_PLASTIC, "#464644");

  // fine grain and slow unevenness
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const lattice = (cell) => {
    const n = Math.ceil(S / cell) + 2, a = [];
    for (let i = 0; i < n * n; i++) a.push(rnd() * 2 - 1);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
      const tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const p = a[iy * n + ix], q = a[iy * n + ix + 1], r = a[(iy + 1) * n + ix], s = a[(iy + 1) * n + ix + 1];
      return p + (q - p) * sx + (r - p + (p - q - r + s) * sx) * sy;
    };
  };
  const big = lattice(70), mid = lattice(17), fine = lattice(2);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, n = big(x, y) * 7 + mid(x, y) * 3.5 + fine(x, y) * 6;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.95;
  }
  g.putImageData(img, 0, 0);

  // draw in metres inside a rectangle
  const inRect = (r, u0, u1, v0, v1, fn) => {
    g.save();
    g.beginPath(); g.rect(r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4); g.clip();
    const sx = r[2] / (u1 - u0), sy = r[3] / (v1 - v0);
    g.setTransform(sx, 0, 0, -sy, r[0] - u0 * sx, r[1] + r[3] + v0 * sy);
    fn();
    g.restore();
  };
  const face = (rail, f, fn) => {
    const [top, h, v0, v1] = RAIL[rail][f];
    inRect([0, top, S, h], -1.25, 1.25, v0, v1, fn);
  };
  const dot = (x, y, r, col, a) => {
    g.globalAlpha = a; g.fillStyle = col;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
  };
  const cloud = (x, y, rx, ry, n, col, a, r0, r1) => {
    for (let i = 0; i < n; i++) {
      const gx = gauss(), gy = gauss();
      dot(x + gx * rx, y + gy * ry, rr(r0, r1), col, a * rr(0.4, 1));
    }
  };
  // white-grey oxide bloom: faint haze with a grainy heart
  const bloom = (x, y, rx, ry, k = 1) => {
    cloud(x, y, rx * 1.2, ry * 1.2, 70 * k, "#a0a39d", 0.13, 0.006, 0.014);
    for (let j = 0; j < 5; j++)
      cloud(x + gauss() * rx, y + gauss() * ry, rx * 0.35, ry * 0.45, 75 * k, "#a8aaa2", 0.29, 0.0015, 0.005);
    cloud(x, y, rx, ry, 40 * k, "#6b6b66", 0.25, 0.001, 0.0022);
  };
  // continuous ragged band of dirt along v = y0, reaching up by about h
  const dirt = (x0, x1, y0, h, k = 1) => {
    let lv = 1;
    for (let x = x0; x < x1; x += 0.006) {
      lv = Math.min(1.9, Math.max(0.3, lv + rr(-0.22, 0.22)));
      const ends = Math.min(1, (x - x0) / 0.12, (x1 - x) / 0.12);
      for (let j = 0; j < 3; j++)
        dot(x + rr(-0.006, 0.006), y0 + rnd() * h * lv * ends * 0.5, rr(0.005, 0.011), "#544a3a", 0.16 * k);
      for (let j = 0; j < 5; j++)
        dot(x + rr(-0.006, 0.006), y0 + Math.pow(rnd(), 1.6) * h * lv * ends, rr(0.0018, 0.005),
          rnd() < 0.7 ? "#514737" : "#6a604c", 0.2 * k);
    }
  };
  // swaged rung end seen in the channel, or the collar on the inner face
  const swage = (x, y, open) => {
    dot(x, y - 0.0025, 0.022, "#4d4c47", 0.55);
    dot(x, y + 0.0025, 0.021, "#b4b5af", 0.75);
    dot(x, y, 0.0195, "#8a8b86", 1);
    if (open) {
      dot(x, y, 0.0115, "#6a6963", 1);
      dot(x, y - 0.002, 0.0085, "#585750", 1);
    }
    cloud(x, y - 0.012, 0.016, 0.009, 40, "#564c3b", 0.25, 0.002, 0.005);
  };
  const torn = (x, y) => {
    cloud(x, y, 0.02, 0.018, 40, "#5a564e", 0.2, 0.004, 0.009);
    const path = (scale, dx, dy) => {
      g.beginPath();
      const k = [1.06, 0.94, 1.02, 1.28, 1.0, 0.9, 1.04, 0.96, 1.2, 0.92, 1.05, 0.95];
      k.forEach((m, i) => {
        const a = i / k.length * Math.PI * 2;
        g.lineTo(x + dx + Math.cos(a) * 0.019 * m * scale, y + dy + Math.sin(a) * 0.019 * m * scale);
      });
      g.fill();
    };
    g.fillStyle = "#a3a49e"; path(1.14, 0, 0);
    g.fillStyle = "#3b3a35"; path(1, 0, 0);
    g.fillStyle = "#2f2e2a"; path(0.7, 0, 0.003);
    g.strokeStyle = "#48463f";
    for (const [a, l] of [[0.8, 0.022], [3.7, 0.016]]) {
      let px = x + Math.cos(a) * 0.019, py = y + Math.sin(a) * 0.019;
      for (let s = 0; s < 4; s++) {
        g.lineWidth = 0.0022 * (1 - s / 4.3);
        g.beginPath(); g.moveTo(px, py);
        px += Math.cos(a + rr(-0.5, 0.5)) * l / 4; py += Math.sin(a + rr(-0.5, 0.5)) * l / 4;
        g.lineTo(px, py); g.stroke();
      }
    }
  };
  const line = (x0, x1, v, w, col, a) => {
    g.globalAlpha = a; g.fillStyle = col; g.fillRect(x0, v - w / 2, x1 - x0, w); g.globalAlpha = 1;
  };

  for (const rail of ["near", "far"]) {
    const isNear = rail === "near";
    face(rail, "inner", () => {
      line(-1.25, 1.25, H - 0.0085, 0.0022, "#b3b4ae", 0.5);
      line(-1.25, 1.25, H - 0.011, 0.0022, "#5c5c57", 0.45);
      RUNG_X.forEach((x, i) => { if (!(isNear && i === TORN)) swage(x, H / 2, false); });
      dirt(-1.2, -0.62, 0, 0.014, 0.8);
      dirt(0.5, 1.2, 0, 0.018, 0.8);
      if (isNear) torn(RUNG_X[TORN], H / 2);
    });
    face(rail, "chan", () => {
      dirt(-1.18, isNear ? -0.1 : 0.35, T, 0.024);
      dirt(isNear ? 0.35 : 0.55, 1.2, T, 0.02);
      RUNG_X.forEach((x, i) => { if (!(isNear && i === TORN)) swage(x, H / 2, true); });
      if (isNear) torn(RUNG_X[TORN], H / 2);
      line(-1.25, 1.25, H - T - 0.003, 0.006, "#4e4d48", 0.3);
    });
    face(rail, "floor", () => {
      dirt(-1.2, 1.2, TW, 0.016, 0.8);
      for (const x of [-0.93, -0.3, 0.72, 1.02]) cloud(x, 0.014, 0.09, 0.008, 160, "#5b503e", 0.3, 0.002, 0.008);
    });
    face(rail, "under", () => { dirt(-1.2, -0.7, TW, 0.008, 0.6); dirt(0.65, 1.2, TW, 0.008, 0.6); });
    face(rail, "top", () => {
      // extrusion groove with a soft light and dark edge
      line(-1.25, 1.25, 0.0175, 0.002, "#b0b1ab", 0.5);
      line(-1.25, 1.25, 0.0152, 0.0024, "#55554f", 0.45);
      const spots = isNear
        ? [[-0.98, 0.13, 1.6], [0.62, 0.075, 1], [1.05, 0.04, 0.5]]
        : [[-0.82, 0.09, 1], [0.03, 0.05, 0.6], [0.98, 0.14, 1.6]];
      for (const [x, w, k] of spots) bloom(x, rr(0.008, 0.02), w, 0.01, k);
    });
    face(rail, "bottom", () => { dirt(-1.2, 1.2, 0, 0.02, 0.6); });
  }
  face("near", "inner", () => bloom(-0.92, 0.05, 0.11, 0.018, 1.2));
  face("near", "chan", () => { bloom(-0.83, 0.047, 0.1, 0.014, 1); bloom(0.66, 0.045, 0.08, 0.012, 0.7); });
  face("far", "inner", () => { bloom(0.93, 0.047, 0.15, 0.018, 1.5); bloom(-0.88, 0.055, 0.09, 0.013, 0.8); });

  // where the far foot was: a dirty band and two rivet holes
  for (const [f, y] of [["inner", H / 2], ["chan", H / 2], ["top", F / 2]]) face("far", f, () => {
    const [, , v0, v1] = RAIL.far[f];
    for (let i = 0; i < 260; i++)
      dot(rr(1.14, 1.2), rr(v0, v1), rr(0.002, 0.007), "#544b3b", 0.17);
    for (let i = 0; i < 50; i++)
      dot(1.137 + gauss() * 0.004, rr(v0, v1), rr(0.0015, 0.004), "#4a4234", 0.35);
    for (const x of [1.158, 1.184]) {
      dot(x, y - 0.0012, 0.0062, "#b2b3ad", 0.8);
      dot(x, y, 0.0052, "#35342f", 1);
    }
  });

  // label, on the far rail's inner web
  {
    const [x, y, w, h] = R_LABEL;
    g.save(); g.beginPath(); g.rect(x - 3, y - 3, w + 6, h + 6); g.clip();
    g.fillStyle = "#9a8658"; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    for (let i = 0; i < 500; i++) dot(x + rr(0, w), y + rr(0, h), rr(3, 12), rnd() < 0.5 ? "#aa9a72" : "#857450", 0.14);
    g.fillStyle = "#2f2c24"; g.strokeStyle = "#2f2c24";
    g.lineWidth = 6; g.lineJoin = "round";
    g.beginPath(); g.moveTo(x + 41, y + 17); g.lineTo(x + 72, y + 74); g.lineTo(x + 10, y + 74); g.closePath(); g.stroke();
    g.fillRect(x + 38, y + 36, 7, 22); g.fillRect(x + 38, y + 62, 7, 7);
    g.font = "bold 45px Arial, sans-serif"; g.textBaseline = "alphabetic";
    g.fillText("MAX 115 kg", x + 84, y + 45, w - 96);
    g.font = "bold 31px Arial, sans-serif";
    g.fillText("FIRM GROUND", x + 84, y + 80, w - 96);
    for (let i = 0; i < 220; i++) dot(x + w - 20 + gauss() * 70, y + h - 2 + gauss() * 26, rr(1.5, 5), "#8b8b83", 0.13);
    for (let i = 0; i < 200; i++) dot(x + 150 + gauss() * 60, y + 4 + gauss() * 16, rr(1.5, 5), "#ada48a", 0.13);
    for (let i = 0; i < 160; i++) dot(x + rr(0, w), y + h - Math.abs(gauss()) * 14, rr(1, 4), "#564c38", 0.25);
    // one torn corner showing bare metal
    g.fillStyle = ALU;
    g.beginPath(); g.moveTo(x + w + 4, y + h + 4);
    for (const [a, b] of [[-30, 4], [-22, -5], [-19, -12], [-9, -11], [-7, -21], [4, -27]]) g.lineTo(x + w + a, y + h + b);
    g.fill();
    g.restore();
  }

  // rungs: u along the length, v around (0.5 is the top)
  for (let i = 0; i < 8; i++) {
    const r = rungRect(i), L = 0.37, C = 0.1;
    inRect(r, 0, L, 0, C, () => {
      for (const v of [0.038, 0.05, 0.062]) {
        line(0.02, L - 0.02, v + 0.0016, 0.0022, "#b4b5af", 0.6);
        line(0.02, L - 0.02, v - 0.0012, 0.0028, "#52524d", 0.55);
      }
      for (const end of [0, L]) {
        const n = rr(50, 190), reach = rr(0.03, 0.07);   // no two joints alike
        for (let k = 0; k < n; k++)
          dot(end + Math.abs(gauss()) * reach * (end ? -1 : 1), rr(0, C), rr(0.002, 0.006), "#544a39", 0.18);
      }
      cloud(L / 2 + rr(-0.05, 0.05), 0.05, 0.07, 0.012, 60, "#a6a8a2", 0.12, 0.004, 0.009);
      if (i === 2) bloom(0.09, 0.052, 0.04, 0.02, 0.8);
      if (i === 6 || i === 1) {
        const at = i === 1 ? [[0.215, 0.052, 0.062], [0.11, 0.064, 0.022]] : [[0.13, 0.048, 0.07], [0.26, 0.058, 0.03]];
        for (const [x, v, s] of at) {
          const cols = "#b4aa90";
          for (let k = 0; k < 7; k++) {
            const cx = x + gauss() * s * 0.85, cy = v + gauss() * 0.02, cr = rr(0.008, 0.017) * Math.min(1.5, s / 0.05 + 0.35);
            dot(cx, cy, cr * 0.75, cols, 0.9);
            for (let m = 0; m < 30; m++) {
              const a = rr(0, 7);
              dot(cx + Math.cos(a) * cr * rr(0.5, 1), cy + Math.sin(a) * cr * rr(0.5, 1), rr(0.0015, 0.004), cols, 0.75);
            }
          }
          for (let k = 0; k < 16; k++) dot(x + gauss() * s * 2.2, v + gauss() * 0.04, rr(0.001, 0.003), cols, 0.8);
          cloud(x, v, s * 0.8, 0.014, 80, "#857d69", 0.22, 0.001, 0.004);   // grime over the old paint
        }
      }
      if (i === TORN) cloud(L, 0.05, 0.015, 0.05, 90, "#54524b", 0.3, 0.002, 0.006);
    });
  }

  // torn tube end: thin wall, dim inside
  {
    const [x, y, w, h] = R_END, cx = x + w / 2, cy = y + h / 2;
    dot(cx, cy, w / 2 + 4, "#999a94", 1);
    dot(cx, cy, w * 0.39, "#43423d", 1);
    dot(cx + 3, cy - 5, w * 0.27, "#33322e", 1);
  }
  // bare channel end
  {
    const [x, y, w, h] = R_BARE;
    for (let i = 0; i < 180; i++) dot(x + rr(0, w), y + h - Math.abs(gauss()) * h * 0.5, rr(2, 7), "#564c3a", 0.22);
  }
  // rubber: dust near the ground, tread on the sole
  {
    const [x, y, w, h] = R_RUBBER;
    for (let i = 0; i < 200; i++) dot(x + rr(0, w), y + h - Math.abs(gauss()) * 30, rr(2, 7), "#77736a", 0.07);
    for (const k of [0.3, 0.55, 0.8]) {
      g.fillStyle = "#4a4945"; g.fillRect(x + w * k - 3, y, 3, h);
      g.fillStyle = "#1f1e1c"; g.fillRect(x + w * k, y, 4, h);
    }
    const [sx, sy, sw, sh] = R_SOLE;
    for (let j = 0; j < 5; j++) {
      g.fillStyle = "#514f4a"; g.fillRect(sx + 8, sy + 10 + j * 16, sw - 16, 3);
      g.fillStyle = "#1c1b19"; g.fillRect(sx + 8, sy + 13 + j * 16, sw - 16, 6);
    }
    for (let i = 0; i < 200; i++) dot(sx + sw / 2 + gauss() * 50, sy + sh / 2 + gauss() * 36, rr(2, 6), "#7d786c", 0.13);
  }
  {
    const [x, y, w, h] = R_PLASTIC;
    for (let i = 0; i < 200; i++) dot(x + rr(0, w), y + rr(0, h), rr(2, 8), "#77746b", 0.07);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function builder() {
  const pos = [], nor = [], uv = [];
  // corners: [point, [px, py], normal?]; wound to face along `out`
  const tri = (a, b, c, out) => {
    const n = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]));
    if (n.dot(out) < 0) { [b, c] = [c, b]; n.negate(); }
    n.normalize();
    for (const [p, t, vn] of [a, b, c]) {
      pos.push(p.x, p.y, p.z);
      const m = vn || n;
      nor.push(m.x, m.y, m.z);
      uv.push(t[0] / S, 1 - t[1] / S);
    }
  };
  const quad = (a, b, c, d, out) => { tri(a, b, c, out); tri(a, c, d, out); };
  const mesh = (name, mat) => {
    // settle onto the ground
    for (let i = 0; i < pos.length; i += 3) pos[i + 1] -= GB * pos[i] + GC * pos[i + 2] + GMIN;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  };
  return { tri, quad, mesh };
}

// a point on a rail: x along it, w outward from the inner web face, y up
function railPoint(near, x, w, y) {
  if (!near) return V(x, y, -IN - w);
  const s = slope(x), l = Math.hypot(1, s);
  return V(x - s / l * w, y - droop(x), IN + bend(x) + w / l);
}
const sideDir = (near, x) => near ? V(-slope(x), 0, 1).normalize() : V(0, 0, -1);

const PROFILE = [[0, 0], [F, 0], [F, T], [TW, T], [TW, H - T], [F, H - T], [F, H], [0, H]];
const EDGES = [ // face row, outward (w, y)
  ["bottom", 0, -1], ["tip", 1, 0], ["floor", 0, 1], ["chan", 1, 0],
  ["under", 0, -1], ["tip", 1, 0], ["top", 0, 1], ["inner", -1, 0],
];
const rowPx = (row, v) => row[0] + row[1] * (1 - (v - row[2]) / (row[3] - row[2]));
const rectPx = (r, a, b) => [r[0] + a * r[2], r[1] + b * r[3]];

function rail(B, near, xs) {
  const R = RAIL[near ? "near" : "far"];
  EDGES.forEach(([f, ow, oy], e) => {
    const p = PROFILE[e], q = PROFILE[(e + 1) % 8], row = R[f];
    // v across the face: height for upright faces, width for flat ones; tips run 0..T
    const v = c => f === "tip" ? (e === 1 ? c[1] : c[1] - (H - T)) : ow ? c[1] : c[0];
    const stops = !near && f === "inner" ? [xs[0], LABEL.x1, LABEL.x0, xs[1]] : xs;   // this rail runs +X to -X
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i], b = stops[i + 1];
      const out = sideDir(near, (a + b) / 2).multiplyScalar(ow).add(V(0, oy, 0));
      const isLabel = !near && f === "inner" && i === 1;
      // the label strip lifts its own patch of texture onto this stretch of web
      const t = (x, c) => isLabel
        ? rectPx(R_LABEL, (x - LABEL.x0) / (LABEL.x1 - LABEL.x0), (LABEL.y1 - c[1]) / (LABEL.y1 - LABEL.y0))
        : [uAt(x), rowPx(row, v(c))];
      const P = (x, c) => [railPoint(near, x, c[0], c[1]), t(x, c)];
      if (isLabel) {
        // grey margin above and below the label
        const g = (x, y) => [railPoint(near, x, 0, y), [uAt(x), rowPx(row, y)]];
        const l = (x, y) => [railPoint(near, x, 0, y), t(x, [0, y])];
        B.quad(g(a, 0), g(b, 0), g(b, LABEL.y0), g(a, LABEL.y0), out);
        B.quad(l(a, LABEL.y0), l(b, LABEL.y0), l(b, LABEL.y1), l(a, LABEL.y1), out);
        B.quad(g(a, LABEL.y1), g(b, LABEL.y1), g(b, H), g(a, H), out);
      } else B.quad(P(a, p), P(b, p), P(b, q), P(a, q), out);
    }
  });
}

// a foot or cap: rectangles [x, w0, w1, y0, y1] lofted along the rail
function boot(B, near, rings, rect, endRect) {
  const ring = ([x, w0, w1, y0, y1]) => [[w0, y0], [w1, y0], [w1, y1], [w0, y1]].map(([w, y]) => railPoint(near, x, w, y));
  const R = rings.map(ring), along = Math.sign(rings[rings.length - 1][0] - rings[0][0]);
  for (let i = 0; i < R.length - 1; i++) {
    const step = Math.abs(rings[i + 1][0] - rings[i][0]) < 0.004;
    const v0 = i / (R.length - 1), v1 = (i + 1) / (R.length - 1);
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      let out = [V(0, -1, 0), sideDir(near, rings[i][0]), V(0, 1, 0), sideDir(near, rings[i][0]).negate()][k].clone();
      if (step) out = V(-along, 0, 0);
      B.quad([R[i][k], rectPx(rect, v0, 0.95)], [R[i + 1][k], rectPx(rect, v1, 0.95)],
        [R[i + 1][j], rectPx(rect, v1, 0.05)], [R[i][j], rectPx(rect, v0, 0.05)], out);
    }
  }
  const cap = (r, dir, rc) => B.quad([r[0], rectPx(rc, 0.05, 0.95)], [r[1], rectPx(rc, 0.95, 0.95)],
    [r[2], rectPx(rc, 0.95, 0.05)], [r[3], rectPx(rc, 0.05, 0.05)], V(dir, 0, 0));
  cap(R[0], -along, rect);
  cap(R[R.length - 1], along, endRect);
}

// a round rung along a path, open at both ends inside the rail webs
function tube(B, path, rect, endCap) {
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const total = len[len.length - 1];
  const tan = path.map((p, i) => path[Math.min(i + 1, path.length - 1)].clone().sub(p).normalize()
    .add(p.clone().sub(path[Math.max(i - 1, 0)]).normalize()).normalize());
  const rings = path.map((p, i) => {
    const side = V(0, 1, 0).cross(tan[i]).normalize(), up = tan[i].clone().cross(side);
    return [...Array(SIDES + 1)].map((_, k) => {
      const a = -Math.PI / 2 + k / SIDES * Math.PI * 2;
      const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      return [p.clone().addScaledVector(n, RR), rectPx(rect, len[i] / total, 1 - k / SIDES), n];
    });
  });
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < SIDES; k++) {
    const a = rings[i][k], b = rings[i + 1][k], c = rings[i + 1][k + 1], d = rings[i][k + 1];
    B.quad(a, b, c, d, a[2].clone().add(d[2]));
  }
  if (endCap) {
    const i = path.length - 1;
    const pts = rings[i].slice(0, SIDES).map(([p], k) => {
      const a = -Math.PI / 2 + k / SIDES * Math.PI * 2;
      return [p, rectPx(R_END, 0.5 + 0.5 * Math.cos(a), 0.5 - 0.5 * Math.sin(a))];
    });
    for (let k = 1; k < SIDES - 1; k++) B.tri(pts[0], pts[k], pts[k + 1], tan[i]);
  }
}

export default function make() {
  const map = paint();
  const alu = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const soft = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });
  const root = new THREE.Group();
  const ladder = new THREE.Group();
  ladder.name = "ladder";

  // rails
  let B = builder();
  const bendXs = [1.15, BEND0];
  for (let i = 1; i <= 7; i++) bendXs.push(BEND0 + (-1.18 - BEND0) * i / 7);
  rail(B, true, bendXs);
  ladder.add(B.mesh("rail_bent", alu));
  B = builder();
  rail(B, false, [1.2, -1.18]);
  // bare end where the foot was
  {
    const tris = THREE.ShapeUtils.triangulateShape(PROFILE.map(([w, y]) => new THREE.Vector2(w, y)), []);
    for (const t of tris) {
      const [a, b, c] = t.map(i => {
        const [w, y] = PROFILE[i];
        return [railPoint(false, 1.2, w, y), rectPx(R_BARE, w / F, 1 - y / H)];
      });
      B.tri(a, b, c, V(1, 0, 0));
    }
  }
  ladder.add(B.mesh("rail_straight", alu));

  // rungs
  B = builder();
  RUNG_X.forEach((x, i) => {
    if (i !== TORN) tube(B, [V(x, H / 2, -IN - 0.002), V(x, H / 2 - droop(x), IN + bend(x) + 0.002)], rungRect(i));
  });
  ladder.add(B.mesh("rungs", alu));

  // the torn rung: still held at the far rail, its free end resting on the ground
  B = builder();
  {
    const x = RUNG_X[TORN];
    const end = (ex, ez) => V(ex, RR * 1.004 + GMIN + GB * ex + GC * ez, ez);
    tube(B, [V(x, H / 2, -IN - 0.002), V(x + 0.035, 0.031, -0.015), end(x + 0.15, 0.125)], rungRect(TORN), true);
  }
  ladder.add(B.mesh("loose_rung", alu));

  // one rubber foot left, on the near rail
  B = builder();
  boot(B, true, [
    [1.128, -0.004, F + 0.004, -0.003, H + 0.003],
    [1.182, -0.006, F + 0.006, -0.005, H + 0.005],
    [1.183, -0.015, F + 0.015, -0.012, H + 0.013],
    [1.214, -0.015, F + 0.015, -0.012, H + 0.013],
    [1.226, -0.006, F + 0.006, -0.005, H + 0.004],
  ], R_RUBBER, R_SOLE);
  ladder.add(B.mesh("foot", soft));

  // plastic caps
  for (const near of [true, false]) {
    B = builder();
    boot(B, near, [
      [-1.162, -0.003, F + 0.003, -0.004, H + 0.004],
      [-1.205, -0.003, F + 0.003, -0.004, H + 0.004],
      [-1.218, 0.003, F - 0.003, 0.004, H - 0.004],
    ], R_PLASTIC, R_PLASTIC);
    ladder.add(B.mesh(near ? "cap_bent_rail" : "cap", soft));
  }

  // foot end a little towards +Z, then centred on the origin
  ladder.rotation.y = -15 * Math.PI / 180;
  root.add(ladder);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true);
  const c = box.getCenter(V(0, 0, 0));
  ladder.position.set(-c.x, -box.min.y, -c.z);
  return root;
}
