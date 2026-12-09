import * as THREE from "three";

// Food tray: white foam school-lunch tray, five sections, found as junk.
// Built in millimetres, scaled to metres at the end.
export default function make() {
  const W = 265, D = 215, H = 25;
  const HX = W / 2, HZ = D / 2;

  // ---------- texture ----------
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const S = 512, PLAN_H = 416; // plan view fills the top 416 px, wall strip below
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const px = (x) => ((x + HX) / W) * S;
  const py = (z) => ((z + HZ) / D) * PLAN_H;

  g.fillStyle = "#ebe9e1";
  g.fillRect(0, 0, S, S);

  // compartments (top outline, mm)
  const rows = [
    { z0: -99.5, z1: -4 },
    { z0: 4, z1: 99.5 },
  ];
  const sw = (249 - 16) / 3;
  const comps = [
    { x0: -124.5, x1: 15.5, z0: rows[0].z0, z1: rows[0].z1, name: "large" },
    { x0: 23.5, x1: 124.5, z0: rows[0].z0, z1: rows[0].z1, name: "medium" },
  ];
  for (let i = 0; i < 3; i++) {
    const x0 = -124.5 + i * (sw + 8);
    comps.push({ x0, x1: x0 + sw, z0: rows[1].z0, z1: rows[1].z1, name: "small" + i });
  }

  // compartments a touch greyer, as pressed foam is
  for (const c of comps) {
    g.fillStyle = "rgba(150,146,136,0.16)";
    g.fillRect(px(c.x0), py(c.z0), px(c.x1) - px(c.x0), py(c.z1) - py(c.z0));
  }
  // yellowing at the rim and webs
  const yel = g.createLinearGradient(0, 0, S, PLAN_H);
  yel.addColorStop(0, "rgba(200,180,120,0.18)");
  yel.addColorStop(1, "rgba(170,150,100,0.06)");
  g.fillStyle = yel;
  g.fillRect(0, 0, S, PLAN_H);

  // stains: gravy, ketchup, a green smear, grease
  const blob = (x, y, rx, ry, col, n = 7) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(x + (rnd() - 0.5) * rx * 0.8, y + (rnd() - 0.5) * ry * 0.8,
        rx * (0.45 + rnd() * 0.5), ry * (0.45 + rnd() * 0.5), rnd() * 3, 0, 6.3);
      g.fill();
    }
  };
  blob(px(-55), py(-50), 55, 38, "rgba(110,72,38,0.16)");
  blob(px(-40), py(-62), 26, 16, "rgba(80,50,26,0.22)", 4);
  blob(px(78), py(-30), 30, 22, "rgba(170,40,28,0.28)", 6);
  blob(px(84), py(-26), 14, 9, "rgba(140,25,20,0.30)", 3);
  blob(px(-38), py(60), 24, 22, "rgba(110,130,60,0.20)", 5);
  blob(px(52), py(58), 28, 24, "rgba(215,180,80,0.22)", 5);
  blob(px(-100), py(72), 36, 18, "rgba(120,110,95,0.20)", 5);
  // grime and scuffs
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(90,84,74,${0.05 + rnd() * 0.1})`;
    g.lineWidth = 1 + rnd() * 3;
    g.beginPath();
    const x = rnd() * S, y = rnd() * PLAN_H;
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 70, y + (rnd() - 0.5) * 50);
    g.stroke();
  }
  // darker creases where walls meet the floors
  g.strokeStyle = "rgba(90,86,76,0.35)";
  g.lineWidth = 2;
  for (const c of comps) g.strokeRect(px(c.x0) + 1, py(c.z0) + 1, px(c.x1) - px(c.x0) - 2, py(c.z1) - py(c.z0) - 2);

  // crack running in from the bitten corner
  g.strokeStyle = "rgba(60,54,46,0.75)";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(px(98), py(-102));
  g.lineTo(px(94), py(-96)); g.lineTo(px(97), py(-90)); g.lineTo(px(91), py(-82));
  g.lineTo(px(93), py(-74));
  g.stroke();
  g.beginPath();
  g.moveTo(px(130), py(-84));
  g.lineTo(px(126), py(-70)); g.lineTo(px(129), py(-58));
  g.stroke();

  // wall strip: plain pebbled foam, dirtier toward the foot
  g.fillStyle = "#e6e3da";
  g.fillRect(0, PLAN_H, S, S - PLAN_H);
  const wg = g.createLinearGradient(0, PLAN_H + 8, 0, S);
  wg.addColorStop(0, "rgba(120,110,90,0.0)");
  wg.addColorStop(1, "rgba(120,110,90,0.28)");
  g.fillStyle = wg;
  g.fillRect(0, PLAN_H, S, S - PLAN_H);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(110,92,64,${0.05 + rnd() * 0.08})`;
    g.fillRect(rnd() * S, PLAN_H + 6, 4 + rnd() * 14, 8 + rnd() * 80);
  }

  // pebbled foam grain everywhere
  for (let i = 0; i < 16000; i++) {
    const dark = rnd() < 0.5;
    g.fillStyle = dark ? `rgba(120,115,105,${0.05 + rnd() * 0.1})` : `rgba(255,255,252,${0.12 + rnd() * 0.2})`;
    const r = 0.7 + rnd() * 1.4;
    g.beginPath();
    g.arc(rnd() * S, rnd() * S, r, 0, 6.3);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  // ---------- geometry ----------
  const pos = [], uv = [];
  const planUV = (x, z) => [(x + HX) / W, 1 - py(z) / S];
  const wallUV = (u, t) => [u, 1 - (PLAN_H + 10 + t * 80) / S]; // t 0 top .. 1 foot
  const push = (p, q) => { pos.push(p[0], p[1], p[2]); uv.push(q[0], q[1]); };
  const tri = (a, b, c, qa, qb, qc) => { push(a, qa); push(b, qb); push(c, qc); };

  // a band of quads between two rings of equal length
  const band = (ringA, ringB, closed = true) => {
    const n = ringA.length;
    let dist = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const len = Math.hypot(ringA[j][0] - ringA[i][0], ringA[j][2] - ringA[i][2]);
      const u0 = dist / W, u1 = (dist + len) / W;
      dist += len;
      const t0 = ringA.t ?? 0, t1 = ringB.t ?? 1;
      tri(ringA[i], ringA[j], ringB[j], wallUV(u0, t0), wallUV(u1, t0), wallUV(u1, t1));
      tri(ringA[i], ringB[j], ringB[i], wallUV(u0, t0), wallUV(u1, t1), wallUV(u0, t1));
    }
  };

  // chamfered rectangle, 8 points, counter-clockwise from above
  const chamfRect = (x0, x1, z0, z1, c) => [
    [x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c],
    [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c],
  ];

  // outer outline, bitten at the back right corner
  const R = 12;
  const arc = (cx, cz, a0) => [0, 45, 90].map((d) => {
    const a = ((a0 + d) * Math.PI) / 180;
    return [cx + R * Math.cos(a), cz + R * Math.sin(a)];
  });
  // build the outline by hand, clockwise seen from above (x right, z toward viewer)
  const o = [];
  const cornerPts = (cx, cz, a0) => [0, 45, 90].map((d) => {
    const a = ((a0 + d) * Math.PI) / 180;
    return [cx + R * Math.cos(a), cz + R * Math.sin(a)];
  });
  // back left corner: angles 180 -> 270 (z negative is back)
  o.push(...cornerPts(-HX + R, -HZ + R, 180).map(([x, z]) => [x, z]));
  // back edge to the bite (jagged)
  o.push([60, -HZ], [72, -104], [80, -105.5], [90, -101.5], [98, -103], [108, -101.5],
    [118, -99.5], [126, -92], [129, -88], [127.5, -82], [131, -84], [HX, -78]);
  // front right corner: angles 0 -> 90
  o.push(...cornerPts(HX - R, HZ - R, 0));
  // front left corner: angles 90 -> 180
  o.push(...cornerPts(-HX + R, HZ - R, 90));
  // o is in order back-left, back edge, right edge, front-right, front-left: left edge closes it

  // the front left rim is bent down a little, as a trodden tray is
  const dip = (x, z) => {
    const k = Math.max(0, Math.min(1, ((-x - 70) / 62))) * Math.max(0, Math.min(1, (z - 40) / 67));
    return -3.5 * k * k;
  };
  const ring = (pts, y, sx = 1, sz = 1, bend = true) =>
    pts.map(([x, z]) => [x * sx, y + (bend ? dip(x, z) : 0), z * sz]);
  const top = ring(o, H);
  const lip = ring(o, H - 3.5, 0.995, 0.994);
  const foot = ring(o, 0, 0.94, 0.93, false);
  top.t = 0; lip.t = 0.18; foot.t = 1;

  // top surface with five holes
  const contour = o.map(([x, z]) => new THREE.Vector2(x, z));
  const holes = comps.map((c) => chamfRect(c.x0, c.x1, c.z0, c.z1, 9).map(([x, z]) => new THREE.Vector2(x, z)));
  const faces = THREE.ShapeUtils.triangulateShape(contour, holes);
  const all = [...contour, ...holes.flat()];
  const ci = (v) => contour.includes(v);
  for (const f of faces) {
    const [a, b, c] = f.map((i) => all[i]);
    tri([a.x, H + (ci(a) ? dip(a.x, a.y) : 0), a.y], [b.x, H + (ci(b) ? dip(b.x, b.y) : 0), b.y], [c.x, H + (ci(c) ? dip(c.x, c.y) : 0), c.y], planUV(a.x, a.y), planUV(b.x, b.y), planUV(c.x, c.y));
  }

  // outer skirt: a short vertical lip, then the slope to the foot
  band(top, lip);
  lip.t = 0.18; foot.t = 1;
  band(lip, foot);

  // underside
  const bf = THREE.ShapeUtils.triangulateShape(foot.map((p) => new THREE.Vector2(p[0], p[2])), []);
  for (const f of bf) {
    const [a, b, c] = f.map((i) => foot[i]);
    tri(a, b, c, wallUV(0.2, 1), wallUV(0.3, 1), wallUV(0.25, 1));
  }

  // compartments
  const FLOOR = 3, INSET = 4.5;
  for (const c of comps) {
    const rimRing = chamfRect(c.x0, c.x1, c.z0, c.z1, 9).map(([x, z]) => [x, H, z]);
    const flr = chamfRect(c.x0 + INSET, c.x1 - INSET, c.z0 + INSET, c.z1 - INSET, 6).map(([x, z]) => [x, FLOOR, z]);
    rimRing.t = 0; flr.t = 1;
    band(rimRing, flr);
    for (let i = 1; i < 7; i++) {
      tri(flr[0], flr[i], flr[i + 1], planUV(flr[0][0], flr[0][2]), planUV(flr[i][0], flr[i][2]), planUV(flr[i + 1][0], flr[i + 1][2]));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * 0.001), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "food-tray";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
