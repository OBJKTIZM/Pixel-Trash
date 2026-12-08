import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Faded, dented, opened cola can. Real size: 122 mm tall, 66 mm wide.
// Texture layout (512 px):
//   y   0..384  wrap-around body (u = around, front at the middle; top = rim, bottom = foot)
//   x   0..128, y 384..512  lid (top view)
//   x 128..256, y 384..512  base (bottom view)
//   x 256..384, y 384..512  pull tab (top view)

const N = 14; // sides around
const TOP = 0.1205;
const PX_LID = 2443; // px per metre on lid and base
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const R = rng(7);

  // bare aluminium everywhere first
  let gr = g.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, "#a8adaf");
  gr.addColorStop(0.5, "#c3c7c8");
  gr.addColorStop(1, "#a8adaf");
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);

  // ---- body paint (py 24..346)
  const y0 = 24, y1 = 346;
  g.fillStyle = "#a82a22";
  g.fillRect(0, y0, 512, y1 - y0);
  // fade: lighter sun-bleached stripe across the front, darker at back
  gr = g.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, "rgba(40,10,5,0.35)");
  gr.addColorStop(0.5, "rgba(255,200,170,0.20)");
  gr.addColorStop(1, "rgba(40,10,5,0.35)");
  g.fillStyle = gr;
  g.fillRect(0, y0, 512, y1 - y0);
  // gold trim bands
  g.fillStyle = "#d1a630";
  g.fillRect(0, y0, 512, 10);
  g.fillRect(0, y1 - 10, 512, 10);
  g.fillStyle = "#6f1812";
  g.fillRect(0, y0 + 10, 512, 3);
  g.fillRect(0, y1 - 13, 512, 3);

  // white wave band (periodic so the wrap is seamless)
  const wave = (x) => 196 + 26 * Math.cos((2 * Math.PI * x) / 512);
  g.fillStyle = "#efe6d4";
  g.beginPath();
  for (let x = 0; x <= 512; x += 8) g.lineTo(x, wave(x) - 20);
  for (let x = 512; x >= 0; x -= 8) g.lineTo(x, wave(x) + 20);
  g.fill();
  g.fillStyle = "#2b1210";
  g.beginPath();
  for (let x = 0; x <= 512; x += 8) g.lineTo(x, wave(x) + 20);
  for (let x = 512; x >= 0; x -= 8) g.lineTo(x, wave(x) + 25);
  g.fill();

  // front name
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 96px Impact, 'Arial Black', Arial, sans-serif";
  g.lineJoin = "round";
  g.lineWidth = 9;
  g.strokeStyle = "#431009";
  g.strokeText("ZAP", 256, 112);
  g.fillStyle = "#f3ead8";
  g.fillText("ZAP", 256, 112);
  g.font = "bold 46px Arial, sans-serif";
  g.lineWidth = 5;
  g.strokeStyle = "#431009";
  g.strokeText("COLA", 256, 268);
  g.fillStyle = "#f3ead8";
  g.fillText("COLA", 256, 268);
  g.font = "bold 20px Arial, sans-serif";
  g.fillStyle = "#e8d8b8";
  g.fillText("355 ml  *  12 FL OZ", 256, 312);

  // back: barcode and small print (drawn on both sides of the wrap seam)
  for (const ox of [0, 512]) {
    g.fillStyle = "#e9e2d0";
    g.fillRect(ox - 34, 236, 68, 62);
    g.fillStyle = "#1c1a18";
    for (let x = -30; x < 30; x += 4) {
      const w = R() < 0.4 ? 3 : 1.5;
      g.fillRect(ox + x, 241, w, 42);
    }
    g.font = "bold 9px Arial";
    g.fillStyle = "#f0e4cc";
    g.fillText("RECYCLE ME", ox, 112);
    g.fillText("DEPOSIT 5c", ox, 126);
  }

  // ---- wear: scuffs, grime, rust
  // paint chips down to bare metal, mostly near the trim and shoulder
  for (let i = 0; i < 80; i++) {
    const x = R() * 512;
    const y = R() < 0.5 ? y0 + R() * 50 : y1 - R() * 60;
    g.fillStyle = `rgba(170,172,170,${0.3 + R() * 0.4})`;
    g.beginPath();
    g.ellipse(x, y, 1 + R() * 2.5, 1 + R() * 1.6, R() * 3, 0, 7);
    g.fill();
  }
  // long scratches
  g.lineCap = "round";
  for (let i = 0; i < 40; i++) {
    const x = R() * 512;
    const y = y0 + 20 + R() * 290;
    g.strokeStyle = `rgba(215,215,210,${0.15 + R() * 0.35})`;
    g.lineWidth = 0.6 + R() * 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (R() - 0.3) * 60, y + (R() - 0.5) * 18);
    g.stroke();
  }
  // dent scuff (dent sits at u about 0.75 -> x 384, mid-height)
  for (let i = 0; i < 30; i++) {
    const x = 384 + (R() - 0.5) * 70;
    const y = 205 + (R() - 0.5) * 110;
    g.strokeStyle = `rgba(200,200,196,${0.3 + R() * 0.4})`;
    g.lineWidth = 1 + R() * 2.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (R() - 0.5) * 34, y + (R() - 0.5) * 22);
    g.stroke();
  }
  g.fillStyle = "rgba(190,194,194,0.45)";
  g.beginPath();
  g.ellipse(384, 205, 22, 38, 0.3, 0, 7);
  g.fill();

  // rust blooms
  for (let i = 0; i < 26; i++) {
    const x = R() * 512;
    const y = R() < 0.65 ? y1 - 40 + R() * 70 : y0 + R() * 120;
    const r = 6 + R() * 22;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(120,58,22,0.75)");
    rg.addColorStop(0.6, "rgba(150,80,30,0.35)");
    rg.addColorStop(1, "rgba(150,80,30,0)");
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // grime rising from the bottom, dust across the whole body
  gr = g.createLinearGradient(0, 250, 0, 384);
  gr.addColorStop(0, "rgba(60,45,30,0)");
  gr.addColorStop(1, "rgba(60,45,30,0.65)");
  g.fillStyle = gr;
  g.fillRect(0, 250, 512, 134);
  gr = g.createLinearGradient(0, 0, 0, 60);
  gr.addColorStop(0, "rgba(70,60,50,0.45)");
  gr.addColorStop(1, "rgba(70,60,50,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 60);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${R() < 0.5 ? "30,22,16" : "210,190,150"},${0.05 + R() * 0.12})`;
    const s = 1 + R() * 3;
    g.fillRect(R() * 512, R() * 384, s, s);
  }
  // metal neck / foot ring lines
  g.fillStyle = "rgba(60,60,60,0.35)";
  g.fillRect(0, 22, 512, 2);
  g.fillRect(0, 346, 512, 2);

  // ---- lid (cx 64, cy 448)
  const disc = (cx, cy, r, f) => {
    g.fillStyle = f;
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.fill();
  };
  for (const [cx, base] of [[64, "#b9bdbe"], [192, "#a2a6a6"]]) {
    g.fillStyle = base;
    g.fillRect(cx - 64, 384, 128, 128);
    g.strokeStyle = "rgba(60,60,60,0.5)";
    g.lineWidth = 2;
    for (const rr of [60, 43, 28]) {
      g.beginPath();
      g.arc(cx, 448, rr, 0, 7);
      g.stroke();
    }
    for (let i = 0; i < 220; i++) {
      const a = R() * 6.28, d = R() * 64;
      g.fillStyle = `rgba(${R() < 0.5 ? "40,30,20" : "225,215,195"},${0.08 + R() * 0.2})`;
      g.fillRect(cx + Math.cos(a) * d, 448 + Math.sin(a) * d, 2 + R() * 3, 2 + R() * 3);
    }
  }
  // opened mouth on the lid (toward +z, the front)
  g.fillStyle = "#1c1814";
  g.beginPath();
  g.ellipse(64, 474, 22, 12, 0, 0, 7);
  g.fill();
  g.strokeStyle = "#8d9192";
  g.lineWidth = 3;
  g.stroke();
  // rivet
  disc(64, 448, 6, "#7d8283");
  // rust on the lid rim and base ring
  for (let i = 0; i < 6; i++) {
    const a = R() * 6.28;
    for (const cx of [64, 192]) {
      const x = cx + Math.cos(a) * 52, y = 448 + Math.sin(a) * 52, r = 12 + R() * 8;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, "rgba(125,60,24,0.7)");
      rg.addColorStop(1, "rgba(125,60,24,0)");
      g.fillStyle = rg;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // base: dark center dome shadow
  disc(192, 448, 18, "rgba(70,70,70,0.35)");

  // ---- pull tab (cx 320, cy 448), 4800 px per metre
  g.fillStyle = "#979c9d";
  g.fillRect(256, 384, 128, 128);
  g.fillStyle = "#a9adae";
  g.beginPath();
  g.ellipse(320, 448 - 36, 30, 36, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(320, 448 + 30, 24, 40, 0, 0, 7);
  g.fill();
  g.fillStyle = "#1e1a16"; // finger hole
  g.beginPath();
  g.ellipse(320, 448 - 38, 15, 17, 0, 0, 7);
  g.fill();
  disc(320, 448, 4, "#7a7f80"); // rivet
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${R() < 0.5 ? "90,50,25" : "50,40,30"},${0.1 + R() * 0.25})`;
    g.fillRect(256 + R() * 128, 384 + R() * 128, 2 + R() * 4, 2 + R() * 4);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const px2uv = (px, py) => [px / 512, 1 - py / 512];
const bodyUV = (p, i) => [i / N, 1 - ((TOP - p[1]) / TOP * 384) / 512];
const lidUV = (p) => px2uv(64 + p[0] * PX_LID, 448 + p[2] * PX_LID);
const baseUV = (p) => px2uv(192 + p[0] * PX_LID, 448 + p[2] * PX_LID);

// one ring of N+1 points (last repeats the first for the texture seam)
function ring(r, y, f) {
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N;
    const a = -Math.PI + (2 * Math.PI * k) / N;
    const s = f ? f(k) : { s: 1, dy: 0 };
    pts.push([Math.sin(a) * r * s.s, y + s.dy, Math.cos(a) * r * s.s]);
  }
  return pts;
}

function fixSeam(geo, pairs) {
  const n = geo.attributes.normal;
  for (const [a, b] of pairs) {
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l);
    n.setXYZ(b, x / l, y / l, z / l);
  }
}

function strip(rings, uvf, flip) {
  const pos = [], uv = [], idx = [], seam = [];
  rings.forEach((rg, r) => {
    rg.forEach((p, i) => {
      pos.push(...p);
      uv.push(...uvf(p, i));
    });
    seam.push([r * (N + 1), r * (N + 1) + N]);
  });
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < N; i++) {
      const a = r * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      if (flip) idx.push(a, d, b, a, c, d);
      else idx.push(a, b, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  fixSeam(g, seam);
  return g.toNonIndexed();
}

function fan(center, rg, uvf, flip) {
  const pos = [...center], uv = [...uvf(center, 0)], idx = [];
  rg.forEach((p, i) => {
    pos.push(...p);
    uv.push(...uvf(p, i));
  });
  for (let i = 0; i < N; i++) idx.push(...(flip ? [0, 2 + i, 1 + i] : [0, 1 + i, 2 + i]));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  fixSeam(g, [[1, 1 + N]]);
  return g.toNonIndexed();
}

function pullTab() {
  const P = [
    [-0.0035, -0.0125], [0.0035, -0.0125], [0.0056, -0.001],
    [0.0034, 0.0105], [-0.0034, 0.0105], [-0.0056, -0.001],
  ];
  const T = 0.0014;
  const pos = [], uv = [];
  const V = (x, y, z) => {
    pos.push(x, y, z);
    uv.push(...px2uv(320 + x * 4800, 448 + z * 4800));
  };
  const tri = (a, b, c) => [a, b, c].forEach((p) => V(...p));
  const top = (p) => [p[0], T, p[1]], bot = (p) => [p[0], 0, p[1]];
  for (let k = 1; k < 5; k++) {
    tri(top(P[0]), top(P[k + 1]), top(P[k])); // faces up (+y)
    tri(bot(P[0]), bot(P[k]), bot(P[k + 1])); // faces down
  }
  for (let k = 0; k < 6; k++) {
    const a = P[k], b = P[(k + 1) % 6];
    tri(bot(a), top(b), top(a));
    tri(bot(a), bot(b), top(b));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(0, 0.1165 + 0.0014, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, -0.12, 0)),
      new THREE.Vector3(1, 1, 1)
    )
  );
  return g;
}

export default function make() {
  // dent in the waist on the right-hand side, bent rim at the back left
  const dentMid = (k) => ({ s: { 9: 0.92, 10: 0.7, 11: 0.67, 12: 0.9 }[k] ?? 1, dy: 0 });
  const dentEdge = (k) => ({ s: { 9: 0.985, 10: 0.94, 11: 0.93, 12: 0.985 }[k] ?? 1, dy: 0 });
  const rimBend = (k) => ({ s: 1, dy: { 2: -0.0008, 3: -0.0026, 4: -0.0026, 5: -0.0008 }[k] ?? 0 });

  const B = ring(0.0245, 0.0);
  const A = ring(0.019, 0.0066);
  const C = ring(0.0325, 0.012, dentEdge);
  const M = ring(0.033, 0.056, dentMid);
  const D = ring(0.033, 0.1, dentEdge);
  const E = ring(0.0268, 0.1135);
  const F = ring(0.0255, TOP, rimBend);
  const G = ring(0.0235, TOP, rimBend);
  const H = ring(0.0225, 0.1155, rimBend);

  const parts = [
    fan([0, 0.0098, 0], A, baseUV, true),
    strip([B, A], baseUV, true),
    strip([B, C], bodyUV),
    strip([C, M, D], bodyUV),
    strip([D, E, F], bodyUV),
    strip([F, G], lidUV),
    strip([G, H], lidUV),
    fan([0, 0.1165, 0], H, lidUV),
    pullTab(),
  ];
  const geo = mergeGeometries(parts);

  const mat = new THREE.MeshStandardMaterial({
    map: paint(),
    metalness: 0.3,
    roughness: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "drink can";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
