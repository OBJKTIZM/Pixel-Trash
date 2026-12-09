import * as THREE from "three";

// Sitting, worn teddy bear: ~0.42 m tall. One ear torn, one eye gone, mended belly patch.
export default function make() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Atlas: top half = fur, bottom quarters = muzzle/pad cloth, plastic, patch cloth, stuffing
  g.fillStyle = "#8a6038"; g.fillRect(0, 0, S, S / 2);
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * S, y = rnd() * S / 2, l = 5 + rnd() * 9, a = rnd() * 6.28;
    const t = rnd();
    g.strokeStyle = t < 0.4 ? "rgba(60,36,18,0.35)" : t < 0.8 ? "rgba(170,125,78,0.35)" : "rgba(210,175,125,0.25)";
    g.lineWidth = 1 + rnd();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // grime and stains
  for (let i = 0; i < 40; i++) {
    const x = rnd() * S, y = rnd() * S / 2, r = 15 + rnd() * 45;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.7;
    gr.addColorStop(0, dark ? "rgba(35,28,20,0.4)" : "rgba(120,90,50,0.3)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // cloth cells
  const cell = (x, c1, c2) => {
    g.fillStyle = c1; g.fillRect(x, S / 2, S / 4, S / 2);
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = c2; g.globalAlpha = 0.25;
      g.fillRect(x + rnd() * S / 4, S / 2 + rnd() * S / 2, 2, 2);
    }
    g.globalAlpha = 1;
  };
  cell(0, "#c9a574", "#6b5232");          // muzzle / paw pads, dingy tan
  cell(S / 4, "#1b1512", "#4a3f38");      // nose and eye plastic
  cell(S / 2, "#5d7a86", "#2e4048");      // faded blue patch cloth
  cell(3 * S / 4, "#d8d0bc", "#8f8670");  // stuffing
  // patch stitching
  g.strokeStyle = "#e8dcc0"; g.lineWidth = 3; g.setLineDash([10, 8]);
  g.strokeRect(S / 2 + 10, S / 2 + 10, S / 4 - 20, S / 2 - 20);
  g.setLineDash([]);
  // dark grime on cloth cells
  for (let i = 0; i < 10; i++) {
    const x = rnd() * S / 2, y = S / 2 + rnd() * S / 2;
    g.fillStyle = "rgba(30,20,10,0.25)"; g.beginPath(); g.arc(x, y, 10 + rnd() * 25, 0, 6.28); g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });

  const regions = {
    fur: [0.03, 0.53, 0.97, 0.97],
    cloth: [0.03, 0.03, 0.22, 0.47],
    dark: [0.28, 0.03, 0.47, 0.47],
    patch: [0.53, 0.03, 0.72, 0.47],
    stuff: [0.78, 0.03, 0.97, 0.47],
  };
  const noise = (x, y, z, s) =>
    Math.sin(x * 23 + s) * Math.sin(y * 19 + s * 2) * Math.sin(z * 21 + s * 3);

  const root = new THREE.Group();
  root.name = "teddy bear";

  function blob(name, [rx, ry, rz], [px, py, pz], opts = {}) {
    const { w = 12, h = 8, region = "fur", rot = [0, 0, 0], lump = 0.06, seedN = 1 } = opts;
    const geo = new THREE.SphereGeometry(1, w, h);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    const r = regions[region];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + lump * noise(x, y, z, seedN);
      p.setXYZ(i, x * rx * k, y * ry * k, z * rz * k);
      uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1]));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.set(px, py, pz);
    m.rotation.set(...rot);
    root.add(m);
    return m;
  }

  // Body: pear shape, slumped
  blob("body", [0.135, 0.15, 0.115], [0, 0.15, -0.005], { w: 12, h: 8, rot: [0.08, 0, 0], seedN: 1 });
  blob("belly", [0.1, 0.11, 0.06], [0, 0.15, 0.065], { w: 8, h: 5, lump: 0.03, seedN: 2 });
  // Head, tilted a little to the side
  const head = blob("head", [0.115, 0.1, 0.105], [0.006, 0.375, 0.01], { w: 14, h: 9, rot: [0.1, 0, 0.08], seedN: 3 });
  blob("muzzle", [0.052, 0.042, 0.045], [0.006, 0.352, 0.098], { w: 8, h: 5, region: "cloth", lump: 0.04, seedN: 4 });
  blob("nose", [0.02, 0.014, 0.014], [0.006, 0.372, 0.138], { w: 6, h: 4, region: "dark", lump: 0.02, seedN: 5 });
  // Eyes: left one gone, only a worn hole with a bit of stuffing; right is a button eye
  blob("eye right", [0.014, 0.014, 0.01], [-0.043, 0.395, 0.1], { w: 6, h: 4, region: "dark", lump: 0, seedN: 6 });
  blob("eye hole", [0.016, 0.014, 0.008], [0.052, 0.396, 0.096], { w: 6, h: 3, region: "dark", lump: 0, seedN: 6 });
  blob("eye stuffing", [0.014, 0.01, 0.012], [0.056, 0.389, 0.104], { w: 6, h: 4, region: "stuff", lump: 0.2, seedN: 7 });
  // Ears: left good, right torn and flopped, with stuffing showing
  blob("ear L", [0.04, 0.04, 0.022], [-0.085, 0.455, -0.005], { w: 8, h: 5, rot: [0, 0.2, 0.3], seedN: 8 });
  blob("ear L inner", [0.026, 0.026, 0.012], [-0.085, 0.455, 0.012], { w: 6, h: 4, region: "cloth", lump: 0.02, rot: [0, 0.2, 0.3], seedN: 9 });
  blob("ear R", [0.042, 0.036, 0.022], [0.108, 0.44, -0.012], { w: 8, h: 5, rot: [0, -0.2, -0.9], seedN: 10 });
  blob("ear R stuffing", [0.02, 0.016, 0.014], [0.126, 0.424, 0.0], { w: 6, h: 4, region: "stuff", lump: 0.25, seedN: 11 });

  // Arms: left hangs by the side, right rests on the belly
  blob("arm L", [0.045, 0.1, 0.047], [-0.15, 0.2, 0.03], { w: 8, h: 6, rot: [-0.25, 0, -0.4], seedN: 12 });
  blob("paw L", [0.036, 0.03, 0.036], [-0.19, 0.112, 0.06], { w: 7, h: 4, region: "cloth", lump: 0.04, seedN: 13 });
  blob("arm R", [0.045, 0.1, 0.047], [0.15, 0.2, 0.05], { w: 8, h: 6, rot: [-0.6, 0, 0.55], seedN: 14 });
  blob("paw R", [0.036, 0.03, 0.036], [0.105, 0.16, 0.115], { w: 7, h: 4, region: "cloth", lump: 0.04, seedN: 15 });

  // Legs sit out front, soles facing forward
  for (const s of [-1, 1]) {
    blob("leg " + s, [0.062, 0.062, 0.105], [s * 0.1, 0.065, 0.12], { w: 8, h: 6, rot: [0, s * -0.18, 0], seedN: 16 + s });
    blob("sole " + s, [0.048, 0.05, 0.016], [s * 0.126, 0.07, 0.222], { w: 8, h: 4, region: "cloth", lump: 0.03, rot: [0, s * -0.18, 0], seedN: 20 + s });
  }

  // Mended belly patch, slightly proud of the belly
  blob("patch", [0.04, 0.036, 0.01], [-0.045, 0.19, 0.118], { w: 8, h: 3, region: "patch", lump: 0, rot: [0, -0.35, 0.2], seedN: 30 });
  // Stub tail
  blob("tail", [0.03, 0.03, 0.03], [0, 0.075, -0.1], { w: 6, h: 4, lump: 0.05, seedN: 31 });

  return root;
}
