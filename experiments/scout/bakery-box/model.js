import * as THREE from "three";

// Bakery box: a white folding cake box, lid hinged at the back and left ajar,
// a front corner of the lid and of the tray crushed, a torn window film,
// and what is left of a cake inside.

const W = 0.25, H = 0.08, T = 0.004;       // tray: width/depth, height, wall
const LID_W = 0.256, LID_D = 0.262, LID_TOP = 0.015, SKIRT = -0.02;

// ---- tiny mesh builder ---------------------------------------------------
function builder() { return { p: [], uv: [], i: [] }; }
function tri(b, a, c, d, ua, uc, ud) {
  const n = b.p.length / 3;
  b.p.push(...a, ...c, ...d);
  b.uv.push(...ua, ...uc, ...ud);
  b.i.push(n, n + 1, n + 2);
}
function quad(b, pts, uvs) {
  const n = b.p.length / 3;
  for (let k = 0; k < 4; k++) { b.p.push(...pts[k]); b.uv.push(...uvs[k]); }
  b.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
}
function geo(b, fn) {
  if (fn) for (let k = 0; k < b.p.length; k += 3) {
    const v = fn(b.p[k], b.p[k + 1], b.p[k + 2]);
    b.p[k] = v[0]; b.p[k + 1] = v[1]; b.p[k + 2] = v[2];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
  g.setIndex(b.i);
  g.computeVertexNormals();
  return g;
}

// ---- atlas (512 px): rectangles in canvas pixels -------------------------
const R = {
  lid:   [0, 0, 256, 256],
  wall:  [256, 0, 256, 128],
  cake:  [256, 128, 128, 128],
  icing: [384, 128, 128, 128],
  inner: [0, 256, 256, 256],
  plain: [256, 256, 256, 256],
};
// (u,v) inside a rect, f and g in 0..1, g=0 at the rect's bottom
function uvIn(r, f, g) { return [(r[0] + f * r[2]) / 512, 1 - (r[1] + (1 - g) * r[3]) / 512]; }
const rect4 = (r, g0 = 0, g1 = 1) => [uvIn(r, 0, g0), uvIn(r, 1, g0), uvIn(r, 1, g1), uvIn(r, 0, g1)];

// ---- texture -------------------------------------------------------------
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const BLUE = "#35618f", BLUE2 = "#9db8d4";

  const fillRect = (r, col) => { g.fillStyle = col; g.fillRect(r[0], r[1], r[2], r[3]); };
  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); fn(); g.restore(); };

  // lid top: white card, blue frame, name below the window
  fillRect(R.lid, "#ece9e0");
  clip(R.lid, () => {
    g.fillStyle = BLUE;
    g.fillRect(8, 8, 240, 5); g.fillRect(8, 243, 240, 5); g.fillRect(8, 8, 5, 240); g.fillRect(243, 8, 5, 240);
    g.fillRect(17, 17, 222, 2); g.fillRect(17, 237, 222, 2); g.fillRect(17, 17, 2, 222); g.fillRect(237, 17, 2, 222);
    // window area (film shows through, a little grey card behind the cut)
    g.fillStyle = "#cfcbc0"; g.fillRect(48, 48, 160, 160);
    // little wheat sprigs on the top strip
    g.strokeStyle = BLUE; g.lineWidth = 3;
    for (let x = 40; x < 230; x += 22) {
      g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 26); g.stroke();
      g.beginPath(); g.ellipse(x - 4, 30, 3, 6, -0.6, 0, 7); g.ellipse(x + 4, 30, 3, 6, 0.6, 0, 7); g.fillStyle = BLUE; g.fill();
    }
    g.fillStyle = BLUE; g.textAlign = "center";
    g.font = "bold 25px Georgia, serif"; g.fillText("SUGAR & RYE", 128, 232);
    // side bits on the frame
    g.save(); g.translate(30, 128); g.rotate(-Math.PI / 2); g.font = "bold 12px Georgia, serif"; g.fillText("BAKERY", 0, 0); g.restore();
    g.save(); g.translate(226, 128); g.rotate(Math.PI / 2); g.font = "bold 12px Georgia, serif"; g.fillText("CAKES & PASTRY", 0, 0); g.restore();
  });

  // outer wall: white with a scalloped blue band
  fillRect(R.wall, "#e9e6dd");
  clip(R.wall, () => {
    g.fillStyle = BLUE; g.fillRect(256, 46, 256, 18);
    g.fillStyle = "#e9e6dd";
    for (let x = 256; x < 512; x += 16) { g.beginPath(); g.arc(x + 8, 46, 6, 0, 7); g.fill(); }
    g.fillStyle = BLUE2; g.fillRect(256, 70, 256, 3);
    // crease lines (score marks) at the foot
    g.fillStyle = "rgba(90,80,60,0.25)"; g.fillRect(256, 110, 256, 2);
  });

  fillRect(R.inner, "#cfcab9");
  fillRect(R.plain, "#e2dfd5");

  // sponge: tan with a cream stripe
  fillRect(R.cake, "#b98a52");
  clip(R.cake, () => {
    g.fillStyle = "#f1e1b4"; g.fillRect(256, 168, 128, 16);
    g.fillStyle = "#8f6838"; g.fillRect(256, 214, 128, 8);
    for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(110,70,30,${rnd() * 0.3})`; g.fillRect(256 + rnd() * 128, 128 + rnd() * 128, 2 + rnd() * 3, 2 + rnd() * 3); }
  });
  // icing: dull pink with sprinkles, gone grey
  fillRect(R.icing, "#d9a0a8");
  clip(R.icing, () => {
    for (let k = 0; k < 40; k++) {
      g.fillStyle = ["#f4f0e4", "#6a9ac0", "#e8c35a"][k % 3];
      g.save(); g.translate(384 + rnd() * 128, 128 + rnd() * 128); g.rotate(rnd() * 3); g.fillRect(-4, -1.5, 8, 3); g.restore();
    }
  });

  // dirt, grease and scuffs over everything
  const blot = (r, n, col, rmax) => clip(r, () => {
    for (let k = 0; k < n; k++) {
      const x = r[0] + rnd() * r[2], y = r[1] + rnd() * r[3], rad = 4 + rnd() * rmax;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
  });
  blot(R.lid, 18, "rgba(120,95,55,0.16)", 30);
  blot(R.lid, 5, "rgba(70,60,40,0.35)", 14);
  blot(R.wall, 10, "rgba(110,90,60,0.14)", 22);
  clip(R.wall, () => { for (let k = 0; k < 26; k++) { const x = 256 + rnd() * 256; g.fillStyle = `rgba(100,85,60,${0.06 + rnd() * 0.1})`; g.fillRect(x, 70 + rnd() * 30, 1 + rnd() * 2, 20 + rnd() * 50); } });
  blot(R.inner, 14, "rgba(140,110,50,0.40)", 36);   // grease
  blot(R.plain, 10, "rgba(110,90,60,0.15)", 30);
  blot(R.icing, 6, "rgba(90,80,70,0.35)", 16);
  clip(R.lid, () => { // a boot scuff and a grey fold line
    g.strokeStyle = "rgba(60,50,35,0.28)"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(150, 200); g.lineTo(235, 150); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = "rgba(70,60,45,0.4)";
    g.beginPath(); g.moveTo(10, 60); g.lineTo(60, 52); g.stroke();
  });
  // overall grime at the edges of each rect
  for (const k in R) {
    const r = R[k];
    clip(r, () => {
      const gr = g.createLinearGradient(r[0], r[1], r[0], r[1] + r[3]);
      gr.addColorStop(0, "rgba(80,65,40,0.0)"); gr.addColorStop(1, "rgba(80,65,40,0.12)");
      g.fillStyle = gr; g.fillRect(r[0], r[1], r[2], r[3]);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- parts ---------------------------------------------------------------
function buildTray() {
  const b = builder();
  const X = W / 2, Z = W / 2, xi = X - T, zi = Z - T;
  const uvW = rect4(R.wall), uvI = rect4(R.inner);
  // outer walls (a bottom-left, b bottom-right, ...)
  quad(b, [[-X, 0, Z], [X, 0, Z], [X, H, Z], [-X, H, Z]], uvW);
  quad(b, [[X, 0, -Z], [-X, 0, -Z], [-X, H, -Z], [X, H, -Z]], uvW);
  quad(b, [[X, 0, Z], [X, 0, -Z], [X, H, -Z], [X, H, Z]], uvW);
  quad(b, [[-X, 0, -Z], [-X, 0, Z], [-X, H, Z], [-X, H, -Z]], uvW);
  // inner walls
  quad(b, [[xi, 0, -zi], [-xi, 0, -zi], [-xi, H, -zi], [xi, H, -zi]], uvI);
  quad(b, [[-xi, 0, zi], [xi, 0, zi], [xi, H, zi], [-xi, H, zi]], uvI);
  quad(b, [[-xi, 0, -zi], [-xi, 0, zi], [-xi, H, zi], [-xi, H, -zi]], uvI);
  quad(b, [[xi, 0, zi], [xi, 0, -zi], [xi, H, -zi], [xi, H, zi]], uvI);
  // rim
  const u = uvIn(R.plain, 0.5, 0.5), rimUV = [u, u, u, u];
  quad(b, [[-X, H, Z], [X, H, Z], [xi, H, zi], [-xi, H, zi]], rimUV);
  quad(b, [[X, H, Z], [X, H, -Z], [xi, H, -zi], [xi, H, zi]], rimUV);
  quad(b, [[X, H, -Z], [-X, H, -Z], [-xi, H, -zi], [xi, H, -zi]], rimUV);
  quad(b, [[-X, H, -Z], [-X, H, Z], [-xi, H, zi], [-xi, H, -zi]], rimUV);
  // floor and underside
  quad(b, [[-xi, T, -zi], [-xi, T, zi], [xi, T, zi], [xi, T, -zi]],
    [uvIn(R.inner, 0, 0), uvIn(R.inner, 0, 1), uvIn(R.inner, 1, 1), uvIn(R.inner, 1, 0)]);
  quad(b, [[-X, 0, Z], [-X, 0, -Z], [X, 0, -Z], [X, 0, Z]],
    [uvIn(R.plain, 0, 0), uvIn(R.plain, 0, 1), uvIn(R.plain, 1, 1), uvIn(R.plain, 1, 0)]);
  // crushed front-right corner: the rim has been stepped on
  return geo(b, (x, y, z) => {
    if (y > H - 0.001 && x > 0.095 && z > 0.095) {
      const k = Math.min(1, (x - 0.095) / 0.03) * Math.min(1, (z - 0.095) / 0.03);
      return [x - 0.012 * k, y - 0.022 * k, z - 0.012 * k];
    }
    return [x, y, z];
  });
}

function buildLid() {
  // local frame: origin at the hinge; the lid extends along +Z
  const b = builder();
  const X = LID_W / 2, D = LID_D, y = LID_TOP;
  const wx = 0.075, z0 = D / 2 - 0.075, z1 = D / 2 + 0.075;
  const lu = (x, z) => [(x + X) / LID_W * 0.5, 1 - (z / D) * 0.5];
  // top ring (window cut out), facing up
  const ring = (a, c, d, e) => quad(b, [a, c, d, e].map(p => [p[0], y, p[1]]), [a, c, d, e].map(p => lu(p[0], p[1])));
  ring([-X, D], [X, D], [wx, z1], [-wx, z1]);
  ring([X, D], [X, 0], [wx, z0], [wx, z1]);
  ring([X, 0], [-X, 0], [-wx, z0], [wx, z0]);
  ring([-X, 0], [-X, D], [-wx, z1], [-wx, z0]);
  // underside ring, facing down, plain inside card
  const yy = y - 0.002, ui = uvIn(R.inner, 0.5, 0.5);
  const under = (a, c, d, e) => quad(b, [a, e, d, c].map(p => [p[0], yy, p[1]]), [ui, ui, ui, ui]);
  under([-X, D], [X, D], [wx, z1], [-wx, z1]);
  under([X, D], [X, 0], [wx, z0], [wx, z1]);
  under([X, 0], [-X, 0], [-wx, z0], [wx, z0]);
  under([-X, 0], [-X, D], [-wx, z1], [-wx, z0]);
  // skirts: front, left, right, back (one double-sided quad each)
  const sk = (p) => quad(b, p, rect4(R.wall, 0.12, 0.12 + 0.35));
  sk([[-X, SKIRT, D], [X, SKIRT, D], [X, y, D], [-X, y, D]]);
  sk([[X, SKIRT, D], [X, SKIRT, 0], [X, y, 0], [X, y, D]]);
  sk([[-X, SKIRT, 0], [-X, SKIRT, D], [-X, y, D], [-X, y, 0]]);
  sk([[X, SKIRT, 0], [-X, SKIRT, 0], [-X, y, 0], [X, y, 0]]);
  // locking tab hanging off the front skirt, bent in
  quad(b, [[-0.03, SKIRT - 0.02, D - 0.012], [0.03, SKIRT - 0.02, D - 0.012], [0.032, SKIRT, D], [-0.032, SKIRT, D]], rect4(R.wall, 0.5, 0.75));
  // crushed front-left corner of the lid
  return geo(b, (x, yv, z) => {
    if (yv > 0 && x < -0.1 && z > 0.225) {
      const k = Math.min(1, (-x - 0.1) / 0.028) * Math.min(1, (z - 0.225) / 0.037);
      return [x + 0.014 * k, yv - 0.019 * k, z - 0.018 * k];
    }
    return [x, yv, z];
  });
}

function buildFilm() {
  // window film, torn at the back right
  const b = builder();
  const w = 0.078, z0 = LID_D / 2 - 0.078, z1 = LID_D / 2 + 0.078, y = LID_TOP - 0.0015, zc = LID_D / 2;
  const P = [[-w, z1], [w, z1], [w, zc - 0.015], [0.03, zc - 0.045], [0.0, z0 + 0.012], [-w, z0]];
  const c = [-0.01, y + 0.003, zc + 0.005];
  const uv = [0, 0];
  for (let k = 0; k < P.length; k++) {
    const a = P[k], d = P[(k + 1) % P.length];
    tri(b, c, [a[0], y, a[1]], [d[0], y, d[1]], uv, uv, uv);
  }
  return geo(b);
}

function buildCake() {
  const b = builder();
  const cx = 0.005, cz = -0.012, r = 0.082, y0 = 0.006, y1 = 0.052;
  const N = 12, a0 = Math.PI / 2 + 0.75, a1 = Math.PI / 2 + Math.PI * 2 - 0.75;
  const pt = (k, rr, y) => {
    const a = a0 + (a1 - a0) * k / N;
    return [cx + rr * Math.cos(a), y, cz + rr * Math.sin(a)];
  };
  const top = k => { const p = pt(k, r, y1 - 0.003 - 0.004 * ((k * 7) % 3) / 2 - (k > 8 ? 0.006 : 0)); return p; };
  const topC = [cx, y1 - 0.002, cz];
  for (let k = 0; k < N; k++) {
    const f0 = k / N, f1 = (k + 1) / N;
    quad(b, [pt(k, r, y0), pt(k + 1, r, y0), top(k + 1), top(k)],
      [uvIn(R.cake, f0, 0), uvIn(R.cake, f1, 0), uvIn(R.cake, f1, 0.95), uvIn(R.cake, f0, 0.95)]);
    const A = top(k), B = top(k + 1);
    const m = p => uvIn(R.icing, 0.5 + (p[0] - cx) / (2 * r), 0.5 - (p[2] - cz) / (2 * r));
    tri(b, topC, A, B, m(topC), m(A), m(B));
  }
  // the cut faces
  for (const k of [0, N]) {
    const e0 = pt(k, r, y0), e1 = top(k);
    quad(b, [[cx, y0, cz], e0, e1, [cx, y1 - 0.002, cz]],
      [uvIn(R.cake, 0, 0), uvIn(R.cake, 1, 0), uvIn(R.cake, 1, 0.95), uvIn(R.cake, 0, 0.95)]);
  }
  // cake board (round, a bit larger)
  const q = uvIn(R.plain, 0.5, 0.5), M = 14, rb = 0.1;
  for (let k = 0; k < M; k++) {
    const a = k / M * Math.PI * 2, d = (k + 1) / M * Math.PI * 2;
    tri(b, [cx, 0.0045, cz], [cx + rb * Math.cos(d), 0.0045, cz + rb * Math.sin(d)], [cx + rb * Math.cos(a), 0.0045, cz + rb * Math.sin(a)], q, q, q);
  }
  return geo(b);
}

function buildTwine() {
  const b = builder();
  const P = [[-0.08, 0.007, 0.07], [-0.116, 0.06, 0.07], [-0.1235, 0.083, 0.07], [-0.131, 0.076, 0.07], [-0.134, 0.04, 0.07], [-0.135, 0.004, 0.07], [-0.15, 0.002, 0.085], [-0.158, 0.002, 0.075]];
  const hw = 0.005, q = uvIn(R.wall, 0.5, 0.57);
  for (let k = 0; k < P.length - 1; k++) {
    const a = P[k], d = P[k + 1];
    quad(b, [[a[0], a[1], a[2] - hw], [a[0], a[1], a[2] + hw], [d[0], d[1], d[2] + hw], [d[0], d[1], d[2] - hw]], [q, q, q, q]);
  }
  return geo(b);
}

export default function make() {
  const tex = makeTexture();
  const card = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const film = new THREE.MeshStandardMaterial({ color: 0xdde6ea, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });

  const root = new THREE.Group();
  root.name = "bakery box";
  root.add(new THREE.Mesh(buildTray(), card));
  root.add(new THREE.Mesh(buildCake(), card));
  root.add(new THREE.Mesh(buildTwine(), card));

  const lid = new THREE.Group();
  lid.position.set(0, H, -0.131);
  lid.rotation.x = -0.15;
  lid.rotation.z = 0.025;
  lid.add(new THREE.Mesh(buildLid(), card));
  const f = new THREE.Mesh(buildFilm(), film);
  f.renderOrder = 2;
  lid.add(f);
  root.add(lid);
  return root;
}
