import * as THREE from "three";

// Slow cooker, found as junk: oval metal shell, stoneware crock resting on the shell's lip,
// glass dome lid (cracked, knob gone), moulded side handles, a front dial, a cut-short cord.
// Metres. Y up, origin under the middle, front is +Z.

const N = 20; // sides of the big ovals
const RX = 0.166; // half length of the shell (handles add the rest)
const RZ = 0.13; // half width of the shell
const NEXP = 2.6; // superellipse exponent: an oval with fairly flat sides
const TEX = 1024;
const PXM = 1000; // texture pixels per metre

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One closed ring of the oval at height y with half sizes rx, rz. mods: {index: {in, dy}} pushes
// single points in or down (dents, chips).
function ringR(y, rx, rz, mods) {
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N;
    const t = (k / N) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    let x = rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / NEXP);
    let z = rz * Math.sign(s) * Math.pow(Math.abs(s), 2 / NEXP);
    let yy = y;
    const m = mods && mods[k];
    if (m) {
      if (m.in) {
        x *= (rx - m.in) / rx;
        z *= (rz - m.in) / rz;
      }
      if (m.dy) yy += m.dy;
    }
    pts.push(new THREE.Vector3(x, yy, z));
  }
  return pts;
}
const ringD = (y, d, mods) => ringR(y, RX - d, RZ - d, mods);

// Round ring of n sides around the Y axis, or the Z axis (facing +z).
function ringC(cx, cy, cz, r, n, axis) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = ((i % n) / n) * Math.PI * 2;
    if (axis === "y") pts.push(new THREE.Vector3(cx + r * Math.cos(a), cy, cz + r * Math.sin(a)));
    else pts.push(new THREE.Vector3(cx + r * Math.cos(a), cy - r * Math.sin(a), cz));
  }
  return pts;
}

// Tube rings along a path with oval section (r1 along frame vector e1, r2 along e1 x tangent).
function sweepRings(path, r1, r2, n, frame) {
  return path.map((p, k) => {
    const t = path[Math.min(k + 1, path.length - 1)].clone().sub(path[Math.max(k - 1, 0)]).normalize();
    const e1 = frame(t);
    const e2 = new THREE.Vector3().crossVectors(e1, t).normalize();
    const ring = [];
    for (let i = 0; i <= n; i++) {
      const a = ((i % n) / n) * Math.PI * 2;
      ring.push(p.clone().addScaledVector(e1, Math.cos(a) * r1(k)).addScaledVector(e2, Math.sin(a) * r2(k)));
    }
    return ring;
  });
}

