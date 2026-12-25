import * as THREE from "three";

// Flatbed scanner, 290 x 450 x 70 mm, found in an empty office.
const S = 1024;
const R = { // atlas regions in px: x, y, w, h
  lid: [0, 0, 464, 632],
  glass: [472, 0, 384, 552],
  frame: [864, 0, 160, 552],
  strip: [472, 560, 464, 96],
  mat: [0, 640, 288, 384],
  sideL: [296, 664, 720, 64],
  sideR: [296, 736, 720, 64],
  front: [296, 808, 464, 48],
  back: [296, 864, 464, 56],
  cav: [296, 928, 240, 96],
  lamp: [544, 928, 240, 40],
  under: [800, 928, 224, 96],
};

// outline of the break across the glass, [x, z]
const HA = [0.008, 0.150], HJ1 = [0.058, 0.124], HJ2 = [0.054, 0.090], HB = [0.120, 0.034];
let seed = 41;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");

  const dab = (x, y, r, col, a, sx = 1, sy = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
  };
  const clip = (reg, fn) => {
    g.save();
    g.beginPath();
    g.rect(...reg);
    g.clip();
    g.translate(reg[0], reg[1]);
    fn(reg[2], reg[3]);
    g.restore();
  };
  // cloud of small faint dabs round a point: soft ragged stain
  const cloud = (cx, cy, rx, ry, n, col, a, r0, r1) => {
    for (let i = 0; i < n; i++) {
      const t = rnd() * 6.283, d = Math.pow(rnd(), 0.6);
      dab(cx + Math.cos(t) * d * rx, cy + Math.sin(t) * d * ry, rr(r0, r1), col, a * rr(0.5, 1));
    }
  };
  const base = (reg, col, uneven = 1) => clip(reg, (w, h) => {
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
    const n = Math.ceil((w * h) / 2600);
    for (let i = 0; i < n; i++)
      dab(rnd() * w, rnd() * h, rr(24, 70), rnd() < 0.5 ? "90,90,84" : "226,226,218", 0.075 * uneven);
  });
  // a moulded seam or slot: dark above-line, light lip below
  const seam = (x0, y0, x1, y1, w = 2) => {
    g.lineCap = "round";
    g.lineWidth = w;
    g.strokeStyle = "rgba(55,54,48,0.6)";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = "rgba(232,231,222,0.55)";
    const vert = x0 === x1;
    const o = w / 2 + 0.7;
    g.beginPath();
    g.moveTo(x0 + (vert ? o : 0), y0 + (vert ? 0 : o));
    g.lineTo(x1 + (vert ? o : 0), y1 + (vert ? 0 : o));
    g.stroke();
  };

  const PLASTIC = "#a2a49e";

  // ---- lid top: yellowing, heavy along the window side and back, front-left left plain
  base(R.lid, "#a5a7a1", 1.25);
  clip(R.lid, (w, h) => {
    // one slow, soft change of tone
    const gr = g.createLinearGradient(w, 0, w * 0.12, h * 0.82);
    gr.addColorStop(0, "rgba(146,134,96,0.86)");
    gr.addColorStop(0.42, "rgba(152,142,108,0.6)");
    gr.addColorStop(0.72, "rgba(158,150,122,0.16)");
    gr.addColorStop(1, "rgba(158,150,122,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    cloud(w * 0.82, h * 0.2, 150, 170, 90, "134,116,74", 0.12, 18, 60);
    cloud(w * 0.92, h * 0.68, 60, 190, 60, "128,112,76", 0.13, 14, 42);
    cloud(w * 0.45, h * 0.07, 200, 50, 40, "128,114,82", 0.12, 14, 40);
    // grime gathered at the twisted corner and along the back hinge
    cloud(w - 8, h - 6, 74, 62, 90, "92,80,58", 0.11, 6, 22);
    cloud(w - 4, h * 0.82, 16, 110, 45, "90,80,60", 0.14, 4, 14);
    cloud(w * 0.78, h - 3, 110, 10, 40, "90,80,60", 0.14, 4, 12);
    cloud(w * 0.5, 8, 230, 9, 80, "88,82,66", 0.13, 4, 13);
    // stress whitening where it twisted
    for (let i = 0; i < 14; i++) dab(w - 74 + i * 4.6, h - 8 - i * 4.4, rr(5, 11), "222,218,200", 0.16);
    // raised centre panel, moulded
    const rrect = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect(x, y, ww, hh, r); };
    g.lineWidth = 3;
    g.strokeStyle = "rgba(236,234,224,0.55)";
    rrect(30, 46, w - 60, h - 84, 22); g.stroke();
    g.strokeStyle = "rgba(62,56,42,0.45)";
    rrect(32, 49, w - 60, h - 84, 22); g.stroke();
    // hinge recesses at the back
    for (const x of [62, w - 122]) {
      g.fillStyle = "rgba(60,58,50,0.55)";
      g.fillRect(x, 6, 60, 16);
      g.fillStyle = "rgba(205,204,194,0.8)";
      g.fillRect(x + 6, 6, 48, 9);
      seam(x, 23, x + 60, 23, 1.5);
    }
    g.font = "600 25px Helvetica, Arial, sans-serif";
    g.textAlign = "center";
    g.fillStyle = "rgba(238,236,226,0.6)";
    g.fillText("t a v e l l", w / 2, h - 67);
    g.fillStyle = "rgba(78,78,72,0.78)";
    g.fillText("t a v e l l", w / 2, h - 69);
  });

  // ---- glass (canvas bottom = front edge; 240 x 345 mm)
  clip(R.glass, (w, h) => {
    g.fillStyle = "#27302f";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++)
      dab(rnd() * w, rnd() * h, rr(30, 80), rnd() < 0.5 ? "14,20,20" : "70,82,80", 0.1);
    // dust haze, thicker toward the front edge
    const gr = g.createLinearGradient(0, h, 0, h * 0.5);
    gr.addColorStop(0, "rgba(154,156,146,0.46)");
    gr.addColorStop(0.3, "rgba(150,152,144,0.18)");
    gr.addColorStop(1, "rgba(150,152,144,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    cloud(w * 0.2, h - 8, 130, 26, 110, "164,164,152", 0.1, 5, 20);
    cloud(16, h * 0.75, 20, 130, 50, "160,160,150", 0.1, 5, 18);
    // tide line: where standing water dried; dirt piled on its edge
    const edge = (u) => h - 40 + 12 * Math.sin(u * 4.3 + 0.6) + 8 * Math.sin(u * 11.7) - Math.pow(Math.max(0, u - 0.25), 1.6) * 150;
    for (let x = 0; x < w; x += 3) { // dried film below the line
      const y = edge(x / w);
      for (let k = 0; k < 3; k++) dab(x + rr(-5, 5), y + rr(6, 70), rr(9, 20), "142,140,116", 0.065);
    }
    for (let x = 0; x < w; x += 1.3) {
      const u = x / w, y = edge(u);
      const s = 0.55 + 0.45 * Math.sin(u * 23 + 2) * Math.sin(u * 7.1);
      dab(x + rr(-2, 2), y + rr(-2, 2), 3 + 6 * s * rr(0.6, 1.3), "190,180,144", 0.32 + 0.3 * s);
      if (rnd() < 0.45) dab(x, y + rr(3, 14), rr(3, 8), "160,154,128", 0.14);
    }
    // break edge and hairlines (matches the hole in the mesh)
    const px = (X) => ((X + 0.12) / 0.24) * w;
    const py = (Z) => ((Z + 0.195) / 0.345) * h;
    const P = [HA, HJ1, HJ2, HB].map((p) => [px(p[0]), py(p[1])]);
    g.lineCap = "round";
    for (const [lw, col] of [[18, "rgba(150,178,168,0.35)"], [9, "rgba(186,208,196,0.95)"], [3, "rgba(226,236,226,0.95)"]]) {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.stroke();
    }
    const crack = (pts, w0) => {
      for (let i = 0; i < pts.length - 1; i++) {
        g.strokeStyle = `rgba(184,202,194,${0.85 - i * 0.18})`;
        g.lineWidth = Math.max(0.7, w0 * (1 - i / (pts.length - 1)));
        g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke();
      }
    };
    crack([P[1], [P[1][0] - 40, P[1][1] - 22], [P[1][0] - 78, P[1][1] - 31], [P[1][0] - 135, P[1][1] - 58], [P[1][0] - 168, P[1][1] - 63]], 3.4);
    crack([P[2], [P[2][0] - 14, P[2][1] - 48], [P[2][0] - 36, P[2][1] - 82], [P[2][0] - 44, P[2][1] - 128]], 2.8);
  });

  // ---- frame round the glass, the button strip, sides
  base(R.frame, PLASTIC);
  clip(R.frame, (w, h) => cloud(w / 2, h - 20, 80, 40, 60, "88,84,70", 0.1, 6, 18));

  base(R.strip, "#9ea09a");
  clip(R.strip, (w, h) => {
    seam(0, 9, w, 9, 2.5);
    g.textAlign = "center";
    const btn = (x, r, label) => {
      g.fillStyle = "rgba(48,46,40,0.75)";
      g.beginPath(); g.ellipse(x, 40, r + 4, r + 4, 0, 0, 7); g.fill();
      g.fillStyle = "rgba(226,226,216,0.9)";
      g.beginPath(); g.ellipse(x, 42.5, r + 1, r + 1, 0, 0, 7); g.fill();
      g.fillStyle = "#8f918c";
      g.beginPath(); g.ellipse(x, 40, r, r, 0, 0, 7); g.fill();
      dab(x + 2, 43, r, "80,70,48", 0.35);
      g.fillStyle = "rgba(50,50,45,0.9)";
      g.font = "700 14px Helvetica, Arial, sans-serif";
      g.fillText(label, x, 79);
    };
    btn(218, 16, "SCAN");
    btn(274, 16, "COPY");
    btn(330, 16, "MAIL");
    btn(412, 19, "POWER");
    g.fillStyle = "#3f473a";
    g.fillRect(372, 34, 9, 13);
    g.fillStyle = "rgba(54,54,48,0.85)";
    g.font = "700 28px Helvetica, Arial, sans-serif";
    g.textAlign = "left";
    g.fillText("tavell", 24, 49);
    g.font = "600 13px Helvetica, Arial, sans-serif";
    g.fillText("FB 1200  COLOUR", 25, 72);
    cloud(4, h - 8, 30, 24, 30, "84,76,58", 0.14, 4, 14);
    cloud(w - 6, h - 6, 40, 26, 35, "84,76,58", 0.14, 4, 14);
  });

  for (const key of ["sideL", "sideR", "front", "back"]) {
    base(R[key], "#9c9e98");
    clip(R[key], (w, h) => {
      // grime settled low, soft
      for (let i = 0; i < w / 4; i++) dab(rnd() * w, h - rr(-2, 6), rr(5, 14), "82,76,60", 0.13);
      seam(0, Math.round(h * 0.52), w, Math.round(h * 0.52), 2.5);
    });
  }
  clip(R.back, (w) => {
    g.fillStyle = "#3a3a36";
    g.fillRect(70, 8, 34, 17);
    g.fillRect(124, 11, 20, 13);
    g.beginPath(); g.arc(178, 17, 9, 0, 7); g.fill();
    seam(70, 27, 104, 27, 1.5);
    seam(124, 27, 144, 27, 1.5);
  });
  clip(R.sideR, (w, h) => cloud(w - 40, h, 90, 26, 60, "86,76,54", 0.12, 5, 16));

  // ---- underside of lid: white backing mat, gone grey
  base(R.mat, "#b9b8ae");
  clip(R.mat, (w, h) => {
    g.strokeStyle = "rgba(96,94,82,0.7)";
    g.lineWidth = 4;
    g.strokeRect(17, 20, w - 34, h - 40);
    cloud(w - 30, h - 30, 90, 90, 80, "128,116,86", 0.11, 8, 26);
  });

  // ---- inside the break
  clip(R.cav, (w, h) => {
    g.fillStyle = "#4a4c46";
    g.fillRect(0, 0, w, h);
    cloud(w / 2, h * 0.75, w / 2, h / 2, 90, "128,126,110", 0.14, 5, 20);
    cloud(w / 2, h * 0.2, w / 2, h / 3, 40, "20,22,20", 0.2, 8, 22);
    // pale cut edge of the glass at the top of the walls
    g.fillStyle = "#a9bfb4";
    g.fillRect(0, 0, w, 15);
    g.fillStyle = "rgba(230,240,232,0.8)";
    g.fillRect(0, 0, w, 5);
  });
  clip(R.lamp, (w, h) => {
    g.fillStyle = "#5f625a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#7b867b";
    g.fillRect(0, 12, w, 13);
    g.fillStyle = "rgba(160,174,156,0.65)";
    g.fillRect(0, 15, w, 4);
    cloud(w / 2, h / 2, w / 2, h / 2, 60, "96,92,72", 0.14, 4, 12);
  });
  base(R.under, "#8f908a");

  // fine grain on the plastic, finer and fainter on glass
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y += 2)
    for (let x = 0; x < S; x += 2) {
      const k = 1 + (rnd() - 0.5) * 0.085;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const o = ((y + j) * S + x + i) * 4;
          d[o] *= k; d[o + 1] *= k; d[o + 2] *= k;
        }
    }
  g.putImageData(img, 0, 0);
  return c;
}

