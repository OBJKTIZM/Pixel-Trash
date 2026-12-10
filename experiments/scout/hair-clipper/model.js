import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn-out hair clipper, standing on its base. Real size in metres, front is +Z.

const S = 512;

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

// Atlas patches (pixels, y down)
const P = {
  head: [436, 0, 508, 60],
  sw: [436, 66, 508, 110],
  lever: [436, 116, 508, 160],
  cord: [436, 166, 508, 206],
  copper: [436, 212, 508, 232],
  cover: [436, 240, 508, 336],
  base: [436, 342, 508, 370],
  hair: [436, 374, 508, 390],
  spine: [20, 468, 120, 490],
};

// Body wrap columns (pixels): front, FR, right, BR, back, BL, left, FL
const UC = [0, 150, 170, 220, 240, 340, 360, 410, 430];
const BODY_H = 390; // pixel height for 0.15 m

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(77);
  const speck = (x0, y0, x1, y1, n, cols, size = 1.6) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(r() * cols.length) | 0];
      g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 1 + r() * size, 1 + r() * size);
    }
  };

  // ---- body wrap ----
  g.fillStyle = "#292b2e";
  g.fillRect(0, 0, 430, BODY_H);
  // faded sun-bleached top, dirty bottom
  let gr = g.createLinearGradient(0, 0, 0, BODY_H);
  gr.addColorStop(0, "rgba(120,125,130,0.20)");
  gr.addColorStop(0.5, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(85,66,45,0.45)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 430, BODY_H);
  speck(0, 0, 430, BODY_H, 900, ["rgba(190,185,170,0.22)", "rgba(10,10,10,0.3)", "rgba(110,90,60,0.25)"], 2.5);
  // grime streaks running down
  for (let i = 0; i < 46; i++) {
    const x = r() * 430, y = 30 + r() * 150, l = 40 + r() * 190;
    g.fillStyle = r() < 0.5 ? "rgba(70,55,38,0.22)" : "rgba(5,5,5,0.25)";
    g.fillRect(x, y, 1 + r() * 3, l);
  }
  // chrome trim band at the neck (rows 0..38)
  gr = g.createLinearGradient(0, 0, 0, 40);
  gr.addColorStop(0, "#b3b8bc");
  gr.addColorStop(0.5, "#8c9296");
  gr.addColorStop(1, "#5d6368");
  g.fillStyle = gr;
  g.fillRect(0, 0, 430, 38);
  g.fillStyle = "#17181a";
  g.fillRect(0, 38, 430, 3);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(0, 5, 430, 2);
  speck(0, 0, 430, 38, 160, ["rgba(60,45,30,0.5)", "rgba(150,70,25,0.45)", "rgba(30,30,30,0.5)"], 2);
  // rust drips from the trim seam
  for (let i = 0; i < 18; i++) {
    g.fillStyle = "rgba(130,70,28,0.32)";
    g.fillRect(r() * 430, 40, 1 + r() * 2.5, 12 + r() * 60);
  }

  // front panel (x 0..150): horizontal squash fix, text drawn with y scale
  const ftext = (t, x, y, size, col, bold = true) => {
    g.save();
    g.translate(x, y);
    g.scale(1, 0.52);
    g.font = `${bold ? "bold " : ""}${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = "center";
    g.fillStyle = col;
    g.fillText(t, 0, 0);
    g.restore();
  };
  // status lamp (dim red)
  g.fillStyle = "#101112";
  g.beginPath(); g.arc(75, 78, 9, 0, 7); g.fill();
  g.fillStyle = "#6b2a24";
  g.beginPath(); g.arc(75, 78, 5, 0, 7); g.fill();
  // slider track
  g.fillStyle = "#0e0f10";
  g.fillRect(46, 112, 58, 98);
  g.strokeStyle = "#4b4f54";
  g.lineWidth = 2;
  g.strokeRect(46, 112, 58, 98);
  ftext("I", 28, 126, 26, "#9aa0a5");
  ftext("O", 28, 205, 26, "#9aa0a5");
  g.fillStyle = "rgba(160,165,170,0.5)";
  for (let i = 0; i < 6; i++) g.fillRect(118, 120 + i * 17, 8, 2);
  // printing
  ftext("CLIPRO", 75, 290, 32, "#c3c6c4");
  ftext("TURBO 3000", 75, 322, 16, "#8d9296", false);
  g.fillStyle = "#8a2f22";
  g.fillRect(12, 338, 126, 5);
  // wear on printing: scratches and chipped bits of base colour
  for (let i = 0; i < 70; i++) {
    g.fillStyle = "#292b2e";
    g.fillRect(8 + r() * 134, 240 + r() * 110, 1 + r() * 4, 1 + r() * 3);
  }
  for (let i = 0; i < 24; i++) {
    g.strokeStyle = r() < 0.5 ? "rgba(200,200,195,0.22)" : "rgba(0,0,0,0.5)";
    g.lineWidth = 1;
    g.beginPath();
    const x = r() * 150, y = 60 + r() * 300;
    g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 20); g.stroke();
  }
  // edge wear: pale scuffs along the corner lines
  for (const x of UC) {
    for (let i = 0; i < 30; i++) {
      g.fillStyle = "rgba(170,172,170,0.28)";
      g.fillRect(x - 1 + r() * 3, 45 + r() * 340, 1.5, 3 + r() * 14);
    }
  }
  // crack on the right side
  g.strokeStyle = "#050505";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(172, 250); g.lineTo(184, 268); g.lineTo(178, 286); g.lineTo(196, 304); g.lineTo(190, 326); g.lineTo(206, 350);
  g.stroke();
  g.strokeStyle = "rgba(190,190,180,0.3)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(174, 250); g.lineTo(186, 268); g.lineTo(180, 286); g.lineTo(198, 304);
  g.stroke();
  // left side: blade lever track
  g.fillStyle = "#0e0f10";
  g.fillRect(376, 52, 20, 84);
  g.strokeStyle = "#4b4f54";
  g.lineWidth = 1.5;
  g.strokeRect(376, 52, 20, 84);
  // tape residue on the back
  g.fillStyle = "rgba(150,140,100,0.35)";
  g.fillRect(250, 70, 80, 36);
  speck(250, 70, 330, 106, 60, ["rgba(60,50,30,0.5)"], 3);

  // ---- head housing ----
  const fillPatch = (p, col) => {
    g.fillStyle = col;
    g.fillRect(p[0], p[1], p[2] - p[0], p[3] - p[1]);
  };
  fillPatch(P.head, "#232528");
  speck(...P.head, 150, ["rgba(180,176,160,0.16)", "rgba(0,0,0,0.25)", "rgba(110,90,60,0.2)"], 1.2);
  g.fillStyle = "rgba(95,80,60,0.25)";
  g.fillRect(P.head[0], P.head[1] + 34, 72, 26);
  // slider (light grey, ridged)
  fillPatch(P.sw, "#a7a49a");
  for (let i = 0; i < 9; i++) {
    g.fillStyle = "#6a685f";
    g.fillRect(P.sw[0], P.sw[1] + 6 + i * 4.3, 72, 1.6);
  }
    // lever (silver)
  fillPatch(P.lever, "#8b9094");
  for (let i = 0; i < 7; i++) {
    g.fillStyle = "#55595d";
    g.fillRect(P.lever[0], P.lever[1] + 6 + i * 5.5, 72, 1.6);
  }
  speck(...P.lever, 50, ["rgba(130,70,30,0.6)"], 2);
  // cord rubber
  fillPatch(P.cord, "#161616");
  g.fillStyle = "rgba(140,140,140,0.18)";
  g.fillRect(P.cord[0] + 14, P.cord[1], 6, 40);
  speck(...P.cord, 80, ["rgba(110,95,70,0.4)"], 2);
  // copper strands
  fillPatch(P.copper, "#a2582c");
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 3 ? "#cf8a4c" : "#6e3a1c";
    g.fillRect(P.copper[0] + i * 4.5, P.copper[1], 2, 20);
  }
  // battery cover (72 x 96)
  fillPatch(P.cover, "#303337");
  g.strokeStyle = "#121314";
  g.lineWidth = 2;
  g.strokeRect(P.cover[0] + 3, P.cover[1] + 3, 66, 90);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = "#1a1b1d";
    g.fillRect(P.cover[0] + 14, P.cover[1] + 68 + i * 4, 44, 1.8);
  }
  g.fillStyle = "#6c7075";
  for (const [dx, dy] of [[10, 10], [62, 10], [10, 86], [62, 86]]) {
    g.beginPath(); g.arc(P.cover[0] + dx, P.cover[1] + dy, 3, 0, 7); g.fill();
  }
  // peeled warning sticker
  g.fillStyle = "#b9ad88";
  g.beginPath();
  g.moveTo(P.cover[0] + 14, P.cover[1] + 16); g.lineTo(P.cover[0] + 58, P.cover[1] + 16);
  g.lineTo(P.cover[0] + 54, P.cover[1] + 34); g.lineTo(P.cover[0] + 40, P.cover[1] + 40);
  g.lineTo(P.cover[0] + 14, P.cover[1] + 34); g.closePath(); g.fill();
  g.fillStyle = "#4a4333";
  for (let i = 0; i < 4; i++) g.fillRect(P.cover[0] + 18, P.cover[1] + 20 + i * 4, 28 - (i % 2) * 8, 1.6);
  speck(...P.cover, 140, ["rgba(190,185,170,0.3)", "rgba(0,0,0,0.4)", "rgba(110,85,55,0.4)"], 2);
  // underside
  fillPatch(P.base, "#17181a");
  speck(...P.base, 80, ["rgba(110,90,60,0.4)", "rgba(180,176,160,0.2)"], 2);
  // hair
  fillPatch(P.hair, "#2c241d");
  for (let i = 0; i < 30; i++) {
    g.fillStyle = i % 3 ? "#4a3b2c" : "#171210";
    g.fillRect(P.hair[0] + i * 2.4, P.hair[1], 1.3, 16);
  }
  // spine bar (within fixed-blade solid zone)
  fillPatch(P.spine, "#6e7378");

  // ---- blades (cutout) ----
  // fixed blade: region x 0..256, y 396..506, tips at top
  const steel = (x, y, w, h, tone) => {
    const grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, tone ? "#cfd3d6" : "#b9bec2");
    grd.addColorStop(1, tone ? "#7e858a" : "#6b7176");
    g.fillStyle = grd;
    g.fillRect(x, y, w, h);
  };
  // base plate
  steel(0, 452, 256, 54, 0);
  g.fillStyle = "#2a2c2e";
  g.fillRect(0, 452, 256, 3);
  // screws
  for (const sx of [34, 128, 222]) {
    g.fillStyle = "#3c3f42";
    g.beginPath(); g.ellipse(sx, 482, 9, 5, 0, 0, 7); g.fill();
    g.fillStyle = "#8a8f93";
    g.beginPath(); g.ellipse(sx, 482, 6.5, 3.4, 0, 0, 7); g.fill();
    g.fillStyle = "#222";
    g.fillRect(sx - 5, 481, 10, 1.5);
  }
  const pitch = 256 / 9;
  for (let i = 0; i < 9; i++) {
    const x = 4 + i * pitch;
    const len = i === 6 ? 16 : 56; // one tooth snapped off
    steel(x, 454 - len, 20, len + 2, i % 2);
    // pointed bevel on tip
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(x + 1, 454 - len, 18, 2);
  }
  speck(0, 396, 256, 506, 330, ["rgba(140,70,25,0.65)", "rgba(90,45,20,0.6)", "rgba(40,40,40,0.5)"], 2.4);
  // clear gaps: erase between teeth
  // cutter: region x 256..512, y 420..490
  steel(256, 455, 256, 35, 1);
  g.fillStyle = "#26282a";
  g.fillRect(256, 455, 256, 2);
  const cp = 256 / 8;
  for (let i = 0; i < 8; i++) {
    const cx = 256 + 12 + i * cp;
    g.fillStyle = i % 2 ? "#a6abae" : "#8b9195";
    g.beginPath();
    g.moveTo(cx, 457);
    g.lineTo(cx + 22, 457);
    g.lineTo(cx + 18, 421);
    g.lineTo(cx + 4, 421);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.3)";
    g.fillRect(cx + 4, 421, 14, 2);
  }
  speck(256, 420, 512, 490, 210, ["rgba(140,70,25,0.65)", "rgba(40,40,40,0.5)", "rgba(90,45,20,0.6)"], 2.4);
  // oil/hair clots between teeth on cutter
  g.fillStyle = "rgba(30,24,18,0.8)";
  g.fillRect(256 + 100, 440, 20, 14);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- geometry helpers ----
function remap(geo, p) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (p[0] + u * (p[2] - p[0])) / S, 1 - (p[1] + (1 - v) * (p[3] - p[1])) / S);
  }
  return geo;
}
function box(w, h, d, x, y, z, p) {
  const g = remap(new THREE.BoxGeometry(w, h, d), p);
  g.translate(x, y, z);
  return g;
}

// flat-shaded wedge head: profile (z,y) points A..D, extruded across x
function wedge(hw, prof, p) {
  const pos = [], nor = [], uvs = [], idx = [];
  const quad = (a, b, c, d) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    const base = pos.length / 3;
    [a, b, c, d].forEach((v, i) => {
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
      const u = i === 1 || i === 2 ? 1 : 0, w = i >= 2 ? 1 : 0;
      uvs.push((p[0] + u * (p[2] - p[0])) / S, 1 - (p[1] + (1 - w) * (p[3] - p[1])) / S);
    });
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const V = (x, q) => new THREE.Vector3(x, q[1], q[0]);
  const [A, B, C, D] = prof; // A back-bottom, B front-bottom, C front-top, D back-top
  quad(V(-hw, A), V(hw, A), V(hw, B), V(-hw, B)); // bottom (faces down)
  quad(V(-hw, B), V(hw, B), V(hw, C), V(-hw, C)); // front
  quad(V(-hw, C), V(hw, C), V(hw, D), V(-hw, D)); // sloped top
  quad(V(hw, A), V(-hw, A), V(-hw, D), V(hw, D)); // back
  quad(V(hw, B), V(hw, A), V(hw, D), V(hw, C)); // right
  quad(V(-hw, A), V(-hw, B), V(-hw, C), V(-hw, D)); // left
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function bodyGeometry() {
  const HW = 0.025, HD = 0.0175;
  const corners = [
    [-0.6, 1], [0.6, 1], [1, 0.55], [1, -0.55], [0.6, -1], [-0.6, -1], [-1, -0.55], [-1, 0.55],
  ];
  const rings = [
    { y: 0, s: 0.8 }, { y: 0.012, s: 0.95 }, { y: 0.1, s: 1.0 }, { y: 0.135, s: 0.92 }, { y: 0.15, s: 0.8 },
  ];
  const pos = [], nor = [], uvs = [], idx = [];
  rings.forEach((rg) => {
    for (let k = 0; k <= 8; k++) {
      const c = corners[k % 8];
      let x = c[0] * HW * rg.s, y = rg.y, z = c[1] * HD * rg.s;
      // chipped back-right foot
      if (rg.y === 0 && (k === 3 || k === 4)) { y = 0.009; x -= 0.003; z += 0.003; }
      pos.push(x, y, z);
      const n = new THREE.Vector3(c[0] / HW * 0.6, 0.12, c[1] / HD * 0.6).normalize();
      nor.push(n.x, n.y, n.z);
      uvs.push(UC[k] / S, 1 - ((0.15 - rg.y) / 0.15 * BODY_H) / S);
    }
  });
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 8; k++) {
      const a = i * 9 + k, b = a + 1, c = (i + 1) * 9 + k, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  // bottom cap
  const base = pos.length / 3;
  pos.push(0, 0.0, 0);
  nor.push(0, -1, 0);
  uvs.push(((P.base[0] + P.base[2]) / 2) / S, 1 - ((P.base[1] + P.base[3]) / 2) / S);
  for (let k = 0; k < 8; k++) {
    const i = pos.length / 3;
    const c = corners[k];
    const lifted = k === 3 || k === 4;
    pos.push(c[0] * HW * 0.8 - (lifted ? 0.003 : 0), lifted ? 0.009 : 0, c[1] * HD * 0.8 + (lifted ? 0.003 : 0));
    nor.push(0, -1, 0);
    uvs.push((P.base[0] + (c[0] * 0.4 + 0.5) * (P.base[2] - P.base[0])) / S, 1 - (P.base[1] + (c[1] * 0.4 + 0.5) * (P.base[3] - P.base[1])) / S);
  }
  for (let k = 0; k < 8; k++) idx.push(base, base + 1 + ((k + 1) % 8), base + 1 + k);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

// blade plate: bottom edge at (yb,zb), lies along the slope, s0 = start along the plate, off = lift off the slope
function plane(w, h, region, s0, off, yb, zb, tilt) {
  const g = new THREE.PlaneGeometry(w, h);
  g.translate(0, h / 2, 0);
  remap(g, region);
  g.translate(0, s0, off);
  g.rotateX(tilt);
  g.translate(0, yb, zb);
  return g;
}

export default function make() {
  const tex = makeTexture();
  const body = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.1 });
  const blade = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.45, metalness: 0.35, alphaTest: 0.5, side: THREE.DoubleSide,
  });

  const solid = [];
  solid.push(bodyGeometry());
  // head housing
  solid.push(wedge(0.022, [[-0.015, 0.148], [0.012, 0.148], [0.0226, 0.170], [-0.015, 0.163]], P.head));
  // power slider on the front
  solid.push(box(0.011, 0.020, 0.005, 0, 0.09, 0.0192, P.sw));
  // blade-length lever on the left
  solid.push(box(0.008, 0.017, 0.010, -0.0252, 0.1115, 0, P.lever));
  // battery cover on the back
  solid.push(box(0.022, 0.060, 0.003, 0, 0.055, -0.0178, P.cover));

  // cord boot and frayed cord
  const boot = remap(new THREE.CylinderGeometry(0.0057, 0.0038, 0.014, 6, 1, true), P.cord);
  boot.rotateX(Math.PI / 2);
  boot.translate(0, 0.021, -0.0195);
  solid.push(boot);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.022, -0.02),
    new THREE.Vector3(0, 0.02, -0.036),
    new THREE.Vector3(0.004, 0.011, -0.05),
    new THREE.Vector3(0.015, 0.0036, -0.066),
    new THREE.Vector3(0.04, 0.0036, -0.075),
    new THREE.Vector3(0.064, 0.0036, -0.068),
  ]);
  const tube = remap(new THREE.TubeGeometry(curve, 6, 0.0034, 5, false), P.cord);
  solid.push(tube);
  const end = curve.getPoint(1), tan = curve.getTangent(1);
  const cap = remap(new THREE.CircleGeometry(0.0034, 5), P.copper);
  cap.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan));
  cap.translate(end.x + tan.x * 0.0004, end.y + tan.y * 0.0004, end.z + tan.z * 0.0004);
  solid.push(cap);

  const cut = [];
  const tilt = 0.45; // the head leans out over the front, the blade lies on it
  const yb = 0.148 + 0.9 * 0.0075, zb = 0.012 + 0.435 * 0.0075 + 0.0004;
  // fixed blade (region 0..256, 396..506) and moving cutter (256..512, 420..490) riding on it
  cut.push(plane(0.042, 0.030, [0, 396, 256, 506], 0, 0, yb, zb, tilt));
  cut.push(plane(0.042, 0.0191, [256, 420, 512, 490], 0.0089, 0.0014, yb, zb, tilt));
  // hair caught on the blade, hanging over the front
  const hair = new THREE.BufferGeometry();
  const hv = [
    0.006, 0.1842, 0.0300, 0.0105, 0.1848, 0.0303, 0.012, 0.166, 0.0322,
    -0.013, 0.1845, 0.0302, -0.0085, 0.1849, 0.0304, -0.018, 0.170, 0.0322,
    -0.002, 0.1838, 0.0298, 0.001, 0.1842, 0.0300, -0.004, 0.174, 0.0315,
  ];
  const hu = [];
  for (let i = 0; i < 9; i++) {
    const k = i % 3;
    hu.push((k === 2 ? (P.hair[0] + P.hair[2]) / 2 + (i - 2) * 3 : P.hair[0] + 4 + i * 6 + k * 3) / S, 1 - (k === 2 ? P.hair[3] - 1 : P.hair[1] + 2) / S);
  }
  hair.setAttribute("position", new THREE.Float32BufferAttribute(hv, 3));
  hair.setAttribute("uv", new THREE.Float32BufferAttribute(hu, 2));
  hair.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  hair.computeVertexNormals();
  cut.push(hair);

  const group = new THREE.Group();
  const m1 = new THREE.Mesh(mergeGeometries(solid), body);
  const m2 = new THREE.Mesh(mergeGeometries(cut), blade);
  group.add(m1, m2);
  group.name = "hair-clipper";
  return group;
}
