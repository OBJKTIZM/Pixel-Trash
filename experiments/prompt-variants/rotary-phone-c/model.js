import * as THREE from "three";

// Rotary phone, junk. Real size ~ 0.17 w x 0.22 d x 0.15 h (metres).
function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const C = S / 2;
  // base: dirty dark body colour (used by cylinder cap uv = inscribed circle)
  g.fillStyle = "#2a2220"; g.fillRect(0, 0, S, S);
  g.save(); g.translate(C, C); g.rotate(-Math.PI / 2); g.translate(-C, -C); // cap uv is turned; turn it back
  // number card
  g.fillStyle = "#cfc6a8"; g.beginPath(); g.arc(C, C, C - 4, 0, 7); g.fill();
  // finger plate (aged metal)
  g.fillStyle = "#8c887c"; g.beginPath(); g.arc(C, C, C - 14, 0, 7); g.fill();
  g.fillStyle = "#cfc6a8"; g.beginPath(); g.arc(C, C, 92, 0, 7); g.fill();
  g.strokeStyle = "#5a574f"; g.lineWidth = 5; g.beginPath(); g.arc(C, C, 92, 0, 7); g.stroke();
  // holes with numbers behind them
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 180) * (-60 - i * 27); // sweeps, gap at the finger stop
    const x = C + Math.cos(a) * 170, y = C + Math.sin(a) * 170;
    g.fillStyle = "#171210"; g.beginPath(); g.arc(x, y, 42, 0, 7); g.fill();
    g.fillStyle = "#e8e0c4"; g.fillText(String(digits[i]), x, y + 2);
  }
  // centre card, invented printing
  g.fillStyle = "#1c1816"; g.font = "bold 30px sans-serif";
  g.fillText("KLX 4410", C, C - 12);
  g.font = "22px sans-serif"; g.fillText("CALL DEPOT", C, C + 22);
  g.restore();
  // grime, rust spots, scratches
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 1 + Math.random() * 6;
    g.fillStyle = `rgba(${60 + Math.random() * 60},${30 + Math.random() * 30},20,${0.08 + Math.random() * 0.12})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(20,15,10,0.35)"; g.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    g.beginPath(); const x = Math.random() * S, y = Math.random() * S;
    g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 120, y + (Math.random() - 0.5) * 120); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const grp = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x6b1f1a, roughness: 0.55, metalness: 0.05 }); // faded red
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1513, roughness: 0.7 });
  const dialMat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.6, metalness: 0.2 });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.9 });

  // base: side profile (z, y) extruded across x
  const W = 0.17;
  const pts = [[-0.11, 0], [0.11, 0], [0.11, 0.03], [0.01, 0.08], [-0.11, 0.08]];
  const shape = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  const bg = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false });
  bg.translate(0, 0, -W / 2);
  bg.rotateY(-Math.PI / 2); // shape x(z) -> world z, extrusion -> world x
  grp.add(new THREE.Mesh(bg, body));

  // dial on the slope
  const slope = Math.atan2(0.05, 0.1); // ~26.6 deg
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.008, 12), [dark, dialMat, dark]);
  dial.position.set(0, 0.0555 + Math.cos(slope) * 0.004, 0.06 + Math.sin(slope) * 0.004);
  dial.rotation.x = slope;
  grp.add(dial);
  // finger stop
  const stop = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.016), dark);
  stop.position.set(0.045, 0.0555 - 0.03 * Math.sin(slope) , 0.06 + 0.036);
  stop.position.set(0.045, 0.043, 0.088);
  stop.rotation.x = slope;
  grp.add(stop);

  // cradle prongs
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.05), dark);
    p.position.set(s * 0.065, 0.09, -0.06);
    grp.add(p);
  }

  // handset across the cradle
  const hy = 0.1;
  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.05, 8), body);
    cup.position.set(s * 0.075, hy + 0.025, -0.06);
    grp.add(cup);
  }
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.024), body);
  handle.position.set(0, hy + 0.045, -0.06);
  grp.add(handle);

  // cord: hangs from the handset down the left side to the floor
  const cord = [
    [[-0.098, hy + 0.01, -0.06], [-0.115, 0.07, -0.06]],
    [[-0.115, 0.07, -0.06], [-0.12, 0.01, -0.04]],
    [[-0.12, 0.01, -0.04], [-0.1, 0.006, 0.07]],
  ];
  for (const [a, b] of cord) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, len, 4, 1, true), cordMat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    grp.add(m);
  }

  return grp;
}
