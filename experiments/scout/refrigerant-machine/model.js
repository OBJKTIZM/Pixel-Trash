// Refrigerant recovery machine, junk from an abandoned garage. One canvas atlas.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = 1024;

/* ---------- atlas ---------- */
const R = {
  front: [0, 0, 384, 640], side: [400, 0, 264, 640], panel: [680, 0, 340, 250],
  gaugeL: [680, 262, 164, 164], gaugeH: [856, 262, 164, 164],
  wheel: [680, 438, 164, 164], tank: [0, 656, 512, 352],
  body: [528, 656, 96, 96], rubber: [640, 656, 96, 96], red: [752, 656, 96, 96], blue: [864, 656, 96, 96],
  steel: [528, 768, 96, 96], alu: [640, 768, 96, 96], dim: [752, 768, 96, 96], pump: [864, 768, 96, 96],
  copper: [528, 880, 96, 96], edge: [640, 880, 96, 96], glass: [752, 880, 96, 96], bezel: [864, 880, 96, 96],
};
const COL = {
  body: "#4b5866", rubber: "#302f2d", red: "#66302a", blue: "#27303a", steel: "#55534f", alu: "#76746e",
  dim: "#24272a", pump: "#3a3935", copper: "#49372c", edge: "#687380", glass: "#535b5b", bezel: "#3f3e3b",
};
const uvIn = (name) => {
  const [x, y, w, h] = R[name];
  return (u, v) => [(x + u * w) / S, 1 - (y + (1 - v) * h) / S];
};
const swatch = (name) => {           // a small patch of one flat material
  const f = uvIn(name);
  return (i = 0) => f([0.2, 0.8, 0.8, 0.2][i % 4], [0.2, 0.2, 0.8, 0.8][i % 4]);
};

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 71;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const fill = (name, col, pad = 8) => {
    const [x, y, w, h] = R[name];
    g.fillStyle = col;
    g.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
  };
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (name, fn) => {
    const [x, y, w, h] = R[name];
    g.save(); g.beginPath(); g.rect(x - 6, y - 6, w + 12, h + 12); g.clip(); fn(x, y, w, h); g.restore();
  };
  const text = (s, x, y, size, col, weight = "bold", align = "center", spacing = 1) => {
    g.fillStyle = col;
    g.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = align; g.textBaseline = "middle"; g.letterSpacing = spacing + "px";
    g.fillText(s, x, y);
    g.letterSpacing = "0px";
  };
  // groove with a soft dark and light side
  const groove = (x0, y0, x1, y1) => {
    g.lineCap = "round";
    g.strokeStyle = "rgba(18,22,28,0.5)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(170,180,190,0.22)"; g.lineWidth = 2;
    const dx = y0 === y1 ? 0 : 2.5, dy = y0 === y1 ? 2.5 : 0;
    g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy); g.stroke();
  };
  const screw = (x, y, r = 5) => {
    g.fillStyle = "rgba(20,22,26,0.55)"; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill();
    g.fillStyle = "#6a6964"; g.beginPath(); g.arc(x, y, r - 0.5, 0, 7); g.fill();
    groove(x - r * 0.6, y, x + r * 0.6, y);
  };

  g.fillStyle = COL.body; g.fillRect(0, 0, S, S);
  for (const k of Object.keys(COL)) fill(k, COL[k]);

  // grime film along the bottom of the cabinet; y of the atlas for a world height
  const py = (y) => 640 * (1 - (y - 0.1) / 0.95);
  const grime = (name) => clip(name, (x, y, w) => {
    const base = py(0.14);
    const gr = g.createLinearGradient(0, py(0.34), 0, base);
    gr.addColorStop(0, "rgba(58,48,36,0)");
    gr.addColorStop(0.55, "rgba(58,48,36,0.22)");
    gr.addColorStop(1, "rgba(48,40,30,0.62)");
    g.fillStyle = gr; g.fillRect(x - 6, py(0.34), w + 12, 660 - py(0.34));
    for (let i = 0; i < 900; i++) {
      const px = x + rnd() * w;
      const hump = 0.6 + 0.4 * Math.sin(px * 0.031 + 1.7) * Math.sin(px * 0.013);
      const t = Math.pow(rnd(), 1.7);
      dab(px, base + 8 - t * 135 * hump, 4 + rnd() * 13, rnd() < 0.3 ? "96,82,58" : "46,38,28", 0.1);
    }
  });

  /* front */
  {
    const fx = (x) => ((x + 0.25) / 0.5) * 384;
    groove(fx(-0.195), py(0.755), fx(0.195), py(0.755));
    groove(fx(-0.195), py(0.485), fx(0.195), py(0.485));
    const ink = "#a29c89";
    text("REFRIGERANT", fx(0.04), py(0.69), 34, ink, "bold", "center", 1);
    text("RECOVERY · RECYCLE", fx(0.04), py(0.648), 21, ink, "bold", "center", 1);
    g.fillStyle = ink; g.fillRect(fx(-0.11), py(0.625), fx(0.19) - fx(-0.11), 4);
    // rating plate
    g.fillStyle = "#8f8a78"; g.fillRect(fx(-0.07), py(0.588), 150, 46);
    text("R-134a  ONLY", fx(-0.07) + 75, py(0.588) + 14, 18, "#2f302e");
    text("MAX 300 psi · 230 V", fx(-0.07) + 75, py(0.588) + 33, 13, "#2f302e", "bold", "center", 0);
    // vent slots, lower left
    for (let i = 0; i < 7; i++) {
      const yy = py(0.40) + i * 17;
      g.fillStyle = "rgba(16,20,26,0.7)"; g.beginPath(); g.roundRect(fx(-0.16), yy, 105, 7, 3.5); g.fill();
      g.fillStyle = "rgba(170,180,190,0.25)"; g.fillRect(fx(-0.16) + 3, yy + 7, 99, 2);
    }
    screw(fx(-0.18), py(0.455)); screw(fx(0.18), py(0.455)); screw(fx(-0.18), py(0.21)); screw(fx(0.18), py(0.735));
    grime("front");
  }
  /* sides and back */
  {
    const [x, , w] = R.side;
    groove(x + 26, py(0.80), x + w - 26, py(0.80));
    groove(x + 26, py(0.265), x + w - 26, py(0.265));
    for (let i = 0; i < 6; i++) {
      const yy = py(0.56) + i * 19;
      g.fillStyle = "rgba(16,20,26,0.7)"; g.beginPath(); g.roundRect(x + 72, yy, 120, 7, 3.5); g.fill();
      g.fillStyle = "rgba(170,180,190,0.25)"; g.fillRect(x + 75, yy + 7, 114, 2);
    }
    screw(x + 34, py(0.77)); screw(x + w - 34, py(0.77)); screw(x + 34, py(0.30)); screw(x + w - 34, py(0.30));
    grime("side");
  }

  /* sloped panel: x -0.235..0.235, slope 0..0.31 */
  {
    const [x, y, w, h] = R.panel;
    const X = (m) => x + ((m + 0.235) / 0.47) * w, Y = (s) => y + h - (s / 0.31) * h;
    g.fillStyle = "rgba(20,22,24,0.6)"; g.beginPath(); g.roundRect(X(-0.205) - 3, Y(0.302) - 3, X(0.205) - X(-0.205) + 6, Y(0.008) - Y(0.302) + 6, 16); g.fill();
    g.fillStyle = "#383a3b"; g.beginPath(); g.roundRect(X(-0.205), Y(0.302), X(0.205) - X(-0.205), Y(0.008) - Y(0.302), 14); g.fill();
    const ink = "#aaa590";
    text("LOW", X(-0.182), Y(0.284), 13, ink); text("HIGH", X(0.18), Y(0.284), 13, ink);
    text("RECOVERY", X(0), Y(0.284), 13, ink);
    for (const s of [-1, 1]) { g.fillStyle = "rgba(12,13,14,0.55)"; g.beginPath(); g.arc(X(s * 0.1), Y(0.198), 52, 0, 7); g.fill(); }
    // display
    g.fillStyle = "#1c1e1d"; g.fillRect(X(-0.078), Y(0.128), X(0.078) - X(-0.078), Y(0.082) - Y(0.128));
    g.fillStyle = "#59664f"; g.fillRect(X(-0.068), Y(0.121), X(0.068) - X(-0.068), Y(0.089) - Y(0.121));
    text("0.00 kg", X(0), Y(0.105), 22, "#28301f", "bold", "center", 2);
    // row of keys, print worn off
    const names = ["VAC", "REC", "CHG", "OIL", "STOP", "OK"];
    for (let i = 0; i < 6; i++) {
      const cx = X(-0.165 + i * 0.066), cy = Y(0.043);
      g.fillStyle = "rgba(10,11,12,0.7)"; g.beginPath(); g.roundRect(cx - 20, cy - 15, 41, 33, 6); g.fill();
      g.fillStyle = i === 4 ? "#6f3a33" : "#8d8877"; g.beginPath(); g.roundRect(cx - 19, cy - 16, 38, 30, 5); g.fill();
      text(names[i], cx, cy - 1, i === 4 ? 12 : 14, i === 4 ? "#b5ac96" : "#23241f", "bold", "center", 0);
      // thumb wear takes the print
      const amount = [0.55, 0.95, 0.8, 0.25, 0.7, 0.9][i];
      const worn = i === 4 ? "128,78,68" : "158,152,134";
      for (let k = 0; k < 26 * amount; k++) dab(cx + (rnd() - 0.5) * 24, cy - 1 + (rnd() - 0.5) * 15, 4 + rnd() * 5, worn, 0.5 * amount);
    }
  }

  /* gauges */
  const dial = (name, accent, max, broken) => {
    const [x, y, w] = R[name];
    const cx = x + w / 2, cy = y + w / 2;
    g.fillStyle = broken ? "#77725f" : "#aaa48f"; g.fillRect(x - 6, y - 6, w + 12, w + 12);
    g.strokeStyle = accent; g.lineWidth = 9;
    g.beginPath(); g.arc(cx, cy, broken ? 68 : 62, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    for (let i = 0; i <= 30; i++) {
      const a = Math.PI * (0.75 + (1.5 * i) / 30), big = i % 5 === 0, out = broken ? 64 : 58;
      g.strokeStyle = "#26261f"; g.lineWidth = big ? 3.5 : 1.5;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * out, cy + Math.sin(a) * out);
      g.lineTo(cx + Math.cos(a) * (out - (big ? 13 : 7)), cy + Math.sin(a) * (out - (big ? 13 : 7))); g.stroke();
      if (i % 10 === 0 || i === 30) text(String((max * i) / 30), cx + Math.cos(a) * 37, cy + Math.sin(a) * 37, 15, "#26261f", "bold", "center", 0);
    }
    text("psi", cx, cy + 36, 13, "#26261f");
    text(name === "gaugeL" ? "LOW" : "HIGH", cx, cy + 53, 13, accent);
    if (broken) {
      for (let i = 0; i < 70; i++) dab(cx + (rnd() - 0.5) * 140, cy + rnd() * 70 - 5, 6 + rnd() * 16, "74,62,44", 0.1);
    } else {
      g.fillStyle = "#1f1f1c";
      const a = Math.PI * 1.08;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
      g.lineTo(cx + Math.cos(a + 1.571) * 6, cy + Math.sin(a + 1.571) * 6);
      g.lineTo(cx - Math.cos(a) * 15, cy - Math.sin(a) * 15);
      g.lineTo(cx + Math.cos(a - 1.571) * 6, cy + Math.sin(a - 1.571) * 6); g.fill();
    }
    g.fillStyle = "#4a4944"; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    if (!broken) {
      const gr = g.createLinearGradient(x, y, x + w, y + w);
      gr.addColorStop(0.15, "rgba(200,210,215,0)"); gr.addColorStop(0.32, "rgba(200,210,215,0.2)"); gr.addColorStop(0.5, "rgba(200,210,215,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 80, 0, 7); g.fill();
      // the bezel of the whole gauge is painted
      g.strokeStyle = "#3f3e3b"; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, 78, 0, 7); g.stroke();
      g.strokeStyle = "rgba(160,160,150,0.45)"; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, 70, 0, 7); g.stroke();
    }
  };
  dial("gaugeL", "#3f5268", 150, false);
  dial("gaugeH", "#7a3b33", 600, true);

  /* rear wheel face */
  {
    const [x, y, w] = R.wheel;
    const cx = x + w / 2, cy = y + w / 2;
    g.fillStyle = COL.rubber; g.fillRect(x - 6, y - 6, w + 12, w + 12);
    const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
    disc(58, "#22211f"); disc(54, "#7b7c77"); disc(43, "#5d5e59"); disc(39, "#72736e"); disc(17, "#4a4a46"); disc(12, "#85827b");
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      g.fillStyle = "#33332f"; g.beginPath(); g.arc(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 6.5, 0, 7); g.fill();
    }
    g.strokeStyle = "rgba(120,116,108,0.3)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 68, 0, 7); g.stroke();
  }

  /* cylinder: u around, v up (y 0.17..0.63) */
  {
    const [x, y, w, h] = R.tank;
    fill("tank", "#6b6d69");
    const Y = (m) => y + h - ((m - 0.17) / 0.46) * h;
    groove(x, Y(0.535), x + w, Y(0.535));
    groove(x, Y(0.205), x + w, Y(0.205));
    const cx = x + w * 0.5;
    g.fillStyle = "#99937f"; g.fillRect(cx - 80, Y(0.47), 160, Y(0.28) - Y(0.47));
    text("R-134a", cx, Y(0.435), 36, "#2e2f2c");
    text("RECOVERY CYLINDER", cx, Y(0.385), 12, "#2e2f2c", "bold", "center", 0);
    text("DOT 400 · TW 7.9 kg", cx, Y(0.352), 11, "#2e2f2c", "normal", "center", 0);
    g.fillStyle = "#6f3a33"; g.fillRect(cx - 80, Y(0.325), 160, 14);
    text("DO NOT OVERFILL", cx, Y(0.298), 13, "#2e2f2c", "bold", "center", 0);
  }

  // pump swatch and copper: a little shading
  dab(R.pump[0] + 30, R.pump[1] + 25, 60, "140,134,120", 0.25);
  dab(R.pump[0] + 70, R.pump[1] + 75, 60, "20,18,14", 0.35);
  for (let i = 0; i < 40; i++) dab(R.dim[0] + rnd() * 96, R.dim[1] + rnd() * 96, 8 + rnd() * 18, "60,56,46", 0.1);

  // slow unevenness and fine grain everywhere
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const lattice = (cell) => {
    const n = Math.ceil(S / cell) + 2, a = Array.from({ length: n * n }, () => rnd() - 0.5);
    return (x, y) => {
      const i = Math.floor(x / cell), j = Math.floor(y / cell);
      let u = x / cell - i, v = y / cell - j;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const p = a[j * n + i], q = a[j * n + i + 1], r = a[(j + 1) * n + i], s = a[(j + 1) * n + i + 1];
      return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v;
    };
  };
  const slow = lattice(70), mid = lattice(24), fine = lattice(2);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = 1 + slow(x, y) * 0.11 + mid(x, y) * 0.04 + fine(x, y) * 0.09;
    const i = (y * S + x) * 4;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- mesh building ---------- */
