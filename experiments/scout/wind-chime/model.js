import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const YAW = THREE.MathUtils.degToRad(-10);
// u runs from the top disc (right) to the far tube ends (left); v points to the front
const W = (u, v, y) => V(-Math.cos(YAW) * u - Math.sin(YAW) * v, y, -Math.sin(YAW) * u + Math.cos(YAW) * v).multiplyScalar(0.001);
const mm = 0.001;

const R_TUBE = 12 * mm, SIDES = 8, APO = R_TUBE * Math.cos(Math.PI / SIDES);
const LONGEST = 380;
const HOLE = 60; // cord hole, mm from the top end of each tube

/* ---------------- texture ---------------- */
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const T = {
  hollow: { x: 2, y: 198, w: 60, h: 60 },
  discOut: { x: 70, y: 198, w: 128, h: 128 },
  discIn: { x: 206, y: 198, w: 128, h: 128 },
  clapper: { x: 342, y: 198, w: 100, h: 100 },
  sail: { x: 2, y: 334, w: 200, h: 130 },
  edge: { x: 210, y: 334, w: 290, h: 30 },
  cord: { x: 210, y: 374, w: 290, h: 14 },
  end: { x: 210, y: 398, w: 40, h: 30 },
};

function paint(tubes) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = rng(91);
  g.fillStyle = "#695f51";
  g.fillRect(0, 0, 512, 512);

  const dab = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  const clip = (x, y, w, h, fn) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    fn();
    g.restore();
  };
  const grain = (x, y, w, h, amt) => {
    for (let i = 0; i < (w * h) / 5; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,250,240,${amt * r()})` : `rgba(20,16,10,${amt * r()})`;
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 1.5, 1 + r());
    }
  };

  // tubes: one strip each, at its true length; plain dull aluminium, grime at the ends only
  tubes.forEach((t, i) => {
    const y = i * 32, px = (d) => 2 + (d / LONGEST) * 508, deep = (20 / LONGEST) * 508;
    clip(0, y, 512, 32, () => {
      g.fillStyle = "#6f6d68";
      g.fillRect(0, y, 512, 32);
      for (let k = 0; k < 900; k++) {
        g.fillStyle = r() < 0.5 ? `rgba(235,233,224,${0.06 * r()})` : `rgba(30,28,22,${0.07 * r()})`;
        g.fillRect(r() * 512, y + r() * 32, 3 + r() * 3, 1);
      }
      for (const [at, dir] of [[px(0), 1], [px(t.len), -1]]) {
        const gr = g.createLinearGradient(at, 0, at + dir * deep, 0);
        gr.addColorStop(0, "rgba(58,47,34,0.62)");
        gr.addColorStop(0.45, "rgba(58,47,34,0.28)");
        gr.addColorStop(1, "rgba(58,47,34,0)");
        g.fillStyle = gr;
        g.fillRect(Math.min(at, at + dir * deep) - (dir > 0 ? 3 : 0), y, deep + 3, 32);
        for (let k = 0; k < 90; k++) {
          const d = Math.pow(r(), 1.6) * (deep - 5);
          g.save();
          g.translate(at + dir * d, y + r() * 32);
          g.scale(2, 1);
          dab(0, 0, 1 + r() * 1.8, r() < 0.6 ? "62,48,32" : "40,38,30", 0.3);
          g.restore();
        }
      }
      // cord hole on the upper side
      const hx = px(t.hole || HOLE), hy = y + 16;
      g.fillStyle = "rgba(168,166,156,0.5)";
      g.beginPath(); g.ellipse(hx + 1.2, hy + 0.5, 5.8, 2.3, 0, 0, 7); g.fill();
      g.fillStyle = "#35322c";
      g.beginPath(); g.ellipse(hx, hy, 4.8, 1.8, 0, 0, 7); g.fill();
      if (t.bendAt) {
        const bx = px(t.bendAt);
        g.fillStyle = "rgba(40,38,32,0.3)";
        g.fillRect(bx - 2, y, 3, 32);
        g.fillStyle = "rgba(180,178,168,0.22)";
        g.fillRect(bx + 3, y, 2, 32);
      }
    });
  });

  // open tube end: thin metal wall round a dim bore
  {
    const { x, y, w, h } = T.hollow, cx = x + w / 2, cy = y + h / 2;
    g.fillStyle = "#7c7a74";
    g.fillRect(x - 2, y - 2, w + 4, h + 4);
    for (let k = 0; k < 24; k++) dab(x + r() * w, y + r() * h, 5 + r() * 9, "62,50,36", 0.16);
    g.fillStyle = "#37342e";
    g.beginPath(); g.arc(cx, cy, 22.5, 0, 7); g.fill();
    dab(cx, cy - 4, 20, "14,13,11", 0.8);
    dab(cx + 3, cy + 14, 13, "132,128,116", 0.35);
  }

  // weathered wood: straight fine grain, bleached toward one side
  const wood = (a, opt = {}) => {
    const { x, y, w, h } = a;
    clip(x - 3, y - 3, w + 6, h + 6, () => {
      g.fillStyle = opt.base || "#665c4f";
      g.fillRect(x - 3, y - 3, w + 6, h + 6);
      for (let k = 0; k < (w * h) / 500; k++) dab(x + r() * w, y + r() * h, 8 + r() * 16, r() < 0.5 ? "152,142,124" : "52,42,30", 0.11);
      let ly = y - 2;
      while (ly < y + h + 2) {
        const x0 = x - 3 + (r() < 0.55 ? 0 : r() * w * 0.6), x1 = r() < 0.55 ? x + w + 3 : x0 + w * (0.25 + r() * 0.6);
        const gr = g.createLinearGradient(x0, 0, x1, 0);
        const col = r() < 0.68 ? "54,44,32" : "184,174,156", al = 0.14 + r() * 0.24;
        gr.addColorStop(0, `rgba(${col},0)`);
        gr.addColorStop(0.3, `rgba(${col},${al})`);
        gr.addColorStop(0.75, `rgba(${col},${al * 0.8})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr;
        g.fillRect(x0, ly, x1 - x0, 1 + r() * 0.9);
        ly += 2.4 + r() * 3.6;
      }
      grain(x, y, w, h, 0.1);
      if (opt.bleach !== false) {
        for (let k = 0; k < 170; k++) {
          const f = Math.pow(r(), 1.5) * 0.55;
          dab(x + r() * w, y + f * h, 7 + r() * 13, "178,173,161", 0.13);
        }
        for (let k = 0; k < 80; k++) dab(x + r() * w, y + h - Math.pow(r(), 2) * h * 0.3, 4 + r() * 10, "48,40,30", 0.14);
      }
    });
  };
  // a split: tapering hairline from an edge along the grain
  const split = (x0, y0, x1, y1, wide) => {
    g.fillStyle = "rgba(40,32,23,0.85)";
    g.beginPath();
    g.moveTo(x0, y0 - wide / 2);
    g.lineTo((x0 + x1) / 2, (y0 + y1) / 2 + 0.3);
    g.lineTo(x1, y1);
    g.lineTo((x0 + x1) / 2, (y0 + y1) / 2 + 1.2);
    g.lineTo(x0, y0 + wide / 2);
    g.fill();
  };
  const hole = (x, y, rad) => {
    dab(x, y, rad * 3, "46,38,28", 0.5);
    g.fillStyle = "rgba(190,180,160,0.6)";
    g.beginPath(); g.arc(x + 1, y + 1.2, rad + 0.6, 0, 7); g.fill();
    g.fillStyle = "#2f2a23";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  };
  // turned edge groove, shadow and lit lip
  const groove = (a, f) => {
    const cx = a.x + a.w / 2, cy = a.y + a.h / 2;
    g.lineWidth = 2;
    g.strokeStyle = "rgba(45,36,26,0.5)";
    g.beginPath(); g.arc(cx, cy, (a.w / 2) * f, 0, 7); g.stroke();
    g.strokeStyle = "rgba(196,186,166,0.3)";
    g.beginPath(); g.arc(cx, cy, (a.w / 2) * f - 2, 0, 7); g.stroke();
  };

  wood(T.discOut);
  groove(T.discOut, 0.8);
  hole(T.discOut.x + 64, T.discOut.y + 64, 5);
  split(T.discOut.x + 1, T.discOut.y + 86, T.discOut.x + 46, T.discOut.y + 83, 4);

  wood(T.discIn, { base: "#5f564a" });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    hole(T.discIn.x + 64 + 53 * Math.cos(a), T.discIn.y + 64 + 53 * Math.sin(a), 3.6);
  }
  hole(T.discIn.x + 64, T.discIn.y + 64, 4.5);

  wood(T.clapper);
  groove(T.clapper, 0.72);
  hole(T.clapper.x + 50, T.clapper.y + 50, 4.5);
  split(T.clapper.x + 99, T.clapper.y + 36, T.clapper.x + 66, T.clapper.y + 38, 3);

  wood(T.sail);
  // cord hole near the pointed end, and the hairline running on from the split
  hole(T.sail.x + 22, T.sail.y + T.sail.h / 2, 5);
  split(T.sail.x + T.sail.w * 0.56, T.sail.y + T.sail.h * 0.5 + 2, T.sail.x + T.sail.w * 0.32, T.sail.y + T.sail.h * 0.5 - 1, 2.4);

  wood(T.edge, { base: "#5c5347", bleach: false });
  for (let k = 0; k < 60; k++) dab(T.edge.x + r() * T.edge.w, T.edge.y + r() * 8, 4 + r() * 7, "180,172,156", 0.14);
  wood(T.end, { base: "#756b5d", bleach: false });

  // twisted cord
  {
    const { x, y, w, h } = T.cord;
    clip(x - 2, y - 3, w + 4, h + 6, () => {
      g.fillStyle = "#594e40";
      g.fillRect(x - 2, y - 3, w + 4, h + 6);
      g.lineWidth = 1.6;
      for (let k = -2; k < w / 5 + 2; k++) {
        g.strokeStyle = r() < 0.5 ? "rgba(48,40,30,0.45)" : "rgba(146,134,112,0.32)";
        g.beginPath(); g.moveTo(x + k * 5, y - 2); g.lineTo(x + k * 5 + 7, y + h + 2); g.stroke();
      }
      for (let k = 0; k < 20; k++) dab(x + r() * w, y + r() * h, 6 + r() * 12, "40,34,26", 0.14);
    });
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------------- geometry helpers ---------------- */
function builder() {
  const pos = [], nor = [], uv = [];
  const api = {
    // three corners {p, n, t:[px,py]}; the winding follows the normals
    tri(a, b, c) {
      const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      const want = a.n.clone().add(b.n).add(c.n);
      if (face.dot(want) < 0) [b, c] = [c, b];
      for (const q of [a, b, c]) {
        pos.push(q.p.x, q.p.y, q.p.z);
        nor.push(q.n.x, q.n.y, q.n.z);
        uv.push(q.t[0] / 512, 1 - q.t[1] / 512);
      }
    },
    quad(a, b, c, d) {
      api.tri(a, b, c);
      api.tri(a, c, d);
    },
    mesh(mat, name) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, mat);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
  return api;
}

// a hollow tube along a list of centre points; pinch flattens the ring at a kink
function tube(b, pts, strip, pinch = {}) {
  const side = pts[1].clone().sub(pts[0]).normalize().cross(UP).normalize();
  let dist = 0;
  const rings = pts.map((p, i) => {
    if (i) dist += p.distanceTo(pts[i - 1]);
    const d0 = i ? p.clone().sub(pts[i - 1]).normalize() : null;
    const d1 = i < pts.length - 1 ? pts[i + 1].clone().sub(p).normalize() : null;
    const t = (d0 && d1 ? d0.clone().add(d1) : d0 || d1).clone().normalize();
    const n1 = side.clone().addScaledVector(t, -side.dot(t)).normalize();
    const n2 = n1.clone().cross(t).normalize();
    if (n2.y < 0) n2.negate();
    const corners = [];
    for (let k = 0; k <= SIDES; k++) {
      const a = -Math.PI / 2 + Math.PI / SIDES + ((k % SIDES) / SIDES) * Math.PI * 2;
      const n = n1.clone().multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a)).normalize();
      const off = n1.clone().multiplyScalar(Math.cos(a) * R_TUBE).addScaledVector(n2, Math.sin(a) * R_TUBE * (pinch[i] || 1));
      corners.push({ p: p.clone().add(off), n, t: [2 + (dist / (LONGEST * mm)) * 508, strip * 32 + 2 + (k / SIDES) * 28] });
    }
    return { corners, t };
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < SIDES; k++)
      b.quad(rings[i].corners[k], rings[i].corners[k + 1], rings[i + 1].corners[k + 1], rings[i + 1].corners[k]);
  // ends: a shallow funnel, painted as wall and bore
  const H = T.hollow, hx = H.x + H.w / 2, hy = H.y + H.h / 2;
  for (const [end, sign] of [[0, -1], [rings.length - 1, 1]]) {
    const out = rings[end].t.clone().multiplyScalar(sign);
    const mid = { p: pts[end].clone().addScaledVector(out, -13 * mm), n: out, t: [hx, hy] };
    const rim = rings[end].corners.map((q, k) => {
      const a = -Math.PI / 2 + Math.PI / SIDES + (k / SIDES) * Math.PI * 2;
      return { p: q.p, n: out, t: [hx + 29.5 * Math.cos(a), hy - 29.5 * Math.sin(a)] };
    });
    for (let k = 0; k < SIDES; k++) b.tri(rim[k], rim[k + 1], mid);
  }
}

