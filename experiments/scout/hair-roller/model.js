import * as THREE from "three";

// A crushed, filthy mesh hair roller lying on its side, with its pin and
// a few strands of old hair. Axis along X, front faces +Z, origin on the ground.

const W = 512;
const PHASE = Math.PI + Math.PI / 12; // puts a flat facet on the ground, seam at the back

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function makeTexture() {
  const cv = typeof document !== "undefined"
    ? Object.assign(document.createElement("canvas"), { width: W, height: W })
    : new OffscreenCanvas(W, W);
  const g = cv.getContext("2d");
  const R = rng(11);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const blob = (x, y, rx, ry, c, a) => {
    for (const dx of [-W, 0, W]) {
      g.save();
      g.translate(x + dx, y);
      g.scale(rx, ry);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, rgba(c, a));
      gr.addColorStop(1, rgba(c, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, 1, 0, 7);
      g.fill();
      g.restore();
    }
  };
  const region = (y0, y1, fn) => {
    g.save();
    g.beginPath();
    g.rect(0, y0, W, y1 - y0);
    g.clip();
    fn();
    g.restore();
  };
  const line = (pts, c, a, w) => {
    g.strokeStyle = rgba(c, a);
    g.lineWidth = w;
    g.lineJoin = "round";
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
  };
  const streaks = (y0, y1, n, c, a, wmin, wmax, lmin, lmax) => {
    for (let k = 0; k < n; k++) {
      const x = R() * W, y = y0 + R() * (y1 - y0), l = lmin + R() * (lmax - lmin);
      line([[x, y], [x + (R() - 0.5) * 6, y + l]], c, a * (0.5 + R() * 0.5), wmin + R() * (wmax - wmin));
    }
  };

  // ---------- shell: y 0..256, faded pink mesh with holes ----------
  const holes = (cb) => {
    for (let j = 0; j < 6; j++) {
      const y = (j + 0.5) * (256 / 6);
      for (let i = 0; i < 13; i++) {
        const x = ((i + (j % 2 ? 0 : 0.5)) / 12) * W;
        for (const dx of [-W, 0, W]) cb(x + dx, y);
      }
    }
  };
  const torn = [[198, 112], [212, 92], [232, 98], [250, 86], [272, 104], [266, 128], [279, 150],
    [256, 167], [238, 155], [218, 169], [200, 148], [206, 130]];
  region(0, 256, () => {
    g.fillStyle = "#a96f78";
    g.fillRect(0, 0, W, 256);
    for (let k = 0; k < 50; k++) {
      blob(R() * W, R() * 256, 18 + R() * 50, 10 + R() * 30,
        R() < 0.5 ? [206, 160, 156] : [110, 70, 76], 0.3);
    }
    // sun-bleached chalky band on top (u around 0.7)
    blob(0.72 * W, 128, 60, 150, [214, 180, 170], 0.2);
    blob(0.72 * W, 128, 80, 190, [70, 52, 40], 0.4);
    // dark rims round the holes (depth)
    g.fillStyle = "rgba(66,36,44,0.75)";
    holes((x, y) => { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); });
    g.save();
    g.beginPath(); torn.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.lineWidth = 12; g.lineJoin = "round"; g.strokeStyle = "rgba(66,36,44,0.75)"; g.stroke();
    g.restore();
    // cut the holes
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    holes((x, y) => { g.beginPath(); g.arc(x, y, 14.5, 0, 7); g.fill(); });
    g.beginPath(); torn.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
    g.globalCompositeOperation = "source-atop";
    // grime: heavy on the underside (u 0.21), streaky elsewhere
    blob(0.208 * W, 128, 110, 190, [58, 42, 34], 0.75);
    blob(0.208 * W, 128, 55, 150, [34, 26, 22], 0.5);
    for (let k = 0; k < 40; k++) blob(R() * W, R() * 256, 14 + R() * 40, 14 + R() * 32, [84, 60, 40], 0.55);
    // darker grime caught on the webs between holes
    for (let k = 0; k < 18; k++) blob(R() * W, R() * 256, 10 + R() * 20, 10 + R() * 20, [44, 34, 28], 0.4);
    // rust-water stains running along the length
    for (let k = 0; k < 7; k++) {
      const x = R() * W, y = R() * 120;
      blob(x, y + 60, 8 + R() * 8, 60 + R() * 60, [150, 80, 34], 0.6);
    }
    streaks(0, 256, 40, [70, 50, 40], 0.25, 2, 7, 40, 160);
    // mould spots clustered near the underside
    for (let k = 0; k < 40; k++) {
      const x = 0.208 * W + (R() - 0.5) * 190;
      blob(x, R() * 256, 3 + R() * 7, 3 + R() * 7, [30, 38, 30], 0.55);
    }
    // scratches and scuffs
    for (let k = 0; k < 40; k++) {
      const x = R() * W, y = R() * 256, a = R() * 3.14, l = 6 + R() * 22;
      line([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], [236, 206, 202], 0.35, 1);
    }
    // overall dusty film
    g.fillStyle = "rgba(88,70,54,0.42)";
    g.fillRect(0, 0, W, 256);
    g.globalCompositeOperation = "source-over";
  });

  // ---------- rim: y 256..320, darker mauve plastic ----------
  region(256, 320, () => {
    g.fillStyle = "#8a5a63";
    g.fillRect(0, 256, W, 64);
    for (let k = 0; k < 30; k++) {
      blob(R() * W, 256 + R() * 64, 15 + R() * 40, 8 + R() * 14,
        R() < 0.5 ? [196, 142, 146] : [90, 54, 62], 0.3);
    }
    // moulded ribs
    for (let i = 0; i < 12; i++) {
      line([[i * (W / 12), 256], [i * (W / 12), 320]], [60, 34, 42], 0.35, 2);
    }
    // grime and underside dirt
    blob(0.208 * W, 288, 100, 60, [48, 34, 28], 0.65);
    for (let k = 0; k < 14; k++) blob(R() * W, 256 + R() * 64, 10 + R() * 30, 8 + R() * 16, [92, 66, 44], 0.35);
    streaks(256, 320, 24, [56, 40, 32], 0.3, 1.5, 4, 10, 40);
    // cracks running from the broken edge
    line([[213, 306], [208, 296], [214, 288], [207, 278], [212, 268], [210, 258]], [32, 20, 24], 0.9, 1.6);
    line([[299, 306], [304, 298], [298, 290], [305, 280], [301, 270]], [32, 20, 24], 0.9, 1.6);
    line([[180, 308], [186, 296], [182, 286]], [32, 20, 24], 0.7, 1.2);
    // white stress marks and chips
    for (let k = 0; k < 14; k++) {
      const x = R() * W, y = 258 + R() * 56;
      line([[x, y], [x + 8 * (R() - 0.5), y + 10 * (R() - 0.5)]], [230, 200, 196], 0.45, 1.2);
    }
    for (let k = 0; k < 20; k++) blob(R() * W, 256 + R() * 64, 2 + R() * 4, 2 + R() * 4, [26, 30, 24], 0.5);
    g.fillStyle = "rgba(80,62,48,0.38)";
    g.fillRect(0, 256, W, 64);
  });

  // ---------- pin: y 320..384, dirty cream plastic ----------
  region(320, 384, () => {
    g.fillStyle = "#b3a27c";
    g.fillRect(0, 320, W, 64);
    for (let k = 0; k < 24; k++) blob(R() * W, 320 + R() * 64, 20 + R() * 40, 8 + R() * 20, R() < 0.5 ? [232, 220, 190] : [120, 96, 66], 0.35);
    blob(100, 352, 120, 40, [70, 52, 36], 0.6);
    g.fillStyle = "rgba(70,54,40,0.45)"; g.fillRect(0, 320, W, 64);
    streaks(320, 384, 30, [86, 60, 40], 0.4, 1, 4, 8, 40);
    for (let k = 0; k < 16; k++) blob(R() * W, 320 + R() * 64, 3 + R() * 6, 3 + R() * 5, [150, 84, 38], 0.45);
  });

  // ---------- hair: y 384..448, vertical bands of strand colours ----------
  region(384, 448, () => {
    const tones = ["#4a3a30", "#5a4636", "#3a2e28", "#7b6a58", "#8a8680", "#4a3a30", "#63503f", "#352a24"];
    tones.forEach((t, i) => { g.fillStyle = t; g.fillRect(i * 64, 384, 64, 64); });
    streaks(384, 448, 60, [20, 16, 14], 0.35, 1, 2, 10, 50);
    for (let i = 0; i < 8; i++) blob(i * 64 + 32, 416, 40, 30, [70, 62, 54], 0.3); // grime
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const vv = (y) => 1 - y / W; // canvas y -> uv v

// ring-based tube along X (rings: {x, r, v}); skip(band, seg) drops quads
function tube(rings, segs, skip, deform) {
  const pos = [], uv = [], idx = [];
  for (const rg of rings) {
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2 + PHASE;
      pos.push(rg.x, rg.r * Math.sin(a), rg.r * Math.cos(a));
      uv.push(i / segs, rg.v);
    }
  }
  const n = segs + 1;
  for (let b = 0; b < rings.length - 1; b++) {
    for (let i = 0; i < segs; i++) {
      if (skip && skip(b, i)) continue;
      const A = b * n + i, B = A + 1, C = A + n, D = C + 1;
      idx.push(A, C, B, B, C, D);
    }
  }
  if (deform) {
    for (let k = 0; k < pos.length; k += 3) {
      const p = deform(pos[k], pos[k + 1], pos[k + 2]);
      pos[k] = p[0]; pos[k + 1] = p[1]; pos[k + 2] = p[2];
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function remap(geo, y0, y1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, vv(y0 + uv.getY(i) * (y1 - y0)));
}

function ribbon(points, w, u, v0, v1) {
  const pos = [], uv = [], idx = [];
  points.forEach((p, i) => {
    const q = points[Math.min(i + 1, points.length - 1)], o = points[Math.max(i - 1, 0)];
    let tx = q[0] - o[0], tz = q[2] - o[2];
    const l = Math.hypot(tx, tz) || 1;
    tx /= l; tz /= l;
    const sx = -tz * w / 2, sz = tx * w / 2;
    pos.push(p[0] - sx, p[1], p[2] - sz, p[0] + sx, p[1], p[2] + sz);
    const v = v0 + (v1 - v0) * (i / (points.length - 1));
    uv.push(u, v, u + 0.002, v);
    if (i < points.length - 1) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.5, roughness: 0.78, metalness: 0, side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  group.name = "hair-roller";

  // ---- the roller body, crushed at the +X end ----
  const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const deform = (x, y, z) => {
    const s = smooth(x / 0.036);
    return [x, y * (1 - 0.27 * s), z * (1 + 0.13 * s)];
  };
  const Rs = 0.018, Rr = 0.0196, Ri = 0.0155;
  const roller = new THREE.Group();
  const geos = [];
  // shell (two bands so the crush bends it)
  geos.push(tube([
    { x: -0.027, r: Rs, v: vv(0) },
    { x: 0, r: Rs, v: vv(128) },
    { x: 0.027, r: Rs, v: vv(256) },
  ], 12, null, deform));
  for (const sgn of [-1, 1]) {
    const bite = sgn > 0 ? (b, i) => i === 5 || i === 6 : null;
    // rim wall: tapered step then straight band
    geos.push(tube([
      { x: sgn * 0.027, r: Rs, v: vv(262) },
      { x: sgn * 0.0287, r: Rr, v: vv(276) },
      { x: sgn * 0.0355, r: Rr, v: vv(312) },
    ], 12, sgn > 0 ? (b, i) => b === 1 && (i === 4 || i === 5 || i === 6) : null, deform));
    // end ring
    geos.push(tube([
      { x: sgn * 0.0355, r: Rr, v: vv(264) },
      { x: sgn * 0.0355, r: Ri, v: vv(312) },
    ], 12, bite, deform));
  }
  let minY = Infinity;
  for (const geo of geos) {
    geo.computeBoundingBox();
    minY = Math.min(minY, geo.boundingBox.min.y);
    const m = new THREE.Mesh(geo, mat);
    roller.add(m);
  }
  roller.position.y = -minY;
  roller.name = "roller";
  group.add(roller);

  // ---- the pin ----
  const pinIn = new THREE.Group();
  const rod = new THREE.CylinderGeometry(0.0016, 0.0027, 0.07, 6, 1, false);
  rod.rotateZ(Math.PI / 2);
  remap(rod, 322, 382);
  const head = new THREE.CylinderGeometry(0.0055, 0.0055, 0.0035, 8, 1, false);
  head.rotateZ(Math.PI / 2);
  head.translate(0.0367, 0, 0);
  remap(head, 322, 382);
  pinIn.add(new THREE.Mesh(rod, mat), new THREE.Mesh(head, mat));
  pinIn.rotation.z = 0.05;
  const pin = new THREE.Group();
  pin.add(pinIn);
  pin.rotation.y = 0.42;
  pin.position.set(0.012, 0, 0.058);
  pin.updateMatrixWorld(true);
  const pb = new THREE.Box3().setFromObject(pin);
  pin.position.y = -pb.min.y;
  pin.name = "pin";
  group.add(pin);

  // ---- old hair strands trailing from the open end ----
  const hv0 = vv(386), hv1 = vv(446);
  const strands = [
    { u: 0.05, w: 0.0042, pts: [[-0.034, 0.006, 0.002], [-0.046, 0.003, 0.008], [-0.058, 0.0016, 0.004], [-0.072, 0.0012, 0.014]] },
    { u: 0.19, w: 0.0036, pts: [[-0.034, 0.005, -0.004], [-0.044, 0.0025, -0.012], [-0.056, 0.0014, -0.012], [-0.068, 0.001, -0.026]] },
    { u: 0.45, w: 0.0034, pts: [[-0.034, 0.007, 0.006], [-0.048, 0.0028, 0.018], [-0.058, 0.0014, 0.03], [-0.060, 0.001, 0.046]] },
    { u: 0.56, w: 0.0030, pts: [[-0.034, 0.004, 0.000], [-0.05, 0.0014, -0.002], [-0.064, 0.001, -0.004], [-0.078, 0.0009, 0.004]] },
  ];
  for (const s of strands) {
    const m = new THREE.Mesh(ribbon(s.pts, s.w, s.u, hv0, hv1), mat);
    m.name = "hair";
    group.add(m);
  }

  return group;
}
