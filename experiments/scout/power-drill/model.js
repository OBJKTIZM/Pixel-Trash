import * as THREE from "three";

// Cordless drill, built upright in millimetres (u = forward, v = up, w = thickness), then laid on its side.
const S = 512;
const V = (u, v, w) => new THREE.Vector3(u, v, w);
const AXIS = 202; // height of the motor axis when stood up

// ---------- texture areas [x, y, w, h] ----------
const R = {
  barrel: [0, 0, 250, 340], clutch: [254, 0, 52, 340], chuck: [310, 0, 80, 200],
  end: [394, 0, 112, 100], steel: [394, 104, 112, 44], cellEnd: [394, 152, 48, 48], cellSide: [446, 152, 60, 48],
  trigger: [310, 204, 80, 22], edge: [310, 228, 80, 20], cavity: [394, 204, 60, 44], cap: [458, 204, 48, 44],
  bottom: [310, 252, 196, 88], top: [0, 344, 176, 108], plain: [0, 456, 176, 56], grip: [180, 344, 332, 168],
};
// a point in an area, given as fractions of it (kept 1.5 px inside so no area bleeds into another)
const at = (r, a, b) => [r[0] + 1.5 + a * (r[2] - 3), r[1] + 1.5 + b * (r[3] - 3)];

// ---------- mesh builder ----------
function Builder() {
  const tris = [];
  let nextGroup = 0;
  const b = {
    group: () => nextGroup++,
    tri(p, q, r, tp, tq, tr, g) { tris.push({ p: [p, q, r], t: [tp, tq, tr], g: g ?? nextGroup++ }); },
    // rings: arrays of {p, t}; outward = (along the ring) x (towards the next ring)
    loft(rings, g = nextGroup++) {
      for (let i = 0; i < rings.length - 1; i++) {
        const A = rings[i], B = rings[i + 1];
        for (let j = 0; j < A.length - 1; j++) {
          const a = A[j], d = A[j + 1], c = B[j + 1], e = B[j];
          b.tri(a.p, d.p, c.p, a.t, d.t, c.t, g);
          b.tri(a.p, c.p, e.p, a.t, c.t, e.t, g);
        }
      }
    },
    // flat polygon; turned to face "out"
    poly(pts, uvs, out, g = nextGroup++) {
      const n = out.clone().normalize();
      const ax = Math.abs(n.x) > 0.8 ? V(0, 1, 0) : V(1, 0, 0);
      const e1 = ax.sub(n.clone().multiplyScalar(ax.dot(n))).normalize();
      const e2 = n.clone().cross(e1);
      const flat = pts.map(p => new THREE.Vector2(p.dot(e1), p.dot(e2)));
      for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) {
        let [i, j, k] = f;
        const c = pts[j].clone().sub(pts[i]).cross(pts[k].clone().sub(pts[i]));
        if (c.dot(n) < 0) [j, k] = [k, j];
        b.tri(pts[i], pts[j], pts[k], uvs[i], uvs[j], uvs[k], g);
      }
    },
    geometry() {
      const sums = new Map();
      const key = (p, g) => `${g}|${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`;
      for (const t of tris) {
        const [p, q, r] = t.p;
        const n = q.clone().sub(p).cross(r.clone().sub(p));
        for (const v of t.p) {
          const k = key(v, t.g);
          if (!sums.has(k)) sums.set(k, V(0, 0, 0));
          sums.get(k).add(n);
        }
      }
      const pos = [], nor = [], uv = [];
      for (const t of tris) t.p.forEach((v, i) => {
        const n = sums.get(key(v, t.g)).clone().normalize();
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z);
        uv.push(t.t[i][0] / S, 1 - t.t[i][1] / S);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    },
  };
  return b;
}

// a ring round the motor axis: angle 0 = top of the drill, 90 degrees = the side that lies upwards
const axisPoint = (u, r, th) => V(u, AXIS + r * Math.cos(th), r * Math.sin(th));
function ring(u, r, n, area, a) {
  const out = [];
  for (let j = 0; j <= n; j++) out.push({ p: axisPoint(u, r, (j % n) / n * Math.PI * 2), t: at(area, a, j / n) });
  return out;
}
const BARREL = [[-104, 22], [-96, 31.5], [-28, 33.5], [30, 29.5]];
const barrelX = u => (u + 104) / 134;
const CHUCK = [[55, 20], [60, 22.5], [72, 22.5], [95, 12]];
const chuckX = u => (u - 55) / 40;
// grip cross-sections: height, centre, half length, half width
const GRIP = [[186, -24, 27, 20], [164, -27, 25.5, 18], [147, -34, 20.5, 16.5], [116, -42, 23, 18.5],
  [66, -52, 22.5, 18], [53, -47, 43, 33]];