class Part {
  constructor(name, material, crease = 50) { this.name = name; this.material = material; this.crease = crease; this.p = []; this.t = []; }
  // triangle turned so that it faces the hint direction
  tri(a, b, c, ua, ub, uc, hint) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (hint && n.dot(hint) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    this.p.push(a, b, c); this.t.push(ua, ub, uc);
  }
  quad(a, b, c, d, uv, hint) {
    this.tri(a, b, c, uv[0], uv[1], uv[2], hint);
    this.tri(a, c, d, uv[0], uv[2], uv[3], hint);
  }
  mesh() {
    const cos = Math.cos(THREE.MathUtils.degToRad(this.crease));
    const faces = [], at = new Map();
    const key = (v) => `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`;
    for (let i = 0; i < this.p.length; i += 3) {
      const [a, b, c] = this.p.slice(i, i + 3);
      const n = b.clone().sub(a).cross(c.clone().sub(a)); // area weighted
      faces.push({ n, u: n.clone().normalize() });
      for (const v of [a, b, c]) { const k = key(v); if (!at.has(k)) at.set(k, []); at.get(k).push(faces.length - 1); }
    }
    const pos = [], nor = [], uv = [];
    this.p.forEach((v, i) => {
      const f = faces[Math.floor(i / 3)], n = V(0, 0, 0);
      for (const j of at.get(key(v))) if (faces[j].u.dot(f.u) >= cos) n.add(faces[j].n);
      n.normalize();
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(...this.t[i]);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, this.material);
    m.name = this.name; m.castShadow = m.receiveShadow = true;
    return m;
  }
  // rings of points around an axis; rings = [[along, radius], ...]
  lathe(centre, axis, sides, rings, uvf, phase = 0) {
    const ax = axis.clone().normalize();
    const e1 = Math.abs(ax.y) > 0.99 ? V(1, 0, 0) : V(0, 1, 0).cross(ax).normalize();
    const e2 = ax.clone().cross(e1);
    const pt = (i, [h, r]) => {
      const a = (i / sides) * Math.PI * 2 + phase;
      return centre.clone().addScaledVector(ax, h).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r);
    };
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < sides; i++) {
      const q = [pt(i, rings[k]), pt(i + 1, rings[k]), pt(i + 1, rings[k + 1]), pt(i, rings[k + 1])];
      const [h0, r0] = rings[k], [h1, r1] = rings[k + 1];
      const mid = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25);
      const radial = mid.sub(centre); radial.addScaledVector(ax, -radial.dot(ax)).normalize();
      // outward of the profile when walked from low to high
      const hint = radial.multiplyScalar(h1 - h0).addScaledVector(ax, r0 - r1);
      this.quad(q[0], q[1], q[2], q[3], uvf(k, i), hint);
    }
    return pt;
  }
  cap(pt, sides, ring, dir, uvf) {
    for (let i = 1; i < sides - 1; i++) this.tri(pt(0, ring), pt(i, ring), pt(i + 1, ring), uvf(0), uvf(i), uvf(i + 1), dir);
  }
  tube(points, radius, sides, swName, capStart, capEnd) {
    const tangents = points.map((p, i) => points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize());
    let e1 = V(1, 0, 0).addScaledVector(tangents[0], -tangents[0].x);
    if (e1.lengthSq() < 0.1) e1 = V(0, 1, 0).addScaledVector(tangents[0], -tangents[0].y);
    e1.normalize();
    const rings = points.map((p, i) => {
      e1.addScaledVector(tangents[i], -e1.dot(tangents[i])).normalize();
      const e2 = tangents[i].clone().cross(e1), a1 = e1.clone();
      return Array.from({ length: sides }, (_, s) => {
        const a = (s / sides) * Math.PI * 2 + Math.PI / 4;
        return p.clone().addScaledVector(a1, Math.cos(a) * radius).addScaledVector(e2, Math.sin(a) * radius);
      });
    });
    for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < sides; s++) {
      const t = (s + 1) % sides;
      const q = [rings[i][s], rings[i][t], rings[i + 1][t], rings[i + 1][s]];
      const mid = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25);
      const hint = mid.sub(points[i].clone().add(points[i + 1]).multiplyScalar(0.5));
      const v0 = 0.15 + 0.7 * (s / sides), v1 = 0.15 + 0.7 * ((s + 1) / sides);
      const sw = uvIn(typeof swName === "function" ? swName(i) : swName);
      this.quad(q[0], q[1], q[2], q[3], [sw(0.2, v0), sw(0.2, v1), sw(0.8, v1), sw(0.8, v0)], hint);
    }
    const end = (i, dir) => {
      const sw = uvIn(typeof swName === "function" ? swName(0) : swName);
      for (let s = 1; s < sides - 1; s++) this.tri(rings[i][0], rings[i][s], rings[i][s + 1], sw(0.3, 0.3), sw(0.7, 0.3), sw(0.7, 0.7), dir);
    };
    if (capStart) end(0, tangents[0].clone().negate());
    if (capEnd) end(points.length - 1, tangents[points.length - 1]);
  }
  // box from a centre and three half-axis vectors; skip lists faces left out ("+x", "-y" ...)
  box(c, hx, hy, hz, swName, skip = []) {
    const sw = swatch(swName);
    const P = (i, j, k) => c.clone().addScaledVector(hx, i).addScaledVector(hy, j).addScaledVector(hz, k);
    const faces = {
      "+x": [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], hx, 1], "-x": [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1], hx, -1],
      "+y": [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], hy, 1], "-y": [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], hy, -1],
      "+z": [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], hz, 1], "-z": [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], hz, -1],
    };
    for (const [name, f] of Object.entries(faces)) {
      if (skip.includes(name)) continue;
      this.quad(P(...f[0]), P(...f[1]), P(...f[2]), P(...f[3]), [sw(0), sw(1), sw(2), sw(3)], f[4].clone().multiplyScalar(f[5]));
    }
  }
}

