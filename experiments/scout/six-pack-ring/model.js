import * as THREE from "three";

// Six-pack ring, found as junk: one flat sheet of yellowed plastic, 10 triangles.
// Holes, notches and the snapped gaps are cutouts in the texture's alpha.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function make() {
  const R = rng(7);
  const L = 206, Wd = 130;              // flat sheet in mm (a little over 200 so the curled box stays ~200)
  const TW = 512, TH = Math.round(Wd * TW / L);
  const k = TW / L;                      // px per mm
  const P = (x, z) => [(x + L / 2) * k, (z + Wd / 2) * k];

  // ---------- hole outlines (mm), slightly squarish and uneven ----------
  function holePts(cx, cz, rx, rz, seed, n = 48) {
    const r = rng(seed), ph = r() * 6.28, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const e = 2.0 / 2.35;
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), e);
      const z = Math.sign(sa) * Math.pow(Math.abs(sa), e);
      const w = 1 + 0.025 * Math.sin(a * 3 + ph) + 0.015 * Math.sin(a * 5 + ph * 2);
      pts.push([cx + x * rx * w, cz + z * rz * w]);
    }
    return pts;
  }
  const holes = [
    holePts(-66, -33, 27, 26.5, 1),
    holePts(0, -33, 27, 26.5, 2),
    holePts(66, -33, 26.5, 27, 3),
    holePts(-66, 33, 27, 27, 4),
    holePts(0, 33, 33.5, 25, 5),        // the stretched one: wide, thin webs, whitened
    holePts(66, 33, 27, 26.5, 6),
  ];
  const diamonds = [[-33, 0], [33, 0]];
  function diamondPts(cx, cz) {
    const pts = [], n = 32;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const e = 1.35;
      pts.push([cx + Math.sign(ca) * Math.pow(Math.abs(ca), e) * 8.5, cz + Math.sign(sa) * Math.pow(Math.abs(sa), e) * 7.5]);
    }
    return pts;
  }
  // snapped gaps: ragged trapezoids from a hole out through the edge
  function ragged(poly, seed, amp) {
    const r = rng(seed), out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        out.push([a[0] + (b[0] - a[0]) * t + (r() - 0.5) * amp, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * amp]);
      }
    }
    return out;
  }
  const gapA = ragged([[-69.5, -56], [-62.5, -57], [-59, -75], [-77, -75]], 11, 1.4);  // top-left, snapped through the -Z edge
  const gapB = ragged([[88, 29.5], [89, 36], [112, 41], [112, 22]], 12, 1.4);           // right end, snapped through the +X edge
  // notches in the outer edge between holes
  const notches = [[-33, -65, 6.5], [33, -65, 6.5], [-33, 65, 6.5], [33, 65, 6.5], [-103, 0, 7], [103, 0, 7]];

  function pathPoly(ctx, pts) {
    ctx.beginPath();
    pts.forEach(([x, z], i) => { const [px, py] = P(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.closePath();
  }
  function roundRect(ctx, x0, z0, x1, z1, r) {
    const [a, b] = P(x0, z0), [c, d] = P(x1, z1), rr = r * k;
    ctx.beginPath();
    ctx.moveTo(a + rr, b); ctx.lineTo(c - rr, b); ctx.quadraticCurveTo(c, b, c, b + rr);
    ctx.lineTo(c, d - rr); ctx.quadraticCurveTo(c, d, c - rr, d); ctx.lineTo(a + rr, d);
    ctx.quadraticCurveTo(a, d, a, d - rr); ctx.lineTo(a, b + rr); ctx.quadraticCurveTo(a, b, a + rr, b);
    ctx.closePath();
  }

  // ---------- mask: solid shape with every cutout ----------
  const mk = document.createElement("canvas"); mk.width = TW; mk.height = TH;
  const mx = mk.getContext("2d");
  mx.fillStyle = "#fff";
  roundRect(mx, -L / 2, -Wd / 2, L / 2, Wd / 2, 11); mx.fill();
  mx.globalCompositeOperation = "destination-out";
  mx.fillStyle = "#000";
  holes.forEach(h => { pathPoly(mx, h); mx.fill(); });
  diamonds.forEach(d => { pathPoly(mx, diamondPts(d[0], d[1])); mx.fill(); });
  [gapA, gapB].forEach(g => { pathPoly(mx, g); mx.fill(); });
  notches.forEach(([x, z, r]) => { const [px, py] = P(x, z); mx.beginPath(); mx.arc(px, py, r * k, 0, 7); mx.fill(); });
  // ragged nicks along the outer edge, sun-brittled
  for (let i = 0; i < 70; i++) {
    const side = R();
    let x, z;
    if (side < 0.4) { x = (R() - 0.5) * L; z = -Wd / 2; }
    else if (side < 0.8) { x = (R() - 0.5) * L; z = Wd / 2; }
    else if (side < 0.9) { x = -L / 2; z = (R() - 0.5) * Wd; }
    else { x = L / 2; z = (R() - 0.5) * Wd; }
    const [px, py] = P(x, z);
    mx.beginPath(); mx.arc(px, py, (0.5 + R() * 1.4) * k, 0, 7); mx.fill();
  }
  // brittle edge around the snapped ends: bigger bites
  [[-62, -73], [-75, -73], [112, 34], [110, 25]].forEach(([x, z]) => {
    for (let i = 0; i < 8; i++) {
      const [px, py] = P(x + (R() - 0.5) * 8, z + (R() - 0.5) * 8);
      mx.beginPath(); mx.arc(px, py, (0.6 + R() * 1.2) * k, 0, 7); mx.fill();
    }
  });
  mx.globalCompositeOperation = "source-over";
  const maskData = mx.getImageData(0, 0, TW, TH).data;

  // ---------- colour ----------
  const cv = document.createElement("canvas"); cv.width = TW; cv.height = TH;
  const c = cv.getContext("2d");
  // 1. base, yellowed, paler in the sun, darker low and at the corners
  c.fillStyle = "#c4b06c"; c.fillRect(0, 0, TW, TH);
  const g = c.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, "rgba(235,222,150,0.30)"); g.addColorStop(0.55, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(90,66,26,0.45)");
  c.fillStyle = g; c.fillRect(0, 0, TW, TH);
  const gx = c.createLinearGradient(0, 0, TW, 0);
  gx.addColorStop(0, "rgba(110,80,30,0.22)"); gx.addColorStop(0.45, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(120,86,30,0.28)");
  c.fillStyle = gx; c.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 70; i++) {
    const x = R() * TW, y = R() * TH, r = (18 + R() * 70);
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    const light = R() < 0.5;
    const col = light ? "232,214,140" : "128,98,40";
    rg.addColorStop(0, `rgba(${col},${0.12 + R() * 0.2})`); rg.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 2. fine grain, specks and fibres
  for (let i = 0; i < 22000; i++) {
    const x = R() * TW, y = R() * TH, s = 1 + R() * 2.6;
    const v = R();
    c.fillStyle = v < 0.5 ? `rgba(60,42,14,${0.06 + R() * 0.14})` : v < 0.93 ? `rgba(245,232,170,${0.06 + R() * 0.16})` : `rgba(30,24,16,${0.2 + R() * 0.25})`;
    c.fillRect(x, y, s, s * (R() < 0.3 ? 2.5 : 1));
  }
  c.lineCap = "round";
  for (let i = 0; i < 260; i++) {   // fibres
    const x = R() * TW, y = R() * TH, a = R() * 6.28, l = 3 + R() * 9;
    c.strokeStyle = R() < 0.5 ? "rgba(70,52,24,0.3)" : "rgba(240,228,175,0.3)"; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  // 3. dirt packed along the hole edges, outer edge, and low side
  c.save();
  c.shadowColor = "rgba(54,38,16,0.9)"; c.shadowBlur = 9; c.lineJoin = "round";
  holes.forEach((h, i) => { pathPoly(c, h); c.strokeStyle = `rgba(78,56,24,${0.35 + (i === 3 || i === 5 ? 0.2 : 0)})`; c.lineWidth = 4; c.stroke(); });
  roundRect(c, -L / 2, -Wd / 2, L / 2, Wd / 2, 11); c.strokeStyle = "rgba(70,50,22,0.5)"; c.lineWidth = 9; c.stroke();
  diamonds.forEach(d => { pathPoly(c, diamondPts(d[0], d[1])); c.strokeStyle = "rgba(70,50,22,0.4)"; c.lineWidth = 3; c.stroke(); });
  c.restore();
  // grit caught in the lower band and the curled corners
  for (let i = 0; i < 900; i++) {
    const lowBias = R() < 0.6;
    const x = R() * TW, y = lowBias ? TH * (0.78 + R() * 0.22) : R() * TH, s = 0.8 + R() * 2.2;
    c.fillStyle = `rgba(${40 + (R() * 40) | 0},${30 + (R() * 25) | 0},${14 + (R() * 12) | 0},${0.25 + R() * 0.4})`;
    c.fillRect(x, y, s, s);
  }
  // 4. broken edges: stress whitening around the snapped ends and the stretched webs, crazing
  function whiten(x, z, r, n, ang) {
    for (let i = 0; i < n; i++) {
      const [px, py] = P(x + (R() - 0.5) * r * 2, z + (R() - 0.5) * r * 2);
      const a = ang + (R() - 0.5) * 0.9, l = (2 + R() * 7) * k * 0.5;
      c.strokeStyle = `rgba(245,236,196,${0.3 + R() * 0.4})`; c.lineWidth = 0.7 + R() * 1.4;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); c.stroke();
    }
  }
  whiten(-66, -63, 9, 60, Math.PI / 2);     // snapped band, top left
  whiten(94, 33, 9, 60, 0);                 // snapped band, right end
  whiten(-33, 33, 5, 70, Math.PI / 2); whiten(33, 33, 5, 70, Math.PI / 2);   // stretched webs either side of the wide hole
  whiten(0, 62, 7, 25, 0);
  // brittle cracks across the surface
  c.lineWidth = 0.7;
  for (let i = 0; i < 40; i++) {
    let x = R() * TW, y = R() * TH, a = R() * 6.28;
    c.strokeStyle = `rgba(60,44,20,${0.2 + R() * 0.25})`; c.beginPath(); c.moveTo(x, y);
    for (let s = 0; s < 5; s++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * (3 + R() * 6); y += Math.sin(a) * (3 + R() * 6); c.lineTo(x, y); }
    c.stroke();
  }
  // 5. stains: water spots with darker rims, a tide mark, a dried brown smear
  for (let i = 0; i < 11; i++) {
    const x = R() * TW, y = R() * TH, r = 6 + R() * 24;
    c.fillStyle = "rgba(235,222,160,0.18)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.strokeStyle = `rgba(92,66,28,${0.3 + R() * 0.25})`; c.lineWidth = 1.5 + R() * 1.5;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  }
  c.save(); c.globalAlpha = 0.5; c.strokeStyle = "rgba(96,70,30,0.7)"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(TW * 0.15, TH * 0.92);
  for (let i = 1; i <= 8; i++) c.lineTo(TW * (0.15 + i * 0.1), TH * (0.88 + 0.04 * Math.sin(i * 1.7) + 0.02 * R()));
  c.stroke(); c.restore();
  const sm = c.createRadialGradient(TW * 0.62, TH * 0.18, 0, TW * 0.62, TH * 0.18, 55);
  sm.addColorStop(0, "rgba(84,52,22,0.55)"); sm.addColorStop(0.6, "rgba(96,64,28,0.3)"); sm.addColorStop(1, "rgba(96,64,28,0)");
  c.save(); c.translate(TW * 0.62, TH * 0.18); c.rotate(-0.4); c.scale(1.6, 0.6); c.translate(-TW * 0.62, -TH * 0.18);
  c.fillStyle = sm; c.fillRect(TW * 0.62 - 55, TH * 0.18 - 55, 110, 110); c.restore();
  // 6. scuffs and scratches: milky patches and fine lines
  for (let i = 0; i < 16; i++) {
    const x = R() * TW, y = R() * TH, r = 12 + R() * 34;
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(238,230,196,0.28)"); rg.addColorStop(1, "rgba(238,230,196,0)");
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const scratches = [];
  for (let i = 0; i < 170; i++) {
    const x = R() * TW, y = R() * TH, a = (R() < 0.55 ? 0.5 : 2.1) + (R() - 0.5) * 0.9, l = 10 + R() * 60;
    scratches.push([x, y, a, l]);
    c.strokeStyle = R() < 0.7 ? `rgba(238,228,190,${0.2 + R() * 0.3})` : `rgba(70,50,24,${0.15 + R() * 0.2})`; c.lineWidth = 0.5 + R() * 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  // 7. faded, cracked moulded code in the web between holes
  c.save();
  const [tx, ty] = P(-33, -3);
  c.translate(tx, ty); c.rotate(-Math.PI / 2);
  c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "rgba(96,70,30,0.5)"; c.fillText("LDPE 4  06", 0, 0);
  c.restore();
  c.save();
  const [t2x, t2y] = P(33, 6);
  c.translate(t2x, t2y); c.rotate(Math.PI / 2);
  c.font = "bold 10px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "rgba(96,70,30,0.4)"; c.fillText("△ 5 A-17", 0, 0);
  c.restore();
  for (let i = 0; i < 260; i++) {   // flaking over the print and everywhere
    const x = R() * TW, y = R() * TH, s = 1 + R() * 2.5;
    c.fillStyle = `rgba(205,185,100,${0.35 + R() * 0.4})`; c.fillRect(x, y, s, s);
  }
  // apply the cutout mask
  const mkData = mk;
  c.globalCompositeOperation = "destination-in"; c.drawImage(mkData, 0, 0); c.globalCompositeOperation = "source-over";

  // ---------- normal map: bevelled edges, ridges, scratches ----------
  const hc = document.createElement("canvas"); hc.width = TW; hc.height = TH;
  const h = hc.getContext("2d");
  h.fillStyle = "rgb(128,128,128)"; h.fillRect(0, 0, TW, TH);
  for (let i = 0; i < 90; i++) {
    const x = R() * TW, y = R() * TH, r = 14 + R() * 40;
    const rg = h.createRadialGradient(x, y, 0, x, y, r), v = R() < 0.5 ? 255 : 0;
    rg.addColorStop(0, `rgba(${v},${v},${v},0.10)`); rg.addColorStop(1, `rgba(${v},${v},${v},0)`);
    h.fillStyle = rg; h.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // raised rib around each hole, a little in from the edge
  h.lineJoin = "round";
  holes.forEach(hp => {
    const cx = hp.reduce((a, p) => a + p[0], 0) / hp.length, cz = hp.reduce((a, p) => a + p[1], 0) / hp.length;
    pathPoly(h, hp.map(([x, z]) => [cx + (x - cx) * 1.2, cz + (z - cz) * 1.2]));
    h.strokeStyle = "rgba(235,235,235,0.55)"; h.lineWidth = 3.5; h.stroke();
  });
  scratches.forEach(([x, y, a, l]) => {
    h.strokeStyle = R() < 0.6 ? "rgba(40,40,40,0.5)" : "rgba(220,220,220,0.4)"; h.lineWidth = 0.7;
    h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); h.stroke();
  });
  for (let i = 0; i < 9000; i++) { // grain pits
    const x = R() * TW, y = R() * TH, v = R() < 0.5 ? 0 : 255;
    h.fillStyle = `rgba(${v},${v},${v},0.18)`; h.fillRect(x, y, 1 + R() * 1.5, 1 + R() * 1.5);
  }
  const hd = h.getImageData(0, 0, TW, TH).data;
  const H = new Float32Array(TW * TH), A = new Float32Array(TW * TH);
  for (let i = 0; i < TW * TH; i++) { H[i] = hd[i * 4] / 255; A[i] = maskData[i * 4 + 3] / 255; }
  function blur(src, rad) {
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      let s = 0, n = 0;
      for (let d = -rad; d <= rad; d++) { const xx = Math.min(TW - 1, Math.max(0, x + d)); s += src[y * TW + xx]; n++; }
      tmp[y * TW + x] = s / n;
    }
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      let s = 0, n = 0;
      for (let d = -rad; d <= rad; d++) { const yy = Math.min(TH - 1, Math.max(0, y + d)); s += tmp[yy * TW + x]; n++; }
      out[y * TW + x] = s / n;
    }
    return out;
  }
  let Ab = blur(A, 2); Ab = blur(Ab, 2);
  for (let i = 0; i < H.length; i++) H[i] = H[i] * 0.8 + Ab[i] * 0.9;
  const nc = document.createElement("canvas"); nc.width = TW; nc.height = TH;
  const nx = nc.getContext("2d"), nd = nx.createImageData(TW, TH), S = 2.2;
  const at = (x, y) => H[Math.min(TH - 1, Math.max(0, y)) * TW + Math.min(TW - 1, Math.max(0, x))];
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * S, dy = (at(x, y + 1) - at(x, y - 1)) * S;
    const l = Math.hypot(dx, dy, 1), i = (y * TW + x) * 4;
    nd.data[i] = (dx / l * 0.5 + 0.5) * 255; nd.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; nd.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; nd.data[i + 3] = 255;
  }
  nx.putImageData(nd, 0, 0);

  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const nmap = new THREE.CanvasTexture(nc); nmap.colorSpace = THREE.NoColorSpace; nmap.anisotropy = 4;

  // ---------- mesh: one sheet, 5 strips, 10 triangles; the two snapped corners curl up ----------
  const xs = [-103, -72, 0, 62, 84, 103];          // flat coordinates, mm
  const yTop = [14, 3, 0, 0.5, 4, 11];            // z = -65 edge lift, mm
  const yBot = [0, 0, 1.5, 1.5, 9, 27];           // z = +65 edge lift, mm
  const pos = [], uv = [], idx = [];
  const rows = [[-Wd / 2, yTop], [Wd / 2, yBot]];
  const px = rows.map(() => [xs[0]]);
  rows.forEach(([, ys], r) => {
    for (let i = 1; i < xs.length; i++) {
      const dx = xs[i] - xs[i - 1], dy = ys[i] - ys[i - 1];
      px[r].push(px[r][i - 1] + Math.sqrt(Math.max(dx * dx - dy * dy, (dx * 0.3) ** 2)));  // keep the arc length
    }
  });
  const cen = (px[0][0] + px[0][xs.length - 1] + px[1][0] + px[1][xs.length - 1]) / 4;
  for (let i = 0; i < xs.length; i++) {
    [0, 1].forEach(r => {
      const x = px[r][i] - cen, z = rows[r][0], y = rows[r][1][i] + 0.4;
      pos.push(x / 1000, y / 1000, z / 1000);
      uv.push((xs[i] + L / 2) / L, 1 - (z + Wd / 2) / Wd);
    });
  }
  for (let i = 0; i < xs.length - 1; i++) {
    const a = i * 2, b = a + 1, c2 = a + 2, d = a + 3;   // a top, b bottom, c2 top next, d bottom next
    idx.push(a, b, c2, c2, b, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap: nmap, normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.62, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = "six-pack ring";
  const grp = new THREE.Group(); grp.name = "six-pack ring"; grp.add(mesh);
  return grp;
}
