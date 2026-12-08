import * as THREE from "three";

// Bread clip, lying flat: a 23 x 21 x 1 mm blue plastic tag with a round hole and a funnel slot from the front edge.
export default function make() {
  const W = 0.024, D = 0.022, T = 0.001; // texture frame (m) and thickness
  const mm = 0.001;

  // Outline in mm, shape (x, y); shape +y becomes -z, so the slot (y<0) opens to +z (front).
  const hy = 0.8, hr = 3.5, nx = 1.1; // hole centre y, hole radius, half-width of the neck
  const pts = [
    [-11, -8.8], [-9.6, -10],                // front-left chamfer
    [-5.2, -10], [-1.6, -5.4], [-nx, -3.6],  // slot funnels in to a narrow neck
  ];
  // round hole, walked clockwise from the left of the neck, round the back, to the right of the neck
  const a0 = Math.atan2(-3.6 - hy, -nx) , a1 = Math.atan2(-3.6 - hy, nx);
  const start = a0 + Math.PI * 2, end = a1; // 248-ish deg down to -75-ish deg
  const N = 8;
  for (let i = 0; i <= N; i++) {
    const a = start + (end - start) * (i / N);
    pts.push([Math.cos(a) * hr * 1.0, hy + Math.sin(a) * hr]);
  }
  pts.push([nx, -3.6], [1.6, -5.4], [5.2, -10], // right side of the slot
    [9.6, -10], [11, -8.8],                      // front-right chamfer
    [11, 7.6], [8.4, 10.5],                      // right edge, back-right corner snapped off
    [-9.6, 10.5], [-11, 9.1]);                   // back-left chamfer
  // the arc already starts and ends on the neck circle, drop the two neck duplicates that sit inside it
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * mm, y * mm)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 1, steps: 1 });
  g.rotateX(-Math.PI / 2); // extrusion up (+Y), shape y -> -z
  const p = g.attributes.position, uv = g.attributes.uv, nrm = g.attributes.normal;
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(nrm.getY(i)) > 0.5) uv.setXY(i, p.getX(i) / W + 0.5, 0.5 - p.getZ(i) / D);
    else uv.setXY(i, 0.02, 0.02); // side walls take the plain edge colour
  }

  // texture: faded blue plastic, a thin lighter rim, whitened neck, scuffs, grime
  const S = 128, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#2c6cc0"; x.fillRect(0, 0, S, S);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) {
    x.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,15,50,0.08)";
    x.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  // pale stress whitening on the slot's neck and round the hole
  const px = (mx) => (mx / (W / mm) + 0.5) * S, py = (my) => (0.5 + my / (D / mm)) * S; // my is shape y flipped by -z, v flip by canvas
  const hx = px(0), hyp = S - (0.5 - hy / (D / mm)) * S;
  const gr = x.createRadialGradient(hx, hyp, 6, hx, hyp, 40);
  gr.addColorStop(0, "rgba(170,205,240,0.5)"); gr.addColorStop(1, "rgba(170,205,240,0)");
  x.fillStyle = gr; x.fillRect(0, 0, S, S);
  // scuffs
  x.strokeStyle = "rgba(225,235,245,0.7)"; x.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = 10 + rnd() * 108, b = 10 + rnd() * 108;
    x.beginPath(); x.moveTo(a, b); x.lineTo(a + (rnd() - 0.5) * 20, b + (rnd() - 0.5) * 10); x.stroke();
  }
  // grime blotches and a brown smear
  for (let i = 0; i < 24; i++) {
    x.fillStyle = `rgba(${60 + rnd() * 30},${45 + rnd() * 20},28,${0.08 + rnd() * 0.1})`;
    x.beginPath(); x.arc(rnd() * S, rnd() * S, 1.5 + rnd() * 3.5, 0, 6.3); x.fill();
  }
  x.fillStyle = "rgba(70,50,30,0.16)"; x.beginPath(); x.ellipse(96, 34, 12, 4, 0.4, 0, 6.3); x.fill();
  // plain edge colour in the unused corner, for the side walls
  x.fillStyle = "#1f4f95"; x.fillRect(0, S - 8, 8, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "bread-clip";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