// ---- geometry
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// uv of a point in a region, from fractions (s to the right, t downwards)
const UV = (key, s, t) => {
  const [x, y, w, h] = R[key];
  const cl = (v) => Math.min(1, Math.max(0, v));
  return [(x + 1 + cl(s) * (w - 2)) / S, 1 - (y + 1 + cl(t) * (h - 2)) / S];
};

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // pts: corners; uvs: matching; out: rough outward direction; nf: optional smooth normal function
  tri(pts, uvs, out, nf) {
    const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0]));
    if (n.lengthSq() < 1e-14) return;
    let order = [0, 1, 2];
    if (n.dot(out) < 0) { order = [0, 2, 1]; n.negate(); }
    n.normalize();
    for (const i of order) {
      this.p.push(pts[i].x, pts[i].y, pts[i].z);
      const m = nf ? nf(pts[i]) : n;
      this.n.push(m.x, m.y, m.z);
      this.u.push(...uvs[i]);
    }
  }
  poly(pts, uvf, out, nf) { // convex fan
    for (let i = 1; i < pts.length - 1; i++) {
      const t = [pts[0], pts[i], pts[i + 1]];
      this.tri(t, t.map(uvf), out, nf);
    }
  }
  flat(pts2, y, uvf) { // any simple polygon lying level, facing up; pts2 = [x,z]
    const faces = THREE.ShapeUtils.triangulateShape(pts2.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const f of faces) {
      const t = f.map((i) => V(pts2[i][0], y, pts2[i][1]));
      this.tri(t, t.map(uvf), V(0, 1, 0));
    }
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0 });
  const glassMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0 });

  const group = new THREE.Group();
  group.name = "scanner";

  // ---------- base
  const b = new Builder();
  const W = 0.145, C = 0.005;
  // side profile [z, y, is top edge]
  const P = [
    [-0.225, 0.004], [-0.219, 0], [0.213, 0], [0.225, 0.008],
    [0.225, 0.019, 1], [0.221, 0.023, 1], [0.165, 0.034, 1], [-0.220, 0.034, 1], [-0.225, 0.029, 1],
  ];
  const inner = (i, s) => V(s * (P[i][2] ? W - C : W), P[i][1], P[i][0]);
  const outer = (i, s) => V(s * W, P[i][2] ? P[i][1] - C : P[i][1], P[i][0]);
  // which strip of the atlas each face of the profile uses
  const faceUV = (i) => (p) => {
    const across = (p.x + W) / (2 * W);
    if (i === 5) return UV("strip", across, (p.z - 0.165) / 0.056);
    if (i === 3 || i === 4) return UV("front", across, (0.025 - p.y) / 0.025);
    if (i === 7 || i === 8) return UV("back", 1 - across, (0.034 - p.y) / 0.034);
    if (i === 1) return UV("under", across, (p.z + 0.225) / 0.45);
    return UV("front", across, 0.9);
  };
  const cz = 0.0, cy = 0.017;
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    if (i === 6) continue; // the top deck, made below
    const out = V(0, (P[i][1] + P[j][1]) / 2 - cy, ((P[i][0] + P[j][0]) / 2 - cz) * 0.09);
    b.poly([inner(i, -1), inner(i, 1), inner(j, 1), inner(j, -1)], faceUV(i), out);
  }
  for (const s of [-1, 1]) {
    const key = s < 0 ? "sideL" : "sideR";
    const uv = (p) => UV(key, s < 0 ? (p.z + 0.225) / 0.45 : (0.225 - p.z) / 0.45, (0.034 - p.y) / 0.034);
    b.poly(P.map((_, i) => outer(i, s)), uv, V(s, 0, 0));
    for (let i = 0; i < P.length; i++) { // chamfer down the top side edge
      const j = (i + 1) % P.length;
      const q = [inner(i, s), inner(j, s), outer(j, s), outer(i, s)];
      const top = (p) => i === 5 ? UV("strip", (p.x + W) / (2 * W), (p.z - 0.165) / 0.056) : UV("frame", 0.3, (p.z + 0.225) / 0.45);
      const out = V(s, 1, 0);
      b.tri([q[0], q[1], q[2]], [q[0], q[1], q[2]].map(top), out);
      b.tri([q[0], q[2], q[3]], [q[0], q[2], q[3]].map(top), out);
    }
  }

  // top deck round the glass
  const Y = 0.034, YG = 0.0305, YF = 0.010;
  const gx = 0.120, z0 = -0.195, z1 = 0.150;
  const ox = W - C, oz0 = -0.220, oz1 = 0.165;
  const deckUV = (p) => UV("frame", (p.x + ox) / (2 * ox), (p.z - oz0) / (oz1 - oz0));
  const O = [V(-ox, Y, oz0), V(ox, Y, oz0), V(ox, Y, oz1), V(-ox, Y, oz1)];
  const I = [V(-gx, Y, z0), V(gx, Y, z0), V(gx, Y, z1), V(-gx, Y, z1)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.poly([O[i], O[j], I[j], I[i]], deckUV, V(0, 1, 0));
  }
  // the hole: front right corner of the glass
  const A = [HA[0], z1], J1 = HJ1, J2 = HJ2, B = [gx, HB[1]];
  // short step from deck to glass
  const wall = (a, c, y0, y1, uvf, out) => {
    b.poly([V(a[0], y0, a[1]), V(c[0], y0, c[1]), V(c[0], y1, c[1]), V(a[0], y1, a[1])], uvf, out);
  };
  const stepUV = (p) => UV("frame", 0.5 + (p.y - Y) * 20, 0.9);
  wall([-gx, z0], [gx, z0], Y, YG, stepUV, V(0, 0, 1));
  wall([-gx, z0], [-gx, z1], Y, YG, stepUV, V(1, 0, 0));
  wall([gx, z0], B, Y, YG, stepUV, V(-1, 0, 0));
  wall([-gx, z1], A, Y, YG, stepUV, V(0, 0, -1));
  // cavity walls
  const cavUV = (top, s0, s1, a, c) => (p) => {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const f = Math.hypot(p.x - a[0], p.z - a[1]) / len;
    return UV("cav", s0 + (s1 - s0) * f, (top - p.y) / (top - YF));
  };
  const darkUV = (p) => UV("cav", (p.x + p.z) * 3, 0.35 + ((Y - p.y) / (Y - YF)) * 0.6);
  wall(B, [gx, z1], Y, YF, darkUV, V(-1, 0, 0));
  wall([gx, z1], A, Y, YF, darkUV, V(0, 0, -1));
  wall(A, J1, YG, YF, cavUV(YG, 0, 0.33, A, J1), V(1, 0, 1));
  wall(J1, J2, YG, YF, cavUV(YG, 0.33, 0.66, J1, J2), V(1, 0, 0));
  wall(J2, B, YG, YF, cavUV(YG, 0.66, 1, J2, B), V(1, 0, 1));
  b.flat([B, [gx, z1], A, J1, J2], YF, (p) => UV("cav", (p.x - 0.008) / 0.112, 0.3 + ((p.z - 0.034) / 0.116) * 0.7));
  // lamp bar, its left end meeting the broken side
  const xAt = (z) => { // x of the broken edge at depth z
    const [a, c] = z >= J1[1] ? [A, J1] : [J1, J2];
    return a[0] + ((a[1] - z) / (a[1] - c[1])) * (c[0] - a[0]);
  };
  const lz0 = 0.098, lz1 = 0.123, LY = 0.021;
  const lampUV = (p) => UV("lamp", (p.x - 0.008) / 0.112, p.y > LY - 0.001 ? (p.z - lz0) / (lz1 - lz0) : 0.95);
  b.poly([V(xAt(lz0), LY, lz0), V(gx, LY, lz0), V(gx, LY, lz1), V(xAt(lz1), LY, lz1)], lampUV, V(0, 1, 0));
  for (const [z, s] of [[lz0, -1], [lz1, 1]]) wall([xAt(z), z], [gx, z], LY, YF, lampUV, V(0, 0, s));

  group.add(b.mesh(plastic, "body"));

  // ---------- glass
  const gl = new Builder();
  gl.flat([[-gx, z0], [gx, z0], B, J2, J1, A, [-gx, z1]], YG, (p) => UV("glass", (p.x + gx) / (2 * gx), (p.z - z0) / (z1 - z0)));
  group.add(gl.mesh(glassMat, "glass"));

  // ---------- lid, hinged at the back, its front right corner twisted up
  const l = new Builder();
  const zh = -0.220, zf = 0.155, T = 0.008, TE = 0.0045, ch = 0.0045;
  const lift = (x, z) => {
    const s = Math.max(0, (z - zh) / (zf - zh));
    return 0.0085 * s + 0.0268 * s * s * Math.pow((x + W) / (2 * W), 3);
  };
  const xs = [-W, -0.005, 0.085, W], zs = [zh, -0.050, 0.070, zf];
  const xt = [-W + ch, xs[1], xs[2], W - ch], zt = [zh, zs[1], zs[2], zf - ch];
  const at = (x, z, h) => V(x, Y + lift(x, z) + h, z);
  const normalAt = (sign) => (p) => {
    const e = 0.004;
    const dx = (lift(Math.min(W, p.x + e), p.z) - lift(Math.max(-W, p.x - e), p.z)) / (Math.min(W, p.x + e) - Math.max(-W, p.x - e));
    const dz = (lift(p.x, p.z + e) - lift(p.x, p.z - e)) / (2 * e);
    return V(-dx, 1, -dz).normalize().multiplyScalar(sign);
  };
  const topUV = (p) => UV("lid", (p.x + W) / (2 * W), (p.z - zh) / (zf - zh));
  const matUV = (p) => UV("mat", (p.x + W) / (2 * W), (p.z - zh) / (zf - zh));
  const cell = (q, uvf, out, nf) => {
    for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) l.tri(t, t.map(uvf), out, nf);
  };
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 3; k++) {
      cell([at(xt[i], zt[k], T), at(xt[i + 1], zt[k], T), at(xt[i + 1], zt[k + 1], T), at(xt[i], zt[k + 1], T)], topUV, V(0, 1, 0), normalAt(1));
      cell([at(xs[i], zs[k], 0), at(xs[i + 1], zs[k], 0), at(xs[i + 1], zs[k + 1], 0), at(xs[i], zs[k + 1], 0)], matUV, V(0, -1, 0), normalAt(-1));
    }
  const edgeUV = (p) => UV("lid", (p.x + W) / (2 * W), (p.z - zh) / (zf - zh));
  const lipUV = (p) => UV("frame", 0.5 + (p.y - Y) * 4, (p.z - zh) / (zf - zh));
  for (let k = 0; k < 3; k++)
    for (const [i, it, s] of [[0, 0, -1], [3, 3, 1]]) {
      cell([at(xt[it], zt[k], T), at(xt[it], zt[k + 1], T), at(xs[i], zs[k + 1], TE), at(xs[i], zs[k], TE)], edgeUV, V(s, 1, 0));
      cell([at(xs[i], zs[k], TE), at(xs[i], zs[k + 1], TE), at(xs[i], zs[k + 1], 0), at(xs[i], zs[k], 0)], lipUV, V(s, 0, 0));
    }
  for (let i = 0; i < 3; i++) {
    cell([at(xt[i], zt[3], T), at(xt[i + 1], zt[3], T), at(xs[i + 1], zs[3], TE), at(xs[i], zs[3], TE)], edgeUV, V(0, 1, 1));
    const fUV = (p) => UV("frame", (p.x + W) / (2 * W), 0.3 + (p.y - Y) * 3);
    cell([at(xs[i], zs[3], TE), at(xs[i + 1], zs[3], TE), at(xs[i + 1], zs[3], 0), at(xs[i], zs[3], 0)], fUV, V(0, 0, 1));
    // back edge, taking in the chamfered ends
    const pts = [at(xs[i], zh, 0), at(xs[i + 1], zh, 0)];
    pts.push(at(xs[i + 1], zh, i === 2 ? TE : T));
    if (i === 2) pts.push(at(xt[3], zh, T));
    if (i === 0) pts.push(at(xt[0], zh, T), at(xs[0], zh, TE));
    else pts.push(at(xs[i], zh, T));
    l.poly(pts, fUV, V(0, 0, -1));
  }
  const lid = l.mesh(plastic, "lid");
  lid.geometry.translate(0, -Y, -zh);
  lid.position.set(0, Y, zh);
  group.add(lid);

  return group;
}
