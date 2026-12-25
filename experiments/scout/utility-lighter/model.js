import * as THREE from "three";

// Junk utility lighter, lying on its side. Drawn in plan in millimetres:
// u runs along the tool (butt -135, tip +135), v runs from the gun's top (-) to
// the trigger side (+), y is up through the 24 mm thickness.

const MM = 0.001;
const T = 24;      // handle thickness
const TEX = 512;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();

// ---------- mesh builder: flat triangle soup with our own normals ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = (u, y, v) => V(u, y, v); // plan point -> x = u, z = v (mm)

function builder() {
  const pos = [], nor = [], uv = [];
  function tri(a, b, c) { // each: {p, n, t:[px,py]}
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const want = a.n.clone().add(b.n).add(c.n);
    const list = face.dot(want) < 0 ? [a, c, b] : [a, b, c];
    for (const q of list) {
      pos.push(q.p.x * MM, q.p.y * MM, q.p.z * MM);
      nor.push(q.n.x, q.n.y, q.n.z);
      uv.push(q.t[0] / TEX, 1 - q.t[1] / TEX);
    }
  }
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, quad, geometry };
}

// ---------- outlines ----------
const HANDLE = [
  [0, -16], [-16, -18], [-48, -19], [-82, -20], [-106, -19], [-122, -13],
  [-133, -1], [-135, 13], [-130, 23], [-120, 26.5], [-109, 23], [-96, 12],
  [-81, 3], [-71, -4], [-33, -4], [-16, 0], [0, 0],
];

// outward normal of edge a->b for this outline's direction of travel
const edgeN = (a, b) => new THREE.Vector2(-(b[1] - a[1]), b[0] - a[0]).normalize();

function inset(poly, d) {
  return poly.map((p, i) => {
    const n0 = edgeN(poly[(i + poly.length - 1) % poly.length], p);
    const n1 = edgeN(p, poly[(i + 1) % poly.length]);
    const m = n0.clone().add(n1).multiplyScalar(1 / (1 + n0.dot(n1)));
    return [p[0] - m.x * d, p[1] - m.y * d];
  });
}

// ---------- atlas mapping ----------
const topUV = (u, v) => [(u + 145) * 3.2, 4 + (v + 26) * 3.2];
const botUV = (u, v) => [(u + 145) * 1.5, 250 + (v + 26) * 1.5];
const sideUV = (s, y) => [s, 236 - (y / T) * 48];

