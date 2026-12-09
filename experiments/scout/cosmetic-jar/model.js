import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Cosmetic jar: a 60 mm face cream jar, 45 mm tall with its screw lid, as found.
// Opaque off-white plastic body with a worn paper label, a dark ribbed lid,
// and a little dried cream crusted at the lid's edge. One 512 px texture.

const MM = 0.001;
const TEX = 512;

// ---- texture layout (pixels) ---------------------------------------------
// body strip   : x 0..512,  y 0..96     (35 mm of height, the full 188 mm round)
// lid strip    : x 0..512,  y 100..151  (18.5 mm of lid wall, 45 mm down to 26.5)
// lid top disc : 200 px square at (0,160), centre (100,260), 100 px = 30 mm
// base patch   : around (260,190)
// cream patch  : around (340,180)
const BODY_PX = 96 / 35; // px per mm up the body strip
const LID_PX = 512 / 188; // same density

function bodyPy(y) { return (35 - y) * BODY_PX; }
function lidPy(y) { return 100 + (45 - y) * LID_PX; }

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rand(7);

  // base fill: body plastic
  g.fillStyle = "#e2dac8";
  g.fillRect(0, 0, TEX, TEX);

  // ---- body strip --------------------------------------------------------
  // yellowed plastic with faint vertical grime streaks
  g.fillStyle = "#e0d7c2";
  g.fillRect(0, 0, 512, 96);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(120,100,60,${0.03 + R() * 0.05})`;
    g.fillRect(R() * 512, 0, 1 + R() * 4, 96);
  }
  // darker grime near the foot
  let gr = g.createLinearGradient(0, 80, 0, 96);
  gr.addColorStop(0, "rgba(90,75,50,0)");
  gr.addColorStop(1, "rgba(90,75,50,0.35)");
  g.fillStyle = gr;
  g.fillRect(0, 80, 512, 16);

  // the label: wraps nearly all the way round, a gap at the back (x = 0 / 512)
  const ly0 = bodyPy(23.2);
  const ly1 = bodyPy(5.5);
  const lx0 = 22, lx1 = 490;
  g.fillStyle = "#efe0cf";
  g.fillRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
  // top and bottom coloured bands
  g.fillStyle = "#c98f86";
  g.fillRect(lx0, ly0, lx1 - lx0, 4);
  g.fillRect(lx0, ly1 - 4, lx1 - lx0, 4);
  // front panel, centred at x = 256
  g.fillStyle = "#e9cfc0";
  g.fillRect(176, ly0 + 4, 160, ly1 - ly0 - 8);
  g.textAlign = "center";
  g.fillStyle = "#7a4a45";
  g.font = "bold 19px Georgia, serif";
  g.fillText("LUNEA", 256, ly0 + 22);
  g.font = "italic 10px Georgia, serif";
  g.fillStyle = "#8a5d57";
  g.fillText("night cream", 256, ly0 + 33);
  g.font = "8px Arial, sans-serif";
  g.fillStyle = "#6a5a55";
  g.fillText("50 ml  1.7 fl oz", 256, ly0 + 42);
  // small flower mark each side of the panel
  for (const fx of [196, 316]) {
    g.fillStyle = "#c98f86";
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.beginPath();
      g.arc(fx + Math.cos(a) * 3.5, ly0 + 22 + Math.sin(a) * 3.5, 2.6, 0, 7);
      g.fill();
    }
  }
  // back-of-label small print, as grey bars
  g.fillStyle = "rgba(90,80,75,0.55)";
  for (let b = 0; b < 3; b++) {
    for (let r = 0; r < 4; r++) {
      const x0 = 40 + b * 40 + (R() * 6);
      g.fillRect(x0, ly0 + 10 + r * 7, 22 + R() * 12, 2);
      g.fillRect(x0 + 360 + 0, ly0 + 10 + r * 7, 22 + R() * 12, 2);
    }
  }
  // wear: scuffs and scraped patches taking the label back to bare plastic
  for (let i = 0; i < 38; i++) {
    const x = lx0 + R() * (lx1 - lx0);
    const y = ly0 + R() * (ly1 - ly0);
    g.fillStyle = `rgba(222,212,190,${0.35 + R() * 0.45})`;
    g.beginPath();
    g.ellipse(x, y, 2 + R() * 9, 1 + R() * 3, R() * 3, 0, 7);
    g.fill();
  }
  // a peeled corner at the lower right of the front, a stain beneath
  g.fillStyle = "#d9cdae";
  g.beginPath();
  g.moveTo(400, ly1);
  g.lineTo(470, ly1);
  g.lineTo(470, ly1 - 10);
  g.lineTo(420, ly0 + 26);
  g.closePath();
  g.fill();
  g.fillStyle = "rgba(150,120,60,0.30)";
  g.fillRect(404, ly0 + 28, 66, ly1 - ly0 - 28);
  // rubbed through at the front, worn over the "e" of the brand
  g.fillStyle = "rgba(225,215,195,0.55)";
  g.beginPath();
  g.ellipse(268, ly0 + 18, 22, 6, 0.2, 0, 7);
  g.fill();
  // ragged top edge lift
  g.fillStyle = "#d8ccaf";
  g.fillRect(90, ly0 - 1, 40, 2);
  // dirt specks over everything
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(70,55,35,${0.08 + R() * 0.12})`;
    g.fillRect(R() * 512, R() * 96, 1 + R() * 2, 1 + R() * 2);
  }

  // ---- lid wall strip ----------------------------------------------------
  g.fillStyle = "#3b3a3f";
  g.fillRect(0, 100, 512, 52);
  // 24 vertical ribs
  const rib = 512 / 24;
  for (let i = 0; i < 24; i++) {
    g.fillStyle = "rgba(255,255,255,0.10)";
    g.fillRect(i * rib, 100, rib * 0.35, 52);
    g.fillStyle = "rgba(0,0,0,0.30)";
    g.fillRect(i * rib + rib * 0.6, 100, rib * 0.25, 52);
  }
  // dust and rubbed highlights
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(190,180,165,${0.06 + R() * 0.14})`;
    g.fillRect(R() * 512, 100 + R() * 52, 1 + R() * 3, 1 + R() * 6);
  }
  // dark shadow line at the lid's bottom edge (also the underside)
  g.fillStyle = "#1c1b1e";
  g.fillRect(0, lidPy(27.2), 512, 152 - lidPy(27.2));
  // top-edge scuff
  g.fillStyle = "rgba(150,142,130,0.35)";
  g.fillRect(0, 100, 512, 3);

  // ---- lid top disc ------------------------------------------------------
  const cx = 100, cy = 260, Rp = 100;
  g.fillStyle = "#3b3a3f";
  g.fillRect(0, 160, 200, 200);
  g.save();
  g.beginPath();
  g.arc(cx, cy, 99, 0, 7);
  g.clip();
  g.fillStyle = "#3d3c41";
  g.fillRect(0, 160, 200, 200);
  // rim ring (r 24.5..30 mm) a little lighter where hands wear it
  g.strokeStyle = "rgba(170,160,145,0.22)";
  g.lineWidth = 7;
  g.beginPath();
  g.arc(cx, cy, 85, 0, 7);
  g.stroke();
  // printed mark: ring and name, read from the front (bottom of the disc)
  g.strokeStyle = "#cba88a";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, 58, 0, 7);
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, 52, 0, 7);
  g.stroke();
  g.textAlign = "center";
  g.fillStyle = "#cba88a";
  g.font = "bold 22px Georgia, serif";
  g.fillText("LUNEA", cx, cy + 4);
  g.font = "italic 9px Georgia, serif";
  g.fillText("night cream", cx, cy + 18);
  // flower
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    g.beginPath();
    g.arc(cx + Math.cos(a) * 5, cy - 22 + Math.sin(a) * 5, 3.5, 0, 7);
    g.fill();
  }
  // scuffs across the top: pale scratches and a worn patch
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(200,190,175,${0.08 + R() * 0.2})`;
    g.lineWidth = 1;
    const x = 20 + R() * 160, y = 180 + R() * 160;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 12);
    g.stroke();
  }
  g.fillStyle = "rgba(190,180,165,0.20)";
  g.beginPath();
  g.ellipse(125, 230, 26, 12, -0.5, 0, 7);
  g.fill();
  g.restore();

  // ---- base patch --------------------------------------------------------
  g.fillStyle = "#c9c0ad";
  g.fillRect(230, 160, 60, 60);

  // ---- dried cream patch -------------------------------------------------
  g.fillStyle = "#d6c89c";
  g.fillRect(310, 150, 60, 60);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(170,140,80,${0.1 + R() * 0.2})`;
    g.fillRect(310 + R() * 58, 150 + R() * 58, 2 + R() * 4, 2 + R() * 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry --------------------------------------------------------------
const SEG = 12;

function buildBand(p0, p1, mode) {
  // p = {r, y} in mm, plus py for "strip" mode. Smooth around, hard between bands.
  const dr = p1.r - p0.r;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dr, dy);
  const nr = dy / len;
  const ny = -dr / len;
  const pos = [];
  const nor = [];
  const uv = [];

  const vert = (pt, i) => {
    const th = (i / SEG - 0.5) * Math.PI * 2;
    const s = Math.sin(th), co = Math.cos(th);
    const x = pt.r * s * MM, z = pt.r * co * MM, y = pt.y * MM;
    let u, v;
    if (mode === "strip") {
      u = i / SEG;
      v = 1 - pt.py / TEX;
    } else if (mode === "disc") {
      u = (100 + (pt.r * s) * (100 / 30)) / TEX;
      v = 1 - (260 + (pt.r * co) * (100 / 30)) / TEX;
    } else {
      u = pt.px / TEX;
      v = 1 - pt.py / TEX;
    }
    return { p: [x, y, z], n: [nr * s, ny, nr * co], uv: [u, v] };
  };

  const push = (a, b, c) => {
    // wind so the face points along the band's outward normal
    const ab = new THREE.Vector3(...b.p).sub(new THREE.Vector3(...a.p));
    const ac = new THREE.Vector3(...c.p).sub(new THREE.Vector3(...a.p));
    const f = ab.cross(ac);
    const avg = new THREE.Vector3(...a.n).add(new THREE.Vector3(...b.n)).add(new THREE.Vector3(...c.n));
    if (f.dot(avg) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      pos.push(...v.p);
      nor.push(...v.n);
      uv.push(...v.uv);
    }
  };

  for (let i = 0; i < SEG; i++) {
    const a = vert(p0, i), b = vert(p0, i + 1);
    const c = vert(p1, i), d = vert(p1, i + 1);
    if (p0.r === 0) {
      // fan from the centre
      push(a, c, d);
    } else if (p1.r === 0) {
      push(a, b, c);
    } else {
      push(a, b, c);
      push(b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function blob(segW, segH, sx, sy, sz, y, rr, angDeg, seed, uvPt) {
  const g = new THREE.SphereGeometry(1, segW, segH).toNonIndexed();
  const R = rand(seed);
  // lumpy: jitter by position so shared vertices move together
  const p = g.attributes.position;
  const cache = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = p.getX(i).toFixed(3) + "," + p.getY(i).toFixed(3) + "," + p.getZ(i).toFixed(3);
    if (!cache.has(key)) cache.set(key, 0.82 + R() * 0.36);
    const k = cache.get(key);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  g.scale(sx * MM, sy * MM, sz * MM);
  g.translate(0, y * MM, rr * MM);
  g.rotateY((angDeg * Math.PI) / 180);
  g.computeVertexNormals();
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uvPt.x / TEX, 1 - uvPt.y / TEX);
  return g;
}

export default function make() {
  const bp = (r, y) => ({ r, y, py: bodyPy(y) });
  const lp = (r, y) => ({ r, y, py: lidPy(y) });
  const basePt = (r, y) => ({ r, y, px: 260, py: 190 });

  const geos = [];

  // base
  geos.push(buildBand(basePt(0, 0), basePt(26, 0), "plain"));
  // foot chamfer, then the wall that carries the label
  geos.push(buildBand(bp(26, 0), bp(29, 3), "strip"));
  geos.push(buildBand(bp(29, 3), bp(29, 23.5), "strip"));
  // shoulder into the neck, then the lid's underside overhang (dark gap)
  geos.push(buildBand(bp(29, 23.5), bp(27.2, 26.5), "strip"));
  geos.push(buildBand(lp(27.2, 26.6), lp(30, 26.6), "strip"));
  // lid wall and its two chamfers, top ring dished
  geos.push(buildBand(lp(30, 26.6), lp(30, 41.5), "strip"));
  geos.push(buildBand(lp(30, 41.5), lp(28.5, 44), "strip"));
  geos.push(buildBand({ r: 28.5, y: 44 }, { r: 26, y: 45 }, "disc"));
  geos.push(buildBand({ r: 26, y: 45 }, { r: 24.5, y: 44.5 }, "disc"));
  geos.push(buildBand({ r: 24.5, y: 44.5 }, { r: 0, y: 44.5 }, "disc"));

  // dried cream: a crust at the lid's lower edge, and a short drip down the jar
  const cream = { x: 340, y: 180 };
  geos.push(blob(6, 3, 6.5, 2.6, 1.9, 26.8, 29.9, 38, 11, cream));
  geos.push(blob(4, 3, 1.5, 7.5, 1.0, 22.5, 28.9, 35, 5, cream));

  const merged = mergeGeometries(geos, false);

  const mat = new THREE.MeshStandardMaterial({
    map: drawTexture(),
    roughness: 0.62,
    metalness: 0.0,
  });

  const group = new THREE.Group();
  group.name = "cosmetic-jar";
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = "jar";
  group.add(mesh);
  return group;
}
