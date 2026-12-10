import * as THREE from "three";

// Toilet paper roll lying on its side (axis along X), squashed, stained,
// with a torn, crumpled tail of paper trailing toward +Z.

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

// ---------- texture atlas: 512 px ----------
// TL end face (spiral layers + core ring), TR roll wall, BL loose sheet, BR cardboard core
function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const g = cv.getContext("2d");
  const R = rng(7);

  const paper = "#c4b690";

  // irregular water stain: overlapping blots and a broken tide mark
  function stain(ox, oy, w, h, x, y, r, sx, sy, wrapX) {
    for (let i = 0; i < 6; i++) {
      const a = R() * 6.28, d = r * 0.45 * R();
      blot(ox, oy, w, h, x + Math.cos(a) * d / (sx > 0.5 ? 1 : 3), y + Math.sin(a) * d, r * (0.5 + R() * 0.5), "rgba(125,88,38,A)", 0.45, sx, sy, wrapX);
    }
    const offs = wrapX ? [-w, 0, w] : [0];
    for (const dd of offs) {
      g.save(); g.beginPath(); g.rect(ox, oy, w, h); g.clip();
      g.translate(ox + x + dd, oy + y); g.scale(sx, sy);
      g.strokeStyle = "rgba(85,55,20,0.55)"; g.lineWidth = 2;
      g.beginPath(); const a0 = R() * 6.28; g.arc(0, 0, r * 0.95, a0, a0 + 3.6 + R() * 1.6); g.stroke();
      g.restore();
    }
  }

  // soft elliptical blot; sx/sy compensate texture stretch; wraps horizontally when wrapX
  function blot(ox, oy, w, h, x, y, r, col, a, sx, sy, wrapX) {
    const offs = wrapX ? [-w, 0, w] : [0];
    for (const d of offs) {
      g.save();
      g.beginPath(); g.rect(ox, oy, w, h); g.clip();
      g.translate(ox + x + d, oy + y);
      g.scale(sx, sy);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, col.replace("A", a));
      gr.addColorStop(0.7, col.replace("A", a * 0.6));
      gr.addColorStop(1, col.replace("A", 0));
      g.fillStyle = gr;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
  }
  function ring(ox, oy, w, h, x, y, r, col, a, lw, sx, sy, wrapX) {
    const offs = wrapX ? [-w, 0, w] : [0];
    for (const d of offs) {
      g.save();
      g.beginPath(); g.rect(ox, oy, w, h); g.clip();
      g.translate(ox + x + d, oy + y);
      g.scale(sx, sy);
      g.strokeStyle = col.replace("A", a);
      g.lineWidth = lw;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
  }
  function grain(ox, oy, w, h, n, dark) {
    for (let i = 0; i < n; i++) {
      const v = R();
      g.fillStyle = v < 0.5 ? `rgba(70,55,35,${dark * R()})` : `rgba(255,250,235,${dark * 0.8 * R()})`;
      g.fillRect(ox + R() * w, oy + R() * h, 1 + R() * 2, 1 + R() * 2);
    }
  }

  // ---- BR: cardboard core ----
  {
    const ox = 256, oy = 256, w = 256, h = 256;
    g.fillStyle = "#98764c"; g.fillRect(ox, oy, w, h);
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = `rgba(60,40,20,${0.05 + R() * 0.1})`;
      g.fillRect(ox, oy + y, w, 1);
    }
    // spiral seam
    g.strokeStyle = "rgba(50,32,16,0.55)"; g.lineWidth = 1.5;
    for (let k = -1; k < 3; k++) {
      g.beginPath(); g.moveTo(ox + k * 128, oy + h); g.lineTo(ox + k * 128 + 70, oy); g.stroke();
    }
    grain(ox, oy, w, h, 900, 0.35);
    for (let i = 0; i < 6; i++) blot(ox, oy, w, h, R() * w, R() * h, 30 + R() * 30, "rgba(55,38,20,A)", 0.4, 1, 1, true);
    blot(ox, oy, w, h, 120, 130, 50, "rgba(30,20,10,A)", 0.45, 1.6, 0.8, true);
  }

  // ---- TR: roll wall (u = around 0.34 m, v = width 0.10 m) ----
  {
    const ox = 256, oy = 0, w = 256, h = 256;
    const sx = 0.29, sy = 1;
    g.fillStyle = paper; g.fillRect(ox, oy, w, h);
    grain(ox, oy, w, h, 2500, 0.18);
    // quilted diamonds
    g.strokeStyle = "rgba(90,75,50,0.10)"; g.lineWidth = 1;
    g.save(); g.beginPath(); g.rect(ox, oy, w, h); g.clip();
    for (let x = -80; x < w + 80; x += 9) {
      g.beginPath(); g.moveTo(ox + x, oy); g.lineTo(ox + x + 77, oy + h); g.stroke();
      g.beginPath(); g.moveTo(ox + x + 77, oy); g.lineTo(ox + x, oy + h); g.stroke();
    }
    g.restore();
    // perforation lines
    for (const px of [30, 115, 200]) {
      g.save();
      g.setLineDash([4, 3]);
      g.strokeStyle = "rgba(70,55,35,0.45)"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(ox + px, oy); g.lineTo(ox + px, oy + h); g.stroke();
      g.restore();
    }
    // water stains with tide marks
    stain(ox, oy, w, h, 60, 90, 62, sx, sy, true);
    stain(ox, oy, w, h, 185, 175, 85, sx, sy, true);
    stain(ox, oy, w, h, 240, 40, 40, sx, sy, true);
    // grey grime + mildew colonies
    for (let i = 0; i < 12; i++) blot(ox, oy, w, h, R() * w, R() * h, 18 + R() * 34, "rgba(60,55,45,A)", 0.3, sx, sy, true);
    for (let c = 0; c < 4; c++) {
      const cx0 = R() * w, cy0 = R() * h;
      for (let i = 0; i < 9; i++) blot(ox, oy, w, h, cx0 + (R() - 0.5) * 40, cy0 + (R() - 0.5) * 70, 3 + R() * 7, "rgba(35,45,32,A)", 0.6, sx, sy, true);
    }
    // dark smear / boot scuff
    blot(ox, oy, w, h, 150, 200, 55, "rgba(30,25,20,A)", 0.6, sx * 2, sy * 0.45, true);
    blot(ox, oy, w, h, 20, 140, 50, "rgba(35,28,20,A)", 0.5, sx * 1.6, sy * 0.6, true);
    // edge grime at the two ends of the roll
    for (const [y0, y1] of [[0, 34], [h, h - 34]]) {
      const gr = g.createLinearGradient(0, oy + y0, 0, oy + y1);
      gr.addColorStop(0, "rgba(70,50,25,0.65)"); gr.addColorStop(1, "rgba(70,50,25,0)");
      g.fillStyle = gr; g.fillRect(ox, oy + Math.min(y0, y1), w, 34);
    }
  }

  // ---- BL: loose sheet (u = width 0.10 m, v = length ~0.30 m) ----
  {
    const ox = 0, oy = 256, w = 256, h = 256;
    const sx = 1, sy = 0.34;
    g.fillStyle = "#c8ba94"; g.fillRect(ox, oy, w, h);
    grain(ox, oy, w, h, 2500, 0.18);
    g.strokeStyle = "rgba(90,75,50,0.10)"; g.lineWidth = 1;
    g.save(); g.beginPath(); g.rect(ox, oy, w, h); g.clip();
    for (let y = -40; y < h + 40; y += 5) {
      g.beginPath(); g.moveTo(ox, oy + y); g.lineTo(ox + w, oy + y + 38); g.stroke();
      g.beginPath(); g.moveTo(ox, oy + y + 38); g.lineTo(ox + w, oy + y); g.stroke();
    }
    g.restore();
    for (const py of [60, 160]) {
      g.save();
      g.setLineDash([4, 3]);
      g.strokeStyle = "rgba(70,55,35,0.5)"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(ox, oy + py); g.lineTo(ox + w, oy + py); g.stroke();
      g.restore();
    }
    stain(ox, oy, w, h, 80, 60, 75, sx, sy, false);
    stain(ox, oy, w, h, 190, 190, 70, sx, sy, false);
    blot(ox, oy, w, h, 190, 150, 80, "rgba(60,55,45,A)", 0.4, sx, sy, false);
    for (let i = 0; i < 10; i++) blot(ox, oy, w, h, R() * w, R() * h, 20 + R() * 30, "rgba(60,50,40,A)", 0.3, sx, sy, false);
    for (let c = 0; c < 3; c++) {
      const cx0 = R() * w, cy0 = R() * h;
      for (let i = 0; i < 8; i++) blot(ox, oy, w, h, cx0 + (R() - 0.5) * 50, cy0 + (R() - 0.5) * 60, 3 + R() * 7, "rgba(35,45,32,A)", 0.6, sx, sy, false);
    }
    // a boot-print smear across the middle
    blot(ox, oy, w, h, 120, 120, 70, "rgba(25,20,15,A)", 0.6, sx * 0.9, sy * 0.8, false);
    // dirty torn end
    const gr = g.createLinearGradient(0, oy + h - 70, 0, oy + h);
    gr.addColorStop(0, "rgba(80,58,30,0)"); gr.addColorStop(1, "rgba(80,58,30,0.6)");
    g.fillStyle = gr; g.fillRect(ox, oy + h - 70, w, 70);
    // side edge shade
    for (const x0 of [0, w]) {
      const gx = g.createLinearGradient(ox + x0, 0, ox + (x0 ? w - 14 : 14), 0);
      gx.addColorStop(0, "rgba(70,50,25,0.5)"); gx.addColorStop(1, "rgba(70,50,25,0)");
      g.fillStyle = gx; g.fillRect(ox + (x0 ? w - 14 : 0), oy, 14, h);
    }
  }

  // ---- TL: end face, spiral layers and the core ring ----
  {
    const ox = 0, oy = 0, w = 256, h = 256, cx = 128, cy = 128;
    g.save(); g.beginPath(); g.rect(ox, oy, w, h); g.clip();
    g.fillStyle = "#c9bd9f"; g.fillRect(ox, oy, w, h);
    // spiral of tissue layers
    g.lineWidth = 0.8;
    for (let th = 0; th < Math.PI * 2 * 58; th += 0.06) {
      const r = 50 + (th / (Math.PI * 2)) * 1.25;
      const a = 0.14 + 0.1 * Math.sin(th * 0.5);
      g.strokeStyle = `rgba(95,78,50,${a})`;
      g.beginPath();
      g.moveTo(cx + Math.cos(th) * r, cy + Math.sin(th) * r);
      g.lineTo(cx + Math.cos(th + 0.07) * (r + 0.015), cy + Math.sin(th + 0.07) * (r + 0.015));
      g.stroke();
    }
    grain(ox, oy, w, h, 1500, 0.22);
    // grime growing toward the outside, plus damp patches
    const rg = g.createRadialGradient(cx, cy, 70, cx, cy, 126);
    rg.addColorStop(0, "rgba(90,65,30,0)"); rg.addColorStop(1, "rgba(80,58,28,0.6)");
    g.fillStyle = rg; g.fillRect(ox, oy, w, h);
    blot(ox, oy, w, h, 170, 70, 40, "rgba(120,85,40,A)", 0.5, 1, 1, false);
    blot(ox, oy, w, h, 80, 190, 30, "rgba(50,45,35,A)", 0.4, 1, 1, false);
    for (let i = 0; i < 14; i++) blot(ox, oy, w, h, R() * w, R() * h, 4 + R() * 6, "rgba(40,48,35,A)", 0.5, 1, 1, false);
    // cardboard core ring
    g.fillStyle = "#8f6d44";
    g.beginPath(); g.arc(cx, cy, 53, 0, Math.PI * 2); g.arc(cx, cy, 43, 0, Math.PI * 2, true); g.fill("evenodd");
    g.strokeStyle = "rgba(40,26,12,0.7)"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, 53, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, 43, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry ----------
export default function make() {
  const N = 16;
  const HW = 0.05;                 // half width of the roll
  const RZ = 0.0555, RY = 0.0495;  // squashed outer radii
  const CZ = 0.0215, CY = 0.0192;  // core hole radii
  const CYC = RY * 1.035 + 0.0006; // centre height
  const XR = [-HW, 0, HW];
  const FR = [1.0, 1.035, 0.99];   // barrel bulge per ring
  const SC = 124 / 57.5;           // end-face px per mm (texture)

  const pos = [], nor = [], uv = [], idx = [];
  const px = (u, v) => [u / 512, 1 - v / 512];

  function wob(phi) {
    return 1 + 0.012 * Math.sin(3 * phi + 0.7) + 0.008 * Math.sin(5 * phi + 2.0);
  }
  function outer(i, f) {
    const phi = (2 * Math.PI * i) / N;
    const w = wob(phi) * f;
    return {
      z: RZ * w * Math.cos(phi),
      y: Math.max(0.0006, CYC + RY * w * Math.sin(phi)),
      phi,
    };
  }
  function addTris(ia, ib, ic, wantN) {
    // flip winding if geometric normal opposes the wanted direction
    const a = new THREE.Vector3(pos[ia * 3], pos[ia * 3 + 1], pos[ia * 3 + 2]);
    const b = new THREE.Vector3(pos[ib * 3], pos[ib * 3 + 1], pos[ib * 3 + 2]);
    const c = new THREE.Vector3(pos[ic * 3], pos[ic * 3 + 1], pos[ic * 3 + 2]);
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(wantN) >= 0) idx.push(ia, ib, ic); else idx.push(ia, ic, ib);
  }
  function vert(x, y, z, n, u, v) {
    pos.push(x, y, z); nor.push(n.x, n.y, n.z);
    const [uu, vv] = px(u, v); uv.push(uu, vv);
    return pos.length / 3 - 1;
  }

  // --- outer wall: 3 rings x (N+1) ---
  const wallBase = [];
  for (let k = 0; k < 3; k++) {
    wallBase.push(pos.length / 3);
    for (let i = 0; i <= N; i++) {
      const o = outer(i, FR[k]);
      const n = new THREE.Vector3(0, Math.sin(o.phi) / RY, Math.cos(o.phi) / RZ).normalize();
      const u = 258 + (i / N) * 252;
      const v = 2 + ((XR[k] + HW) / (2 * HW)) * 252;
      vert(XR[k], o.y, o.z, n, u, v);
    }
  }
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < N; i++) {
      const a = wallBase[k] + i, b = a + 1, c = wallBase[k + 1] + i, d = c + 1;
      const mid = new THREE.Vector3(0, pos[a * 3 + 1] - CYC, pos[a * 3 + 2]);
      addTris(a, b, c, mid); addTris(b, d, c, mid);
    }
  }

  // --- end faces: annulus from outer rim to core hole; the -X end has the core poking out ---
  const coreIn = { "-1": -HW - 0.0025, "1": HW - 0.004 };
  for (const s of [-1, 1]) {
    const fo = s < 0 ? FR[0] : FR[2];
    const o0 = pos.length / 3;
    const nrm = new THREE.Vector3(s, 0, 0);
    for (let i = 0; i <= N; i++) {
      const o = outer(i, fo);
      const u = 128 + (o.z / 0.0575) * 124 * (s < 0 ? -1 : 1);
      const v = 128 - ((o.y - CYC) / 0.0575) * 124;
      vert(s * HW, o.y, o.z, nrm, u, v);
    }
    const i0 = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const phi = (2 * Math.PI * i) / N;
      const z = CZ * wob(phi) * Math.cos(phi), y = CYC + CY * wob(phi) * Math.sin(phi);
      const u = 128 + (z / 0.0575) * 124 * (s < 0 ? -1 : 1);
      const v = 128 - ((y - CYC) / 0.0575) * 124;
      vert(coreIn[s], y, z, nrm, u, v);
    }
    for (let i = 0; i < N; i++) {
      const a = o0 + i, b = a + 1, c = i0 + i, d = c + 1;
      addTris(a, b, c, nrm); addTris(b, d, c, nrm);
    }
  }

  // --- inner wall of the core ---
  const inBase = [];
  for (const x of [coreIn["-1"], coreIn["1"]]) {
    inBase.push(pos.length / 3);
    for (let i = 0; i <= N; i++) {
      const phi = (2 * Math.PI * i) / N;
      const z = CZ * wob(phi) * Math.cos(phi), y = CYC + CY * wob(phi) * Math.sin(phi);
      const n = new THREE.Vector3(0, -Math.sin(phi) / CY, -Math.cos(phi) / CZ).normalize();
      const u = 258 + (i / N) * 252;
      const v = 258 + ((x - coreIn["-1"]) / (coreIn["1"] - coreIn["-1"])) * 252;
      vert(x, y, z, n, u, v);
    }
  }
  for (let i = 0; i < N; i++) {
    const a = inBase[0] + i, b = a + 1, c = inBase[1] + i, d = c + 1;
    const inward = new THREE.Vector3(0, CYC - pos[a * 3 + 1], -pos[a * 3 + 2]);
    addTris(a, b, c, inward); addTris(b, d, c, inward);
  }

  // --- loose sheet ---
  const startPhi = (-18 * Math.PI) / 180;
  const sz = 0.96 * RZ * Math.cos(startPhi), sy = CYC + 0.96 * RY * Math.sin(startPhi);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, sy, sz),
    new THREE.Vector3(0, 0.025, 0.066),
    new THREE.Vector3(0, 0.0105, 0.090),
    new THREE.Vector3(0, 0.0045, 0.122),
    new THREE.Vector3(0, 0.013, 0.158),   // crumpled hump
    new THREE.Vector3(0, 0.0045, 0.196),
    new THREE.Vector3(0, 0.0085, 0.232),
    new THREE.Vector3(0, 0.0035, 0.270),
    new THREE.Vector3(0, 0.0025, 0.305),
  ], false, "catmullrom", 0.4);
  const ROWS = 12, COLS = 4;
  const tear = [-0.03, 0.006, -0.012, 0.024, -0.006];
  const sBase = pos.length / 3;
  for (let i = 0; i <= ROWS; i++) {
    const t = i / ROWS;
    const p = curve.getPointAt(t);
    const width = 0.1 * (1 - 0.07 * t);
    const drift = 0.03 * t * t + 0.008 * Math.sin(t * 5);
    for (let j = 0; j <= COLS; j++) {
      const u = j / COLS;
      const edge = Math.abs(u - 0.5) * 2;
      let y = p.y + (t > 0.1 ? (0.005 * edge * edge + Math.sin(t * 15 + j * 2.1) * 0.0035 * t + (i === ROWS ? 0.006 * (j % 2) : 0)) : 0);
      y = Math.max(0.0008, y);
      let z = p.z + (i === ROWS ? tear[j] : 0) + (j - 2) * 0.004 * Math.sin(t * 9);
      const x = (u - 0.5) * width + drift;
      vert(x, y, z, new THREE.Vector3(0, 1, 0), 3 + u * 250, 259 + t * 250);
    }
  }
  const stride = COLS + 1;
  for (let i = 0; i < ROWS; i++) {
    for (let j = 0; j < COLS; j++) {
      const a = sBase + i * stride + j, b = a + 1, c = a + stride, d = c + 1;
      addTris(a, c, b, new THREE.Vector3(0, 1, 0));
      addTris(b, c, d, new THREE.Vector3(0, 1, 0));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  // sheet normals: recompute from faces for the crumpled surface
  {
    const g2 = geo.clone();
    g2.computeVertexNormals();
    const n2 = g2.attributes.normal, n1 = geo.attributes.normal;
    for (let v = sBase; v < pos.length / 3; v++) {
      const nx = n2.getX(v), ny = n2.getY(v), nz = n2.getZ(v);
      n1.setXYZ(v, nx, ny, nz);
    }
    n1.needsUpdate = true;
  }

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.95,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "toilet-paper-roll";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
