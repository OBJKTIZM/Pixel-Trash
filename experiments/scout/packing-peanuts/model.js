import * as THREE from "three";

// One packing peanut, metres. 30 long (X), 18 wide (Z), 12 thick (Y). Lying on the ground.
export default function make() {
  const mm = 0.001;
  // texture
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#d8d0bc"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * 0.18;
    g.fillStyle = Math.random() < 0.6 ? `rgba(90,75,50,${a})` : `rgba(255,252,240,${a})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 4, 1 + Math.random() * 3);
  }
  // grime streak at the squashed end (u near 1)
  const gr = g.createLinearGradient(80, 0, 128, 0);
  gr.addColorStop(0, "rgba(70,55,35,0)"); gr.addColorStop(1, "rgba(70,55,35,0.35)");
  g.fillStyle = gr; g.fillRect(80, 0, 48, 128);
  // groove line (v = 0 is the top vertex)
  g.fillStyle = "rgba(60,48,30,0.45)";
  g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const R = 7, S = 6; // rings, sides
  const pos = [], uv = [], idx = [];
  const L = 30 * mm, amp = 6.3 * mm;
  for (let i = 0; i < R; i++) {
    const t = i / (R - 1);
    const x = (t - 0.5) * L * 0.94;
    const z = amp * Math.sin(t * Math.PI * 2) * 1.0;
    // end rings shrink for rounded ends; far end squashed flatter
    const end = Math.min(t, 1 - t);
    let s = end < 0.01 ? 0.5 : end < 0.2 ? 0.88 : 1;
    let sy = 1 - 0.3 * Math.max(0, (t - 0.6) / 0.4); // squashed toward t=1
    let sz = 1 + 0.15 * Math.max(0, (t - 0.6) / 0.4);
    const ry = 6.0 * mm * s * sy, rz = 4.0 * mm * s * sz;
    // tangent tilt of the path so the section follows the curve
    const dz = amp * Math.cos(t * Math.PI * 2) * Math.PI * 2 / (L * 0.94);
    const tilt = Math.atan(dz);
    for (let j = 0; j < S; j++) {
      const a = (j / S) * Math.PI * 2;
      let ly = Math.cos(a) * ry, lz = Math.sin(a) * rz;
      if (j === 0) ly *= 0.8; // groove along the top
      // rotate section about Y by tilt
      const px = x - Math.sin(tilt) * lz * 0.0 + 0;
      const wx = px + (-Math.sin(tilt)) * lz, wz = z + Math.cos(tilt) * lz;
      pos.push(wx, 6 * mm + ly, wz);
      uv.push(t, j / S);
    }
  }
  for (let i = 0; i < R - 1; i++)
    for (let j = 0; j < S; j++) {
      const a = i * S + j, b = i * S + (j + 1) % S, c2 = (i + 1) * S + j, d = (i + 1) * S + (j + 1) % S;
      idx.push(a, c2, b, b, c2, d);
    }
  // caps
  for (const end of [0, 1]) {
    const i = end ? R - 1 : 0;
    const t = end ? 1 : 0;
    const cx = (t - 0.5) * L * 0.94 + (end ? 1 : -1) * 1.5 * mm;
    const cz = amp * Math.sin(t * Math.PI * 2);
    const ci = pos.length / 3;
    pos.push(cx, end ? 5.2 * mm : 6 * mm, cz); uv.push(t, 0.5);
    for (let j = 0; j < S; j++) {
      const a = i * S + j, b = i * S + (j + 1) % S;
      if (end) idx.push(a, ci, b); else idx.push(a, b, ci);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, flatShading: false });
  const mesh = new THREE.Mesh(geo, mat);
  const grp = new THREE.Group();
  grp.add(mesh);
  // sit on the ground
  const box = new THREE.Box3().setFromObject(grp);
  grp.position.y -= box.min.y;
  return grp;
}
