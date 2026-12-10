import * as THREE from "three";

// Worn emery board: bowed, one tip snapped off, grit peeling at one edge.
export default function make() {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---------- texture atlas 512x512 ----------
  // rows 0-200 top face, 200-400 bottom face, 420-490 edge (core + grit skins)
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  g.fillStyle = "#6b6258"; g.fillRect(0, 0, 512, 512);

  const blot = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace("A", a)); gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const speckle = (y0, y1, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.fillRect(rnd() * 512, y0 + rnd() * (y1 - y0), size * (0.6 + rnd()), size * (0.6 + rnd()));
    }
  };
  const clip = (y0, y1, fn) => { g.save(); g.beginPath(); g.rect(0, y0, 512, y1 - y0); g.clip(); fn(); g.restore(); };

  // top: faded sand-pink grit, worn through to grey card, rust and grime
  clip(0, 200, () => {
    g.fillStyle = "#a98f84"; g.fillRect(0, 0, 512, 200);
    speckle(0, 200, 5000, ["#bba397", "#8a7167", "#c9b4a8", "#7a625a", "#5c4a44"], 1.8);
    // dark grit fleck bands near edges
    blot(256, 0, 230, "rgba(40,30,28,A)", 0.55); blot(256, 200, 230, "rgba(40,30,28,A)", 0.55);
    // worn, clogged middle path: pale grey where grit is gone
    for (let i = 0; i < 22; i++) blot(50 + i * 20 + rnd() * 10, 100 + (rnd() - 0.5) * 40, 38 + rnd() * 26, "rgba(176,170,160,A)", 0.35);
    for (let i = 0; i < 8; i++) blot(80 + rnd() * 380, 100 + (rnd() - 0.5) * 50, 26 + rnd() * 24, "rgba(212,208,198,A)", 0.3);
    // rust spots and brown stains
    for (let i = 0; i < 22; i++) blot(rnd() * 512, rnd() * 200, 8 + rnd() * 22, "rgba(130,62,26,A)", 0.6);
    blot(400, 130, 60, "rgba(78,58,36,A)", 0.75);
    blot(250, 50, 40, "rgba(70,54,36,A)", 0.5);
    blot(470, 70, 40, "rgba(50,40,30,A)", 0.7);
    // bare patch where the grit flap peeled (x -0.05..-0.02, near +z)
    g.save(); g.beginPath();
    g.moveTo(112, 70); g.lineTo(168, 74); g.lineTo(178, 50); g.lineTo(150, 14);
    g.lineTo(108, 10); g.lineTo(96, 40); g.closePath();
    g.fillStyle = "#c9bca2"; g.fill(); g.clip();
    speckle(0, 80, 600, ["#a99a80", "#ded2b6", "#8a7a5e"], 1.4);
    g.strokeStyle = "rgba(60,45,30,0.7)"; g.lineWidth = 3; g.stroke();
    g.restore();
    // crisp worn-through chips of grey card
    const chip = (cx, cy, r, c) => { g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, rr = r * (0.55 + rnd() * 0.6); g.lineTo(cx + Math.cos(a) * rr * 1.8, cy + Math.sin(a) * rr * 0.7); } g.closePath(); g.fillStyle = c; g.fill(); };
    for (let i = 0; i < 14; i++) chip(200 + rnd() * 280, 30 + rnd() * 140, 5 + rnd() * 9, rnd() < 0.5 ? "#c4bcae" : "#8d857a");
    for (let i = 0; i < 6; i++) chip(rnd() * 512, rnd() < 0.5 ? 6 : 194, 6 + rnd() * 6, "#d0c6ae");
    // faded size print in the margin
    g.fillStyle = "rgba(70,40,44,0.55)"; g.font = "bold 20px Arial, sans-serif"; g.textBaseline = "middle";
    g.fillText("180", 20, 60);
    // scratches
    g.strokeStyle = "rgba(230,215,200,0.22)"; g.lineWidth = 1;
    for (let i = 0; i < 40; i++) { const y = 20 + rnd() * 160, x = rnd() * 450; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + rnd() * 60, y + (rnd() - 0.5) * 8); g.stroke(); }
  });

  // bottom: faded pink card with cracked print
  clip(200, 400, () => {
    g.fillStyle = "#b48b88"; g.fillRect(0, 200, 512, 200);
    speckle(200, 400, 2500, ["#a67c79", "#c4a09c", "#9a716e"], 1.6);
    for (let i = 0; i < 14; i++) blot(rnd() * 512, 200 + rnd() * 200, 20 + rnd() * 40, "rgba(80,60,40,A)", 0.35);
    for (let i = 0; i < 12; i++) blot(rnd() * 512, 200 + rnd() * 200, 6 + rnd() * 16, "rgba(110,55,25,A)", 0.5);
    // printing (viewed from below: x to the right as drawn)
    g.fillStyle = "rgba(60,40,52,0.78)";
    g.font = "bold 40px Arial, sans-serif"; g.textBaseline = "middle";
    g.fillText("FILEX", 28, 300);
    g.font = "bold 22px Arial, sans-serif";
    g.fillText("EMERY BOARD", 140, 285);
    g.font = "20px Arial, sans-serif";
    g.fillText("FINE 240  /  MEDIUM 180", 140, 316);
    g.fillText("100", 440, 300);
    // little flower mark
    g.beginPath(); g.arc(405, 300, 9, 0, 7); g.fill();
    // print flaking
    for (let i = 0; i < 70; i++) { g.fillStyle = "rgba(170,140,134,0.85)"; g.fillRect(20 + rnd() * 470, 270 + rnd() * 60, 2 + rnd() * 8, 1 + rnd() * 3); }
    // bare scuffs where card is exposed
    for (let i = 0; i < 6; i++) blot(rnd() * 512, 230 + rnd() * 140, 10 + rnd() * 18, "rgba(176,164,140,A)", 0.8);
    blot(256, 200, 280, "rgba(30,20,10,A)", 0.4); blot(256, 400, 280, "rgba(30,20,10,A)", 0.4);
  });

  // edge strip: dark grit skin, grey-brown core, pink skin
  clip(420, 490, () => {
    g.fillStyle = "#8a7e6a"; g.fillRect(0, 420, 512, 70);
    for (let i = 0; i < 1400; i++) { g.fillStyle = rnd() < 0.5 ? "#a39682" : "#6d634f"; g.fillRect(rnd() * 512, 422 + rnd() * 66, 3 + rnd() * 12, 1); }
    g.fillStyle = "#6e5a52"; g.fillRect(0, 420, 512, 16);
    g.fillStyle = "#a07a78"; g.fillRect(0, 474, 512, 16);
    blot(256, 455, 300, "rgba(40,30,15,A)", 0.3);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });

  // ---------- geometry ----------
  const L = 0.175, T = 0.0030;
  const bow = x => 0.0035 * (1 - Math.pow(x / 0.0875, 2));
  const halfW = x => 0.0100 - 0.0030 * (x + 0.0875) / L; // wide left, narrower right
  const pos = [], uv = [], idx = [];
  const V = (x, y, z, u, v) => { pos.push(x, y, z); uv.push(u / 512, 1 - v / 512); return pos.length / 3 - 1; };
  const topUV = (x, z) => [(x + 0.0875) / L * 500 + 6, 100 - z / 0.0105 * 92];
  const botUV = (x, z) => [(x + 0.0875) / L * 500 + 6, 300 + z / 0.0105 * 92];

  // stations: [xLeftEdge, xRightEdge, widthScale]
  const body = [];
  const xs = [-0.0875, -0.0862, -0.0825, -0.070, -0.050, -0.030, -0.010, 0.010, 0.030, 0.048, 0.060];
  const sc = [0.50, 0.82, 0.96, 1, 1, 1, 1, 1, 1, 1, 0.97];
  xs.forEach((x, i) => body.push([x, x, sc[i]]));
  // snapped, diagonal ragged tip
  body.push([0.073, 0.066, 0.90]);
  body.push([0.083, 0.0715, 0.70]);
  body.push([0.0835, 0.0625, 0.28]);
  const n = body.length;

  // per station vertex indices: top [L,M,R], bottom [L,M,R]
  const top = [], bot = [];
  body.forEach(([xl, xr, w], i) => {
    const xm = (xl + xr) / 2;
    const jag = (i === n - 1) ? -0.0050 : (i === n - 2 ? 0.0 : 0);
    const hw = halfW(xm) * w;
    const cols = [[xl, hw, 1], [xm + jag, 0, 0], [xr, -hw, 1]];
    const t = [], b = [];
    cols.forEach(([x, z, edge]) => {
      const y0 = Math.max(0, bow(Math.min(x, 0.0875)));
      const lift = edge * 0.0007;
      t.push(V(x, y0 + T + lift, z, ...topUV(x, z)));
      b.push(V(x, y0 + lift, z, ...botUV(x, z)));
    });
    top.push(t); bot.push(b);
  });
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let i = 0; i < n - 1; i++) {
    for (let c = 0; c < 2; c++) {
      quad(top[i][c], top[i][c + 1], top[i + 1][c + 1], top[i + 1][c]);       // top, normal +y
      quad(bot[i][c], bot[i + 1][c], bot[i + 1][c + 1], bot[i][c + 1]);       // bottom, normal -y
    }
  }
  // edge walls (own verts for the edge UV strip)
  const wall = (pt, pb, qt, qb) => {
    const a = pos.slice(pt * 3, pt * 3 + 3), b = pos.slice(pb * 3, pb * 3 + 3);
    const c = pos.slice(qt * 3, qt * 3 + 3), d = pos.slice(qb * 3, qb * 3 + 3);
    const u = p => (p[0] + 0.0875) / L * 500 + 6;
    return [V(a[0], a[1], a[2], u(a), 428), V(b[0], b[1], b[2], u(b), 482), V(c[0], c[1], c[2], u(c), 428), V(d[0], d[1], d[2], u(d), 482)];
  };
  for (let i = 0; i < n - 1; i++) {
    let w = wall(top[i][0], bot[i][0], top[i + 1][0], bot[i + 1][0]);   // +z side
    idx.push(w[0], w[2], w[3], w[0], w[3], w[1]);
    w = wall(top[i][2], bot[i][2], top[i + 1][2], bot[i + 1][2]);       // -z side
    idx.push(w[0], w[3], w[2], w[0], w[1], w[3]);
  }
  // cap at left end and ragged tip
  let w = wall(top[0][0], bot[0][0], top[0][2], bot[0][2]);
  idx.push(w[0], w[3], w[2], w[0], w[1], w[3]);
  w = wall(top[n - 1][0], bot[n - 1][0], top[n - 1][2], bot[n - 1][2]);
  idx.push(w[0], w[2], w[3], w[0], w[3], w[1]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo, mat));

  // ---------- peeled grit flap, curling up off the +z edge ----------
  const fp = [], fu = [], fi = [];
  const FX = [-0.052, -0.044, -0.036, -0.028, -0.022];
  const FW = [0.0075, 0.0085, 0.0085, 0.0075, 0.0045];
  FX.forEach((x, i) => {
    const hw = halfW(x);
    const zA = hw - FW[i] - 0.0005, zB = hw - 0.0002;
    const rise = Math.pow(i / 4, 2) * 0.004;
    const curl = Math.pow(i / 4, 1.5) * 0.002;
    const y = bow(x) + T + 0.0007 + 0.0003;
    const pts = [[x, y + rise * 0.3, zA - curl], [x, y + rise + 0.001, zB + 0.001 * i / 4]];
    pts.forEach(([px, py, pz], k) => {
      fp.push(px, py, pz);
      const [u, v] = topUV(px, k ? hw * 0.7 : hw * 0.2);
      fu.push(u / 512, 1 - (60 + k * 40) / 512);
    });
  });
  for (let i = 0; i < FX.length - 1; i++) {
    const a = i * 2;
    fi.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
  fg.setAttribute("uv", new THREE.Float32BufferAttribute(fu, 2));
  fg.setIndex(fi);
  fg.computeVertexNormals();
  group.add(new THREE.Mesh(fg, mat));

  return group;
}