// a flat board: outline in its own plane, centre c, axes ax and ay, thickness th
function board(b, outline, c, ax, ay, th, front, back, map) {
  const nz = ax.clone().cross(ay).normalize();
  const at = (q, s) => c.clone().addScaledVector(ax, q.x).addScaledVector(ay, q.y).addScaledVector(nz, (s * th) / 2);
  const faces = THREE.ShapeUtils.triangulateShape(outline, []);
  for (const [s, area] of [[1, front], [-1, back]]) {
    const n = nz.clone().multiplyScalar(s);
    for (const f of faces) b.tri(...f.map((i) => ({ p: at(outline[i], s), n, t: map(outline[i], area) })));
  }
  return { at, nz };
}

function rimWall(b, outline, at, ax, ay, smooth) {
  const E = T.edge;
  let ccw = 0;
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    ccw += p.x * q.y - q.x * p.y;
  });
  const flip = ccw > 0 ? 1 : -1;
  const N = outline.length;
  const normals = outline.map((p, i) => {
    const q = outline[(i + 1) % N];
    return new THREE.Vector2(q.y - p.y, p.x - q.x).multiplyScalar(flip).normalize();
  });
  let run = 0;
  const total = outline.reduce((s, p, i) => s + p.distanceTo(outline[(i + 1) % N]), 0);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, p = outline[i], q = outline[j];
    const u0 = E.x + (run / total) * E.w;
    run += p.distanceTo(q);
    const u1 = E.x + (run / total) * E.w;
    const nAt = (k) => {
      let n = normals[i];
      if (smooth(k)) n = normals[(k - 1 + N) % N].clone().add(normals[k]).normalize();
      return ax.clone().multiplyScalar(n.x).addScaledVector(ay, n.y).normalize();
    };
    const na = nAt(i), nb = nAt(j);
    b.quad(
      { p: at(p, 1), n: na, t: [u0, E.y + 2] },
      { p: at(q, 1), n: nb, t: [u1, E.y + 2] },
      { p: at(q, -1), n: nb, t: [u1, E.y + E.h - 2] },
      { p: at(p, -1), n: na, t: [u0, E.y + E.h - 2] }
    );
  }
}

