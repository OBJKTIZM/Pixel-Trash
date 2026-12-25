import * as THREE from "three";

// A junk desk telephone: wedge body, cradle across the top, handset knocked askew.
// Everything below is written in millimetres and scaled to metres at the end.

const S = 512;
// atlas regions: x, y, w, h in canvas pixels
const R = {
  slope: [0, 0, 376, 216],
  frac: [376, 0, 136, 136],
  horn: [376, 136, 136, 48],
  cord: [376, 184, 136, 32],
  deck: [0, 216, 240, 152],
  hand: [240, 216, 272, 200],
  wall: [0, 416, 512, 96],
};

const topY = (z) => z >= 0 ? 31 + (101.5 - z) * (37 / 101.5)
  : z <= -10 ? 72 + (z + 10) * (2 / 91.5) : 68 - z * 0.4;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvIn = (r, a, b) => [(r[0] + a * r[2]) / S, 1 - (r[1] + b * r[3]) / S];
const clamp01 = (t) => Math.min(1, Math.max(0, t));

// ---------- triangle collector ----------
function Builder() {
  const tris = []; // { p:[3], uv:[3], g:smoothing group }
  const add = (p, uv, hint, g) => {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (hint && n.dot(hint) < 0) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; }
    tris.push({ p, uv, g });
  };
  // planar-ish polygon, outward direction given
  const poly = (pts, uvf, hint, g = 0) => {
    const ax = Math.abs(hint.x), ay = Math.abs(hint.y), az = Math.abs(hint.z);
    const flat = pts.map((v) => ay >= ax && ay >= az ? new THREE.Vector2(v.x, v.z)
      : ax >= az ? new THREE.Vector2(v.z, v.y) : new THREE.Vector2(v.x, v.y));
    for (const f of THREE.ShapeUtils.triangulateShape(flat.slice(), []))
      add(f.map((i) => pts[i]), f.map((i) => uvf(pts[i])), hint, g);
  };
  // area weighted normals, split at folds
  const geometry = (crease) => {
    const faces = tris.map((t) => t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])));
    const key = (v) => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
    const at = new Map();
    tris.forEach((t, i) => t.p.forEach((v) => {
      const k = key(v); if (!at.has(k)) at.set(k, []); at.get(k).push(i);
    }));
    const pos = [], nor = [], uv = [], cos = Math.cos(crease * Math.PI / 180);
    tris.forEach((t, i) => {
      const own = faces[i].clone().normalize();
      t.p.forEach((v, c) => {
        const n = V(0, 0, 0);
        for (const j of at.get(key(v)))
          if (j === i || (tris[j].g === t.g && t.g >= 0 && faces[j].clone().normalize().dot(own) > cos)) n.add(faces[j]);
        n.normalize();
        pos.push(v.x / 1000, v.y / 1000, v.z / 1000);
        nor.push(n.x, n.y, n.z);
        uv.push(...t.uv[c]);
      });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { add, poly, geometry, tris };
}

// ---------- body ----------
function body(B) {
  const names = ["F0", "F1", "S", "D", "B1", "B0"];
  const ring = (xz, yf) => {
    const o = { L: {}, R: {} };
    names.forEach((n, i) => {
      const [x, z] = xz[i];
      o.R[n] = V(x, yf(i), z); o.L[n] = V(-x, yf(i), z);
    });
    return o;
  };
  const topZ = [101.5, 92, 0, -10, -92, -101.5];
  const base = ring([[88, 107.5], [100, 96], [100, 0], [100, -10], [100, -96], [90, -107.5]], () => 0);
  const sh = ring([[86.8, 106], [98.5, 95], [98.5, 0], [98.5, -10], [98.5, -95], [88.8, -106]], (i) => topY(topZ[i]) - 6);
  const top = ring([[83, 101.5], [94, 92], [93, 0], [93, -10], [93, -92], [85, -101.5]], (i) => topY(topZ[i]));

  // wall atlas: u runs round from front centre to back centre, v is height
  const wallUV = (kind) => (v) => {
    const d = kind === "front" || kind === "back" ? v.x + 100 : kind === "fc" ? 192 + (107.5 - v.z)
      : kind === "side" ? 200 + (96 - v.z) : 392 + (-96 - v.z);
    return uvIn(R.wall, clamp01(d / 410), 1 - clamp01(v.y / 78));
  };
  const slopeUV = (v) => uvIn(R.slope, (v.x + 94) / 188, v.z / 101.5);
  const deckUV = (v) => uvIn(R.deck, (v.x + 94) / 188, (v.z + 104) / 108);

  // the broken front right corner
  const r1 = V(76, 31, 101.5), r2 = V(87, topY(90), 90), r3 = V(93.85, topY(83), 83),
    r3b = V(98.5, topY(86) - 6, 86), r4 = V(99.1, 17, 95.6), r4b = V(96.3, 14.8, 98.1), r5 = V(92.8, 18, 100.8),
    r6 = V(83.5, 20.5, 106.3), r7 = V(77, 25, 106), r7b = V(78.2, 28, 103.7), D = V(86.5, 26.5, 96.3);

  const zf = V(0, 0.1, 1), zb = V(0, 0.1, -1);
  for (const [s, sign] of [["L", -1], ["R", 1]]) {
    const b = base[s], m = sh[s], t = top[s];
    const sx = V(sign, 0.1, 0), fc = V(sign, 0.1, 1), bc = V(sign, 0.1, -1);
    if (s === "L") {
      B.poly([b.F0, b.F1, m.F1, m.F0], wallUV("fc"), fc);
      B.poly([b.F1, b.B1, m.B1, m.D, m.S, m.F1], wallUV("side"), sx);
      B.poly([m.F0, m.F1, t.F1, t.F0], wallUV("fc"), V(sign, 1, 1));
      B.poly([m.F1, m.S, t.S, t.F1], wallUV("side"), V(sign, 1, 0));
    } else {
      B.poly([b.F0, b.F1, r4, r4b, r5, r6], wallUV("fc"), fc);
      B.poly([b.F1, b.B1, m.B1, m.D, m.S, r3b, r4], wallUV("side"), sx);
      B.poly([r3b, m.S, t.S, r3], wallUV("side"), V(sign, 1, 0));
    }
    B.poly([b.B1, b.B0, m.B0, m.B1], wallUV("bc"), bc);
    B.poly([m.S, m.D, t.D, t.S], wallUV("side"), V(sign, 1, 0));
    B.poly([m.D, m.B1, t.B1, t.D], wallUV("side"), V(sign, 1, 0));
    B.poly([m.B1, m.B0, t.B0, t.B1], wallUV("bc"), V(sign, 1, -1));
  }
  B.poly([base.L.F0, base.R.F0, r6, r7, sh.L.F0], wallUV("front"), zf);
  B.poly([sh.L.F0, r7, r7b, r1, top.L.F0], wallUV("front"), V(0, 1, 1));
  B.poly([base.L.B0, base.R.B0, sh.R.B0, sh.L.B0], wallUV("back"), zb);
  B.poly([sh.L.B0, sh.R.B0, top.R.B0, top.L.B0], wallUV("back"), V(0, 1, -1));

  const up = V(0, 1, 0);
  B.poly([top.L.F0, r1, r2, r3, top.R.S, top.L.S, top.L.F1], slopeUV, up);
  B.poly([top.L.S, top.R.S, top.R.D, top.L.D], deckUV, up);
  B.poly([top.L.D, top.R.D, top.R.B1, top.R.B0, top.L.B0, top.L.B1], deckUV, up);

  const under = names.map((n) => base.R[n]).concat(names.map((n) => base.L[n]).reverse());
  B.poly(under, (v) => uvIn(R.wall, 0.3 + 0.19 * (v.x + 100) / 200, 0.3 + 0.4 * (v.z + 108) / 216), V(0, -1, 0), 1);

  // fracture: the atlas patch has the rim round the edge and the hollow in the middle
  const rim = [r1, r2, r3, r3b, r4, r4b, r5, r6, r7, r7b];
  const ang = (i) => -2.4 + i * Math.PI * 2 / rim.length;
  const ruv = (i) => uvIn(R.frac, 0.5 + 0.47 * Math.cos(ang(i)), 0.5 + 0.47 * Math.sin(ang(i)));
  rim.forEach((p, i) => {
    const j = (i + 1) % rim.length;
    B.add([p, rim[j], D], [ruv(i), ruv(j), uvIn(R.frac, 0.5, 0.5)], V(0.8, 0.6, 0.8), 7);
  });

  // cradle horns, two forks the handset lies across
  const zc = -55;
  const prof = [[37, 70], [33, 90], [28, 92], [22, 82], [-22, 82], [-28, 92], [-33, 90], [-37, 70]];
  [-40, 40].forEach((cx, k) => {
    const wBot = 7.5, wTop = 5.5;
    const P = (i, side) => {
      const [dz, y] = prof[i];
      return V(cx + side * (y < 75 ? wBot : wTop), y, zc + dz);
    };
    const huv = (v) => uvIn(R.horn, clamp01((v.z - zc + 38) / 76), clamp01((97 - v.y) / 28));
    const tuv = (v) => uvIn(R.horn, clamp01((v.z - zc + 38) / 76), clamp01((v.x - cx + 8) / 16));
    const fuv = (v) => uvIn(R.horn, clamp01((v.x - cx + 8) / 16), clamp01((97 - v.y) / 28));
    for (let i = 0; i < prof.length - 1; i++) {
      const a = prof[i], b = prof[i + 1];
      const out = V(0, a[0] - b[0], b[1] - a[1]); // outward from the profile
      const flat = Math.abs(out.y) > Math.abs(out.z);
      B.poly([P(i, -1), P(i + 1, -1), P(i + 1, 1), P(i, 1)], flat ? tuv : fuv, out.normalize(), 2 + k);
    }
    for (const side of [-1, 1])
      B.poly(prof.map((_, i) => P(i, side)), huv, V(side, 0, 0), 2 + k);
  });
}

// ---------- handset ----------
// x, bottom, top, half depth
const SEC = [
  [-105, 78, 90, 13], [-99, 73, 97, 24], [-84, 70, 102, 32], [-66, 72, 105, 29], [-46, 84, 106, 20],
  [46, 84, 106, 20], [66, 72, 105, 29], [84, 70, 102, 32], [99, 73, 97, 24], [105, 78, 90, 13],
];
const ZC = -55;

function handset(B) {
  const N = 8;
  const pw = (c) => Math.sign(c) * Math.pow(Math.abs(c), 0.72);
  const ring = SEC.map(([x, yb, yt, hz]) => {
    const out = [];
    for (let j = 0; j < N; j++) {
      const th = -Math.PI + Math.PI / 8 + j * Math.PI * 2 / N; // 0 is straight up
      const k = 1.06; // flat faces meet the stated size
      out.push(V(x, (yb + yt) / 2 + (yt - yb) / 2 * pw(Math.cos(th)) * k, ZC + hz * pw(Math.sin(th)) * k));
    }
    return out;
  });
  const uv = (x, j) => uvIn(R.hand, (x + 105) / 210, j / N);
  for (let i = 0; i < SEC.length - 1; i++) {
    for (let j = 0; j < N; j++) {
      const a = ring[i][j], b = ring[i + 1][j], c = ring[i + 1][(j + 1) % N], d = ring[i][(j + 1) % N];
      const cen = V((a.x + b.x) / 2, (SEC[i][1] + SEC[i][2] + SEC[i + 1][1] + SEC[i + 1][2]) / 4, ZC);
      const hint = a.clone().add(b).add(c).add(d).multiplyScalar(0.25).sub(cen);
      const ua = uv(a.x, j), ub = uv(b.x, j), uc = uv(b.x, j + 1), ud = uv(a.x, j + 1);
      B.add([a, b, c], [ua, ub, uc], hint, 0);
      B.add([a, c, d], [ua, uc, ud], hint, 0);
    }
  }
  for (const [i, sign] of [[0, -1], [SEC.length - 1, 1]]) {
    const pts = ring[i];
    B.poly(pts, (v) => uvIn(R.hand, (v.x + 105) / 210, 0.44 + (v.z - ZC) / 90), V(sign, 0, 0), 0);
  }

  // cut stub of the curly cord
  const path = [V(-103, 83, ZC), V(-112, 74, ZC + 3), V(-108, 42, ZC + 9)];
  const rad = 4.6;
  const frames = path.map((p, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const u = V(0, 0, 1).cross(t).normalize(), w = t.clone().cross(u);
    return [0, 1, 2].map((k) => p.clone()
      .addScaledVector(u, rad * Math.cos(k * 2.094)).addScaledVector(w, rad * Math.sin(k * 2.094)));
  });
  for (let i = 0; i < path.length - 1; i++) {
    for (let k = 0; k < 3; k++) {
      const a = frames[i][k], b = frames[i + 1][k], c = frames[i + 1][(k + 1) % 3], d = frames[i][(k + 1) % 3];
      const hint = a.clone().add(b).add(c).add(d).multiplyScalar(0.25)
        .sub(path[i].clone().add(path[i + 1]).multiplyScalar(0.5));
      const cu = (s, q) => uvIn(R.cord, (i + s) / 2, q / 3);
      B.add([a, b, c], [cu(0, k), cu(1, k), cu(1, k + 1)], hint, 5);
      B.add([a, c, d], [cu(0, k), cu(1, k + 1), cu(0, k + 1)], hint, 5);
    }
  }
  const end = frames[path.length - 1];
  B.add(end.slice(), [uvIn(R.cord, 0.97, 0.2), uvIn(R.cord, 0.99, 0.2), uvIn(R.cord, 0.98, 0.5)],
    path[2].clone().sub(path[1]), -1);
}

// knock the handset askew, then let it settle on whatever it touches first
function settle(B) {
  const pivot = V(0, 88, ZC);
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.03, 0.18, -0.058, "YZX"));
  const move = (v) => v.clone().sub(pivot).applyMatrix4(m).add(pivot).add(V(3, 0, 6));
  for (const t of B.tris) t.p = t.p.map(move);

  const prof = [[-37, 70], [-33, 90], [-28, 92], [-22, 82], [22, 82], [28, 92], [33, 90], [37, 70]];
  const support = (p) => {
    let h = topY(p.z);
    const dz = p.z - ZC;
    if (Math.abs(Math.abs(p.x) - 40) < 6 && Math.abs(dz) < 37)
      for (let i = 0; i < prof.length - 1; i++) {
        const [a, ya] = prof[i], [b, yb] = prof[i + 1];
        if (dz >= a && dz <= b) h = Math.max(h, ya + (yb - ya) * (dz - a) / (b - a));
      }
    return h;
  };
  let gap = Infinity;
  for (const t of B.tris) {
    if (t.g === 5 || t.g === -1) continue;
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10 - i; j++) {
      const p = t.p[0].clone().multiplyScalar(i / 10).addScaledVector(t.p[1], j / 10).addScaledVector(t.p[2], 1 - (i + j) / 10);
      gap = Math.min(gap, p.y - support(p));
    }
  }
  for (const t of B.tris) t.p = t.p.map((v) => v.clone().setY(v.y - gap));
}

