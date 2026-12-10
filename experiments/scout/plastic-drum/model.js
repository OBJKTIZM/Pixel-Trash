import * as THREE from "three";

const SIDES = 20;
// profile: [radius, height] from bottom centre up over the rim and down into the dished top
const P = [
  [0, 0.02], [0.20, 0.02], [0.262, 0.004], [0.278, 0.025], [0.275, 0.10], [0.275, 0.215],
  [0.289, 0.25], [0.289, 0.31], [0.275, 0.345], [0.275, 0.45], [0.275, 0.555],
  [0.289, 0.59], [0.289, 0.65], [0.275, 0.685], [0.275, 0.78], [0.28, 0.86],
  [0.282, 0.895], [0.265, 0.905], [0.250, 0.88], [0.235, 0.862], [0.12, 0.858], [0, 0.856],
];

function rng(seed) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// arc length along the profile -> v
const S = [0];
for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
const L = S[S.length - 1];
const vAtY = (y) => { // wall only (points 3..16 rise in y)
  for (let i = 4; i < 17; i++) if (y <= P[i][1] || i === 16) {
    const t = Math.min(1, Math.max(0, (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1])));
    return (S[i - 1] + t * (S[i] - S[i - 1])) / L; }
  return 1;
};

function paint() {
  const W = 1024, H = 1024;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); const r = rng(7);
  const X = (u) => u * W, Y = (y) => (1 - vAtY(y)) * H;
  const rowOfS = (i) => (1 - S[i] / L) * H;
  // 1 base colour, faded: dark blue low, pale chalky high and on the front (u=0.5)
  const grd = g.createLinearGradient(0, H, 0, 0);
  grd.addColorStop(0, "#203a5b"); grd.addColorStop(0.3, "#355a86"); grd.addColorStop(0.65, "#597fa6"); grd.addColorStop(1, "#94b0c3");
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // sun fade on the front
  const fr = g.createLinearGradient(W * 0.2, 0, W * 0.8, 0);
  fr.addColorStop(0, "rgba(205,214,218,0)"); fr.addColorStop(0.5, "rgba(205,214,218,0.22)"); fr.addColorStop(1, "rgba(205,214,218,0)");
  g.fillStyle = fr; g.fillRect(0, Y(0.9), W, Y(0.5) - Y(0.9));
  // broad blotches of fade and dirt
  for (let i = 0; i < 160; i++) {
    const x = r() * W, y = r() * H, rad = 20 + r() * 70, light = r() < 0.55;
    const b = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = light ? "200,225,235" : "20,35,55";
    b.addColorStop(0, `rgba(${col},${0.08 + r() * 0.12})`); b.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // powdery bloom: lighter at the top, dirtier lower
  for (let i = 0; i < 260; i++) {
    const x = r() * W, y = Y(0.92) + r() * (Y(0.5) - Y(0.92)), rad = 30 + r() * 70, up = 1 - (y - Y(0.92)) / (Y(0.5) - Y(0.92));
    const b = g.createRadialGradient(x, y, 0, x, y, rad);
    b.addColorStop(0, `rgba(${200 - (1 - up) * 40},${208 - (1 - up) * 45},${210 - (1 - up) * 55},${0.1 + up * 0.14})`); b.addColorStop(1, "rgba(200,208,210,0)");
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // 2 fine grain
  for (let i = 0; i < 14000; i++) {
    const l = r() < 0.5; g.fillStyle = l ? `rgba(220,235,245,${0.05 + r() * 0.13})` : `rgba(10,20,35,${0.05 + r() * 0.15})`;
    const s = 1 + r() * 3; g.fillRect(r() * W, r() * H, s, s);
  }
  // 3 grime: dirty band in the lower third, dust on ledges and under rings
  const lowGrime = g.createLinearGradient(0, Y(0.42), 0, Y(0.0));
  lowGrime.addColorStop(0, "rgba(72,60,44,0)"); lowGrime.addColorStop(0.6, "rgba(72,60,44,0.4)"); lowGrime.addColorStop(1, "rgba(52,42,30,0.78)");
  g.fillStyle = lowGrime; g.fillRect(0, Y(0.42), W, Y(0.0) - Y(0.42) + 4);
  for (let i = 0; i < 90; i++) { // soft mud blooms low down
    const x = r() * W, y = Y(0.0) - r() * r() * (Y(0.0) - Y(0.34)), rad = 12 + r() * 40;
    const b = g.createRadialGradient(x, y, 0, x, y, rad); b.addColorStop(0, `rgba(66,52,34,${0.15 + r() * 0.2})`); b.addColorStop(1, "rgba(66,52,34,0)");
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (const yc of [0.28, 0.62]) {
    for (const [y0, y1, a] of [[yc - 0.085, yc - 0.035, 0.3], [yc + 0.04, yc + 0.075, 0.34]]) { // under the ring, dust on the ledge above
      const gg = g.createLinearGradient(0, Y(y1), 0, Y(y0));
      gg.addColorStop(0, "rgba(55,46,34,0)"); gg.addColorStop(1, `rgba(55,46,34,${a})`);
      g.fillStyle = gg; g.fillRect(0, Y(y1), W, Y(y0) - Y(y1));
    }
    const sh = g.createLinearGradient(0, Y(yc - 0.02), 0, Y(yc - 0.065)); // deeper blue only under the bulge
    sh.addColorStop(0, "rgba(30,60,100,0)"); sh.addColorStop(1, "rgba(30,60,100,0.2)");
    g.fillStyle = sh; g.fillRect(0, Y(yc - 0.02), W, Y(yc - 0.065) - Y(yc - 0.02));
    // 4 soft worn abrasion along the bulge, dirt ground in
    for (let k = 0; k < 260; k++) {
      const u = r() * W, y = Y(yc + (r() + r() - 1) * 0.04), rx = 14 + r() * 50, ry = 2 + r() * 5, dark = r() < 0.35;
      const b = g.createRadialGradient(u, y, 0, u, y, rx); b.addColorStop(0, dark ? `rgba(70,62,50,${0.08 + r() * 0.12})` : `rgba(222,226,222,${0.07 + r() * 0.13})`); b.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.translate(u, y); g.scale(1, ry / rx); g.translate(-u, -y); g.fillStyle = b; g.fillRect(u - rx, y - rx, rx * 2, rx * 2); g.restore();
    }
    for (let k = 0; k < 14; k++) { // a few big pale rubbed patches
      const u = (r() < 0.65 ? 0.1 + r() * 0.35 : r()) * W, y = Y(yc + (r() - 0.5) * 0.06), rx = 25 + r() * 45;
      const b = g.createRadialGradient(u, y, 0, u, y, rx); b.addColorStop(0, `rgba(226,228,222,${0.2 + r() * 0.15})`); b.addColorStop(1, "rgba(226,228,222,0)");
      g.save(); g.translate(u, y); g.scale(1, 0.12); g.translate(-u, -y); g.fillStyle = b; g.fillRect(u - rx, y - rx, rx * 2, rx * 2); g.restore();
    }
  }
  for (const [i0, i1] of [[2, 4], [16, 19]]) { // foot and top rim rubbed pale and dirty
    const ya = rowOfS(i1), yb = rowOfS(i0);
    for (let k = 0; k < 160; k++) {
      const u = r() * W, y = ya + r() * (yb - ya), rx = 10 + r() * 30, dark = r() < 0.4;
      const b = g.createRadialGradient(u, y, 0, u, y, rx); b.addColorStop(0, dark ? `rgba(70,62,50,0.16)` : `rgba(220,224,220,${0.1 + r() * 0.14})`); b.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.translate(u, y); g.scale(1, 0.25); g.translate(-u, -y); g.fillStyle = b; g.fillRect(u - rx, y - rx, rx * 2, rx * 2); g.restore();
    }
  }
  // 5 long soft run-off streaks below the top rim and the rings
  for (let k = 0; k < 150; k++) {
    const yc = [0.28, 0.62, 0.9, 0.9][(r() * 4) | 0], x = r() * W, y0 = Y(yc - 0.035), len = 40 + r() * r() * 330, w = 2 + r() * 7;
    const sg = g.createLinearGradient(0, y0, 0, y0 + len);
    sg.addColorStop(0, `rgba(62,52,38,${0.16 + r() * 0.2})`); sg.addColorStop(1, "rgba(62,52,38,0)");
    g.fillStyle = sg; g.fillRect(x, y0, w, len);
    g.fillStyle = sg; g.fillRect(x + w, y0, 1, len * 0.7);
  }
  // 6 scratches and scuffs, mostly low and on the dragged side
  for (let k = 0; k < 260; k++) {
    const low = r() < 0.7, x = (r() < 0.6 ? 0.55 + r() * 0.4 : r()) * W, y = low ? Y(0.0) - r() * (Y(0.0) - Y(0.45)) : r() * H;
    const a = (r() - 0.5) * 1.2, l = 6 + r() * 28;
    g.strokeStyle = r() < 0.7 ? `rgba(215,222,225,${0.1 + r() * 0.2})` : `rgba(15,25,40,${0.25 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // sun cracks (crazing) near the top shoulder
  g.strokeStyle = "rgba(40,48,60,0.15)"; g.lineWidth = 0.5;
  for (let k = 0; k < 24; k++) {
    let x = r() * W, y = Y(0.9) + r() * (Y(0.4) - Y(0.9)); g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 18; y += 3 + r() * 9; g.lineTo(x, y); } g.stroke();
  }
  // 7 hazard label on the front, torn and bleached
  {
    const lw = 190, lh = 96, lx = X(0.5) - lw / 2, ly = Y(0.52);
    const lc = document.createElement("canvas"); lc.width = lw; lc.height = lh; const l = lc.getContext("2d");
    l.fillStyle = "#d8cc9e"; l.fillRect(0, 0, lw, lh);
    l.fillStyle = "#7a7a74"; l.fillRect(0, 0, lw, 9); l.fillRect(0, lh - 9, lw, 9);
    l.fillStyle = "#6e6e6a"; l.beginPath(); l.moveTo(34, 16); l.lineTo(64, 16); l.lineTo(49, 17); l.closePath();
    l.beginPath(); l.moveTo(48, 18); l.lineTo(78, 72); l.lineTo(18, 72); l.closePath(); l.fill();
    l.fillStyle = "#d8cc9e"; l.beginPath(); l.moveTo(48, 30); l.lineTo(68, 66); l.lineTo(28, 66); l.closePath(); l.fill();
    l.fillStyle = "#6e6e6a"; l.fillRect(46, 40, 4, 14); l.fillRect(46, 58, 4, 4);
    l.font = "bold 15px sans-serif"; l.fillText("CAUTION", 92, 38);
    l.font = "10px sans-serif"; l.fillText("KEEP SEALED", 92, 54); l.fillText("NOT FOR DRINK", 92, 68);
    for (let k = 0; k < 900; k++) { l.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(40,30,10,0.18)"; l.fillRect(r() * lw, r() * lh, 1 + r() * 2, 1 + r() * 2); }
    l.fillStyle = "rgba(238,236,222,0.45)"; l.fillRect(0, 0, lw * 0.6, lh); // bleach
    for (let k = 0; k < 40; k++) { const gx = r() * lw, gl = l.createLinearGradient(0, 0, 0, lh); gl.addColorStop(0, "rgba(70,58,40,0.05)"); gl.addColorStop(1, "rgba(70,58,40,0.4)"); l.fillStyle = gl; l.fillRect(gx, 0, 2 + r() * 8, lh); }
    l.fillStyle = "rgba(90,78,58,0.25)"; l.fillRect(0, lh * 0.6, lw, lh * 0.4);
    g.save(); g.beginPath(); // ragged torn outline, a bite out of the lower right
    const pts = [];
    for (let i = 0; i <= 14; i++) pts.push([lx + (i / 14) * lw, ly + r() * 4]);
    for (let i = 1; i <= 8; i++) pts.push([lx + lw - (i > 4 ? 40 * Math.sin((i - 4) / 4 * Math.PI) : 0) + r() * 3, ly + (i / 8) * lh]);
    for (let i = 14; i >= 0; i--) pts.push([lx + (i / 14) * lw, ly + lh - r() * 5]);
    for (let i = 8; i >= 1; i--) pts.push([lx + r() * 6 - (i < 3 ? 10 : 0), ly + (i / 8) * lh]);
    g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.clip();
    g.drawImage(lc, lx, ly); g.restore();
    g.strokeStyle = "rgba(120,108,84,0.6)"; g.lineWidth = 1.6; // lifted pale edges
    for (let k = 0; k < 22; k++) { const x = lx + r() * lw; g.beginPath(); g.moveTo(x, ly + 1); g.lineTo(x + 5 + r() * 9, ly + 1 + r() * 3); g.stroke(); }
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(140,150,150,${0.3 + r() * 0.3})`; g.fillRect(lx + r() * lw, ly + r() * lh, 2 + r() * 8, 1 + r() * 2); } // chips
  }
  // dish: dirt, a mud film and dark stains, in the rows for the top's dish
  const dishA = rowOfS(18), dishB = 0;
  const dg = g.createLinearGradient(0, dishA, 0, dishB);
  dg.addColorStop(0, "rgba(60,55,40,0.35)"); dg.addColorStop(0.3, "rgba(52,44,30,0.85)"); dg.addColorStop(1, "rgba(42,34,22,0.92)");
  g.fillStyle = dg; g.fillRect(0, dishB, W, dishA - dishB);
  for (let k = 0; k < 3500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "25,20,12" : "120,105,78"},${0.2 + r() * 0.4})`; g.fillRect(r() * W, r() * dishA, 1 + r() * 4, 1 + r() * 2); }
  for (let k = 0; k < 40; k++) { const b2 = g.createRadialGradient(0,0,0,0,0,1); g.fillStyle = `rgba(20,30,18,${0.1 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * W, r() * dishA, 10 + r() * 30, 2 + r() * 8, 0, 0, 7); g.fill(); }
  // bottom disc: grubby
  const bB = rowOfS(0), bA = rowOfS(3);
  g.fillStyle = "rgba(30,25,18,0.55)"; g.fillRect(0, bA, W, bB - bA + 2);
  for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "20,18,12" : "90,80,60"},${0.2 + r() * 0.4})`; g.fillRect(r() * W, bA + r() * (bB - bA), 1 + r() * 3, 1 + r() * 3); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const grp = new THREE.Group();
  const pos = [], uv = [], idx = [];
  const rows = P.length, cols = SIDES + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const u = j / SIDES, th = (u - 0.5) * Math.PI * 2; // u=0.5 faces +Z
      let rad = P[i][0], y = P[i][1];
      const wrapped = Math.atan2(Math.sin(th), Math.cos(th)); // angle from +Z
      // dent on the side, mid-wall (about 70 degrees round to the left)
      const dA = Math.abs(Math.atan2(Math.sin(wrapped - 1.2), Math.cos(wrapped - 1.2)));
      if (i >= 9 && i <= 11 && dA < 0.8 && rad > 0.2) {
        const f = Math.cos((dA / 0.8) * Math.PI / 2) ** 2 * Math.max(0, 1 - Math.abs(y - 0.48) / 0.14);
        rad -= 0.03 * f;
      }
      // crushed top rim over to the right-front
      const cA = Math.abs(Math.atan2(Math.sin(wrapped + 0.7), Math.cos(wrapped + 0.7)));
      if (i >= 15 && i <= 19 && cA < 0.7) {
        const f = Math.cos((cA / 0.7) * Math.PI / 2) ** 2;
        const w = i === 17 ? 1 : i === 18 ? 0.9 : 0.35;
        y -= 0.04 * f * w; rad -= 0.012 * f * w;
      }
      pos.push(rad * Math.sin(th), y, rad * Math.cos(th));
      uv.push(u, S[i] / L);
    }
  }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < SIDES; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  // join seam normals
  const n = geo.attributes.normal;
  for (let i = 0; i < rows; i++) {
    const a = i * cols, b = a + SIDES;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), m = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / m, y / m, z / m); n.setXYZ(b, x / m, y / m, z / m);
  }
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.62, metalness: 0 }));
  grp.add(body);

  // two moulded bungs in the dish; one plug missing
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x5f86a8, roughness: 0.6 });
  const plugMat = new THREE.MeshStandardMaterial({ color: 0x8aa8bd, roughness: 0.55 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.9 });
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 1 });
  const bungs = [[-0.13, 0.07, true], [0.12, -0.11, false]];
  for (const [bx, bz, plug] of bungs) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.054, 0.032, 12, 1), collarMat);
    collar.position.set(bx, 0.872, bz); grp.add(collar);
    if (plug) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.012, 12, 1), plugMat);
      p.position.set(bx, 0.894, bz); grp.add(p);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.01), plugMat); bar.position.set(bx, 0.9, bz); grp.add(bar);
    } else {
      const h = new THREE.Mesh(new THREE.CircleGeometry(0.034, 12), holeMat);
      h.rotation.x = -Math.PI / 2; h.position.set(bx, 0.8885, bz); grp.add(h);
      const dirt = new THREE.Mesh(new THREE.CircleGeometry(0.02, 8), dirtMat); // grit in the open hole
      dirt.rotation.x = -Math.PI / 2; dirt.position.set(bx + 0.01, 0.889, bz - 0.005); grp.add(dirt);
    }
  }
  // dead leaves in the dish
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3e2c16, roughness: 1, side: THREE.DoubleSide });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x54401f, roughness: 1, side: THREE.DoubleSide });
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.05, 0.022, 0, -0.01, 0.015, 0, 0.04, -0.01, 0, 0.05, -0.026, 0, 0.0, -0.015, 0, -0.03], 3));
  leafGeo.setIndex([0, 1, 5, 1, 2, 4, 1, 4, 5, 2, 3, 4]); leafGeo.computeVertexNormals();
  [[0.0, -0.02, 0.5, leafMat], [-0.05, -0.17, 2.2, leafMat2], [0.15, 0.12, 4.0, leafMat], [-0.02, 0.17, 1.1, leafMat2]].forEach(([x, z, a, m]) => {
    const l = new THREE.Mesh(leafGeo, m); l.position.set(x, 0.8625, z); l.rotation.y = a; l.rotation.z = 0.06; grp.add(l);
  });
  return grp;
}
