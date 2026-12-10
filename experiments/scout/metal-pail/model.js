import * as THREE from "three";

function tex() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // outside (top half of the map, v 0.5..1 -> canvas y 0..256): galvanised
  const og = g.createLinearGradient(0, 0, 512, 0);
  og.addColorStop(0, "#8d9296"); og.addColorStop(0.3, "#b4b8ba"); og.addColorStop(0.55, "#9a9fa2"); og.addColorStop(1, "#8d9296");
  g.fillStyle = og; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 700; i++) { // spangle
    const sv = rnd() > 0.5 ? 232 : 100; g.fillStyle = `rgba(${sv},${sv + 2},${sv + 4},${0.05 + rnd() * 0.08})`;
    const r = 4 + rnd() * 14; g.beginPath(); g.arc(rnd() * 512, rnd() * 256, r, 0, 7); g.fill();
  }
  // rolled bands: canvas y 0 = top of outside (rim), 256 = foot
  g.fillStyle = "rgba(60,62,64,0.35)"; g.fillRect(0, 22, 512, 4); g.fillRect(0, 236, 512, 4);
  g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(0, 8, 512, 5);
  // white rust at bottom seam
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 512, y = 256 - Math.pow(rnd(), 2.2) * 60;
    g.fillStyle = `rgba(${225 + rnd() * 25},${222 + rnd() * 25},${210 + rnd() * 20},${0.06 + rnd() * 0.1})`;
    g.beginPath(); g.arc(x, y, 2 + rnd() * 6, 0, 7); g.fill();
  }
  for (let i = 0; i < 25; i++) { // few brown flecks low
    g.fillStyle = `rgba(110,70,40,${0.15 + rnd() * 0.2})`;
    g.beginPath(); g.arc(rnd() * 512, 246 + rnd() * 10, 1 + rnd() * 3, 0, 7); g.fill();
  }
  // scratches and grime streaks
  g.strokeStyle = "rgba(50,50,50,0.25)";
  for (let i = 0; i < 25; i++) { const x = rnd() * 512, y = rnd() * 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 60, y + (rnd() - .5) * 20); g.stroke(); }
  // inside (bottom half): darker, grimy
  const ig = g.createLinearGradient(0, 256, 0, 512);
  ig.addColorStop(0, "#6a6e70"); ig.addColorStop(1, "#3c3b37");
  g.fillStyle = ig; g.fillRect(0, 256, 512, 256);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = `rgba(${30 + rnd() * 40},${28 + rnd() * 30},${22 + rnd() * 20},${0.08 + rnd() * 0.12})`;
    g.beginPath(); g.arc(rnd() * 512, 256 + rnd() * 256, 2 + rnd() * 8, 0, 7); g.fill();
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(150,95,50,${0.05 + rnd() * 0.1})`;
    g.beginPath(); g.arc(rnd() * 512, 440 + rnd() * 70, 2 + rnd() * 6, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

export default function make() {
  const N = 12;
  // outer profile [r, y]
  const outer = [[0.098, 0], [0.111, 0.008], [0.108, 0.021], [0.126, 0.125], [0.140, 0.232], [0.147, 0.241], [0.143, 0.250], [0.135, 0.247]];
  const inner = [[0.131, 0.236], [0.100, 0.024]];
  const pos = [], uv = [], idx = [];
  const rings = [];
  const addRing = (r, y, v, ang0 = 0) => {
    const start = pos.length / 3;
    for (let k = 0; k <= N; k++) {
      const a = (k % N) / N * Math.PI * 2;
      let rr = r;
      // dents: pushed in on the +X side mid-body and near the foot on -Z
      if (y > 0.1 && y < 0.2) { rr -= 0.012 * Math.max(0, Math.cos(a - 0.4) * 1 - 0.55) * 2.2; }
      if (y > 0.015 && y < 0.1) { rr -= 0.008 * Math.max(0, Math.cos(a + 2.2) - 0.5) * 2; }
      pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
      uv.push(k / N, v);
    }
    rings.push(start);
    return start;
  };
  const vOut = y => 0.5 + 0.5 * (y / 0.25);
  const list = [];
  outer.forEach(([r, y]) => list.push(addRing(r, y, vOut(y))));
  // dent ring in the middle of the wall got its own vertices already (r=0.126,y=0.125)
  inner.forEach(([r, y]) => list.push(addRing(r, y, 0.5 * (y / 0.25))));
  const bands = (a, b) => {
    for (let k = 0; k < N; k++) {
      const p = a + k, q = b + k;
      idx.push(p, q, p + 1, p + 1, q, q + 1);
    }
  };
  for (let i = 0; i < list.length - 1; i++) bands(list[i], list[i + 1]);
  // floor
  const c = pos.length / 3; pos.push(0, 0.024, 0); uv.push(0.5, 0.05);
  const last = list[list.length - 1];
  for (let k = 0; k < N; k++) idx.push(last + k, c, last + k + 1);
  // flip winding if needed is handled by DoubleSide-free check below
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(), metalness: 0.55, roughness: 0.55, side: THREE.DoubleSide }));

  const g = new THREE.Group();
  g.add(body);

  const dark = new THREE.MeshStandardMaterial({ color: 0x6f7376, metalness: 0.7, roughness: 0.5, side: THREE.DoubleSide });
  // ears: small boxes riveted under the rim
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.026), dark);
    ear.position.set(sx * 0.15, 0.22, 0);
    g.add(ear);
  }
  // handle: wire arc lying down on the +Z side, drawn as a flat ribbon
  const pts = 9, w = 0.0075;
  const hp = [], hi = [];
  const R = 0.152, cy = 0.222;
  const u = new THREE.Vector3(0, -0.34, 0.94); // outward and down
  for (let i = 0; i <= pts - 1; i++) {
    const a = Math.PI * i / (pts - 1);
    const x = Math.cos(a) * R;
    const p = new THREE.Vector3(x, cy, 0).addScaledVector(u, Math.sin(a) * R * 1.12);
    // ribbon thickness across the plane normal
    const n = new THREE.Vector3(0, 0.94, 0.34).multiplyScalar(w);
    hp.push(p.x + n.x, p.y + n.y, p.z + n.z, p.x - n.x, p.y - n.y, p.z - n.z);
    if (i < pts - 1) { const b = i * 2; hi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute("position", new THREE.Float32BufferAttribute(hp, 3));
  hg.setIndex(hi); hg.computeVertexNormals();
  g.add(new THREE.Mesh(hg, dark));
  return g;
}
