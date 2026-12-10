import * as THREE from "three";

// Rusty steel tweezers lying on the ground, one arm flat, the other sprung open
// with a crooked, shortened tip. One folded strip: top tip -> heel loop -> bottom tip.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  // columns: 0-.4 outer face, .4-.8 inner face, .8-.9 and .9-1 edges. v runs along the strip.
  const grad = g.createLinearGradient(0, 0, S, 0);
  grad.addColorStop(0, "#8b8f91");
  grad.addColorStop(0.2, "#a5a9aa");
  grad.addColorStop(0.4, "#767a7c");
  grad.addColorStop(0.4, "#74787a");
  grad.addColorStop(0.6, "#8e9294");
  grad.addColorStop(0.8, "#72767a");
  grad.addColorStop(0.8, "#6f6a64");
  grad.addColorStop(1, "#5b564f");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  // brushed streaks along the length
  for (let i = 0; i < 700; i++) {
    const x = r() * S, y = r() * S, l = 20 + r() * 120;
    g.strokeStyle = `rgba(${r() < 0.5 ? "255,255,255" : "40,40,40"},${0.04 + r() * 0.08})`;
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y + l); g.stroke();
  }
  // grip serrations on the outer face near both ends of the heel (v ~ .25-.45 and .55-.75)
  g.strokeStyle = "rgba(40,40,45,0.55)";
  g.lineWidth = 2;
  for (let y = 0.27 * S; y < 0.45 * S; y += 6) { g.beginPath(); g.moveTo(0.02 * S, y); g.lineTo(0.38 * S, y); g.stroke(); }
  for (let y = 0.55 * S; y < 0.73 * S; y += 6) { g.beginPath(); g.moveTo(0.02 * S, y); g.lineTo(0.38 * S, y); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 1;
  for (let y = 0.27 * S + 3; y < 0.45 * S; y += 6) { g.beginPath(); g.moveTo(0.02 * S, y); g.lineTo(0.38 * S, y); g.stroke(); }
  for (let y = 0.55 * S + 3; y < 0.73 * S; y += 6) { g.beginPath(); g.moveTo(0.02 * S, y); g.lineTo(0.38 * S, y); g.stroke(); }
  // dark grime in the heel fold
  const hg = g.createLinearGradient(0, 0.42 * S, 0, 0.58 * S);
  hg.addColorStop(0, "rgba(40,28,20,0)");
  hg.addColorStop(0.5, "rgba(50,32,20,0.65)");
  hg.addColorStop(1, "rgba(40,28,20,0)");
  g.fillStyle = hg; g.fillRect(0, 0.42 * S, S, 0.16 * S);
  // rust: soft blobs, heavy on edges and tips, plus pitting
  const rustCols = ["#5e2d14", "#74381a", "#4a210d", "#8a4a22", "#33180a"];
  for (let i = 0; i < 420; i++) {
    const edge = r() < 0.45;
    const x = edge ? (0.8 + r() * 0.2) * S : r() * 0.8 * S;
    const y = r() < 0.4 ? (r() < 0.5 ? r() * 0.2 : 0.8 + r() * 0.2) * S : r() * S;
    const rad = 4 + r() * (edge ? 16 : 30);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = rustCols[(r() * rustCols.length) | 0];
    gr.addColorStop(0, col + "dd"); gr.addColorStop(1, col + "00");
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y, rad * 0.7, rad * 1.5, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${40 + r() * 40},${20 + r() * 20},10,${0.3 + r() * 0.5})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
  }
  // faded stamped mark on the inner face: tick bars
  g.fillStyle = "rgba(60,60,60,0.5)";
  for (let k = 0; k < 4; k++) g.fillRect(0.5 * S, (0.15 + k * 0.02) * S, 0.2 * S, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const T = 0.0011; // strip thickness
  const pts = []; // {z,y,x,w}
  const lerp = (a, b, k) => a + (b - a) * k;

  // top arm, from the (broken, crooked) tip back to the heel
  const topZ = [0.049, 0.042, 0.033, 0.022, 0.010, -0.003, -0.016, -0.029, -0.043, -0.056];
  const topX = [0.0055, 0.0032, 0.0012, 0.0004, 0, 0, 0, 0, 0, 0];
  const topW = [0.0016, 0.0024, 0.0034, 0.0046, 0.0058, 0.0070, 0.0080, 0.0085, 0.0080, 0.0074];
  const topY = [0.0210, 0.0242, 0.0258, 0.0235, 0.0200, 0.0165, 0.0128, 0.0094, 0.0066, 0.0046];
  for (let i = 0; i < topZ.length; i++) pts.push({ z: topZ[i], y: topY[i], x: topX[i], w: topW[i] });

  // heel fold
  const cz = -0.0565, cy = 0.0026, R = 0.0021;
  for (const a of [135, 180, 225]) {
    const r = (a * Math.PI) / 180;
    pts.push({ z: cz + Math.cos(r) * R, y: cy + Math.sin(r) * R, x: 0, w: 0.0072 });
  }

  // bottom arm, flat on the ground, tip bent up and a hair sideways
  const botZ = [-0.0565, -0.046, -0.034, -0.021, -0.008, 0.005, 0.018, 0.031, 0.044, 0.057];
  const botW = [0.0074, 0.0080, 0.0084, 0.0080, 0.0070, 0.0060, 0.0050, 0.0040, 0.0030, 0.0020];
  const botX = [0, 0, 0, 0, 0, 0, -0.0003, -0.0010, -0.0020, -0.0032];
  for (let i = 0; i < botZ.length; i++) {
    const u = Math.max(0, (botZ[i] - 0.026) / 0.031);
    pts.push({ z: botZ[i], y: T / 2 + 0.0034 * u * u, x: botX[i], w: botW[i] });
  }

  const N = pts.length;
  // cumulative length for v
  const cum = [0];
  for (let i = 1; i < N; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].z - pts[i - 1].z, pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x));
  }
  const total = cum[N - 1];

  // frames: tangent in (z,y), inner normal n=(−Ty, Tz) in (z,y)
  const frames = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
    let tz = b.z - a.z, ty = b.y - a.y;
    const l = Math.hypot(tz, ty);
    tz /= l; ty /= l;
    return { nz: -ty, ny: tz };
  });

  // faces: 0 outer(-n), 1 inner(+n), 2 side -x, 3 side +x
  const uRange = [[0.01, 0.39], [0.41, 0.79], [0.81, 0.89], [0.91, 0.99]];
  const pos = [], uv = [], idx = [];
  const cornerAt = (i, sx, sn) => {
    const p = pts[i], f = frames[i];
    return [p.x + sx * p.w / 2, p.y + sn * (T / 2) * f.ny, p.z + sn * (T / 2) * f.nz];
  };
  // vertex ids: per face, per section, two verts (a,b)
  const vid = [[], [], [], []];
  const faceCorners = [
    [[-1, -1], [1, -1]], // outer: from -x to +x at -n
    [[-1, 1], [1, 1]],   // inner
    [[-1, -1], [-1, 1]], // side -x
    [[1, -1], [1, 1]],   // side +x
  ];
  for (let f = 0; f < 4; f++) {
    for (let i = 0; i < N; i++) {
      const v = cum[i] / total;
      const ids = [];
      for (let k = 0; k < 2; k++) {
        const [sx, sn] = faceCorners[f][k];
        const c = cornerAt(i, sx, sn);
        pos.push(c[0], c[1], c[2]);
        uv.push(lerp(uRange[f][0], uRange[f][1], k), 1 - v);
        ids.push(pos.length / 3 - 1);
      }
      vid[f].push(ids);
    }
  }
  const P = (id) => new THREE.Vector3(pos[id * 3], pos[id * 3 + 1], pos[id * 3 + 2]);
  const outDir = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const pushTri = (a, b, c, want) => {
    const pa = P(a), pb = P(b), pc = P(c);
    const nrm = pb.clone().sub(pa).cross(pc.clone().sub(pa));
    if (nrm.dot(want) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  for (let f = 0; f < 4; f++) {
    for (let i = 0; i < N - 1; i++) {
      const [a0, b0] = vid[f][i], [a1, b1] = vid[f][i + 1];
      const fr = frames[i];
      let want;
      if (f === 0) want = new THREE.Vector3(0, -fr.ny, -fr.nz);
      else if (f === 1) want = new THREE.Vector3(0, fr.ny, fr.nz);
      else want = new THREE.Vector3(f === 2 ? -1 : 1, 0, 0);
      pushTri(a0, b0, a1, want);
      pushTri(b0, b1, a1, want);
    }
  }
  // end caps (own verts)
  const cap = (i, dir) => {
    const base = pos.length / 3;
    for (const [sx, sn] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const c = cornerAt(i, sx, sn);
      pos.push(c[0], c[1], c[2]);
      uv.push(0.85, 1 - cum[i] / total);
    }
    const want = new THREE.Vector3(0, 0, dir);
    // tangent direction at the end
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
    want.set(0, b.y - a.y, b.z - a.z).multiplyScalar(dir);
    pushTri(base, base + 1, base + 2, want);
    pushTri(base, base + 2, base + 3, want);
  };
  cap(0, -1);
  cap(N - 1, 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.7,
    metalness: 0.35,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "tweezers";
  const grp = new THREE.Group();
  grp.add(mesh);
  return grp;
}
