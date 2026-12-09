import * as THREE from "three";

// Watering can, junk after the end of the world. Metres, Y up, spout toward +Z.
// Texture layout (uv): A = [0,1]x[0.25,1] faded green enamel (body, spout, rose sides)
// B = [0,.25]x[0,.25] rose face, C = [.25,.5]x[0,.25] bare rusty steel (handles), D = [.5,.75]x[0,.25] dark inside.

const A = [0, 0.25, 1, 1];
const B = [0, 0, 0.25, 0.25];
const C = [0.25, 0, 0.5, 0.25];
const D = [0.5, 0, 0.75, 0.25];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const r = rng(7);
  const px = (rect, u, v) => [(rect[0] + u * (rect[2] - rect[0])) * S, (1 - (rect[1] + v * (rect[3] - rect[1]))) * S];

  // A: faded green enamel
  g.fillStyle = "#58806c";
  g.fillRect(0, 0, S, 768);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(20,45,35,0.10)" : "rgba(190,210,180,0.08)";
    g.beginPath();
    g.ellipse(r() * S, r() * 768, 10 + r() * 60, 6 + r() * 30, 0, 0, 7);
    g.fill();
  }
  // grime up from the bottom
  const gr = g.createLinearGradient(0, 768, 0, 480);
  gr.addColorStop(0, "rgba(40,28,18,0.75)");
  gr.addColorStop(1, "rgba(40,28,18,0)");
  g.fillStyle = gr;
  g.fillRect(0, 480, S, 288);
  // rolled bead lines (y 0.115 -> canvas ~ 414), bottom bead, top rim worn to bare steel
  g.fillStyle = "rgba(60,40,30,0.35)";
  g.fillRect(0, 404, S, 18);
  g.fillStyle = "rgba(150,150,140,0.35)";
  g.fillRect(0, 0, S, 40);
  g.fillStyle = "rgba(110,70,40,0.55)";
  g.fillRect(0, 735, S, 33);
  // rust blooms
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = 330 + Math.pow(r(), 0.6) * 438, rad = 8 + r() * 38;
    const k = g.createRadialGradient(x, y, 0, x, y, rad);
    k.addColorStop(0, "rgba(140,62,25,0.85)");
    k.addColorStop(0.6, "rgba(110,55,25,0.5)");
    k.addColorStop(1, "rgba(110,55,25,0)");
    g.fillStyle = k;
    g.beginPath();
    g.ellipse(x, y, rad * 1.3, rad, 0, 0, 7);
    g.fill();
  }
  // rust on top rim and a few high streaks
  for (let i = 0; i < 25; i++) {
    const x = r() * S, y = r() * 60;
    g.fillStyle = "rgba(125,60,28,0.6)";
    g.fillRect(x, y, 6 + r() * 25, 6 + r() * 70);
  }
  // scratches
  g.strokeStyle = "rgba(200,205,190,0.35)";
  g.lineWidth = 1.5;
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = r() * 700;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 70, y + (r() - 0.5) * 30);
    g.stroke();
  }
  // invented stencil on side (u = 0.25 and 0.75)
  g.save();
  g.translate(256, 380);
  g.scale(0.5, 1);
  g.textAlign = "center";
  g.fillStyle = "rgba(235,230,205,0.78)";
  g.font = "bold 78px Arial, Helvetica, sans-serif";
  g.fillText("DRIPWELL", 0, -20);
  g.font = "bold 46px Arial, Helvetica, sans-serif";
  g.fillText("5 LITRE", 0, 40);
  g.restore();
  // worn patches on the text
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(88,128,108,0.8)";
    g.fillRect(256 - 130 + r() * 260, 300 + r() * 130, 4 + r() * 14, 2 + r() * 6);
  }
  // water drop sign on the other side
  g.save();
  g.translate(768, 380);
  g.scale(0.5, 1);
  g.fillStyle = "rgba(235,230,205,0.7)";
  g.beginPath();
  g.moveTo(0, -80);
  g.bezierCurveTo(50, -10, 50, 50, 0, 50);
  g.bezierCurveTo(-50, 50, -50, -10, 0, -80);
  g.fill();
  g.restore();

  // B: rose face, dark steel with drilled holes
  {
    const [cx, cy] = px(B, 0.5, 0.5);
    g.fillStyle = "#4a4640";
    g.fillRect(0, 768, 256, 256);
    g.fillStyle = "#3d403b";
    g.beginPath(); g.arc(cx, cy, 124, 0, 7); g.fill();
    g.fillStyle = "#0e0c0a";
    for (let ring = 0; ring < 4; ring++) {
      const n = ring === 0 ? 1 : ring * 6, rad = ring * 24;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283 + ring;
        g.beginPath(); g.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 6, 0, 7); g.fill();
      }
    }
    g.fillStyle = "rgba(140,60,25,0.5)";
    g.beginPath(); g.ellipse(cx + 50, cy - 40, 35, 22, 0.5, 0, 7); g.fill();
  }
  // C: bare rusty steel
  {
    g.fillStyle = "#5b4d42";
    g.fillRect(256, 768, 256, 256);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = r() < 0.6 ? "rgba(140,64,26,0.55)" : "rgba(30,26,22,0.45)";
      g.beginPath(); g.ellipse(256 + r() * 256, 768 + r() * 256, 4 + r() * 20, 3 + r() * 12, r() * 3, 0, 7); g.fill();
    }
    g.fillStyle = "rgba(170,170,160,0.3)";
    for (let i = 0; i < 20; i++) g.fillRect(256 + r() * 250, 768 + r() * 250, 2, 8 + r() * 30);
  }
  // D: dark inside
  g.fillStyle = "#2b2520";
  g.fillRect(512, 768, 256, 256);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(110,55,25,0.4)";
    g.beginPath(); g.ellipse(512 + r() * 256, 768 + r() * 256, 5 + r() * 20, 4 + r() * 10, 0, 0, 7); g.fill();
  }

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function remapUV(geo, rect, fn) {
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = fn ? fn(uv.getX(i), uv.getY(i), pos.getX(i), pos.getY(i), pos.getZ(i)) : [uv.getX(i), uv.getY(i)];
    uv.setXY(i, rect[0] + u * (rect[2] - rect[0]), rect[1] + v * (rect[3] - rect[1]));
  }
}