const perim = [0];
for (let i = 0; i < HANDLE.length; i++) {
  const a = HANDLE[i], b = HANDLE[(i + 1) % HANDLE.length];
  perim.push(perim[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
}
const sScale = TEX / perim[HANDLE.length];

// ---------- handle ----------
function handleGeo() {
  const m = builder();
  const N = HANDLE.length;
  const inner = inset(HANDLE, 4.2);
  const B = 5.5; // edge rounding height
  const up = V(0, 1, 0), dn = V(0, -1, 0);
  const sharp = (i) => edgeN(HANDLE[(i + N - 1) % N], HANDLE[i])
    .dot(edgeN(HANDLE[i], HANDLE[(i + 1) % N])) < Math.cos(THREE.MathUtils.degToRad(50));
  // wall normal at vertex i as seen by edge e
  const wallN = (i, e) => {
    const eN = (k) => edgeN(HANDLE[k], HANDLE[(k + 1) % N]);
    const n = sharp(i) ? eN(e) : eN((i + N - 1) % N).add(eN(i)).normalize();
    return V(n.x, 0, n.y);
  };

  const contour = inner.map((p) => new THREE.Vector2(p[0], p[1]));
  for (const f of THREE.ShapeUtils.triangulateShape(contour, [])) {
    const top = f.map((i) => ({ p: P(inner[i][0], T, inner[i][1]), n: up, t: topUV(...inner[i]) }));
    const bot = f.map((i) => ({ p: P(inner[i][0], 0, inner[i][1]), n: dn, t: botUV(...inner[i]) }));
    m.tri(...top);
    m.tri(...bot);
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const s0 = perim[i] * sScale, s1 = perim[i + 1] * sScale;
    const a = HANDLE[i], b = HANDLE[j], c = inner[i], d = inner[j];
    const na = wallN(i, i), nb = wallN(j, i);
    const v = (p, y, n, s) => ({ p: P(p[0], y, p[1]), n, t: sideUV(s, y) });
    m.quad(v(a, B, na, s0), v(b, B, nb, s1), v(b, T - B, nb, s1), v(a, T - B, na, s0));
    m.quad(v(a, T - B, na, s0), v(b, T - B, nb, s1), v(d, T, up, s1), v(c, T, up, s0));
    m.quad(v(c, 0, dn, s0), v(d, 0, dn, s1), v(b, B, nb, s1), v(a, B, na, s0));
  }
  return m.geometry();
}

// ---------- trigger guard: a flat moulded band, ends sunk in the handle ----------
function guardGeo() {
  const m = builder();
  const path = [[-88, 3], [-76, 20], [-57, 26], [-30, 24.5], [-15, 14], [-12, -4]];
  const W = 1.7, y0 = 9, y1 = 15;
  const n2 = (a, b) => new THREE.Vector2(-(b[1] - a[1]), b[0] - a[0]).normalize();
  const ring = path.map((p, i) => {
    const a = path[Math.max(i - 1, 0)], b = path[Math.min(i + 1, path.length - 1)];
    const n = n2(a, b);
    return { out: [p[0] + n.x * W, p[1] + n.y * W], in: [p[0] - n.x * W, p[1] - n.y * W], n: V(n.x, 0, n.y) };
  });
  let s = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const A = ring[i], B = ring[i + 1];
    const s1 = s + Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    const t = (d, k) => [240 + d * 2.4, 254 + k];
    const v = (q, y, n, d, k) => ({ p: P(q[0], y, q[1]), n, t: t(d, k) });
    const up = V(0, 1, 0), dn = V(0, -1, 0);
    const na = A.n, nb = B.n, ia = na.clone().negate(), ib = nb.clone().negate();
    m.quad(v(A.out, y1, up, s, 0), v(B.out, y1, up, s1, 0), v(B.in, y1, up, s1, 11), v(A.in, y1, up, s, 11));
    m.quad(v(A.out, y0, na, s, 12), v(B.out, y0, nb, s1, 12), v(B.out, y1, nb, s1, 34), v(A.out, y1, na, s, 34));
    m.quad(v(A.in, y0, ia, s, 12), v(B.in, y0, ib, s1, 12), v(B.in, y1, ib, s1, 34), v(A.in, y1, ia, s, 34));
    m.quad(v(A.out, y0, dn, s, 0), v(B.out, y0, dn, s1, 0), v(B.in, y0, dn, s1, 11), v(A.in, y0, dn, s, 11));
    s = s1;
  }
  return m.geometry();
}

// ---------- trigger: snapped off to a short stub ----------
function triggerGeo() {
  const m = builder();
  // root sits just inside the handle; the broken end is ragged
  const out = [[-55, -5], [-45, -5], [-46.5, 3], [-49, 8.5], [-51, 3], [-56, 5]];
  const y0 = 9, y1 = 15;
  const tu = (u, v) => [250 + (u + 58) * 4, 298 + (v + 2) * 3];
  const contour = out.map((p) => new THREE.Vector2(...p));
  for (const f of THREE.ShapeUtils.triangulateShape(contour, [])) {
    for (const [y, n] of [[y1, V(0, 1, 0)], [y0, V(0, -1, 0)]])
      m.tri(...f.map((i) => ({ p: P(out[i][0], y, out[i][1]), n, t: tu(...out[i]) })));
  }
  for (let i = 1; i < out.length; i++) { // edge 0-1 is buried: no face
    const a = out[i], b = out[(i + 1) % out.length];
    const e = edgeN(a, b).negate(); // this outline runs the other way round
    const n = V(e.x, 0, e.y);
    const broken = i >= 2 && i <= 4;
    const bx = broken ? 330 : 252;
    const v = (p, y, k) => ({ p: P(p[0], y, p[1]), n, t: [bx + k, 300 + (y - y0) * 4] });
    m.quad(v(a, y0, 4), v(b, y0, 40), v(b, y1, 40), v(a, y1, 4));
  }
  return m.geometry();
}

// ---------- round parts along the barrel ----------
const SIDES = 7;
const ROD = 4.6, NOZ = 6;

function barrelPath() {
  const a = V(9, 12, -8), b = V(66, 12, -8), c = V(82, 11.2, -9.8);
  const tipY = NOZ * 0.99, tipX = 135;
  const k = (tipX - c.x) / 53;
  const e = V(tipX, tipY, -9.8 - 8.6 * k);
  const d = c.clone().lerp(e, (108 - c.x) / (e.x - c.x));
  return { a, b, c, d, e };
}

// ring of points round the axis at p, perpendicular to dir; k = 0 points down
function ringAt(p, dir, r, n = SIDES) {
  const t = dir.clone().normalize();
  const down = V(0, -1, 0).addScaledVector(t, t.y).normalize();
  const side = t.clone().cross(down).normalize();
  return Array.from({ length: n + 1 }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    const nn = down.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
    return { p: p.clone().addScaledVector(nn, r), n: nn, f: k / n };
  });
}