export default function make() {
  const map = paint();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.02 });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.64, metalness: 0.3 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide });
  const parts = [];
  const part = (...a) => { const p = new Part(...a); parts.push(p); return p; };

  /* ---------- cabinet: side outline swept across x with soft side edges ---------- */
  const cab = part("cabinet", plastic, 50);
  // [z, y]
  const P = [[0.248, 0.14], [0.27, 0.165], [0.27, 0.785], [0.247, 0.825], [0.0, 1.015], [-0.09, 1.012], [-0.09, 0.14]];
  const N = P.length;
  const inset = (d) => P.map((p, i) => {
    const a = P[(i + N - 1) % N], b = P[(i + 1) % N];
    const nrm = (u, v) => { const dz = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dz, dy); return [-dy / l, dz / l]; };
    const n0 = nrm(a, p), n1 = nrm(p, b);           // inward for this winding
    const k = d / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
  });
  const Q = inset(0.022);
  const W = 0.235, w = 0.205;
  const front = (v) => uvIn("front")((v.x + 0.25) / 0.5, (v.y - 0.1) / 0.95);
  const sideL = (v) => uvIn("side")((v.z + 0.10) / 0.38, (v.y - 0.1) / 0.95);
  const sideR = (v) => uvIn("side")((0.28 - v.z) / 0.38, (v.y - 0.1) / 0.95);
  const back = (v) => uvIn("side")((0.25 - v.x) / 0.5, (v.y - 0.1) / 0.95);
  const slope = Math.hypot(0.245, 0.19);
  const panel = (v) => uvIn("panel")((v.x + 0.235) / 0.47, Math.hypot(v.z - 0.247, v.y - 0.825) / slope);
  const plain = (v) => uvIn("body")(0.5 + v.x, 0.5 + v.z);
  const segUV = [front, front, front, panel, plain, back, plain];
  const pv = (x, p) => V(x, p[1], p[0]);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const out = V(0, -(P[j][0] - P[i][0]), P[j][1] - P[i][1]).normalize();
    const f = segUV[i];
    const band = (x0, p0, x1, p1, hint) => {
      const q = [pv(x0, p0[i]), pv(x1, p1[i]), pv(x1, p1[j]), pv(x0, p0[j])];
      cab.quad(q[0], q[1], q[2], q[3], q.map(f), hint);
    };
    if (i !== 1) band(-w, P, w, P, out);
    band(-W, Q, -w, P, out.clone().add(V(-0.7, 0, 0)));
    band(w, P, W, Q, out.clone().add(V(0.7, 0, 0)));
  }
  for (const [x, f, dir] of [[-W, sideL, -1], [W, sideR, 1]]) {
    const contour = Q.map((p) => new THREE.Vector2(p[0], p[1]));
    for (const t of THREE.ShapeUtils.triangulateShape(contour, [])) {
      const [a, b, c] = t.map((k) => pv(x, Q[k]));
      cab.tri(a, b, c, f(a), f(b), f(c), V(dir, 0, 0));
    }
  }
  // front face with its lower right corner broken away
  const broke = [[0.012, 0.165], [0.040, 0.243], [0.088, 0.262], [0.100, 0.338], [0.157, 0.352], [0.172, 0.412], [w, 0.425]];
  {
    const outline = [[-w, 0.165], ...broke, [w, 0.785], [-w, 0.785]];
    for (const t of THREE.ShapeUtils.triangulateShape(outline.map((p) => new THREE.Vector2(...p)), [])) {
      const [a, b, c] = t.map((k) => V(outline[k][0], outline[k][1], 0.27));
      cab.tri(a, b, c, front(a), front(b), front(c), V(0, 0, 1));
    }
    // the plastic wall showing along the break
    const sw = swatch("edge");
    for (let i = 0; i < broke.length - 1; i++) {
      const [ax, ay] = broke[i], [bx, by] = broke[i + 1];
      cab.quad(V(ax, ay, 0.27), V(bx, by, 0.27), V(bx, by, 0.262), V(ax, ay, 0.262), [sw(0), sw(1), sw(2), sw(3)], V(by - ay, -(bx - ax), 0));
    }
    // dim cavity behind
    const d = swatch("dim"), uv = [d(0), d(1), d(2), d(3)];
    const x0 = -0.025, x1 = w, y0 = 0.165, y1 = 0.45, z0 = 0.11, z1 = 0.262;
    cab.quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), uv, V(0, 0, 1));
    cab.quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, 0.27), V(x0, y0, 0.27), uv, V(0, 1, 0));
    cab.quad(V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1), uv, V(0, -1, 0));
    cab.quad(V(x0, y0, z0), V(x0, y1, z0), V(x0, y1, z1), V(x0, y0, z1), uv, V(1, 0, 0));
    cab.quad(V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x1, y0, z1), uv, V(-1, 0, 0));
  }

  /* pump seen through the break: motor, head and a copper line */
  const pump = part("pump", metal, 50);
  {
    const sw = swatch("pump");
    const c = V(0.09, 0.225, 0.185);
    const pt = pump.lathe(c, V(1, 0, 0), 8, [[-0.115, 0.055], [0.07, 0.055]], () => [sw(0), sw(1), sw(2), sw(3)]);
    pump.cap(pt, 8, [0.07, 0.055], V(1, 0, 0), sw);
    pump.tube([V(0.10, 0.27, 0.20), V(0.115, 0.38, 0.23), V(0.207, 0.37, 0.22)], 0.011, 3, "copper");
  }

  /* ---------- cart: rear shelf, axle, wheels ---------- */
  const cart = part("cart", metal, 40);
  cart.box(V(0, 0.1525, -0.21), V(0.24, 0, 0), V(0, 0.0175, 0), V(0, 0, 0.12), "steel", ["+z"]);
  cart.box(V(0, 0.125, -0.2), V(0.262, 0, 0), V(0, 0.015, 0), V(0, 0, 0.015), "steel", ["+x", "-x"]);

  const rubber = swatch("rubber");
  const rq = () => [rubber(0), rubber(1), rubber(2), rubber(3)];
  for (const s of [-1, 1]) {
    const wheel = part(s < 0 ? "wheel_left" : "wheel_right", plastic, 50);
    const n = 14, rad = 0.125, c = V(s * 0.28, rad, -0.2);
    const rings = [[-0.03, 0.115], [0.014, rad], [0.03, 0.106]];
    // a corner at the very bottom so it rests on the ground
    const pt = wheel.lathe(c, V(s, 0, 0), n, rings, rq, Math.PI / 2);
    const face = uvIn("wheel");
    const disc = (i) => { const a = (i / n) * Math.PI * 2 + Math.PI / 2; return face(0.5 + 0.49 * Math.cos(a), 0.5 + 0.49 * Math.sin(a)); };
    wheel.cap(pt, n, rings[2], V(s, 0, 0), disc);
    wheel.cap(pt, n, rings[0], V(-s, 0, 0), disc);
  }

  for (const s of [-1, 1]) {
    const cs = part(s < 0 ? "caster_left" : "caster_right", metal, 40);
    const x = s * 0.17, z = 0.19;
    const n = 8, c = V(x, 0.052, z - 0.022);
    const rings = [[-0.021, 0.052], [0.021, 0.052]];
    const phase = Math.PI / 2;
    const pt = cs.lathe(c, V(1, 0, 0), n, rings, rq, phase);
    cs.cap(pt, n, rings[0], V(-1, 0, 0), rubber);
    cs.cap(pt, n, rings[1], V(1, 0, 0), rubber);
    // pressed hood over the wheel, swivel flange against the cabinet floor
    cs.box(V(x, 0.115, z - 0.008), V(0.027, 0, 0), V(0, 0.025, 0), V(0, 0, 0.03), "steel", ["+y"]);
  }

  /* ---------- gas cylinder on the shelf ---------- */
  const tank = part("cylinder", metal, 48);
  {
    const n = 12, c = V(0.124, 0, -0.215);
    const rings = [[0.17, 0.124], [0.57, 0.124], [0.648, 0.076]];
    const t = uvIn("tank");
    const phase = Math.PI * 0.5;
    const probe = tank.p.length;
    const pt = tank.lathe(c, V(0, 1, 0), n, rings, () => [[0, 0], [0, 0], [0, 0], [0, 0]], phase);
    // wrap the label round by position
    const facing = Math.atan2(-1, -0.3); // label towards the back
    for (let i = probe; i < tank.p.length; i += 3) {
      const u = [0, 1, 2].map((k) => {
        const v = tank.p[i + k];
        let a = Math.atan2(v.z - c.z, v.x - c.x) - facing;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        return 0.5 - a / (Math.PI * 2);
      });
      if (Math.max(...u) - Math.min(...u) > 0.5) u.forEach((q, k) => { if (q < 0.5) u[k] = q + 1; });
      // a seam face past the right edge is pulled back into the plain back of the wrap
      if (Math.max(...u) > 1) u.forEach((q, k) => (u[k] = q - (Math.max(...u) - 1)));
      for (let k = 0; k < 3; k++) tank.t[i + k] = t(u[k], (tank.p[i + k].y - 0.17) / 0.47);
    }
    const st = swatch("steel"), al = swatch("alu");
    tank.cap(pt, n, rings[2], V(0, 1, 0), al);
    // valve stem and handwheel
    tank.lathe(V(c.x, 0, c.z), V(0, 1, 0), 4, [[0.648, 0.02], [0.698, 0.02]], () => [st(0), st(1), st(2), st(3)]);
    const sw = swatch("red");
    const hw = tank.lathe(V(c.x, 0, c.z), V(0, 1, 0), 8, [[0.698, 0.04], [0.722, 0.04]], () => [sw(0), sw(1), sw(2), sw(3)]);
    tank.cap(hw, 8, [0.722, 0.04], V(0, 1, 0), sw);
  }

  /* ---------- push handle ---------- */
  const handle = part("handle", metal, 62);
  handle.tube([V(-0.19, 0.90, -0.08), V(-0.18, 1.078, -0.188), V(0.18, 1.078, -0.188), V(0.19, 0.90, -0.08)], 0.021, 4,
    (i) => (i === 1 ? "rubber" : "alu"));

  /* ---------- gauges on the slope ---------- */
  const up = V(0, 0.19, -0.245).normalize();
  const nrm = V(0, 0.245, 0.19).normalize();
  const onPanel = (x, s, h) => V(x, 0.825, 0.247).addScaledVector(up, s).addScaledVector(nrm, h);
  for (const [name, x, broken] of [["gauge_low", -0.1, false], ["gauge_high", 0.1, true]]) {
    const gp = part(name, plastic, 40);
    const n = 12, c = onPanel(x, 0.198, 0);
    const bz = swatch("bezel");
    const bq = () => [bz(0), bz(1), bz(2), bz(3)];
    const inner = broken ? 0.052 : 0.064;
    const rings = [[-0.002, 0.064], [0.038, 0.064], broken ? [0.016, inner] : [0.038, inner]];
    const pt = gp.lathe(c, nrm, n, rings.slice(0, 2), bq);
    // the lip runs inward and down to the dial
    const e1 = V(0, 1, 0).cross(nrm).normalize(), e2 = nrm.clone().cross(e1);
    for (let i = 0; broken && i < n; i++) {
      const q = [pt(i, rings[1]), pt(i + 1, rings[1]), pt(i + 1, rings[2]), pt(i, rings[2])];
      gp.quad(q[0], q[1], q[2], q[3], bq(), nrm);
    }
    const face = uvIn(broken ? "gaugeH" : "gaugeL");
    const dialUV = (i) => {
      const v = pt(i, rings[2]).sub(c);
      return face(0.5 + (v.dot(e1) / inner) * 0.49, 0.5 + (v.dot(e2) / inner) * 0.49);
    };
    gp.cap(pt, n, rings[2], nrm, dialUV);
    if (broken) {
      // what is left of the glass, caught in the bezel
      const sh = part("glass", sheet, 10), gl = swatch("glass");
      const at = (i, r, h) => pt(i * (12 / 14), [h, r]);
      sh.tri(at(1.6, 0.061, 0.035), at(3.6, 0.061, 0.035), at(3.1, 0.034, 0.029), gl(0), gl(1), gl(2), nrm);
      sh.tri(at(3.6, 0.061, 0.035), at(5.0, 0.061, 0.035), at(4.0, 0.047, 0.032), gl(0), gl(1), gl(2), nrm);
      sh.tri(at(8.4, 0.061, 0.035), at(10.4, 0.061, 0.035), at(8.9, 0.033, 0.029), gl(0), gl(1), gl(3), nrm);
    }
  }

  /* ---------- hoses and their fittings ---------- */
  const fit = part("fittings", metal, 40);
  const al = swatch("steel");
  const aq = () => [al(0), al(1), al(2), al(3)];
  const stub = (from, dir, len, r, n = 5) => {
    const pt = fit.lathe(from, dir, n, [[0, r], [len, r]], aq);
    fit.cap(pt, n, [len, r], dir, al);
  };
  const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, "centripetal").getPoints(n);

  // red hose: from its port, over the peg, cut off and hanging straight
  stub(V(-0.09, 0.735, 0.268), V(0, 0, 1), 0.036, 0.023);
  fit.box(V(-0.166, 0.700, 0.288), V(0.014, 0, 0), V(0, 0.008, 0), V(0, 0, 0.02), "steel", ["-z", "-y"]);
  const red = part("hose_red", plastic, 70);
  const redPts = curve([[-0.09, 0.735, 0.296], [-0.11, 0.748, 0.315], [-0.147, 0.740, 0.314], [-0.170, 0.700, 0.308], [-0.174, 0.63, 0.298]], 5);
  redPts.push(V(-0.174, 0.335, 0.296));
  red.tube(redPts, 0.02, 4, "red", false, false);
  {
    // cut end: the dark bore
    const d = swatch("dim"), c = redPts[redPts.length - 1];
    // torn, not sawn: the end ring sits unevenly
    for (const v of red.p) if (Math.abs(v.y - c.y) < 1e-5) v.y += v.x > c.x ? (v.z > c.z ? -0.022 : 0.004) : (v.z > c.z ? -0.006 : 0.012);
    const last = [];
    for (const v of red.p.slice(-24)) if (v.y < c.y + 0.02 && !last.some((q) => q.distanceTo(v) < 1e-4)) last.push(v);
    last.sort((a, b) => Math.atan2(a.z - c.z, a.x - c.x) - Math.atan2(b.z - c.z, b.x - c.x));
    for (let i = 1; i < last.length - 1; i++) red.tri(last[0], last[i], last[i + 1], d(0), d(1), d(2), V(0, -1, 0));
  }

  // blue hose on the side: coiled over a peg, both ends coupled
  stub(V(0.232, 0.755, 0.19), V(1, 0, 0), 0.05, 0.024);
  stub(V(0.232, 0.60, 0.175), V(1, 0, 0), 0.05, 0.024);
  fit.box(V(0.252, 0.748, 0.04), V(0.026, 0, 0), V(0, 0.009, 0), V(0, 0, 0.014), "steel", ["-x", "-y"]);
  const blue = part("hose_blue", plastic, 70);
  blue.tube(curve([[0.262, 0.755, 0.19], [0.262, 0.785, 0.115], [0.263, 0.775, 0.045], [0.262, 0.69, 0.016], [0.262, 0.50, 0.01],
    [0.262, 0.335, 0.045], [0.262, 0.295, 0.11], [0.262, 0.35, 0.168], [0.262, 0.48, 0.18], [0.262, 0.60, 0.175]], 10).map((v) => (v.x += 0.006, v)), 0.023, 4, "blue");

  const turned = new THREE.Group();
  for (const p of parts) turned.add(p.mesh());
  turned.position.z = 0.005;
  const root = new THREE.Group();
  root.name = "refrigerant_machine";
  turned.rotation.y = THREE.MathUtils.degToRad(12);
  root.add(turned);
  return root;
}
