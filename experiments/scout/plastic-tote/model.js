import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const W = 1024;
const K = 4; // points per corner
const N = 4 * K;

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// rounded-rectangle ring, counter-clockwise seen from above, corner 0 at +x +z
function ring(hx, hz, y, r) {
  const pts = [];
  const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let c = 0; c < 4; c++) {
    const cx = cs[c][0] * (hx - r), cz = cs[c][1] * (hz - r);
    for (let k = 0; k < K; k++) {
      const a = c * Math.PI / 2 + k * (Math.PI / 2) / (K - 1);
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
  }
  return pts;
}
function ringCum(r) {
  const cum = [0];
  for (let i = 1; i <= N; i++) {
    const p = r[i - 1], q = r[i % N];
    cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[2] - p[2]));
  }
  return cum;
}

function finish(pos, uvs, idx, facing) {
  let sum = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2];
    const vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const cx = (pos[A] + pos[B] + pos[C]) / 3, cz = (pos[A + 2] + pos[B + 2] + pos[C + 2]) / 3;
    if (facing === "out") sum += nx * cx + nz * cz;
    else if (facing === "in") sum -= nx * cx + nz * cz;
    else if (facing === "up") sum += ny;
    else sum -= ny;
  }
  if (sum < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function loft(r0, r1, facing, uv) {
  const pos = [], uvs = [], idx = [];
  [r0, r1].forEach((r, j) => {
    const cum = ringCum(r), tot = cum[N];
    for (let i = 0; i <= N; i++) {
      const p = r[i % N];
      pos.push(p[0], p[1], p[2]);
      const t = uv(1 - cum[i] / tot, j, p[0], p[1], p[2]);
      uvs.push(t[0], t[1]);
    }
  });
  for (let i = 0; i < N; i++) {
    const a = i, b = i + 1, c = N + 1 + i, d = N + 2 + i;
    idx.push(a, c, b, b, c, d);
  }
  return finish(pos, uvs, idx, facing);
}

function cap(r, facing, uv) {
  const inner = r.map(p => [p[0] * 0.5, p[1], p[2] * 0.5]);
  const g1 = loft(r, inner, facing, uv);
  const y = r[0][1];
  const pos = [0, y, 0], uvs = [...uv(0, 0, 0, y, 0)], idx = [];
  inner.forEach((p, i) => {
    pos.push(p[0], p[1], p[2]);
    uvs.push(...uv(0, 0, p[0], p[1], p[2]));
    idx.push(0, 1 + i, 1 + ((i + 1) % N));
  });
  const g2 = finish(pos, uvs, idx, facing);
  return [g1, g2];
}

const reg = (x0, y0, x1, y1) => (a, b) => [(x0 + a * (x1 - x0)) / W, 1 - (y1 - b * (y1 - y0)) / W];
const BODY = reg(0, 0, 1024, 160);
const MISC = reg(0, 160, 1024, 260);
const INNER = reg(0, 260, 1024, 420);
const LIDTOP = reg(0, 420, 680, 880);
const LIDWALL = reg(0, 880, 1024, 940);

const uvBody = (a, t) => BODY(a, t);
const uvMisc = (a, t) => MISC(a, t);
const uvInner = (a, t) => INNER(a, t);
const uvMiscPlanar = (a, t, x, y, z) => MISC((x + 0.34) / 0.68, (z + 0.23) / 0.46);
const uvInnerPlanar = (a, t, x, y, z) => INNER((x + 0.3) / 0.6, (z + 0.2) / 0.4);
const uvLidTop = (a, t, x, y, z) => LIDTOP((x + 0.34) / 0.68, 1 - (z + 0.23) / 0.46);
const uvLidWall = (a, t) => LIDWALL(a, t);
const uvLidUnder = () => LIDWALL(0.5, 0.5);

function box(w, h, d, x, y, z, uvf) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const t = uvf(uv.getX(i), uv.getY(i));
    uv.setXY(i, t[0], t[1]);
  }
  g.translate(x, y, z);
  g.deleteAttribute("normal");
  return g;
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  const R = rng(11);
  g.fillStyle = "#101010";
  g.fillRect(0, 0, W, W);
  const dabs = (x0, y0, w, h, col, n, amax, sz) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = R() * amax;
      g.fillStyle = col;
      g.fillRect(x0 + R() * w, y0 + R() * h, sz * (0.4 + R()), sz * (0.4 + R()));
    }
    g.globalAlpha = 1;
  };
  const cum = ringCum(ring(0.322, 0.21, 0, 0.04)), tot = cum[N];
  const cornerX = [0, 1, 2, 3].map(c => (1 - (cum[c * K + 1] + cum[c * K + 2]) / 2 / tot) * W);
  const frontX = (1 - (cum[K - 1] + cum[K]) / 2 / tot) * W;

  // body wall strip
  let gr = g.createLinearGradient(0, 0, 0, 160);
  gr.addColorStop(0, "#2d2e30"); gr.addColorStop(0.5, "#202123"); gr.addColorStop(1, "#141415");
  g.fillStyle = gr; g.fillRect(0, 0, W, 160);
  dabs(0, 0, W, 160, "#4a4b4e", 2500, 0.25, 3);
  dabs(0, 0, W, 160, "#000", 2500, 0.35, 3);
  for (let i = 0; i < 64; i++) { // moulded vertical ribs
    const x = i * W / 64;
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x, 26, 4, 118);
    g.fillStyle = "rgba(120,122,126,0.22)"; g.fillRect(x + 4, 26, 2, 118);
  }
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, 18, W, 5); g.fillRect(0, 148, W, 4);
  g.fillStyle = "rgba(120,122,126,0.25)"; g.fillRect(0, 23, W, 2);
  dabs(0, 120, W, 40, "#4a3a2a", 700, 0.3, 6);
  // front moulded print
  g.font = "bold 40px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(150,152,156,0.45)"; g.fillText("HALDEN  60 L", frontX, 89);
  // corner scuffs
  cornerX.forEach(x => {
    for (let i = 0; i < 60; i++) {
      const xx = x + (R() - 0.5) * 44, top = R() < 0.5;
      g.globalAlpha = 0.1 + R() * 0.2; g.strokeStyle = "#8a8c8e"; g.lineWidth = 1 + R() * 2;
      g.beginPath(); const y0 = top ? 22 + R() * 30 : 100 + R() * 55;
      g.moveTo(xx, y0); g.lineTo(xx + (R() - 0.5) * 4, y0 + (top ? 1 : -1) * (10 + R() * 30)); g.stroke();
    }
    g.globalAlpha = 1;
  });
  dabs(0, 140, W, 20, "#7c7e80", 300, 0.3, 4);

  // misc strip (foot, lip, clips, underside)
  g.fillStyle = "#1b1b1c"; g.fillRect(0, 160, W, 100);
  dabs(0, 160, W, 100, "#46474a", 1500, 0.3, 3);
  dabs(0, 160, W, 100, "#000", 1200, 0.4, 3);
  cornerX.forEach(x => dabs(x - 30, 160, 60, 100, "#8b8d90", 220, 0.4, 4));
  dabs(0, 160, W, 100, "#6c6e70", 250, 0.25, 4);
  dabs(0, 230, W, 30, "#4a3a2a", 300, 0.3, 5);

  // inside
  g.fillStyle = "#0a0a0b"; g.fillRect(0, 260, W, 160);
  dabs(0, 260, W, 160, "#2a2219", 2200, 0.35, 8);
  dabs(0, 260, W, 160, "#3a3a38", 900, 0.2, 4);
  dabs(0, 260, W, 160, "#000", 1500, 0.4, 5);

  // lid top
  g.fillStyle = "#c4a42a"; g.fillRect(0, 420, 680, 460);
  dabs(0, 420, 680, 460, "#dfcb6a", 3500, 0.2, 4);
  dabs(0, 420, 680, 460, "#8d7418", 3500, 0.22, 4);
  dabs(0, 420, 680, 460, "#e6dcae", 300, 0.18, 14);
  // recess edge grime
  g.strokeStyle = "rgba(70,55,20,0.5)"; g.lineWidth = 7;
  g.strokeRect(53, 476, 574, 348);
  g.strokeStyle = "rgba(240,225,150,0.35)"; g.lineWidth = 3;
  g.strokeRect(34, 456, 612, 388);
  dabs(54, 478, 572, 30, "#3d3015", 500, 0.3, 6);
  dabs(54, 790, 572, 34, "#3d3015", 500, 0.3, 6);
  // rib shadows
  [560, 650, 740].forEach(y => { g.fillStyle = "rgba(60,45,10,0.3)"; g.fillRect(90, y + 8, 500, 7); });
  // print
  g.font = "bold 34px Arial"; g.fillStyle = "rgba(100,80,20,0.65)";
  g.fillText("HALDEN  60 L", 340, 606);
  g.font = "18px Arial"; g.fillText("STACK  ONLY  WITH  LID  ON", 340, 700);
  // corner scuffs on lid
  [[22, 440], [658, 440], [22, 860], [658, 860]].forEach(([x, y]) => {
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.15 + R() * 0.4; g.strokeStyle = R() < 0.5 ? "#8b8777" : "#3b3626";
      g.lineWidth = 1 + R() * 2; g.beginPath();
      const xx = x + (R() - 0.5) * 70, yy = y + (R() - 0.5) * 50;
      g.moveTo(xx, yy); g.lineTo(xx + (R() - 0.5) * 24, yy + (R() - 0.5) * 24); g.stroke();
    }
    g.globalAlpha = 1;
  });
  // crack at the lifted corner
  g.strokeStyle = "rgba(40,30,10,0.85)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(642, 870); g.lineTo(618, 838); g.lineTo(626, 806); g.lineTo(598, 776); g.lineTo(604, 752); g.stroke();
  g.strokeStyle = "rgba(240,225,150,0.5)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(644, 868); g.lineTo(620, 836); g.lineTo(628, 804); g.lineTo(600, 774); g.stroke();

  // lid wall strip
  g.fillStyle = "#bd9d27"; g.fillRect(0, 880, W, 60);
  dabs(0, 880, W, 60, "#dfcb6a", 800, 0.2, 3);
  dabs(0, 880, W, 60, "#7a6216", 800, 0.3, 3);
  cornerX.forEach(x => dabs(x - 30, 880, 60, 60, "#8b8777", 160, 0.4, 4));
  dabs(0, 925, W, 15, "#4a3a2a", 250, 0.35, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.6, metalness: 0 });

  // ---- body ----
  const A0 = ring(0.262, 0.155, 0.0, 0.03);
  const A1 = ring(0.275, 0.167, 0.014, 0.032);
  const A2 = ring(0.322, 0.210, 0.288, 0.040);
  const B = ring(0.335, 0.222, 0.294, 0.042);
  const C = ring(0.335, 0.222, 0.312, 0.042);
  const E = ring(0.313, 0.200, 0.312, 0.040);
  const F = ring(0.268, 0.157, 0.022, 0.030);
  const G = ring(0.262, 0.150, 0.012, 0.028);
  const body = [
    loft(A0, A1, "out", uvMisc),
    loft(A1, A2, "out", uvBody),
    loft(A2, B, "down", uvMisc),
    loft(B, C, "out", uvMisc),
    loft(C, E, "up", uvMisc),
    loft(E, F, "in", uvInner),
    loft(F, G, "in", uvInner),
    ...cap(G, "up", uvInnerPlanar),
    ...cap(A0, "down", uvMiscPlanar),
  ];
  const bodyGeo = mergeGeometries(body);
  bodyGeo.computeVertexNormals();

  // ---- lid ----
  const y0 = 0.313;
  const L0 = ring(0.335, 0.222, y0, 0.042);
  const L1 = ring(0.335, 0.222, 0.340, 0.042);
  const L2 = ring(0.322, 0.210, 0.355, 0.040);
  const L3 = ring(0.296, 0.184, 0.355, 0.036);
  const L4 = ring(0.288, 0.176, 0.343, 0.034);
  const L0i = ring(0.322, 0.210, y0, 0.040);
  const L1i = ring(0.322, 0.210, 0.340, 0.040);
  const lid = [
    loft(L0, L1, "out", uvLidWall),
    loft(L1, L2, "up", uvLidTop),
    loft(L2, L3, "up", uvLidTop),
    loft(L3, L4, "up", uvLidTop),
    ...cap(L4, "up", uvLidTop),
    loft(L0, L0i, "down", uvLidWall),
    loft(L0i, L1i, "in", uvLidWall),
    ...cap(L1i, "down", uvLidUnder),
  ];
  // ribs along the lid
  [-0.09, 0, 0.09].forEach(z => lid.push(box(0.50, 0.012, 0.014, 0, 0.347, z, (a, b) => LIDTOP(0.5 + a * 0.02, 0.62 + b * 0.02))));
  // clips: [side, z, snapped]
  const cl = (sx, z, snapped) => {
    const x = sx * 0.3415;
    if (!snapped) {
      lid.push(box(0.012, 0.072, 0.07, x, 0.318, z, uvMisc));
      lid.push(box(0.024, 0.008, 0.07, sx * 0.337, 0.286, z, uvMisc));
      lid.push(box(0.016, 0.006, 0.05, sx * 0.341, 0.358, z, uvMisc));
    } else {
      lid.push(box(0.012, 0.018, 0.012, x, 0.344, z - 0.028, uvMisc));
      lid.push(box(0.012, 0.024, 0.012, x, 0.341, z + 0.028, uvMisc));
      lid.push(box(0.012, 0.010, 0.040, x, 0.351, z, uvMisc));
    }
  };
  cl(-1, -0.11, false); cl(-1, 0.11, false);
  cl(1, -0.11, false); cl(1, 0.11, true);
  const lidGeo = mergeGeometries(lid);
  const p = lidGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.max(-1, Math.min(1, p.getX(i) / 0.335)), nz = Math.max(-1, Math.min(1, p.getZ(i) / 0.222));
    p.setY(i, p.getY(i) + 0.016 * (nx + 1) / 2 + 0.012 * Math.max(0, nx * nz));
  }
  lidGeo.computeVertexNormals();
  lidGeo.rotateY(0.03);
  lidGeo.translate(0.006, 0, -0.004);

  const group = new THREE.Group();
  group.add(new THREE.Mesh(bodyGeo, mat));
  group.add(new THREE.Mesh(lidGeo, mat));
  return group;
}