// Sweep an ellipse (width rx along X, thickness rn in the path's plane) along a path in the YZ plane.
function loft(path, rx, rn, radial, rect) {
  const n = path.length, pos = [], nor = [], uvs = [], idx = [];
  let total = 0;
  const arc = [0];
  for (let i = 1; i < n; i++) { total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); arc.push(total); }
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(i - 1, 0)], b = path[Math.min(i + 1, n - 1)];
    let ty = b[0] - a[0], tz = b[1] - a[1];
    const l = Math.hypot(ty, tz); ty /= l; tz /= l;
    const Ny = tz, Nz = -ty;
    for (let j = 0; j <= radial; j++) {
      const ang = (j / radial) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
      const w = rx[i], t = rn[i];
      pos.push(c * w, path[i][0] + Ny * s * t, path[i][1] + Nz * s * t);
      const nx = c / w, ny = (Ny * s) / t, nz = (Nz * s) / t, nl = Math.hypot(nx, ny, nz);
      nor.push(nx / nl, ny / nl, nz / nl);
      uvs.push(rect[0] + (j / radial) * (rect[2] - rect[0]), rect[1] + (arc[i] / total) * (rect[3] - rect[1]));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function bezier(p0, p1, p2, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
    out.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]);
  }
  return out;
}

function spline(pts, n) {
  const c = new THREE.CatmullRomCurve3(pts.map(([y, z]) => new THREE.Vector3(0, y, z)), false, "catmullrom", 0.5);
  return c.getSpacedPoints(n).map((p) => [p.y, p.z]);
}