// ---------- paint ----------
function paint() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
  const col = canvas(), g = col.getContext("2d", { willReadFrequently: true });
  const hgt = canvas(), h = hgt.getContext("2d", { willReadFrequently: true });

  const BEIGE = "#a8a392";
  g.fillStyle = BEIGE; g.fillRect(0, 0, S, S);
  h.fillStyle = "rgb(128,128,128)"; h.fillRect(0, 0, S, S);

  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (r, fn) => {
    g.save(); g.beginPath(); g.rect(...r); g.clip(); fn(...r); g.restore();
  };
  // many faint dabs scattered about a point
  const cloud = (x, y, sx, sy, n, r, rgb, a) => {
    for (let i = 0; i < n; i++) {
      const u = rnd() + rnd() - 1, v = rnd() + rnd() - 1;
      dab(x + u * sx, y + v * sy, r * (0.4 + rnd()), rgb, a * (0.4 + rnd() * 0.8));
    }
  };
  const YEL = "164,149,110", GRIME = "84,73,56", DUST = "170,169,162", DARK = "52,43,30";

  // ---- slope with the keys ----
  clip(R.slope, (x0, y0, w, ht) => {
    let gr = g.createLinearGradient(0, 0, w * 0.25, ht);
    gr.addColorStop(0, `rgba(${YEL},0.55)`); gr.addColorStop(0.55, `rgba(${YEL},0.16)`); gr.addColorStop(1, `rgba(${YEL},0)`);
    g.fillStyle = gr; g.fillRect(x0, y0, w, ht);

    const cx = 188, pitchX = 46, pitchY = 42, kw = 34, kh = 30, ky = 36;
    // shallow plate the keys stand on
    g.fillStyle = "rgba(96,80,52,0.16)"; g.beginPath(); g.roundRect(cx - 76, 10, 152, 182, 10); g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "rgba(60,46,28,0.45)"; g.beginPath(); g.moveTo(cx - 76, 182); g.lineTo(cx - 76, 20); g.quadraticCurveTo(cx - 76, 10, cx - 66, 10); g.lineTo(cx + 66, 10); g.stroke();
    g.strokeStyle = "rgba(255,240,210,0.35)"; g.beginPath(); g.moveTo(cx - 70, 192); g.lineTo(cx + 66, 192); g.quadraticCurveTo(cx + 76, 192, cx + 76, 182); g.lineTo(cx + 76, 20); g.stroke();
    h.fillStyle = "rgb(112,112,112)"; h.beginPath(); h.roundRect(cx - 76, 10, 152, 182, 10); h.fill();

    // thumb grease over the pad
    cloud(cx, ky + 70, 90, 100, 70, 16, GRIME, 0.075);

    const marks = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "✱", "0", "#"];
    marks.forEach((s, i) => {
      const x = cx + (i % 3 - 1) * pitchX - kw / 2, y = ky + Math.floor(i / 3) * pitchY - kh / 2;
      // grime packed round each key, heavier below
      for (let k = 0; k < 34; k++) {
        const t = rnd(), side = Math.floor(rnd() * 4);
        const px = side < 2 ? x + t * kw : side === 2 ? x - 2 : x + kw + 2;
        const py = side === 0 ? y - 2 : side === 1 ? y + kh + 3 : y + t * kh;
        dab(px + rnd() * 4 - 2, py + rnd() * 4 - 2, 3 + rnd() * 5, DARK, (side === 1 ? 0.3 : 0.17) * (0.5 + rnd()));
      }
      if (i === 5) { // the lost key: a dark square well with its contact
        g.fillStyle = "#2a241b"; g.beginPath(); g.roundRect(x, y, kw, kh, 4); g.fill();
        g.fillStyle = "#171410"; g.fillRect(x + 2, y + 2, kw - 4, 9);
        g.fillStyle = "#5d5544"; g.beginPath(); g.arc(x + kw / 2, y + kh / 2 + 2, 6, 0, 7); g.fill();
        g.fillStyle = "#3a3429"; g.beginPath(); g.arc(x + kw / 2, y + kh / 2 + 2, 2.5, 0, 7); g.fill();
        g.fillStyle = "rgba(235,220,185,0.6)"; g.fillRect(x + 3, y + kh, kw - 6, 2);
        cloud(x + kw / 2, y + kh - 5, 14, 5, 14, 5, DUST, 0.22);
        h.fillStyle = "rgb(60,60,60)"; h.beginPath(); h.roundRect(x, y, kw, kh, 4); h.fill();
        return;
      }
      g.fillStyle = "#4f4534"; g.beginPath(); g.roundRect(x - 1, y, kw + 2, kh + 4, 6); g.fill();
      g.fillStyle = "#bfbfb7"; g.beginPath(); g.roundRect(x, y, kw, kh, 5); g.fill();
      g.fillStyle = "rgba(245,242,230,0.75)"; g.fillRect(x + 4, y + 1, kw - 8, 2);
      g.fillStyle = "rgba(80,74,60,0.5)"; g.fillRect(x + 3, y + kh - 3, kw - 6, 2.5);
      cloud(x + 4, y + kh - 4, 7, 5, 6, 6, GRIME, 0.16);
      cloud(x + kw - 3, y + 6, 4, 8, 3, 5, GRIME, 0.12);
      g.fillStyle = "#2c2a25"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `bold ${s === "✱" ? 21 : 22}px Helvetica, Arial, sans-serif`;
      g.fillText(s, x + kw / 2, y + kh / 2 + 1);
      h.fillStyle = "rgb(184,184,184)"; h.beginPath(); h.roundRect(x, y, kw, kh, 6); h.fill();
    });

    // maker and a number card
    g.fillStyle = "rgba(58,47,32,0.82)"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 14px Helvetica, Arial, sans-serif";
    g.fillText("O R V A N E", 54, 190);
    g.fillStyle = "#bab5a4"; g.fillRect(286, 56, 66, 46);
    g.fillStyle = "rgba(60,46,28,0.6)"; g.fillRect(286, 54, 66, 2);
    g.fillStyle = "rgba(255,244,215,0.5)"; g.fillRect(286, 102, 66, 2);
    g.fillStyle = "rgba(48,42,32,0.8)"; g.font = "9px Helvetica, Arial, sans-serif";
    g.fillText("EXTENSION", 319, 66);
    g.font = "bold 16px Helvetica, Arial, sans-serif"; g.fillText("214", 319, 87);
    g.fillStyle = "rgba(70,70,80,0.3)"; g.fillRect(292, 74, 54, 1);
    cloud(345, 96, 10, 9, 10, 7, "140,100,48", 0.2);
  });

  // ---- deck: cradle floor, dust where the handset does not reach ----
  clip(R.deck, (x0, y0, w, ht) => {
    g.fillStyle = `rgba(${YEL},0.48)`; g.fillRect(x0, y0, w, ht);
    const X = (mm) => x0 + (mm + 94) / 188 * w, Z = (mm) => y0 + (mm + 104) / 108 * ht;
    // trough between the forks
    cloud(X(0), Z(-55), 50, 44, 230, 10, DUST, 0.13);
    cloud(X(0), Z(-55), 44, 34, 60, 7, GRIME, 0.1);
    // round the forks and the cups' seats
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 150; i++) {
        const a = rnd() * 6.28, r = 27 + rnd() * 9;
        dab(X(sx * 76 + Math.cos(a) * r * 0.75), Z(-55 + Math.sin(a) * r), 3 + rnd() * 5, DUST, 0.08 + rnd() * 0.12);
      }
      cloud(X(sx * 76), Z(-55), 22, 24, 60, 8, DUST, 0.1);
      cloud(X(sx * 40), Z(-55), 11, 48, 50, 6, GRIME, 0.13);
    }
    for (let i = 0; i < 320; i++) { // lint
      const x = X((rnd() - 0.5) * 110), y = Z(-55 + (rnd() + rnd() - 1) * 34);
      g.fillStyle = rnd() < 0.5 ? "rgba(196,188,168,0.4)" : "rgba(78,68,52,0.35)";
      g.fillRect(x, y, 1 + rnd() * 1.6, 1);
    }
    // grime in the step below the deck
    for (let i = 0; i < 420; i++) {
      const t = rnd(), heavy = 0.35 + Math.abs(t - 0.5) * 1.5;
      dab(x0 + t * w, Z(-5) + (rnd() + rnd() - 1) * 9, 3 + rnd() * 8, GRIME, 0.062 * heavy);
    }
  });

  // ---- handset: yellowed on top, grubby along its seam ----
  clip(R.hand, (x0, y0, w, ht) => {
    const F = (f) => y0 + f * ht; // fraction round the section, top is 0.44
    let gr = g.createLinearGradient(0, y0, 0, y0 + ht);
    gr.addColorStop(0.12, `rgba(${YEL},0)`); gr.addColorStop(0.44, `rgba(${YEL},0.68)`); gr.addColorStop(0.76, `rgba(${YEL},0)`);
    g.fillStyle = gr; g.fillRect(x0, y0, w, ht);
    for (const f of [0.19, 0.69]) { // seam at both sides
      g.fillStyle = "rgba(66,52,32,0.5)"; g.fillRect(x0 + 6, F(f), w - 12, 1.6);
      g.fillStyle = "rgba(255,240,205,0.35)"; g.fillRect(x0 + 6, F(f) - 1.6, w - 12, 1.4);
      for (let i = 0; i < 190; i++) {
        const t = rnd(), heavy = Math.abs(t - 0.5) > 0.22 ? 1.6 : 0.8;
        dab(x0 + t * w, F(f) + (rnd() - 0.4) * 9, 2 + rnd() * 5, GRIME, 0.09 * heavy);
      }
      h.fillStyle = "rgb(100,100,100)"; h.fillRect(x0 + 6, F(f), w - 12, 2);
    }
    // the hand's grease on the grip
    cloud(x0 + w * 0.5, F(0.6), 55, 16, 40, 11, GRIME, 0.07);
    // holes of the earpiece and mouthpiece, under the cups
    for (const mx of [-82, 82]) {
      for (const f of [0.0, 1.0]) {
        const px = x0 + (mx + 105) / 210 * w, py = F(f);
        g.fillStyle = "#3b3326";
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++)
          if (i * i + j * j <= 10) { g.beginPath(); g.arc(px + i * 5, py + j * 5, 1.7, 0, 7); g.fill(); }
        cloud(px, py, 24, 22, 30, 7, GRIME, 0.12);
      }
    }
    // the cap joints of the two ends
    for (const mx of [-99, 99]) {
      const px = x0 + (mx + 105) / 210 * w;
      g.fillStyle = "rgba(70,55,34,0.35)"; g.fillRect(px, y0, 1.4, ht);
      for (let i = 0; i < 40; i++) dab(px + rnd() * 5 - 2, y0 + rnd() * ht, 2 + rnd() * 4, GRIME, 0.1);
    }
  });

  // ---- walls: the seam between the two shells ----
  clip(R.wall, (x0, y0, w, ht) => {
    const Y = (mm) => y0 + (1 - mm / 78) * ht;
    let gr = g.createLinearGradient(0, Y(78), 0, Y(30));
    gr.addColorStop(0, `rgba(${YEL},0.2)`); gr.addColorStop(1, `rgba(${YEL},0)`);
    g.fillStyle = gr; g.fillRect(x0, y0, w, ht);
    for (let i = 0; i < 620; i++) { // one ragged band, thicker toward corners
      const t = rnd() * w, mm = t / w * 410;
      const corner = Math.exp(-(((mm - 198) / 30) ** 2)) + Math.exp(-(((mm - 392) / 30) ** 2));
      dab(x0 + t, Y(14) + (rnd() - 0.3) * (6 + corner * 9), 1.5 + rnd() * (3 + corner * 3), GRIME, 0.1 + rnd() * 0.12);
    }
    g.fillStyle = "rgba(58,44,26,0.7)"; g.fillRect(x0, Y(14), w, 1.6);
    g.fillStyle = "rgba(255,240,205,0.45)"; g.fillRect(x0, Y(14) - 1.6, w, 1.5);
    h.fillStyle = "rgb(92,92,92)"; h.fillRect(x0, Y(14), w, 2);
    // foot of the case
    for (let i = 0; i < 230; i++) dab(x0 + rnd() * w, Y(0) - rnd() * rnd() * 9, 2 + rnd() * 4, GRIME, 0.1);
  });

  // ---- horns ----
  clip(R.horn, (x0, y0, w, ht) => {
    g.fillStyle = `rgba(${YEL},0.3)`; g.fillRect(x0, y0, w, ht);
    cloud(x0 + w / 2, y0 + ht * 0.5, 30, 10, 50, 7, DUST, 0.11);
    cloud(x0 + w / 2, y0 + ht, 70, 9, 60, 7, GRIME, 0.15);
  });

  // ---- curly cord stub ----
  clip(R.cord, (x0, y0, w, ht) => {
    g.fillStyle = "#958d78"; g.fillRect(x0, y0, w, ht);
    for (let i = -2; i < 20; i++) {
      const x = x0 + i * 8;
      g.strokeStyle = "rgba(54,42,26,0.75)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y0 + ht); g.lineTo(x + 7, y0); g.stroke();
      g.strokeStyle = "rgba(226,212,178,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 3, y0 + ht); g.lineTo(x + 10, y0); g.stroke();
    }
    g.fillStyle = "#5a4732"; g.fillRect(x0 + w - 5, y0, 5, ht);
  });

  // ---- broken corner: thin cut wall, a step paler than the case, round a dim dusty hollow ----
  clip(R.frac, (x0, y0, w) => {
    const cx = x0 + w / 2, cy = y0 + w / 2;
    g.fillStyle = "#aaa38e"; g.fillRect(x0, y0, w, w);
    const loop = (scale) => {
      g.beginPath();
      const n = 60;
      for (let i = 0; i < n; i++) {
        const a = -2.4 + i / n * Math.PI * 2;
        const seg = ((i % 6) / 6 - 0.5) * Math.PI / 5; // hug the ten sided rim
        const r = w * 0.47 * scale * Math.cos(Math.PI / 10) / Math.cos(seg) * (1 + (rnd() - 0.5) * 0.09);
        g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      g.fill();
    };
    g.fillStyle = "#7d735e"; loop(0.86);
    g.fillStyle = "#635a48"; loop(0.79);
    cloud(cx, cy, 30, 30, 50, 12, "38,32,23", 0.22);
    // a corner of the circuit board, dulled with dust
    g.save(); g.translate(cx - 6, cy + 4); g.rotate(-0.35);
    g.fillStyle = "rgba(78,78,62,0.6)"; g.fillRect(-20, -8, 36, 19);
    g.fillStyle = "rgba(128,118,92,0.6)"; for (let i = 0; i < 5; i++) g.fillRect(-15 + i * 6, -3, 3, 3);
    g.restore();
    cloud(cx, cy + 16, 32, 16, 90, 6, "124,116,100", 0.2);
    cloud(cx, cy, 55, 55, 60, 5, GRIME, 0.12);
  });

  // ---- grain and slow unevenness over everything ----
  const lattice = [];
  for (let i = 0; i < 4096; i++) lattice.push(rnd());
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const at = (a, b) => lattice[((a & 63) + (b & 63) * 64)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy;
  };
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const slow = (noise(x / 46, y / 46) - 0.5) * 0.12 + (noise(x / 15 + 9, y / 15) - 0.5) * 0.06;
    const fine = (noise(x / 1.7, y / 1.7) - 0.5) * 0.09 + (rnd() - 0.5) * 0.035;
    const k = 1 + slow + fine;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k * (1 - slow * 0.25);
  }
  g.putImageData(img, 0, 0);

  // ---- normal map from the height drawing ----
  const src = h.getImageData(0, 0, S, S).data;
  let a = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) a[i] = src[i * 4];
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let s = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++)
        s += a[Math.min(S - 1, Math.max(0, y + j)) * S + Math.min(S - 1, Math.max(0, x + i))];
      b[y * S + x] = s / 9;
    }
    a = b;
  }
  const nc = canvas(), ng = nc.getContext("2d");
  const out = ng.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const dx = (a[y * S + Math.min(S - 1, x + 1)] - a[y * S + Math.max(0, x - 1)]) / 40;
    const dy = (a[Math.min(S - 1, y + 1) * S + x] - a[Math.max(0, y - 1) * S + x]) / 40;
    const n = V(-dx, dy, 1).normalize();
    out.data.set([n.x * 127.5 + 127.5, n.y * 127.5 + 127.5, n.z * 127.5 + 127.5, 255], i * 4);
  }
  ng.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

export default function make() {
  const { map, normalMap } = paint();
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.6, metalness: 0 });
  const group = new THREE.Group();
  group.name = "push-button phone";

  const b = Builder();
  body(b);
  const base = new THREE.Mesh(b.geometry(48), mat);
  base.name = "body";

  const c = Builder();
  handset(c);
  settle(c);
  const hand = new THREE.Mesh(c.geometry(62), mat);
  hand.name = "handset";

  group.add(base, hand);
  return group;
}
