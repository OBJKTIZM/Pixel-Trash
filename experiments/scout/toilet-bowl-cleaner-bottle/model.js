import * as THREE from "three";

// Toilet bowl cleaner bottle: 750 ml, opaque blue plastic, duck-neck, child-proof cap.
// Metres. Y up, origin on the ground under the middle of the body, front +Z.

export default function make() {
  const V = THREE.Vector3;
  const SIDES = 12;
  const T = (k) => -Math.PI + (2 * Math.PI * k) / SIDES; // k=0 back, k=6 front, +X to the right of the front
  const TEX = 512;

  // ---- sizes ----
  const A = 0.045, B = 0.0275; // body half width, half depth
  const RN = 0.0125; // neck radius
  const RC = 0.0175; // cap radius

  // arc-length u around the body, so print keeps its real proportions
  const uBody = (() => {
    const pts = [];
    for (let k = 0; k <= SIDES; k++) pts.push([A * Math.sin(T(k)), B * Math.cos(T(k))]);
    const acc = [0];
    for (let k = 1; k <= SIDES; k++) {
      acc.push(acc[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    }
    return acc.map((a) => a / acc[SIDES]);
  })();
  const uFlat = Array.from({ length: SIDES + 1 }, (_, k) => k / SIDES);

  // ---- geometry buffers ----
  const pos = [], uv = [], idx = [];
  const bands = []; // vertex base of each band/fan, to smooth the seam
  const push = (p, u, py) => { pos.push(p.x, p.y, p.z); uv.push(u, 1 - py / TEX); };

  function band(Ra, Rb, ua, pya, ub, pyb) {
    const base = pos.length / 3;
    Ra.forEach((p, k) => push(p, ua[k], pya));
    Rb.forEach((p, k) => push(p, ub[k], pyb));
    for (let k = 0; k < SIDES; k++) {
      const a0 = base + k, a1 = a0 + 1, b0 = base + 13 + k, b1 = b0 + 1;
      idx.push(a0, a1, b1, a0, b1, b0);
    }
    bands.push(base);
  }
  function fan(C, R, u, pyC, pyR, facingAxis) {
    const base = pos.length / 3;
    push(C, 0.5, pyC);
    R.forEach((p, k) => push(p, u[k], pyR));
    for (let k = 0; k < SIDES; k++) {
      if (facingAxis) idx.push(base, base + 1 + k, base + 2 + k);
      else idx.push(base, base + 2 + k, base + 1 + k);
    }
  }
  const bodyRing = (y, s, rx = A, rz = B) =>
    Array.from({ length: 13 }, (_, k) => new V(rx * s * Math.sin(T(k)), y, rz * s * Math.cos(T(k))));
  const tubeRing = (c, d, r, cosHalf = 1) => {
    const e1 = new V(1, 0, 0);
    const e2 = e1.clone().cross(d);
    return Array.from({ length: 13 }, (_, k) =>
      c.clone().addScaledVector(e1, r * Math.sin(T(k))).addScaledVector(e2, (r * Math.cos(T(k))) / cosHalf));
  };
  const dirElev = (deg) => new V(0, Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180));
  const pyBody = (y) => ((0.178 - y) / 0.178) * 384;

  // ---- body: base, chamfer, wall, shoulder, to the neck circle ----
  const baseR = bodyRing(0, 0.92);
  fan(new V(0, 0, 0), baseR, uBody, 384, 384, false);
  band(baseR, bodyRing(0.008, 1), uBody, pyBody(0), uBody, pyBody(0.008));
  band(bodyRing(0.008, 1), bodyRing(0.13, 1), uBody, pyBody(0.008), uBody, pyBody(0.13));
  band(bodyRing(0.13, 1), bodyRing(0.158, 0.86), uBody, pyBody(0.13), uBody, pyBody(0.158));
  band(bodyRing(0.158, 0.86), bodyRing(0.178, 1, RN, RN), uBody, pyBody(0.158), uBody, 0);

  // ---- neck: up, then bent forward like a duck, nozzle tipped slightly down ----
  const d0 = new V(0, 1, 0), d1 = dirElev(35), d2 = dirElev(-20);
  const P0 = new V(0, 0.178, 0);
  const P1 = P0.clone().addScaledVector(d0, 0.026);
  const P2 = P1.clone().addScaledVector(d1, 0.022);
  const P3 = P2.clone().addScaledVector(d2, 0.02);
  const half = (27.5 * Math.PI) / 180;
  const bis = (a, b) => a.clone().add(b).normalize();
  const rn0 = tubeRing(P0, d0, RN);
  const rn1 = tubeRing(P1, bis(d0, d1), RN, Math.cos(half));
  const rn2 = tubeRing(P2, bis(d1, d2), RN, Math.cos(half));
  const rn3 = tubeRing(P3, d2, RN);
  band(rn0, rn1, uFlat, 392, uFlat, 404);
  band(rn1, rn2, uFlat, 404, uFlat, 416);
  band(rn2, rn3, uFlat, 416, uFlat, 428);

  // ---- child-proof cap on the nozzle ----
  const P4 = P3.clone().addScaledVector(d2, 0.032);
  const P5 = P4.clone().addScaledVector(d2, 0.008);
  const c0 = tubeRing(P3, d2, RC);
  const c1 = tubeRing(P4, d2, RC);
  const c2 = tubeRing(P5, d2, 0.0095);
  band(rn3, c0, uFlat, 436, uFlat, 440); // the cap's back face, a step wider than the neck
  band(c0, c1, uFlat, 444, uFlat, 484); // ridged sleeve
  band(c1, c2, uFlat, 484, uFlat, 498); // tapered shoulder
  fan(P5, c2, uFlat, 508, 498, true); // the nozzle end

  // flip tab on top of the cap: a small wedge, tall at the back
  {
    const M = P3.clone().addScaledVector(d2, 0.016);
    const up = new V(0, 1, 0).addScaledVector(d2, -d2.y).normalize();
    const X = new V(1, 0, 0);
    const Bc = M.clone().addScaledVector(up, RC * 0.955);
    const at = (a, s, h) => Bc.clone().addScaledVector(d2, a).addScaledVector(X, s).addScaledVector(up, h);
    const b0 = at(-0.011, -0.0075, 0), b1 = at(-0.011, 0.0075, 0);
    const f1 = at(0.011, 0.0075, 0), f0 = at(0.011, -0.0075, 0);
    const t0 = at(-0.011, -0.0075, 0.007), t1 = at(-0.011, 0.0075, 0.007);
    const inside = at(0, 0, 0.002);
    const base = pos.length / 3;
    const verts = [b0, b1, f1, f0, t0, t1];
    verts.forEach((p) => push(p, 0.5, 442));
    const tris = [[0, 1, 5], [0, 5, 4], [4, 5, 2], [4, 2, 3], [0, 4, 3], [1, 2, 5]];
    for (const [i, j, k] of tris) {
      const n = verts[j].clone().sub(verts[i]).cross(verts[k].clone().sub(verts[i]));
      const c = verts[i].clone().add(verts[j]).add(verts[k]).divideScalar(3);
      if (n.dot(c.sub(inside)) >= 0) idx.push(base + i, base + j, base + k);
      else idx.push(base + i, base + k, base + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // smooth the seam at the back
  {
    const n = geo.getAttribute("normal");
    for (const base of bands) {
      for (const off of [0, 13]) {
        const i = base + off, j = base + off + 12;
        const v = new V(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
        n.setXYZ(j, v.x, v.y, v.z);
      }
    }
  }

  // ---- texture ----
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(TEX, TEX);
  cv.width = TEX; cv.height = TEX;
  const g = cv.getContext("2d");
  let seed = 7771;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const R = (a, b) => a + (b - a) * rnd();

  const BLUE = "#2e62a8", CAP = "#d8dad2";
  g.fillStyle = CAP; g.fillRect(0, 0, TEX, TEX);
  // body and neck plastic
  let grad = g.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, "#3a6fb2"); grad.addColorStop(0.5, "#2f64aa"); grad.addColorStop(1, "#28558f");
  g.fillStyle = grad; g.fillRect(0, 0, TEX, 384);
  g.fillStyle = "#2f63a8"; g.fillRect(0, 384, TEX, 51);

  // mottled fading
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.035)" : "rgba(10,20,50,0.04)";
    g.beginPath(); g.ellipse(R(0, 512), R(0, 430), R(12, 46), R(8, 30), R(0, 3), 0, Math.PI * 2); g.fill();
  }
  // sun-faded streak on the front right
  grad = g.createLinearGradient(300, 0, 470, 0);
  grad.addColorStop(0, "rgba(180,205,235,0)"); grad.addColorStop(0.5, "rgba(180,205,235,0.22)"); grad.addColorStop(1, "rgba(180,205,235,0)");
  g.fillStyle = grad; g.fillRect(300, 0, 170, 384);

  // ---- front label: cream with a teal head and a red foot, half torn off ----
  const lx0 = 122, lx1 = 390, ly0 = 114, ly1 = 319;
  g.save();
  g.beginPath(); g.rect(lx0, ly0, lx1 - lx0, ly1 - ly0); g.clip();
  g.fillStyle = "#ece8da"; g.fillRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
  g.fillStyle = "#17807e"; g.fillRect(lx0, ly0, lx1 - lx0, 58);
  g.fillStyle = "#c2432d"; g.fillRect(lx0, ly1 - 36, lx1 - lx0, 36);
  // diagonal sweep
  g.fillStyle = "rgba(60,170,160,0.35)";
  g.beginPath(); g.moveTo(lx0, 250); g.lineTo(lx1, 190); g.lineTo(lx1, 215); g.lineTo(lx0, 280); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#ffffff"; g.font = "900 46px Arial, Helvetica, sans-serif";
  g.fillText("GLIMMO", 262, 144);
  g.font = "700 13px Arial, Helvetica, sans-serif"; g.fillText("FRESH BOWL FORMULA", 262, 167);
  g.fillStyle = "#16335f"; g.font = "900 40px Arial, Helvetica, sans-serif";
  g.fillText("TOILET", 262, 205);
  g.font = "800 25px Arial, Helvetica, sans-serif"; g.fillText("BOWL CLEANER", 262, 235);
  g.fillStyle = "#16335f"; g.font = "700 11px Arial, Helvetica, sans-serif";
  g.fillText("REMOVES LIMESCALE + STAINS", 262, 256);
  g.fillStyle = "#ffffff"; g.font = "900 22px Arial, Helvetica, sans-serif"; g.fillText("750 ml", 330, 303);
  // warning diamond
  g.fillStyle = "#ffd23a"; g.beginPath(); g.moveTo(170, 286); g.lineTo(188, 303); g.lineTo(170, 318); g.lineTo(152, 303); g.fill();
  g.fillStyle = "#222"; g.font = "900 16px Arial"; g.fillText("!", 170, 303);
  // little bowl sparkle
  g.fillStyle = "#17807e"; g.beginPath(); g.ellipse(352, 266, 17, 8, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(352, 265, 12, 4.5, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e3b516";
  for (const [sx, sy, sr] of [[372, 252, 6], [336, 249, 4]]) {
    g.beginPath(); g.moveTo(sx, sy - sr); g.lineTo(sx + sr / 3, sy - sr / 3); g.lineTo(sx + sr, sy); g.lineTo(sx + sr / 3, sy + sr / 3);
    g.lineTo(sx, sy + sr); g.lineTo(sx - sr / 3, sy + sr / 3); g.lineTo(sx - sr, sy); g.lineTo(sx - sr / 3, sy - sr / 3); g.fill();
  }
  g.restore();

  // tear the left half away: bare plastic with glue and flecks
  const tear = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    tear.push([215 + 95 * t + (i % 2 ? R(-14, 4) : R(-4, 16)) + 8 * Math.sin(i * 1.7), ly0 - 6 + t * (ly1 - ly0 + 12)]);
  }
  g.fillStyle = grad = g.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, "#3a6fb2"); grad.addColorStop(0.5, "#2f64aa"); grad.addColorStop(1, "#28558f");
  g.beginPath(); g.moveTo(lx0 - 12, ly0 - 8);
  g.lineTo(tear[0][0], tear[0][1]);
  tear.forEach((p) => g.lineTo(p[0], p[1]));
  g.lineTo(lx0 - 12, ly1 + 8); g.closePath(); g.fill();
  // glue ghosts and a lighter rectangle where the label was
  g.fillStyle = "rgba(200,210,215,0.10)";
  g.fillRect(lx0, ly0, 120, ly1 - ly0);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(225,225,200,0.20)" : "rgba(30,30,25,0.12)";
    const yy = R(ly0, ly1), xx = R(lx0 - 4, 255);
    if (xx < 215 + 95 * ((yy - ly0) / (ly1 - ly0)) - 6) g.fillRect(xx, yy, R(8, 40), R(2, 6));
  }
  // ragged paper edge and lifted rim along the tear
  g.strokeStyle = "rgba(255,255,245,0.7)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(tear[0][0], tear[0][1]); tear.forEach((p) => g.lineTo(p[0], p[1])); g.stroke();
  g.strokeStyle = "rgba(20,20,20,0.25)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(tear[0][0] + 3, tear[0][1]); tear.forEach((p) => g.lineTo(p[0] + 3, p[1])); g.stroke();
  // paper scraps stuck on the bare side
  g.fillStyle = "#e6e0cf";
  g.fillRect(152, 126, 14, 7); g.fillRect(140, 262, 10, 5); g.fillRect(190, 300, 16, 6);

  // ---- small remnant of the back label at the seam ----
  const back = (ox) => {
    g.save(); g.translate(ox, 0);
    g.fillStyle = "#e4e0d2"; g.fillRect(-26, 140, 40, 150);
    g.fillStyle = "#8c8f94";
    for (let i = 0; i < 9; i++) g.fillRect(-20, 152 + i * 14, i % 3 === 2 ? 22 : 32, 4);
    g.fillStyle = "#c2432d"; g.fillRect(-26, 140, 40, 8);
    g.restore();
  };
  back(512); back(0);

  // ---- dirt, drips and scuffs over the whole body strip ----
  grad = g.createLinearGradient(0, 300, 0, 386);
  grad.addColorStop(0, "rgba(70,62,40,0)"); grad.addColorStop(1, "rgba(70,62,40,0.5)");
  g.fillStyle = grad; g.fillRect(0, 300, TEX, 86);
  grad = g.createLinearGradient(0, 100, 0, 10);
  grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(0,0,0,0.0)");
  for (let i = 0; i < 90; i++) { // scuffs
    g.strokeStyle = `rgba(230,236,245,${R(0.12, 0.35)})`; g.lineWidth = R(0.8, 1.8);
    const x = R(0, 512), y = R(20, 370), a = R(-0.7, 0.7), l = R(8, 38);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 6; i++) { // dirty runs
    const x = R(0, 512);
    g.fillStyle = "rgba(60,55,35,0.16)"; g.fillRect(x, R(150, 250), R(2, 5), R(40, 120));
  }
  // neck is a little dirty
  g.fillStyle = "rgba(60,55,35,0.14)"; g.fillRect(0, 388, TEX, 44);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = "rgba(230,236,245,0.25)"; g.lineWidth = 1;
    const x = R(0, 512), y = R(390, 430);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-14, 14), y + R(-3, 3)); g.stroke();
  }

  // ---- cap: pale plastic, ridges, grime, crust ----
  g.fillStyle = CAP; g.fillRect(0, 434, TEX, 78);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(60,60,40,0.07)";
    g.fillRect(R(0, 512), R(434, 512), R(5, 24), R(3, 10));
  }
  for (let i = 0; i < 48; i++) { // grip ridges
    const x = (i * TEX) / 48;
    g.fillStyle = "rgba(70,72,66,0.32)"; g.fillRect(x, 446, 3, 38);
    g.fillStyle = "rgba(255,255,255,0.30)"; g.fillRect(x + 4, 446, 2, 38);
  }
  g.fillStyle = "rgba(75,70,50,0.22)"; g.fillRect(0, 434, TEX, 12);
  // dried cleaner on the nozzle end: a pale crust, running back over the sleeve
  g.fillStyle = "#4b4f52"; g.fillRect(0, 500, TEX, 12);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = rnd() < 0.7 ? "rgba(246,244,232,0.92)" : "rgba(200,222,230,0.85)";
    g.beginPath(); g.ellipse(R(0, 512), R(486, 508), R(3, 11), R(2, 6), R(0, 3), 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 22; i++) {
    g.fillStyle = "rgba(235,238,230,0.85)";
    g.fillRect(R(0, 512), 470, R(2, 5), R(12, 26));
  }
  g.fillStyle = "#4b4f52"; g.fillRect(200, 504, 112, 8);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "toilet-bowl-cleaner-bottle";
  const group = new THREE.Group();
  group.name = "toilet bowl cleaner bottle";
  group.add(mesh);
  return group;
}
