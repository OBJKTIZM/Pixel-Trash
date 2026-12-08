import * as THREE from "three";

// Twist-off jar lid, ~80 mm across, lying top up. Lathe-style shell, 18 sides,
// one hand-built geometry (hard edges between bands), one 512 px canvas texture.
const N = 18;
const DENT_A = 1.25; // angle of the crushed spot

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // whole sheet: bare tin
  g.fillStyle = "#8d8a82";
  g.fillRect(0, 0, S, S);

  // ---- top disc: square 0..384, centre (192,192), radius 192 = 0.0415 m
  g.save();
  g.beginPath(); g.arc(192, 192, 192, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#a9923f"; // faded gold lacquer
  g.fillRect(0, 0, 384, 384);
  // lighter faded bloom
  const gr = g.createRadialGradient(150, 140, 10, 192, 192, 200);
  gr.addColorStop(0, "rgba(230,205,120,0.45)");
  gr.addColorStop(1, "rgba(60,40,10,0.35)");
  g.fillStyle = gr; g.fillRect(0, 0, 384, 384);
  // stamped rings (printed ring + embossed ring)
  g.lineWidth = 5; g.strokeStyle = "rgba(255,240,190,0.55)";
  g.beginPath(); g.arc(192, 192, 98, 0, 7); g.stroke();
  g.lineWidth = 3; g.strokeStyle = "rgba(60,40,10,0.5)";
  g.beginPath(); g.arc(192, 192, 62, 0, 7); g.stroke();
  // faded printed band between the two rings
  g.lineWidth = 16; g.strokeStyle = "rgba(150,45,30,0.22)";
  g.setLineDash([10, 8]);
  g.beginPath(); g.arc(192, 192, 80, 0, 7); g.stroke();
  g.setLineDash([]);
  // dark outline at rim step (radius ~ 0.0325/0.0415*192 = 150)
  g.lineWidth = 7; g.strokeStyle = "rgba(40,28,10,0.6)";
  g.beginPath(); g.arc(192, 192, 148, 0, 7); g.stroke();
  // rust: rim edge, big patch, speckles
  const rustPatch = (x, y, r, a) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(120,50,20,${a})`);
    rg.addColorStop(0.6, `rgba(150,70,25,${a * 0.6})`);
    rg.addColorStop(1, "rgba(150,70,25,0)");
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  rustPatch(310, 300, 55, 0.7);
  rustPatch(90, 285, 28, 0.5);
  for (let i = 0; i < 160; i++) {
    const a = rnd() * 6.283, r = 135 + rnd() * 57;
    const x = 192 + Math.cos(a) * r, y = 192 + Math.sin(a) * r;
    // paint chips: bare tin first, rust edge around it
    g.fillStyle = `rgba(${110 + rnd() * 50},${50 + rnd() * 25},20,0.8)`;
    g.beginPath(); g.ellipse(x, y, 3 + rnd() * 6, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill();
    if (rnd() < 0.4) { g.fillStyle = "rgba(190,188,180,0.8)"; g.beginPath(); g.ellipse(x, y, 1.5 + rnd() * 2.5, 1 + rnd() * 1.5, rnd() * 3, 0, 7); g.fill(); }
  }
  for (let i = 0; i < 250; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 60},${40 + rnd() * 30},20,${0.3 + rnd() * 0.5})`;
    g.fillRect(rnd() * 384, rnd() * 384, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  // scratches to bare metal
  g.strokeStyle = "rgba(200,198,190,0.7)"; g.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    const x = rnd() * 384, y = rnd() * 384, a = rnd() * 6.283, l = 20 + rnd() * 60;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // dirt at the very centre dimple
  g.fillStyle = "rgba(40,30,15,0.3)";
  g.beginPath(); g.arc(192, 192, 34, 0, 7); g.fill();
  g.restore();

  // ---- skirt strip: canvas y 396..512, u wraps around
  const y0 = 396, h = S - y0;
  const sg = g.createLinearGradient(0, y0, 0, S);
  sg.addColorStop(0, "#a2893a");   // painted at the top (shoulder)
  sg.addColorStop(0.35, "#9a8444");
  sg.addColorStop(0.62, "#8f8c84"); // bare tin
  sg.addColorStop(1, "#6b6862");
  g.fillStyle = sg; g.fillRect(0, y0, S, h);
  // knurl ridges on the rolled bead (lower part)
  for (let x = 0; x < S; x += 512 / N / 3) {
    g.fillStyle = "rgba(40,36,30,0.45)";
    g.fillRect(x, y0 + 0.55 * h, 3, 0.45 * h);
    g.fillStyle = "rgba(220,218,205,0.35)";
    g.fillRect(x + 4, y0 + 0.55 * h, 2, 0.45 * h);
  }
  // seam line between skirt and bead
  g.fillStyle = "rgba(30,25,20,0.6)"; g.fillRect(0, y0 + 0.5 * h, S, 4);
  // rust runs
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, hh = 6 + rnd() * 50;
    g.fillStyle = `rgba(${110 + rnd() * 50},${48 + rnd() * 25},20,${0.45 + rnd() * 0.4})`;
    g.fillRect(x, y0 + h - hh, 2 + rnd() * 10, hh);
  }
  // heavy rust in the dent's span
  const dx = (DENT_A / (Math.PI * 2)) * S;
  const dg = g.createLinearGradient(0, y0, 0, S);
  dg.addColorStop(0, "rgba(120,55,22,0)"); dg.addColorStop(1, "rgba(120,55,22,0.9)");
  g.fillStyle = dg; g.fillRect(dx - 50, y0, 100, h);
  return c;
}

