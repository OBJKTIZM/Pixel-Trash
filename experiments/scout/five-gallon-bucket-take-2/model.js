import * as THREE from "three";

// Five-gallon bucket, lid on, one tab snapped off, wire handle lying down, grey paint run.
const SEG = 14;
const W = 1024, H = 1024;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// profile points (radius, height), outside going up from the middle of the base
const BODY = [
  [0, 0.004], [0.108, 0.0], [0.115, 0.006], [0.118, 0.020], [0.121, 0.025],
  [0.1385, 0.280],
  [0.1395, 0.283], [0.1445, 0.291], [0.1445, 0.298], [0.1385, 0.304],
  [0.1385, 0.308], [0.1445, 0.316], [0.1445, 0.322], [0.1400, 0.328],
  [0.1400, 0.331], [0.1485, 0.336], [0.1485, 0.352], [0.1440, 0.357],
];
const LID = [
  [0.1525, 0.329], [0.1525, 0.360], [0.1485, 0.366], [0.1380, 0.366],
  [0.1330, 0.358], [0.1200, 0.358], [0.1130, 0.368], [0.1080, 0.370], [0, 0.370],
];

function arc(P) {
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return L;
}
const BL = arc(BODY), LL = arc(LID);
// body occupies canvas rows 0..512 (v 0.5..1), lid rows 512..768 (v 0.25..0.5)
const bodyV = (i) => 0.5 + 0.5 * (BL[i] / BL[BL.length - 1]);
const lidV = (i) => 0.5 - 0.25 * (LL[i] / LL[LL.length - 1]);
function canvasYforHeight(h) { // body height -> canvas row
  for (let i = 1; i < BODY.length; i++) {
    if (h <= BODY[i][1] || i === BODY.length - 1) {
      const t = (h - BODY[i - 1][1]) / (BODY[i][1] - BODY[i - 1][1] || 1);
      const a = BL[i - 1] + t * (BL[i] - BL[i - 1]);
      return 512 * (1 - a / BL[BL.length - 1]);
    }
  }
}

