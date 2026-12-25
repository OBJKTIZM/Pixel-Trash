import * as THREE from "three";

// Bulk sack (FIBC), half empty and slumped: the baseline.
// Real metres. Y up, origin on the ground under the middle, front faces +Z.
export default function make(step) {
  if (step === "under") return null;
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const interp = (xs, ys, x) => {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1]));
    return ys[ys.length - 1];
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- the sack's shape ----------
  // f: wall 0 front, 1 right, 2 back, 3 left. a: -1..1 along it. v: 0..1 up it. s: 0..1 from the rim in to the spout.
  const WV = [0, 0.08, 0.24, 0.34, 0.5, 1], HW = [0.4158, 0.4392, 0.4545, 0.453, 0.4445, 0.3906], BEL = [0, 0.018, 0.042, 0.043, 0.036, 0];
  const lean = (y) => 0.03 * (y / 0.6) * (y / 0.6);
  const C = { x: 0.02, z: -0.03 };
  const shY = (f, a) => 0.545 + 0.095 * Math.abs(a) ** 3 - (f === 1 ? 0.025 * (1 - a ** 4) : 0) - (f === 2 ? 0.012 * (1 - Math.abs(a)) : 0);
  const hwAt = (v) => interp(WV, HW, v);
  const mapFace = (f, along, out) => f === 0 ? [along, out] : f === 1 ? [out, -along] : f === 2 ? [-along, -out] : [-out, along];
  const sackWall = (f, a, v, bump = 0, side = 0) => {
    const h = hwAt(v), y = shY(f, a) * v;
    const [x, z] = mapFace(f, a * (h + side), h * (1 + interp(WV, BEL, v) * (1 - a * a)) + bump);
    return V(x + lean(y), y, z);
  };
  const RB = 0.105;   // the spout's foot, flared a little into the top
  const sackTop = (f, a, s) => {
    const S = sackWall(f, a, 1), dx = S.x - C.x, dz = S.z - C.z, d = Math.hypot(dx, dz);
    return V(lerp(S.x, C.x + dx / d * RB, s), lerp(S.y, 0.48, s) - 0.035 * Math.sin(Math.PI * s) * (1 - 0.4 * Math.abs(a)), lerp(S.z, C.z + dz / d * RB, s));
  };
  const nrmOf = (P, a, b, da, db, up) => {   // the smooth shape's own normal
    const p = P(Math.max(-1, a - da), b).sub(P(Math.min(1, a + da), b));
    const q = P(a, Math.max(0, b - db)).sub(P(a, Math.min(1, b + db)));
    const n = p.cross(q).normalize();
    return n.dot(up) < 0 ? n.negate() : n;
  };
  const outOf = (f) => { const [x, z] = mapFace(f, 0, 1); return V(x, 0, z); };
  // the walls' soft unevenness, as the detailed model had it
  const wrinkle = (f, a, v) => {
    const sm = Math.min(1, v * 1.6);
    let o = 0.011 * Math.sin(11 * a + 7 * v + f * 1.7) * sm * (0.4 + v) + 0.006 * Math.sin(23 * a + 3 * f + 9 * v);
    if (f === 1) o -= 0.04 * Math.exp(-((a + 0.15) ** 2) / 0.12) * Math.exp(-((v - 0.62) ** 2) / 0.06);
    if (f === 0) o -= 0.025 * Math.exp(-((a - 0.35) ** 2) / 0.1) * Math.exp(-((v - 0.8) ** 2) / 0.05);
    if (f === 3) o += 0.02 * Math.exp(-(a ** 2) / 0.2) * Math.exp(-((v - 0.25) ** 2) / 0.05);
    return o;
  };

  // ---------- texture layout (1024 x 1024) ----------
  // four walls 512 x 282 (2 x 2) laid out true to size, the top seen from above, then the spout, its end, the
  // underside, thread, cord and webbing.
  const WW = 512, WH = 282, PXM = 430, WX = 556;
  const TOP = { x: 0, y: 564, n: 460, k: 575, cx: 0.032 };
  const SP = { x: 470, y: 570, w: 548, h: 128 }, CAP = { x: 530, y: 768, r: 60 }, BOT = { x: 770, y: 704, n: 250 };
  const WEB = { x: 468, y: 960 };
  const uvPx = (px, py) => [px / 1024, 1 - py / 1024];
  const arcOf = (f, a, v) => shY(f, a) * v + (0.008 + 0.01 * (1 - a * a)) * Math.min(1, v / 0.2);
  const uvWall = (f, a, v) => uvPx((f % 2) * WW + 256 + a * hwAt(v) * WX, (f >> 1) * WH + WH - 2 - arcOf(f, a, v) * PXM);
  const uvTop = (p) => uvPx(TOP.x + TOP.n / 2 + (p.x - TOP.cx) * TOP.k, TOP.y + TOP.n / 2 + p.z * TOP.k);

  // ---------- geometry ----------
  const pos = [], nor = [], uvs = [], idx = [];
  const addV = (p, n, uv) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uvs.push(uv[0], uv[1]); return pos.length / 3 - 1; };
  const at = (arr, i) => V(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]);
  const tri = (a, b, c) => {   // wound to face the way its normals do
    const g = at(pos, b).sub(at(pos, a)).cross(at(pos, c).sub(at(pos, a)));
    const n = at(nor, a).add(at(nor, b)).add(at(nor, c));
    g.dot(n) < 0 ? idx.push(a, c, b) : idx.push(a, b, c);
  };
  const stitch = (A, B) => {   // two rows of [corner, place along the row], any counts
    let i = 0, j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      const canA = i < A.length - 1, canB = j < B.length - 1;
      if (canA && (!canB || Math.abs(A[i + 1][1] - B[j][1]) <= Math.abs(A[i][1] - B[j + 1][1]))) { tri(A[i][0], A[i + 1][0], B[j][0]); i++; }
      else { tri(A[i][0], B[j + 1][0], B[j][0]); j++; }
    }
  };

  // walls: 18 triangles each. Each upright corner has one place more than the wall beside it: it makes the outline.
  const RIM = [-1, -0.7, -0.27, 0.27, 0.7, 1];
  for (let f = 0; f < 4; f++) {
    const place = (a, v) => {
      const end = Math.abs(a) === 1, mid = v > 0 && v < 1;
      const w = (ff, aa) => mid ? wrinkle(ff, aa, v) : 0;
      // neighbouring walls share their corner exactly
      const p = sackWall(f, a, v, end ? Math.max(0, w(f, a)) : w(f, a), end ? Math.max(0, w((f + a + 4) % 4, -a)) : 0);
      const n = nrmOf((q, u) => sackWall(f, q, u), a, v, 0.15, 0.1, outOf(f));
      if (v === 0) n.y -= 0.5;
      if (v === 1) n.y += 0.15;
      if (end) { const [x, z] = mapFace(f, a, 0); n.add(V(x, 0, z).multiplyScalar(0.25)); }
      return [addV(p, n.normalize(), uvWall(f, a, v)), a];
    };
    const foot = [place(-1, 0), place(1, 0)], low = [-1, 0, 1].map((a) => place(a, 0.08));
    const wide = [place(-1, 0.24), place(-0.42, 0.32), place(0.42, 0.32), place(1, 0.24)];
    const l = place(-1, 0.5), r = place(1, 0.5);
    stitch(foot, low); stitch(low, wide);
    tri(wide[0][0], wide[1][0], l[0]); tri(wide[2][0], wide[3][0], r[0]);
    stitch([l, wide[1], wide[2], r], RIM.map((a) => place(a, 1)));
  }
  // underside
  {
    const h = HW[0], b = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) =>
      addV(V(x * h, 0, z * h), V(0, -1, 0), uvPx(BOT.x + BOT.n / 2 + x * (BOT.n / 2 - 2), BOT.y + BOT.n / 2 + z * (BOT.n / 2 - 2))));
    tri(b[0], b[1], b[2]); tri(b[0], b[2], b[3]);
  }

  // the caved-in top, wall by wall: rim 5, middle 2, then the spout's foot. The four lines from the corners to the
  // spout are real creases: triangle edges run along them, and each side keeps its own normal.
  const N = 14, UP = V(0, 1, 0), TAU = Math.PI * 2;
  let seed2 = 5;
  const odd = () => { seed2 = (seed2 * 1664525 + 1013904223) >>> 0; return seed2 / 4294967296; };   // its own dice: the paint keeps its own
  const rays = [0, 1, 2, 3].map((f) => { const p = sackTop(f, -1, 0); return Math.atan2(p.z - C.z, p.x - C.x); }), ang0 = rays[0];
  const turnOf = (an) => { const q = (ang0 - an) % TAU; return q < -1e-9 ? q + TAU : Math.max(0, q); };
  // the spout's 14 upright lines, unevenly spaced, one on each crease
  const turns = [], quarter = [0];
  [4, 4, 3, 3].forEach((n, f) => {
    const a = turnOf(rays[f]), b = f < 3 ? turnOf(rays[f + 1]) : TAU;
    for (let i = 0; i < n; i++) turns.push(lerp(a, b, (i + (i ? (odd() - 0.5) * 0.35 : 0)) / n));
    quarter.push(quarter[f] + n);
  });
  turns.push(TAU);
  // the spout, with its cord as a band of the same skin: height, radius, lean, row in the texture
  const spoutRings = [[0.482, RB, 0, 1], [0.545, 0.0865, 0.004, 0.67], [0.582, 0.07, 0.011, 0.47], [0.621, 0.0715, 0.013, 0.28], [0.666, 0.107, 0.02, 0]];
  const puff = [0, 0.05, 0.015, 0.015, 0.075];
  const bump = Array.from({ length: N }, () => [odd() * 2 - 1, odd() * 2 - 1]);
  const spoutPt = (r, i) => {
    const [y, rad, lx] = spoutRings[r], an = ang0 - turns[i], [b, c] = bump[i % N];
    const R = rad * (1 + puff[r] * b);
    return V(C.x + lx + Math.cos(an) * R, y + (r === 4 ? 0.009 * c : 0), C.z + Math.sin(an) * R);
  };
  const footN = (i) => { const an = ang0 - turns[i]; return V(Math.cos(an) * 0.6, 0.8, Math.sin(an) * 0.6); };
  const slope = [0, 0.35, 0.2, -0.35, -0.55];
  for (let f = 0; f < 4; f++) {
    const row = (cols, s) => cols.map((a) => {
      const p = sackTop(f, a, s), n = nrmOf((q, u) => sackTop(f, q, u), a, s, 0.3, 0.15, UP);
      if (s > 0 && Math.abs(a) === 1) p.y += 0.008;
      return [addV(p, n, uvTop(p)), a];
    });
    const foot = [], q0 = quarter[f], q1 = quarter[f + 1];
    for (let i = q0; i <= q1; i++) { const p = spoutPt(0, i); foot.push([addV(p, footN(i), uvTop(p)), 2 * (i - q0) / (q1 - q0) - 1]); }
    const mid = row([-1, 0, 1], 0.5);
    stitch(row(RIM, 0), mid); stitch(mid, foot);
  }
  const sp = spoutRings.map((d, r) => turns.map((q, i) => {
    const p = spoutPt(r, i), n = r ? V(Math.cos(ang0 - q), slope[r], Math.sin(ang0 - q)).normalize() : footN(i);
    return addV(p, n, uvPx(SP.x + q / TAU * SP.w, SP.y + d[3] * SP.h));
  }));
  for (let r = 0; r < 4; r++) for (let i = 0; i < N; i++) { tri(sp[r][i], sp[r][i + 1], sp[r + 1][i]); tri(sp[r][i + 1], sp[r + 1][i + 1], sp[r + 1][i]); }
  const tip = addV(V(C.x + 0.035, 0.702, C.z), UP, uvPx(CAP.x + 8, CAP.y));
  const cap = Array.from({ length: N }, (_, i) => {
    const p = spoutPt(4, i), an = ang0 - turns[i];
    return addV(p, V(Math.cos(an) * 0.6, 0.8, Math.sin(an) * 0.6).normalize(), uvPx(CAP.x + Math.cos(an) * (CAP.r - 3), CAP.y + Math.sin(an) * (CAP.r - 3)));
  });
  for (let i = 0; i < N; i++) tri(cap[i], cap[(i + 1) % N], tip);

  // strap loops: one two-sided strip each, 9 lengths. The flopped two flare a little, so they aren't edge-on from above
  const half1 = [[0.05, -0.025], [0.0465, 0.125], [0.0358, 0.198], [0.021, 0.238], [0.0075, 0.2535]];
  const arch = [...half1.map(([x, y]) => [-x, y]), ...half1.slice().reverse()];
  const addLoop = ({ base, span, dir, H, droop, flare = 0, edge }) => {
    const W = V(0, 0, 0).crossVectors(span, dir).normalize(), w = 0.07;
    const pts = arch.map(([x, y]) => {
      const sy = y < 0 ? y : y * H / 0.253, p = base.clone().addScaledVector(span, x).addScaledVector(dir, sy);
      p.y -= droop * Math.max(0, sy) ** 2;
      return p;
    });
    let len = 0, prev = null, prevE = null;
    pts.forEach((p, i) => {
      const t = pts[Math.min(arch.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const n = V(0, 0, 0).crossVectors(t, W).normalize();
      if (n.dot(p.clone().sub(base).addScaledVector(dir, -H * 0.5)) < 0) n.negate();
      const side = W.clone().addScaledVector(n, flare).multiplyScalar(w / 2);
      if (i) len += p.distanceTo(pts[i - 1]);
      const u = WEB.x + 6 + len / 0.62 * 500, nn = n.clone().addScaledVector(W, -flare).normalize();
      const row = [addV(p.clone().add(side), nn, uvPx(u, WEB.y + 3)), addV(p.clone().sub(side), nn, uvPx(u, WEB.y + 61))];
      if (prev) { tri(prev[0], prev[1], row[0]); tri(prev[1], row[1], row[0]); }
      prev = row;
      if (edge) {   // the strap's 6 mm of thickness, along its front edge: it holds the outline when seen edge-on
        const q = p.clone().addScaledVector(W, edge * w / 2), en = W.clone().multiplyScalar(edge).addScaledVector(n, 0.3).normalize();
        const e = [addV(q, en, uvPx(u, WEB.y + 1)), addV(q.clone().addScaledVector(n, -0.006), en, uvPx(u, WEB.y + 6))];
        if (prevE) { tri(prevE[0], prevE[1], e[0]); tri(prevE[1], e[1], e[0]); }
        prevE = e;
      }
    });
  };
  const L = lean(0.6);
  addLoop({ base: V(-0.347 + L, 0.6, 0.396), span: V(1, 0, 0), dir: V(-0.05, 1, 0.16).normalize(), H: 0.255, droop: 0.35, edge: 1 });
  addLoop({ base: V(0.347 + L, 0.6, -0.396), span: V(1, 0, 0), dir: V(0.04, 1, -0.2).normalize(), H: 0.25, droop: 0.4, edge: 1 });
  addLoop({ base: V(0.351 + L, 0.595, 0.396), span: V(1, 0, 0), dir: V(-0.1, 0.1, -0.99).normalize(), H: 0.23, droop: 1.3, flare: 0.16 });
  addLoop({ base: V(-0.396 + L, 0.595, -0.347), span: V(0, 0, 1), dir: V(0.99, 0.12, 0.05).normalize(), H: 0.23, droop: 1.2, flare: 0.25 });

  // the cord's two tails
  const tail = (dx, len, dz) => {
    const x = C.x + 0.012 + dx, z = C.z + 0.073, n = V(0, 0.2, 1).normalize();
    const q = [[x - 0.004, 0.6, z], [x + 0.004, 0.6, z], [x + dx - 0.004, 0.6 - len, z + dz - 0.002], [x + dx + 0.004, 0.6 - len, z + dz + 0.002]]
      .map((p, i) => addV(V(...p), n, uvPx(i % 2 ? 660 : 625, i < 2 ? 712 : 760)));
    tri(q[0], q[1], q[2]); tri(q[1], q[3], q[2]);
  };
  tail(-0.012, 0.085, 0.024); tail(0.016, 0.06, 0.021);

  // frayed threads at the front right corner
  {
    const cx = 0.39 + lean(0.62), cz = 0.39, cy = 0.62, n = V(0.3, 0.3, 0.9).normalize();
    for (let i = 0; i < 6; i++) {
      rnd(); const len = 0.05 + rnd() * 0.06;
      const x = cx + (-0.05 + i * 0.012) * 0.5 + 0.004, z = cz + 0.003;
      const tx = x + 0.4 * len * (rnd() - 0.2), tz = z + len * 0.33, ty = cy - 0.01 - len * (0.6 + rnd() * 0.4);
      tri(addV(V(x - 0.003, cy, z), n, uvPx(690, 720)), addV(V(x + 0.003, cy, z), n, uvPx(710, 720)), addV(V(tx, ty, tz), n, uvPx(700, 735)));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);

  // ---------- the detailed model's painting, four panels 512 x 480 ----------
  const canvas = (n) => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
  const PW = 512, PH = 480;
  const panelOrigin = (f) => [(f % 2) * PW, Math.floor(f / 2) * PH];
  const old = canvas(1024);
  let g = old.getContext("2d");
  g.fillStyle = "#cfc8b4"; g.fillRect(0, 0, 1024, 1024);
  const rr = (a, b) => a + rnd() * (b - a);
  const dabs = (x0, y0, x1, y1, n, rmin, rmax, col, al) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${al * rr(0.4, 1)})`;
      g.beginPath(); g.arc(rr(x0, x1), rr(y0, y1), rr(rmin, rmax), 0, 7); g.fill();
    }
  };
  g.fillStyle = "#cfc8b4"; g.fillRect(0, 0, 1024, 1024);

  const paintPanel = (f) => {
    const [ox, oy] = panelOrigin(f);
    g.save();
    g.beginPath(); g.rect(ox, oy, PW, PH); g.clip();
    const yA = (a) => oy + PH - a * PXM;
    // base, sun-bleached toward the top
    const gr = g.createLinearGradient(0, oy, 0, oy + PH);
    gr.addColorStop(0, "#b9b19b"); gr.addColorStop(0.45, "#cfc8b2"); gr.addColorStop(1, "#c2b99e");
    g.fillStyle = gr; g.fillRect(ox, oy, PW, PH);
    // blotchy tone
    dabs(ox, oy, ox + PW, oy + PH, 90, 20, 70, [190, 182, 160], 0.07);
    dabs(ox, oy, ox + PW, oy + PH, 60, 20, 60, [235, 232, 218], 0.08);
    // bottom hem and top hem stitching
    const topA = 0.64;
    g.strokeStyle = "rgba(90,84,70,0.45)"; g.lineWidth = 2;
    g.setLineDash([7, 5]);
    for (const a of [0.025, 0.045]) { g.beginPath(); g.moveTo(ox, yA(a)); g.lineTo(ox + PW, yA(a)); g.stroke(); }
    for (const a of [topA - 0.02, topA - 0.035]) { g.beginPath(); g.moveTo(ox, yA(a)); g.lineTo(ox + PW, yA(a)); g.stroke(); }
    g.setLineDash([]);
    // corner seams (vertical stitch lines near both panel edges)
    g.strokeStyle = "rgba(90,84,70,0.4)"; g.setLineDash([6, 5]);
    for (const x of [ox + 8, ox + PW - 8]) { g.beginPath(); g.moveTo(x, oy); g.lineTo(x, oy + PH); g.stroke(); }
    g.setLineDash([]);
    // dusty, dirty top that catches the weather
    dabs(ox, oy, ox + PW, oy + 130, 120, 10, 40, [96, 88, 70], 0.07);
    // printing, invented words, one dull blue
    const ink = "rgba(62,88,120,0.8)";
    g.fillStyle = ink; g.strokeStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
    const cx = ox + PW / 2;
    if (f === 0) {
      g.font = "bold 86px sans-serif"; g.fillText("BULKPAK", cx, yA(0.34));
      g.fillRect(cx - 180, yA(0.26), 360, 6);
      g.font = "bold 30px sans-serif"; g.fillText("SWL 1000 KG    SF 5:1", cx, yA(0.215));
      g.font = "22px sans-serif"; g.fillText("WOVEN POLYPROPYLENE  -  SINGLE TRIP", cx, yA(0.17));
      // up-arrow box
      g.lineWidth = 4; g.strokeRect(ox + 60, yA(0.52), 62, 62);
      g.beginPath(); g.moveTo(ox + 91, yA(0.505)); g.lineTo(ox + 91, yA(0.44)); g.lineWidth = 5; g.stroke();
      g.beginPath(); g.moveTo(ox + 73, yA(0.465)); g.lineTo(ox + 91, yA(0.51)); g.lineTo(ox + 109, yA(0.465)); g.fill();
    } else if (f === 1) {
      g.font = "bold 44px sans-serif"; g.fillText("THIS SIDE UP", cx, yA(0.35));
      g.font = "bold 26px sans-serif"; g.fillText("KEEP DRY - KEEP COVERED", cx, yA(0.27));
      g.fillRect(ox + 70, yA(0.45), PW - 140, 10);
      g.fillRect(ox + 70, yA(0.2), PW - 140, 10);
    } else if (f === 2) {
      // paper label sewn on, yellowed
      g.fillStyle = "rgba(226,214,176,0.95)"; g.fillRect(cx - 110, yA(0.46), 220, 150);
      g.strokeStyle = "rgba(120,100,60,0.5)"; g.lineWidth = 2; g.strokeRect(cx - 110, yA(0.46), 220, 150);
      g.fillStyle = "rgba(70,70,70,0.7)"; g.font = "bold 24px sans-serif"; g.fillText("LOT 4471-B", cx, yA(0.40));
      g.font = "16px sans-serif";
      for (let i = 0; i < 4; i++) g.fillText("ITEM  ---  " + (120 + i * 17) + "  PCS", cx, yA(0.34 - i * 0.04));
      g.fillStyle = ink; g.font = "bold 40px sans-serif"; g.fillText("BULKPAK", cx, yA(0.17));
    } else {
      g.fillRect(ox, yA(0.40), PW, 34);
      g.font = "bold 42px sans-serif"; g.fillText("HANDLE WITH CARE", cx, yA(0.27));
      g.font = "20px sans-serif"; g.fillText("LIFT BY ALL FOUR LOOPS", cx, yA(0.21));
    }
    // fade the print
    dabs(ox, oy, ox + PW, oy + PH, 700, 2, 9, [214, 208, 190], 0.4);
    // water stain from the base, with a darker tide line
    for (let i = 0; i < 40; i++) {
      const x = rr(ox, ox + PW), h = rr(30, 110) * (0.6 + 0.8 * Math.abs(Math.sin(x * 0.02 + f)));
      g.fillStyle = `rgba(140,108,62,${rr(0.04, 0.09)})`;
      g.beginPath(); g.ellipse(x, oy + PH, rr(30, 70), h, 0, Math.PI, 0); g.fill();
    }
    g.strokeStyle = "rgba(110,84,48,0.35)"; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= PW; x += 8) {
      const h = 55 + 40 * Math.sin(x * 0.015 + f * 2) + 15 * Math.sin(x * 0.07 + f);
      x === 0 ? g.moveTo(ox + x, oy + PH - h) : g.lineTo(ox + x, oy + PH - h);
    }
    g.stroke();
    // grime and mildew
    const gg = g.createLinearGradient(0, oy + PH - 100, 0, oy + PH);
    gg.addColorStop(0, "rgba(60,52,40,0)"); gg.addColorStop(1, "rgba(60,52,40,0.45)");
    g.fillStyle = gg; g.fillRect(ox, oy + PH - 100, PW, 100);
    const mx = f === 1 ? ox + 60 : f === 3 ? ox + PW - 80 : rr(ox + 100, ox + 400);
    dabs(mx - 70, oy + PH - 150, mx + 70, oy + PH - 20, 160, 1.5, 6, [58, 66, 48], 0.3);
    dabs(ox, oy + 40, ox + PW, oy + PH - 40, 160, 1, 4, [96, 88, 70], 0.2);
    // sewn strap ends at the shoulders: box stitches (panels 0 and 2 carry the loops; 1 and 3 get the ends)
    const sa = 0.64;
    g.strokeStyle = "rgba(70,64,52,0.7)"; g.lineWidth = 3;
    const box = (x0, x1) => {
      g.strokeRect(x0, yA(sa) , x1 - x0, 62);
      g.beginPath(); g.moveTo(x0, yA(sa)); g.lineTo(x1, yA(sa) + 62); g.moveTo(x1, yA(sa)); g.lineTo(x0, yA(sa) + 62); g.stroke();
      g.fillStyle = "rgba(160,152,128,0.45)"; g.fillRect(x0, yA(sa), x1 - x0, 62);
    };
    if (f === 0) { box(ox + 40, ox + 130); box(ox + PW - 130, ox + PW - 40); }
    if (f === 2) { box(ox + 40, ox + 130); box(ox + PW - 130, ox + PW - 40); }
    g.restore();
  };
  for (let f = 0; f < 4; f++) paintPanel(f);

  // frayed corner at the front-right shoulder: panel 0's right edge and panel 1's left edge
  const fray = (ox, oy, left) => {
    const y0 = oy + PH - 0.64 * PXM;
    g.save(); g.beginPath(); g.rect(ox, oy, PW, PH); g.clip();
    for (let i = 0; i < 90; i++) {
      const x = left ? ox + rr(0, 70) : ox + PW - rr(0, 70);
      const y = y0 + rr(-20, 90);
      const l = rr(10, 50);
      g.strokeStyle = i % 3 ? `rgba(236,232,218,${rr(0.4, 0.9)})` : `rgba(120,108,86,${rr(0.3, 0.7)})`;
      g.lineWidth = rr(0.8, 2);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (left ? 1 : -1) * rr(-8, 12), y - l * rr(0.2, 1)); g.stroke();
    }
    dabs(left ? ox : ox + PW - 80, y0 - 10, left ? ox + 80 : ox + PW, y0 + 110, 80, 4, 14, [90, 80, 62], 0.18);
    g.restore();
  };
  fray(panelOrigin(0)[0], panelOrigin(0)[1], false);
  fray(panelOrigin(1)[0], panelOrigin(1)[1], true);


  // ---------- laid onto the new faces ----------
  const cv = canvas(1024), from = g.getImageData(0, 0, 1024, 1024).data;
  g = cv.getContext("2d");
  g.fillStyle = "#c4bca5"; g.fillRect(0, 0, 1024, 1024);
  const im = g.getImageData(0, 0, 1024, 1024), D = im.data;
  const pick = (f, a, arc, p) => {   // the old panel at a place on wall f
    const [ox, oy] = panelOrigin(f);
    const x = clamp(ox + 2 + (a + 1) / 2 * (PW - 4), ox, ox + PW - 1.01), y = clamp(oy + PH - 2 - arc * PXM, oy, oy + PH - 1.01);
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, q = (y0 * 1024 + x0) * 4;
    for (let c = 0; c < 3; c++) D[p + c] = lerp(lerp(from[q + c], from[q + 4 + c], fx), lerp(from[q + 4096 + c], from[q + 4100 + c], fx), fy);
  };
  // normal map, half size: slopes in metres per metre
  const NS = 512, sx = new Float32Array(NS * NS), sy = new Float32Array(NS * NS);
  const VN = [0, 0.08, 0.26, 0.46, 0.66, 0.84, 1], cat = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const wallH = [0, 1, 2, 3].map((f) => {
    const G = VN.map((v, j) => Array.from({ length: 7 }, (_, i) => j % 6 && i % 6 ? wrinkle(f, i / 3 - 1, v) : 0));
    const q = (j, i) => G[clamp(j, 0, 6)][clamp(i, 0, 6)];
    return (a, v) => {
      const u = clamp((a + 1) * 3, 0, 5.999), w = clamp(interp(VN, [0, 1, 2, 3, 4, 5, 6], v), 0, 5.999), i = u | 0, j = w | 0;
      const r = (jj) => cat(q(jj, i - 1), q(jj, i), q(jj, i + 1), q(jj, i + 2), u - i);
      return cat(r(j - 1), r(j), r(j + 1), r(j + 2), w - j);
    };
  });
  for (let f = 0; f < 4; f++) for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const px = (f % 2) * WW + x, py = (f >> 1) * WH + y, X = (x - 256) / WX, arc = (WH - 2 - y) / PXM;
    let a = X / 0.43, v = 0;
    for (let k = 0; k < 4; k++) { const b = clamp(a, -1, 1); v = clamp((arc - 0.012) / shY(f, b), 0, 1); a = X / hwAt(v); }
    pick(f, clamp(a, -1, 1), arc, (py * 1024 + px) * 4);
    if (!(x & 1) && !(y & 1)) {
      const i = (py >> 1) * NS + (px >> 1), h = wallH[f], b = clamp(a, -0.98, 0.98), yy = shY(f, b);
      sx[i] = (h(b + 0.02, v) - h(b - 0.02, v)) / (0.04 * hwAt(v)) * 0.5;
      sy[i] = (h(b, v + 0.02) - h(b, v - 0.02)) / (0.04 * yy) * 0.5 - 0.45 * smooth(1 - (1 - v) * yy / 0.05);
    }
  }
  // the top, seen from above: a place's line out from the spout gives its wall and how far in it is
  // the spout's gathers: pleats of uneven width and depth, sharp between and round on top
  const pleats = [];
  for (let q = 0; q < TAU;) { const w = 0.13 + 0.5 * odd() ** 1.7; pleats.push({ q, w, d: 0.25 + 0.75 * odd(), b: 0.2 + 1.1 * odd() ** 1.5, reach: odd() ** 1.3 }); q += w; }
  pleats.forEach((p) => { const k = TAU / (pleats.at(-1).q + pleats.at(-1).w); p.end = (p.q + p.w) * k; p.q *= k; });
  const gath = (q, tight) => {   // tight: 1 at the cord, where every pleat shows; 0 where only the long ones do
    q = ((q % TAU) + TAU) % TAU;
    const i = Math.max(0, pleats.findIndex((p) => q < p.end)), p = pleats[i], o = pleats[(i + 1) % pleats.length], u = (q - p.q) / (p.end - p.q);
    const h = Math.max(0, Math.sin(Math.PI * u)) ** 0.7, k = (z) => lerp(z.reach, 1, tight);
    return 0.45 * p.d * h * k(p) - lerp(p.b * k(p), o.b * k(o), u) * (1 - h);
  };
  const dGath = (q, tight) => (gath(q + 0.015, tight) - gath(q - 0.015, tight)) / 0.03;
  const run = (d) => smooth(1 - (d - RB) / 0.09);   // where the spout and the top run into each other
  for (let y = 0; y < TOP.n; y++) for (let x = 0; x < TOP.n; x++) {
    const wx = (x - TOP.n / 2) / TOP.k + TOP.cx, wz = (y - TOP.n / 2) / TOP.k, dx = wx - C.x, dz = wz - C.z, d = Math.hypot(dx, dz) || 1e-6;
    const hh = 0.3906, mx = 0.028;
    const ex = (dx > 0 ? mx + hh - C.x : mx - hh - C.x) / (dx || 1e-9), ez = (dz > 0 ? hh - C.z : -hh - C.z) / (dz || 1e-9), e = Math.min(ex, ez);
    const f = ez < ex ? (dz > 0 ? 0 : 2) : (dx > 0 ? 1 : 3), ix = C.x + dx * e - mx, iz = C.z + dz * e;
    const a = clamp((f === 0 ? ix : f === 1 ? -iz : f === 2 ? -ix : iz) / hh, -1, 1), inM = Math.max(0, d * (e - 1));
    const p = ((TOP.y + y) * 1024 + TOP.x + x) * 4;
    pick(f, a, Math.min(1.04, arcOf(f, a, 1) + inM), p);
    const at2 = Math.atan2(dz, dx), q = ang0 - at2, k = run(d);
    // the four creases, corner to spout: how far off the nearest one, and on which side
    let off = 9;
    for (const an of rays) if (Math.cos(at2 - an) > 0) { const w = d * Math.sin(at2 - an); if (Math.abs(w) < Math.abs(off)) off = w; }
    const ad = Math.abs(off), hold = smooth((d - 0.1) / 0.1);
    const m = 1 + 0.12 * gath(q, 0) * k + hold * (0.07 * Math.exp(-((ad / 0.004) ** 2)) - 0.08 * Math.exp(-(((ad - 0.012) / 0.008) ** 2)) - 0.05 * Math.exp(-ad / 0.04));
    for (let c = 0; c < 3; c++) D[p + c] *= m;
    if (!(x & 1) && !(y & 1)) {
      const i = ((TOP.y + y) >> 1) * NS + ((TOP.x + x) >> 1);
      const t = -0.0045 * k * clamp(dGath(q, 0), -9, 9) / Math.max(d, 0.08) - 0.3 * hold * clamp(off / 0.003, -1, 1) * Math.exp(-ad / 0.035);
      const o = mapFace(f, 0, 1), roll = -0.4 * smooth(1 - inM / 0.05);
      sx[i] = -Math.sin(at2) * t + o[0] * roll; sy[i] = -(Math.cos(at2) * t + o[1] * roll);
    }
  }
  // the spout, tight at the cord, running out into the top at its foot
  for (let y = -4; y < SP.h + 4; y++) for (let x = -3; x < SP.w + 3; x++) {
    const p = ((SP.y + y) * 1024 + SP.x + x) * 4, q = x / SP.w * Math.PI * 2, t = y / SP.h;
    const cord = t > 0.295 + 0.014 * Math.sin(10 * q) && t < 0.455 + 0.014 * Math.sin(9 * q + 1);
    const near = Math.exp(-(((t - 0.375) / 0.22) ** 2));
    const blend = smooth((t - 0.6) / 0.4), g1 = gath(q + 0.05 * Math.sin(5 * t + 3 * q), near);
    // the top's own stains, picked up at the foot and drawn out into streaks up the spout
    const an = ang0 - q, fx = Math.round(TOP.x + TOP.n / 2 + (C.x + Math.cos(an) * RB - TOP.cx) * TOP.k), fy = Math.round(TOP.y + TOP.n / 2 + (C.z + Math.sin(an) * RB) * TOP.k);
    const fine = 0.03 * Math.sin(61 * q + 4 * Math.sin(3 * q)) + 0.03 * Math.sin(97 * q + 5 * Math.sin(2 * q + 1) + 3 * t);
    let m = 1 + (1 - blend) * ((0.17 + 0.05 * near) * g1 + fine) - 0.22 * near;
    let col = [193, 184, 160].map((c, i) => lerp(c, D[(fy * 1024 + fx) * 4 + i], 0.4 + 0.6 * blend));
    if (cord) {
      const tw = ((x + y * 0.8) % 26.1 + 26.1) % 26.1, r = (t - 0.375) / 0.1;
      m = (tw < 8 ? 0.66 : 1.06) * (1.05 - 0.3 * r * r); col = [123, 108, 82];
    }
    for (let c = 0; c < 3; c++) D[p + c] = col[c] * m;
    if (!(x & 1) && !(y & 1)) sx[((SP.y + y) >> 1) * NS + ((SP.x + x) >> 1)] = cord ? 0 : 0.006 * clamp(dGath(q, near), -9, 9) / 0.085;
  }
  // its bunched end
  for (let y = -CAP.r; y <= CAP.r; y++) for (let x = -CAP.r; x <= CAP.r; x++) {
    const p = ((CAP.y + y) * 1024 + CAP.x + x) * 4, d = Math.hypot(x - 8 * (1 - Math.hypot(x, y) / CAP.r), y) / CAP.r, q = ang0 - Math.atan2(y, x);
    const m = (0.96 + 0.18 * gath(q, smooth(1.3 - d)) * smooth(d * 2.2)) * (0.72 + 0.3 * smooth(d * 1.6));
    D[p] = 203 * m; D[p + 1] = 195 * m; D[p + 2] = 173 * m;
  }
  g.putImageData(im, 0, 0);

  // underside: pale in the middle, grime in from the edges
  {
    const { x, y, n } = BOT;
    g.save(); g.beginPath(); g.rect(x, y, n, n); g.clip();
    g.fillStyle = "#c3bba4"; g.fillRect(x, y, n, n);
    const gr = g.createRadialGradient(x + n / 2, y + n / 2, n * 0.2, x + n / 2, y + n / 2, n * 0.68);
    gr.addColorStop(0, "rgba(104,86,58,0)"); gr.addColorStop(1, "rgba(92,76,52,0.75)");
    g.fillStyle = gr; g.fillRect(x, y, n, n);
    dabs(x, y, x + n, y + n, 90, 3, 16, [96, 84, 62], 0.12);
    g.restore();
  }
  // cord and thread
  g.fillStyle = "#7b6c52"; g.fillRect(612, 704, 60, 70);
  g.strokeStyle = "rgba(40,32,22,0.5)"; g.lineWidth = 3;
  g.save(); g.beginPath(); g.rect(612, 704, 60, 70); g.clip();
  for (let y = 690; y < 790; y += 9) { g.beginPath(); g.moveTo(612, y); g.lineTo(672, y + 14); g.stroke(); }
  g.restore();
  g.fillStyle = "#e0dbc9"; g.fillRect(680, 704, 60, 70);
  // webbing, with a lit edge for its thickness
  {
    const { x, y } = WEB;
    g.save(); g.beginPath(); g.rect(x, y, 556, 64); g.clip();
    g.fillStyle = "#bfb79b"; g.fillRect(x, y, 556, 64);
    g.fillStyle = "rgba(90,82,64,0.4)"; g.fillRect(x, y, 556, 10); g.fillRect(x, y + 54, 556, 10);
    g.fillStyle = "#cdc6ac"; g.fillRect(x, y, 556, 7); g.fillRect(x, y + 57, 556, 7);
    g.strokeStyle = "rgba(80,74,58,0.4)"; g.lineWidth = 2; g.setLineDash([6, 4]);
    for (const q of [13, 51]) { g.beginPath(); g.moveTo(x, y + q); g.lineTo(x + 556, y + q); g.stroke(); }
    g.setLineDash([]);
    dabs(x, y, x + 512, y + 64, 120, 2, 9, [96, 88, 70], 0.12);
    dabs(x, y, x + 512, y + 64, 60, 2, 8, [230, 226, 208], 0.12);
    g.restore();
  }
  // weave: warp and weft, over all but the spout and the cord
  {
    const w = g.getImageData(0, 0, 1024, 1024), d = w.data;
    for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
      if (x > 462 && x < 765 && y > 564 && y < 958 || x > 462 && y > 564 && y < 702) continue;
      const p = (y * 1024 + x) * 4;
      let m = (((x / 3) | 0) + ((y / 3) | 0)) & 1 ? 1.045 : 0.955;
      if (x % 3 === 0 || y % 3 === 0) m *= 0.94;
      if (y % 24 < 2 && y < 564) m *= 0.965;
      if (x < 460 && y > 564) m = lerp(1, m, 1 - run(Math.hypot((x - TOP.n / 2) / TOP.k + TOP.cx - C.x, (y - TOP.y - TOP.n / 2) / TOP.k - C.z)));
      m *= 0.985 + ((x * 7 + y * 13) % 11) * 0.003;
      for (let c = 0; c < 3; c++) d[p + c] = Math.min(255, d[p + c] * m);
    }
    g.putImageData(w, 0, 0);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const nc = canvas(NS), ng = nc.getContext("2d"), ni = ng.createImageData(NS, NS);
  for (let i = 0; i < NS * NS; i++) {
    const l = Math.hypot(sx[i], sy[i], 1);
    ni.data[i * 4] = (-sx[i] / l * 0.5 + 0.5) * 255; ni.data[i * 4 + 1] = (-sy[i] / l * 0.5 + 0.5) * 255;
    ni.data[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[i * 4 + 3] = 255;
  }
  ng.putImageData(ni, 0, 0);
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map: tex, normalMap, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "bulk sack";
  const group = new THREE.Group();
  group.name = "bulk sack";
  group.add(mesh);
  return group;
}
