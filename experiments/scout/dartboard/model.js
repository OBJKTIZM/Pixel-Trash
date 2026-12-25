import * as THREE from "three";

const R = 0.2255, T = 0.038, ZF = T / 2, ZB = -T / 2, D = Math.PI / 180;
const FC = 384, FR = 376, K = FR / R;           // face area in the texture: centre and radius
const NUMS = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const SPLIT = 9;                                 // wedge 17, low on the right

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a);

function texture() {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const grain = (x, y, w, h, n, a) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(235,225,200,${a * 0.6})`;
      g.fillRect(x + rnd() * (w - 2), y + rnd() * (h - 2), rr(1, 2.5), rr(1, 2.5));
    }
  };
  g.fillStyle = "#262624"; g.fillRect(0, 0, 1024, 1024);

  // ---- face
  const ang = a => (a - 90) * D;
  const sector = (r0, r1, a0, a1, col) => {
    g.beginPath(); g.arc(FC, FC, r1 * K, ang(a0), ang(a1)); g.arc(FC, FC, r0 * K, ang(a1), ang(a0), true);
    g.closePath(); g.fillStyle = col; g.fill();
  };
  const black = "#2b2a27", paper = "#9d957d", red = "#733830", green = "#4d5a47";
  g.beginPath(); g.arc(FC, FC, FR + 4, 0, 7); g.fillStyle = "#252523"; g.fill();
  for (let i = 0; i < 20; i++) {
    const a0 = i * 18 - 9, a1 = i * 18 + 9, dk = i % 2 === 0;
    sector(0.016, 0.168, a0, a1, dk ? black : paper);
    sector(0.095, 0.107, a0, a1, dk ? red : green);
    sector(0.156, 0.169, a0, a1, dk ? red : green);
  }
  sector(0.0068, 0.0165, 0, 360, green);
  g.beginPath(); g.arc(FC, FC, 0.0068 * K, 0, 7); g.fillStyle = red; g.fill();
  // wire web
  const web = (dx, col, w) => {
    g.strokeStyle = col; g.lineWidth = w;
    for (const r of [0.0068, 0.0165, 0.095, 0.107, 0.156, 0.169]) { g.beginPath(); g.arc(FC + dx, FC + dx, r * K, 0, 7); g.stroke(); }
    for (let i = 0; i < 20; i++) {
      const a = ang(i * 18 + 9);
      g.beginPath(); g.moveTo(FC + dx + Math.cos(a) * 0.0165 * K, FC + dx + Math.sin(a) * 0.0165 * K);
      g.lineTo(FC + dx + Math.cos(a) * 0.169 * K, FC + dx + Math.sin(a) * 0.169 * K); g.stroke();
    }
  };
  web(1.5, "rgba(0,0,0,0.45)", 2.2); web(0, "#7d7b73", 1.8);
  g.font = "bold 46px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#a39c86";
  NUMS.forEach((n, i) => {
    g.save(); g.translate(FC, FC); g.rotate(i * 18 * D); g.translate(0, -0.192 * K);
    if (i > 5 && i < 15) g.rotate(Math.PI);
    g.fillText(n, 0, 2); g.restore();
  });
  // soft unevenness and bristle grain
  for (let i = 0; i < 260; i++) dab(rr(20, 748), rr(20, 748), rr(20, 60), rnd() < 0.5 ? "0,0,0" : "150,135,105", 0.06);
  grain(8, 8, 752, 752, 26000, 0.13);
  // worn pale and hairy round the bull
  for (let i = 0; i < 260; i++) {
    const a = rnd() * 7, r = Math.pow(rnd(), 0.7) * 0.085 * K;
    dab(FC + Math.cos(a) * r, FC + Math.sin(a) * r * 0.95, rr(8, 24), "158,142,112", 0.14);
  }
  for (let i = 0; i < 2600; i++) {
    const a = rnd() * 7, r = Math.pow(rnd(), 0.65) * 0.1 * K, x = FC + Math.cos(a) * r, y = FC + Math.sin(a) * r;
    g.strokeStyle = rnd() < 0.7 ? `rgba(178,163,128,${rr(0.2, 0.5)})` : "rgba(30,25,18,0.35)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-6, 6), y + rr(-6, 6)); g.stroke();
  }
  for (let i = 0; i < 90; i++) { // old holes
    const a = rnd() * 7, r = Math.pow(rnd(), 0.9) * 0.11 * K;
    dab(FC + Math.cos(a) * r, FC + Math.sin(a) * r, rr(2, 3.2), "15,12,8", 0.7);
  }
  for (let i = 0; i < 650; i++) {
    const t = rnd(), side = rnd() < 0.5 ? -1 : 1;
    const d = 0.064 + t * 0.15, a = (SPLIT * 18 + side * (Math.sin(Math.min(1, (d - 0.064) / 0.08) * 1.57) * 3.6 + rr(-0.3, 1.6))) * D;
    const x = FC + Math.sin(a) * d * K, y = FC - Math.cos(a) * d * K;
    g.strokeStyle = rnd() < 0.55 ? "rgba(168,152,114,0.55)" : "rgba(25,19,10,0.45)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * rr(4, 11) + rr(-4, 4), y - Math.cos(a) * rr(4, 11)); g.stroke();
  }
  // steel band on the face edge, a 20-gon like the outline
  const poly = r => { for (let i = 0; i <= 20; i++) { const a = ang(i * 18 + 9); g[i ? "lineTo" : "moveTo"](FC + Math.cos(a) * r, FC + Math.sin(a) * r); } };
  g.beginPath(); poly(FR + 6); poly(FR - 12); g.fillStyle = "#77756e"; g.fill("evenodd");
  g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,0.5)"; g.beginPath(); poly(FR - 13); g.stroke();
  for (let i = 0; i < 1100; i++) {
    const a = rnd() * 7, low = Math.max(0, Math.sin(a));
    const r = FR - rr(0, 11);
    if (rnd() < 0.35 + 0.65 * low + 0.25 * Math.sin(a * 3 + 1)) dab(FC + Math.cos(a) * r, FC + Math.sin(a) * r, rr(4, 11), "96,68,48", 0.3);
  }
  // damp stain rising from the bottom edge
  g.save(); g.beginPath(); g.arc(FC, FC, FR + 4, 0, 7); g.clip();
  g.globalCompositeOperation = "multiply";
  for (let i = 0; i < 80; i++) { // overlapping soft clouds, higher in the middle
    const x = rr(70, 700), h = 545 + (x - 360) * (x - 360) * 0.0008;
    const y = rr(h, 775), rad = rr(35, 80);
    dab(x, y, rad, "112,88,50", 0.36);
    if (y < h + 55) for (let k = 0; k < 30; k++) dab(x + rr(-rad, rad) * 0.8, y - rad * rr(0.1, 0.65), rr(5, 13), "122,88,42", 0.3);
  }
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 420; i++) { // ragged tide edge, soft
    const x = rr(90, 660), h = 548 + (x - 360) * (x - 360) * 0.0008 + 14 * Math.sin(x * 0.031) + 9 * Math.sin(x * 0.083);
    dab(x, h + rr(-9, 14), rr(6, 13), "92,68,34", 0.13);
  }
  g.restore();

  // ---- back of board: dull pressed card
  g.fillStyle = "#6b5f4b"; g.fillRect(772, 4, 248, 248);
  for (let i = 0; i < 90; i++) dab(rr(800, 990), rr(30, 225), rr(15, 30), rnd() < 0.5 ? "30,24,14" : "150,135,105", 0.1);
  for (let i = 0; i < 500; i++) dab(rr(790, 1000), rr(175, 236), rr(6, 15), "30,24,12", 0.1);
  grain(772, 4, 248, 248, 2500, 0.15);
  // ---- steel band wall: y 780..844, x runs once round from the top
  g.fillStyle = "#74726b"; g.fillRect(0, 776, 1024, 72);
  for (let i = 0; i < 2400; i++) {
    const x = rr(10, 1014), low = Math.max(0, 1 - Math.abs(x - 512) / 260);
    const y = rnd() < 0.5 ? rr(786, 806) : rr(806, 838);
    if (rnd() < 0.3 + low + 0.25 * Math.sin(x * 0.03)) dab(x, y, rr(4, 10), "92,66,46", 0.24);
  }
  for (let i = 0; i < 700; i++) dab(rr(330, 694), rr(785, 840), rr(5, 12), "35,27,18", 0.1);
  g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, 814, 1024, 2);
  g.fillStyle = "rgba(220,215,200,0.18)"; g.fillRect(0, 816, 1024, 2);
  grain(0, 778, 1024, 68, 3000, 0.12);
  // ---- wood: x 772..1020, y 264..470, grain along x
  g.fillStyle = "#6d604d"; g.fillRect(772, 260, 248, 214);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rnd() < 0.6 ? "rgba(35,26,16,0.25)" : "rgba(170,155,125,0.2)";
    g.fillRect(rr(772, 940), rr(262, 470), rr(30, 80), rr(1, 2.5));
  }
  // ---- split bristle fibres, running out from the middle: x 772..1020, y 484..730
  g.fillStyle = "#2a2217"; g.fillRect(772, 480, 248, 256);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(20,14,6,0.5)" : `rgba(122,108,78,${rr(0.15, 0.45)})`;
    g.fillRect(rr(772, 1008), rr(482, 732), rr(5, 16), rr(1, 2.2));
  }
  // ---- dart swatches: 100 px squares along the bottom
  ["#6d6b67", "#565450", "#6a3731", "#a0967c", "#4b5866"].forEach((col, i) => {
    g.fillStyle = col; g.fillRect(i * 128, 870, 128, 128); grain(i * 128, 870, 128, 128, 500, 0.12);
    for (let k = 0; k < 14; k++) dab(i * 128 + rr(30, 98), rr(900, 968), rr(10, 28), "70,50,30", 0.14);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// a small mesh builder; uv given in texture pixels
function mesh(name, mat, fill) {
  const P = [], N = [], U = [];
  const tri = (p, uv, out, n) => {
    const f = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    const o = f.dot(out) < 0 ? [0, 2, 1] : [0, 1, 2];
    f.normalize(); if (f.dot(out) < 0) f.negate();
    for (const i of o) {
      P.push(p[i].x, p[i].y, p[i].z);
      const m = n ? n[i] : f; N.push(m.x, m.y, m.z);
      U.push(uv[i][0] / 1024, 1 - uv[i][1] / 1024);
    }
  };
  fill(tri);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const polar = (r, a, z) => V(r * Math.sin(a * D), r * Math.cos(a * D), z);

function disc(mat) {
  return mesh("board", mat, tri => {
    const face = p => [FC + p.x * K, FC - p.y * K];
    const back = p => [896 - p.x / R * 118, 128 - p.y / R * 118];
    const rim = i => i * 18 + 9;
    const front = V(0, 0, 1), rear = V(0, 0, -1);
    const A = polar(R, SPLIT * 18 - 9, ZF), B = polar(R, SPLIT * 18 + 9, ZF), mid = SPLIT * 18;
    const tip = polar(0.066, mid, ZF);
    // front: one fan from the split's inner tip
    for (let k = 0; k < 19; k++) {
      const p = polar(R, rim(SPLIT + k), ZF), q = polar(R, rim(SPLIT + k + 1), ZF);
      tri([tip, p, q], [tip, p, q].map(face), front);
    }
    // swollen, split wedge
    const chord = R * Math.cos(9 * D), end = (off, z) => polar(chord / Math.cos(off * D), mid + off, z);
    const La = polar(0.15, mid - 3.6, ZF + 0.008), Lb = polar(0.135, mid + 3.0, ZF + 0.007);
    const Ea = end(-4.2, ZF + 0.005), Eb = end(3.8, ZF + 0.004);
    const F = polar(0.14, mid, ZF - 0.009), Fe = end(0, ZF - 0.011);
    for (const s of [[A, tip, La], [A, La, Ea], [B, tip, Lb], [B, Lb, Eb]]) tri(s, s.map(face), front);
    const along = (p, side) => [780 + Math.hypot(p.x, p.y) * 1000, 600 + side * (10 + (ZF + 0.007 - p.z) * 5000)];
    for (const [L, E, s] of [[La, Ea, -1], [Lb, Eb, 1]]) {
      const out = polar(1, mid - s * 90, 0.6);
      for (const t of [[tip, L, F], [L, E, Fe], [L, Fe, F]]) tri(t, t.map(p => along(p, p === F || p === Fe ? s * 0.1 : s)), out);
    }
    const down = polar(1, mid, 0);
    for (const t of [[A, Ea, Fe], [A, Fe, B], [Fe, Eb, B]]) tri(t, t.map(p => along(p, (p.x - Fe.x) * 30)), down);
    // back
    for (let k = 1; k < 19; k++) {
      const t = [polar(R, rim(0), ZB), polar(R, rim(k), ZB), polar(R, rim(k + 1), ZB)];
      tri(t, t.map(back), rear);
    }
    // steel band
    for (let i = 0; i < 20; i++) {
      const a0 = i * 18 - 9, a1 = a0 + 18, n0 = polar(1, a0, 0), n1 = polar(1, a1, 0);
      const u0 = (i * 18) / 360 * 1008 + 8, u1 = u0 + 1008 / 20;
      const p = [polar(R, a0, ZF), polar(R, a1, ZF), polar(R, a1, ZB), polar(R, a0, ZB)];
      const uv = [[u0, 782], [u1, 782], [u1, 842], [u0, 842]], n = [n0, n1, n1, n0];
      for (const k of [[0, 1, 2], [0, 2, 3]]) tri(k.map(j => p[j]), k.map(j => uv[j]), polar(1, i * 18, 0), k.map(j => n[j]));
    }
  });
}

const SW = i => [64 + i * 128, 934];
const swatch = (i, k) => [SW(i)[0] + [-40, 40, 40, -40][k % 4], SW(i)[1] + [-40, -40, 40, 40][k % 4]];

function dart(name, mat, flight, torn) {
  return mesh(name, mat, tri => {
    const lathe = (rings, sides, col) => {
      for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
        const a0 = i / sides * 360, a1 = (i + 1) / sides * 360;
        const [z0, r0] = rings[j], [z1, r1] = rings[j + 1];
        const p = [polar(r0, a0, z0), polar(r0, a1, z0), polar(r1, a1, z1), polar(r1, a0, z1)];
        const n = [polar(1, a0, 0), polar(1, a1, 0), polar(1, a1, 0), polar(1, a0, 0)];
        const out = polar(1, (a0 + a1) / 2, 0);
        for (const k of r0 ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 3]]) tri(k.map(q => p[q]), k.map(q => swatch(col, q)), out, k.map(q => n[q]));
      }
    };
    lathe([[-0.004, 0], [0.018, 0.0022]], 3, 0);
    lathe([[0.016, 0.0028], [0.026, 0.0062], [0.064, 0.0062], [0.076, 0.0032]], 6, 0);
    lathe([[0.074, 0.0032], [0.132, 0.0024]], 3, 1);
    for (let i = 0; i < 4; i++) {
      const a = 45 + i * 90, at = (r, z) => polar(r, a, z), side = polar(1, a + 90, 0);
      const p = [at(0.001, 0.104), at(0.024, 0.126), at(0.024, 0.154), at(0.001, 0.146)];
      if (torn && i === 0) { // ragged root left behind
        tri([p[0], at(0.008, 0.114), p[3]], [swatch(flight, 0), swatch(flight, 1), swatch(flight, 3)], side);
        continue;
      }
      for (const k of [[0, 1, 2], [0, 2, 3]]) tri(k.map(q => p[q]), k.map(q => swatch(flight, q)), side);
    }
  });
}

export default function make() {
  const map = texture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0.08 });
  const thin = new THREE.MeshStandardMaterial({ map, roughness: 0.65, metalness: 0.25, side: THREE.DoubleSide });

  const lean = new THREE.Group();
  lean.rotation.x = -15 * D;
  lean.position.y = R * Math.cos(9 * D) * 0 + 0.3;
  lean.add(disc(mat));
  const stick = (name, flight, torn, pos, rx, ry, roll) => {
    const d = dart(name, thin, flight, torn);
    d.position.set(pos[0], pos[1], ZF); d.rotation.set(rx, ry, roll, "YXZ"); lean.add(d);
  };
  stick("dart 1", 2, false, [-0.032, 0.034], -0.2, -0.6, 0.15);
  stick("dart 2", 4, true, [0.038, 0.014], 0.3, 0.75, -0.1);

  // drop the board so that it stands on its back bottom edge
  lean.updateMatrix();
  let low = Infinity;
  for (let i = 0; i < 20; i++) low = Math.min(low, polar(R, i * 18 + 9, ZB).applyMatrix4(lean.matrix).y);
  lean.position.y -= low; lean.updateMatrix();

  const stub = mesh("stub", mat, tri => {
    const at = (x, y) => V(x, y, ZB).applyMatrix4(lean.matrix);
    const a = [at(-0.028, -0.055), at(0.028, -0.055), at(0.028, -0.115), at(-0.028, -0.115)];
    const z = a[3].z;
    const b = [V(-0.028, 0, z - 0.125), V(0.028, 0, z - 0.125), V(0.028, 0, z - 0.06), V(-0.028, 0, z - 0.06)];
    const c = [...a, ...b].reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(8);
    const quad = (p, uv) => {
      const out = p.reduce((s, q) => s.add(q), V(0, 0, 0)).divideScalar(4).sub(c);
      for (const k of [[0, 1, 2], [0, 2, 3]]) tri(k.map(j => p[j]), k.map(j => uv[j]), out);
    };
    const side = y => [[780, y], [780, y + 45], [1010, y + 45], [1010, y]];
    quad([a[0], a[1], b[1], b[0]], side(268));            // top slope
    quad([a[3], a[2], b[2], b[3]], side(318));            // under
    quad([a[0], a[3], b[3], b[0]], side(368));
    quad([a[1], a[2], b[2], b[1]], side(420));
    quad(b, [[780, 270], [830, 270], [830, 320], [780, 320]]); // foot
  });

  const all = new THREE.Group();
  all.add(lean, stub);
  all.rotation.y = 20 * D;
  const out = new THREE.Group(); out.name = "dartboard"; out.add(all);
  out.updateMatrixWorld(true);
  const mid = new THREE.Box3().setFromObject(out, true).getCenter(V(0, 0, 0));
  all.position.set(-mid.x, 0, -mid.z);
  return out;
}