export default function make() {
  const R0 = 0.040;
  // rings: radius, height, kind (0 = side strip, 1 = top plan), v on strip
  const rings = [
    { r: 0.0390, y: 0.0000, k: 0, v: 0.02 },
    { r: 0.0404, y: 0.0020, k: 0, v: 0.08, knurl: true },
    { r: 0.0398, y: 0.0102, k: 0, v: 0.15 },
    { r: 0.0386, y: 0.0126, k: 0, v: 0.21 },
    { r: 0.0386, y: 0.0126, k: 1 },
    { r: 0.0334, y: 0.0130, k: 1 },
    { r: 0.0318, y: 0.0098, k: 1 },
    { r: 0.0108, y: 0.0096, k: 1 },
    { r: 0.0080, y: 0.0087, k: 1 },
    { r: 0.0, y: 0.0087, k: 1 },
  ];
  // bands = consecutive ring pairs that share a kind
  const bands = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]];
  const dentWeight = (a) => {
    let d = Math.atan2(Math.sin(a - DENT_A), Math.cos(a - DENT_A));
    return Math.exp(-((d / 0.5) ** 2));
  };
  const place = (ring, idx, j) => {
    const a = (j % N) / N * Math.PI * 2;
    let r = ring.r * (1 + 0.012 * Math.cos(2 * a - 0.4));
    let y = ring.y;
    if (ring.knurl) r += (j % 2 ? 0.0006 : -0.0003);
    const f = dentWeight(a);
    if (idx <= 3) { r -= f * [0.0050, 0.0046, 0.0036, 0.0040][idx]; }
    if (idx === 3 || idx === 4) y -= f * 0.0050;
    if (idx === 5) { y -= f * 0.0062; r -= f * 0.0038; }
    if (idx === 6) { y -= f * 0.0030; r -= f * 0.0020; }
    if (idx === 7) { y -= f * 0.0006; }
    return [Math.cos(a) * r, y, Math.sin(a) * r, a];
  };

  const pos = [], uv = [], idxs = [], nrm = [];
  const seamPairs = [];
  for (const [ia, ib] of bands) {
    const A = rings[ia], B = rings[ib];
    const base = pos.length / 3;
    const rowsOf = (ring, idx) => {
      if (ring.r === 0) return 1;
      return N + 1;
    };
    const cols = [];
    for (const [ring, idx] of [[A, ia], [B, ib]]) {
      const start = pos.length / 3;
      const n = ring.r === 0 ? 1 : N + 1;
      for (let j = 0; j < n; j++) {
        const p = ring.r === 0 ? [0, ring.y, 0, 0] : place(ring, idx, j);
        pos.push(p[0], p[1], p[2]);
        if (ring.k === 0) uv.push(j / N, ring.v);
        else uv.push((192 + (p[0] / 0.0415) * 192) / S_, 1 - (192 + (p[2] / 0.0415) * 192) / S_);
      }
      cols.push({ start, n });
    }
    const [ca, cb] = cols;
    for (let j = 0; j < N; j++) {
      if (ca.n === 1) {
        idxs.push(ca.start, cb.start + j + 1, cb.start + j);
      } else if (cb.n === 1) {
        idxs.push(ca.start + j, ca.start + j + 1, cb.start);
      } else {
        const a0 = ca.start + j, a1 = ca.start + j + 1, b0 = cb.start + j, b1 = cb.start + j + 1;
        idxs.push(a0, a1, b0, a1, b1, b0);
      }
    }
    for (const c of cols) if (c.n > 1) seamPairs.push([c.start, c.start + N]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idxs);
  geo.computeVertexNormals();
  const nn = geo.attributes.normal;
  for (const [a, b] of seamPairs) {
    const x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l);
  }

  const tex = new THREE.CanvasTexture(makeTexture());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.62, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "jar lid";
  const group = new THREE.Group();
  group.name = "jar lid";
  group.add(mesh);
  return group;
}
const S_ = 512;