// cord: a low ridge (two faces) along a smooth curve
function cord(b, pts, segs, rad = 2.1 * mm, fray = false) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const C = T.cord;
  let prev = null, run = 0, last = null;
  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const p = curve.getPoint(s);
    p.y = Math.max(p.y, rad * 0.7);
    if (last) run += p.distanceTo(last);
    last = p;
    const t = curve.getTangent(s);
    let side = t.clone().cross(UP);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    const top = side.clone().cross(t).normalize();
    if (top.y < 0) top.negate();
    const w = fray && i === segs ? 1.7 : 1;
    const u = C.x + 2 + Math.min(run / 0.45, 1) * (C.w - 4);
    const cross = [
      [side.clone().multiplyScalar(-1.2 * w).addScaledVector(top, -0.7), side.clone().multiplyScalar(-1), C.y + 1],
      [top.clone().multiplyScalar(fray && i === segs ? 0.2 : 1), top.clone(), C.y + C.h / 2],
      [side.clone().multiplyScalar(1.2 * w).addScaledVector(top, -0.7), side.clone(), C.y + C.h - 1],
    ].map(([o, n, ty]) => ({ p: p.clone().addScaledVector(o, rad), n: n.addScaledVector(top, 0.45).normalize(), t: [u, ty] }));
    if (prev)
      for (let k = 0; k < 2; k++) b.quad(prev[k], prev[k + 1], cross[k + 1], cross[k]);
    prev = cross;
  }
}