const gripX = v => (186 - v) / 133;
const BAT = { L: -92, R: 8, H: 54, T: 37.5, c: 6 };

function buildParts() {
  const body = Builder(), clutch = Builder(), chuck = Builder(), trigger = Builder(), battery = Builder();

  // motor barrel
  body.loft(BARREL.map(([u, r]) => ring(u, r, 14, R.barrel, barrelX(u))));
  {
    const pts = [];
    for (let j = 0; j < 14; j++) pts.push(axisPoint(-104, 22, j / 14 * Math.PI * 2));
    // rear cap, painted in the body colour (the start of the barrel area)
    body.poly(pts, pts.map(p => at(R.cap, 0.5 + 0.47 * p.z / 22, 0.5 - 0.47 * (p.y - AXIS) / 22)), V(-1, 0, 0));
  }

  // grip
  body.loft(GRIP.map(([v, cu, a, b]) => {
    const out = [];
    for (let j = 0; j <= 10; j++) {
      const th = (j % 10) / 10 * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      // a slightly squared oval
      const sq = x => Math.sign(x) * Math.pow(Math.abs(x), 0.85);
      out.push({ p: V(cu + a * sq(c), v, b * sq(s)), t: at(R.grip, gripX(v), j / 10) });
    }
    return out;
  }));

  // clutch ring
  clutch.loft([ring(30, 29.5, 14, R.clutch, 0), ring(51, 28.5, 14, R.clutch, 0.82)]);
  clutch.loft([ring(51, 28.5, 14, R.clutch, 0.82), ring(55, 20, 14, R.clutch, 1)]);

  // chuck
  chuck.loft(CHUCK.map(([u, r]) => ring(u, r, 14, R.chuck, chuckX(u))));
  {
    const pts = [], uvs = [];
    for (let j = 0; j < 14; j++) {
      const th = j / 14 * Math.PI * 2;
      pts.push(axisPoint(95, 12, th));
      uvs.push(at(R.steel, 0.2 + 0.18 * Math.sin(th), 0.5 - 0.45 * Math.cos(th)));
    }
    chuck.poly(pts, uvs, V(1, 0, 0));
  }
  // three jaws
  for (let k = 0; k < 3; k++) {
    const th = Math.PI / 2 + k * Math.PI * 2 / 3;
    const rad = V(0, Math.cos(th), Math.sin(th)), tan = V(0, -Math.sin(th), Math.cos(th));
    const P = (u, r, t) => V(u, AXIS, 0).addScaledVector(rad, r).addScaledVector(tan, t);
    const a = P(95, 11, -3.8), b = P(95, 11, 3.8), c = P(104, 7, 2.4), d = P(104, 7, -2.4);
    const e = P(95, 3, -2.6), f = P(95, 3, 2.6), g = P(104, 3.4, 2), h = P(104, 3.4, -2);
    const q = (pts, out) => chuck.poly(pts, pts.map((_, i) => at(R.steel, 0.55 + 0.3 * (i === 1 || i === 2), 0.1 + 0.8 * (i > 1))), out);
    q([a, b, c, d], rad.clone().addScaledVector(V(1, 0, 0), 0.45));
    q([d, c, g, h], V(1, 0, 0));
    q([a, d, h, e], tan.clone().negate());
    q([b, f, g, c], tan);
  }
  // short broken bit: six sides, snapped on a slant
  {
    const n = 5, tips = [113, 115, 111, 107.5, 109];
    const lo = [], hi = [], end = [], euv = [];
    for (let j = 0; j <= n; j++) {
      const th = (j % n) / n * Math.PI * 2 + 0.3;
      lo.push({ p: axisPoint(94.5, 3.9, th), t: at(R.cellSide, 0.3, 0.5) });
      hi.push({ p: axisPoint(tips[j % n], 3.7, th), t: at(R.cellSide, 0.3, 0.5) });
      if (j < n) { end.push(hi[j].p); euv.push(at(R.steel, 0.7 + 0.1 * Math.cos(th), 0.5 + 0.3 * Math.sin(th))); }
    }
    chuck.loft([lo, hi]);
    for (let j = 1; j < n - 1; j++) chuck.poly([end[0], end[j], end[j + 1]], [euv[0], euv[j], euv[j + 1]], V(1, 0, 0));
  }

  // trigger, curved for the finger
  {
    const side = [[-20, 171], [0, 168], [-3.5, 159], [-2, 149], [2.5, 142], [0.5, 137], [-22, 141]];
    const uv = (u, v) => at(R.trigger, (u + 22) / 27, (171 - v) / 34);
    for (const s of [1, -1]) trigger.poly(side.map(([u, v]) => V(u, v, 6 * s)), side.map(([u, v]) => uv(u, v)), V(0, 0, s));
    const g = trigger.group();
    for (let i = 0; i < side.length - 1; i++) {
      const [u1, v1] = side[i], [u2, v2] = side[i + 1];
      const pts = [V(u1, v1, 6), V(u2, v2, 6), V(u2, v2, -6), V(u1, v1, -6)];
      const out = V(-(v2 - v1), u2 - u1, 0);
      trigger.poly(pts, [uv(u1, v1), uv(u2, v2), uv(u2, v2), uv(u1, v1)], out, i >= 1 && i <= 3 ? g : undefined);
    }
  }

  // battery: a crisp chamfered block with one bottom corner broken away
  {
    const { L, R: Rr, H, T, c } = BAT, B = battery;
    const long = Rr - L;
    const top = p => at(R.top, (p.x - L) / long, (H - p.y) / H);
    const under = p => at(R.plain, (p.x - L) / long, (H - p.y) / H);
    const bot = p => at(R.bottom, (p.x - L) / long, (T - p.z) / (2 * T));
    const end = p => at(R.end, p.y / H, (T - p.z) / (2 * T));
    const back = p => at(R.plain, (p.z + T) / (2 * T), (H - p.y) / H);
    const lid = p => at(R.plain, (p.x - L) / long, (T - p.z) / (2 * T));
    const face = (pts, map, out) => B.poly(pts, pts.map(map), out);

    // break line: on the upper face, then the front end, then the bottom
    const A1 = V(Rr - 34, c, T), B1 = V(Rr - c, 27, T), B2 = V(Rr, 29, T - c);
    const C1 = V(Rr, c, 6), C2 = V(Rr - c, 0, 4), A3 = V(Rr - 37, 0, T - c);
    const tPts = [V(Rr - 29, 10, T), V(Rr - 25, 12, T), V(Rr - 23, 18, T), V(Rr - 19, 16.5, T), V(Rr - 17, 22, T), V(Rr - 11, 29, T)];
    const fPts = [V(Rr, 23, 24), V(Rr, 17, 22), V(Rr, 16, 14), V(Rr, 10, 11)];
    const dPts = [V(Rr - 11, 0, 11), V(Rr - 18, 0, 13), V(Rr - 21, 0, 21), V(Rr - 30, 0, 24)];

    const U = w => [V(L + c, c, w), ...[A1, ...tPts, B1].map(p => p), V(Rr - c, H - c, w), V(L + c, H - c, w)];
    face(U(T), top, V(0, 0, 1));
    face([V(L + c, c, -T), V(Rr - c, c, -T), V(Rr - c, H - c, -T), V(L + c, H - c, -T)], under, V(0, 0, -1));
    // front end
    face([C1, V(Rr, c, -T + c), V(Rr, H - c, -T + c), V(Rr, H - c, T - c), B2, ...fPts], end, V(1, 0, 0));
    // bottom
    face([V(L + c, 0, -T + c), V(Rr - c, 0, -T + c), C2, ...dPts, A3, V(L + c, 0, T - c)], bot, V(0, -1, 0));
    // rear end and top of the block
    face([V(L, c, -T + c), V(L, c, T - c), V(L, H - c, T - c), V(L, H - c, -T + c)], back, V(-1, 0, 0));
    face([V(L + c, H, T - c), V(Rr - c, H, T - c), V(Rr - c, H, -T + c), V(L + c, H, -T + c)], lid, V(0, 1, 0));

    // chamfers round the two broad faces
    for (const s of [1, -1]) {
      const map = s > 0 ? top : under;
      const z = T * s, z2 = (T - c) * s;
      face([V(L + c, H - c, z), V(Rr - c, H - c, z), V(Rr - c, H, z2), V(L + c, H, z2)], lid, V(0, 1, s));
      face([V(L + c, c, z), V(L + c, H - c, z), V(L, H - c, z2), V(L, c, z2)], map, V(-1, 0, s));
      if (s < 0) {
        face([V(L + c, c, z), V(Rr - c, c, z), V(Rr - c, 0, z2), V(L + c, 0, z2)], map, V(0, -1, s));
        face([V(Rr - c, c, z), V(Rr - c, H - c, z), V(Rr, H - c, z2), V(Rr, c, z2)], map, V(1, 0, s));
      }
    }
    face([V(L + c, c, T), A1, A3, V(L + c, 0, T - c)], top, V(0, -1, 1));
    face([B1, V(Rr - c, H - c, T), V(Rr, H - c, T - c), B2], top, V(1, 0, 1));
    // the four upright edges
    for (const s of [-1, 1]) {
      const x = s < 0 ? L : Rr, x2 = x - c * s;
      face([V(x, H - c, -T + c), V(x2, H, -T + c), V(x2, H, T - c), V(x, H - c, T - c)], lid, V(s, 1, 0));
      if (s < 0) face([V(x, c, -T + c), V(x2, 0, -T + c), V(x2, 0, T - c), V(x, c, T - c)], bot, V(s, -1, 0));
    }
    face([V(Rr, c, -T + c), C1, C2, V(Rr - c, 0, -T + c)], bot, V(1, -1, 0));
    // small corner triangles
    for (const s of [1, -1]) for (const x of [-1, 1]) for (const y of [-1, 1]) {
      if (s > 0 && y < 0 && x > 0) continue;
      const X = x < 0 ? L : Rr, Y = y < 0 ? 0 : H;
      face([V(X - c * x, Y - c * y, T * s), V(X, Y - c * y, (T - c) * s), V(X - c * x, Y, (T - c) * s)], lid, V(x, y, s));
    }

    // thin broken wall, then the dim inside
    const loop = [A1, ...tPts, B1, B2, ...fPts, C1, C2, ...dPts, A3];
    const centre = V(Rr - 14, 13, T - 14), deep = V(Rr - 29, 24, T - 30);
    const inner = loop.map(p => p.clone().lerp(centre, 0.055));
    for (let i = 0; i < loop.length; i++) {
      const j = (i + 1) % loop.length;
      const mid = loop[i].clone().add(loop[j]).multiplyScalar(0.5);
      const out = mid.sub(deep);
      const e = i / loop.length, f = (i + 1) / loop.length;
      B.poly([loop[i], loop[j], inner[j]], [at(R.edge, e, 0.15), at(R.edge, f, 0.15), at(R.edge, f, 0.85)], out);
      B.poly([loop[i], inner[j], inner[i]], [at(R.edge, e, 0.15), at(R.edge, f, 0.85), at(R.edge, e, 0.85)], out);
      const n = inner[j].clone().sub(deep).cross(inner[i].clone().sub(deep));
      if (n.dot(V(1, -1, 1)) < 0) n.negate();
      B.poly([inner[i], inner[j], deep], [at(R.cavity, e, 0.1), at(R.cavity, f, 0.1), at(R.cavity, (e + f) / 2, 0.95)], n);
    }
    // one cell, its end towards the open bottom
    const cu = Rr - 15, cw = T - 15, r = 9.2, v0 = 6.5;
    const lo = [], hi = [], cap = [], cuv = [];
    for (let j = 0; j <= 8; j++) {
      const th = (j % 8) / 8 * Math.PI * 2;
      const p = V(cu + r * Math.cos(th), v0, cw + r * Math.sin(th));
      lo.push({ p, t: at(R.cellSide, j / 8, 0) });
      hi.push({ p: V(p.x, 22, p.z), t: at(R.cellSide, j / 8, 1) });
      if (j < 8) { cap.push(p); cuv.push(at(R.cellEnd, 0.5 + 0.5 * Math.cos(th), 0.5 - 0.5 * Math.sin(th))); }
    }
    B.loft([hi, lo]);
    B.poly(cap, cuv, V(0, -1, 0));
  }
  return { body, "clutch ring": clutch, chuck, trigger, battery };
}

