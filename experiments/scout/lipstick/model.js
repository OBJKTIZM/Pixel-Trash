import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Lipstick found as junk: black base, worn brass swivel and cup, a leaning,
// dusty, chipped red bullet, and the brass cap lying on its flat side beside it.
const SEG = 10;
const TEX = 512;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Atlas regions in pixels: black plastic, brass, wax, misc (four 128 squares)
const REG = {
  black: [0, 0, 256, 256],
  brass: [256, 0, 512, 256],
  wax: [0, 256, 256, 512],
  top: [256, 256, 384, 384],
  dark: [384, 256, 512, 384],
  label: [256, 384, 384, 512],
  grime: [384, 384, 512, 512],
};
function uvRect([x0, y0, x1, y1]) {
  return { u0: x0 / TEX, u1: x1 / TEX, v0: 1 - y1 / TEX, v1: 1 - y0 / TEX };
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rng(7);
  const clip = (reg, fn) => {
    const [x0, y0, x1, y1] = reg;
    g.save();
    g.beginPath();
    g.rect(x0, y0, x1 - x0, y1 - y0);
    g.clip();
    g.translate(x0, y0);
    fn(x1 - x0, y1 - y0);
    g.restore();
  };
  const speckle = (w, h, n, cols, a, s) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = a * (0.4 + R());
      g.fillStyle = cols[(R() * cols.length) | 0];
      const z = 0.5 + R() * s;
      g.fillRect(R() * w, R() * h, z, z);
    }
    g.globalAlpha = 1;
  };
  const blotch = (w, h, n, col, a, rmin, rmax) => {
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, r = rmin + R() * (rmax - rmin);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, col);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = a * (0.5 + R() * 0.5);
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  };
  const scratches = (w, h, n, col, a, len, vertical) => {
    g.strokeStyle = col;
    g.lineWidth = 0.8;
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, l = len * (0.3 + R());
      const ang = vertical ? Math.PI / 2 + (R() - 0.5) * 0.5 : R() * Math.PI;
      g.globalAlpha = a * (0.4 + R() * 0.6);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l);
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  const edgeWear = (w, h, col, a) => {
    // the ten corners of the faceted body: u = k/10 (offset by half a face)
    g.fillStyle = col;
    for (let k = 0; k < 11; k++) {
      const x = ((k + 0.5 - 0.5) / SEG) * w; // corners sit at i/SEG
      for (let y = 0; y < h; y += 3) {
        if (R() < 0.55) {
          g.globalAlpha = a * (0.4 + R() * 0.6);
          g.fillRect(x - 1 - R() * 1.5, y, 2 + R() * 2.5, 2 + R() * 6);
        }
      }
    }
    g.globalAlpha = 1;
  };

  // --- black plastic base
  clip(REG.black, (w, h) => {
    g.fillStyle = "#1c1b1d";
    g.fillRect(0, 0, w, h);
    blotch(w, h, 10, "#3a3834", 0.5, 20, 60);
    speckle(w, h, 1800, ["#2d2c2f", "#0c0c0d", "#444247"], 0.8, 1.5);
    // gold lettering, squashed to suit the stretched mapping
    g.save();
    g.translate(w * 0.55, h * 0.5);
    g.scale(1, 0.45);
    g.textAlign = "center";
    g.fillStyle = "#b39650";
    g.font = "bold 30px Arial, sans-serif";
    g.fillText("VELVET", 0, -6);
    g.font = "bold 22px Arial, sans-serif";
    g.fillStyle = "#a88c48";
    g.fillText("ROSE  No.14", 0, 30);
    g.restore();
    // ink rubbed away
    g.globalCompositeOperation = "source-atop";
    blotch(w, h, 14, "#1c1b1d", 0.8, 8, 22);
    g.globalCompositeOperation = "source-over";
    scratches(w, h, 70, "#9a9890", 0.45, 40, false);
    scratches(w, h, 20, "#c9c6bc", 0.6, 22, false);
    edgeWear(w, h, "#7a7872", 0.35);
    blotch(w, h, 6, "#8a7a5c", 0.3, 20, 50); // dust
    // grime toward the bottom
    const gr = g.createLinearGradient(0, h * 0.75, 0, h);
    gr.addColorStop(0, "rgba(60,48,30,0)");
    gr.addColorStop(1, "rgba(60,48,30,0.55)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });

  // --- brass
  clip(REG.brass, (w, h) => {
    g.fillStyle = "#8a6a2b";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      g.fillStyle = R() < 0.5 ? "#b08e44" : "#6d5120";
      g.globalAlpha = 0.18;
      g.fillRect(x, 0, 1 + R() * 2, h);
    }
    g.globalAlpha = 1;
    blotch(w, h, 22, "#3a2810", 0.8, 18, 60); // tarnish
    blotch(w, h, 16, "#4f7d68", 0.6, 6, 22);   // verdigris
    blotch(w, h, 6, "#7a3a1c", 0.5, 8, 26);    // rust-orange corrosion
    blotch(w, h, 8, "#b8a888", 0.35, 20, 50);   // dust
    speckle(w, h, 900, ["#e5cb7e", "#3b2a10"], 0.6, 1.5);
    scratches(w, h, 90, "#e8d595", 0.55, 30, false);
    scratches(w, h, 30, "#2c2010", 0.5, 25, false);
    edgeWear(w, h, "#d6bd72", 0.3);
    // ring marks
    g.fillStyle = "#2a1d0a";
    for (const y of [h * 0.46, h * 0.48, h * 0.94]) {
      g.globalAlpha = 0.35;
      g.fillRect(0, y, w, 2);
    }
    g.globalAlpha = 1;
  });

  // --- lipstick wax
  clip(REG.wax, (w, h) => {
    g.fillStyle = "#661722";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 3) {
      g.fillStyle = R() < 0.5 ? "#9d3342" : "#5a111b";
      g.globalAlpha = 0.25;
      g.fillRect(x, 0, 1 + R() * 3, h);
    }
    g.globalAlpha = 1;
    blotch(w, h, 8, "#b14a58", 0.5, 20, 50);
    blotch(w, h, 20, "#b9a68e", 0.45, 15, 50); // dust film
    blotch(w, h, 6, "#4a3a2a", 0.5, 10, 30);
    blotch(w, h, 5, "#3a0b12", 0.6, 8, 20);
    speckle(w, h, 900, ["#9a8e7c", "#2a0a0f", "#6a5a48"], 0.6, 1.5); // grit
    scratches(w, h, 25, "#d9a9ad", 0.5, 40, true);
    // cracks and the chipped corner dark
    g.strokeStyle = "#2a070c";
    g.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      let x = R() * w, y = h * (0.35 + R() * 0.2);
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (R() - 0.5) * 12;
        y -= 6 + R() * 8;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // lighter dull band where the chamfer is
    const gr = g.createLinearGradient(0, 0, 0, h * 0.25);
    gr.addColorStop(0, "rgba(190,120,125,0.45)");
    gr.addColorStop(1, "rgba(190,120,125,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h * 0.25);
  });

  // --- bullet top face (planar mapped)
  clip(REG.top, (w, h) => {
    g.fillStyle = "#74202e";
    g.fillRect(0, 0, w, h);
    blotch(w, h, 4, "#a54553", 0.5, 20, 45);
    blotch(w, h, 6, "#3d0d15", 0.5, 8, 25);
    blotch(w, h, 10, "#a8957e", 0.4, 12, 35);
    scratches(w, h, 20, "#b97a84", 0.5, 60, false);
    speckle(w, h, 250, ["#8a7c6a", "#2a0a0f"], 0.6, 1.4);
  });
  // --- inside of cap
  clip(REG.dark, (w, h) => {
    g.fillStyle = "#0e0c0c";
    g.fillRect(0, 0, w, h);
    blotch(w, h, 5, "#3a1a1a", 0.6, 20, 40);
    speckle(w, h, 300, ["#2a2020", "#000"], 0.8, 1.5);
  });
  // --- sticker on the base's underside
  clip(REG.label, (w, h) => {
    g.fillStyle = "#1c1b1d";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#cfc6ad";
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.4, 0, Math.PI * 2);
    g.fill();
    blotch(w, h, 6, "#7a6a48", 0.6, 10, 30);
    g.fillStyle = "#2a2622";
    g.textAlign = "center";
    g.font = "bold 18px Arial, sans-serif";
    g.fillText("ROSE", w / 2, h / 2 - 6);
    g.font = "bold 22px Arial, sans-serif";
    g.fillText("No.14", w / 2, h / 2 + 18);
    scratches(w, h, 14, "#5a5040", 0.7, 25, false);
  });
  // --- grime (cup rim)
  clip(REG.grime, (w, h) => {
    g.fillStyle = "#5b4620";
    g.fillRect(0, 0, w, h);
    blotch(w, h, 8, "#1f160a", 0.7, 10, 30);
    blotch(w, h, 5, "#8a5f6a", 0.5, 8, 18); // old lipstick smear
    speckle(w, h, 400, ["#d8c080", "#241a0a"], 0.6, 1.5);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Build a revolved band set from profile rows. Each pair of rows is its own
// strip, so steps stay hard-edged and curves smooth. Winding follows the
// profile direction: moving up the side or inward on a top face looks outward.
function revolve(rows, reg, o = {}) {
  const { u0, u1, v0, v1 } = uvRect(REG[reg]);
  const pos = [], uv = [], idx = [];
  const planar = !!o.planar;
  const Rmax = Math.max(...rows.map((r) => r.r));
  const parts = [];
  for (let k = 0; k < rows.length - 1; k++) {
    const rowsPair = [rows[k], rows[k + 1]];
    const base = pos.length / 3;
    for (let j = 0; j < 2; j++) {
      const row = rowsPair[j];
      for (let i = 0; i <= SEG; i++) {
        const th = 2 * Math.PI * (i / SEG - 0.5) - Math.PI / SEG;
        let x = row.r * Math.sin(th), y = row.y, z = row.r * Math.cos(th);
        if (row.f) [x, y, z] = row.f(i, x, y, z);
        pos.push(x, y, z);
        if (planar) {
          uv.push(u0 + (0.5 + (row.r * Math.sin(th)) / Rmax / 2) * (u1 - u0),
                  v0 + (0.5 - (row.r * Math.cos(th)) / Rmax / 2) * (v1 - v0));
        } else {
          uv.push(u0 + (i / SEG) * (u1 - u0), v0 + row.v * (v1 - v0));
        }
      }
    }
    const A = (i) => base + i, B = (i) => base + SEG + 1 + i;
    for (let i = 0; i < SEG; i++) {
      if (rowsPair[0].r > 0) idx.push(A(i), A(i + 1), B(i + 1));
      if (rowsPair[1].r > 0) idx.push(A(i), B(i + 1), B(i));
    }
    parts.push({ base, centreA: rowsPair[0].r === 0, centreB: rowsPair[1].r === 0 });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // close the seam: average the first and last column of each ring
  const n = g.attributes.normal;
  for (const p of parts) {
    for (let j = 0; j < 2; j++) {
      const a = p.base + j * (SEG + 1), b = a + SEG;
      if ((j === 0 && p.centreA) || (j === 1 && p.centreB)) continue;
      const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z);
      n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return g;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.2 });

  // ---------- the lipstick tube
  const dent = (i, x, y, z) => (i === 4 ? [x * 0.88, y - 0.0007, z * 0.88] : [x, y, z]);
  const tube = [
    // black base: bottom disc, bottom chamfer, side, top chamfer
    revolve([{ r: 0, y: 0, v: 0 }, { r: 0.0092, y: 0, v: 0 }], "black", { planar: false }),
    revolve([
      { r: 0.0092, y: 0, v: 0, f: dent }, { r: 0.0105, y: 0.0015, v: 0.05, f: dent },
      { r: 0.0105, y: 0.0305, v: 0.95 }, { r: 0.0100, y: 0.032, v: 1 },
    ], "black"),
    // brass swivel + top step
    revolve([
      { r: 0.0100, y: 0.032, v: 0 }, { r: 0.0100, y: 0.044, v: 0.45 },
      { r: 0.0088, y: 0.044, v: 0.45 },
    ], "brass"),
    // cup
    revolve([
      { r: 0.0088, y: 0.044, v: 0.52 }, { r: 0.0088, y: 0.0585, v: 1 },
    ], "brass"),
    revolve([{ r: 0.0088, y: 0.0585, v: 0 }, { r: 0.0078, y: 0.0585, v: 1 }], "grime", { planar: true }),
  ];
  // bullet: leans a little in its cup, slanted cut, one chipped corner
  const k = 0.7;
  const tilt = (rise, chip) => (i, x, y, z) => [x, y - k * z + rise - (chip && i === 3 ? 0.0028 : 0), z];
  const bullet = [
    revolve([
      { r: 0.0079, y: 0.0575, v: 0 }, { r: 0.0079, y: 0.0735, v: 0.8, f: tilt(0, true) },
      { r: 0.0067, y: 0.0745, v: 1, f: tilt(0.0012, true) },
    ], "wax"),
    revolve([
      { r: 0.0067, y: 0.0745, v: 0, f: tilt(0.0012, true) },
      { r: 0, y: 0.0757, v: 0 },
    ], "top", { planar: true }),
  ];
  const lean = new THREE.Matrix4().makeTranslation(0, 0.0575, 0)
    .multiply(new THREE.Matrix4().makeRotationZ(-0.07))
    .multiply(new THREE.Matrix4().makeTranslation(0, -0.0575, 0));
  bullet.forEach((b) => b.applyMatrix4(lean));
  const tubeGeo = mergeGeometries([...tube, ...bullet]);
  tubeGeo.translate(-0.02, 0, 0);

  // ---------- the cap, on its flat side, open end toward the viewer
  const capParts = [
    revolve([{ r: 0.0098, y: 0, v: 0 }, { r: 0.0112, y: 0, v: 0.02 }], "brass"),
    revolve([{ r: 0.0112, y: 0, v: 0.02 }, { r: 0.0112, y: 0.0515, v: 0.98 }], "brass"),
    revolve([{ r: 0.0112, y: 0.0515, v: 0.98 }, { r: 0.0100, y: 0.052, v: 1 }], "brass"),
    revolve([{ r: 0.0100, y: 0.052, v: 1 }, { r: 0, y: 0.052, v: 1 }], "brass", {}),
    revolve([{ r: 0, y: 0.0004, v: 0 }, { r: 0.0098, y: 0.0004, v: 0 }], "dark", { planar: true }),
  ];
  // dent in the cap's side
  const capGeo = mergeGeometries(capParts);
  const cp = capGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const y = cp.getY(i);
    if (y > 0.02 && y < 0.03 && cp.getX(i) < -0.008) cp.setX(i, cp.getX(i) * 0.9);
  }
  capGeo.computeBoundingBox();
  capGeo.rotateX(-Math.PI / 2);
  capGeo.translate(0, 0.0112 * Math.cos(Math.PI / SEG), 0);
  capGeo.rotateY(-0.5);
  capGeo.translate(0.036, 0, 0.012);

  const group = new THREE.Group();
  group.name = "lipstick";
  const m1 = new THREE.Mesh(tubeGeo, mat);
  m1.name = "tube";
  const m2 = new THREE.Mesh(capGeo, mat);
  m2.name = "cap";
  group.add(m1, m2);
  return group;
}
