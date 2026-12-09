import * as THREE from "three";

// Floor brush: a neck tube that flares down into one wide head, bristle strip underneath.
export default function make() {
  const N = 16;
  const sp = (c) => Math.sign(c) * Math.pow(Math.abs(c), 0.5); // exponent helper
  // rings: y, half-width, half-depth, centre z, squareness (2 = ellipse, higher = boxier)
  const rings = [
    [0.130, 0.0155, 0.0155, -0.0235, 2],
    [0.122, 0.0200, 0.0190, -0.0230, 2],
    [0.115, 0.0170, 0.0165, -0.0225, 2],
    [0.088, 0.0185, 0.0175, -0.0170, 2.2],
    [0.058, 0.055, 0.026, -0.004, 2.8],
    [0.038, 0.132, 0.034, 0.004, 3.6],
    [0.020, 0.140, 0.036, 0.004, 4.2],
  ];
  const pos = [], uv = [], idx = [];
  const ring = (y, a, b, cz, n, v, sc = 1) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      const e = 2 / n;
      pos.push(a * sc * Math.sign(c) * Math.pow(Math.abs(c), e), y, cz + b * sc * Math.sign(s) * Math.pow(Math.abs(s), e));
      uv.push(i / N, v);
    }
    return base;
  };
  const band = (r0, r1) => {
    for (let i = 0; i < N; i++) {
      const a = r0 + i, b = r0 + i + 1, c = r1 + i, d = r1 + i + 1;
      idx.push(a, b, c, b, d, c);
    }
  };
  // body loft, v from 1 (top) to 0.55 (head bottom)
  const rb = rings.map((r, k) => ring(r[0], r[1], r[2], r[3], r[4], 1 - 0.45 * (k / (rings.length - 1))));
  for (let k = 0; k < rb.length - 1; k++) band(rb[k], rb[k + 1]);
  // top cap (neck mouth, open socket: dark inside)
  const topC = pos.length / 3; pos.push(0, 0.13, -0.0235); uv.push(0.5, 0.98);
  for (let i = 0; i < N; i++) idx.push(topC, rb[0] + i + 1, rb[0] + i);
  // underside lip, then bristle strip
  const lip = ring(0.020, 0.140, 0.036, 0.004, 4.2, 0.55, 0.9);
  band(rb[rb.length - 1], lip);
  const bs0 = ring(0.020, 0.140, 0.036, 0.004, 4.2, 0.5, 0.9);
  const bs1 = ring(0.0, 0.139, 0.0355, 0.004, 4.2, 0.1, 0.92);
  band(bs0, bs1);
  const botC = pos.length / 3; pos.push(0, 0.0, 0.004); uv.push(0.5, 0.05);
  for (let i = 0; i < N; i++) idx.push(botC, bs1 + i, bs1 + i + 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();

  // texture 512
  const cv = document.createElement("canvas"); cv.width = cv.height = 512;
  const x = cv.getContext("2d");
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // top half: aged cream plastic (v 0.5..1 -> y 0..256)
  x.fillStyle = "#c9bf9f"; x.fillRect(0, 0, 512, 280);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = `rgba(${90 + rnd() * 60},${80 + rnd() * 50},${55 + rnd() * 40},${0.04 + rnd() * 0.06})`;
    x.fillRect(rnd() * 512, rnd() * 256, 2 + rnd() * 14, 1 + rnd() * 6);
  }
  // darker grime toward head bottom and neck socket
  let gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(60,55,45,0)"); gr.addColorStop(0.6, "rgba(60,55,45,0)"); gr.addColorStop(1, "rgba(50,45,38,0.45)");
  x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
  // grey stripe accent across head front
  x.fillStyle = "rgba(120,126,130,0.8)"; x.fillRect(0, 196, 512, 18);
  // dull chrome-ish collar near neck base
  x.fillStyle = "rgba(150,150,145,0.7)"; x.fillRect(0, 96, 512, 14);
  // crack across the neck (v ~ 0.88 -> y ~ 60), jagged, around the front/back
  x.strokeStyle = "#2a2620"; x.lineWidth = 3; x.beginPath();
  let cx = 0, cy = 78; x.moveTo(cx, cy);
  for (let k = 0; k < 30; k++) { cx += 14 + rnd() * 10; cy = 74 + rnd() * 18; x.lineTo(cx, cy); }
  x.stroke();
  x.strokeStyle = "rgba(230,222,200,0.5)"; x.lineWidth = 1; x.beginPath(); x.moveTo(40, 64); 
  cx = 40; for (let k = 0; k < 30; k++) { cx += 18 + rnd() * 12; x.lineTo(cx, 61 + rnd() * 14); } x.stroke();
  // scuffs on head
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(70,64,55,${0.15 + rnd() * 0.25})`; x.lineWidth = 1;
    const sx = rnd() * 512, sy = 130 + rnd() * 120; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + rnd() * 30 - 5, sy + rnd() * 6 - 3); x.stroke();
  }
  // bottom half: bristles, matted grey dust (y 256..512)
  x.fillStyle = "#4a4640"; x.fillRect(0, 256, 512, 256);
  for (let i = 0; i < 2500; i++) {
    const g2 = 70 + rnd() * 90;
    x.fillStyle = `rgba(${g2},${g2 - 4},${g2 - 10},${0.25 + rnd() * 0.4})`;
    x.fillRect(rnd() * 512, 256 + rnd() * 256, 1 + rnd() * 3, 2 + rnd() * 9);
  }
  for (let i = 0; i < 120; i++) { // dust fluff clumps
    x.fillStyle = `rgba(170,165,155,${0.15 + rnd() * 0.2})`;
    x.beginPath(); x.ellipse(rnd() * 512, 256 + rnd() * 256, 6 + rnd() * 14, 3 + rnd() * 5, 0, 0, 7); x.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = true;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.05 });
  const mesh = new THREE.Mesh(g, mat);
  const grp = new THREE.Group(); grp.add(mesh); grp.name = "vacuum attachment";
  return grp;
}
