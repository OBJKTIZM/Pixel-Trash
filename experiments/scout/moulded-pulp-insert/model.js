import * as THREE from "three";

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function makeTexture() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d"), r = rng(7);
  g.fillStyle = "#8d8b84"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { // fibres
    const x = r() * S, y = r() * S, a = r() * 6.28, l = 3 + r() * 9;
    g.strokeStyle = r() < 0.5 ? "rgba(60,58,52,0.13)" : "rgba(210,205,190,0.10)";
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 14; i++) { // water stain blotches with dark tide edge
    const x = r() * S, y = r() * S, R = 40 + r() * 90;
    const gr = g.createRadialGradient(x, y, R * 0.3, x, y, R);
    gr.addColorStop(0, "rgba(120,100,70,0.10)"); gr.addColorStop(0.85, "rgba(110,90,60,0.07)");
    gr.addColorStop(1, "rgba(70,55,35,0.22)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.28); g.fill();
  }
  for (let i = 0; i < 700; i++) { // mildew specks
    const x = r() * S, y = r() * S;
    g.fillStyle = `rgba(${30 + r() * 30},${40 + r() * 30},${30},${0.1 + r() * 0.2})`;
    g.beginPath(); g.arc(x, y, 1 + r() * 3, 0, 6.28); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default function make() {
  const W = 0.25, D = 0.18, H = 0.07, T = 0.002;
  // profile lines: rim, then per cup: floor start, floor end, ridge
  const prof = (len, n, rim) => {
    const p = [], cw = (len - 2 * rim) / n;
    for (let i = 0; i < n; i++) {
      const a = -len / 2 + rim + i * cw;
      p.push({ v: i === 0 ? -len / 2 : a + cw * 0.07, h: 1 }, { v: a + cw * 0.3, h: 0 }, { v: a + cw * 0.7, h: 0 },
        { v: i === n - 1 ? len / 2 : a + cw * 0.93, h: 1 });
    }
    return p;
  };
  const px = prof(W, 3, 0.012), pz = prof(D, 2, 0.02);
  const nx = px.length, nz = pz.length;
  const pos = [], uv = [], idx = [];
  const hAt = (i, j) => {
    const a = px[i].h, b = pz[j].h; // 1 on ridges, 0 in cup floors
    let k = Math.max(a, b);
    if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1) k = 1;
    return 0.002 + (H - 0.002) * k;
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    pos.push(px[i].v, hAt(i, j), pz[j].v);
    uv.push((px[i].v + W / 2) / W, (pz[j].v + D / 2) / D);
  }
  const V = (i, j) => j * nx + i;
  
  const tris = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1);
    const cx = (px[i].v + px[i + 1].v) / 2, cz = (pz[j].v + pz[j + 1].v) / 2;
    const tear = cx * 0.9 + cz * 1.1 + 0.012 * Math.sin(cx * 190) ;
    if (tear > 0.19) continue;
    if (tear > 0.17) { tris.push([a, d, c]); continue; }
    // flip diagonal so cup walls fold along the right way
    if ((i + j) % 2) tris.push([a, d, b], [b, d, c]); else tris.push([a, d, c], [a, c, b]);
  }
  // fix orientation: want normal +Y. (a,d,c): d is +z, so up normal check below by flipping if needed
  const geo = new THREE.BufferGeometry();
  const flat = [];
  tris.forEach(t => flat.push(t[0], t[2], t[1]));
  // thickness strip along boundary edges
  const cnt = new Map();
  for (let k = 0; k < flat.length; k += 3) for (let e = 0; e < 3; e++) {
    const p = flat[k + e], q = flat[k + (e + 1) % 3], key = Math.min(p, q) + "_" + Math.max(p, q);
    cnt.set(key, (cnt.get(key) || 0) + 1);
  }
  const P = pos.slice(), U = uv.slice();
  for (const [key, n] of cnt) if (n === 1) {
    const [p, q] = key.split("_").map(Number), base = P.length / 3;
    for (const v of [p, q]) { P.push(pos[v * 3], pos[v * 3 + 1] - T, pos[v * 3 + 2]); U.push(uv[v * 2], uv[v * 2 + 1]); }
    flat.push(p, base, q, q, base, base + 1);
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(flat);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  const g = new THREE.Group(); g.add(mesh); g.name = "moulded pulp insert";
  return g;
}
