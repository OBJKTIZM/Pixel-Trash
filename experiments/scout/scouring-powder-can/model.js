import * as THREE from "three";

// Scouring powder can, as found: a paper-wrapped cardboard can with metal
// ends, 75 mm across and 180 mm tall. The wrap is damp-stained and torn, the
// top is dented and rusting, and the sliding cover is slid half open.
// Metres. Y up, origin on the ground under the middle, front faces +Z.

const N = 12;                 // sides
const R_WRAP = 0.0365;        // paper wrap
const R_INNER = 0.0357;       // bare cardboard under the wrap
const R_BEAD = 0.0375;        // metal end beads (the widest part, 75 mm)
const Y_WRAP0 = 0.0055;       // wrap bottom
const Y_WRAP1 = 0.1695;       // wrap top
const Y_PLATE = 0.1775;       // top plate
const WRAP_PX = 356;          // wrap's height in the atlas

// ---------------------------------------------------------------- texture
// One 512 px atlas:
//  wrap print        0,0       512 x 356
//  top plate         0,360     150 x 150
//  rusty steel strip 152,360   360 x 60
//  bare cardboard    152,424   108 x 86
//  base              262,424   86 x 86
//  cover             350,424   162 x 86

function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function fitText(g, text, cx, cy, maxW, size, weight, family, fill, stroke, sw) {
  g.font = `${weight} ${size}px ${family}`;
  const w = g.measureText(text).width;
  if (w > maxW) size = size * maxW / w;
  g.font = `${weight} ${size}px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (stroke) {
    g.lineJoin = "round";
    g.lineWidth = sw;
    g.strokeStyle = stroke;
    g.strokeText(text, cx, cy);
  }
  g.fillStyle = fill;
  g.fillText(text, cx, cy);
}

function star(g, x, y, r, rin, fill) {
  g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 ? rin : r;
    g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  g.closePath();
  g.fill();
}

function blot(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function jagged(pts) {
  return pts;
}

function paintWrap(g, rnd) {
  g.save();
  g.beginPath();
  g.rect(0, 0, 512, WRAP_PX);
  g.clip();
  g.fillStyle = "#eee2c4";
  g.fillRect(0, 0, 512, WRAP_PX);
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = rnd() < 0.5
      ? `rgba(120,100,60,${0.03 + rnd() * 0.05})`
      : `rgba(255,255,255,${0.05 + rnd() * 0.08})`;
    g.fillRect(rnd() * 512, rnd() * WRAP_PX, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  // bands
  g.fillStyle = "#244a8c";
  g.fillRect(0, 0, 512, 34);
  g.fillRect(0, 322, 512, 34);
  g.fillStyle = "#e2b43a";
  g.fillRect(0, 34, 512, 4);
  g.fillRect(0, 318, 512, 4);
  for (let x = 16; x < 512; x += 32) {
    star(g, x, 17, 7, 3, "#f1e8c8");
    star(g, x, 339, 7, 3, "#f1e8c8");
  }

  // front: banner, brand, name, plate (a little round to the right, so the
  // print stays in view when the can is turned a little)
  g.save();
  g.translate(30, 0);
  rr(g, 162, 54, 188, 90, 14);
  g.fillStyle = "#c23a2c";
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = "#7a1d14";
  g.stroke();
  fitText(g, "KLENZO", 256, 100, 150, 64, "bold", "Impact, 'Arial Black', Arial, sans-serif", "#fff6dc", "#1b2f5e", 7);
  star(g, 182, 70, 9, 3, "#ffe27a");
  star(g, 334, 128, 9, 3, "#ffe27a");
  fitText(g, "SCOURING POWDER", 268, 166, 158, 30, "bold", "Arial, Helvetica, sans-serif", "#1b3566");
  // sparkling plate
  g.beginPath(); g.arc(256, 232, 40, 0, Math.PI * 2); g.fillStyle = "#8f9db0"; g.fill();
  g.beginPath(); g.arc(256, 232, 34, 0, Math.PI * 2); g.fillStyle = "#d9eaf6"; g.fill();
  g.beginPath(); g.arc(256, 232, 22, 0, Math.PI * 2); g.strokeStyle = "#b4cbe0"; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.arc(256, 232, 29, Math.PI * 1.05, Math.PI * 1.45); g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.stroke();
  star(g, 214, 206, 13, 3, "#f0c53a");
  star(g, 300, 214, 10, 2.5, "#f0c53a");
  star(g, 292, 258, 8, 2, "#f0c53a");
  fitText(g, "NET WT 14 OZ (400 g)", 270, 290, 138, 17, "bold", "Arial, Helvetica, sans-serif", "#1b3566");
  fitText(g, "CLEANS  SHINES  FRESH", 270, 306, 138, 12, "bold", "Arial, Helvetica, sans-serif", "#c23a2c");
  g.restore();
  // sides
  g.save(); g.translate(104, 180); g.rotate(-Math.PI / 2);
  fitText(g, "DEEP CLEAN", 0, 0, 150, 26, "bold", "Arial, Helvetica, sans-serif", "#c23a2c");
  g.restore();
  g.save(); g.translate(408, 180); g.rotate(Math.PI / 2);
  fitText(g, "NO SCRATCH", 0, 0, 150, 26, "bold", "Arial, Helvetica, sans-serif", "#c23a2c");
  g.restore();
  // back: small print and barcode
  g.fillStyle = "#6a6350";
  fitText(g, "INGREDIENTS", 462, 58, 80, 10, "bold", "Arial, sans-serif", "#6a6350");
  for (let i = 0; i < 11; i++) g.fillRect(420, 70 + i * 9, 60 + rnd() * 26, 3);
  g.fillStyle = "#f6f0dc"; g.fillRect(446, 196, 62, 58);
  g.fillStyle = "#222";
  for (let x = 450; x < 504;) { const w = 1 + Math.floor(rnd() * 3); g.fillRect(x, 200, w, 40); x += w + 1 + Math.floor(rnd() * 3); }
  fitText(g, "0 12345 67890 5", 477, 247, 54, 8, "bold", "Arial, sans-serif", "#222");

  // sun fade down one side
  const fade = g.createLinearGradient(300, 0, 470, 0);
  fade.addColorStop(0, "rgba(255,248,225,0)");
  fade.addColorStop(0.5, "rgba(255,248,225,0.32)");
  fade.addColorStop(1, "rgba(255,248,225,0)");
  g.fillStyle = fade; g.fillRect(300, 0, 170, WRAP_PX);

  // damp stain rising from the bottom
  const edge = (x) => WRAP_PX - (46 + 14 * Math.sin(x * 0.031 + 1) + 8 * Math.sin(x * 0.11 + 2) + 3 * Math.sin(x * 0.37));
  const sg = g.createLinearGradient(0, 250, 0, WRAP_PX);
  sg.addColorStop(0, "rgba(130,98,46,0.16)");
  sg.addColorStop(1, "rgba(104,74,34,0.42)");
  g.beginPath(); g.moveTo(0, WRAP_PX);
  for (let x = 0; x <= 512; x += 6) g.lineTo(x, edge(x));
  g.lineTo(512, WRAP_PX); g.closePath();
  g.fillStyle = sg; g.fill();
  g.beginPath();
  for (let x = 0; x <= 512; x += 6) { if (x === 0) g.moveTo(x, edge(x)); else g.lineTo(x, edge(x)); }
  g.strokeStyle = "rgba(96,66,28,0.5)"; g.lineWidth = 2; g.stroke();
  // blotches up the wrap
  blot(g, 70, 90, 55, "110,82,42", 0.32);
  blot(g, 430, 150, 48, "100,76,40", 0.30);
  blot(g, 200, 40, 30, "100,76,40", 0.20);
  blot(g, 330, 230, 34, "120,90,50", 0.22);
  // mould specks
  for (let i = 0; i < 160; i++) {
    const x = rnd() * 512, y = 270 + rnd() * 86;
    if (y < edge(x)) continue;
    g.fillStyle = `rgba(52,62,40,${0.25 + rnd() * 0.4})`;
    g.beginPath(); g.arc(x, y, 0.8 + rnd() * 2, 0, Math.PI * 2); g.fill();
  }
  // creases
  for (const [x0, y0, x1, y1] of [[200, 60, 232, 330], [372, 40, 340, 310], [20, 150, 120, 175]]) {
    g.strokeStyle = "rgba(70,52,28,0.28)"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(255,250,235,0.45)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0 + 2, y0); g.lineTo(x1 + 2, y1); g.stroke();
  }
  // scuffs
  for (let i = 0; i < 40; i++) {
    const x = 130 + rnd() * 250, y = 50 + rnd() * 240, a = rnd() * 3.14;
    g.strokeStyle = `rgba(255,252,240,${0.3 + rnd() * 0.3})`; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (6 + rnd() * 14), y + Math.sin(a) * (6 + rnd() * 14)); g.stroke();
  }
  g.restore();
}

// Tears: the paper edge is drawn first, then the hole is erased to clear alpha.
function tear(g, pts) {
  g.save();
  g.beginPath(); g.rect(0, 0, 512, WRAP_PX); g.clip();
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.lineJoin = "miter"; g.lineWidth = 7; g.strokeStyle = "#d9ccaa"; g.stroke();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000"; g.fill();
  g.restore();
}

function paintMetal(g, rnd) {
  g.save();
  g.beginPath(); g.rect(152, 360, 360, 60); g.clip();
  g.fillStyle = "#7f8386"; g.fillRect(152, 360, 360, 60);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.08})`;
    g.fillRect(152 + rnd() * 360, 360, 1 + rnd() * 2, 60);
  }
  for (let i = 0; i < 70; i++) blot(g, 152 + rnd() * 360, 360 + rnd() * 60, 6 + rnd() * 18, "150,68,24", 0.55 + rnd() * 0.35);
  for (let i = 0; i < 40; i++) blot(g, 152 + rnd() * 360, 360 + rnd() * 60, 3 + rnd() * 7, "70,30,12", 0.7);
  g.restore();
}