const barrelX = (u) => (u - 9) * 3.4;           // texture x along the barrel
const barrelY = (f) => 340 + f * 80;

function steelGeo() {
  const m = builder();
  const { a, b, c, d, e } = barrelPath();
  const d0 = b.clone().sub(a).normalize(), d1 = c.clone().sub(b).normalize(), d2 = e.clone().sub(c).normalize();
  const rings = [
    ringAt(a, d0, ROD),
    ringAt(b, d0.clone().add(d1), ROD),
    ringAt(c, d1.clone().add(d2), ROD),
    ringAt(d, d2, ROD),
  ];
  const at = [a, b, c, d];
  const tex = (q, u) => ({ p: q.p, n: q.n, t: [barrelX(u), barrelY(q.f)] });
  const band = (r0, u0, r1, u1) => {
    for (let k = 0; k < SIDES; k++)
      m.quad(tex(r0[k], u0), tex(r0[k + 1], u0), tex(r1[k + 1], u1), tex(r1[k], u1));
  };
  for (let i = 0; i < 3; i++) band(rings[i], at[i].x, rings[i + 1], at[i + 1].x);

  // nozzle sleeve: step, body, thin lip, dim hollow
  const n0 = ringAt(d, d2, NOZ), n1 = ringAt(e, d2, NOZ);
  const back = d2.clone().negate();
  const flat = (r, n, u) => r.map((q) => ({ p: q.p, n, f: q.f, u }));
  band(flat(rings[3], back, 108), 106.5, flat(n0, back, 108), 108);
  band(n0, d.x, n1, e.x);
  const lipO = flat(n1, d2), lipI = flat(ringAt(e, d2, NOZ - 1.6), d2);
  const hole = (q) => ({ p: q.p, n: q.n, t: [250 + Math.sin(q.f * 6.283) * 14, 478 + Math.cos(q.f * 6.283) * 14] });
  const lipT = (q) => ({ p: q.p, n: q.n, t: [300 + Math.sin(q.f * 6.283) * 14, 478 + Math.cos(q.f * 6.283) * 14] });
  for (let k = 0; k < SIDES; k++)
    m.quad(lipT(lipO[k]), lipT(lipO[k + 1]), lipT(lipI[k + 1]), lipT(lipI[k]));
  const deep = e.clone().addScaledVector(d2, -6);
  for (let k = 0; k < SIDES; k++)
    m.tri(hole(lipI[k]), hole(lipI[k + 1]), { p: deep, n: d2, t: [250, 478] });

  // collar at the handle's nose, closing down onto the rod
  const CN = 10, R = 7.8, x0 = -3, x1 = 11;
  const c0 = ringAt(V(x0, 12, -8), V(1, 0, 0), R, CN), c1 = ringAt(V(x1, 12, -8), V(1, 0, 0), R, CN);
  const ct = (q, x) => ({ p: q.p, n: q.n, t: [6 + (x - x0) * 6, 446 + q.f * 62] });
  for (let k = 0; k < CN; k++) m.quad(ct(c0[k], x0), ct(c0[k + 1], x0), ct(c1[k + 1], x1), ct(c1[k], x1));
  const fx = V(1, 0, 0);
  const inner = ringAt(V(x1, 12, -8), fx, ROD);
  const face = (q, r) => ({ p: q.p, n: fx, t: [140 + Math.sin(q.f * 6.283) * r, 478 + Math.cos(q.f * 6.283) * r] });
  let i = 0, j = 0;
  while (i < CN || j < SIDES) {
    if (j >= SIDES || (i < CN && (i + 1) / CN <= (j + 1) / SIDES)) {
      m.tri(face(c1[i], 28), face(c1[i + 1], 28), face(inner[j], 17)); i++;
    } else {
      m.tri(face(inner[j], 17), face(inner[j + 1], 17), face(c1[i], 28)); j++;
    }
  }
  return m.geometry();
}

