import * as THREE from "three";

// Abandoned car tire, bare (no rim), standing on its tread, sagging flat at the
// bottom. Axis along Z, front sidewall faces +Z. Metres.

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

export default function make() {
  const N = 48; // segments around (16 lugs of 3)
  // Half section, bead to shoulder: [z, r]
  const side = [
    [0.072, 0.19], // bead seat edge
    [0.093, 0.203], // bead lip
    [0.101, 0.238],
    [0.104, 0.275], // widest point of the sidewall
    [0.093, 0.307], // upper sidewall
  ];
  const tread = [
    [-0.072, 0.324],
    [-0.025, 0.33],
    [0.025, 0.33],
    [0.072, 0.324],
  ];
  const ring = [
    ...side.map(([z, r]) => [-z, r]), // 0..4 back side, bead -> shoulder
    ...tread, // 5..8
    ...side.slice().reverse().map(([z, r]) => [z, r]), // 9..13 front side
  ];
  const M = ring.length;

  // cumulative length along the section -> v
  const cum = [0];
  for (let j = 1; j < M; j++) {
    cum.push(cum[j - 1] + Math.hypot(ring[j][0] - ring[j - 1][0], ring[j][1] - ring[j - 1][1]));
  }
  const total = cum[M - 1];
  const vv = cum.map((c) => (c / total) * 0.96);
  const V_BORE = 0.985;

  // ---------- geometry ----------
  const pos = [];
  const uvs = [];
  const sag = 0.03;
  for (let i = 0; i <= N; i++) {
    const ii = i % N;
    const th = (2 * Math.PI * i) / N;
    const s = Math.sin(th);
    const cs = Math.cos(th);
    const lug = ii >= 15 && ii <= 19 ? 0.3 : 1; // bald patch
    let dth = th > Math.PI ? th - 2 * Math.PI : th;
    const w = Math.max(0, 1 - Math.abs(dth) / 0.6);
    for (let j = 0; j < M; j++) {
      let [z, r] = ring[j];
      if ((j === 5 || j === 8) && ii % 3 === 0) r -= 0.012 * lug;
      if ((j === 6 || j === 7) && (ii + 2) % 3 === 0) r -= 0.009 * lug;
      const f = (r - 0.19) / 0.14; // 0 at bead, 1 at tread
      // bubble on the front sidewall
      const dd = Math.min(Math.abs(ii - 34), N - Math.abs(ii - 34));
      const fall = dd === 0 ? 1 : dd === 1 ? 0.55 : dd === 2 ? 0.2 : 0;
      if (fall > 0 && j >= 9 && j <= 11) z += fall * (j === 10 ? 0.016 : j === 9 ? 0.01 : 0.008);
      // sag: bulge the sidewalls and flatten the tread at the bottom
      z *= 1 + 0.1 * f * w * (j < 7 ? 1 : 1);
      let x = r * s;
      let y = -r * cs;
      y = Math.max(y, -(r - sag * f));
      pos.push(x, y, z);
      uvs.push(ii === 0 && i === N ? 1 : i / N, vv[j]);
    }
  }
  const nMain = (N + 1) * M;
  // bore (inside of the bead hole)
  for (let i = 0; i <= N; i++) {
    const th = (2 * Math.PI * i) / N;
    for (const j of [0, M - 1]) {
      pos.push(0.19 * Math.sin(th), -0.19 * Math.cos(th), ring[j][0]);
      uvs.push(i / N, V_BORE);
    }
  }

  const idx = [];
  const P = (k) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const main = (i, j) => i * M + j;
  const bore = (i, k) => nMain + i * 2 + k;
  const test = (a, b, c, want) =>
    new THREE.Vector3().subVectors(P(b), P(a)).cross(new THREE.Vector3().subVectors(P(c), P(a))).dot(want) > 0;
  const q = N / 4;
  const pq = P(main(q, 6));
  const flipMain = !test(main(q, 6), main(q + 1, 6), main(q, 7), new THREE.Vector3(pq.x, pq.y, 0));
  const pb = P(bore(q, 0));
  const flipBore = !test(bore(q, 0), bore(q + 1, 0), bore(q, 1), new THREE.Vector3(-pb.x, -pb.y, 0));
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M - 1; j++) {
      const a = main(i, j), b = main(i + 1, j), c = main(i, j + 1), d = main(i + 1, j + 1);
      if (!flipMain) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
    const a = bore(i, 0), b = bore(i + 1, 0), c = bore(i, 1), d = bore(i + 1, 1);
    if (!flipBore) idx.push(a, b, c, b, d, c);
    else idx.push(a, c, b, b, c, d);
  }

  // ground the lowest point
  let minY = Infinity;
  for (let k = 1; k < pos.length; k += 3) minY = Math.min(minY, pos[k]);
  for (let k = 1; k < pos.length; k += 3) pos[k] -= minY;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // weld the shading across the texture seam
  const nrm = geo.attributes.normal;
  const weld = (a, b) => {
    const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / l, y / l, z / l);
    nrm.setXYZ(b, x / l, y / l, z / l);
  };
  for (let j = 0; j < M; j++) weld(main(0, j), main(N, j));
  for (let k = 0; k < 2; k++) weld(bore(0, k), bore(N, k));

  // ---------- texture ----------
  const W = 1024, H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const R = rng(7);
  const Y = (j) => vv[j] * H;
  const X = (i) => (i / N) * W;

  g.fillStyle = "#2a2927";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#1c1b1a";
  g.fillRect(0, Y(5), W, Y(8) - Y(5)); // tread
  g.fillStyle = "#121110";
  g.fillRect(0, vv[M - 1] * H, W, H - vv[M - 1] * H); // bore

  // wrapped helper
  const wrap = (x, fn) => { fn(x); fn(x - W); fn(x + W); };
  const blob = (x, y, rx, ry, col) => {
    g.fillStyle = col;
    wrap(x, (xx) => { g.beginPath(); g.ellipse(xx, y, rx, ry, 0, 0, 6.2832); g.fill(); });
  };

  // sidewall details, both sides
  const pxv = (H * 0.96) / total;
  const pxu = W / (2 * Math.PI * 0.265);
  const k = pxv / pxu;
  const line = (y, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); };
  for (const [a, b] of [[0, 1], [12, 13]]) { // bead lip darker
    g.fillStyle = "#1b1a19";
    g.fillRect(0, Y(a), W, Y(b) - Y(a));
  }
  for (const j of [1, 12, 4, 9]) line(Y(j), "#3b3a37", 5);
  for (const j of [2, 11]) line(Y(j), "#232220", 3);

  const texts = [
    [40, "TREADWELL", 21],
    [300, "205/55 R16", 15],
    [545, "TREADWELL", 21],
    [820, "TUBELESS", 15],
  ];
  const label = (j0, j1, flip, rows) => {
    const yc = (Y(j0) + Y(j1)) / 2;
    g.fillStyle = "rgba(150,144,132,0.62)";
    g.textBaseline = "middle";
    for (const [x, t, S] of texts) {
      g.font = `bold ${S}px Arial, Helvetica, sans-serif`;
      wrap(x, (xx) => {
        g.save();
        g.translate(xx, yc + (S === 15 ? (flip ? -1 : 1) * 14 : 0));
        g.scale(1, flip ? -k : k);
        g.fillText(t, 0, 0);
        g.restore();
      });
    }
    // DOT-like code block
    g.font = "bold 11px Arial";
    wrap(690, (xx) => {
      g.save();
      g.translate(xx, yc + (flip ? 40 : -40));
      g.scale(1, flip ? -k : k);
      g.fillText("DOT 2B4X 0412", 0, 0);
      g.restore();
    });
  };
  label(10, 11, true); // front (+Z)
  label(2, 3, false); // back (-Z)

  // sun bleaching toward the top, mud toward the bottom
  const sun = g.createLinearGradient(0, 0, W, 0);
  sun.addColorStop(0, "rgba(120,100,70,0.30)");
  sun.addColorStop(0.14, "rgba(120,100,70,0)");
  sun.addColorStop(0.5, "rgba(150,142,128,0.22)");
  sun.addColorStop(0.86, "rgba(120,100,70,0)");
  sun.addColorStop(1, "rgba(120,100,70,0.30)");
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);

  // dust blotches
  for (let n = 0; n < 260; n++) {
    const a = 0.03 + R() * 0.08;
    blob(R() * W, R() * H, 8 + R() * 60, (4 + R() * 30), `rgba(${105 + R() * 30 | 0},${95 + R() * 25 | 0},${80 + R() * 20 | 0},${a})`);
  }
  // rust stains from the missing rim near the beads
  for (let n = 0; n < 40; n++) {
    const j = R() < 0.5 ? 0 : M - 1;
    const y = j === 0 ? Y(0) + R() * (Y(2) - Y(0)) : Y(M - 1) - R() * (Y(M - 1) - Y(11));
    blob(R() * W, y, 14 + R() * 40, 3 + R() * 10, `rgba(120,58,24,${0.1 + R() * 0.15})`);
  }
  // tread: grooves
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = "#070706";
  g.lineWidth = 7;
  for (let m = 0; m < 16; m++) {
    const i0 = 3 * m, i1 = 3 * m + 1;
    g.beginPath();
    g.moveTo(X(i0), Y(5));
    g.lineTo(X(i1), Y(6));
    g.lineTo(X(i1), Y(7));
    g.lineTo(X(i0), Y(8));
    g.stroke();
    // little sipes in the blocks
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(X(i0 + 1.5), Y(5)); g.lineTo(X(i1 + 1.5), Y(6));
    g.moveTo(X(i0 + 1.5), Y(8)); g.lineTo(X(i1 + 1.5), Y(7));
    g.stroke();
    g.lineWidth = 7;
  }
  g.lineWidth = 6;
  line((Y(5) + Y(6)) / 2, "#070706", 6);
  line((Y(7) + Y(8)) / 2, "#070706", 6);
  // wear: bald patch and a dusty crown
  blob(X(17), (Y(6) + Y(7)) / 2, 90, 80, "rgba(95,92,86,0.55)");
  blob(X(17), Y(5) + 40, 80, 30, "rgba(90,88,82,0.35)");
  for (let n = 0; n < 60; n++) blob(R() * W, Y(5) + R() * (Y(8) - Y(5)), 10 + R() * 40, 2 + R() * 8, `rgba(110,100,88,${0.05 + R() * 0.1})`);
  // cracks on the sidewalls
  g.strokeStyle = "rgba(8,8,7,0.8)";
  g.lineWidth = 1.5;
  for (let n = 0; n < 26; n++) {
    const front = n % 2 === 0;
    let x = R() * W;
    let y = front ? Y(R() < 0.5 ? 12 : 4) : Y(R() < 0.5 ? 1 : 4);
    y = front ? Y(9) + R() * (Y(12) - Y(9)) : Y(1) + R() * (Y(4) - Y(1));
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += (R() - 0.3) * 18; y += (R() - 0.5) * 12; g.lineTo(x, y); }
    g.stroke();
  }
  // grit speckle
  for (let n = 0; n < 9000; n++) {
    const v = 60 + R() * 120;
    g.fillStyle = `rgba(${v},${v * 0.96},${v * 0.88},${R() * 0.14})`;
    g.fillRect(R() * W, R() * H, 1 + R() * 1.5, 1 + R() * 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 1.2,
    roughness: 0.93,
    metalness: 0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "car-tire";
  const group = new THREE.Group();
  group.name = "car-tire";
  group.add(mesh);
  return group;
}