function paintTop(g, rnd) {
  g.save();
  g.beginPath(); g.rect(0, 360, 150, 150); g.clip();
  g.fillStyle = "#5f6366"; g.fillRect(0, 360, 150, 150);
  const cx = 75, cy = 435;
  g.beginPath(); g.arc(cx, cy, 75, 0, Math.PI * 2); g.fillStyle = "#adb0b2"; g.fill();
  g.beginPath(); g.arc(cx, cy, 70, 0, Math.PI * 2); g.strokeStyle = "#8a8e90"; g.lineWidth = 2; g.stroke();
  // shaker holes
  g.fillStyle = "#171717";
  const hole = (x, y) => { g.beginPath(); g.arc(x, y, 4.2, 0, Math.PI * 2); g.fill(); };
  hole(cx, cy);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; hole(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; hole(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46); }
  // grime and rust
  for (let i = 0; i < 40; i++) blot(g, rnd() * 150, 360 + rnd() * 150, 6 + rnd() * 16, "150,68,24", 0.5 + rnd() * 0.3);
  blot(g, 115, 470, 30, "130,56,20", 0.8);   // the dent, front right
  blot(g, 20, 400, 22, "130,56,20", 0.6);
  for (let i = 0; i < 30; i++) blot(g, rnd() * 150, 360 + rnd() * 150, 2 + rnd() * 5, "60,26,10", 0.7);
  // powder dust in the holes' half
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(236,232,220,${0.15 + rnd() * 0.25})`; g.fillRect(rnd() * 150, 440 + rnd() * 70, 2, 1.5); }
  g.restore();
}

function paintCard(g, rnd) {
  g.save();
  g.beginPath(); g.rect(152, 424, 108, 86); g.clip();
  g.fillStyle = "#a99673"; g.fillRect(152, 424, 108, 86);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "90,72,44" : "220,205,170"},${0.08 + rnd() * 0.12})`; g.fillRect(152 + rnd() * 108, 424 + rnd() * 86, 1 + rnd() * 5, 1); }
  blot(g, 200, 480, 40, "80,60,34", 0.4);
  g.restore();
}

