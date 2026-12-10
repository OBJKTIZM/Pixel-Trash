import * as THREE from "three";

// Makeup brush lying on the ground, axis along X, tip toward +X, front +Z.
export default function make() {
  const N = 8;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // canvas y for a given x per region (canvas y grows toward tip)
  const regionY = {
    h: (x) => 8 + ((x + 0.085) / 0.115) * 240,
    f: (x) => 264 + ((x - 0.016) / 0.034) * 112,
    b: (x) => 392 + ((x - 0.046) / 0.041) * 112,
  };

  // sections: [region, [x, r] rings]
  const handle = ["h", [[-0.083, 0.0034], [-0.078, 0.0052], [-0.055, 0.0063], [-0.025, 0.0056], [0.000, 0.0041], [0.020, 0.0045], [0.030, 0.0047]]];
  const ferrule = ["f", [[0.016, 0.0063], [0.021, 0.0056], [0.034, 0.0054], [0.044, 0.0062], [0.050, 0.0064]]];
  const bristle = ["b", [[0.046, 0.0055], [0.053, 0.0080], [0.063, 0.0118], [0.074, 0.0108], [0.082, 0.0068], [0.087, 0.0030]]];

  // axis centre line: slight tilt so both ends rest, bristles droop and bend
  const axisY = (x) => 0.0063 + (x + 0.055) * 0.0405;
  const axisZ = (x) => (x > 0.05 ? (x - 0.05) * 0.14 : 0) + (x > 0.016 ? (x - 0.016) * 0.03 : 0);

  const pos = [], uv = [], idx = [];
  const addRing = (region, x, r, kind, ringIdx) => {
    const start = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const k = i % N;
      const a = (k / N) * Math.PI * 2;
      let rr = r;
      if (kind === "b") {
        // clumpy, uneven bristles
        const clump = [1.0, 0.86, 1.08, 0.82, 1.0, 0.9, 1.1, 0.8][k];
        const t = ringIdx > 1 ? 1 : 0.4;
        rr = r * (1 + (clump - 1) * (0.5 + ringIdx * 0.25) * t);
        if (ringIdx === 5) rr *= 0.7 + 0.6 * ((k * 37) % 5) / 4;
      }
      if (kind === "f" && ringIdx === 2) rr *= [1, 0.93, 1, 1.0, 0.96, 1, 1, 0.99][k]; // dent
      let y = axisY(x) + rr * Math.cos(a);
      let z = axisZ(x) + rr * Math.sin(a) * (kind === "b" ? 1.1 : 1);
      if (kind === "b" && ringIdx === 5) { y -= 0.0015; z += 0.003; }
      pos.push(x, y, z);
      const u = i / N;
      // a = 0 up => u=0.5 up; seam at underside
      uv.push(((u + 0.5) % 1) === 0 && i === N ? 1 : (u + 0.5) % 1 || (i === N ? 1 : 0), 1 - regionY[region](x) / 512);
    }
    return start;
  };
  // fix u: ring vertex i has u = (i/N), shifted so seam is at bottom
  const addSection = ([region, rings]) => {
    const starts = rings.map(([x, r], j) => addRing(region, x, r, region, j));
    // u assignment: use plain i/N, text placement accounts for it
    for (let j = 0; j < rings.length; j++) {
      for (let i = 0; i <= N; i++) uv[(starts[j] + i) * 2] = 0.5 + i / N;
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < N; i++) {
        const a = starts[j] + i, b = starts[j] + i + 1, c = starts[j + 1] + i, d = starts[j + 1] + i + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    return starts;
  };
  const cap = (starts, ringIdx, x, r, region, flip) => {
    const c = pos.length / 3;
    let cy = axisY(x), cz = axisZ(x);
    if (region === "b") { cy -= 0.0015; cz += 0.0030; x += 0.0015; }
    pos.push(x, cy, cz);
    uv.push(0.5, 1 - regionY[region](x) / 512);
    const s = starts[ringIdx];
    for (let i = 0; i < N; i++) {
      if (flip) idx.push(c, s + i + 1, s + i); else idx.push(c, s + i, s + i + 1);
    }
  };

  const hs = addSection(handle);
  cap(hs, 0, -0.085, 0.003, "h", false);
  addSection(ferrule);
  const bs = addSection(bristle);
  cap(bs, 5, 0.088, 0.002, "b", true);

  // stray bristles: tiny 3-sided spikes at the tuft
  const strays = [
    [0.068, 0.008, 0.002, 0.012, 0.8, 0.5],
    [0.074, -0.001, 0.007, 0.010, 0.4, 1.0],
    [0.060, 0.006, -0.007, 0.009, 0.5, -1.0],
  ];
  for (const [x, dy, dz, len, ay, az] of strays) {
    const c = pos.length / 3;
    const bx = x, by = axisY(x) + dy, bz = axisZ(x) + dz;
    const dir = new THREE.Vector3(0.6, ay, az).normalize();
    const p = new THREE.Vector3(bx, by, bz);
    const tip = p.clone().addScaledVector(dir, len);
    const tx = 0.01, ty = 0.0003;
    for (let k = 0; k < 3; k++) {
      const aa = (k / 3) * Math.PI * 2;
      pos.push(p.x, p.y + ty * Math.cos(aa), p.z + ty * Math.sin(aa));
      uv.push(0.3 + k * 0.1, 1 - 470 / 512);
    }
    pos.push(tip.x, tip.y, tip.z);
    uv.push(0.4, 1 - 500 / 512);
    idx.push(c, c + 1, c + 3, c + 1, c + 2, c + 3, c + 2, c, c + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // weld normals across the texture seam
  {
    const n = geo.attributes.normal, p = geo.attributes.position;
    const m = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(6)).join();
      (m.get(key) || m.set(key, []).get(key)).push(i);
    }
    for (const list of m.values()) {
      if (list.length < 2) continue;
      const s = new THREE.Vector3();
      list.forEach((i) => s.add(new THREE.Vector3().fromBufferAttribute(n, i)));
      s.normalize();
      list.forEach((i) => n.setXYZ(i, s.x, s.y, s.z));
    }
  }
  geo.computeBoundingBox();
  // rest on the ground and centre in X
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, 0);

  // ---------- texture ----------
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  let s2 = 11;
  const r2 = () => ((s2 = (s2 * 16807) % 2147483647) / 2147483647);

  // handle: dusty rose lacquer, worn
  g.fillStyle = "#5e2f3b"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 500; i++) { // lacquer mottling
    g.fillStyle = `rgba(${50 + r2() * 50},${25 + r2() * 20},${35 + r2() * 25},0.25)`;
    g.fillRect(r2() * 512, r2() * 256, 6 + r2() * 40, 3 + r2() * 20);
  }
  // wear: bare wood patches
  for (let i = 0; i < 34; i++) {
    const x = r2() * 512, y = 4 + r2() * 244, w = 3 + r2() * 10, h = 8 + r2() * 22;
    g.fillStyle = r2() > 0.5 ? "#6b5640" : "#3a2c22";
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y + h * 0.3); g.lineTo(x + w * 0.5, y + h); g.lineTo(x - w * 0.6, y + h * 0.6); g.closePath(); g.fill();
  }
  // heavy wear toward the grip end
  for (let i = 0; i < 12; i++) {
    g.fillStyle = "#6b5640"; g.fillRect(r2() * 512, 8 + r2() * 70, 10 + r2() * 30, 3 + r2() * 10);
  }
  // printed name running along the length, near front-up
  g.save();
  g.translate(0.64 * 512, 128); g.rotate(Math.PI / 2); g.scale(1, -1);
  g.font = "bold 26px sans-serif"; g.textAlign = "center";
  g.fillStyle = "#b9a56e"; g.fillText("VELOURA  No.7", 0, 9);
  g.restore();
  // erase part of the print (wear)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(75,38,48,0.85)`;
    g.fillRect(0.64 * 512 - 14 + r2() * 28, 40 + r2() * 190, 2 + r2() * 8, 2 + r2() * 5);
  }
  // scratches
  g.strokeStyle = "rgba(30,15,20,0.5)"; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = r2() * 512, y = r2() * 250; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r2() - 0.5) * 6, y + r2() * 30); g.stroke(); }
  // grime band near the ferrule + end
  let gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(40,28,22,0.45)"); gr.addColorStop(0.12, "rgba(40,28,22,0)");
  gr.addColorStop(0.85, "rgba(40,28,22,0)"); gr.addColorStop(1, "rgba(50,35,20,0.6)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  // gold ring stripe near ferrule end of handle
  g.fillStyle = "#7d6d3e"; g.fillRect(0, 214, 512, 8);

  // ferrule: tarnished tin
  g.fillStyle = "#585b59"; g.fillRect(0, 256, 512, 128);
  for (let i = 0; i < 6; i++) { // crimp lines
    g.fillStyle = "rgba(40,40,40,0.35)"; g.fillRect(0, 290 + i * 8, 512, 2);
  }
  for (let i = 0; i < 45; i++) { // rust blooms
    g.fillStyle = `rgba(${85 + r2() * 30},${40 + r2() * 20},22,${0.35 + r2() * 0.4})`;
    g.beginPath(); g.ellipse(r2() * 512, 262 + r2() * 112, 6 + r2() * 28, 3 + r2() * 14, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${r2() * 0.12})`; g.fillRect(r2() * 512, 258 + r2() * 124, 1 + r2() * 8, 1); }
  g.fillStyle = "rgba(25,20,15,0.4)"; g.fillRect(0, 368, 512, 16); // dirt line at bristle joint
  g.fillStyle = "rgba(150,130,90,0.6)"; g.fillRect(0, 256, 512, 5); // glue ooze at handle joint

  // bristles: streaky fibres, powder-stained, matted
  for (let x = 0; x < 512; x += 1) {
    const base = 40 + r2() * 45;
    g.fillStyle = `rgb(${base + 30},${base + 16},${base + 4})`;
    g.fillRect(x, 384, 1, 128);
  }
  for (let i = 0; i < 90; i++) { // clump streaks
    g.fillStyle = `rgba(${30 + r2() * 30},${24 + r2() * 20},${18},0.5)`;
    g.fillRect(r2() * 512, 384 + r2() * 40, 2 + r2() * 6, 40 + r2() * 90);
  }
  gr = g.createLinearGradient(0, 384, 0, 512);
  gr.addColorStop(0, "rgba(30,24,18,0.55)"); gr.addColorStop(0.45, "rgba(30,24,18,0)");
  gr.addColorStop(0.7, "rgba(150,95,100,0.35)"); gr.addColorStop(1, "rgba(90,60,55,0.6)");
  g.fillStyle = gr; g.fillRect(0, 384, 512, 128);
  for (let i = 0; i < 40; i++) { // dried makeup crust
    g.fillStyle = `rgba(${150 + r2() * 40},${105 + r2() * 30},${105 + r2() * 30},0.4)`;
    g.beginPath(); g.ellipse(r2() * 512, 440 + r2() * 70, 6 + r2() * 20, 4 + r2() * 12, 0, 0, 7); g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.1, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  group.rotation.y = -0.35;
  group.name = "makeup brush";
  return group;
}
