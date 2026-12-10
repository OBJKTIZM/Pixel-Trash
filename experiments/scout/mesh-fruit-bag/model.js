import * as THREE from "three";

// Mesh fruit bag, found empty and stretched: a limp twisted net sleeve closed at a clip.
// One flat-ish sleeve mesh (rings of 4 points) + a small clip box, one 512 texture whose
// alpha is the net. The label band, clip and a dried leaf are solid pixels in the same texture.

function hash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) {
  return vnoise(x, y, s) * 0.5 + vnoise(x * 2, y * 2, s + 1) * 0.3 + vnoise(x * 4, y * 4, s + 2) * 0.2;
}
function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- shape
// ring: x along the sleeve, z sideways, w half-width, t half-thickness, tw twist (deg), sk skew of ridge, wind
const RINGS = [
  { x: -0.140, z: 0.000, w: 0.006, t: 0.006, tw: 0,  sk: 0,    wind: 0.0 },  // gathered at the clip
  { x: -0.106, z: 0.003, w: 0.021, t: 0.006, tw: 5,  sk: 0.1,  wind: 0.05 }, // end of label band
  { x: -0.068, z: 0.010, w: 0.040, t: 0.010, tw: 12, sk: -0.3, wind: 0.2 },
  { x: -0.028, z: 0.021, w: 0.044, t: 0.008, tw: 24, sk: 0.4,  wind: 0.4 },
  { x: 0.004,  z: 0.020, w: 0.016, t: 0.013, tw: 85, sk: 0,    wind: 0.5 },  // wrung-out twist
  { x: 0.040,  z: 0.006, w: 0.038, t: 0.008, tw: 28, sk: -0.35, wind: 0.7 },
  { x: 0.092,  z: -0.008, w: 0.052, t: 0.009, tw: 14, sk: 0.3,  wind: 0.9 },
  { x: 0.136,  z: -0.016, w: 0.046, t: 0.006, tw: 6,  sk: -0.2, wind: 1.0 },  // open, frayed end
];
const NR = RINGS.length;
const V_TOP = 72 / 512; // sleeve uses canvas rows 72..512; clip strip rows 0..56
const VSPAN = 1 - V_TOP;

function buildGeometry() {
  const pos = [], uv = [], col = [], idx = [];
  // ring centres + cumulative length for u
  const cen = RINGS.map((r) => new THREE.Vector3(r.x, 0, r.z));
  const cum = [0];
  for (let i = 1; i < NR; i++) cum.push(cum[i - 1] + cen[i].distanceTo(cen[i - 1]));
  const U = cum.map((c) => c / cum[NR - 1]);
  RINGS.forEach((r, i) => {
    const th = (r.tw * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
    const R = [r.w * c, r.w * s];
    const T = [-r.t * s + r.sk * r.w * c, r.t * c + r.sk * r.w * s];
    const pts = [R, T, [-R[0], -R[1]], [-T[0], -T[1]]];
    let minY = Infinity;
    pts.forEach((p) => (minY = Math.min(minY, p[1])));
    const yc = -minY;
    for (let j = 0; j <= 4; j++) {
      const p = pts[j % 4];
      pos.push(r.x, yc + p[1], r.z + p[0]);
      uv.push(U[i], (j / 4) * VSPAN);
      col.push(r.wind, 0, 0);
    }
  });
  for (let i = 0; i < NR - 1; i++)
    for (let j = 0; j < 4; j++) {
      const a = i * 5 + j, b = a + 1, c = a + 5, d = a + 6;
      idx.push(a, c, b, b, c, d);
    }
  // clip: a small box clamped on the gathered neck (5 faces, no underside)
  const base = pos.length / 3;
  const cx = -0.1475, cw = 0.0065, cz = 0.0125, y0 = 0.0, y1 = 0.009;
  const corners = [];
  for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) corners.push([cx + sx * cw, sy ? y1 : y0, sz * cz]);
  // faces with their own points so each gets the clip patch
  const faces = [
    [[1, 0, 0], [0, 1, 0], [0, 1, 1]].length && null,
  ];
  const box = (ax, ay, az, bx, by, bz, cx2, cy2, cz2, dx, dy, dz) => {
    const b0 = pos.length / 3;
    pos.push(ax, ay, az, bx, by, bz, cx2, cy2, cz2, dx, dy, dz);
    const u0 = 0.05, u1 = 0.38, v0 = 1 - 48 / 512, v1 = 1 - 8 / 512;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let k = 0; k < 4; k++) col.push(0, 0, 0);
    idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
  };
  const x0 = cx - cw, x1 = cx + cw, z0 = -cz, z1 = cz;
  box(x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1);          // top
  box(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);          // +z side
  box(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);          // -z side
  box(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);          // outer end
  box(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);          // inner end
  void base; void faces; void corners;

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); // wind mask: red 0 pinned .. 1 flaps
  g.setIndex(idx);
  g.computeVertexNormals();
  // recentre on x/z, rest on the ground
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return { geo: g, U };
}

