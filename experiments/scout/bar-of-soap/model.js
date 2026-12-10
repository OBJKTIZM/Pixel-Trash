import * as THREE from "three";

// Bar of soap, 0.09 x 0.03 x 0.058 m. One 512 px texture atlas:
//   top view  (0,0)-(320,206)   bottom (0,210)-(320,416)   side strip (0,424)-(512,512)
const A = 0.045, B = 0.029, H = 0.03;
const N = 12; // points per ring (rounded rectangle, 3 per corner)

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function ringPoints(a, b, r, y, wob, rnd) {
  const pts = [];
  const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; // corner centres
  for (let c = 0; c < 4; c++) {
    const [sx, sz] = cs[c];
    for (let k = 0; k < 3; k++) {
      const th = (c * 90 + k * 45) * Math.PI / 180;
      let x = sx * (a - r) + r * Math.cos(th);
      let z = sz * (b - r) + r * Math.sin(th);
      if (wob) { x += (rnd() - 0.5) * wob; z += (rnd() - 0.5) * wob; }
      pts.push([x, y, z]);
    }
  }
  return pts;
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  const R = rng(7);
  g.fillStyle = "#cfc196";
  g.fillRect(0, 0, 512, 512);

  const speckle = (x0, y0, w, h, n, cols, rmax) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(R() * cols.length) | 0];
      g.globalAlpha = 0.08 + R() * 0.25;
      g.beginPath();
      g.arc(x0 + R() * w, y0 + R() * h, 0.6 + R() * rmax, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const crack = (x, y, ang, len, w, col) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < len; i += 4) {
      ang += (R() - 0.5) * 0.9;
      x += Math.cos(ang) * 4; y += Math.sin(ang) * 4;
      g.lineTo(x, y);
      if (R() < 0.08) { g.stroke(); crack(x, y, ang + (R() - 0.5) * 2, len * 0.3, w * 0.7, col); g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };

  // ---- top ----
  const tg = g.createRadialGradient(160, 103, 10, 160, 103, 170);
  tg.addColorStop(0, "#b9a97a"); tg.addColorStop(0.5, "#d2c59b"); tg.addColorStop(1, "#a8935f");
  g.fillStyle = tg; g.fillRect(0, 0, 320, 206);
  speckle(0, 0, 320, 206, 900, ["#8a7650", "#f4efe0", "#a89468", "#6e6a48"], 2.2);
  // grime blotches around the rim
  for (let i = 0; i < 70; i++) {
    const x = R() * 320, y = R() * 206;
    const edge = Math.min(x, 320 - x, y, 206 - y);
    if (edge < 40) { g.fillStyle = "rgba(60,45,22,0.22)"; g.beginPath(); g.arc(x, y, 8 + R() * 20, 0, 7); g.fill(); }
  }
  // embossed stamp: oval border + name
  const stamp = (cx, cy) => {
    const draw = (dx, dy, col) => {
      g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 3;
      g.beginPath(); g.ellipse(cx + dx, cy + dy, 92, 50, 0, 0, 7); g.stroke();
      g.font = "bold 42px Georgia, 'Times New Roman', serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("LUMEN", cx + dx, cy + dy - 3);
      g.font = "bold 13px Georgia, serif";
      g.fillText("PURE  SOAP", cx + dx, cy + dy + 28);
    };
    draw(1.6, 1.6, "rgba(255,250,235,0.85)");
    draw(-1, -1, "rgba(70,55,30,0.7)");
    draw(0, 0, "#cbbd92");
  };
  stamp(160, 100);
  // wear: scrub the stamp away in patches with the base tone
  for (let i = 0; i < 70; i++) {
    g.fillStyle = "rgba(205,191,148," + (0.25 + R() * 0.4) + ")";
    g.beginPath(); g.arc(70 + R() * 180, 45 + R() * 110, 3 + R() * 9, 0, 7); g.fill();
  }
  // dried scum ring in the dish
  g.strokeStyle = "rgba(110,95,60,0.35)"; g.lineWidth = 5;
  g.beginPath(); g.ellipse(160, 103, 88, 40, 0, 0, 7); g.stroke();
  for (let i = 0; i < 5; i++) crack(30 + R() * 260, 20 + R() * 170, R() * 6.28, 40 + R() * 70, 1.4, "rgba(70,55,30,0.65)");
  // a stuck hair
  g.strokeStyle = "rgba(35,28,22,0.9)"; g.lineWidth = 1.6; g.lineCap = "round";
  g.beginPath(); g.moveTo(205, 150); g.bezierCurveTo(230, 130, 262, 160, 240, 175); g.bezierCurveTo(222, 186, 215, 160, 250, 158); g.stroke();
  // greenish mould and a rust stain
  speckle(10, 150, 80, 50, 70, ["#6e7a4a", "#59623c"], 3);
  g.fillStyle = "rgba(150,85,40,0.28)"; g.beginPath(); g.ellipse(268, 150, 26, 14, 0.5, 0, 7); g.fill();

  // ---- bottom (dirtier, flat, pitted) ----
  g.fillStyle = "#bba97d"; g.fillRect(0, 210, 320, 206);
  speckle(0, 210, 320, 206, 1300, ["#6b5a38", "#d9cfae", "#4d4a33", "#8a7650"], 2.6);
  for (let i = 0; i < 4; i++) crack(20 + R() * 280, 230 + R() * 170, R() * 6.28, 60 + R() * 60, 1.5, "rgba(55,42,24,0.7)");
  g.fillStyle = "rgba(60,48,28,0.35)"; g.beginPath(); g.ellipse(160, 313, 100, 45, 0, 0, 7); g.fill();

  // ---- side strip ----
  const sy = 424, sh = 88;
  const sg = g.createLinearGradient(0, sy, 0, sy + sh);
  sg.addColorStop(0, "#d6cba8"); sg.addColorStop(0.7, "#c8bb92"); sg.addColorStop(1, "#8d7b54");
  g.fillStyle = sg; g.fillRect(0, sy, 512, sh);
  speckle(0, sy, 512, sh, 900, ["#8a7650", "#efe8d2", "#6b5a38"], 1.8);
  // vertical grime streaks
  for (let i = 0; i < 70; i++) {
    const x = R() * 512;
    g.fillStyle = "rgba(80,62,34," + (0.04 + R() * 0.07) + ")";
    g.fillRect(x, sy, 1 + R() * 3, 20 + R() * 60);
  }
  // dark scum band along the bottom edge, bright top edge
  g.fillStyle = "rgba(55,42,24,0.4)"; g.fillRect(0, sy + 70, 512, 18);
  g.fillStyle = "rgba(250,245,225,0.25)"; g.fillRect(0, sy, 512, 6);
  for (let i = 0; i < 9; i++) crack(R() * 512, sy + 6 + R() * 50, R() < 0.5 ? 1.57 : -1.57, 20 + R() * 40, 1.3, "rgba(60,45,25,0.7)");
  // a few chunky nicks
  for (let i = 0; i < 6; i++) {
    g.fillStyle = "rgba(60,45,25,0.55)";
    g.beginPath(); g.ellipse(R() * 512, sy + 20 + R() * 50, 3 + R() * 5, 2 + R() * 3, R(), 0, 7); g.fill();
  }
  speckle(0, sy, 512, sh, 40, ["#6e7a4a"], 3);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const rnd = rng(3);
  // rings: y, inset, corner radius, wobble
  const defs = [
    [0.0, 0.0045, 0.0075, 0.0006],
    [0.003, 0.0012, 0.0085, 0.0007],
    [0.015, 0.0, 0.0095, 0.0010],   // waist
    [0.026, 0.0012, 0.0090, 0.0010],
    [0.0292, 0.0050, 0.0085, 0.0007],
    [0.0296, 0.0095, 0.0090, 0.0006], // rim
    [0.0256, 0.0165, 0.0080, 0.0], // dish wall
  ];
  const rings = defs.map(([y, ins, r, w]) => ringPoints(A - ins, B - ins * 1.0, r, y, w, rnd));
  // dish ring is a smaller oval
  rings[6] = ringPoints(0.031, 0.0145, 0.0075, 0.0252, 0, rnd);
  // worn corner (front right): pulled in and lowered, and a broken chip at the back left
  const wear = (ri, ci, dx, dz, dy) => { for (let k = 0; k < 3; k++) { const p = rings[ri][ci * 3 + k]; p[0] -= Math.sign(p[0]) * dx; p[2] -= Math.sign(p[2]) * dz; p[1] -= dy; } };
  wear(3, 0, 0.0030, 0.0030, 0.0016);
  wear(4, 0, 0.0055, 0.0050, 0.0040);
  wear(5, 0, 0.0035, 0.0030, 0.0030);
  wear(2, 0, 0.0008, 0.0008, 0);
  wear(4, 2, 0.0025, 0.0020, 0.0014);
  wear(5, 2, 0.0015, 0.0012, 0.0008);
  // slight tilt on top from uneven use
  for (let ri = 4; ri <= 6; ri++) rings[ri].forEach(p => { p[1] -= 0.0007 * (p[0] / A); });
  const topCentre = [0.001, 0.0238, 0.0], botCentre = [0, 0.0004, 0];

  // canonical vertex ids for shared normals
  const canon = []; // canonical positions
  const cid = new Map();
  const key = p => p.map(v => v.toFixed(6)).join(",");
  const canonOf = p => { const k = key(p); if (!cid.has(k)) { cid.set(k, canon.length); canon.push(p); } return cid.get(k); };

  const verts = []; // {c, uv}
  const idx = [];
  const topUV = (x, z) => [((0.5 + x / (2 * A)) * 320) / 512, 1 - ((0.5 + z / (2 * B)) * 206) / 512];
  const botUV = (x, z) => [((0.5 + x / (2 * A)) * 320) / 512, 1 - (210 + (0.5 - z / (2 * B)) * 206) / 512];
  const sideUV = (i, y) => [(i / N) * 0.999, 1 - (424 + (1 - Math.min(y, H) / H) * 88) / 512];
  const add = (p, uv) => { verts.push({ c: canonOf(p), p, uv }); return verts.length - 1; };

  // side bands: rings 0..4
  let prev = null;
  for (let ri = 0; ri <= 4; ri++) {
    const row = [];
    for (let i = 0; i <= N; i++) { const p = rings[ri][i % N]; row.push(add(p, sideUV(i, p[1]))); }
    if (prev) for (let i = 0; i < N; i++) { idx.push(prev[i], row[i], prev[i + 1], prev[i + 1], row[i], row[i + 1]); }
    prev = row;
  }
  // top: rings 4,5,6 in planar uv, then fan to centre
  let ptop = [];
  for (let ri = 4; ri <= 6; ri++) {
    const row = rings[ri].map(p => add(p, topUV(p[0], p[2])));
    if (ptop.length) for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(ptop[i], row[i], ptop[j], ptop[j], row[i], row[j]); }
    ptop = row;
  }
  const tc = add(topCentre, topUV(topCentre[0], topCentre[2]));
  for (let i = 0; i < N; i++) idx.push(ptop[i], tc, ptop[(i + 1) % N]);
  // bottom fan
  const bot = rings[0].map(p => add(p, botUV(p[0], p[2])));
  const bc = add(botCentre, botUV(0, 0));
  for (let i = 0; i < N; i++) idx.push(bot[i], bot[(i + 1) % N], bc);

  // orientation check on the waist band: normals should point away from the axis
  const triN = (a, b, c) => {
    const pa = new THREE.Vector3(...verts[a].p), pb = new THREE.Vector3(...verts[b].p), pc = new THREE.Vector3(...verts[c].p);
    return pb.clone().sub(pa).cross(pc.clone().sub(pa));
  };
  const probe = idx.slice(N * 6, N * 6 + 3); // a face in band 1
  const n0 = triN(probe[0], probe[1], probe[2]);
  const c0 = new THREE.Vector3(...verts[probe[0]].p); c0.y = 0;
  if (n0.dot(c0) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }

  // smooth normals shared across uv seams
  const cn = canon.map(() => new THREE.Vector3());
  for (let i = 0; i < idx.length; i += 3) {
    const n = triN(idx[i], idx[i + 1], idx[i + 2]);
    for (let k = 0; k < 3; k++) cn[verts[idx[i + k]].c].add(n);
  }
  cn.forEach(n => n.normalize());

  const pos = new Float32Array(verts.length * 3), nor = new Float32Array(verts.length * 3), uvs = new Float32Array(verts.length * 2);
  verts.forEach((v, i) => {
    pos.set(v.p, i * 3); nor.set([cn[v.c].x, cn[v.c].y, cn[v.c].z], i * 3); uvs.set(v.uv, i * 2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(idx);

  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.62, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "bar of soap";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