// ---------- texture ----------
function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");

  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const fill = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function soft(x, y, r, c, a, sx = 1, sy = 1, rot = 0) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.restore();
  }
  // base colour + slow unevenness + fine grain, kept inside its own box
  function material(x, y, w, h, base, unev = 0.07) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    fill(x, y, w, h, base);
    for (let i = 0; i < (w * h) / 700; i++)
      soft(x + rnd() * w, y + rnd() * h, rr(14, 40), rnd() < 0.5 ? [40, 18, 12] : [215, 190, 170], rr(0.3, 1) * unev);
    const img = g.getImageData(x, y, w, h), d = img.data;
    const cell = 2, cols = Math.ceil(w / cell) + 1;
    const nz = Array.from({ length: cols * (Math.ceil(h / cell) + 1) }, () => rnd() - 0.5);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const n = (nz[Math.floor(j / cell) * cols + Math.floor(i / cell)] * 0.7 + (rnd() - 0.5) * 0.3) * 13;
      const o = (j * w + i) * 4;
      d[o] += n; d[o + 1] += n; d[o + 2] += n;
    }
    g.putImageData(img, x, y);
    g.restore();
  }
  const BRICK = "#6f3a33";
  material(0, 0, 512, 184, BRICK);
  material(0, 184, 512, 62, BRICK, 0.05);
  material(0, 246, 232, 90, BRICK);      // underside
  material(232, 246, 280, 46, BRICK, 0.04); // guard
  const fade = (x, y, w, h, x0, y0, x1, y1, stops) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    for (const [at, a] of stops) gr.addColorStop(at, `rgba(166,134,120,${a})`);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  };
  const [, vTop] = topUV(0, -23), [, vMid] = topUV(0, 6);
  fade(0, 0, 512, 184, 0, vTop, 0, vMid, [[0, 0.36], [0.45, 0.2], [1, 0]]);
  const sEnd = perim[6] * sScale;
  fade(0, 184, 512, 62, 0, 0, sEnd + 40, 0, [[0, 0.27], [0.8, 0.25], [1, 0]]);
  material(232, 292, 280, 46, "#393836", 0.04); // trigger
  fill(328, 296, 60, 34, "rgba(150,142,134,0.22)"); // broken plastic, barely paler
  for (let i = 0; i < 40; i++) soft(rr(330, 372), rr(298, 326), rr(2, 5), [20, 18, 17], 0.35);
  material(0, 338, 512, 104, "#77746d", 0.06);  // barrel steel
  material(0, 442, 200, 70, "#6d6b67", 0.06);   // collar
  material(200, 442, 130, 70, "#77746d", 0.05);

  const line = (pts, w, c) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
  };

  // ----- scuffs: soft paler patches made of many faint short strokes -----
  function scuff(cx, cy, rx, ry, ang, count, strength = 1) {
    for (let i = 0; i < 26; i++)
      soft(cx + rr(-rx, rx) * 0.7, cy + rr(-ry, ry) * 0.7, rr(5, 13), [178, 142, 128], 0.085 * strength, 1.5, 0.8, ang);
    for (let i = 0; i < count; i++) {
      const a = rnd() * 6.283, d = Math.pow(rnd(), 0.7);
      const x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry;
      const len = rr(3, 15), an = ang + rr(-0.18, 0.18);
      line([[x, y], [x + Math.cos(an) * len, y + Math.sin(an) * len]], rr(0.7, 1.6),
        rnd() < 0.75 ? `rgba(186,156,142,${rr(0.14, 0.4) * strength})` : `rgba(58,30,26,${rr(0.15, 0.35) * strength})`);
    }
  }
  const S = topUV;
  scuff(...S(-122, 13), 34, 36, -0.95, 210, 1.15);
  scuff(...S(-27, -3), 52, 18, 0.12, 105, 1);

  // ----- moulded details -----
  function screw(u, v) {
    const [x, y] = S(u, v);
    soft(x, y, 11, [30, 12, 10], 0.35);
    g.fillStyle = "#4a2723"; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill();
    g.fillStyle = "#5b5650"; g.beginPath(); g.arc(x, y + 0.5, 5, 0, 7); g.fill();
    line([[x - 3.5, y - 2], [x + 3.5, y + 3]], 1.6, "#2b2826");
    line([[x - 3, y + 3], [x + 3, y - 2]], 1.6, "#2b2826");
    g.strokeStyle = "rgba(220,180,160,0.35)"; g.lineWidth = 1.4;
    g.beginPath(); g.arc(x, y, 8, 0.4, 2.7); g.stroke();
  }
  screw(-128, 6);
  screw(-9, -8);

  // fuel window: smoky plastic in a moulded bezel, a little fuel left
  const [wcx, wcy] = S(-108, -2.5);
  const ww = 84, wh = 29, wx = -ww / 2, wy = -wh / 2;
  g.save(); g.translate(wcx, wcy); g.rotate(-0.36);
  const rrect = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  rrect(wx - 5, wy - 5, ww + 10, wh + 10, 11, "#63322d");
  rrect(wx - 4, wy - 2, ww + 8, wh + 7, 10, "rgba(208,162,142,0.4)"); // lit lower edge
  rrect(wx - 1, wy - 1, ww + 2, wh + 2, 8, "#2b211f");
  rrect(wx + 1, wy + 2, ww - 2, wh - 3, 6, "#5c5650");              // empty, clouded
  rrect(wx + 1, wy + 2, ww * 0.36, wh - 3, 6, "#94805a");            // fuel
  line([[wx + 1 + ww * 0.36, wy + 3], [wx + 1 + ww * 0.36 - 2, wy + wh - 2]], 2, "rgba(224,206,160,0.65)");
  line([[wx + 9, wy + 7], [wx + ww - 14, wy + 7]], 2.6, "rgba(205,200,190,0.28)");
  g.restore();

  // print, faded
  g.font = "bold 19px Arial, sans-serif";
  g.textBaseline = "middle"; g.textAlign = "left";
  g.fillStyle = "rgba(186,172,146,0.82)";
  const [tx, ty] = S(-66, -11.4);
  g.save(); g.translate(tx, ty);
  let x = 0;
  for (const ch of "LONG REACH") { g.fillText(ch, x, 0); x += g.measureText(ch).width + 1.6; }
  g.restore();
  for (let i = 0; i < 45; i++) soft(tx + rr(0, x), ty + rr(-9, 9), rr(2, 5), [132, 70, 62], rr(0.3, 0.7));

  // crack: from the top edge, past the window, thinning to nothing
  function crack(pts, w0, w1) {
    const fine = [];
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 5; k++) {
      const t = k / 5;
      fine.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + rr(-1, 1),
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + rr(-1, 1)]);
    }
    fine.push(pts[pts.length - 1]);
    for (let i = 0; i < fine.length - 1; i++) {
      const w = w0 + (w1 - w0) * (i / (fine.length - 1));
      line([[fine[i][0] + w * 0.8, fine[i][1] + 0.6], [fine[i + 1][0] + w * 0.8, fine[i + 1][1] + 0.6]], w * 0.5, "rgba(204,156,138,0.55)");
      line([fine[i], fine[i + 1]], w, "rgba(30,11,9,0.92)");
    }
  }
  crack([S(-86, -19.5), S(-90, -15), S(-91, -12), S(-96, -10.5)], 4.4, 2.2);
  crack([S(-102, 1), S(-99.5, 5), S(-102, 8), S(-101, 13)], 2.6, 0.4);

  // ----- side wall: parting line, heel ribs, scuffs, the crack running over the edge -----
  line([[0, 213.5], [512, 213.5]], 1.4, "rgba(214,170,150,0.28)");
  line([[0, 212], [512, 212]], 1.6, "rgba(42,18,15,0.5)");
  const sAt = (i, f = 0) => (perim[i] + (perim[i + 1] - perim[i]) * f) * sScale;
  for (let k = 0; k < 5; k++) { // grip ribs on the back of the butt
    const xx = sAt(6, 0.1) + k * 9;
    line([[xx, 196], [xx, 229]], 2.6, "rgba(42,18,15,0.5)");
    line([[xx + 2.4, 196], [xx + 2.4, 229]], 1.4, "rgba(214,170,150,0.28)");
  }
  scuff(sAt(8, 0.4), 206, 34, 17, 0.1, 75);
  scuff(sAt(4, 0.3), 200, 26, 10, 0.05, 30, 0.7);
  // crack continues down the top edge at u = -87
  const cs = sAt(3, (86 - 82) / 24);
  crack([[cs, 190], [cs + 2, 198], [cs - 1, 205]], 2.6, 0.4);

  // ----- barrel: slots, a crimp line, soot -----
  const slot = (u0, u1, f) => {
    const y = barrelY(f), x0 = barrelX(u0), x1 = barrelX(u1);
    line([[x0, y + 3.5], [x1, y + 3.5]], 2, "rgba(150,143,132,0.8)");
    line([[x0, y], [x1, y]], 6, "#0e0d0c");
  };
  const ring = (u, c, w) => fill(barrelX(u), 340, w, 80, c);
  ring(111, "rgba(30,28,26,0.3)", 3); ring(112, "rgba(200,194,182,0.16)", 2);
  ring(17, "rgba(30,28,26,0.45)", 3); ring(18, "rgba(200,194,182,0.35)", 2);
  // collar grooves
  for (const xx of [30, 38, 46]) {
    fill(xx, 446, 3, 62, "rgba(30,28,26,0.55)");
    fill(xx + 3, 446, 2, 62, "rgba(200,194,182,0.3)");
  }

  // soot: soft black film, heaviest at the tip, fading back raggedly
  g.save(); g.beginPath(); g.rect(0, 338, 440, 104); g.clip();
  const soot = g.createLinearGradient(barrelX(83), 0, barrelX(135), 0);
  for (const [at, a] of [[0, 0], [0.14, 0.17], [0.3, 0.42], [0.48, 0.66], [0.7, 0.8], [1, 0.9]])
    soot.addColorStop(at, `rgba(24,21,19,${a})`);
  g.fillStyle = soot; g.fillRect(barrelX(83), 338, 440 - barrelX(83), 104);
  for (let i = 0; i < 420; i++) {
    const t = rnd();                           // 0 at the tip, 1 furthest back
    soft(barrelX(136 - t * 48 + rr(-3, 3)), rr(336, 444), rr(5, 12), [24, 21, 19], 0.13 * (1 - t), 1.8, 0.8);
  }
  g.restore();
  for (const f of [1.5 / 7, 3.5 / 7, 5.5 / 7]) slot(114, 130, f);
  // lip and hollow
  material(276, 454, 48, 48, "#3a3633", 0.05);
  for (let i = 0; i < 50; i++) soft(rr(280, 320), rr(458, 498), rr(3, 8), [20, 17, 15], 0.35);
  fill(230, 458, 40, 40, "#24211f");
  soft(250, 478, 16, [8, 7, 6], 0.8);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  seed = 7;
  const map = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.4 });

  const tool = new THREE.Group();
  const add = (name, geo, mat) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    tool.add(mesh);
  };
  add("handle", handleGeo(), plastic);
  add("guard", guardGeo(), plastic);
  add("trigger", triggerGeo(), plastic);
  add("barrel", steelGeo(), steel);

  // turn the tip a little towards the viewer, then centre over the origin
  tool.rotation.y = THREE.MathUtils.degToRad(-15);
  tool.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(tool, true);
  const c = box.getCenter(new THREE.Vector3());
  tool.position.set(-c.x, -box.min.y, -c.z);

  const root = new THREE.Group();
  root.name = "utility lighter";
  root.add(tool);
  return root;
}
