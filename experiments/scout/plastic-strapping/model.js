import * as THREE from "three";

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function strapTexture() {
  const W = 1024, H = 64, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d"), r = rng(7);
  g.fillStyle = "#4c5a5c"; g.fillRect(0, 0, W, H);
  // sun-fade bands
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${170 + r() * 40},${175 + r() * 40},${170 + r() * 40},${0.04 + r() * 0.08})`;
    g.fillRect(r() * W, 0, 20 + r() * 160, H);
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

export default function make() {
  const group = new THREE.Group();
  const N = 420, LOOPS = 2.6, HALF_W = 0.006;
  const pos = [], uv = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  const pts = [], frames = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = s * LOOPS * Math.PI * 2 + 0.4;
    // loose spiral: radius wanders, loops drift in height and lean
    const R = 0.285 + 0.03 * Math.sin(a * 0.9 + 1) + 0.012 * Math.sin(a * 2.3) - 0.02 * s;
    const yc = 0.078 + 0.052 * Math.sin(a * 0.5 + 0.6) + 0.02 * Math.sin(a * 1.7) + 0.02 * s;
    const p = new THREE.Vector3(Math.cos(a) * R * 1.03, yc, Math.sin(a) * R * 0.97);
    const radial = new THREE.Vector3(p.x, 0, p.z).normalize();
    const tilt = 0.45 * Math.sin(a * 0.8 + 2) + 0.25 * Math.sin(a * 2.1);
    const w = up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(radial, Math.sin(tilt));
    pts.push(p); frames.push(w);
  }
  let minY = Infinity;
  const L = [], Rr = [];
  for (let i = 0; i <= N; i++) {
    const w = frames[i].clone().multiplyScalar(HALF_W);
    L.push(pts[i].clone().add(w)); Rr.push(pts[i].clone().sub(w));
    minY = Math.min(minY, L[i].y, Rr[i].y);
  }
  let len = 0;
  for (let i = 0; i <= N; i++) {
    if (i) len += pts[i].distanceTo(pts[i - 1]);
    for (const v of [L[i], Rr[i]]) pos.push(v.x, v.y - minY, v.z);
    uv.push(len / 1.0, 1, len / 1.0, 0);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const tex = strapTexture();
  const strap = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }));
  group.add(strap);

  // seal: crimped sleeve round two overlapping ends, at one point of the strap
  const k = Math.floor(N * 0.62);
  const p = pts[k].clone(); p.y -= minY;
  const tan = pts[k + 1].clone().sub(pts[k - 1]).normalize();
  const wv = frames[k].clone();
  const nrm = new THREE.Vector3().crossVectors(tan, wv).normalize();
  wv.crossVectors(nrm, tan).normalize();
  const sx = 0.034, sy = 0.0185, sz = 0.0045;
  const sg = new THREE.BoxGeometry(sx, sy, sz, 4, 1, 1);
  // pinch the ends a bit (crimped lips)
  const sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), f = Math.abs(x) / (sx / 2);
    sp.setZ(i, sp.getZ(i) * (1 + 0.5 * Math.cos(f * Math.PI * 1.5) * (f < 0.99 ? 1 : 0.2)));
  }
  sg.computeVertexNormals();
  const seal = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({
    map: sealTexture(), roughness: 0.5, metalness: 0.6 }));
  const m = new THREE.Matrix4().makeBasis(tan, wv, nrm); m.setPosition(p);
  seal.applyMatrix4(m); group.add(seal);

  // second end of the strap, overlapped under the sleeve and sticking out past it
  const tailGeo = new THREE.BoxGeometry(0.075, 0.0115, 0.0008);
  const tail = new THREE.Mesh(tailGeo, new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.55, side: THREE.DoubleSide }));
  const tm = new THREE.Matrix4().makeBasis(tan, wv, nrm);
  tm.setPosition(p.clone().addScaledVector(nrm, 0.0028).addScaledVector(tan, 0.018));
  tail.applyMatrix4(tm);
  // keep the tail's texture scale reasonable
  const tuv = tailGeo.attributes.uv; for (let i = 0; i < tuv.count; i++) tuv.setX(i, tuv.getX(i) * 0.075);
  group.add(tail);
  return group;
}