/* ---------------- the chime ---------------- */
export default function make() {
  // the five that still hang: [top u, top v, fan angle, length], longest at the back
  const lie = [
    [35, -56, -5, 380],
    [35, -28, -2.5, 344],
    [35, 0, 0, 272],
    [35, 28, 2.5, 236],
    [35, 56, 5, 200],
  ].map(([u, v, a, len]) => {
    const du = Math.cos((a * Math.PI) / 180), dv = Math.sin((a * Math.PI) / 180);
    return { len, top: [u, v], at: (d, y = APO / mm) => W(u + du * d, v + dv * d, y) };
  });

  // the sixth lies across the others, its end bent down and aside
  const yOver = (2 * APO) / mm + APO / mm - 0.3;
  const a0 = [105, 100], bend = [232, -78], tip = [288, -127];
  const seg = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const along = (p, q, f, y) => W(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, y);
  const l1 = seg(a0, bend), l2 = seg(bend, tip);
  const bentPts = [
    W(a0[0], a0[1], yOver),
    along(a0, bend, 1 - 8 / l1, yOver),
    along(bend, tip, 9 / l2, yOver - 1.2),
    W(tip[0], tip[1], yOver - 10),
  ];
  const bentLen = bentPts.slice(1).reduce((s, p, i) => s + p.distanceTo(bentPts[i]), 0) / mm;
  const strips = lie.map((t) => ({ len: t.len }));
  strips.push({ len: bentLen, bendAt: l1, hole: 42 });

  const tex = paint(strips);
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0 });
  const root = new THREE.Group();
  root.name = "wind chime";

  lie.forEach((t, i) => {
    const b = builder();
    tube(b, [t.at(0), t.at(t.len)], i);
    root.add(b.mesh(metal, "tube " + (i + 1)));
  });
  {
    const b = builder();
    tube(b, bentPts, 5, { 1: 0.92, 2: 0.92 });
    root.add(b.mesh(metal, "tube 6 bent"));
  }

  /* top disc, on its edge, leaning back onto the tubes */
  const R = 49 * mm, TH = 15 * mm, lean = THREE.MathUtils.degToRad(22);
  const uDir = W(1, 0, 0).normalize(), vDir = W(0, 1, 0).normalize();
  const up = uDir.clone().multiplyScalar(Math.sin(lean)).addScaledVector(UP, Math.cos(lean));
  const xAx = vDir.clone();
  if (xAx.clone().cross(up).dot(uDir) > 0) xAx.negate(); // front face looks away from the tubes
  const round = (rad, n) =>
    Array.from({ length: n }, (_, k) => {
      const a = -Math.PI / 2 + Math.PI / n + (k / n) * Math.PI * 2;
      return new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad);
    });
  const discPts = round(R, 16);
  const apoD = R * Math.cos(Math.PI / 16);
  // the back face rim touches the ground, and the face rests on the middle tube
  const contactU = 35 - ((2 * APO) / mm) * Math.tan(lean);
  const foot = W(contactU, 0, 0);
  const discC = foot.clone().addScaledVector(up, apoD);
  const outN = xAx.clone().cross(up).normalize();
  discC.addScaledVector(outN, TH / 2);
  discC.y = apoD * Math.cos(lean) + (TH / 2) * Math.sin(lean);
  const roundMap = (rad) => (q, a) => [a.x + a.w / 2 + (q.x / rad) * (a.w / 2 - 1), a.y + a.h / 2 - (q.y / rad) * (a.h / 2 - 1)];
  {
    const b = builder();
    const d = board(b, discPts, discC, xAx, up, TH, T.discOut, T.discIn, roundMap(R));
    rimWall(b, discPts, d.at, xAx, up, () => true);
    root.add(b.mesh(wood, "top disc"));
  }

  /* clapper, lying flat */
  const clapC = W(300, 76, 8);
  {
    const b = builder();
    const pts = round(32 * mm, 11);
    const d = board(b, pts, clapC, vDir, uDir.clone().multiplyScalar(vDir.clone().cross(uDir).y > 0 ? 1 : -1), 16 * mm, T.clapper, T.clapper, roundMap(32 * mm));
    const ay = uDir.clone().multiplyScalar(vDir.clone().cross(uDir).y > 0 ? 1 : -1);
    rimWall(b, pts, d.at, vDir, ay, () => true);
    root.add(b.mesh(wood, "clapper"));
  }

  /* wind sail: flat wooden teardrop, split from its round end */
  const sailTip = [214, 128], sailDir = [0.972, 0.235];
  const SL = 124, SW = 78;
  {
    const b = builder();
    // (along, across) in mm from the pointed end; the outline runs round once
    const raw = [
      [0, 5], [30, 17], [62, 34], [90, 39], [110, 31], [121, 15],
      [123.9, 2.2], [69, -0.4], [123.9, -2.2],
      [121, -15], [110, -31], [90, -39], [62, -34], [30, -17], [0, -5],
    ];
    const pts = raw.map(([x, y]) => new THREE.Vector2(x * mm, y * mm));
    const ax = W(sailDir[0], sailDir[1], 0).normalize();
    let ay = ax.clone().cross(UP).normalize();
    if (ax.clone().cross(ay).y < 0) ay.negate();
    const c = W(sailTip[0], sailTip[1], 3.5);
    const map = (q, a) => [a.x + (q.x / (SL * mm)) * (a.w - 1), a.y + a.h / 2 - (q.y / (SW * mm)) * (a.h - 2)];
    const d = board(b, pts, c, ax, ay, 7 * mm, T.sail, T.sail, map);
    rimWall(b, pts, d.at, ax, ay, (k) => (k > 0 && k < 5) || (k > 9 && k < 14));
    root.add(b.mesh(wood, "sail"));
  }

  /* cords: from the rim of the disc, lying over the tubes and on the ground */
  {
    const b = builder();
    const dn = (u, v, y) => W(u, v, y);
    const sgn = Math.sign(xAx.dot(vDir));
    // a point on the disc's rim: x toward the front, y up the disc, as parts of its radius
    const rim = (x, y) =>
      discC.clone().addScaledVector(xAx, sgn * x * R).addScaledVector(up, y * R).addScaledVector(outN, -TH * 0.3);
    const top = (2 * APO) / mm + 1.5;
    const ends = [[-0.99, 0.05], [-0.8, 0.6], [0.1, 0.99], [0.8, 0.6], [0.99, 0.05]];
    lie.forEach((t, i) => {
      const from = rim(...ends[i]);
      const touch = t.at(9, top);
      const sag = from.clone().lerp(touch, 0.6);
      sag.y = touch.y + (from.y - touch.y) * 0.25;
      cord(b, [from, sag, touch, t.at(36, top), t.at(HOLE, top - 1)], 6);
    });
    // the snapped one: a stub from the disc and a stub from the crossing tube
    cord(b, [rim(0.87, -0.45), dn(34, 66, 7), dn(36, 90, 1.5), dn(52, 108, 1.5), dn(74, 108, 1.5)], 6, 2.1 * mm, true);
    const d6 = bentPts[1].clone().sub(bentPts[0]).normalize();
    const h6 = bentPts[0].clone().addScaledVector(d6, 42 * mm);
    h6.y += APO + 0.8 * mm;
    cord(b, [h6, dn(137, 74, 33), dn(142, 79, 14), dn(150, 84, 1.5), dn(162, 82, 1.5)], 5, 2.1 * mm, true);
    // centre cord: disc to clapper, along the front of the tubes
    cord(b, [rim(0.5, -0.85), dn(36, 48, 3), dn(62, 82, 1.5), dn(112, 100, 1.5), dn(176, 92, 1.5), dn(232, 88, 1.5), dn(258, 80, 2), dn(268, 76, 9), dn(280, 76, 16.8), clapC.clone().setY(16.8 * mm)], 14);
    // clapper to sail
    cord(b, [dn(285, 103, 1.5), dn(262, 108, 1.5), dn(236, 101, 1.5), dn(214, 110, 1.5), dn(214, 124, 4), W(sailTip[0] + sailDir[0] * 14, sailTip[1] + sailDir[1] * 14, 8)], 9);
    root.add(b.mesh(wood, "cords"));
  }

  // rest on the ground, centred under the middle
  const box = new THREE.Box3().setFromObject(root);
  const mid = box.getCenter(new THREE.Vector3());
  for (const m of root.children) m.geometry.translate(-mid.x, -box.min.y, -mid.z);
  return root;
}