// ---------- texture ----------
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rand = (a, b) => a + rnd() * (b - a);

  const BLUE = "#4a5968", DARK = "#3b3b3a", BATT = "#383837", STEEL = "#6d6b67";
  const fill = (r, c) => { g.fillStyle = c; g.fillRect(r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4); };
  fill(R.barrel, BLUE); fill(R.clutch, "#3e3e3d"); fill(R.chuck, STEEL); fill(R.end, BATT); fill(R.steel, "#73716c");
  fill(R.cellEnd, "#85827b"); fill(R.cellSide, "#525a4c"); fill(R.trigger, "#2b2a29"); fill(R.edge, "#31302e");
  fill(R.cavity, "#1f1e1c"); fill(R.bottom, BATT); fill(R.top, BATT); fill(R.plain, BATT); fill(R.grip, DARK); fill(R.cap, BLUE);

  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); fn(r[0], r[1], r[2], r[3]); g.restore(); };
  const dab = (x, y, rad, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  };
  const line = (x1, y1, x2, y2, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const groove = (x1, y1, x2, y2, w = 1.6) => {
    line(x1 + 1.2, y1 + 1.2, x2 + 1.2, y2 + 1.2, "rgba(190,195,195,0.22)", w * 0.8);
    line(x1, y1, x2, y2, "rgba(12,13,14,0.72)", w);
  };
  const screw = (x, y, rad) => {
    dab(x, y, rad + 2, "10,12,14", 0.5);
    g.fillStyle = "#2a2d2f"; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    g.fillStyle = "#5c5b57"; g.beginPath(); g.arc(x, y, rad * 0.62, 0, 7); g.fill();
    line(x - 2, y - 1, x + 2, y + 1, "#1e1f20", 1.2); line(x - 1, y + 2, x + 1, y - 2, "#1e1f20", 1.2);
  };
  const text = (s, x, y, size, c, align = "center") => {
    g.fillStyle = c; g.font = `bold ${size}px Arial, Helvetica, sans-serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y);
  };

  // --- motor barrel: x = back to front, y = round from the top seam
  clip(R.barrel, (x0, y0, w, h) => {
    const X = u => x0 + 1.5 + barrelX(u) * (w - 3), Y = d => y0 + 1.5 + d / 360 * (h - 3);
    // clamshell seam along top and bottom
    groove(x0, Y(0) + 0.5, x0 + w, Y(0) + 0.5, 1.8); line(x0, Y(360), x0 + w, Y(360), "rgba(12,13,14,0.6)", 1.8);
    groove(x0, Y(180), x0 + w, Y(180), 1.6);
    // rear cap joint
    groove(X(-88), y0, X(-88), y0 + h, 1.3);
    // vent slots, both sides
    for (const mid of [92, 268]) for (let i = 0; i < 4; i++) {
      const u = -81 + i * 7.6;
      g.lineCap = "round";
      line(X(u) + 1.6, Y(mid - 32) + 1, X(u + 4) + 1.6, Y(mid + 30) + 1, "rgba(175,185,190,0.45)", 6);
      line(X(u), Y(mid - 32), X(u + 4), Y(mid + 30), "#17191b", 6.5);
    }
    // gear case joint
    groove(X(21), y0, X(21), y0 + h, 1.8);
    // rating plate on the side that lies upwards
    const px = X(-55), py = Y(76), pw = X(-10) - X(-55), ph = Y(119) - Y(76);
    g.fillStyle = "rgba(10,12,14,0.55)"; g.fillRect(px - 2, py - 2, pw + 4, ph + 4);
    g.fillStyle = "#958f7c"; g.fillRect(px, py, pw, ph);
    text("CD 18", px + pw / 2, py + 12, 18, "#2c2c2a");
    g.fillStyle = "#2c2c2a"; g.fillRect(px + 6, py + 22, pw - 12, 1.5);
    text("18 V  0-1400/min", px + pw / 2, py + 31, 9.5, "#2c2c2a");
    // speed switch near the top seam
    const sx = X(-42), sy = Y(22);
    g.fillStyle = "#222324"; g.fillRect(sx, sy, X(-12) - sx, 17);
    g.fillStyle = "#4a4a48"; g.fillRect(sx + 3, sy + 2.5, 21, 12);
    for (let i = 0; i < 4; i++) groove(sx + 7 + i * 4.5, sy + 4, sx + 7 + i * 4.5, sy + 13, 1.2);
    text("2", sx + 40, sy + 9, 11, "#a9a79c"); text("1", sx - 7, sy + 9, 11, "#a9a79c");
    screw(X(-91), Y(58), 4.6); screw(X(19), Y(126), 4.6); screw(X(-55), Y(143), 4.6);
    // hairline crack from the top seam, thinning to nothing
    const pts = [[13, 0], [11.6, 9], [11.4, 16], [9.6, 24], [9.4, 33], [8.4, 41], [6.2, 49], [6.4, 58], [4.8, 67], [4.6, 76], [2.6, 85], [2.8, 94], [1.2, 103], [0.4, 112]].map(([u, d]) => [X(u), Y(d)]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], wd = 3.8 * Math.pow(1 - i / (pts.length - 1), 0.9) + 0.4;
      line(a[0] + 1.8, a[1] + 0.3, b[0] + 1.8, b[1] + 0.3, `rgba(165,178,188,${0.55 * (1 - i / 14)})`, wd * 0.55);
      line(a[0], a[1], b[0], b[1], "#0d0f11", wd);
    }
  });

  clip(R.cap, (x0, y0, w, h) => {
    for (const dy of [-7, 0, 7]) { const half = dy ? 10 : 13; line(x0 + w / 2 - half, y0 + h / 2 + dy, x0 + w / 2 + half, y0 + h / 2 + dy, "#17191b", 3); }
  });

  // --- clutch ring: ribs run along the axis, with setting numbers behind them
  clip(R.clutch, (x0, y0, w, h) => {
    for (let i = 0; i < 28; i++) {
      const y = y0 + (i + 0.5) * h / 28;
      line(x0 + 19, y - 2, x0 + w, y - 2, "rgba(150,150,145,0.30)", 3);
      line(x0 + 19, y + 3, x0 + w, y + 3, "rgba(8,8,8,0.7)", 3.5);
    }
    groove(x0 + 16, y0, x0 + 16, y0 + h, 2);
    ["1", "4", "7", "10", "13", "16"].forEach((n, i) => {
      g.save(); g.translate(x0 + 9, y0 + h * (0.05 + i * 0.077)); text(n, 0, 0, 10, "#aaa798"); g.restore();
    });
    groove(x0 + 1, y0, x0 + 1, y0 + h, 2.2);
  });

  // --- chuck: knurled sleeve, three jaw slots, brown film on the nose
  clip(R.chuck, (x0, y0, w, h) => {
    const X = u => x0 + 1.5 + chuckX(u) * (w - 3);
    g.fillStyle = "rgba(20,20,19,0.55)"; g.fillRect(x0, y0, X(57) - x0, h);
    for (let i = 0; i < 36; i++) {
      const y = y0 + (i + 0.5) * h / 36;
      line(X(61), y, X(70), y, "rgba(25,25,24,0.55)", 2);
      line(X(61), y + 2, X(70), y + 2, "rgba(190,188,180,0.3)", 1.4);
    }
    groove(X(59.5), y0, X(59.5), y0 + h, 1.5); groove(X(72), y0, X(72), y0 + h, 2.2);
    // nose film: soft, ragged start, thicker at the tip
    const gr = g.createLinearGradient(X(73), 0, X(95), 0);
    gr.addColorStop(0, "rgba(92,66,48,0)"); gr.addColorStop(0.35, "rgba(94,68,48,0.55)"); gr.addColorStop(1, "rgba(88,62,44,0.92)");
    g.fillStyle = gr; g.fillRect(X(73), y0, w, h);
    for (let i = 0; i < 420; i++) {
      const t = Math.pow(rnd(), 0.7), x = X(74) + t * (X(95) - X(74)) + rand(-3, 3), y = y0 + rnd() * h;
      dab(x, y, rand(1.5, 4.5), rnd() < 0.3 ? "70,50,38" : "110,82,58", rand(0.12, 0.35));
    }
    for (const d of [90, 210, 330]) {
      const y = y0 + 1.5 + d / 360 * (h - 3);
      line(X(84), y, X(95), y, "rgba(20,16,14,0.8)", 3.2);
    }
  });
  clip(R.steel, (x0, y0, w, h) => {
    for (let i = 0; i < 140; i++) dab(x0 + rnd() * w * 0.5, y0 + rnd() * h, rand(2, 6), "94,68,49", rand(0.2, 0.45));
    g.fillStyle = "rgba(95,70,52,0.22)"; g.fillRect(x0, y0, w, h);
  });

  // --- grip: x = down the grip, y = round from the front
  clip(R.grip, (x0, y0, w, h) => {
    const X = v => x0 + 1.5 + gripX(v) * (w - 3), Y = d => y0 + 1.5 + d / 360 * (h - 3);
    // blue housing neck, ending in the moulded edge of the rubber (higher at the back)
    g.fillStyle = BLUE; g.beginPath(); g.moveTo(x0 - 2, y0 - 2);
    const edge = [[0, 166], [45, 162], [90, 152], [135, 158], [180, 167], [225, 158], [270, 152], [315, 162], [360, 166]];
    edge.forEach(([d, v]) => g.lineTo(X(v), Y(d)));
    g.lineTo(x0 - 2, y0 + h + 2); g.fill();
    for (let i = 0; i < edge.length - 1; i++) groove(X(edge[i][1]), Y(edge[i][0]), X(edge[i + 1][1]), Y(edge[i + 1][0]), 2);
    // forward / reverse button above the trigger
    g.fillStyle = "#242526"; g.beginPath(); g.ellipse(X(173), Y(66), 9, 8, 0, 0, 7); g.fill();
    g.fillStyle = "#4d4d4b"; g.beginPath(); g.ellipse(X(173) - 1, Y(66) - 1, 6, 5.5, 0, 0, 7); g.fill();
    screw(X(174), Y(118), 4.2);
    // ribs across the palm and sides, with grime settled in them
    for (let i = 0; i < 8; i++) {
      const v = 140 - i * 8.6, x = X(v);
      const spans = [[52, 308]];
      for (const [a, b] of spans) {
        line(x + 4, Y(a), x + 4, Y(b), "rgba(165,165,158,0.28)", 3);
        line(x, Y(a), x, Y(b), "#141413", 4.5);
      }
      for (let k = 0; k < 130; k++) {
        const d = rand(52, 308);
        const heavy = 0.55 + 0.45 * Math.sin(d * 0.045 + i * 1.7);
        dab(x + rand(-2.5, 2), Y(d), rand(1, 3.2), rnd() < 0.6 ? "142,120,90" : "112,90,66", rand(0.35, 0.75) * heavy);
      }
      for (let k = 0; k < 22; k++) dab(x + rand(-6, 7), Y(rand(60, 300)), rand(2, 5), "120,104,82", rand(0.08, 0.2));
    }
    // joint to the battery
    groove(X(61), y0, X(61), y0 + h, 2.4);
    g.fillStyle = BATT; g.globalAlpha = 0.6; g.fillRect(X(60), y0, w, h); g.globalAlpha = 1;
  });

  clip(R.trigger, (x0, y0, w, h) => {
    const gr = g.createLinearGradient(x0, 0, x0 + w, 0);
    gr.addColorStop(0.55, "rgba(120,118,110,0)"); gr.addColorStop(1, "rgba(120,118,110,0.35)");
    g.fillStyle = gr; g.fillRect(x0, y0, w, h);
  });

  // --- battery, upper face
  clip(R.top, (x0, y0, w, h) => {
    const X = u => x0 + 1.5 + (u - BAT.L) / 100 * (w - 3), Y = v => y0 + 1.5 + (BAT.H - v) / BAT.H * (h - 3);
    groove(X(-86), Y(45), X(2), Y(45), 2);
    g.fillStyle = "rgba(10,10,10,0.5)"; g.fillRect(X(-85) - 2, Y(38) - 2, X(-39) - X(-85) + 4, Y(13) - Y(38) + 4);
    g.fillStyle = "#8f8a78"; g.fillRect(X(-85), Y(38), X(-39) - X(-85), Y(13) - Y(38));
    text("18 V", (X(-85) + X(-39)) / 2, Y(30), 19, "#262624");
    text("Li-ion 2.0 Ah", (X(-85) + X(-39)) / 2, Y(19), 10.5, "#262624");
    // hairlines running out of the smashed corner
    for (const run of [[[-21, 17], [-25.5, 21], [-28, 25.5], [-33, 29], [-34.5, 34]], [[-9, 28], [-8, 34], [-9.5, 40], [-8.5, 46]]]) {
      for (let i = 0; i < run.length - 1; i++) {
        const [a, b] = [run[i], run[i + 1]], wd = 2.6 * (1 - i / (run.length - 1)) + 0.4;
        line(X(a[0]) + 1, Y(a[1]) + 1, X(b[0]) + 1, Y(b[1]) + 1, "rgba(150,150,145,0.3)", wd * 0.6);
        line(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), "#0e0e0e", wd);
      }
    }
  });
  // --- battery, front end: the latch
  clip(R.end, (x0, y0, w, h) => {
    const X = v => x0 + v / BAT.H * w, Y = z => y0 + (BAT.T - z) / (2 * BAT.T) * h;
    g.fillStyle = "#2c2c2b"; g.fillRect(X(34), Y(17), X(47) - X(34), Y(-17) - Y(17));
    groove(X(34), Y(17), X(34), Y(-17), 2); groove(X(47), Y(17), X(47), Y(-17), 2);
    for (let i = 0; i < 3; i++) groove(X(37 + i * 3.5), Y(13), X(37 + i * 3.5), Y(-13), 1.5);
  });
  // --- battery, bottom: faces the viewer when the drill lies down
  clip(R.bottom, (x0, y0, w, h) => {
    const X = u => x0 + 1.5 + (u - BAT.L) / 100 * (w - 3), Y = z => y0 + 1.5 + (BAT.T - z) / (2 * BAT.T) * (h - 3);
    screw(X(-80), Y(22), 4); screw(X(-80), Y(-22), 4);
    g.strokeStyle = "rgba(12,12,12,0.7)"; g.lineWidth = 1.8;
    g.beginPath(); g.roundRect(X(-66), Y(25), X(-22) - X(-66), Y(-25) - Y(25), 9); g.stroke();
    g.strokeStyle = "rgba(170,170,165,0.22)"; g.lineWidth = 1.4;
    g.beginPath(); g.roundRect(X(-66) + 1.5, Y(25) + 1.5, X(-22) - X(-66), Y(-25) - Y(25), 9); g.stroke();
  });
  clip(R.cellEnd, (x0, y0, w, h) => {
    const cx = x0 + w / 2, cy = y0 + h / 2;
    const disc = (rad, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill(); };
    disc(24, "#4a5244"); disc(20, "#807b6c"); disc(15.5, "#75726b"); disc(10, "#3d3c3a"); disc(8, "#85827b");
    for (let i = 0; i < 30; i++) dab(cx + rand(-16, 16), cy + rand(2, 18), rand(2, 5), "94,70,52", 0.25);
  });
  clip(R.cellSide, (x0, y0, w, h) => {
    line(x0, y0 + 4, x0 + w, y0 + 4, "#8f8a78", 4);
    g.fillStyle = "#3d3c3a"; g.fillRect(x0, y0 + 16, w * 0.6, 18);
  });
  clip(R.cavity, (x0, y0, w, h) => {
    const gr = g.createLinearGradient(0, y0, 0, y0 + h);
    gr.addColorStop(0, "rgba(72,70,62,0.9)"); gr.addColorStop(1, "rgba(20,19,18,0.9)");
    g.fillStyle = gr; g.fillRect(x0, y0, w, h);
    // a flat nickel strap and a tired wire inside
    line(x0, y0 + 15, x0 + w, y0 + 17, "rgba(122,118,108,0.55)", 4);
    line(x0, y0 + 28, x0 + w, y0 + 24, "rgba(96,68,58,0.6)", 2.5);
  });

  // soft unevenness and fine grain over everything
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const lattice = (n) => { const a = []; for (let i = 0; i < n * n; i++) a.push(rnd()); return a; };
  const noise = (a, n, x, y) => {
    const fx = x / S * (n - 1), fy = y / S * (n - 1), i = Math.floor(fx), j = Math.floor(fy);
    let tx = fx - i, ty = fy - j; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const q = (a0, b0) => a[Math.min(n - 1, b0) * n + Math.min(n - 1, a0)];
    return (q(i, j) * (1 - tx) + q(i + 1, j) * tx) * (1 - ty) + (q(i, j + 1) * (1 - tx) + q(i + 1, j + 1) * tx) * ty;
  };
  const big = lattice(17), mid = lattice(49), fine = lattice(257);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = (y * S + x) * 4;
    const k1 = 1 + (noise(big, 17, x, y) - 0.5) * 0.13 + (noise(mid, 49, x, y) - 0.5) * 0.07
      + (noise(fine, 257, x, y) - 0.5) * 0.09 + (rnd() - 0.5) * 0.05;
    for (let c = 0; c < 3; c++) d[k + c] = Math.max(0, Math.min(255, d[k + c] * k1));
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0.04 });
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.4 });

  const parts = Object.entries(buildParts()).map(([name, b]) => ({ name, geo: b.geometry() }));

  // lay it on its side: top of the drill away from the viewer
  const lay = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (const p of parts) p.geo.applyMatrix4(lay);
  // it settles on the battery's side and the motor barrel: find the small tip that lets both touch
  const lowest = (name, a, far) => {
    const pos = parts.find(p => p.name === name).geo.attributes.position, c = Math.cos(a), s = Math.sin(a);
    let m = Infinity;
    for (let i = 0; i < pos.count; i++) {
      if (far && pos.getZ(i) > -150) continue;
      m = Math.min(m, pos.getY(i) * c - pos.getZ(i) * s);
    }
    return m;
  };
  let a0 = -0.2, a1 = 0.2;
  const gap = a => lowest("body", a, true) - lowest("battery", a, false);
  const sign = Math.sign(gap(a0));
  for (let i = 0; i < 40; i++) { const a = (a0 + a1) / 2; if (Math.sign(gap(a)) === sign) a0 = a; else a1 = a; }
  const settle = new THREE.Matrix4().makeRotationX(a0);
  const yaw = new THREE.Matrix4().makeRotationY(-THREE.MathUtils.degToRad(15));
  const box = new THREE.Box3();
  for (const p of parts) {
    p.geo.applyMatrix4(settle).applyMatrix4(yaw);
    p.geo.computeBoundingBox(); box.union(p.geo.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "power drill";
  for (const p of parts) {
    p.geo.translate(-c.x, -box.min.y, -c.z).scale(0.001, 0.001, 0.001);
    p.geo.computeBoundingBox(); p.geo.computeBoundingSphere();
    const m = new THREE.Mesh(p.geo, p.name === "chuck" ? steel : plastic);
    m.name = p.name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