// ---------------------------------------------------------------- texture
function makeTexture(U) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const img = g.createImageData(S, S);
  const d = img.data;
  const rnd = mulberry(7);
  const L = 24;
  const pinchX = ((U[3] + U[4] + U[4]) / 3) * S; // where the net is wrung up tight
  const topRow = 72;

  for (let y = topRow; y < S; y++) {
    const vv = (S - y) / S / VSPAN; // 0 at canvas bottom (v=0), 1 at row 72
    const v01 = 1 - (y - topRow) / (S - topRow); // 0..1 around the sleeve: top panel first
    const underside = sstep(0.4, 0.55, v01) * (1 - sstep(0.9, 1.0, v01));
    void vv;
    for (let x = 0; x < S; x++) {
      const px = x + 8 * (vnoise(x * 0.025, y * 0.025, 5) - 0.5);
      const py = y + 8 * (vnoise(x * 0.025 + 9, y * 0.025, 6) - 0.5);
      const s1 = px + py, s2 = px - py;
      const m1 = ((s1 % L) + L) % L, m2 = ((s2 % L) + L) % L;
      const d1 = Math.min(m1, L - m1), d2 = Math.min(m2, L - m2);
      const i1 = Math.round(s1 / L), i2 = Math.round(s2 / L);
      const hw = 4.0 + 1.4 * (vnoise(x * 0.07, y * 0.07, 7) - 0.5) * 2;
      const on1 = d1 < hw, on2 = d2 < hw;
      if (!on1 && !on2) continue;
      // frayed tails at the open end: each strand ends at its own length
      const lim = 458 + 52 * hash2(on1 ? i1 : i2 + 500, on1 ? 3 : 4, 21) - 18 * vnoise(y * 0.05, 3, 9);
      if (x > lim) continue;
      // torn patches: strands snapped, a few left hanging
      const tr = fbm(x * 0.017, y * 0.017, 31);
      const sh = hash2(on1 ? i1 : i2 + 900, on1 ? 5 : 6, 33);
      if (x > 110 && tr > 0.64 && sh > 0.22) continue;
      if (x > 110 && tr > 0.58 && sh > 0.7) continue;
      // snapped single strands
      if (hash2(on1 ? i1 : i2 + 77, on1 ? 8 : 9, 41) > 0.965 && vnoise(x * 0.03, y * 0.03, 8) > 0.45) continue;

      // colour: faded orange-red net on its own colour, never a grey wash
      const fade = fbm(x * 0.012, y * 0.012, 3); // sun fade blotches
      let r = mix(200, 228, fade), gg = mix(92, 150, fade), b = mix(58, 112, fade);
      // strand-to-strand variation
      const sv = hash2(on1 ? i1 : i2 + 300, on1 ? 11 : 12, 13) - 0.5;
      r += sv * 34; gg += sv * 30; b += sv * 22;
      // underside and low down: darker, dirtier
      const dirt = fbm(x * 0.02 + 4, y * 0.02, 17);
      let dk = 0.05 + 0.3 * underside * (0.5 + dirt) + 0.4 * Math.max(0, dirt - 0.55) * 2;
      // dirt packed in the wrung twist
      dk += 0.3 * Math.exp(-Math.pow((x - pinchX) / 34, 2));
      dk = Math.min(0.85, dk);
      r = mix(r, 70, dk); gg = mix(gg, 56, dk); b = mix(b, 44, dk);
      // damp stain with a darker tide rim
      const st = fbm(x * 0.011 + 20, y * 0.011 + 3, 51);
      if (st > 0.58) { r *= 0.78; gg *= 0.74; b *= 0.66; }
      if (Math.abs(st - 0.58) < 0.012) { r *= 0.5; gg *= 0.46; b *= 0.4; }
      // mildew-green bloom in the lower folds
      const mold = fbm(x * 0.03 + 50, y * 0.03, 61);
      if (mold > 0.63 && underside > 0.3) { r = mix(r, 96, 0.5); gg = mix(gg, 118, 0.5); b = mix(b, 70, 0.5); }
      // scuffed pale strands
      const sc = fbm(x * 0.05 + 11, y * 0.05, 71);
      if (sc > 0.66) { r = mix(r, 232, 0.5); gg = mix(gg, 200, 0.5); b = mix(b, 180, 0.5); }
      // crossing knots a bit darker where both strands meet
      if (on1 && on2) { r *= 0.88; gg *= 0.86; b *= 0.84; }
      const o = (y * S + x) * 4;
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  // ---- label band (solid), at the gathered end
  const bandEnd = Math.round(U[1] * S) + 4;
  const jag = (y) => bandEnd + 7 * (vnoise(y * 0.09, 2, 14) - 0.5) * 2;
  const bandPath = () => {
    g.beginPath();
    g.moveTo(0, topRow);
    g.lineTo(jag(topRow), topRow);
    for (let y = topRow; y <= S; y += 3) {
      let ex = jag(y);
      if (y > 230 && y < 300) ex -= 26 * Math.sin(((y - 230) / 70) * Math.PI); // a bite torn out
      if (y > 392 && y < 432) ex += 22 * Math.sin(((y - 392) / 40) * Math.PI); // a flap left hanging
      g.lineTo(ex, y);
    }
    g.lineTo(0, S);
    g.closePath();
  };
  g.save();
  g.clearRect(0, topRow, bandEnd + 40, S - topRow);
  bandPath();
  g.clip();
  // faded base with sun and damp blotches
  g.fillStyle = "#c3cfc9"; g.fillRect(0, topRow, bandEnd + 40, S - topRow);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${150 + rnd() * 70 | 0},${150 + rnd() * 60 | 0},${120 + rnd() * 50 | 0},${0.12 + rnd() * 0.2})`;
    g.beginPath(); g.ellipse(rnd() * bandEnd, topRow + rnd() * 440, 6 + rnd() * 30, 10 + rnd() * 50, 0, 0, 7); g.fill();
  }
  // faded teal stripe near the clip, thin stripe near the net
  g.fillStyle = "#6f9a9a"; g.fillRect(0, topRow, 13, S - topRow);
  g.fillStyle = "#8aa8a0"; g.fillRect(bandEnd - 12, topRow, 5, S - topRow);
  // invented print: a faded orange fruit disc with a leaf, and rows of fake words, on both faces
  const fruit = (cy, rr) => {
    g.fillStyle = "#c9794a"; g.beginPath(); g.arc(bandEnd * 0.55, cy, rr, 0, 7); g.fill();
    g.fillStyle = "#e2a779"; g.beginPath(); g.arc(bandEnd * 0.55 - rr * 0.3, cy - rr * 0.3, rr * 0.4, 0, 7); g.fill();
    g.fillStyle = "#6c8d5a"; g.beginPath(); g.ellipse(bandEnd * 0.55 + rr * 0.2, cy - rr - 2, 6, 3, 0.7, 0, 7); g.fill();
  };
  fruit(402, 20); fruit(182, 15);
  g.fillStyle = "#5d6e75";
  [[330, 70], [350, 58], [455, 40], [470, 50], [120, 60], [140, 44], [250, 36]].forEach(([yy, len]) => {
    for (let k = 0; k < 3; k++) g.fillRect(17 + k * 10, yy, 5, len - k * 12);
  });
  // print flaking and cracking all through
  for (let i = 0; i < 520; i++) {
    const sx = rnd() * bandEnd, sy = topRow + rnd() * 440;
    g.fillStyle = rnd() < 0.7 ? "#c9d1c8" : "#b1bcb4";
    g.fillRect(sx, sy, 1 + rnd() * 4, 1 + rnd() * 6);
  }
  g.strokeStyle = "rgba(60,60,55,0.35)"; g.lineWidth = 1;
  for (let i = 0; i < 26; i++) { // creases and cracks
    const sx = rnd() * bandEnd, sy = topRow + rnd() * 440, a = rnd() * 3.14, l = 10 + rnd() * 36;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke();
  }
  // tide-marked damp stain with dark rim, grease-brown
  g.fillStyle = "rgba(120,86,48,0.35)";
  g.beginPath(); g.ellipse(bandEnd * 0.6, 300, 26, 60, 0.2, 0, 7); g.fill();
  g.strokeStyle = "rgba(70,46,24,0.55)"; g.lineWidth = 2; g.stroke();
  // dirt along the torn edge
  const gr = g.createLinearGradient(bandEnd - 24, 0, bandEnd + 8, 0);
  gr.addColorStop(0, "rgba(70,56,40,0)"); gr.addColorStop(1, "rgba(70,56,40,0.5)");
  g.fillStyle = gr; g.fillRect(bandEnd - 24, topRow, 40, S - topRow);
  g.restore();
  // the torn corner (cutout)
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.moveTo(bandEnd - 36, topRow); g.lineTo(bandEnd + 20, topRow); g.lineTo(bandEnd + 20, topRow + 20); g.lineTo(bandEnd - 6, topRow + 30); g.closePath(); g.fill();
  g.restore();

  // ---- dried leaf caught in the net (solid), on the top face between the last two rings
  g.save();
  const lx = (U[5] * 0.35 + U[6] * 0.65) * S, ly = 408;
  g.translate(lx, ly); g.rotate(-0.5);
  const leafPath = () => {
    g.beginPath(); g.moveTo(-34, 0);
    g.bezierCurveTo(-18, -18, 14, -17, 36, -3);
    g.bezierCurveTo(24, 4, 20, 14, 6, 14);
    g.bezierCurveTo(-10, 16, -24, 8, -34, 0);
    g.closePath();
  };
  leafPath();
  const lg = g.createLinearGradient(-34, -10, 36, 12);
  lg.addColorStop(0, "#7a5a2a"); lg.addColorStop(0.5, "#9a7438"); lg.addColorStop(1, "#5e4422");
  g.fillStyle = lg; g.fill();
  g.strokeStyle = "#3e2c14"; g.lineWidth = 1.6; g.stroke();
  g.clip();
  g.strokeStyle = "rgba(222,190,120,0.8)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(0, -3, 36, -3); g.stroke();
  g.lineWidth = 0.9; g.strokeStyle = "rgba(210,170,100,0.6)";
  for (let k = -24; k <= 24; k += 8) { g.beginPath(); g.moveTo(k, -2); g.lineTo(k + 8, -13); g.moveTo(k, -2); g.lineTo(k + 6, 11); g.stroke(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(${40 + rnd() * 60 | 0},${30 + rnd() * 40 | 0},12,0.35)`; g.fillRect(-34 + rnd() * 70, -18 + rnd() * 34, 1 + rnd() * 3, 1 + rnd() * 3); }
  g.restore();

  // ---- clip strip (solid), rows 0..56
  g.clearRect(0, 0, S, 60);
  g.fillStyle = "#cfc8b2"; g.fillRect(8, 8, 200, 40);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${120 + rnd() * 80 | 0},${110 + rnd() * 70 | 0},${90 + rnd() * 60 | 0},0.35)`; g.beginPath(); g.ellipse(8 + rnd() * 200, 8 + rnd() * 40, 3 + rnd() * 14, 2 + rnd() * 6, 0, 0, 7); g.fill(); }
  g.fillStyle = "rgba(60,50,38,0.5)";
  for (let k = 0; k < 28; k++) g.fillRect(14 + k * 7, 10, 2, 36); // little ribs
  g.fillStyle = "rgba(30,24,18,0.6)"; g.fillRect(8, 26, 200, 4);  // the slot's dark line
  g.fillStyle = "rgba(90,74,50,0.45)"; g.fillRect(8, 38, 200, 10); // dirt low down
  g.strokeStyle = "rgba(255,255,240,0.5)"; g.lineWidth = 1;
  for (let i = 0; i < 12; i++) { const sx = 8 + rnd() * 190, sy = 8 + rnd() * 38; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + rnd() * 14, sy + rnd() * 6 - 3); g.stroke(); }

  // ---- fine grain over everything solid or net: 1 to 4 px specks and fibres
  const im2 = g.getImageData(0, 0, S, S), p = im2.data;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      if (p[o + 3] < 8) continue;
      const n1 = (hash2(x, y, 91) - 0.5) * 26;
      const n2 = (hash2(x >> 1, y >> 1, 92) - 0.5) * 22;
      const n3 = (vnoise(x * 0.35, y * 1.4, 93) - 0.5) * 30; // fibres
      const k = n1 + n2 + n3;
      p[o] = Math.max(0, Math.min(255, p[o] + k));
      p[o + 1] = Math.max(0, Math.min(255, p[o + 1] + k * 0.95));
      p[o + 2] = Math.max(0, Math.min(255, p[o + 2] + k * 0.85));
      p[o + 3] = p[o + 3] > 127 ? 255 : p[o + 3];
    }
  g.putImageData(im2, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const { geo, U } = buildGeometry();
  const tex = makeTexture(U);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "mesh fruit bag";
  const grp = new THREE.Group();
  grp.add(mesh);
  return grp;
}
