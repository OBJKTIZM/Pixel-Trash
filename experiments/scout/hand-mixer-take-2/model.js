import * as THREE from "three";

// Hand mixer, found as junk: one beater gone, the other bent, the speed slider
// snapped, the cord cut short. Built in millimetres in the body's own frame
// (X across, Y up through the handle, Z along the body, nose at +Z), then
// tipped 30 degrees nose-up onto its heel rest, baked to metres.

export default function make() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SZ = 512;
  const SC = 1.905; // texture px per mm along the body
  const SCY = 1.88; // texture px per mm up the body
  const TILT = (34 * Math.PI) / 180;

  const outer = [
    [-90, 0, 36], [76, 0, 38], [92, 6, 34], [99, 20, 30], [95, 34, 27], [82, 44, 25], [58, 54, 24],
    [44, 70, 22], [40, 85, 21], [-22, 86, 22], [-70, 79, 24], [-93, 62, 30], [-101, 38, 34], [-98, 14, 36],
  ];
  const hole = [
    [-62, 36, 34], [-62, 52, 30], [-52, 62, 26], [26, 62, 25], [34, 54, 26], [34, 46, 30], [22, 34, 34], [-50, 30, 38],
  ];
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const rr = (a, b) => a + (b - a) * rnd();

  // ------------------------------------------------------------------ texture
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(SZ, SZ);
  cv.width = SZ;
  cv.height = SZ;
  const g = cv.getContext("2d");
  g.fillStyle = "#8b8372";
  g.fillRect(0, 0, SZ, SZ);

  // Body side: a planar map of the body's profile. y0 picks the right (0) or
  // left (228) side; the right side runs mirrored so its print reads true.
  function paintSide(y0, mirror) {
    const X = (a) => (mirror ? 105 - a : a + 105) * SC;
    const Y = (b) => y0 + (92 - b) * SCY;
    const R = (a0, a1, b0, b1, col) => {
      const xa = X(a0);
      const xb = X(a1);
      g.fillStyle = col;
      g.fillRect(Math.min(xa, xb), Y(b1), Math.abs(xb - xa), (b1 - b0) * SCY);
    };
    g.save();
    g.beginPath();
    g.rect(0, y0, 404, 228);
    g.clip();
    const gr = g.createLinearGradient(0, y0, 0, y0 + 228);
    gr.addColorStop(0, "#d8cfb2");
    gr.addColorStop(0.55, "#cdc19c");
    gr.addColorStop(1, "#b0a27a");
    g.fillStyle = gr;
    g.fillRect(0, y0, 404, 228);
    R(-105, 105, 3, 8, "#6e948e"); // faded teal band low on the housing
    R(-105, 36, 59, 95, "#4b453f"); // soft grip on the handle
    for (let a = -100; a < 34; a += 4) R(a, a + 1.4, 62, 90, "rgba(255,255,255,0.07)");
    R(-105, 105, -30, -0.3, "#2a2623"); // rubber heel
    // yellowing and grime
    for (let i = 0; i < 18; i++) {
      const x = rr(0, 400);
      const y = y0 + rr(0, 228);
      const r = rr(12, 42);
      const c = i % 3 ? "150,112,40" : "50,38,28";
      const gg = g.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, `rgba(${c},${rr(0.12, 0.3).toFixed(2)})`);
      gg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gg;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // grime gathers low and in the corners of the hand gap
    const gd = g.createLinearGradient(0, Y(14), 0, Y(-2));
    gd.addColorStop(0, "rgba(60,45,30,0)");
    gd.addColorStop(1, "rgba(60,45,30,0.35)");
    g.fillStyle = gd;
    g.fillRect(0, Y(14), 404, 14 * SCY);
    // shadowed rim round the hand gap, so it reads as a hole
    g.beginPath();
    hole.forEach(([a, b], i) => (i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))));
    g.closePath();
    g.lineJoin = "round";
    g.strokeStyle = "rgba(35,26,18,0.62)";
    g.lineWidth = 2 * 5.5 * SC;
    g.stroke();
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(40,30,20,${rr(0.1, 0.45).toFixed(2)})`;
      const s = rr(0.8, 2.2);
      g.fillRect(rr(0, 400), y0 + rr(0, 228), s, s);
    }
    g.lineWidth = 0.8;
    for (let i = 0; i < 30; i++) {
      g.strokeStyle = i % 2 ? "rgba(255,250,230,0.35)" : "rgba(40,30,20,0.35)";
      const x = rr(0, 400);
      const y = y0 + rr(0, 228);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rr(-18, 18), y + rr(-10, 10));
      g.stroke();
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#3e3a35";
    if (mirror) {
      g.font = "bold 24px sans-serif";
      g.fillText("MIXO", X(74), Y(34));
      g.font = "bold 11px sans-serif";
      g.fillText("HAND MIXER", X(74), Y(26));
      // speed scale with the slider's track
      g.fillStyle = "#2c2926";
      g.fillRect(X(88), Y(17.5), X(50) - X(88), 3.2 * SCY);
      g.font = "bold 11px sans-serif";
      [84, 71, 58].forEach((a, i) => {
        g.fillStyle = "#3e3a35";
        g.fillText(String(i + 1), X(a), Y(24.5));
        g.fillRect(X(a) - 0.7, Y(21), 1.4, 3 * SCY);
      });
    } else {
      g.font = "bold 12px sans-serif";
      g.fillText("MIXO  3-SPEED", X(-25), Y(16));
      g.font = "10px sans-serif";
      g.fillText("120V  150W", X(-25), Y(11));
    }
    g.restore();
  }
  paintSide(0, true);
  paintSide(228, false);

  const speck = (x0, y0, w, h, n, cols) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = rr(1, 3);
      g.fillRect(x0 + rr(0, w), y0 + rr(0, h), s, s);
    }
  };
  // steel, rusting toward the tip
  const gm = g.createLinearGradient(0, 0, 128, 0);
  gm.addColorStop(0, "#aeb3b7");
  gm.addColorStop(0.5, "#8d9398");
  gm.addColorStop(1, "#767c82");
  g.fillStyle = gm;
  g.fillRect(0, 456, 128, 56);
  for (let i = 0; i < 40; i++) {
    const x = rr(0, 128);
    const r = rr(2, 7) * (0.5 + x / 128);
    g.fillStyle = `rgba(${(120 + rr(-20, 20)) | 0},75,40,${rr(0.2, 0.5).toFixed(2)})`;
    g.beginPath();
    g.arc(x, 456 + rr(0, 56), r, 0, 7);
    g.fill();
  }
  speck(0, 456, 128, 56, 90, ["rgba(60,45,35,0.4)", "rgba(150,155,160,0.5)"]);
  // dark rubber and socket hole
  g.fillStyle = "#262320";
  g.fillRect(128, 456, 128, 56);
  speck(128, 456, 128, 56, 140, ["#4a443e", "#3a342f", "#15130f"]);
  // cord: dirty cream, with a copper cut end at the right
  g.fillStyle = "#b9ae93";
  g.fillRect(256, 456, 96, 56);
  speck(256, 456, 96, 56, 120, ["rgba(70,55,35,0.45)", "rgba(230,220,190,0.5)"]);
  g.fillStyle = "#b8733a";
  g.fillRect(352, 456, 32, 56);
  speck(352, 456, 32, 56, 40, ["#e0a060", "#7a4a22"]);
  // scuffed grey plastic for the sockets and slider stub
  g.fillStyle = "#77726b";
  g.fillRect(384, 456, 128, 56);
  speck(384, 456, 128, 56, 160, ["rgba(30,25,20,0.4)", "rgba(220,215,200,0.4)"]);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide });

  // ----------------------------------------------------------------- helpers
  const newBuf = () => ({ p: [], u: [] });
  const SWX = { metal: 0, dark: 128, cord: 256, grey: 384 };
  const sw = (name, fu, fv) => [(SWX[name] + 4 + fu * 120) / SZ, 1 - (459 + fv * 50) / SZ];
  const uvBody = (a, b, sx) => {
    const px = sx > 0 ? (105 - a) * SC : (a + 105) * SC;
    const py = (sx > 0 ? 0 : 228) + (92 - b) * SCY;
    return [Math.min(Math.max(px, 1), 402) / SZ, 1 - Math.min(Math.max(py, 1), 455) / SZ];
  };

  function tri(buf, A, B, C, ua, ub, uc, hint) {
    if (hint) {
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      if (n.dot(hint) < 0) {
        [B, C] = [C, B];
        [ub, uc] = [uc, ub];
      }
    }
    buf.p.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
    buf.u.push(...ua, ...ub, ...uc);
  }
  // a quad A,B,C,D with faces pointing away from `center`
  function quad(buf, A, B, C, D, uvf, center) {
    const hint = A.clone().add(B).add(C).add(D).multiplyScalar(0.25).sub(center);
    tri(buf, A, B, C, uvf(A), uvf(B), uvf(C), hint);
    tri(buf, A, C, D, uvf(A), uvf(C), uvf(D), hint);
  }

  // outward (away from material) normals of a closed [a,b,...] loop; outer loops
  // run counter-clockwise, holes clockwise
  function loopNormals(pts) {
    const n = pts.length;
    return pts.map((p1, i) => {
      const p0 = pts[(i + n - 1) % n];
      const p2 = pts[(i + 1) % n];
      const e1 = [p1[0] - p0[0], p1[1] - p0[1]];
      const e2 = [p2[0] - p1[0], p2[1] - p1[1]];
      const l1 = Math.hypot(e1[0], e1[1]);
      const l2 = Math.hypot(e2[0], e2[1]);
      const nx = e1[1] / l1 + e2[1] / l2;
      const ny = -e1[0] / l1 - e2[0] / l2;
      const l = Math.hypot(nx, ny) || 1;
      return [nx / l, ny / l];
    });
  }

  // ------------------------------------------------------------ body and loop
  // One loop in profile (a along the body, b up it, half-width there): the
  // housing, the nose, the handle and the rear are one outline with the hand's
  // gap cut through it. The silhouette ring sits at the middle (x = 0); the
  // faces sit inset, so every edge is crowned.
  const bBody = newBuf();
  for (const sx of [1, -1]) {
    const rings = [outer, hole].map((pts) => {
      const nrm = loopNormals(pts);
      return pts.map((q, i) => {
        const c = q[2] * 0.13;
        return { R: [q[0], q[1]], C: [q[0] - c * nrm[i][0], q[1] - c * nrm[i][1]], hw: q[2], n: nrm[i], c };
      });
    });
    for (const ring of rings) {
      const n = ring.length;
      for (let i = 0; i < n; i++) {
        const A = ring[i];
        const B = ring[(i + 1) % n];
        const RA = V(0, A.R[1], A.R[0]);
        const RB = V(0, B.R[1], B.R[0]);
        const CA = V(sx * A.hw, A.C[1], A.C[0]);
        const CB = V(sx * B.hw, B.C[1], B.C[0]);
        const hint = V(sx * (A.c + B.c) / 2, ((A.n[1] + B.n[1]) / 2) * A.hw, ((A.n[0] + B.n[0]) / 2) * A.hw);
        const u = (v, q) => uvBody(q.a, q.b, sx);
        const uA = uvBody(A.R[0], A.R[1], sx);
        const uB = uvBody(B.R[0], B.R[1], sx);
        const uCA = uvBody(A.C[0], A.C[1], sx);
        const uCB = uvBody(B.C[0], B.C[1], sx);
        tri(bBody, RA, RB, CB, uA, uB, uCB, hint);
        tri(bBody, RA, CB, CA, uA, uCB, uCA, hint);
        void u;
      }
    }
    const flat = [...rings[0], ...rings[1]];
    const faces = THREE.ShapeUtils.triangulateShape(
      rings[0].map((r) => new THREE.Vector2(r.C[0], r.C[1])),
      [rings[1].map((r) => new THREE.Vector2(r.C[0], r.C[1]))]
    );
    const P = flat.map((r) => V(sx * r.hw, r.C[1], r.C[0]));
    const U = flat.map((r) => uvBody(r.C[0], r.C[1], sx));
    for (const f of faces) tri(bBody, P[f[0]], P[f[1]], P[f[2]], U[f[0]], U[f[1]], U[f[2]], V(sx, 0, 0));
  }

  // heel rest: a wedge whose underside lies flat on the ground once tipped
  {
    const dr = 26 * Math.tan(TILT);
    const fp = [[-96, 12, 24], [-96, -6, 21], [-70, -6 - dr, 21], [-68, 12, 24]];
    const FL = fp.map(([a, b, h]) => V(-h, b, a));
    const FR = fp.map(([a, b, h]) => V(h, b, a));
    const c = V(0, -6, -80);
    const uvf = () => sw("dark", rnd(), rnd());
    quad(bBody, FL[0], FL[1], FL[2], FL[3], uvf, c);
    quad(bBody, FR[0], FR[1], FR[2], FR[3], uvf, c);
    quad(bBody, FL[1], FL[2], FR[2], FR[1], uvf, c);
    quad(bBody, FL[0], FL[1], FR[1], FR[0], uvf, c);
    quad(bBody, FL[2], FL[3], FR[3], FR[2], uvf, c);
  }

  // two round sockets under the nose; the left one empty, showing its dark well
  function socket(x, empty) {
    const a0 = 62;
    const N = 6;
    const r = 9;
    const top = 6;
    const bot = -7;
    const ringAt = (y, rad) =>
      Array.from({ length: N }, (_, j) => V(x + rad * Math.cos((2 * Math.PI * j) / N), y, a0 + rad * Math.sin((2 * Math.PI * j) / N)));
    const t = ringAt(top, r);
    const b = ringAt(bot, r);
    const axis = V(x, (top + bot) / 2, a0);
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N;
      quad(bBody, t[j], t[k], b[k], b[j], () => sw("grey", rnd(), rnd()), axis.clone().add(V(0, 0, 0)).setY(axis.y));
    }
    if (empty) {
      const w = ringAt(-3, r - 0.6);
      const cen = V(x, -3, a0);
      for (let j = 0; j < N; j++) {
        tri(bBody, cen, w[j], w[(j + 1) % N], sw("dark", 0.5, 0.5), sw("dark", rnd(), 0.5), sw("dark", rnd(), 0.5), V(0, -1, 0));
      }
    }
  }
  socket(-19, false);
  socket(19, false);

  // the snapped speed slider: a short stump standing out of the right side
  {
    const c = V(42.5, 16, 72);
    const hx = 4.5;
    const hy = 3;
    const hz = 4;
    const q = (sx, sy, sz) => V(c.x + sx * hx, c.y + sy * hy, c.z + sz * hz);
    const uvf = () => sw("grey", rnd(), rnd());
    quad(bBody, q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), q(1, -1, 1), uvf, c);
    quad(bBody, q(-1, 1, -1), q(1, 1, -1), q(1, 1, 1), q(-1, 1, 1), uvf, c);
    quad(bBody, q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1), uvf, c);
    quad(bBody, q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1), uvf, c);
    quad(bBody, q(-1, -1, -1), q(1, -1, -1), q(1, 1, -1), q(-1, 1, -1), uvf, c);
  }

  // ------------------------------------------------------------------ tubes
  function tube(buf, pts, r, n, swName, capFu, fr = [0, 1]) {
    const k = pts.length;
    const dirs = pts.map((p, i) => {
      const d = i === 0 ? pts[1].clone().sub(pts[0]) : i === k - 1 ? pts[k - 1].clone().sub(pts[k - 2]) : pts[i + 1].clone().sub(pts[i - 1]);
      return d.normalize();
    });
    let N = Math.abs(dirs[0].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
    const rings = [];
    for (let i = 0; i < k; i++) {
      N = N.sub(dirs[i].clone().multiplyScalar(N.dot(dirs[i]))).normalize();
      const B = dirs[i].clone().cross(N);
      rings.push(
        Array.from({ length: n }, (_, j) => {
          const th = (2 * Math.PI * j) / n;
          return pts[i].clone().addScaledVector(N, Math.cos(th) * r).addScaledVector(B, Math.sin(th) * r);
        })
      );
    }
    for (let i = 0; i < k - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = rings[i][j];
        const b = rings[i][(j + 1) % n];
        const c = rings[i + 1][(j + 1) % n];
        const d = rings[i + 1][j];
        const hint = a.clone().add(b).add(c).add(d).multiplyScalar(0.25).sub(pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5));
        const u = (jj, ii) => sw(swName, fr[0] + (fr[1] - fr[0]) * (jj / n), ii / (k - 1));
        tri(buf, a, b, c, u(j, i), u(j + 1, i), u(j + 1, i + 1), hint);
        tri(buf, a, c, d, u(j, i), u(j + 1, i + 1), u(j, i + 1), hint);
      }
    }
    const cu = capFu === undefined ? null : sw(swName, capFu, 0.5);
    if (cu) for (let j = 0; j < n; j++) tri(buf, pts[k - 1], rings[k - 1][j], rings[k - 1][(j + 1) % n], cu, cu, cu, dirs[k - 1]);
  }

  // thin wire loop as a flat ribbon, drawn from both sides
  function ribbon(buf, O, d, e, poly, w, maxT) {
    const nrm = loopNormals(poly.map(([t, s]) => [t, s]));
    const P = poly.map(([t, s]) => O.clone().addScaledVector(d, t).addScaledVector(e, s));
    const Q = poly.map(([t, s], i) => O.clone().addScaledVector(d, t - w * nrm[i][0]).addScaledVector(e, s - w * nrm[i][1]));
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      const u = (ix) => sw("metal", poly[ix][0] / maxT, 0.5);
      tri(buf, P[i], P[k], Q[k], u(i), u(k), u(k));
      tri(buf, P[i], Q[k], Q[i], u(i), u(k), u(i));
    }
  }

  // ------------------------------------------------------------------ beaters
  // Two beaters plug into the sockets: a straight shaft ending in four wire
  // loops (two crossed ribbons). The right one is bent at the shaft, leaning
  // out and forward, its loops out of true and one of them crushed.
  const bBeater = newBuf();
  {
    const mk = (x, bent) => {
      const S0 = V(x, -8, 62);
      const L = 78;
      const loop = (sSc, tipS) =>
        [[0, 0], [14, -9], [44, -16], [L - 8, -8], [L, 0], [L - 8, 8], [44, 16], [14, 9]].map(([t, s], i) => [t, i === 4 ? tipS : s * sSc]);
      if (!bent) {
        const S1 = S0.clone().add(V(0, -24, 0));
        tube(bBeater, [S0, S1], 2.6, 5, "metal", undefined, [0.45, 0.6]);
        ribbon(bBeater, S1, V(0, -1, 0), V(1, 0, 0), loop(1, 0), 3.2, L);
        ribbon(bBeater, S1, V(0, -1, 0), V(0, 0, 1), loop(1, 0), 3.2, L);
      } else {
        const S1 = S0.clone().add(V(0, -14, 0));
        const d2 = V(0.62, -0.72, 0.3).normalize();
        const S2 = S1.clone().addScaledVector(d2, 12);
        tube(bBeater, [S0, S1, S2], 2.6, 5, "metal", undefined, [0.45, 0.6]);
        let e1 = V(1, 0, 0);
        e1 = e1.sub(d2.clone().multiplyScalar(e1.dot(d2))).normalize();
        const e2 = d2.clone().cross(e1);
        ribbon(bBeater, S2, d2, e1, loop(1, 6), 3.2, L);
        ribbon(bBeater, S2, d2, e2, loop(0.5, -3), 3.2, L);
      }
    };
    mk(-19, false);
    mk(19, true);
  }

  // -------------------------------------------------------------------- cord
  // cut short, curling up and away from the rear of the body (world path in
  // millimetres: z back along the ground, g above the ground, before tipping)
  const bCord = newBuf();
  {
    const w2l = (z, gh) => {
      const y = gh - 55.06;
      return V(0, -z * Math.sin(TILT) + y * Math.cos(TILT), z * Math.cos(TILT) + y * Math.sin(TILT));
    };
    const pts = [V(0, 40, -92), w2l(-116, 40), w2l(-124, 70)];
    tube(bCord, pts, 3.5, 5, "cord", 0.85, [0.05, 0.6]);
  }

  // ---------------------------------------------------------------- assemble
  const rot = new THREE.Matrix4().makeRotationX(-TILT);
  const parts = [
    ["body", bBody],
    ["beater", bBeater],
    ["cord", bCord],
  ].map(([name, buf]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(buf.p, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(buf.u, 2));
    geo.applyMatrix4(rot);
    geo.computeBoundingBox();
    return [name, geo];
  });
  const box = new THREE.Box3();
  parts.forEach(([, geo]) => box.union(geo.boundingBox));
  const dy = -box.min.y;
  const dz = -(box.min.z + box.max.z) / 2;
  const root = new THREE.Group();
  root.name = "hand mixer";
  for (const [name, geo] of parts) {
    geo.translate(0, dy, dz);
    geo.scale(0.001, 0.001, 0.001);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    root.add(m);
  }
  return root;
}
