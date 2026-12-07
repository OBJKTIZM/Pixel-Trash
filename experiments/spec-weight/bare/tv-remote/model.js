import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn TV remote, lying face up. Units: metres. Length along Z, tip (IR eye) toward +Z.

// ---- layout in millimetres (X right, Z toward the tip) -------------------
const OUTLINE = [
  [16, 93], [21.5, 87], [23, 60], [20.5, -10], [22.5, -60],
  [21.5, -76], [18.5, -81.5], [20, -86], [15.5, -93], // chipped tail corner
  [-15, -93], [-21.5, -87], [-22.5, -60], [-20.5, -10], [-23, 60], [-21.5, 87], [-16, 93],
];
const IR = { x: 0, z: 91.5, w: 14, l: 4.5 };
const POWER = { x: -12, z: 77, r: 7.5 };
const DPAD = { x: 0, z: 42, r: 16.5 };
const OK = { x: 0, z: 42, r: 7.5 };
const ROCKERS = [
  { x: -12, z: 8, w: 14, l: 22, label: "VOL" },
  { x: 12, z: 8, w: 14, l: 22, label: "CH" },
];
const ROWS = [-16, -28, -40, -52];
const ROW_W = 34, ROW_L = 10.5;
const DIGITS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["", "0", "-/--"]];
const COLOURS = [
  { x: -12, col: "#8c2a22" }, { x: -4, col: "#2f6a35" },
  { x: 4, col: "#a58a24", missing: true }, { x: 12, col: "#26478a" },
];
const COL_Z = -69, COL_W = 6.5, COL_L = 6;

