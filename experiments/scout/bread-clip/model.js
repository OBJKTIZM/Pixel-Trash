import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bread clip: a flat plastic keyhole tag, lying on the ground. ~49 x 30 x 2.4 mm.
export default function make() {
  const W = 0.049, D = 0.031, T = 0.0024;

  // Outline in shape space (x, y); shape +y becomes -z after the rotation, so the slot (y<0) opens to +z (front).
  const pts = [
    [-0.0245, -0.0100], [-0.0195, -0.0155],            // front-left chamfer
    [-0.0055, -0.0155], [-0.0022, -0.0075], [-0.0022, -0.0040], // slot: wide mouth funnels to a narrow neck
    [-0.0052, -0.0010], [-0.0036,  0.0034], [0.0, 0.0050], [0.0036, 0.0034], [0.0052, -0.0010], // round hole end
    [ 0.0022, -0.0040], [0.0022, -0.0075], [0.0055, -0.0155],
    [ 0.0195, -0.0155], [0.0245, -0.0100],             // front-right chamfer
    [ 0.0245,  0.0090], [0.0190,  0.0155],             // right side, back right
    [-0.0060,  0.0155], [-0.0150,  0.0115], [-0.0245,  0.0060], // back left: a corner snapped off
  ];
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 1, steps: 1 });
  g.rotateX(-Math.PI / 2); // extrusion now points up (+Y), y -> -z
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, 0.5 - p.getZ(i) / D);
  g.computeVertexNormals();

  // raised grip ridge behind the hole
  const r = new THREE.BoxGeometry(0.030, 0.0013, 0.0026).toNonIndexed();
  r.translate(0.001, T + 0.00065, -0.0100);
  const rp = r.attributes.position, ru = r.attributes.uv;
  for (let i = 0; i < rp.count; i++) ru.setXY(i, rp.getX(i) / W + 0.5, 0.5 - rp.getZ(i) / D);
  const merged = mergeGeometries([g, r]);

  // texture: faded blue plastic, dirt, scuffs, and a little embossed-looking number block
  const S = 128, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#2f6fb0"; x.fillRect(0, 0, S, S);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { // grain and fade
    const v = rnd();
    x.fillStyle = v < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,20,50,0.07)";
    x.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 4, 1 + rnd() * 2);
  }
  // pale stress whitening round the hole and neck
  const gr = x.createRadialGradient(S / 2, S * 0.5, 2, S / 2, S * 0.5, 30);
  gr.addColorStop(0, "rgba(190,215,235,0.55)"); gr.addColorStop(1, "rgba(190,215,235,0)");
  x.fillStyle = gr; x.fillRect(0, 0, S, S);
  // raised ribs along the back half (grip)
  for (let i = 0; i < 0; i++) {
    x.fillStyle = "rgba(10,40,90,0.45)"; x.fillRect(14 + i * 17, 6, 2, 22);
    x.fillStyle = "rgba(160,200,240,0.4)"; x.fillRect(16 + i * 17, 6, 1, 22);
  }
  // scuffs and white scratches
  x.strokeStyle = "rgba(230,235,240,0.65)"; x.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const a = rnd() * S, b = rnd() * S;
    x.beginPath(); x.moveTo(a, b); x.lineTo(a + (rnd() - 0.5) * 22, b + (rnd() - 0.5) * 10); x.stroke();
  }
  // grime in the edges and a brown smear
  for (let i = 0; i < 40; i++) {
    x.fillStyle = `rgba(${60 + rnd() * 30},${45 + rnd() * 20},25,${0.1 + rnd() * 0.15})`;
    const e = rnd() < 0.5 ? rnd() * 14 : S - rnd() * 14;
    x.beginPath(); x.arc(rnd() < 0.5 ? e : rnd() * S, rnd() < 0.5 ? rnd() * S : e, 3 + rnd() * 8, 0, 6.3); x.fill();
  }
  x.fillStyle = "rgba(70,50,30,0.3)"; x.beginPath(); x.ellipse(98, 92, 22, 11, 0.3, 0, 6.3); x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0 });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = "bread-clip";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