export default function make() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.68, metalness: 0.25 });

  // ---- body: outer wall with rolled beads, lip, and inside ----
  const H = 0.24;
  const outerProfile = [
    [0.0, 0.0], [0.108, 0.0], [0.119, 0.008], [0.119, 0.02], [0.113, 0.03],
    [0.112, 0.06], [0.112, 0.09], [0.119, 0.108], [0.119, 0.122], [0.111, 0.138],
    [0.110, 0.18], [0.108, 0.215], [0.108, H], [0.115, H + 0.004], [0.116, H + 0.011], [0.108, H + 0.014],
  ];
  const innerProfile = [[0.108, H + 0.014], [0.100, H + 0.008], [0.098, H - 0.04], [0.098, 0.14], [0.0, 0.14]];
  const seg = 20;
  const outer = new THREE.LatheGeometry(outerProfile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  // cylindrical uv into the enamel area: u around, v by height
  remapUV(outer, A, (u, v, x, y) => [u, Math.min(1, y / 0.26)]);
  // dents in the wall
  const dents = [
    [Math.PI * 0.55, 0.17, 0.016, 0.05],
    [Math.PI * 1.35, 0.09, 0.012, 0.045],
    [Math.PI * 1.05, 0.215, 0.010, 0.04],
    [Math.PI * 0.2, 0.05, 0.008, 0.04],
  ];
  const p = outer.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r < 0.095 || y > H + 0.001) continue;
    const phi = Math.atan2(x, z);
    let push = 0;
    for (const [dphi, dy, depth, s] of dents) {
      let d = Math.atan2(Math.sin(phi - dphi), Math.cos(phi - dphi)) * r;
      const e = (d * d + (y - dy) * (y - dy)) / (s * s);
      push += depth * Math.exp(-e);
    }
    const k = (r - push) / r;
    p.setXYZ(i, x * k, y, z * k);
  }
  outer.computeVertexNormals();
  group.add(new THREE.Mesh(outer, mat));

  const inner = new THREE.LatheGeometry(innerProfile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  remapUV(inner, D);
  group.add(new THREE.Mesh(inner, mat));

  // ---- spout: tapering pipe rising from low on the front, with a bend ----
  const spoutPath = bezier([0.05, 0.08], [0.115, 0.27], [0.30, 0.44], 8);
  const sr = spoutPath.map((_, i) => 0.036 - (i / 8) * 0.017);
  const spout = loft(spoutPath, sr, sr, 8, [0, 0.25, 1, 0.55]);
  group.add(new THREE.Mesh(spout, mat));

  // little collar where spout meets the body
  const collarGeo = loft(
    [[0.04, 0.115], [0.06, 0.125], [0.085, 0.17]],
    [0.044, 0.043, 0.039], [0.042, 0.04, 0.038], 8, C
  );
  group.add(new THREE.Mesh(collarGeo, mat));

  // ---- rose (sprinkler head) at the spout tip, a little bent ----
  const end = spoutPath[8], prev = spoutPath[7];
  let ty = end[0] - prev[0], tz = end[1] - prev[1];
  const tl = Math.hypot(ty, tz); ty /= tl; tz /= tl;
  const rose = new THREE.Group();
  const roseSide = new THREE.CylinderGeometry(0.054, 0.024, 0.045, 12, 1, true);
  remapUV(roseSide, [0, 0.4, 1, 0.6]);
  rose.add(new THREE.Mesh(roseSide, mat));
  const face = new THREE.LatheGeometry(
    [new THREE.Vector2(0.054, 0.0225), new THREE.Vector2(0.033, 0.0255), new THREE.Vector2(0, 0.029)], 12);
  remapUV(face, B, (u, v, x, y, z) => [0.5 + (x / 0.054) * 0.48, 0.5 + (z / 0.054) * 0.48]);
  rose.add(new THREE.Mesh(face, mat));
  rose.position.set(0, end[0] + ty * 0.022, end[1] + tz * 0.022);
  rose.rotation.x = Math.atan2(tz, ty);
  rose.rotation.z = -0.07; // knocked sideways
  group.add(rose);

  // ---- rear handle: flat strap loop ----
  const rear = spline(
    [[0.218, -0.104], [0.252, -0.165], [0.232, -0.225], [0.15, -0.252], [0.072, -0.222], [0.05, -0.095]], 9);
  const rw = rear.map(() => 0.016), rt = rear.map(() => 0.0055);
  group.add(new THREE.Mesh(loft(rear, rw, rt, 6, C), mat));

  // ---- carry bar: round wire arch over the top, one side kinked ----
  const arch = spline(
    [[0.232, 0.092], [0.31, 0.075], [0.372, 0.0], [0.352, -0.07], [0.262, -0.118], [0.226, -0.104]], 10);
  const aw = arch.map(() => 0.0075);
  group.add(new THREE.Mesh(loft(arch, aw, aw, 6, C), mat));

  // ---- stay: thin strap from spout to body top ----
  const stay = [[0.16, 0.185], [0.2, 0.15], [0.235, 0.098]];
  const stw = stay.map(() => 0.009), stt = stay.map(() => 0.004);
  group.add(new THREE.Mesh(loft(stay, stw, stt, 6, C), mat));

  return group;
}