// Skin a list of rings (a Vector3 in the list is a point the surface closes to). The side the
// surface faces is the direction of travel crossed with the direction round the ring.
function loft(profile, opt = {}) {
  const n = profile.find((p) => Array.isArray(p)).length - 1;
  const rings = profile.map((p) =>
    Array.isArray(p) ? p : Array.from({ length: n + 1 }, () => p.clone())
  );
  const vs = [opt.y0 ?? 0];
  for (let j = 1; j < rings.length; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += rings[j][i].distanceTo(rings[j - 1][i]);
    vs.push(vs[j - 1] + (s / n) * PXM);
  }
  const x0 = opt.x0 ?? 0;
  const w = opt.w ?? TEX;
  const pos = [];
  const uv = [];
  const idx = [];
  rings.forEach((r, j) =>
    r.forEach((p, i) => {
      pos.push(p.x, p.y, p.z);
      let px;
      let py;
      if (opt.uvFn) [px, py] = opt.uvFn(p, j, i);
      else if (opt.uvConst) [px, py] = opt.uvConst;
      else {
        px = x0 + (i / n) * w;
        py = vs[j];
      }
      uv.push(px / TEX, 1 - py / TEX);
    })
  );
  const same = (j1, i1, j2, i2) => rings[j1][i1].distanceToSquared(rings[j2][i2]) < 1e-14;
  const W = n + 1;
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * W + i;
      const b = a + 1;
      const c = a + W;
      const d = c + 1;
      if (!same(j, i, j + 1, i) && !same(j, i, j, i + 1) && !same(j + 1, i, j, i + 1)) idx.push(a, c, b);
      if (!same(j, i + 1, j + 1, i) && !same(j, i + 1, j + 1, i + 1) && !same(j + 1, i, j + 1, i + 1))
        idx.push(b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // close the shading across the seam
  const nr = geo.attributes.normal;
  for (let j = 0; j < rings.length; j++) {
    const a = j * W;
    const b = j * W + n;
    const v = new THREE.Vector3(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b));
    if (v.lengthSq() > 1e-12) {
      v.normalize();
      nr.setXYZ(a, v.x, v.y, v.z);
      nr.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return { geo, vs, end: vs[vs.length - 1] };
}

export default function make() {
  const group = new THREE.Group();
  group.name = "slow cooker";

  const canvas = document.createElement("canvas");
  canvas.width = TEX;
  canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = (o) => new THREE.MeshStandardMaterial({ map: tex, ...o });
  const shellMat = mat({ roughness: 0.55, metalness: 0.2 });
  const crockMat = mat({ roughness: 0.32, metalness: 0 });
  const bandMat = mat({ roughness: 0.45, metalness: 0.25 });
  const plasticMat = mat({ roughness: 0.6, metalness: 0 });
  const glassMat = mat({ roughness: 0.15, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });

  const add = (res, m, name) => {
    const mesh = new THREE.Mesh(res.geo, m);
    mesh.name = name;
    group.add(mesh);
    return res;
  };

  // texture patches (pixel positions in the atlas)
  const PLASTIC = [250, 820];
  const CORD = [370, 820];
  const METAL = [520, 820];

  // ---------- shell ----------
  const shellDent = { 6: { in: 0.004 } };
  add(loft([new THREE.Vector3(0, 0, 0), ringD(0, 0.035)], { uvConst: PLASTIC }), shellMat, "shell base");
  let y0 = 0;
  const foot = loft([ringD(0, 0.035), ringD(0.01, 0.035)], { y0 });
  add(foot, shellMat, "foot");
  const ledge = loft([ringD(0.01, 0.035), ringD(0.01, 0.02)], { y0: foot.end });
  add(ledge, shellMat, "ledge");
  const bodyYs = [0.01, 0.04, 0.09, 0.125, 0.146];
  const body = loft(
    [ringD(0.01, 0.02), ringD(0.04, 0.007), ringD(0.09, 0.001, shellDent), ringD(0.125, 0), ringD(0.146, 0)],
    { y0: ledge.end }
  );
  add(body, shellMat, "shell body");
  const lip = loft([ringD(0.146, 0), ringD(0.146, 0.01)], { y0: body.end });
  add(lip, shellMat, "shell lip");
  const shellEnd = lip.end;
  const vOfY = (y) => {
    for (let k = 0; k < bodyYs.length - 1; k++) {
      if (y <= bodyYs[k + 1]) return body.vs[k] + ((y - bodyYs[k]) / (bodyYs[k + 1] - bodyYs[k])) * (body.vs[k + 1] - body.vs[k]);
    }
    return body.end;
  };

  // ---------- crock (rim has a chip at index 3) ----------
  const chip = { 3: { dy: -0.007 } };
  const CY0 = 200;
  const k1 = loft([ringD(0.146, 0.003), ringD(0.152, 0.003)], { y0: CY0 });
  const k2 = loft([ringD(0.152, 0.003), ringD(0.152, 0.01)], { y0: k1.end });
  const k3 = loft([ringD(0.152, 0.01), ringD(0.172, 0.01, chip)], { y0: k2.end });
  const k4 = loft([ringD(0.172, 0.01, chip), ringD(0.172, 0.016, chip)], { y0: k3.end });
  const k5 = loft(
    [
      ringD(0.172, 0.016, chip),
      ringD(0.15, 0.018),
      ringD(0.115, 0.026),
      ringD(0.085, 0.045),
      ringD(0.074, 0.065),
      new THREE.Vector3(0, 0.07, 0),
    ],
    { y0: k4.end }
  );
  [k1, k2, k3, k4, k5].forEach((k, i) => add(k, crockMat, "crock " + (i + 1)));
  const crockEnd = k5.end;

  // ---------- lid: metal band round the glass, glass dome, bare collar where the knob was ----------
  const BY0 = Math.ceil(crockEnd) + 14;
  const b1 = loft([ringD(0.172, 0.006), ringD(0.182, 0.006)], { y0: BY0 });
  const b2 = loft([ringD(0.182, 0.006), ringD(0.182, 0.012)], { y0: b1.end });
  add(b1, bandMat, "lid band");
  add(b2, bandMat, "lid band top");
  const bandEnd = b2.end;
  const GY0 = Math.ceil(bandEnd) + 14;
  const dome = (y, s) => ringR(y, (RX - 0.012) * s, (RZ - 0.012) * s);
  const glass = loft(
    [dome(0.182, 1), dome(0.198, 0.985), dome(0.22, 0.92), dome(0.24, 0.78), dome(0.253, 0.52), dome(0.259, 0.22), new THREE.Vector3(0, 0.2595, 0)],
    { y0: GY0 }
  );
  add(glass, glassMat, "glass lid");
  glassMat.userData.name = "glass";
  const collar = loft(
    [
      ringC(0, 0.256, 0, 0.013, 8, "y"),
      ringC(0, 0.27, 0, 0.011, 8, "y"),
      ringC(0, 0.27, 0, 0.0065, 8, "y"),
      ringC(0, 0.264, 0, 0.0065, 8, "y"),
      new THREE.Vector3(0, 0.264, 0),
    ],
    { uvConst: METAL }
  );
  add(collar, bandMat, "knob socket");

  // ---------- side handles: one loop each, rooted inside the shell wall ----------
  for (const sgn of [1, -1]) {
    const pts = [
      [0.152, 0.134],
      [0.172, 0.133],
      [0.186, 0.119],
      [0.189, 0.099],
      [0.179, 0.081],
      [0.152, 0.07],
    ].map(([x, y]) => new THREE.Vector3(x * sgn, y, 0));
    const path = new THREE.CatmullRomCurve3(pts, false, "centripetal").getPoints(8);
    const flare = (k) => 1 + 0.45 * Math.pow(Math.abs(k - 4) / 4, 1.5);
    const rings = sweepRings(path, (k) => 0.0125 * flare(k), (k) => 0.0065 * flare(k), 6, () => new THREE.Vector3(0, 0, 1));
    add(loft(rings, { uvConst: PLASTIC }), plasticMat, sgn > 0 ? "handle right" : "handle left");
  }

  // ---------- front dial (still there) and its bezel ----------
  const DY = 0.062;
  const dialUV = (p) => [80 + p.x * 3243, 920 - (p.y - DY) * 3243];
  const dial = [
    ringC(0, DY, 0.124, 0.021, 12, "z"),
    ringC(0, DY, 0.136, 0.021, 12, "z"),
    ringC(0, DY, 0.138, 0.0185, 12, "z"),
    new THREE.Vector3(0, DY, 0.138),
  ];
  add(loft(dial, { uvFn: dialUV }), plasticMat, "dial");
  const bezel = [ringC(0, DY, 0.124, 0.029, 12, "z"), ringC(0, DY, 0.128, 0.029, 12, "z"), ringC(0, DY, 0.128, 0.0215, 12, "z")];
  add(loft(bezel, { uvConst: PLASTIC }), plasticMat, "dial bezel");

  // ---------- cord cut short, lying round the lower shell from the back ----------
  const surf = (deg, y, d) => {
    const t = (deg * Math.PI) / 180;
    const c = Math.cos(t);
    const s = Math.sin(t);
    return new THREE.Vector3(
      (RX - d) * Math.sign(c) * Math.pow(Math.abs(c), 2 / NEXP),
      y,
      (RZ - d) * Math.sign(s) * Math.pow(Math.abs(s), 2 / NEXP)
    );
  };
  const cordPath = [
    surf(-90, 0.044, 0.022),
    surf(-90, 0.044, 0.007),
    surf(-86, 0.044, 0.0035),
    surf(-78, 0.044, 0.0035),
    surf(-65, 0.044, 0.004),
    surf(-50, 0.044, 0.004),
    surf(-36, 0.044, 0.004),
  ];
  const cordRings = sweepRings(cordPath, () => 0.0055, () => 0.0055, 6, (t) => new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0)).normalize());
  cordRings.push(cordPath[cordPath.length - 1].clone());
  add(loft(cordRings, { uvConst: CORD }), plasticMat, "cord");

  // ================= texture =================
  const rnd = rng(7);
  const R = (a, b) => a + (b - a) * rnd();
  ctx.fillStyle = "#26221f";
  ctx.fillRect(0, 0, TEX, TEX);

  const speckles = (x, y, w, h, count, cols, rmax) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
      const r = R(0.5, rmax);
      ctx.fillRect(x + rnd() * w, y + rnd() * h, r, r);
    }
  };
  const blob = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const wrapBlob = (x, y, r, rgb, a) => {
    blob(x, y, r, rgb, a);
    if (x - r < 0) blob(x + TEX, y, r, rgb, a);
    if (x + r > TEX) blob(x - TEX, y, r, rgb, a);
  };

  // plastic patch (handles, bezel, shell underside)
  ctx.fillStyle = "#24201d";
  ctx.fillRect(PLASTIC[0] - 50, PLASTIC[1] - 25, 100, 50);
  speckles(PLASTIC[0] - 50, PLASTIC[1] - 25, 100, 50, 500, ["#3a342f", "#15120f", "#4a423a"], 2);
  // cord patch: yellowed cream
  ctx.fillStyle = "#cdbf98";
  ctx.fillRect(CORD[0] - 50, CORD[1] - 25, 100, 50);
  speckles(CORD[0] - 50, CORD[1] - 25, 100, 50, 300, ["#b4a57c", "#ddd0ab", "#8d7d57"], 2);
  // metal patch
  ctx.fillStyle = "#a9aaa8";
  ctx.fillRect(METAL[0] - 50, METAL[1] - 25, 100, 50);
  speckles(METAL[0] - 50, METAL[1] - 25, 100, 50, 300, ["#8f9092", "#c4c4c0", "#7a5a40"], 2);

  // ---- shell strip ----
  {
    const h = Math.ceil(shellEnd) + 4;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#8a6420");
    g.addColorStop(0.35, "#b48a30");
    g.addColorStop(1, "#c79f43");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TEX, h);
    // dust and tone patches
    for (let i = 0; i < 40; i++) wrapBlob(R(0, TEX), R(10, shellEnd), R(25, 70), "92,66,24", 0.14);
    for (let i = 0; i < 18; i++) wrapBlob(R(0, TEX), R(30, shellEnd), R(15, 40), "226,196,120", 0.1);
    speckles(0, 0, TEX, h, 5000, ["rgba(40,24,6,0.18)", "rgba(255,235,180,0.12)", "rgba(0,0,0,0.1)"], 2.2);
    // dark foot band
    ctx.fillStyle = "#2a2623";
    ctx.fillRect(0, 0, TEX, ledge.end + 1);
    speckles(0, 0, TEX, ledge.end, 300, ["#3d3732", "#171412"], 2);
    // rust at the foot and lip, and scattered
    for (let i = 0; i < 26; i++) wrapBlob(R(0, TEX), R(ledge.end, ledge.end + 40), R(8, 26), "122,54,18", R(0.5, 0.85));
    for (let i = 0; i < 12; i++) wrapBlob(R(0, TEX), R(body.end - 12, shellEnd), R(6, 18), "110,48,16", R(0.5, 0.8));
    for (let i = 0; i < 9; i++) wrapBlob(R(0, TEX), R(40, 140), R(5, 14), "128,60,22", R(0.5, 0.8));
    // rust runs and grime drips from the lip
    for (let i = 0; i < 26; i++) {
      const x = R(0, TEX);
      const len = R(30, 90);
      const gr = ctx.createLinearGradient(0, body.end, 0, body.end - len);
      gr.addColorStop(0, "rgba(96,44,16,0.5)");
      gr.addColorStop(1, "rgba(96,44,16,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(x, body.end - len, R(1.5, 4), len);
    }
    // scratches
    ctx.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = rnd() < 0.5 ? "rgba(240,222,170,0.4)" : "rgba(40,24,6,0.35)";
      const x = R(0, TEX);
      const y = R(ledge.end + 5, body.end);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + R(-26, 26), y + R(-8, 8));
      ctx.stroke();
    }
    // front label (u 0.25 is the middle of the front; the oval's UVs run narrower there)
    ctx.save();
    ctx.translate(256, vOfY(0.112));
    ctx.rotate(Math.PI);
    ctx.scale(0.74, 1);
    ctx.fillStyle = "#e4d9b8";
    ctx.fillRect(-62, -14, 124, 28);
    ctx.strokeStyle = "#5a3a1a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-60, -12, 120, 24);
    ctx.fillStyle = "#4a2f16";
    ctx.font = "bold 17px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SIMMERLY", 0, -1);
    ctx.font = "bold 7px sans-serif";
    ctx.fillText("3.5 L  ·  LOW  HIGH  WARM", 0, 9);
    speckles(-62, -14, 124, 28, 80, ["rgba(90,60,30,0.35)", "rgba(40,24,6,0.3)"], 1.6);
    ctx.fillStyle = "rgba(122,54,18,0.5)";
    ctx.fillRect(40, -14, 22, 6);
    ctx.restore();
    // dial marks on the shell
    ctx.save();
    ctx.translate(256, vOfY(DY));
    ctx.rotate(Math.PI);
    ctx.scale(0.74, 1);
    ctx.fillStyle = "#3b2a14";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HIGH", -62, 0);
    ctx.fillText("LOW", 62, 0);
    ctx.restore();
  }

  // ---- crock ----
  {
    const top = CY0 - 4;
    const bot = Math.ceil(crockEnd) + 4;
    ctx.fillStyle = "#e3d8ba";
    ctx.fillRect(0, top, TEX, bot - top);
    // tone: outer wall (k1..k3) a little warmer and grimy
    ctx.fillStyle = "#d8c9a3";
    ctx.fillRect(0, CY0, TEX, k3.end - CY0);
    ctx.fillStyle = "rgba(90,60,30,0.2)";
    ctx.fillRect(0, CY0, TEX, k1.end - CY0);
    // rim top: brown unglazed rim
    ctx.fillStyle = "#8a6a46";
    ctx.fillRect(0, k3.end, TEX, k4.end - k3.end);
    // glaze speckle
    speckles(0, top, TEX, bot - top, 5000, ["rgba(110,70,40,0.35)", "rgba(255,255,255,0.25)", "rgba(80,50,30,0.2)"], 1.8);
    // burnt-on food: a ring on the wall and a stain on the floor
    const wallV = k5.vs[2];
    const floorV = k5.vs[4];
    for (let i = 0; i < 30; i++) wrapBlob(R(0, TEX), R(wallV - 6, floorV), R(15, 40), "96,58,26", R(0.18, 0.4));
    const g = ctx.createLinearGradient(0, k5.vs[1], 0, floorV);
    g.addColorStop(0, "rgba(110,70,34,0)");
    g.addColorStop(0.5, "rgba(110,70,34,0.45)");
    g.addColorStop(1, "rgba(110,70,34,0.15)");
    ctx.fillStyle = g;
    ctx.fillRect(0, k5.vs[1], TEX, floorV - k5.vs[1]);
    for (let i = 0; i < 25; i++) wrapBlob(R(0, TEX), R(floorV, crockEnd), R(10, 28), "70,40,18", R(0.35, 0.65));
    // crazing
    ctx.strokeStyle = "rgba(100,70,40,0.4)";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 90; i++) {
      let x = R(0, TEX);
      let y = R(k3.end, crockEnd);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += R(-14, 14);
        y += R(-10, 10);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // chips: bare bisque at the rim near index 3, and a nick on the flange
    const cu = (3 / N) * TEX;
    ctx.fillStyle = "#7a5436";
    ctx.beginPath();
    ctx.ellipse(cu, k3.end + 6, 38, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c5a881";
    ctx.beginPath();
    ctx.ellipse(cu + 3, k3.end + 4, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5436";
    ctx.beginPath();
    ctx.ellipse((13 / N) * TEX, k1.vs[0] + 6, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse((9.2 / N) * TEX, k3.end + 3, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // hairline crack from the rim chip
    ctx.strokeStyle = "rgba(70,45,25,0.7)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cu + 6, k3.end + 14);
    ctx.lineTo(cu + 12, k3.end + 40);
    ctx.lineTo(cu + 6, k3.end + 70);
    ctx.stroke();
  }

  // ---- lid band ----
  {
    const top = BY0 - 3;
    const bot = Math.ceil(bandEnd) + 3;
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, "#8f908e");
    g.addColorStop(0.5, "#c3c3bf");
    g.addColorStop(1, "#8a8b89");
    ctx.fillStyle = g;
    ctx.fillRect(0, top, TEX, bot - top);
    speckles(0, top, TEX, bot - top, 700, ["rgba(110,70,40,0.5)", "rgba(40,40,40,0.35)", "rgba(255,255,255,0.3)"], 1.8);
    for (let i = 0; i < 14; i++) wrapBlob(R(0, TEX), R(top, bot), R(5, 12), "130,66,28", 0.6);
  }

  // ---- glass lid: alpha is the see-through; cracks radiate from the empty knob hole ----
  {
    const top = GY0 - 3;
    const bot = Math.ceil(glass.end) + 3;
    ctx.clearRect(0, top, TEX, bot - top);
    ctx.fillStyle = "rgba(198,222,216,0.26)";
    ctx.fillRect(0, top, TEX, bot - top);
    // smudges and dried mineral rings
    for (let i = 0; i < 30; i++) wrapBlob(R(0, TEX), R(top, bot), R(20, 55), "90,80,56", R(0.1, 0.22));
    for (let i = 0; i < 8; i++) wrapBlob(R(0, TEX), R(top, bot), R(14, 30), "255,255,255", R(0.15, 0.3));
    // dirtier toward the rim
    const gr = ctx.createLinearGradient(0, top, 0, top + 40);
    gr.addColorStop(0, "rgba(80,70,50,0.35)");
    gr.addColorStop(1, "rgba(80,70,50,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, top, TEX, 40);
    const crack = (u0, len, wob, w) => {
      // from the centre (end of the strip) toward the rim at column u0
      let x = u0;
      let y = glass.end - 2;
      const pts = [[x, y]];
      const steps = Math.ceil(len / 14);
      for (let s = 0; s < steps; s++) {
        x += R(-wob, wob);
        y -= len / steps;
        pts.push([x, y]);
      }
      for (const [col, lw, dx] of [["rgba(20,28,28,0.55)", w + 1.2, 1.2], ["rgba(240,250,248,0.95)", w, 0]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        pts.forEach(([px, py], k) => (k ? ctx.lineTo(px + dx, py) : ctx.moveTo(px + dx, py)));
        ctx.stroke();
      }
      return pts;
    };
    const full = glass.end - glass.vs[0];
    const main = crack(150, full * 0.98, 7, 3);
    // a branch off the long crack
    {
      const [bx, by] = main[Math.floor(main.length * 0.45)];
      ctx.strokeStyle = "rgba(240,250,248,0.9)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 30, by - 34);
      ctx.lineTo(bx + 52, by - 40);
      ctx.lineTo(bx + 92, by - 70);
      ctx.stroke();
    }
    crack(70, full * 0.55, 8, 2.6);
    crack(320, full * 0.4, 8, 2.4);
    crack(500, full * 0.7, 8, 2.6);
    crack(670, full * 0.3, 6, 1.6);
    crack(820, full * 0.5, 8, 2.4);
    crack(950, full * 0.35, 6, 1.6);
    // a ring crack around the hole
    ctx.strokeStyle = "rgba(240,250,248,0.8)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, glass.end - 22);
    ctx.lineTo(TEX, glass.end - 22);
    ctx.stroke();
  }

  // ---- dial face ----
  {
    const cx = 80;
    const cy = 920;
    ctx.fillStyle = "#26211d";
    ctx.fillRect(10, 850, 140, 140);
    ctx.fillStyle = "#312b26";
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e1a17";
    ctx.beginPath();
    ctx.arc(cx, cy, 53, 0, Math.PI * 2);
    ctx.fill();
    // ticks
    ctx.strokeStyle = "#cbbf9a";
    ctx.lineWidth = 2.5;
    for (let k = 0; k <= 4; k++) {
      const a = (-215 + k * 62) * (Math.PI / 180);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42);
      ctx.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
      ctx.stroke();
    }
    // pointer
    ctx.strokeStyle = "#e9dcb4";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 6);
    ctx.lineTo(cx - 36, cy - 14);
    ctx.stroke();
    speckles(10, 850, 140, 140, 300, ["rgba(255,255,255,0.12)", "rgba(0,0,0,0.25)"], 1.8);
  }

  tex.needsUpdate = true;
  return group;
}
