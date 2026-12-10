import * as THREE from "three";

// Bulk sack (FIBC), half empty and slumped, standing on its base.
// Real metres. Y up, origin on the ground under the middle, front faces +Z.
export default function make() {
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const interp = (xs, ys, x) => {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1]));
    return ys[ys.length - 1];
  };

  // ---------- texture layout (1024 x 1024) ----------
  // four body panels 512 x 480 (2 x 2), a 64 px strip below: webbing, cord, thread.
  const PW = 512, PH = 480, PXM = 430; // PXM: texture pixels per metre going up a panel
  const panelOrigin = (f) => [(f % 2) * PW, Math.floor(f / 2) * PH];
  const uvPanel = (f, t, a) => {
    const [ox, oy] = panelOrigin(f);
    const px = ox + 2 + t * (PW - 4);
    const py = Math.max(oy + 2, oy + PH - 2 - a * PXM);
    return [px / 1024, 1 - py / 1024];
  };
  const uvStrip = (px, py) => [px / 1024, 1 - py / 1024];

  // ---------- geometry buffers ----------
  const pos = [], uvs = [], idx = [];
  const addV = (x, y, z, uv) => { pos.push(x, y, z); uvs.push(uv[0], uv[1]); return pos.length / 3 - 1; };

  // ---------- body ----------
  const K = 6;                       // segments per face
  const NC = 4 * (K + 1);            // columns (corner points duplicated for UV breaks)
  const wallV = [0, 0.08, 0.26, 0.46, 0.66, 0.84, 1];
  const hwTab = [0.462, 0.488, 0.505, 0.497, 0.470, 0.447, 0.434].map((q) => q * 0.9);
  const bellyTab = [0, 0.018, 0.045, 0.04, 0.026, 0.012, 0];
  const lean = (y) => 0.03 * (y / 0.6) * (y / 0.6);
  const C = { x: 0.02, z: -0.03 };   // spout centre
  const colInfo = [];
  for (let f = 0; f < 4; f++) for (let i = 0; i <= K; i++) colInfo.push({ f, i, t: i / K, a: (i / K - 0.5) * 2 });
  const mapFace = (f, along, out) => {
    if (f === 0) return [along, out];
    if (f === 1) return [out, -along];
    if (f === 2) return [-along, -out];
    return [-out, along];
  };
  const shY = (c) => 0.545 + 0.095 * Math.pow(Math.abs(c.a), 3) - (c.f === 1 ? 0.025 : 0) - (c.f === 2 ? 0.012 * (1 - Math.abs(c.a)) : 0);

  const rings = []; // rings[j][c] = [x,y,z]
  for (let j = 0; j < wallV.length; j++) {
    const v = wallV[j];
    const hw = hwTab[j], bel = bellyTab[j];
    const row = [];
    for (const c of colInfo) {
      const a = c.a;
      const y = shY(c) * v;
      let out = hw * (1 + bel * (1 - a * a));
      let along = a * hw * (1 - 0.01 * bel * 10);
      if (j > 0 && j < 6) {
        const sm = Math.min(1, v * 1.6);
        out += 0.011 * Math.sin(11 * a + 7 * v + c.f * 1.7) * sm * (0.4 + v);
        out += 0.006 * Math.sin(23 * a + 3 * c.f + 9 * v);
        if (c.f === 1) out -= 0.04 * Math.exp(-Math.pow(a + 0.15, 2) / 0.12) * Math.exp(-Math.pow(v - 0.62, 2) / 0.06);
        if (c.f === 0) out -= 0.025 * Math.exp(-Math.pow(a - 0.35, 2) / 0.1) * Math.exp(-Math.pow(v - 0.8, 2) / 0.05);
        if (c.f === 3) out += 0.02 * Math.exp(-Math.pow(a, 2) / 0.2) * Math.exp(-Math.pow(v - 0.25, 2) / 0.05);
      }
      const [x, z] = mapFace(c.f, along, out);
      row.push([x + lean(y), y, z]);
    }
    rings.push(row);
  }
  // caved-in top toward the spout
  const spoutBase = (c, S, r) => {
    const dx = S[0] - C.x, dz = S[2] - C.z, d = Math.hypot(dx, dz);
    return [C.x + (dx / d) * r, C.z + (dz / d) * r];
  };
  const S6 = rings[6];
  for (let k = 1; k <= 3; k++) {
    const s = k / 3, row = [];
    colInfo.forEach((c, ci) => {
      const S = S6[ci];
      const B = spoutBase(c, S, 0.095);
      const x = lerp(S[0], B[0], s), z = lerp(S[2], B[1], s);
      const y = lerp(S[1], 0.48, s) - 0.035 * Math.sin(Math.PI * s) * (1 - 0.4 * Math.abs(c.a)) + 0.004 * Math.sin(9 * c.a + k * 2 + c.f);
      row.push([x, y, z]);
    });
    rings.push(row);
  }
  // the spout: neck, tied just above it, gathered flare
  const spoutDefs = [[0.085, 0.545, 0.004], [0.06, 0.600, 0.012], [0.105, 0.665, 0.02]];
  for (const [r, y, lx] of spoutDefs) {
    const row = [];
    colInfo.forEach((c, ci) => {
      const B = spoutBase(c, S6[ci], r * (1 + 0.06 * Math.sin(5 * c.a + c.f)));
      row.push([B[0] + lx, y, B[1]]);
    });
    rings.push(row);
  }
  const tipPos = [C.x + 0.035, 0.70, C.z];

  // arclength per column for UV
  const arc = colInfo.map(() => [0]);
  for (let j = 1; j < rings.length; j++) for (let ci = 0; ci < NC; ci++) {
    const p = rings[j][ci], q = rings[j - 1][ci];
    arc[ci][j] = arc[ci][j - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  }
  const vidx = rings.map((row, j) => row.map((p, ci) => addV(p[0], p[1], p[2], uvPanel(colInfo[ci].f, colInfo[ci].t, arc[ci][j]))));
  const sameFace = (c0) => colInfo[c0].f === colInfo[c0 + 1].f;
  for (let j = 0; j < rings.length - 1; j++) for (let ci = 0; ci < NC - 1; ci++) {
    if (!sameFace(ci)) continue;
    const a = vidx[j][ci], b = vidx[j][ci + 1], c2 = vidx[j + 1][ci], d = vidx[j + 1][ci + 1];
    idx.push(a, b, c2, b, d, c2);
  }
  // tip fan (one vertex)
  const tip = addV(tipPos[0], tipPos[1], tipPos[2], uvStrip(850, 1000));
  const last = rings.length - 1;
  for (let ci = 0; ci < NC - 1; ci++) if (sameFace(ci)) idx.push(vidx[last][ci], vidx[last][ci + 1], tip);
  // bottom
  const bc = addV(0.0, 0.0, 0.0, uvStrip(850, 1000));
  for (let ci = 0; ci < NC - 1; ci++) if (sameFace(ci)) idx.push(vidx[0][ci + 1], vidx[0][ci], bc);
  const nBody = pos.length / 3;

  // ---------- strap loops ----------
  const loopUV = (len, wv) => uvStrip(6 + (len / 0.62) * 500, 966 + wv * 52);
  function addLoop(o) {
    // o: base [x,y,z], span (unit), lean (unit, in loop plane), H height, g gap, droop, w width
    const { base, span, leanDir, H, g, droop, w, th } = o;
    const W = new THREE.Vector3().crossVectors(span, leanDir).normalize();
    const n = 12, pts = [];
    for (let i = 0; i <= n; i++) {
      const th2 = Math.PI * (i / n);
      let sx = -(g / 2) * Math.cos(th2);
      let sy = H * Math.pow(Math.sin(th2), 0.75);
      if (i === 0 || i === n) sy = -0.025; // sewn end tucked in
      const p = new THREE.Vector3(base[0], base[1], base[2])
        .addScaledVector(span, sx)
        .addScaledVector(leanDir, sy);
      p.y -= droop * Math.max(0, sy) * Math.max(0, sy);
      pts.push(p);
    }
    const tang = pts.map((p, i) => new THREE.Vector3().subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize());
    const lens = [0];
    for (let i = 1; i <= n; i++) lens[i] = lens[i - 1] + pts[i].distanceTo(pts[i - 1]);
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // (W sign, N sign) around the section
    const cols = [];
    for (let e = 0; e < 4; e++) {
      const col = [];
      const [a, b] = [corners[e], corners[(e + 1) % 4]];
      for (let i = 0; i <= n; i++) {
        const N = new THREE.Vector3().crossVectors(W, tang[i]).normalize();
        const mk = (s) => pts[i].clone().addScaledVector(W, s[0] * w / 2).addScaledVector(N, s[1] * th / 2);
        const pa = mk(a), pb = mk(b);
        const wvA = a[0] > 0 ? 0 : 1, wvB = b[0] > 0 ? 0 : 1;
        col.push([addV(pa.x, pa.y, pa.z, loopUV(lens[i], wvA)), addV(pb.x, pb.y, pb.z, loopUV(lens[i], wvB))]);
      }
      cols.push(col);
    }
    for (const col of cols) for (let i = 0; i < n; i++) {
      const [a0, b0] = col[i], [a1, b1] = col[i + 1];
      idx.push(a0, b0, a1, b0, b1, a1);
    }
  }
  const bodyTopY = 0.60;
  const half = 0.392;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // corners: (+,+) front-right, flopped inward; (-,+) standing; (+,-) standing; (-,-) flopped inward
  addLoop({ base: [-0.347 + lean(0.6), bodyTopY, half + 0.004], span: V(1, 0, 0), leanDir: V(-0.05, 1, 0.16).normalize(), H: 0.255, g: 0.10, droop: 0.35, w: 0.07, th: 0.006 });
  addLoop({ base: [0.347 + lean(0.6), bodyTopY, -half - 0.004], span: V(1, 0, 0), leanDir: V(0.04, 1, -0.2).normalize(), H: 0.25, g: 0.10, droop: 0.4, w: 0.07, th: 0.006 });
  addLoop({ base: [0.347 + lean(0.6), bodyTopY - 0.005, half + 0.004], span: V(1, 0, 0), leanDir: V(-0.1, 0.1, -0.99).normalize(), H: 0.23, g: 0.10, droop: 1.3, w: 0.07, th: 0.006 });
  addLoop({ base: [-half - 0.004 + lean(0.6), bodyTopY - 0.005, -0.347], span: V(0, 0, 1), leanDir: V(0.99, 0.12, 0.05).normalize(), H: 0.23, g: 0.10, droop: 1.2, w: 0.07, th: 0.006 });

  // ---------- cord round the neck, two short tails ----------
  {
    const rc = 0.07, ys = [0.582, 0.62], sides = 10, rows = [];
    for (const y of ys) {
      const r = [];
      for (let i = 0; i <= sides; i++) {
        const an = (i / sides) * Math.PI * 2 + 0.2;
        r.push(addV(C.x + 0.012 + Math.cos(an) * rc, y + (i % 2 ? 0.003 : 0), C.z + Math.sin(an) * rc, uvStrip(540 + (i % 5) * 18, y > 0.6 ? 975 : 995)));
      }
      rows.push(r);
    }
    for (let i = 0; i < sides; i++) idx.push(rows[0][i], rows[0][i + 1], rows[1][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]);
    // tails hang from the knot at the front
    const kx = C.x + 0.012, kz = C.z + rc + 0.003;
    const tail = (dx, len, dz) => {
      const a = addV(kx + dx - 0.004, 0.60, kz, uvStrip(560, 970)), b = addV(kx + dx + 0.004, 0.60, kz, uvStrip(600, 970));
      const c = addV(kx + dx * 2 - 0.004, 0.60 - len, kz + dz, uvStrip(560, 1015)), d = addV(kx + dx * 2 + 0.004, 0.60 - len, kz + dz, uvStrip(600, 1015));
      idx.push(a, b, c, b, d, c);
    };
    tail(-0.012, 0.085, 0.012);
    tail(0.016, 0.06, 0.02);
  }

  // ---------- frayed threads at the (+,+) shoulder ----------
  {
    const cx = 0.39 + lean(0.62), cz = 0.39, cy = 0.62;
    for (let i = 0; i < 6; i++) {
      const an = 0.25 + i * 0.2 + rnd() * 0.1, len = 0.05 + rnd() * 0.06;
      const dx = Math.cos(an) * 0.5, dz = Math.sin(an) * 0.5;
      const ox = -0.05 + i * 0.012;
      const p0x = cx + ox * 0.5 + 0.004, p0z = cz + 0.003 + ox * 0.0;
      const tx = p0x + 0.5 * len * 0.8 * (rnd() - 0.2), tz = p0z + len * 0.55 * 0.6;
      const ty = cy - 0.01 - len * (0.6 + rnd() * 0.4);
      const a = addV(p0x - 0.003, cy, p0z, uvStrip(800, 1000)), b = addV(p0x + 0.003, cy, p0z, uvStrip(820, 1000));
      const c = addV(tx, ty, tz, uvStrip(810, 1015));
      idx.push(a, b, c);
    }
  }

  // ---------- build geometry ----------
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  {
    const nrm = geo.attributes.normal, P = geo.attributes.position;
    const map = new Map();
    for (let i = 0; i < nBody; i++) {
      const key = [P.getX(i), P.getY(i), P.getZ(i)].map((q) => Math.round(q * 1e4)).join(",");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(i);
    }
    for (const list of map.values()) {
      if (list.length < 2) continue;
      let x = 0, y = 0, z = 0;
      for (const i of list) { x += nrm.getX(i); y += nrm.getY(i); z += nrm.getZ(i); }
      const l = Math.hypot(x, y, z) || 1;
      for (const i of list) nrm.setXYZ(i, x / l, y / l, z / l);
    }
    nrm.needsUpdate = true;
  }

  // ---------- texture ----------
  const cv = document.createElement("canvas");
  cv.width = 1024; cv.height = 1024;
  const g = cv.getContext("2d");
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

  // strip: webbing (0..512), cord (512..640), pale thread (640..1024)
  g.fillStyle = "#bfb79b"; g.fillRect(0, 960, 512, 64);
  g.fillStyle = "rgba(90,82,64,0.35)"; g.fillRect(0, 960, 512, 5); g.fillRect(0, 1019, 512, 5);
  g.strokeStyle = "rgba(80,74,58,0.4)"; g.lineWidth = 2; g.setLineDash([6, 4]);
  for (const y of [972, 1012]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.setLineDash([]);
  dabs(0, 960, 512, 1024, 120, 2, 9, [96, 88, 70], 0.12);
  dabs(0, 960, 512, 1024, 60, 2, 8, [230, 226, 208], 0.12);
  g.fillStyle = "#7b6c52"; g.fillRect(512, 960, 128, 64);
  g.strokeStyle = "rgba(40,32,22,0.5)"; g.lineWidth = 3;
  for (let x = 500; x < 660; x += 10) { g.beginPath(); g.moveTo(x, 960); g.lineTo(x + 24, 1024); g.stroke(); }
  g.fillStyle = "#e0dbc9"; g.fillRect(640, 960, 384, 64);
  dabs(640, 960, 1024, 1024, 60, 2, 8, [170, 160, 138], 0.2);

  // weave: warp and weft, final pass over everything
  {
    const im = g.getImageData(0, 0, 1024, 1024), d = im.data;
    for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
      const p = (y * 1024 + x) * 4;
      const tx = (x / 3) | 0, ty = (y / 3) | 0;
      let m = ((tx + ty) & 1) ? 1.045 : 0.955;
      if (x % 3 === 0 || y % 3 === 0) m *= 0.94;
      if (y % 24 < 2 && y < 960) m *= 0.965; // slightly heavier weft bands
      m *= 0.985 + ((x * 7 + y * 13) % 11) * 0.003;
      d[p] = Math.min(255, d[p] * m); d[p + 1] = Math.min(255, d[p + 1] * m); d[p + 2] = Math.min(255, d[p + 2] * m);
    }
    g.putImageData(im, 0, 0);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "bulk sack";
  const group = new THREE.Group();
  group.name = "bulk sack";
  group.add(mesh);
  return group;
}