function lathe(P, vf) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [r0, y0] = P[i], [r1, y1] = P[i + 1];
    const dr = r1 - r0, dy = y1 - y0, len = Math.hypot(dr, dy);
    if (len < 1e-6) continue;
    const nr = dy / len, ny = -dr / len;
    const base = pos.length / 3;
    for (let j = 0; j <= SEG; j++) {
      const th = (j / SEG - 0.5) * Math.PI * 2, s = Math.sin(th), c = Math.cos(th);
      pos.push(r0 * s, y0, r0 * c, r1 * s, y1, r1 * c);
      nor.push(nr * s, ny, nr * c, nr * s, ny, nr * c);
      uv.push(j / SEG, vf(i), j / SEG, vf(i + 1));
    }
    for (let j = 0; j < SEG; j++) {
      const a = base + j * 2, b = base + (j + 1) * 2, c = a + 1, d = b + 1;
      if (r0 > 0) idx.push(a, b, d);
      if (r1 > 0) idx.push(a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const R = rng(7);
  const blotch = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, col.replace("A", a)); gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  // base: white gone yellow
  g.fillStyle = "#d8d2b8"; g.fillRect(0, 0, W, H);
  // body strip (rows 0..512)
  let gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#e0dcc6"); gr.addColorStop(0.5, "#d9d3b6"); gr.addColorStop(1, "#bdb598");
  g.fillStyle = gr; g.fillRect(0, 0, W, 512);
  // sun-bleached side, dirtier on the back
  for (let i = 0; i < 40; i++) blotch(R() * W, R() * 512, 30 + R() * 90, "rgba(120,100,60,A)", (0.05 + R() * 0.07).toFixed(3));
  for (let i = 0; i < 25; i++) blotch(R() * W, R() * 512, 30 + R() * 70, "rgba(240,238,225,A)", (0.08 + R() * 0.1).toFixed(3));
  // grime in the ring grooves and under the rim
  for (const h of [0.304, 0.328, 0.2845]) {
    const y = canvasYforHeight(h);
    gr = g.createLinearGradient(0, y - 14, 0, y + 14);
    gr.addColorStop(0, "rgba(70,60,40,0)"); gr.addColorStop(0.5, "rgba(70,60,40,0.42)"); gr.addColorStop(1, "rgba(70,60,40,0)");
    g.fillStyle = gr; g.fillRect(0, y - 14, W, 28);
  }
  // ring highlights (worn lighter on the raised bands)
  for (const h of [0.294, 0.319, 0.344]) {
    const y = canvasYforHeight(h);
    g.fillStyle = "rgba(255,252,235,0.16)"; g.fillRect(0, y - 6, W, 12);
  }
  // vertical grime streaks
  for (let i = 0; i < 70; i++) {
    const x = R() * W, y = R() * 300, w = 3 + R() * 10, l = 40 + R() * 160;
    gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(90,78,50,0.0)"); gr.addColorStop(0.3, "rgba(90,78,50,0.14)"); gr.addColorStop(1, "rgba(90,78,50,0)");
    g.fillStyle = gr; g.fillRect(x, y, w, l);
  }
  // dirt along the foot
  const fy = canvasYforHeight(0.03);
  gr = g.createLinearGradient(0, fy - 70, 0, 512);
  gr.addColorStop(0, "rgba(60,50,35,0)"); gr.addColorStop(1, "rgba(60,50,35,0.55)");
  g.fillStyle = gr; g.fillRect(0, fy - 70, W, 512 - fy + 70);
  // scuffs
  for (let i = 0; i < 90; i++) {
    const x = R() * W, y = 150 + R() * 360;
    g.strokeStyle = R() < 0.5 ? "rgba(110,110,105,0.28)" : "rgba(250,248,235,0.3)";
    g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 30, y + (R() - 0.5) * 8); g.stroke();
  }
  // faded printed panel on the front (u = 0.5): invented name, blue gone grey
  const cx = 512, py = canvasYforHeight(0.20);
  g.save();
  g.translate(cx, py);
  g.fillStyle = "rgba(70,100,150,0.5)";
  g.beginPath(); g.arc(-105, 8, 26, 0, 7); g.fill();
  g.fillStyle = "rgba(225,220,200,0.85)";
  g.beginPath(); g.moveTo(-105, -12); g.lineTo(-92, 14); g.lineTo(-118, 14); g.closePath(); g.fill();
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillStyle = "rgba(60,90,140,0.52)";
  g.font = "bold 42px Arial, Helvetica, sans-serif"; g.fillText("NORDVALE", -68, -2);
  g.fillStyle = "rgba(60,90,140,0.42)";
  g.font = "bold 17px Arial, Helvetica, sans-serif"; g.fillText("PAIL CO.  ·  5 GAL  ·  18.9 L", -68, 33);
  g.restore();
  // erase some print (wear)
  for (let i = 0; i < 40; i++) blotch(cx - 140 + R() * 280, py - 25 + R() * 70, 8 + R() * 18, "rgba(216,210,186,A)", (0.35 + R() * 0.3).toFixed(2));

  // dried grey paint run down the right side (u 0.58..0.70)
  const rim = canvasYforHeight(0.30);
  const paint = (x, y, w, h, a) => { g.fillStyle = `rgba(112,116,114,${a})`; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); };
  for (let i = 0; i < 28; i++) paint(640 + R() * 80, rim - 2 + R() * 18, 10 + R() * 16, 6 + R() * 8, 0.8);
  const drips = [[645, 200, 6], [664, 290, 8], [684, 160, 5], [700, 235, 6]];
  for (const [x, len, w] of drips) {
    const y0 = rim + 10;
    g.fillStyle = "rgba(112,116,114,0.88)";
    g.beginPath(); g.moveTo(x - w, y0);
    for (let t = 0; t <= 1; t += 0.1) g.lineTo(x - w * (1 - 0.35 * t) + Math.sin(t * 9 + x) * 1.2, y0 + (len - 10) * t * 0.55 + (len * 0.0));
    g.lineTo(x - w * 0.55, rim + len * 0.8); g.lineTo(x, rim + len + 4);
    g.lineTo(x + w * 0.55, rim + len * 0.8);
    for (let t = 1; t >= 0; t -= 0.1) g.lineTo(x + w * (1 - 0.35 * t) + Math.sin(t * 7 + x) * 1.2, y0 + (len - 10) * t * 0.55);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(112,116,114,0.9)"; g.beginPath(); g.ellipse(x, rim + len + 2, w * 0.7, w * 0.9, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(190,194,192,0.35)"; g.fillRect(x - w * 0.5, y0, w * 0.25, len * 0.7);
  }
  for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(100,104,102,0.7)"; g.beginPath(); g.arc(620 + R() * 120, rim + 30 + R() * 60, 1 + R() * 3, 0, 7); g.fill(); }
  // paint over the whole spot is flat; add a little crazing / dusty grime on it
  for (let i = 0; i < 20; i++) blotch(640 + R() * 80, rim + R() * 160, 12 + R() * 14, "rgba(70,64,48,A)", 0.12);

  // lid strip (rows 512..768): radial from skirt bottom (top row) to centre (bottom row)
  gr = g.createLinearGradient(0, 512, 0, 768);
  gr.addColorStop(0, "#ccc5a8"); gr.addColorStop(0.4, "#e2ddc6"); gr.addColorStop(1, "#d7d1b6");
  g.fillStyle = gr; g.fillRect(0, 512, W, 256);
  for (let i = 0; i < 40; i++) blotch(R() * W, 512 + R() * 256, 20 + R() * 50, R() < 0.5 ? "rgba(110,95,60,A)" : "rgba(245,242,228,A)", (0.07 + R() * 0.08).toFixed(3));
  // grime in the lid's channel and round the skirt
  g.fillStyle = "rgba(70,60,40,0.3)"; g.fillRect(0, 512 + 108, W, 22);
  gr = g.createLinearGradient(0, 512, 0, 560);
  gr.addColorStop(0, "rgba(60,50,35,0.5)"); gr.addColorStop(1, "rgba(60,50,35,0)");
  g.fillStyle = gr; g.fillRect(0, 512, W, 48);
  // spatter of grey paint on the lid, same side
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(112,116,114,0.75)"; g.beginPath(); g.ellipse(650 + R() * 100, 512 + 80 + R() * 110, 2 + R() * 5, 2 + R() * 4, 0, 0, 7); g.fill(); }
  // scuffs on the lid
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = "rgba(90,85,70,0.25)"; g.lineWidth = 1 + R() * 2;
    const x = R() * W, y = 512 + 60 + R() * 190; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + R() * 25, y + (R() - 0.5) * 6); g.stroke();
  }
  // moulded lid ring print on the central panel, faint
  g.fillStyle = "rgba(60,90,140,0.25)"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText("NORDVALE", 512, 512 + 228);

  // plain plastic patch for tabs and lugs (rows 768..1024)
  g.fillStyle = "#cfc8aa"; g.fillRect(0, 768, W, 256);
  for (let i = 0; i < 30; i++) blotch(R() * W, 768 + R() * 256, 20 + R() * 40, "rgba(90,78,50,A)", 0.1);

  // film grain over everything
  const id = g.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (R() - 0.5) * 12; d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(id, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function setUV(geo, u, v) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = u; a[i * 2 + 1] = v; }
  geo.setAttribute("uv", new THREE.BufferAttribute(a, 2));
}

