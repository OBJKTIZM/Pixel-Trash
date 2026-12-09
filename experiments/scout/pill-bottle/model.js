import * as THREE from "three";

// Pill bottle, as found: amber see-through vial, white child-proof cap on,
// printed paper label worn and torn. Metres, Y up, front +Z, origin under the middle.

const SEG = 12;
const TAU = Math.PI * 2;
const S = 512;

// Regions of the one 512 px atlas (pixels, from the top left).
const REG = {
  label: { x: 0, y: 0, w: 512, h: 190 },
  back: { x: 0, y: 194, w: 256, h: 95 },
  capSide: { x: 258, y: 194, w: 254, h: 48 },
  capTop: { x: 258, y: 246, w: 128, h: 128 },
  body: { x: 0, y: 294, w: 256, h: 106 },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// a: 0..1 left to right, b: 0..1 bottom to top, inside a region -> uv
function regUV(reg, a, b) {
  return [(reg.x + a * reg.w) / S, 1 - (reg.y + (1 - b) * reg.h) / S];
}

// A lathe with hard edges between rings, smooth around, vertices per band.
// rings: [{r, y}] from bottom/centre upward and round. Seam at the back (phi = 180 deg).
function lathe(rings, uvFn, i0 = 0, i1 = SEG) {
  const pos = [], nor = [], uvs = [];
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    const dr = B.r - A.r, dy = B.y - A.y;
    const len = Math.hypot(dr, dy);
    const nr = dy / len, ny = -dr / len;
    const vert = (ring, i) => {
      const phi = Math.PI + (i * TAU) / SEG;
      const s = Math.sin(phi), c = Math.cos(phi);
      return {
        p: [ring.r * s, ring.y, ring.r * c],
        n: [s * nr, ny, c * nr],
        uv: uvFn(k, ring, i, phi),
      };
    };
    for (let i = i0; i < i1; i++) {
      const a0 = vert(A, i), a1 = vert(A, i + 1), b0 = vert(B, i), b1 = vert(B, i + 1);
      const tris = [];
      if (A.r === 0) tris.push([a0, b1, b0]);
      else if (B.r === 0) tris.push([a0, a1, b0]);
      else tris.push([a0, a1, b1], [a0, b1, b0]);
      for (const t of tris) {
        const [p, q, r] = t;
        const e1 = [q.p[0] - p.p[0], q.p[1] - p.p[1], q.p[2] - p.p[2]];
        const e2 = [r.p[0] - p.p[0], r.p[1] - p.p[1], r.p[2] - p.p[2]];
        const cx = e1[1] * e2[2] - e1[2] * e2[1];
        const cy = e1[2] * e2[0] - e1[0] * e2[2];
        const cz = e1[0] * e2[1] - e1[1] * e2[0];
        const d = cx * (p.n[0] + q.n[0] + r.n[0]) + cy * (p.n[1] + q.n[1] + r.n[1]) + cz * (p.n[2] + q.n[2] + r.n[2]);
        const tri = d < 0 ? [p, r, q] : [p, q, r];
        for (const v of tri) { pos.push(...v.p); nor.push(...v.n); uvs.push(...v.uv); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

// ---------- texture ----------

function paintLabel(W, H) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const rnd = rng(11);
  const paper = "#d9d1b8";

  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${120 + rnd() * 60},${100 + rnd() * 50},70,${0.03 + rnd() * 0.05})`;
    g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 6, 2 + rnd() * 6);
  }
  // header band
  g.fillStyle = "#2d5b5f"; g.fillRect(0, 10, W, 32);
  g.fillStyle = "#e6dfc9"; g.font = "bold 18px Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("OAKLINE PHARMACY", 256, 27);
  g.fillStyle = "#3d3a33"; g.font = "9px Arial, sans-serif";
  g.fillText("14 MILL ROAD - TEL 555 0142", 256, 56);
  g.fillRect(180, 66, 152, 1.5);
  g.font = "bold 12px Arial, sans-serif";
  g.fillText("RX 0048213     J. DOE", 256, 82);
  g.font = "bold 13px Arial, sans-serif";
  g.fillText("TAKE ONE TABLET", 256, 104);
  g.fillText("BY MOUTH TWICE", 256, 120);
  g.fillText("DAILY WITH FOOD", 256, 136);
  g.font = "10px Arial, sans-serif";
  g.fillText("QTY 60   REFILLS 0", 256, 150);
  // warning strip
  g.fillStyle = "#d9692a"; g.fillRect(186, 162, 140, 18);
  g.fillStyle = "#f2e8d0"; g.font = "bold 9px Arial, sans-serif";
  g.fillText("MAY CAUSE DROWSINESS", 256, 171);
  // barcode and small print on the flanks
  g.fillStyle = "#2e2c27";
  for (let x = 400, i = 0; x < 488; i++) {
    const w = 1 + Math.floor(rnd() * 3);
    g.fillRect(x, 96, w, 50);
    x += w + 1 + Math.floor(rnd() * 3);
  }
  g.font = "9px Arial, sans-serif"; g.fillText("0048213 60", 444, 156);
  for (let r = 0; r < 5; r++) g.fillRect(24, 90 + r * 12, 70 + rnd() * 50, 2);
  g.fillStyle = "#2d5b5f"; g.fillRect(24, 156, 60, 14);

  // wear: faded print, stains, scuffs
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = 40 + rnd() * 140, rr = 14 + rnd() * 36;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(217,209,184,${0.45 + rnd() * 0.3})`);
    gr.addColorStop(1, "rgba(217,209,184,0)");
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let i = 0; i < 9; i++) {
    const x = rnd() * W, y = rnd() * H, rr = 18 + rnd() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(96,62,28,${0.18 + rnd() * 0.2})`);
    gr.addColorStop(1, "rgba(96,62,28,0)");
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  // dark grime along the bottom edge
  const gb = g.createLinearGradient(0, H - 30, 0, H);
  gb.addColorStop(0, "rgba(70,50,30,0)"); gb.addColorStop(1, "rgba(70,50,30,0.4)");
  g.fillStyle = gb; g.fillRect(0, H - 30, W, 30);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W, y = rnd() * H, l = 10 + rnd() * 40, a = rnd() * 3.14;
    g.strokeStyle = rnd() < 0.7 ? "rgba(236,228,206,0.55)" : "rgba(60,45,30,0.25)";
    g.lineWidth = 0.7 + rnd() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }

  // tears: cut holes in the alpha
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  const bite = (pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  bite([76, -2, 128, -2, 120, 6, 108, 4, 98, 14, 88, 9, 80, 16]);               // top left
  bite([392, -2, 470, -2, 456, 8, 446, 6, 436, 22, 424, 18, 414, 34, 404, 24, 396, 30]); // peeled corner
  bite([316, H + 2, 330, 178, 340, 184, 350, 172, 366, 180, 380, 170, 398, 178, 410, H + 2]); // bottom bites
  bite([212, H + 2, 220, 182, 232, 186, 240, H + 2]);
  bite([-2, 60, 10, 66, 6, 80, 14, 90, 4, 104, -2, 100]);
  bite([498, 120, 514, 114, 514, 150, 504, 144, 508, 134]);
  g.globalCompositeOperation = "source-over";
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const rnd = rng(7);

  // label front and back
  const lab = paintLabel(512, 190);
  g.drawImage(lab, REG.label.x, REG.label.y);
  g.drawImage(lab, REG.back.x, REG.back.y, REG.back.w, REG.back.h);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(214,206,182,0.9)";
  g.fillRect(REG.back.x, REG.back.y, REG.back.w, REG.back.h);
  g.globalCompositeOperation = "source-over";

  // cap wall
  {
    const r = REG.capSide;
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.translate(r.x, r.y);
    g.fillStyle = "#e6e3d8"; g.fillRect(0, 0, r.w, r.h);
    const ribTop = r.h * (1 - 0.95), skirt = r.h * 0.19;
    for (let x = 0; x < r.w; x += r.w / 36) {
      g.fillStyle = "rgba(90,86,74,0.30)"; g.fillRect(x, ribTop, 2, r.h - skirt - ribTop);
      g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(x + 3, ribTop, 1, r.h - skirt - ribTop);
    }
    g.fillStyle = "rgba(120,110,90,0.28)"; g.fillRect(0, r.h - skirt, r.w, skirt);
    g.fillStyle = "rgba(60,50,35,0.22)"; g.fillRect(0, r.h - skirt - 1, r.w, 1.5);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(80,62,40,${0.05 + rnd() * 0.12})`;
      g.fillRect(rnd() * r.w, rnd() * r.h, 1 + rnd() * 2, 1 + rnd() * 3);
    }
    g.restore();
  }

  // cap top: circle of radius 60 px at the region's middle; ring .0140/.0160 -> 52/60 px
  {
    const r = REG.capTop, cx = r.x + 64, cy = r.y + 64;
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    g.fillStyle = "#e3e0d4"; g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = "#d9d6c9"; g.beginPath(); g.arc(cx, cy, 52, 0, TAU); g.fill();
    g.strokeStyle = "rgba(80,76,66,0.45)"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, 52, 0, TAU); g.stroke();
    // arrow along a curve, and the words
    g.strokeStyle = "#4b4a45"; g.lineWidth = 4; g.lineCap = "round";
    g.beginPath(); g.arc(cx, cy, 34, Math.PI * 0.15, Math.PI * 1.2, true); g.stroke();
    const ax = cx + Math.cos(Math.PI * 1.2) * 34, ay = cy + Math.sin(Math.PI * 1.2) * 34;
    g.fillStyle = "#4b4a45"; g.beginPath();
    g.moveTo(ax - 10, ay + 4); g.lineTo(ax + 6, ay + 12); g.lineTo(ax + 3, ay - 8); g.closePath(); g.fill();
    g.fillStyle = "#4b4a45"; g.font = "bold 13px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("PUSH", cx, cy - 6); g.fillText("& TURN", cx, cy + 9);
    for (let i = 0; i < 120; i++) {
      const a = rnd() * TAU, rr = rnd() * 58;
      g.fillStyle = `rgba(80,62,40,${0.05 + rnd() * 0.15})`;
      g.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    for (let i = 0; i < 14; i++) {
      const a = rnd() * 3.14, x = cx - 45 + rnd() * 90, y = cy - 45 + rnd() * 90;
      g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); g.stroke();
    }
    g.restore();
  }

  // amber body
  {
    const r = REG.body;
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    const gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
    gr.addColorStop(0, "#bd6a10"); gr.addColorStop(0.7, "#b0600c"); gr.addColorStop(1, "#7f4208");
    g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 90; i++) {
      const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h, l = 6 + rnd() * 26, a = rnd() * 3.14;
      g.strokeStyle = rnd() < 0.75 ? `rgba(240,200,140,${0.2 + rnd() * 0.3})` : "rgba(50,25,5,0.3)";
      g.lineWidth = 0.6 + rnd();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const x = r.x + rnd() * r.w, y = r.y + r.h * (0.5 + rnd() * 0.5), rr = 8 + rnd() * 18;
      const g2 = g.createRadialGradient(x, y, 0, x, y, rr);
      g2.addColorStop(0, "rgba(60,35,10,0.35)"); g2.addColorStop(1, "rgba(60,35,10,0)");
      g.fillStyle = g2; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    g.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- model ----------

export default function make() {
  const tex = makeTexture();
  const group = new THREE.Group();

  // amber body: one transparent surface
  const bodyRings = [
    { r: 0, y: 0.0020 },
    { r: 0.0148, y: 0.0 },
    { r: 0.0170, y: 0.0030 },
    { r: 0.0170, y: 0.0500 },
  ];
  const bodyGeo = lathe(bodyRings, (k, ring, i) => regUV(REG.body, i / SEG, Math.min(1, ring.y / 0.05)));
  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, opacity: 0.8, depthWrite: false, roughness: 0.28, metalness: 0,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.renderOrder = 2;
  body.name = "amber body";
  group.add(body);

  // paper label: open band, front 300 degrees, a gap at the back
  const lY0 = 0.0115, lY1 = 0.0455;
  const labelUV = (reg) => (k, ring, i) => regUV(reg, (i - 1) / 10, (ring.y - lY0) / (lY1 - lY0));
  const labelGeo = lathe([{ r: 0.01775, y: lY0 }, { r: 0.01775, y: lY1 }], labelUV(REG.label), 1, 11);
  const label = new THREE.Mesh(labelGeo, new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.5, roughness: 0.85, metalness: 0,
  }));
  label.name = "label print";
  group.add(label);
  const labelBackGeo = lathe([{ r: 0.01762, y: lY0 }, { r: 0.01762, y: lY1 }], labelUV(REG.back), 1, 11);
  const labelBack = new THREE.Mesh(labelBackGeo, new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.5, roughness: 0.9, metalness: 0, side: THREE.BackSide,
  }));
  labelBack.name = "label back";
  group.add(labelBack);

  // child-proof cap: flared skirt, ribbed wall, sunk top panel
  const capRings = [
    { r: 0.0178, y: 0.0485 },
    { r: 0.0178, y: 0.0525 },
    { r: 0.0172, y: 0.0535 },
    { r: 0.0172, y: 0.0735 },
    { r: 0.0160, y: 0.0750 },
    { r: 0.0140, y: 0.0743 },
    { r: 0, y: 0.0743 },
  ];
  const capUV = (k, ring, i, phi) => {
    if (k <= 3) return regUV(REG.capSide, i / SEG, (ring.y - 0.0485) / (0.0750 - 0.0485));
    const rr = ring.r / 0.0160 * 0.5;
    return regUV(REG.capTop, 0.5 + rr * Math.sin(phi), 0.5 - rr * Math.cos(phi));
  };
  const capGeo = lathe(capRings, capUV);
  const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.55, metalness: 0, side: THREE.DoubleSide,
  }));
  cap.name = "child-proof cap";
  group.add(cap);

  return group;
}