function paintBase(g, rnd) {
  g.save();
  g.beginPath(); g.rect(262, 424, 86, 86); g.clip();
  g.fillStyle = "#6e7174"; g.fillRect(262, 424, 86, 86);
  for (let i = 0; i < 24; i++) blot(g, 262 + rnd() * 86, 424 + rnd() * 86, 6 + rnd() * 14, "140,62,22", 0.6);
  g.restore();
}

function paintCover(g, rnd) {
  g.save();
  g.beginPath(); g.rect(350, 424, 162, 86); g.clip();
  g.fillStyle = "#7f9cbc"; g.fillRect(350, 424, 162, 86);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${0.15 + rnd() * 0.2})`; g.lineWidth = 1; const x = 350 + rnd() * 162, y = 424 + rnd() * 86; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 14, y + (rnd() - 0.5) * 8); g.stroke(); }
  blot(g, 440, 424, 50, "40,50,60", 0.25);
  blot(g, 380, 500, 26, "120,56,22", 0.45);
  for (let i = 0; i < 16; i++) blot(g, 350 + rnd() * 162, 424 + rnd() * 86, 2 + rnd() * 5, "130,60,24", 0.5);
  // thumb grip on the tab
  g.strokeStyle = "rgba(30,45,70,0.6)"; g.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(415, 499 + i * 3); g.lineTo(447, 499 + i * 3); g.stroke(); }
  g.restore();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rng(7);
  paintWrap(g, rnd);
  paintMetal(g, rnd);
  paintTop(g, rnd);
  paintCard(g, rnd);
  paintBase(g, rnd);
  paintCover(g, rnd);
  // tears, last: erase to clear alpha
  tear(g, [[342, 188], [356, 176], [368, 190], [384, 180], [398, 202], [388, 218], [404, 236], [390, 258], [372, 250], [358, 270], [346, 248], [334, 232], [342, 214]]);
  tear(g, [[44, 366], [48, 330], [62, 318], [72, 326], [86, 306], [98, 322], [112, 312], [124, 334], [140, 326], [150, 366]]);
  tear(g, [[392, -4], [404, 12], [414, 8], [424, 26], [436, 12], [450, 20], [462, -4]]);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// --------------------------------------------------------------- geometry
const uvOf = (px, py) => [px / 512, 1 - py / 512];
const val = (a, k) => (typeof a === "number" ? a : a[k % N]);

// Stack of rings joined by bands. Each ring: { r, y } (number or array of 12),
// and uv: (k, i) => [px, py]. Seam is at the back.
function band(rings, uvPx) {
  const pos = [], uv = [], idx = [];
  rings.forEach((rg, i) => {
    for (let k = 0; k <= N; k++) {
      const th = (k / N - 0.5) * Math.PI * 2;
      const r = val(rg.r, k), y = val(rg.y, k);
      pos.push(Math.sin(th) * r, y, Math.cos(th) * r);
      uv.push(...uvOf(...uvPx(k, i, y)));
    }
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = i * (N + 1) + k, b = a + 1, c = a + N + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // close the seam's lighting
  const n = geo.attributes.normal;
  for (let i = 0; i < rings.length; i++) {
    const a = i * (N + 1), b = a + N;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return geo;
}

// Flat disc as a fan; rim heights per vertex, centre height cy. rect: [x0,y0,size].
function fan(radius, cy, rimY, up, rect) {
  const pos = [0, cy, 0], uv = [], idx = [];
  const [x0, y0, s] = rect;
  const mapUv = (x, z) => uvOf(x0 + (x / radius * 0.5 + 0.5) * s, y0 + (z / radius * 0.5 + 0.5) * s);
  uv.push(...mapUv(0, 0));
  for (let k = 0; k < N; k++) {
    const th = (k / N - 0.5) * Math.PI * 2;
    const x = Math.sin(th) * radius, z = Math.cos(th) * radius;
    pos.push(x, val(rimY, k), z);
    uv.push(...mapUv(x, z));
  }
  for (let k = 0; k < N; k++) {
    const a = 1 + k, b = 1 + ((k + 1) % N);
    if (up) idx.push(0, a, b); else idx.push(0, b, a);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function coverGeometry() {
  const rc = 0.0325, shape = new THREE.Shape();
  // a half disc for the back half, plus a thumb tab on the chord
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI;
    const x = Math.cos(a) * rc, y = Math.sin(a) * rc;
    if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
  }
  shape.lineTo(-0.007, 0);
  shape.lineTo(-0.007, -0.007);
  shape.lineTo(0.007, -0.007);
  shape.lineTo(0.007, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.0025, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI / 2); // depth runs up, shape y runs to -z (the back)
  // planar uv into the cover's patch of the atlas
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = uvOf(350 + (p.getX(i) + rc) / (2 * rc) * 162, 424 + (p.getZ(i) + rc) / 0.0395 * 86);
    uv.setXY(i, u, v);
  }
  geo.rotateY(0.22);
  geo.translate(0.001, Y_PLATE - 0.0002, -0.002);
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const group = new THREE.Group();

  const wrapMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, alphaTest: 0.5 });
  const cardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const metalMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0.35 });
  const coverMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 });

  // A dent on the front-right of the body, shared by wrap and cardboard.
  const midDent = [0, 0, 0, 0, 0, 0, 0, 0.0010, 0.0028, 0.0012, 0, 0];
  const midR = (base) => midDent.map((d) => base - d);
  const wrapTop = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0020, 0.0060, 0.0020].map((d) => Y_WRAP1 - d);
  const yMid = 0.0875;
  const wrapPy = (y) => ((Y_WRAP1 - y) / (Y_WRAP1 - Y_WRAP0)) * WRAP_PX;

  const wrap = band(
    [
      { r: R_WRAP, y: Y_WRAP0 },
      { r: midR(R_WRAP), y: yMid },
      { r: R_WRAP, y: wrapTop },
    ],
    (k, i, y) => [(k / N) * 512, wrapPy(y)]
  );
  group.add(new THREE.Mesh(wrap, wrapMat));

  const inner = band(
    [
      { r: R_INNER, y: Y_WRAP0 },
      { r: midR(R_INNER), y: yMid },
      { r: R_INNER, y: Y_WRAP1 },
    ],
    (k, i) => [152 + (k / N) * 108, 430 + i * 36]
  );
  group.add(new THREE.Mesh(inner, cardMat));

  // top end: bead, shoulder, dented plate
  const plateY = [0, 0, 0, 0, 0, 0, 0.0007, 0.0013, 0.0018, 0.0008, 0, 0].map((d) => Y_PLATE - d);
  const beadY = [0, 0, 0, 0, 0, 0, 0, 0.0006, 0.0014, 0.0004, 0, 0];
  const topBand = band(
    [
      { r: R_WRAP + 0.0001, y: Y_WRAP1 - 0.0002 },
      { r: R_BEAD, y: beadY.map((d) => 0.1712 - d) },
      { r: R_BEAD, y: beadY.map((d) => 0.1745 - d) },
      { r: 0.033, y: plateY },
    ],
    (k, i) => [152 + (k / N) * 360, 362 + i * 18]
  );
  group.add(new THREE.Mesh(topBand, metalMat));
  group.add(new THREE.Mesh(fan(0.033, Y_PLATE - 0.0014, plateY, true, [0, 360, 150]), metalMat));

  // bottom end
  const bottom = band(
    [
      { r: R_BEAD, y: 0.0 },
      { r: R_BEAD, y: 0.0045 },
      { r: R_WRAP + 0.0001, y: 0.0065 },
    ],
    (k, i) => [152 + (k / N) * 360, 366 + i * 22]
  );
  group.add(new THREE.Mesh(bottom, metalMat));
  group.add(new THREE.Mesh(fan(R_BEAD, 0.0008, 0.0, false, [262, 424, 86]), metalMat));

  group.add(new THREE.Mesh(coverGeometry(), coverMat));
  return group;
}
