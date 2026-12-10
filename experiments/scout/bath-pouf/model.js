import * as THREE from "three";

// Bath pouf: a gathered net sponge, pinched at the top with a cord loop.
// Old, grimy, flattened on one side, one frill torn away.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);

  // Net region: x 0..384, y 128..512 (v 0..0.75). Cord band: y 0..128.
  g.fillStyle = "#2c2624";
  g.fillRect(0, 0, S, S);

  // dark backing seen through the holes, with faint inner net shadow
  g.fillStyle = "#8a7a74";
  g.fillRect(0, 128, 384, 384);

  // diamond net: crossed diagonal strands in faded dusty pink, 16 px mesh
  const P = 16;
  g.lineCap = "round";
  const hatch = (col, w, off) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    for (let k = -512; k < 900; k += P) {
      g.moveTo(k + off, 128);
      g.lineTo(k + off + 384, 512);
      g.moveTo(k + off + 384, 128);
      g.lineTo(k + off, 512);
    }
    g.stroke();
  };
  g.save();
  g.beginPath();
  g.rect(0, 128, 384, 384);
  g.clip();
  hatch("#4a3f3b", 5, 0);
  hatch("#b99f97", 2.6, 0);
  g.restore();

  // grime: big soft dark blotches, heavier toward the lower half (low v = canvas bottom)
  for (let i = 0; i < 90; i++) {
    const x = r() * 384, y = 128 + r() * 384;
    const rad = 14 + r() * 40;
    const a = 0.3 + r() * 0.35;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = r() < 0.5 ? "50,38,28" : "30,30,22";
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // brown water-stain rings
  g.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const x = r() * 384, y = 150 + r() * 340, rad = 18 + r() * 40;
    g.strokeStyle = `rgba(92,62,32,${0.25 + r() * 0.2})`;
    g.beginPath();
    g.ellipse(x, y, rad, rad * 0.8, r() * 3, 0, 7);
    g.stroke();
  }
  // green-black mildew speckle
  for (let i = 0; i < 260; i++) {
    const x = r() * 384, y = 128 + r() * 384;
    g.fillStyle = `rgba(${20 + r() * 25},${30 + r() * 25},${16},${0.35 + r() * 0.35})`;
    g.beginPath();
    g.arc(x, y, 1 + r() * 3.5, 0, 7);
    g.fill();
  }
  // rust-coloured drips (from a shower rail hook)
  for (let i = 0; i < 6; i++) {
    const x = r() * 384, y0 = 128 + r() * 300, len = 30 + r() * 80;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, "rgba(120,60,24,0.55)");
    gr.addColorStop(1, "rgba(120,60,24,0)");
    g.fillStyle = gr;
    g.fillRect(x, y0, 5 + r() * 6, len);
  }

  // overall grey-brown wash, darker toward the bottom of the net region
  g.save();
  g.globalCompositeOperation = "multiply";
  const wash = g.createLinearGradient(0, 128, 0, 512);
  wash.addColorStop(0, "rgb(235,228,215)");
  wash.addColorStop(1, "rgb(150,138,124)");
  g.fillStyle = wash;
  g.fillRect(0, 128, 384, 384);
  g.restore();

  // cord band: twisted rope, dirty grey-teal
  g.fillStyle = "#5c6a66";
  g.fillRect(0, 0, S, 128);
  g.lineWidth = 9;
  for (let x = -128; x < S + 128; x += 22) {
    g.strokeStyle = "#2f3a37";
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 128, 128);
    g.stroke();
    g.strokeStyle = "#7f8c86";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x + 9, 0);
    g.lineTo(x + 137, 128);
    g.stroke();
    g.lineWidth = 9;
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(35,28,20,${0.15 + r() * 0.25})`;
    g.beginPath();
    g.arc(r() * S, r() * 128, 3 + r() * 9, 0, 7);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  const rand = rng(31);
  const jit = (a) => (rand() - 0.5) * 2 * a;

  const SK = 3.0; // planar uv scale (0.22 m -> 0.66 of u)
  const planarUV = (x, z) => [0.375 + x * SK, 0.375 + z * SK];

  const pos = [], uv = [], col = [], idx = [];
  const addV = (x, y, z, u, v, shade, tint = [1, 1, 1]) => {
    pos.push(x, y, z);
    uv.push(u, v);
    col.push(shade * tint[0], shade * tint[1], shade * tint[2]);
    return pos.length / 3 - 1;
  };

  // ---- core: a squashed, lopsided body, 8 sides ----
  const N = 8;
  const rings = [
    { r: 0.034, y: 0.004, s: 0.45 },
    { r: 0.060, y: 0.026, s: 0.6 },
    { r: 0.064, y: 0.054, s: 0.8 },
    { r: 0.038, y: 0.084, s: 0.9 },
  ];
  const bottomC = addV(0, 0.002, 0, 0.1, 0.4, 0.4);
  const coreIdx = [];
  rings.forEach((rg, k) => {
    const row = [];
    for (let i = 0; i <= N; i++) {
      const a = (i % N) / N * Math.PI * 2;
      const wob = i === N ? coreWob[0] : (coreWob[i] = 1 + jit(0.08));
      const rr = rg.r * wob;
      const x = Math.cos(a) * rr * 1.08;
      const z = Math.sin(a) * rr * 0.95;
      row.push(addV(x, rg.y, z, (i / N) * 0.75, 0.2 + k * 0.1, rg.s));
    }
    coreIdx.push(row);
  });
  const topC = addV(0.003, 0.094, 0, 0.3, 0.7, 1);
  for (let i = 0; i < N; i++) {
    idx.push(bottomC, coreIdx[0][i + 1], coreIdx[0][i]);
    for (let k = 0; k < 3; k++) {
      const a = coreIdx[k][i], b = coreIdx[k][i + 1], c2 = coreIdx[k + 1][i], d = coreIdx[k + 1][i + 1];
      idx.push(a, b, c2, b, d, c2);
    }
    idx.push(coreIdx[3][i], coreIdx[3][i + 1], topC);
  }

  // ---- frills: layered ruffles, 8 petals each ----
  // [inner radius, inner y, tip radius, tip y, notch radius, notch y, rotation, shade, tint]
  const layers = [
    { ri: 0.044, yi: 0.012, rt: 0.080, yt: 0.006, rn: 0.072, yn: 0.014, rot: 0.0, sh: 0.62, tint: [0.8, 0.76, 0.7] },
    { ri: 0.058, yi: 0.034, rt: 0.094, yt: 0.018, rn: 0.084, yn: 0.030, rot: 0.39, sh: 0.78, tint: [0.9, 0.86, 0.82] },
    { ri: 0.056, yi: 0.060, rt: 0.088, yt: 0.046, rn: 0.080, yn: 0.058, rot: 0.1, sh: 0.9, tint: [0.98, 0.93, 0.9] },
    { ri: 0.034, yi: 0.086, rt: 0.066, yt: 0.068, rn: 0.058, yn: 0.080, rot: 0.5, sh: 1.0, tint: [1.08, 1.02, 1.0] },
  ];
  layers.forEach((L, li) => {
    const inner = [], tip = [], notch = [];
    for (let i = 0; i < N; i++) {
      const a = L.rot + (i / N) * Math.PI * 2;
      const an = a + Math.PI / N;
      const sag = li === 1 ? 1 + 0.22 * Math.max(0, Math.cos(a - 0.4)) : 1; // one side flops out
      const ix = Math.cos(a) * L.ri * 1.06, iz = Math.sin(a) * L.ri * 0.95;
      inner.push(addV(ix, L.yi, iz, ...planarUV(ix, iz), L.sh, L.tint));
      const rt = L.rt * (1 + jit(0.06)) * sag;
      const tx = Math.cos(a) * rt * 1.06, tz = Math.sin(a) * rt * 0.95;
      const ty = Math.max(0.003, L.yt + jit(0.005) - (sag - 1) * 0.04);
      tip.push(addV(tx, ty, tz, ...planarUV(tx, tz), L.sh * 0.88, L.tint));
      const rn = L.rn * (1 + jit(0.05));
      const nx = Math.cos(an) * rn * 1.06, nz = Math.sin(an) * rn * 0.95;
      notch.push(addV(nx, L.yn + jit(0.004), nz, ...planarUV(nx, nz), L.sh * 0.92, L.tint));
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      // a torn-away petal on the second layer, one on the first
      if ((li === 1 && i === 5) || (li === 0 && i === 2)) {
        idx.push(inner[i], notch[i], inner[j]);
        continue;
      }
      idx.push(inner[i], tip[i], notch[i]);
      idx.push(inner[i], notch[i], inner[j]);
      idx.push(inner[j], notch[i], tip[j]);
    }
  });

  const body = new THREE.BufferGeometry();
  body.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  body.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  body.setIndex(idx);
  body.computeVertexNormals();

  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const bodyMesh = new THREE.Mesh(body, mat);
  group.add(bodyMesh);

  // ---- cord loop and knot ----
  const ex = new THREE.Vector3(1, 0.05, 0.25).normalize();
  const ey = new THREE.Vector3(0.05, 0.6, 0.8).normalize();
  const cen = new THREE.Vector3(0.028, 0.104, 0.0);
  const A = 0.030, B = 0.024;
  const pts = [];
  for (let k = 0; k < 8; k++) {
    const t = Math.PI + (k / 8) * Math.PI * 2;
    const droop = Math.max(0, Math.sin(t)) * 0; // keep flat
    pts.push(
      cen.clone()
        .addScaledVector(ex, Math.cos(t) * A)
        .addScaledVector(ey, Math.sin(t) * B * (Math.sin(t) < 0 ? 0.8 : 1))
        .add(new THREE.Vector3(0, droop, 0))
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const loop = new THREE.TubeGeometry(curve, 8, 0.0034, 3, true);
  const luv = loop.attributes.uv;
  for (let i = 0; i < luv.count; i++) {
    luv.setXY(i, 0.05 + luv.getX(i) * 0.9, 0.78 + luv.getY(i) * 0.2);
  }
  // darken loop colour slightly via vertex colours
  const lcol = new Float32Array(loop.attributes.position.count * 3).fill(0.95);
  loop.setAttribute("color", new THREE.BufferAttribute(lcol, 3));
  const loopMesh = new THREE.Mesh(loop, mat);
  group.add(loopMesh);

  // knot: pinched cord wrap where the net is gathered
  const knot = new THREE.IcosahedronGeometry(0.011, 0);
  knot.scale(1.3, 0.8, 1.1);
  knot.translate(0.002, 0.098, 0);
  const kuv = knot.attributes.uv;
  for (let i = 0; i < kuv.count; i++) kuv.setXY(i, 0.2 + kuv.getX(i) * 0.4, 0.8 + kuv.getY(i) * 0.15);
  knot.setAttribute("color", new THREE.BufferAttribute(new Float32Array(knot.attributes.position.count * 3).fill(0.9), 3));
  group.add(new THREE.Mesh(knot, mat));

  // slight lean: it sags to one side
  group.rotation.z = 0.03;
  group.scale.setScalar(0.8);
  group.updateMatrixWorld(true);
  return group;
}

const coreWob = [];