function wallR(y) {
  if (y >= 0.28) return 0.1445;
  return 0.121 + (0.1385 - 0.121) * (Math.max(y, 0.025) - 0.025) / 0.255;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "five-gallon bucket";
  const tex = paintTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.0 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x8e9294, roughness: 0.45, metalness: 0.8 });

  const body = new THREE.Mesh(lathe(BODY, bodyV), mat); body.name = "body"; group.add(body);
  const lid = new THREE.Mesh(lathe(LID, lidV), mat); lid.name = "lid"; group.add(lid);

  // tear tabs round the lid edge; one snapped off, leaving a stub
  const tabs = [];
  const nTabs = 6, missing = 1;
  for (let k = 0; k < nTabs; k++) {
    const th = (k / nTabs) * Math.PI * 2 + 0.2;
    const stub = k === missing;
    const len = stub ? 0.003 : 0.016, w = stub ? 0.010 : 0.030;
    const geo = new THREE.BoxGeometry(w, 0.004, len);
    setUV(geo, 0.5, 0.12);
    const m = new THREE.Mesh(geo, mat);
    const r = 0.1525 + len / 2 - 0.002;
    m.position.set(r * Math.sin(th), stub ? 0.340 : 0.345, r * Math.cos(th));
    m.rotation.y = th;
    m.name = stub ? "tab stub" : "tear tab";
    group.add(m);
  }
  // lugs the handle hooks into
  for (const sgn of [-1, 1]) {
    const geo = new THREE.BoxGeometry(0.018, 0.024, 0.024);
    setUV(geo, 0.5, 0.12);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(sgn * 0.1525, 0.290, 0);
    m.name = "lug";
    group.add(m);
  }
  // wire handle lying down against the front
  const pts = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1;
    const th = t * Math.PI / 2;
    const y = 0.290 - 0.150 * (1 - t * t);
    const r = i === 0 || i === N ? 0.1545 : wallR(y) + 0.0045 + 0.004 * Math.max(0, Math.abs(t) - 0.6);
    pts.push(new THREE.Vector3(r * Math.sin(th), y, r * Math.cos(th)));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0022, 5, false), wireMat);
  wire.name = "wire handle";
  group.add(wire);
  return group;
}
