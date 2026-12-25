import * as THREE from "three";

// Hanging planter, knocked down. Wire basket, fibre liner, dry soil, three chains and a hook.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const N = 20;                       // sides of the basket
const STEP = (Math.PI * 2) / N;

// a half ball with a small flat bottom: radius at height y
const RIM_Y = 0.186, LIP_Y = 0.202, BOWL_R = 0.170, BOWL_B = 0.1966;
const ball = (y) => BOWL_R * Math.sqrt(Math.max(0, 1 - ((RIM_Y - Math.min(y, RIM_Y)) / BOWL_B) ** 2));
const YS = [0.007, 0.032, 0.076, 0.130, LIP_Y];

// ---------- random, seeded ----------
let seed = 41;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();

// ---------- texture atlas 512 ----------
function atlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");

  const rgba = (h, a) => `rgba(${(h >> 16) & 255},${(h >> 8) & 255},${h & 255},${a})`;
  const box = (x, y, w, h, fn) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore();
  };
  const fill = (x, y, w, h, col) => { g.fillStyle = rgba(col, 1); g.fillRect(x, y, w, h); };
  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const grain = (x, y, w, h, count, s, a) => {
    for (let i = 0; i < count; i++) {
      g.fillStyle = rnd() < 0.5 ? rgba(0x000000, a) : rgba(0xd8d0bc, a * 0.7);
      g.fillRect(x + rnd() * w, y + rnd() * h, rr(1, s), rr(1, s));
    }
  };
  const fibre = (x, y, len, ang, col, a, w) => {
    g.strokeStyle = rgba(col, a); g.lineWidth = w;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(ang + rr(-0.6, 0.6)) * len * 0.5, y + Math.sin(ang + rr(-0.6, 0.6)) * len * 0.5,
      x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  };

  // liner: matted coconut fibre, short strands every way
  box(0, 0, 512, 188, () => {
    fill(0, 0, 512, 188, 0x675c49);
    for (let i = 0; i < 80; i++) dab(rr(0, 512), rr(0, 188), rr(14, 36), rnd() < 0.5 ? 0x4c4335 : 0x7c715b, 0.2);
    for (let i = 0; i < 6000; i++) {
      const col = [0x453c2e, 0x544a39, 0x81755d, 0x93866b][Math.floor(rnd() * 4)];
      fibre(rr(-6, 518), rr(-6, 194), rr(3, 9), rr(0, 6.283), col, rr(0.35, 0.65), rr(0.8, 1.4));
    }
    // bleached side (right)
    for (let i = 0; i < 520; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd());
      const x = 362 + Math.cos(a) * d * 90 + rr(-12, 12), y = 62 + Math.sin(a) * d * 94;
      dab(x, y, rr(6, 16), 0xaea895, 0.15 * (1.15 - d * 0.7));
    }
    for (let i = 0; i < 500; i++) fibre(362 + rr(-70, 70), rr(0, 135), rr(3, 8), rr(0, 6.283), 0xb0a994, rr(0.2, 0.45), 1.1);
    // damp and soil low down
    const gr = g.createLinearGradient(0, 95, 0, 186);
    gr.addColorStop(0, rgba(0x352b20, 0)); gr.addColorStop(1, rgba(0x352b20, 0.55));
    g.fillStyle = gr; g.fillRect(0, 95, 512, 93);
    grain(0, 0, 512, 188, 1600, 2, 0.1);
  });

  // shaggy upper edge (cut out): a matted band with loose ends standing up
  box(0, 190, 512, 28, () => {
    for (let x = 0; x < 512; x += 3) {
      const bleach = Math.max(0, 1 - Math.abs(x - 362) / 95);
      const cols = bleach > rnd() ? [0x8d8672, 0xa29b86] : [0x5c5140, 0x6e634f, 0x7e735c];
      const col = cols[Math.floor(rnd() * cols.length)];
      for (let i = 0; i < 4; i++) fibre(x + rr(-3, 3), 218, rr(9, 25), -1.571 + rr(-0.75, 0.75), col, 1, rr(1.6, 2.8));
      for (let i = 0; i < 3; i++) fibre(x + rr(-4, 4), rr(207, 218), rr(5, 11), rr(0, 6.283), col, 1, 2.4);
    }
  });

  // ring rod strip: u = angle, rust where the ribs cross
  const wire = (x, y, w, h) => {
    fill(x, y, w, h, 0x2d332b);
    for (let i = 0; i < w / 6; i++) dab(x + rr(0, w), y + rr(0, h), rr(4, 10), rnd() < 0.5 ? 0x222720 : 0x4a5147, 0.3);
    grain(x, y, w, h, w, 2, 0.12);
  };
  const rust = (cx, cy, spread, hh, strength = 1) => {
    for (let i = 0; i < 26; i++) {
      const t = rr(-1, 1) * rr(0.2, 1);
      dab(cx + t * spread, cy + rr(-hh, hh), rr(2.5, 5), rnd() < 0.3 ? 0x6b5140 : 0x5f4636, 0.6 * strength * (1 - Math.abs(t) * 0.5));
    }
  };
  box(0, 220, 512, 14, () => {
    wire(0, 220, 512, 14);
    // ribs at odd k (u = (k + 10) / 20)
    for (let j = 0; j < 10; j++) rust(((2 * j + 1) / 20) * 512, 227, rr(9, 15), 6);
  });
  // rib strip: u = rim -> bottom
  box(0, 236, 256, 12, () => {
    wire(0, 236, 256, 12);
    for (const u of [0.02, 0.33, 0.62, 0.98]) rust(u * 256, 242, rr(12, 18), 5);
  });
  // hook rod
  box(260, 236, 252, 12, () => { wire(260, 236, 252, 12); rust(290, 242, 34, 5, 0.8); rust(440, 242, 28, 5, 0.7); });

  // soil: plain dark brown
  box(0, 250, 130, 130, () => {
    fill(0, 250, 130, 130, 0x382e24);
    for (let i = 0; i < 36; i++) dab(rr(0, 130), rr(250, 380), rr(12, 26), rnd() < 0.5 ? 0x2a2219 : 0x4a3e31, 0.34);
    grain(0, 250, 130, 130, 500, 2, 0.08);
  });
  // dark soil seen through the tear
  box(134, 316, 60, 60, () => {
    fill(134, 316, 60, 60, 0x2b231b);
    for (let i = 0; i < 12; i++) dab(rr(134, 194), rr(316, 376), rr(9, 18), rnd() < 0.5 ? 0x1f1913 : 0x382e23, 0.4);
    grain(134, 316, 60, 60, 140, 2, 0.08);
  });
  // torn edge of the liner
  box(134, 250, 60, 60, () => {
    fill(134, 250, 60, 60, 0x675b47);
    for (let i = 0; i < 200; i++) fibre(rr(134, 194), rr(250, 310), rr(3, 9), rr(0, 6.283), rnd() < 0.5 ? 0x453b2b : 0x8a7e64, 0.6, 1.3);
  });

  // dead stems with dry leaves (cut out)
  const leaf = (x, y, ang, len, wid, col) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = rgba(col, 1); g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.35, -wid, len * 0.62, -wid * 0.55);
    g.lineTo(len, rr(-2, 2));
    g.quadraticCurveTo(len * 0.55, wid * 0.95, 0, 0);
    g.fill();
    g.strokeStyle = rgba(0x4d3f2d, 0.6); g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.8, 0); g.stroke();
    g.restore();
  };
  for (const y0 of [284, 352]) {
    box(198, y0 - 33, 314, 66, () => {
      const pts = [];
      for (let i = 0; i <= 12; i++) pts.push([200 + i * 25.5, y0 + Math.sin(i * 1.3 + y0) * 7 + rr(-3, 3)]);
      const line = (w, col) => {
        for (let i = 0; i < 12; i++) {
          g.strokeStyle = rgba(col, 1); g.lineWidth = w * (1 - i / 17); g.lineCap = "round";
          g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke();
        }
      };
      line(6.5, 0x574d3e);
      line(2, 0x776b57);
      for (let i = 1; i <= 12; i++) {
        const side = i % 2 ? 1 : -1;
        const col = [0x6a5f4e, 0x7a6e5a, 0x595043, 0x72654f][Math.floor(rnd() * 4)];
        leaf(pts[i][0], pts[i][1], side * rr(0.6, 1.25), rr(28, 40), rr(7, 10), col);
        if (rnd() < 0.5) leaf(pts[i][0] - 10, pts[i][1], -side * rr(0.4, 1.0), rr(18, 28), rr(5, 7), 0x5d5344);
      }
    });
  }

  // two chain cells, 16 links along, pitch 32 px: rings and side-on links take turns, offset between the cells
  const ring = (cx, cy, h) => {
    const L = 45, pass = (w, col, dy) => {
      g.strokeStyle = rgba(col, 1); g.lineWidth = w;
      g.beginPath(); g.roundRect(cx - L / 2 + 4, cy - h / 2 + 4 + dy, L - 8, h - 8, (h - 8) / 2); g.stroke();
    };
    pass(7.5, 0x333931, 0); pass(2.2, 0x535a4f, -1);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      g.globalCompositeOperation = "source-atop";
      dab(cx + s * (L / 2 - 6) + rr(-3, 3), cy + rr(-h / 3, h / 3), rr(4, 8), 0x604735, 0.45);
      g.globalCompositeOperation = "source-over";
    }
  };
  const bar = (cx, cy) => {
    g.strokeStyle = rgba(0x30352d, 1); g.lineWidth = 9; g.lineCap = "round";
    g.beginPath(); g.moveTo(cx - 17, cy); g.lineTo(cx + 17, cy); g.stroke();
    g.strokeStyle = rgba(0x4d5449, 1); g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 15, cy - 2); g.lineTo(cx + 15, cy - 2); g.stroke();
  };
  for (let i = 0; i <= 16; i++) {
    const x = i * 32 + 10;
    if (i % 2 === 0) { bar(x, 491); ring(x, 408, 34); }
    else { bar(x, 408); ring(x, 491, 32); }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const UV = (px, py) => [px / 512, 1 - py / 512];

// ---------- mesh builder: each triangle is turned to face its normals ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const tri = (a, b, c) => {
    const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const m = a.n.clone().add(b.n).add(c.n);
    if (f.dot(m) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) { pos.push(v.p.x, v.p.y, v.p.z); nor.push(v.n.x, v.n.y, v.n.z); uv.push(...v.t); }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const mesh = (mat, name) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  };
  return { tri, quad, mesh, pos };
}