// body thickness: wedge, thin at the tip, thicker at the battery end
const bodyTop = (z) => 0.02 * (0.95 - (0.15 * z) / 0.093);

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- texture atlas 512: top [0..256], back [256..384], side swatches [384..512]
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const R = rng(7);
  const topT = () => g.setTransform(-5.12, 0, 0, 2.695, 128, 256); // viewed from above, tip up: screen-right is -X
  const backT = () => g.setTransform(2.56, 0, 0, 2.695, 320, 256);

  // --- top
  g.save();
  g.beginPath(); g.rect(0, 0, 256, 512); g.clip();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#25272a"; g.fillRect(0, 0, 256, 512);
  topT();
  // speckle
  for (let i = 0; i < 2500; i++) {
    const v = R() * 30;
    g.fillStyle = `rgba(${60 + v},${62 + v},${64 + v},${0.1 + R() * 0.15})`;
    g.fillRect(-25 + R() * 50, -95 + R() * 190, 0.5 + R() * 0.7, 0.4 + R() * 0.5);
  }
  const outline = () => {
    g.beginPath();
    OUTLINE.forEach(([x, z], i) => (i ? g.lineTo(x, -z) : g.moveTo(x, -z)));
    g.closePath();
  };
  const pad = (x, z, w, l, col, r = 1.2) => {
    g.fillStyle = col;
    g.beginPath();
    g.roundRect(x - w / 2, -z - l / 2, w, l, r);
    g.fill();
  };
  const label = (txt, x, z, size, col = "rgba(225,225,215,0.75)") => {
    g.fillStyle = col; g.font = `bold ${size}px sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.save(); g.translate(x, -z); g.scale(-1, 1); // top map runs along -X, keep glyphs upright
    g.fillText(txt, 0, 0); g.restore();
  };
  // IR window
  pad(IR.x, IR.z, IR.w + 1, IR.l + 1, "#3a0d0c", 0.8);
  pad(IR.x - 2, IR.z + 0.5, 6, 1.5, "rgba(255,120,100,0.25)", 0.6);

  // printed (flat) small keys near the power button
  pad(8, 77, 8, 6, "#3a3c40"); label("MUTE", 8, 77, 2.6);
  pad(18, 77, 7, 6, "#3a3c40"); label("TV", 18, 77, 3);
  pad(-12, 63, 11, 5, "#3a3c40"); label("MENU", -12, 63, 2.6);
  pad(12, 63, 11, 5, "#3a3c40"); label("EXIT", 12, 63, 2.6);

  // power
  g.fillStyle = "#7a2a24"; g.beginPath(); g.arc(POWER.x, -POWER.z, POWER.r, 0, 7); g.fill();
  g.strokeStyle = "rgba(240,225,215,0.7)"; g.lineWidth = 1;
  g.beginPath(); g.arc(POWER.x, -POWER.z, 3, -Math.PI * 0.35, Math.PI * 1.35 + 0.0, false);
  g.stroke();
  g.beginPath(); g.moveTo(POWER.x, -POWER.z - 1); g.lineTo(POWER.x, -POWER.z - 4); g.stroke();

  // d-pad
  g.fillStyle = "#35373b"; g.beginPath(); g.arc(DPAD.x, -DPAD.z, DPAD.r, 0, 7); g.fill();
  g.strokeStyle = "rgba(20,20,20,0.7)"; g.lineWidth = 0.6; g.stroke();
  g.fillStyle = "rgba(225,225,215,0.65)";
  const tri = (cx, cy, dx, dy) => {
    g.beginPath();
    g.moveTo(cx + dx * 2.2, cy + dy * 2.2);
    g.lineTo(cx - dy * 2 - dx * 0.6, cy + dx * 2 - dy * 0.6);
    g.lineTo(cx + dy * 2 - dx * 0.6, cy - dx * 2 - dy * 0.6);
    g.fill();
  };
  tri(0, -DPAD.z - 12.3, 0, -1); tri(0, -DPAD.z + 12.3, 0, 1);
  tri(-12.3, -DPAD.z, -1, 0); // right arrow worn away
  g.fillStyle = "#44464a"; g.beginPath(); g.arc(OK.x, -OK.z, OK.r, 0, 7); g.fill();
  label("OK", OK.x, OK.z, 4.2);

  // rockers
  ROCKERS.forEach((k) => {
    pad(k.x, k.z, k.w, k.l, "#3b3d41", 1.5);
    g.fillStyle = "rgba(10,10,10,0.55)"; g.fillRect(k.x - k.w / 2, -k.z - 0.3, k.w, 0.6);
    label("+", k.x, k.z + 6, 6); label("-", k.x, k.z - 6, 6);
    label(k.label, k.x, k.z, 3);
  });

  // number rows
  ROWS.forEach((z, r) => {
    pad(0, z, ROW_W, ROW_L, "#3a3c40", 1.4);
    for (let i = 0; i < 3; i++) {
      const cx = (i - 1) * (ROW_W / 3);
      if (i > 0) { g.fillStyle = "rgba(8,8,8,0.8)"; g.fillRect(cx - ROW_W / 6 - 0.3, -z - ROW_L / 2, 0.6, ROW_L); }
      const t = DIGITS[r][i];
      label(t, cx, z, t.length > 2 ? 2.8 : 5, "rgba(225,225,215,0.7)");
    }
  });
  // colour keys + the missing one
  COLOURS.forEach((k) => {
    if (k.missing) {
      pad(k.x, COL_Z, COL_W + 2, COL_L + 2, "#0c0c0d", 1.2);
      pad(k.x, COL_Z, COL_W + 1, COL_L + 1, "rgba(120,100,60,0.35)", 1);
      pad(k.x, COL_Z, COL_W - 0.5, COL_L - 0.5, "#060606", 0.8);
    } else pad(k.x, COL_Z, COL_W, COL_L, k.col, 1);
  });

  // wear: edge scuffs
  outline();
  g.strokeStyle = "rgba(120,122,124,0.55)"; g.lineWidth = 1.4; g.stroke();
  g.strokeStyle = "rgba(20,20,22,0.8)"; g.lineWidth = 0.5; g.stroke();
  // grime blotches
  for (let i = 0; i < 40; i++) {
    const x = -25 + R() * 50, z = -95 + R() * 190, r = 3 + R() * 9;
    const gr = g.createRadialGradient(x, z, 0, x, z, r);
    const rust = R() < 0.3;
    gr.addColorStop(0, rust ? "rgba(120,60,25,0.28)" : "rgba(40,30,20,0.25)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, z - r, r * 2, r * 2);
  }
  // dust on the lower half and the tip
  const dust = g.createLinearGradient(0, -95, 0, 95);
  dust.addColorStop(0, "rgba(150,140,120,0.0)");
  dust.addColorStop(1, "rgba(150,140,120,0.14)");
  g.fillStyle = dust; g.fillRect(-25, -95, 50, 190);
  // scratches
  for (let i = 0; i < 30; i++) {
    const x = -22 + R() * 44, z = -90 + R() * 180, a = R() * 3.14, l = 3 + R() * 10;
    g.strokeStyle = `rgba(190,190,185,${0.15 + R() * 0.25})`; g.lineWidth = 0.2;
    g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * l, z + Math.sin(a) * l); g.stroke();
  }
  // crack running from the chipped corner
  g.strokeStyle = "rgba(5,5,5,0.9)"; g.lineWidth = 0.35;
  g.beginPath(); g.moveTo(18.5, 81.5); g.lineTo(14, 76); g.lineTo(15, 70); g.lineTo(11, 66); g.stroke();
  g.restore();

  // --- back
  g.save();
  g.beginPath(); g.rect(256, 0, 128, 512); g.clip();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#1c1d1f"; g.fillRect(256, 0, 128, 512);
  backT();
  for (let i = 0; i < 1500; i++) {
    const v = R() * 25;
    g.fillStyle = `rgba(${50 + v},${52 + v},${54 + v},${0.1 + R() * 0.15})`;
    g.fillRect(-25 + R() * 50, -95 + R() * 190, 0.5 + R() * 0.8, 0.5 + R() * 0.5);
  }
  // battery bay (cover gone)
  g.fillStyle = "#2c2d30"; g.beginPath(); g.roundRect(-15.5, 30, 31, 61, 2.5); g.fill();
  g.fillStyle = "#050506"; g.beginPath(); g.roundRect(-14, 31.5, 28, 58, 2); g.fill();
  g.fillStyle = "#141416"; g.fillRect(-0.8, 33, 1.6, 55);
  g.fillStyle = "#8a8070"; // springs
  for (let s of [-7, 7]) { for (let k = 0; k < 7; k++) g.fillRect(s - 3, 33 + k * 1.4, 6, 0.55); }
  g.fillStyle = "#a98a4a"; // contact plates
  for (let s of [-7, 7]) g.fillRect(s - 3.5, 85, 7, 2.4);
  g.fillStyle = "rgba(150,70,30,0.6)"; g.fillRect(-10.5, 85.5, 4.5, 1.2); // corrosion
  g.fillStyle = "rgba(235,235,225,0.7)"; g.font = "bold 4px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  [["+", 7, 35.5], ["-", 7, 83.5], ["+", -7, 83.5], ["-", -7, 35.5]].forEach(([t, x, y]) => g.fillText(t, x, y));
  // label sticker, faded
  g.fillStyle = "#b9ae93"; g.beginPath();
  g.moveTo(-14, -10); g.lineTo(11, -10); g.lineTo(14, -6); g.lineTo(14, 20); g.lineTo(-14, 20); g.closePath(); g.fill();
  g.fillStyle = "rgba(60,50,40,0.6)";
  for (let k = 0; k < 4; k++) g.fillRect(-11, -7 + k * 3.2, 14 + R() * 8, 1.1);
  for (let k = 0; k < 22; k++) g.fillRect(-11 + k * 1.1, 8, 0.4 + R() * 0.6, 8);
  g.fillStyle = "rgba(60,45,30,0.35)"; g.fillRect(-14, 14, 28, 6);
  // grime + rust
  for (let i = 0; i < 30; i++) {
    const x = -25 + R() * 50, z = -95 + R() * 190, r = 3 + R() * 9;
    const gr = g.createRadialGradient(x, z, 0, x, z, r);
    gr.addColorStop(0, R() < 0.3 ? "rgba(120,60,25,0.3)" : "rgba(30,25,18,0.3)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, z - r, r * 2, r * 2);
  }
  g.restore();

  // --- side swatches (bands of 64px)
  g.setTransform(1, 0, 0, 1, 0, 0);
  ["#1e1f21", "#2f3134", "#6d241d", "#4c4e51", "#2a0e0d"].forEach((col, i) => {
    g.fillStyle = col; g.fillRect(384, i * 64, 128, 64);
    const gr = g.createLinearGradient(0, i * 64 + 4, 0, i * 64 + 60);
    gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(0.35, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.35)");
    g.fillStyle = gr; g.fillRect(384, i * 64, 128, 64);
    for (let k = 0; k < 120; k++) {
      g.fillStyle = `rgba(255,255,255,${R() * 0.07})`;
      g.fillRect(384 + R() * 126, i * 64 + R() * 62, 2, 2);
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers ------------------------------------------------------
// Convex prism between two rings (no bottom face). Rings are arrays of [x,y,z].
function prism(bot, top, band) {
  const n = bot.length, pos = [];
  const cen = [0, 0, 0];
  [...bot, ...top].forEach((p) => p.forEach((v, i) => (cen[i] += v / (2 * n))));
  const tri = (a, b, c) => {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = ab[1] * ac[2] - ab[2] * ac[1], ny = ab[2] * ac[0] - ab[0] * ac[2], nz = ab[0] * ac[1] - ab[1] * ac[0];
    const m = [(a[0] + b[0] + c[0]) / 3 - cen[0], (a[1] + b[1] + c[1]) / 3 - cen[1], (a[2] + b[2] + c[2]) / 3 - cen[2]];
    if (nx * m[0] + ny * m[1] + nz * m[2] < 0) [b, c] = [c, b];
    pos.push(...a, ...b, ...c);
  };
  for (let i = 1; i < n - 1; i++) tri(top[0], top[i], top[i + 1]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(bot[i], bot[j], top[j]);
    tri(bot[i], top[j], top[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  assignUV(g, band);
  return g;
}

// Planar maps: top and back faces use the atlas art, walls use a flat swatch.
function assignUV(g, band) {
  const p = g.attributes.position, nrm = g.attributes.normal, uv = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 1000, z = p.getZ(i) * 1000, ny = nrm.getY(i);
    if (ny > 0.35) uv.push(((25 - x) / 50) * 0.5, (z + 95) / 190);
    else if (ny < -0.35) uv.push(0.5 + ((x + 25) / 50) * 0.25, (z + 95) / 190);
    else uv.push(0.875, 1 - (band * 64 + 60 - Math.min(1, Math.max(0, p.getY(i) / 0.026)) * 56) / 512);
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
}

// a key standing on the sloped top: footprint polygon [x,z] in mm
function key(poly, h, taper, band, tilt = 0) {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  const bot = poly.map(([x, z]) => [x / 1000, bodyTop(z / 1000) - 0.0006, z / 1000]);
  const top = poly.map(([x, z]) => [
    (cx + (x - cx) * taper) / 1000,
    bodyTop(z / 1000) + h + (tilt * (z - cz)) / 1000,
    (cz + (z - cz) * taper) / 1000,
  ]);
  return prism(bot, top, band);
}
const rect = (x, z, w, l) => [[x - w / 2, z - l / 2], [x + w / 2, z - l / 2], [x + w / 2, z + l / 2], [x - w / 2, z + l / 2]];
const ngon = (x, z, r, n, rot = 0) =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos(rot + (i / n) * Math.PI * 2), z + r * Math.sin(rot + (i / n) * Math.PI * 2)]);

export default function make() {
  const parts = [];

  // body: extruded outline with a small bevel, then wedge-thinned toward the tip
  const shape = new THREE.Shape();
  OUTLINE.forEach(([x, z], i) => (i ? shape.lineTo(x / 1000, z / 1000) : shape.moveTo(x / 1000, z / 1000)));
  shape.closePath();
  const bt = 0.002;
  let body = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016, bevelEnabled: true, bevelThickness: bt, bevelSize: 0.0022, bevelOffset: -0.0022, bevelSegments: 1, curveSegments: 1,
  });
  body.rotateX(Math.PI / 2);
  body.translate(0, 0.016 + bt, 0);
  const bp = body.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const f = 0.95 - (0.15 * bp.getZ(i)) / 0.093;
    bp.setY(i, bp.getY(i) * f);
  }
  body.computeVertexNormals();
  body = body.index ? body.toNonIndexed() : body;
  body.deleteAttribute("uv");
  assignUV(body, 0);
  parts.push(body);

  // IR eye poking out of the tip
  {
    const z0 = 0.0895, z1 = 0.0945, y0 = 0.006, y1 = 0.0125;
    const hx = 0.007;
    const bot = [[-hx, y0, z0], [hx, y0, z0], [hx, y0, z1], [-hx, y0, z1]];
    const top = [[-hx, y1, z0], [hx, y1, z0], [hx, y1, z1], [-hx, y1, z1]];
    parts.push(prism(bot, top, 4));
  }

  // power
  parts.push(key(ngon(POWER.x, POWER.z, POWER.r, 6, 0.5), 0.0032, 0.85, 2));
  // d-pad disc and OK
  parts.push(key(ngon(DPAD.x, DPAD.z, DPAD.r, 8, Math.PI / 8), 0.0022, 0.92, 1));
  {
    const okPoly = ngon(OK.x, OK.z, OK.r, 6, 0.5);
    const base = bodyTop(OK.z / 1000) + 0.0022;
    const bot = okPoly.map(([x, z]) => [x / 1000, base - 0.0004, z / 1000]);
    const top = okPoly.map(([x, z]) => [(x * 0.88) / 1000, base + 0.0015, ((z - OK.z) * 0.88 + OK.z) / 1000]);
    parts.push(prism(bot, top, 1));
  }
  // rockers (one end sits higher)
  ROCKERS.forEach((k) => parts.push(key(rect(k.x, k.z, k.w, k.l), 0.0028, 0.94, 1, 0.12)));
  // number rows
  ROWS.forEach((z) => parts.push(key(rect(0, z, ROW_W, ROW_L), 0.0026, 0.95, 1)));
  // colour keys, one missing
  COLOURS.forEach((k) => {
    if (!k.missing) parts.push(key(rect(k.x, COL_Z, COL_W, COL_L), 0.0024, 0.92, 1));
  });

  const geo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.68, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "tv-remote";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
