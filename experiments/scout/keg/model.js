import * as THREE from "three";

// Keg: one lathe-like shell (outer wall, ribs, skirts, rim, inner skirt, dished top) + a broken valve stub.
export default function make() {
  const SEG = 20;
  const group = new THREE.Group();
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();

  // profile: [r, y]; outer wall bottom to top, over the lip, down the inside, across the dish
  const P = [
    [0.168, 0.0], [0.184, 0.0], [0.19, 0.012], [0.19, 0.082], [0.194, 0.09], [0.195, 0.10],
    [0.195, 0.148], [0.205, 0.163], [0.205, 0.182], [0.195, 0.197],
    [0.195, 0.392], [0.205, 0.407], [0.205, 0.426], [0.195, 0.441],
    [0.195, 0.495], [0.19, 0.505], [0.19, 0.575], [0.186, 0.59],
    // lip OUTER ends at index 17; inside starts
    [0.176, 0.59], [0.176, 0.53], [0.165, 0.515], [0.12, 0.495], [0.06, 0.483], [0.0, 0.48],
  ];
  const NOUT = 18; // outer points 0..17
  const L = [0];
  for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const TOT = L[L.length - 1];
  const VMAX = 0.93;
  const vOf = (k) => (L[k] / TOT) * VMAX; // 0..VMAX
  const W = 1024, H = 1024;
  const pyOfK = (k) => (1 - vOf(k)) * H; // canvas y (flipY default: v=1 at top)

  // geometry
  const pos = [], uv = [], idx = [];
  for (let k = 0; k < P.length; k++) {
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2;
      let r = P[k][0], y = P[k][1];
      const u = i / SEG;
      // dent in bottom skirt (front-left, u~0.58), bent top rim (u~0.88)
      const du = Math.min(Math.abs(u - 0.58), 1 - Math.abs(u - 0.58));
      if (k <= 5) { const f = Math.exp(-(du * du) / 0.0016) * (1 - y / 0.12 * 0.4); r -= 0.022 * f * (k >= 2 ? 1 : 0.6); y += 0.0 ; if (k < 2) y += 0.006 * f; }
      const du2 = Math.min(Math.abs(u - 0.88), 1 - Math.abs(u - 0.88));
      if (k >= 15 && k <= 19) { const f = Math.exp(-(du2 * du2) / 0.0009); if (y > 0.55) { y -= 0.018 * f; r -= 0.012 * f; } }
      pos.push(-r * Math.sin(th), y, -r * Math.cos(th));
      uv.push(u, 1 - 0); // placeholder
      uv[uv.length - 1] = vOf(k);
    }
  }
  const row = SEG + 1;
  for (let k = 0; k < P.length - 1; k++) {
    for (let i = 0; i < SEG; i++) {
      const a = k * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // orientation check on a mid-wall outer vertex
  {
    const n = geo.attributes.normal, p = geo.attributes.position;
    const vi = 9 * row + 5;
    const dot = n.getX(vi) * p.getX(vi) + n.getZ(vi) * p.getZ(vi);
    if (dot < 0) { const ia = geo.index.array; for (let t = 0; t < ia.length; t += 3) { const s = ia[t + 1]; ia[t + 1] = ia[t + 2]; ia[t + 2] = s; } geo.computeVertexNormals(); }
  }
  // fix seam normals
  {
    const n = geo.attributes.normal;
    for (let k = 0; k < P.length; k++) {
      const a = k * row, b = a + SEG;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
  }

  // ---------- texture ----------
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const wrapDraw = (x, fn) => { fn(x); if (x < 140) fn(x + W); if (x > W - 140) fn(x - W); };
  const base = [128, 130, 128];
  // base steel: dull grey, darker low, paler on top
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#8d8f8c"); grad.addColorStop(0.5, "#7b7d7a"); grad.addColorStop(1, "#5d5e5b");
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // broad blotches
  for (let n = 0; n < 160; n++) {
    const x = rr(0, W), y = rr(0, H * VMAX), s = rr(30, 120);
    const l = rnd() < 0.5 ? 255 : 20;
    wrapDraw(x, (xx) => { const gr = g.createRadialGradient(xx, y, 0, xx, y, s); gr.addColorStop(0, `rgba(${l},${l},${l},0.07)`); gr.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = gr; g.fillRect(xx - s, y - s, s * 2, s * 2); });
  }
  // brushed horizontal streaks (spun steel)
  for (let n = 0; n < 900; n++) {
    const x = rr(0, W), y = rr(0, H * VMAX), len = rr(40, 220);
    const l = rnd() < 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${l},${l},${l},${rr(0.02, 0.06)})`;
    wrapDraw(x, (xx) => g.fillRect(xx, y, len, rr(1, 2)));
  }
  // fine grain
  for (let n = 0; n < 26000; n++) {
    const x = rr(0, W), y = rr(0, H), s = rr(1, 4);
    const l = rnd() < 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${l},${l},${l},${rr(0.04, 0.14)})`;
    g.fillRect(x, y, s, s);
  }
  // world-y to canvas-y on outer wall
  const pyOfY = (y) => {
    for (let k = 0; k < NOUT - 1; k++) {
      if (y >= P[k][1] && y <= P[k + 1][1] && P[k + 1][1] > P[k][1]) {
        const t = (y - P[k][1]) / (P[k + 1][1] - P[k][1]);
        return pyOfK(k) + (pyOfK(k + 1) - pyOfK(k)) * t;
      }
    }
    return pyOfK(NOUT - 1);
  };
  const pxPerM = W / (2 * Math.PI * 0.2);
  const yTop = pyOfY(0.59), yBot = pyOfY(0.0);
  const band = (y0, y1, fn) => { const a = pyOfY(y0), b = pyOfY(y1); fn(Math.min(a, b), Math.max(a, b)); };

  // grime: lower third, inside the ribs, under rims, in dish
  const grime = (ya, yb, a) => {
    const gr = g.createLinearGradient(0, ya, 0, yb);
    gr.addColorStop(0, "rgba(30,26,18,0)"); gr.addColorStop(1, `rgba(30,26,18,${a})`);
    g.fillStyle = gr; g.fillRect(0, Math.min(ya, yb), W, Math.abs(yb - ya));
  };
  grime(pyOfY(0.3), pyOfY(0.0), 0.45);
  for (const [y0, y1] of [[0.14, 0.2], [0.385, 0.445]]) {
    // ribs: dark grime in the valleys either side, bare bright steel on the crest
    band(y0 - 0.02, y0 + 0.02, (a, b) => { g.fillStyle = "rgba(25,20,12,0.28)"; g.fillRect(0, a, W, b - a); });
    band(y1 - 0.02, y1 + 0.02, (a, b) => { g.fillStyle = "rgba(25,20,12,0.32)"; g.fillRect(0, a, W, b - a); });
  }
  // grime dabs
  for (let n = 0; n < 700; n++) {
    const x = rr(0, W), yw = Math.pow(rnd(), 1.8) * 0.5, y = pyOfY(yw);
    g.fillStyle = `rgba(40,32,20,${rr(0.03, 0.12)})`;
    wrapDraw(x, (xx) => g.fillRect(xx, y, rr(4, 26), rr(2, 14)));
  }

  // stencilled print, front (u=0.5), between ribs: faded, chipped
  {
    const cx = 0.5 * W, cy = pyOfY(0.29);
    g.save();
    g.translate(cx, cy); g.scale(0.78, 0.78);
    g.fillStyle = "rgba(168,150,100,0.0)";
    g.font = "bold 62px Arial, Helvetica, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(176,160,112,0.78)";
    g.fillText("OLD QUARRY", 0, -34);
    g.font = "bold 40px Arial, Helvetica, sans-serif";
    g.fillStyle = "rgba(176,160,112,0.7)";
    g.fillText("BREWERY No.7", 0, 18);
    g.font = "bold 30px Arial, Helvetica, sans-serif";
    g.fillText("50 L", 0, 62);
    g.fillStyle = "rgba(176,160,112,0.7)"; g.fillRect(-170, -78, 340, 5); g.fillRect(-170, 84, 340, 5);
    g.restore();
    // chip the print away: dabs of base steel + grime over it
    for (let n = 0; n < 900; n++) {
      const x = cx + rr(-190, 190), y = cy + rr(-90, 95), s = rr(2, 9);
      g.fillStyle = rnd() < 0.6 ? `rgba(110,111,108,${rr(0.4, 0.9)})` : `rgba(60,50,35,${rr(0.2, 0.5)})`;
      g.fillRect(x, y, s, s * rr(0.5, 1.6));
    }
  }
  // two-digit stamped number on back
  g.save(); g.translate(0, pyOfY(0.29)); g.font = "bold 70px Arial"; g.fillStyle = "rgba(60,60,58,0.5)"; g.textAlign = "center"; g.fillText("0471", 8, 0); g.translate(W, 0); g.fillText("0471", 8, 0); g.restore();

  // rust patch
  const rust = (cx, cy, w, h, n, strong) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd() + rnd() + rnd() - 1.5) * w, y = cy + (rnd() + rnd() + rnd() - 1.5) * h;
      const s = rr(1.5, 7);
      const t = rnd();
      const col = t < 0.55 ? "68,38,20" : t < 0.92 ? "96,54,28" : "165,92,40";
      g.fillStyle = `rgba(${col},${rr(0.1, strong * 0.8)})`;
      wrapDraw(x, (xx) => { g.beginPath(); g.ellipse(xx, y, s * 0.7, s * rr(0.35, 0.8), 0, 0, 7); g.fill(); });
    }
  };
  const streak = (x, y0, len, wd, a) => {
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, `rgba(95,48,20,${a})`); gr.addColorStop(0.6, `rgba(85,45,22,${a * 0.5})`); gr.addColorStop(1, "rgba(80,45,25,0)");
    g.fillStyle = gr;
    wrapDraw(x, (xx) => g.fillRect(xx, y0, wd, len));
  };
  // foot: mostly rust, heavy on the bottom edge and at the dent
  band(0.0, 0.05, (a, b) => { rust(300, (a + b) / 2, 1000, (b - a) * 0.6, 3000, 0.5); rust(0.58 * W, (a + b) / 2, 110, (b - a) * 0.5, 800, 0.6); });
  band(0.0, 0.012, (a, b) => { g.fillStyle = "rgba(70,38,18,0.7)"; g.fillRect(0, a, W, b - a); rust(W / 2, (a + b) / 2, W, b - a, 1500, 0.7); });
  // top rim: rust band
  band(0.57, 0.59, (a, b) => { g.fillStyle = "rgba(76,42,20,0.45)"; g.fillRect(0, a - 2, W, b - a + 4); rust(W / 2, (a + b) / 2, W, b - a, 2200, 0.6); });
  // rib crests: worn to bare steel in broken bands, rust at edges
  for (const [y0, y1] of [[0.152, 0.192], [0.397, 0.436]]) {
    band(y0, y1, (a, b) => {
      for (let n = 0; n < 1500; n++) { const x = rr(0, W), y = rr(a, b); g.fillStyle = `rgba(${rnd() < 0.7 ? "176,178,174" : "60,58,54"},${rr(0.15, 0.5)})`; g.fillRect(x, y, rr(3, 22), rr(1, 4)); }
      rust(W / 2, a, W, 10, 900, 0.5); rust(W / 2, b, W, 10, 900, 0.5);
    });
  }
  // skirt joins (seams): rust
  for (const y of [0.088, 0.1, 0.5, 0.503]) band(y - 0.004, y + 0.004, (a, b) => rust(W / 2, (a + b) / 2, W, (b - a), 900, 0.5));
  // runs streaking down from every rim, rib, seam
  for (const [yw, n, ln] of [[0.585, 70, 140], [0.5, 30, 70], [0.44, 40, 90], [0.4, 28, 60], [0.195, 36, 80], [0.15, 26, 60], [0.09, 34, 50]]) {
    for (let i = 0; i < n; i++) {
      const y0 = pyOfY(yw);
      streak(rr(0, W), y0, rr(20, ln * (rnd() < 0.15 ? 2.2 : 1)) , rr(1.5, 5), rr(0.25, 0.6));
    }
  }
  // scratches, low and on the dragged side (u 0.3..0.8)
  for (let n = 0; n < 220; n++) {
    const low = rnd() < 0.75;
    const yw = low ? rr(0.01, 0.3) : rr(0.2, 0.58);
    const x = (rnd() < 0.8 ? rr(0.3, 0.8) : rr(0, 1)) * W, y = pyOfY(yw);
    const a = rr(-0.35, 0.35), len = rr(8, 60);
    g.strokeStyle = rnd() < 0.55 ? `rgba(30,28,25,${rr(0.2, 0.55)})` : `rgba(215,215,210,${rr(0.2, 0.5)})`;
    g.lineWidth = rr(0.7, 1.8);
    wrapDraw(x, (xx) => { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); });
  }
  // dent: darker, scraped bare
  band(0.0, 0.09, (a, b) => {
    for (let n = 0; n < 300; n++) { const x = 0.58 * W + rr(-70, 70), y = rr(a, b); g.fillStyle = `rgba(${rnd() < 0.5 ? "190,190,186" : "40,36,32"},${rr(0.15, 0.5)})`; g.fillRect(x, y, rr(3, 16), rr(1, 3)); }
  });

  // inside of the top skirt (k 17..19) : darker, grimier
  const yIn0 = pyOfK(NOUT), yIn1 = pyOfK(P.length - 1);
  g.fillStyle = "rgba(20,17,12,0.55)"; g.fillRect(0, yIn0 - 1, W, yIn1 - yIn0 + 6);
  for (let n = 0; n < 5000; n++) { const x = rr(0, W), y = rr(yIn0, yIn1); g.fillStyle = `rgba(${rnd() < 0.5 ? "120,100,70" : "0,0,0"},${rr(0.05, 0.2)})`; g.fillRect(x, y, rr(1, 4), rr(1, 3)); }
  // dish: rust ring at the corner, grime pooled low, sticky stains from the valve
  {
    const yd0 = pyOfK(20), yd1 = pyOfK(23);
    rust(W / 2, pyOfK(20), W, 12, 1500, 0.6);
    rust(W / 2, pyOfK(19), W, 8, 900, 0.6);
    // sticky amber stain around valve and runs out across dish toward the front (u 0.5) and over the skirt
    for (let n = 0; n < 1400; n++) {
      const x = 0.5 * W + (rnd() + rnd() - 1) * 220, y = rr(yd0, yd1);
      g.fillStyle = `rgba(${rnd() < 0.5 ? "92,60,22" : "60,38,14"},${rr(0.08, 0.3)})`;
      g.fillRect(x, y, rr(2, 10), rr(2, 10));
    }
    for (let n = 0; n < 12; n++) {
      const x = 0.5 * W + rr(-90, 90), y0 = yd1, ln = rr(30, 160);
      const gr = g.createLinearGradient(0, y0, 0, y0 - ln);
      gr.addColorStop(0, "rgba(70,44,16,0.6)"); gr.addColorStop(1, "rgba(70,44,16,0)");
      g.fillStyle = gr; g.fillRect(x, y0 - ln, rr(3, 9), ln);
    }
    // sticky stain over the front of the outer top skirt and rib
    for (let n = 0; n < 14; n++) {
      const x = 0.5 * W + rr(-100, 100), y0 = pyOfY(0.585), ln = rr(60, 230);
      const gr = g.createLinearGradient(0, y0, 0, y0 + ln);
      gr.addColorStop(0, "rgba(72,46,16,0.65)"); gr.addColorStop(1, "rgba(72,46,16,0)");
      g.fillStyle = gr; g.fillRect(x, y0, rr(3, 10), ln);
    }
  }
  // hand holes: punched out of both the outer and inner skirt, same u
  const holeU = [0.25, 0.75];
  const hw = 0.085 * pxPerM, hy0 = 0.526, hy1 = 0.568;
  for (const hu of holeU) {
    const x0 = hu * W;
    const ya = pyOfY(hy1), yb = pyOfY(hy0);
    // worn bare rim around the hole on the outside first
    g.fillStyle = "rgba(182,184,180,0.55)";
    g.beginPath(); g.ellipse(x0, (ya + yb) / 2, hw / 2 + 6, (yb - ya) / 2 + 6, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(90,50,24,0.5)";
    for (let n = 0; n < 160; n++) { const t = rr(0, 6.28); g.fillRect(x0 + Math.cos(t) * (hw / 2 + rr(2, 10)), (ya + yb) / 2 + Math.sin(t) * ((yb - ya) / 2 + rr(2, 10)), rr(2, 6), rr(2, 5)); }
    // inner skirt wall hole at the same u: inner is mirrored? inner uses same u, v from pyOfK
    const iya = pyOfK(NOUT + 0), iyb = pyOfK(NOUT + 1);
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.beginPath(); g.ellipse(x0, (ya + yb) / 2, hw / 2, (yb - ya) / 2, 0, 0, 7); g.fill();
    const iy = pyOfK(NOUT) + (pyOfK(NOUT + 1) - pyOfK(NOUT)) * 0.5 * 0; // inner wall spans k17..18 = y 0.59..0.53
    const iyTop = pyOfK(NOUT), iyBot = pyOfK(NOUT + 1);
    const i1 = iyTop + (iyBot - iyTop) * ((0.59 - hy1) / 0.06), i2 = iyTop + (iyBot - iyTop) * ((0.59 - hy0) / 0.06);
    const iA = Math.min(i1, i2), iB = Math.max(i1, i2);
    g.beginPath(); g.ellipse(x0, (iA + iB) / 2, hw / 2, (iB - iA) / 2, 0, 0, 7); g.fill();
    g.globalCompositeOperation = "source-over";
  }
  // valve patch (dull brass/steel, grimy), reserved at v 0.95..1.0 -> canvas y 0..51
  g.fillStyle = "#5f5e56"; g.fillRect(0, 0, W, 52);
  for (let n = 0; n < 1500; n++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "20,16,10" : "190,180,140"},${rr(0.05, 0.25)})`; g.fillRect(rr(0, W), rr(0, 52), rr(1, 4), rr(1, 3)); }
  rust(W / 2, 26, W, 14, 900, 0.5);
  // make the reserved patch fully opaque
  g.globalCompositeOperation = "destination-over"; g.fillStyle = "#5f5e56"; g.fillRect(0, 0, W, 52); g.globalCompositeOperation = "source-over";
  // everything except the holes must be opaque: put solid behind all (holes were cleared after, so only re-fill NOT holes)
  // (handled by painting the base opaque first; holes are cut last)

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.45, side: THREE.DoubleSide, alphaTest: 0.5 });

  const body = new THREE.Mesh(geo, mat);
  group.add(body);

  // base disc under the foot
  {
    const gg = new THREE.CircleGeometry(0.17, SEG);
    gg.rotateX(Math.PI / 2);
    gg.translate(0, 0.03, 0);
    const u = gg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5, 0.975);
    group.add(new THREE.Mesh(gg, mat));
  }

  // valve: boss, neck, ring, broken stub (coupler gone)
  const patch = (gg) => { const u = gg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.35 + 0.3 * ((i * 37) % 11) / 11, 0.975); return gg; };
  const cyl = (r0, r1, h, y, sides = 10) => { const gg = new THREE.CylinderGeometry(r1, r0, h, sides, 1); gg.translate(0, y + h / 2, 0); return patch(gg); };
  const boss = cyl(0.058, 0.05, 0.03, 0.478, 12);
  const ring = cyl(0.04, 0.04, 0.012, 0.506, 10);
  const neck = cyl(0.026, 0.024, 0.04, 0.518, 8);
  const stub = cyl(0.03, 0.03, 0.022, 0.558, 8);
  // snapped top: tilt the top verts
  {
    const p = stub.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.57) p.setY(i, p.getY(i) + 0.008 * (p.getX(i) / 0.03));
    stub.computeVertexNormals();
  }
  for (const gg of [boss, ring, neck, stub]) group.add(new THREE.Mesh(gg, mat));
  // inner spear pin visible in the snapped valve
  const pin = cyl(0.008, 0.008, 0.03, 0.57, 6); group.add(new THREE.Mesh(pin, mat));

  return group;
}