export default function make() {
  seed = 41;
  const map = atlas();
  const solid = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0.05 });
  const cut = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0.1, alphaTest: 0.45, side: THREE.DoubleSide });

  const body = builder(), wires = builder(), flat = builder(), chains = builder(), hookB = builder(), stems = builder();

  // the fall left it settled a little low at the front
  const settle = (p) => { p.y -= 0.085 * p.z * Math.min(1, p.y / 0.19); return p; };
  const radial = (th) => V(Math.sin(th), 0, Math.cos(th));
  const at = (r, y, th) => settle(V(r * Math.sin(th), y, r * Math.cos(th)));
  const mod = (k) => ((k % N) + N) % N;
  // outward normal of the ball at height y
  const nrm = (y, th) => {
    const h = Math.min(y, RIM_Y);
    const nr = ball(h) / (BOWL_R * BOWL_R), ny = (h - RIM_Y) / (BOWL_B * BOWL_B);
    return V(nr * Math.sin(th), ny, nr * Math.cos(th)).normalize();
  };

  // ---------- liner ----------
  const lipY = (k) => LIP_Y + [0.002, -0.003, 0.003, -0.001, -0.003][mod(k * 3) % 5] - (mod(k) === 2 ? 0.012 : mod(k) === 1 || mod(k) === 3 ? 0.005 : 0);
  const vOf = (y) => 3 + (1 - (y - YS[0]) / (LIP_Y - YS[0])) * 182;
  const uOf = (t) => ((t + N / 2) / N) * 512;      // t = fractional side index, -10..10
  const lv = (k, i) => {
    const y = i === 4 ? lipY(k) : YS[i];
    return { p: at(ball(y), y, k * STEP), n: nrm(y, k * STEP), t: UV(uOf(k), vOf(y)) };
  };
  for (let k = -10; k < 10; k++) {
    for (let i = 0; i < 4; i++) {
      if ((k === -1 || k === 0) && i >= 1) continue;      // torn front
      body.quad(lv(k, i), lv(k + 1, i), lv(k + 1, i + 1), lv(k, i + 1));
    }
  }
  // the face it rests on
  const base = [];
  for (let k = 0; k < N; k++) base.push({ p: at(ball(YS[0]), YS[0], k * STEP), n: V(0, -1, 0), t: UV(uOf((k % 7) - 3), vOf(0.02 + (k % 2) * 0.012)) });
  for (let k = 1; k < N - 1; k++) body.tri(base[0], base[k], base[k + 1]);

  // ---------- tear, about 90 wide ----------
  // point on the faceted liner at fractional side t and height y
  const surf = (t, y, inset = 0) => {
    const k = Math.min(Math.floor(t), 9), f = t - k;
    let i = 0;
    while (i < 3 && y > YS[i + 1]) i++;
    const side = (j) => {
      const top = i === 3 ? lipY(j) : YS[i + 1];
      const g = Math.min(1, (y - YS[i]) / (YS[i + 1] - YS[i]));
      const yy = YS[i] + (top - YS[i]) * g;
      return at(ball(YS[i]) + (ball(YS[i + 1]) - ball(YS[i])) * g - inset, yy, j * STEP);
    };
    return side(k).lerp(side(k + 1), f);
  };
  const sv = ([t, y]) => ({ p: surf(t, y), n: nrm(y, t * STEP), t: UV(uOf(t), vOf(y)) });

  const [, y1, y2, y3, y4] = YS;
  const B = [0, 0.050], j1 = [0.40, 0.068], R2 = [0.72, y2], j2 = [0.95, 0.098], R3 = [0.62, y3], j3 = [0.36, 0.146],
    T = [0, 0.152], j4 = [-0.40, 0.138], L3 = [-0.80, y3], j5 = [-0.92, 0.104], L2 = [-0.64, y2], j6 = [-0.42, 0.060];
  const cells = [
    [[0, y1], [1, y1], [1, y2], R2, j1, B],
    [R2, [1, y2], [1, y3], R3, j2],
    [T, j3, R3, [1, y3], [1, y4], [0, y4]],
    [[0, y4], [-1, y4], [-1, y3], L3, j4, T],
    [L3, [-1, y3], [-1, y2], L2, j5],
    [[-1, y2], [-1, y1], [0, y1], B, j6, L2],
  ];
  for (const c of cells) {
    const flatPts = c.map(([t, y]) => new THREE.Vector2(t * 0.05, y));
    for (const f of THREE.ShapeUtils.triangulateShape(flatPts, [])) body.tri(sv(c[f[0]]), sv(c[f[1]]), sv(c[f[2]]));
  }
  const hole = [B, j1, R2, j2, R3, j3, T, j4, L3, j5, L2, j6];
  const soilUV = (t, y) => UV(164 + t * 26, 346 - (y - 0.1) * 500);
  const mid = [0, 0.100];
  const midV = { p: surf(mid[0], mid[1], 0.016), n: nrm(mid[1], 0), t: soilUV(...mid) };
  const inner = hole.map(([t, y]) => ({ p: surf(t, y, 0.024), n: nrm(y, t * STEP), t: soilUV(t, y) }));
  for (let i = 0; i < hole.length; i++) {
    const j = (i + 1) % hole.length;
    body.tri(inner[i], inner[j], midV);
    // broken edge of the fibre, facing into the hole
    const a = surf(...hole[i]), b = surf(...hole[j]);
    const to = surf(mid[0], mid[1], 0.012).sub(a.clone().add(b).multiplyScalar(0.5));
    const out = nrm(mid[1], 0);
    const n = to.addScaledVector(out, -to.dot(out)).normalize().add(out.clone().multiplyScalar(0.5)).normalize();
    const e = (p, u, w) => ({ p, n, t: UV(u, w) });
    body.quad(e(a, 138, 254), e(b, 188, 254), e(inner[j].p, 188, 290), e(inner[i].p, 138, 290));
  }
  // a torn tongue of fibre folded out from the lower edge
  {
    const a = surf(...B), b = surf(...j1), out = nrm(0.05, 0.3 * STEP);
    const tip = surf(0.16, 0.040).addScaledVector(out, 0.016);
    const n = b.clone().sub(a).cross(tip.clone().sub(a)).normalize();
    if (n.dot(out) < 0) n.negate();
    flat.tri({ p: a, n, t: UV(240, 120) }, { p: b, n, t: UV(286, 120) }, { p: tip, n, t: UV(262, 160) });
  }

  // loose fibre ends hanging across the torn edge
  for (const [p0, p1, u] of [[T, j4, 40], [j3, R3, 100], [j5, L3, 300], [j2, R2, 360]]) {
    const n = nrm(0.1, p0[0] * STEP);
    const e = (q, pull, px, py) => ({
      p: surf(q[0] * (1 - pull), q[1] + (mid[1] - q[1]) * pull).addScaledVector(n, 0.002), n, t: UV(px, py),
    });
    flat.quad(e(p0, -0.04, u, 217), e(p1, -0.04, u + 26, 217), e(p1, 0.20, u + 26, 192), e(p0, 0.20, u, 192));
  }

  // ---------- lip, shaggy edge and soil ----------
  const lipIn = (k) => ({ p: at(0.155, lipY(k) - 0.016, k * STEP), n: V(-0.4 * Math.sin(k * STEP), 0.92, -0.4 * Math.cos(k * STEP)).normalize(), t: UV(uOf(k), 30) });
  for (let k = -10; k < 10; k++) {
    const o = (j) => ({ p: at(BOWL_R, lipY(j), j * STEP), n: V(0.3 * Math.sin(j * STEP), 0.95, 0.3 * Math.cos(j * STEP)).normalize(), t: UV(uOf(j), 8) });
    body.quad(o(k), o(k + 1), lipIn(k + 1), lipIn(k));
    const fr = (j, top) => {
      const th = j * STEP;
      return { p: at(top ? BOWL_R + 0.003 : BOWL_R + 0.0008, lipY(j) + (top ? 0.013 : -0.012), th), n: V(0.8 * Math.sin(th), 0.6, 0.8 * Math.cos(th)).normalize(), t: UV(uOf(j), top ? 190 : 217) };
    };
    flat.quad(fr(k, 0), fr(k + 1, 0), fr(k + 1, 1), fr(k, 1));
  }
  const sUV = (p) => UV(65 + p.x * 390, 315 + p.z * 390);
  const centre = settle(V(-0.012, 0.210, -0.008));
  const ring10 = [];
  for (let k = 0; k < 10; k++) {
    const th = (-10 + 2 * k + 1) * STEP, r = 0.088 + (k % 3) * 0.006;
    const p = at(r, 0.198 + [0.002, -0.003, 0.004, 0, -0.002][k % 5], th);
    ring10.push({ p, n: V(0.12 * Math.sin(th), 1, 0.12 * Math.cos(th)).normalize(), t: sUV(p) });
  }
  const edge = (j) => { const p = lipIn(j).p; return { p, n: V(0, 1, 0), t: sUV(p) }; };
  for (let k = 0; k < 10; k++) {
    const a = -10 + 2 * k, m = ring10[k], m2 = ring10[(k + 1) % 10];
    body.tri(edge(a), edge(a + 1), m);
    body.tri(edge(a + 1), edge(a + 2), m2);
    body.tri(edge(a + 1), m2, m);
    body.tri(m, m2, { p: centre, n: V(0, 1, 0), t: sUV(centre) });
  }

  // ---------- wire basket ----------
  const dent = (k) => (mod(k) === 2 ? [0.012, -0.032] : mod(k) === 1 || mod(k) === 3 ? [0.004, -0.011] : [0, 0]);
  const rimC = (k) => at(BOWL_R + 0.0035 + dent(k)[0], RIM_Y + dent(k)[1], k * STEP);
  // rim: full three-sided rod
  for (let k = -10; k < 10; k++) {
    const sect = (j) => [0, 1, 2].map((s) => {
      const a = (s / 3) * Math.PI * 2;
      const n = radial(j * STEP).multiplyScalar(Math.cos(a)).add(V(0, Math.sin(a), 0));
      return { p: rimC(j).addScaledVector(n, 0.0042), n, u: uOf(j) };
    });
    const a = sect(k), b = sect(k + 1);
    for (let s = 0; s < 3; s++) {
      const s2 = (s + 1) % 3;
      const t = (v, row) => ({ p: v.p, n: v.n, t: UV(v.u, row) });
      wires.quad(t(a[s], 221), t(b[s], 221), t(b[s2], 233), t(a[s2], 233));
    }
  }
  // lower rings and ribs: 5 mm wire on the liner, edge normals turned so it shades round
  const W2 = 0.0027, PROUD = 0.0006;
  for (const i of [2, 3]) {
    const y = YS[i];
    for (let k = -10; k < 10; k++) {
      const sect = (j, e) => {
        const th = j * STEP, n = nrm(y, th);
        const up = V(-n.y * Math.sin(th), Math.hypot(n.x, n.z), -n.y * Math.cos(th));
        return { p: at(ball(y), y, th).addScaledVector(n, PROUD).addScaledVector(up, e * W2), n: n.clone().addScaledVector(up, e * 1.3).normalize(), t: UV(uOf(j), e < 0 ? 233 : 221) };
      };
      wires.quad(sect(k, -1), sect(k + 1, -1), sect(k + 1, 1), sect(k, 1));
    }
  }
  // bottom ring, the one it stands on
  for (let k = -10; k < 10; k++) {
    const e = (j, r, y) => ({ p: at(r, y, j * STEP), n: V(0.75 * Math.sin(j * STEP), -0.66, 0.75 * Math.cos(j * STEP)).normalize(), t: UV(uOf(j), y > 0.004 ? 221 : 233) });
    const r = ball(YS[0]);
    wires.quad(e(k, r, 0), e(k + 1, r, 0), e(k + 1, r + 0.0043, 0.010), e(k, r + 0.0043, 0.010));
  }
  for (let k = -9; k < 10; k += 2) {
    const th = k * STEP, side = V(Math.cos(th), 0, -Math.sin(th));
    const rib = [
      { c: rimC(k), n: radial(th), u: 0.02 },
      ...[[3, 0.33], [2, 0.62], [1, 0.80], [0, 0.98]].map(([i, u]) => ({ c: at(ball(YS[i]), YS[i], th).addScaledVector(nrm(YS[i], th), PROUD), n: nrm(YS[i], th), u })),
    ].map(({ c, n, u }) => [-1, 1].map((e) => ({ p: c.clone().addScaledVector(side, e * W2), n: n.clone().addScaledVector(side, e * 1.3).normalize(), t: UV(u * 256, e < 0 ? 247 : 237) })));
    for (let i = 0; i < rib.length - 1; i++) wires.quad(rib[i][0], rib[i][1], rib[i + 1][1], rib[i + 1][0]);
  }

  // ---------- chains ----------
  const PITCH = 0.030;
  // a ribbon along pts; face = the way its flat side looks at each point
  const ribbon = (b, pts, face, width, row, uFrom = 0, per = PITCH * 16) => {
    let s = 0;
    const vs = pts.map((p, i) => {
      if (i) s += p.distanceTo(pts[i - 1]);
      const tan = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const f = (typeof face === "function" ? face(i) : face).clone();
      const side = tan.clone().cross(f).normalize();
      const n = side.clone().cross(tan).normalize();
      if (n.dot(f) < 0) n.negate();
      const u = uFrom + s / per;
      return [
        { p: p.clone().addScaledVector(side, width / 2), n, t: [u, UV(0, row[0])[1]] },
        { p: p.clone().addScaledVector(side, -width / 2), n, t: [u, UV(0, row[1])[1]] },
      ];
    });
    for (let i = 0; i < vs.length - 1; i++) b.quad(vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1]);
  };
  const W = 0.024, up = V(0, 1, 0);
  const FULL = [388, 428], ODD = [473, 509];
  const crossed = (pts, out) => {
    ribbon(chains, pts, out, W, FULL);
    ribbon(chains, pts, V(-out.z, 0, out.x), W * 0.95, ODD);
  };

  const eye = V(0.146, 0.010, 0.128);                 // where the chains meet, on the ground
  const rimTop = (k) => rimC(k).add(V(0, 0.010, 0));

  // chain 1: from the right of the rim, straight down, then along the ground to the hook
  {
    const k = 6, out = radial(k * STEP);
    const a = rimTop(k).addScaledVector(out, 0.004);
    const knee = rimC(k).addScaledVector(out, 0.014).add(V(0, -0.012, 0));
    const foot = V(knee.x + 0.004, 0.018, knee.z + 0.004);
    crossed([a, knee, foot], out);
    ribbon(flat, [foot, V(0.188, 0.004, 0.008), V(0.180, 0.004, 0.072), V(0.166, 0.004, 0.108), eye.clone().setY(0.006)], up, W, FULL, 0.375);
  }
  // chain 2: from the back of the rim, across the soil, over the front right and down
  {
    const k = -9, th = 2.75 * STEP, out = radial(th);
    const a = rimTop(k);
    const pts = [a,
      settle(V(-0.046, 0.221, -0.090)),
      settle(V(0.012, 0.221, -0.014)),
      settle(V(0.074, 0.217, 0.048)),
      at(0.172, 0.217, th),
    ];
    ribbon(flat, pts, up, W, FULL);
    const lip = pts[pts.length - 1];
    const bend = at(0.192, 0.180, th);
    const foot = V(eye.x - 0.008, 0.020, eye.z + 0.012);
    crossed([lip, bend, V(bend.x, 0.095, bend.z), foot], out);
    ribbon(flat, [foot, V(eye.x - 0.002, 0.004, eye.z + 0.010), eye.clone().setY(0.006)], up, W, FULL, 0.2);
  }
  // chain 3 has snapped: a short end at the front left, the rest still on the hook
  {
    const k = -3, out = radial(k * STEP);
    const a = rimTop(k);
    const knee = rimC(k).addScaledVector(out, 0.014).add(V(0, -0.010, 0));
    crossed([a, knee, V(knee.x + 0.003, 0.098, knee.z + 0.006)], out);
    ribbon(flat, [eye.clone().setY(0.005), V(0.108, 0.004, 0.166), V(0.062, 0.004, 0.182), V(0.016, 0.004, 0.178)], up, W, FULL);
  }

  // ---------- hook ----------
  {
    const R = 0.0052;
    // lies flat: a shank from the eye, then the curl back
    const path = [
      [0.140, 0.126], [0.158, 0.143], [0.176, 0.160], [0.182, 0.178],
      [0.171, 0.193], [0.153, 0.193], [0.146, 0.179],
    ].map(([x, z]) => V(x, R, z));
    const sects = path.map((c, i) => {
      const tan = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
      const side = tan.clone().cross(up).normalize();
      return [90, 210, 330].map((deg, s) => {
        const a = (deg * Math.PI) / 180;
        const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        return { p: c.clone().addScaledVector(n, i === path.length - 1 ? R * 0.6 : R), n, t: UV(264 + i * 40, 237 + s * 5) };
      });
    });
    for (let i = 0; i < path.length - 1; i++) for (let s = 0; s < 3; s++) {
      const s2 = (s + 1) % 3;
      const t = (v, row) => ({ p: v.p, n: v.n, t: [v.t[0], UV(0, row)[1]] });
      hookB.quad(t(sects[i][s], 237), t(sects[i + 1][s], 237), t(sects[i + 1][s2], 247), t(sects[i][s2], 247));
    }
    for (const [i, j] of [[0, 1], [path.length - 1, path.length - 2]]) {
      const n = path[i].clone().sub(path[j]).normalize();
      hookB.tri(...sects[i].map((v) => ({ p: v.p, n, t: v.t })));
    }
  }

  // ---------- dead stems ----------
  const stem = (th, drop, sway, row, width, rise = 0) => {
    const pts = [
      at(0.085, 0.203, th - sway * 0.6),
      at(0.173, 0.228 + rise, th),
      at(0.192, 0.186, th + sway * 0.4),
      at(0.189 - drop * 0.12, 0.186 - drop, th + sway),
    ];
    const out = radial(th);
    ribbon(stems, pts, (i) => (i < 2 ? V(out.x * 0.35, 1, out.z * 0.35) : out), width, row, 200 / 512,
      (pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : 0), 0) * 512) / 308);
  };
  const S1 = [252, 316], S2 = [320, 384];
  stem(-1.55, 0.165, 0.26, S1, 0.064, 0.004);
  stem(-2.35, 0.115, -0.22, S2, 0.054);
  stem(-0.66, 0.100, -0.20, S2, 0.052, 0.006);
  stem(2.45, 0.130, 0.25, S1, 0.052);
  stem(1.35, 0.130, -0.14, S2, 0.058, 0.004);

  // ---------- together ----------
  const g = new THREE.Group();
  g.name = "hanging planter";
  const parts = [
    body.mesh(solid, "liner and soil"), wires.mesh(solid, "basket"), flat.mesh(cut, "chain lying"),
    chains.mesh(cut, "chain hanging"), hookB.mesh(solid, "hook"), stems.mesh(cut, "stems"),
  ];
  let minY = Infinity;
  for (const m of parts) { m.geometry.computeBoundingBox(); minY = Math.min(minY, m.geometry.boundingBox.min.y); }
  for (const m of parts) { m.geometry.translate(0, -minY, 0); g.add(m); }
  return g;
}
