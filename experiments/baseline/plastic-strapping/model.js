import * as THREE from "three";

// Plastic strapping, baseline: one two-sided strip with joints where the loops and the twist turn.
const DEG = 7.5, TWIST = 16, OUT = 0.55; // degrees of bend and of width turn per piece; how far joints stand out

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function strapTexture() {
  const W = 1024, H = 64, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d"), r = rng(7);
  g.fillStyle = "#4c5a5c"; g.fillRect(0, 0, W, H);
  // sun-fade bands, with soft ends and wrapped round the seam, so the ribbon has no blocky steps
  for (let i = 0; i < 40; i++) {
    const rgb = `${170 + r() * 40},${175 + r() * 40},${170 + r() * 40}`, al = 0.04 + r() * 0.08;
    const x = r() * W, w = 20 + r() * 160, e = Math.min(60, w);
    for (const o of [-W, 0]) {
      const x0 = x + o - e / 2, x1 = x + o + w + e / 2, gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(e / (x1 - x0), `rgba(${rgb},${al})`);
      gr.addColorStop(1 - e / (x1 - x0), `rgba(${rgb},${al})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(x0, 0, x1 - x0, H);
    }
  }
  // embossed lengthwise ridges
  for (const y of [10, 14, 50, 54]) {
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, y, W, 1.5);
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, y + 1.5, W, 1.5);
  }
  // faded print, repeated
  g.fillStyle = "rgba(200,196,175,0.4)"; g.font = "bold 20px sans-serif"; g.textBaseline = "middle";
  g.fillText("HANDLE WITH CARE  ▲  KEEP DRY", 30, 32);
  g.fillText("HANDLE WITH CARE  ▲  KEEP DRY", 530, 32);
  // scuffs
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(${r() < 0.5 ? "230,230,225" : "40,40,38"},${0.08 + r() * 0.2})`;
    g.lineWidth = 0.6 + r();
    const x = r() * W, y = r() * H;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 50, y + (r() - 0.5) * 3); g.stroke();
  }
  // grime
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(60,50,35,${r() * 0.05})`;
    g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 8, 0, 7); g.fill();
  }
  // edge darkening
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "rgba(20,20,15,0.35)"); gr.addColorStop(0.12, "rgba(0,0,0,0)");
  gr.addColorStop(0.88, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(20,20,15,0.35)");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function sealTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = rng(11);
  g.fillStyle = "#9a9d9c"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "40,40,40"},${r() * 0.12})`;
    g.fillRect(r() * 128, r() * 128, 1 + r() * 10, 1);
  }
  // the pressed waves, now flat: a soft light middle and dark valleys
  for (const [x, col] of [[32, "20,20,20,0.1"], [64, "255,255,255,0.1"], [96, "20,20,20,0.1"]]) {
    const clear = col.replace(/[^,]+$/, "0"), gr = g.createLinearGradient(x - 18, 0, x + 18, 0);
    gr.addColorStop(0, `rgba(${clear})`); gr.addColorStop(0.5, `rgba(${col})`); gr.addColorStop(1, `rgba(${clear})`);
    g.fillStyle = gr; g.fillRect(x - 18, 0, 36, 128);
  }
  // crimp grooves
  g.fillStyle = "rgba(30,30,30,0.5)";
  for (const x of [34, 50, 78, 94]) g.fillRect(x, 0, 4, 128);
  // rust at edges and crimps
  for (let i = 0; i < 160; i++) {
    const edge = r() < 0.5, x = edge ? r() * 128 : [36, 52, 80, 96][(r() * 4) | 0] + r() * 4;
    const y = edge ? (r() < 0.5 ? r() * 14 : 114 + r() * 14) : r() * 128;
    g.fillStyle = `rgba(${110 + r() * 60},${55 + r() * 30},20,${0.08 + r() * 0.12})`;
    g.beginPath(); g.arc(x, y, 1.5 + r() * 4, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const LOOPS = 2.6, HALF_W = 0.006, up = new THREE.Vector3(0, 1, 0);

// the detailed model's loose spiral, at any s from 0 to 1
function point(s) {
  const a = s * LOOPS * Math.PI * 2 + 0.4;
  const R = 0.285 + 0.03 * Math.sin(a * 0.9 + 1) + 0.012 * Math.sin(a * 2.3) - 0.02 * s;
  const yc = 0.078 + 0.052 * Math.sin(a * 0.5 + 0.6) + 0.02 * Math.sin(a * 1.7) + 0.02 * s;
  return new THREE.Vector3(Math.cos(a) * R * 1.03, yc, Math.sin(a) * R * 0.97);
}
function across(s) {
  const a = s * LOOPS * Math.PI * 2 + 0.4, p = point(s);
  const radial = new THREE.Vector3(p.x, 0, p.z).normalize();
  const tilt = 0.45 * Math.sin(a * 0.8 + 2) + 0.25 * Math.sin(a * 2.1);
  return up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(radial, Math.sin(tilt));
}
const tangent = (s) => point(s + 1e-4).sub(point(s - 1e-4)).normalize();

export default function make(step) {
  if (step) return null;
  const group = new THREE.Group();

  // height of the lowest corner of the detailed ribbon, so both stand on the same origin
  let minY = Infinity;
  for (let i = 0; i <= 420; i++) minY = Math.min(minY, point(i / 420).y - Math.abs(across(i / 420).y) * HALF_W);

  // walk the curve, adding up how much it bends and twists and how long it is
  const M = 2000, cost = [0], dist = [0];
  for (let i = 1; i <= M; i++) {
    const a = (i - 1) / M, b = i / M;
    const bend = tangent(a).angleTo(tangent(b)) * 180 / Math.PI, twist = across(a).angleTo(across(b)) * 180 / Math.PI;
    cost.push(cost[i - 1] + Math.max(bend / DEG, twist / TWIST));
    dist.push(dist[i - 1] + point(a).distanceTo(point(b)));
  }
  const n = Math.ceil(cost[M]), joints = [0];
  for (let k = 1, i = 0; k < n; k++) {
    const want = (k / n) * cost[M];
    while (cost[i + 1] < want) i++;
    joints.push((i + (want - cost[i]) / (cost[i + 1] - cost[i])) / M);
  }
  joints.push(1);
  const lengthAt = (s) => { const x = s * M, i = Math.min(M - 1, Math.floor(x)); return dist[i] + (dist[i + 1] - dist[i]) * (x - i); };
  // how far each straight piece cuts inside the curve
  const sag = joints.slice(1).map((b, i) => {
    const a = joints[i];
    return point((a + b) / 2).sub(point(a).add(point(b)).multiplyScalar(0.5));
  });

  const pos = [], uv = [], nor = [], idx = [];
  joints.forEach((s, i) => {
    const p = point(s), w = across(s), nrm = new THREE.Vector3().crossVectors(tangent(s), w).normalize();
    if (i > 0 && i < n) p.addScaledVector(sag[i - 1].clone().add(sag[i]), OUT / 2);
    for (const side of [1, -1]) {
      const v = p.clone().addScaledVector(w, side * HALF_W);
      pos.push(v.x, v.y - minY, v.z); nor.push(nrm.x, nrm.y, nrm.z);
    }
    uv.push(lengthAt(s), 1, lengthAt(s), 0);
  });
  for (let i = 0; i < n; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const strapMat = new THREE.MeshStandardMaterial({
    map: strapTexture(), roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
  const strap = new THREE.Mesh(geo, strapMat);
  strap.name = "strap"; group.add(strap);

  // sleeve: a flat box round the two overlapping ends, its teeth painted
  const k = Math.floor(420 * 0.62) / 420;
  const p = point(k); p.y -= minY;
  const tan = point(k + 1 / 420).sub(point(k - 1 / 420)).normalize();
  const wv = across(k);
  const nrm = new THREE.Vector3().crossVectors(tan, wv).normalize();
  wv.crossVectors(nrm, tan).normalize();
  const seal = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.0185, 0.006), new THREE.MeshStandardMaterial({
    map: sealTexture(), roughness: 0.5, metalness: 0.6 }));
  const m = new THREE.Matrix4().makeBasis(tan, wv, nrm); m.setPosition(p);
  seal.geometry.applyMatrix4(m); seal.name = "sleeve"; group.add(seal);

  // second end of the strap, under the sleeve and sticking out past it
  const tailGeo = new THREE.PlaneGeometry(0.075, 0.0115);
  const tuv = tailGeo.attributes.uv; for (let i = 0; i < tuv.count; i++) tuv.setX(i, tuv.getX(i) * 0.075);
  const tm = new THREE.Matrix4().makeBasis(tan, wv, nrm);
  tm.setPosition(p.clone().addScaledVector(nrm, 0.0028).addScaledVector(tan, 0.018));
  tailGeo.applyMatrix4(tm);
  const tail = new THREE.Mesh(tailGeo, strapMat);
  tail.name = "tail"; group.add(tail);
  return group;
}
