import * as THREE from "three";

// A cough syrup bottle, as found: amber plastic, a worn paper label, a sticky
// dark drip down one side, the measuring cup gone so the plain cap shows.
// Metres. Y up, origin on the ground under the middle, label faces +Z.

export default function make() {
  const SIDES = 12;

  // ---------- one 512 px texture, laid out as swatches ----------
  // label     x 0..512   y 0..226     (142 x 63 mm of label, 3.6 px per mm)
  // body      x 0..100   y 240..500   (amber plastic, 0..0.1 m of height)
  // cap       x 110..350 y 240..400   (cap, 0.0985..0.130 m of height)
  // drip      x 360..480 y 240..300
  const W = 512;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = W;
  const g = canvas.getContext("2d");
  g.fillStyle = "#6a3410";
  g.fillRect(0, 0, W, W);

  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- body swatch: amber, darker at the bottom, a dried residue line
  {
    const x0 = 0, x1 = 100, y0 = 240, y1 = 500;
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0.0, "#b5701d"); // shoulder, thin plastic, lighter
    gr.addColorStop(0.35, "#99571a");
    gr.addColorStop(0.6, "#86480f");
    gr.addColorStop(1.0, "#4a2208");
    g.fillStyle = gr;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // dried syrup left in the bottle: a crust line and a dark pool under it
    const lineY = 500 - 0.040 / 0.1 * 260; // y = 40 mm
    g.fillStyle = "rgba(40,16,4,0.75)";
    g.fillRect(x0, lineY, x1 - x0, 500 - lineY);
    g.fillStyle = "#6f3a10";
    for (let i = 0; i < 40; i++) g.fillRect(x0 + rnd() * 98, lineY - 4 + rnd() * 8, 3 + rnd() * 6, 2);
    g.fillStyle = "rgba(255,225,160,0.25)";
    g.fillRect(x0, 270, x1 - x0, 6); // a light band under the shoulder
    // scuffs
    g.strokeStyle = "rgba(235,200,150,0.35)";
    g.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const sx = rnd() * 100, sy = 250 + rnd() * 240;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (rnd() - 0.5) * 24, sy + (rnd() - 0.5) * 8);
      g.stroke();
    }
  }

  // --- cap swatch: dirty off-white, grip ribs, a split tamper band
  {
    const x0 = 110, x1 = 350, y0 = 240, y1 = 400;
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, "#c9bfa6");
    gr.addColorStop(1, "#b3a88c");
    g.fillStyle = gr;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // ribs: 24 of them, two to a face of the 12 sided cap
    g.fillStyle = "#8f8469";
    for (let k = 0; k < 24; k++) g.fillRect(x0 + k * 10, 262, 3, 108);
    // tamper band
    g.fillStyle = "#9d927a";
    g.fillRect(x0, 376, x1 - x0, 24);
    g.fillStyle = "#2b2418";
    g.fillRect(x0, 375, x1 - x0, 2);
    // dirt and the sticky brown that crept up onto the cap
    g.fillStyle = "rgba(70,40,12,0.35)";
    for (let i = 0; i < 40; i++) g.fillRect(x0 + rnd() * 238, 245 + rnd() * 150, 1 + rnd() * 3, 1 + rnd() * 3);
    const sm = g.createLinearGradient(0, 330, 0, 400);
    sm.addColorStop(0, "rgba(60,28,8,0)");
    sm.addColorStop(1, "rgba(60,28,8,0.55)");
    g.fillStyle = sm;
    g.fillRect(x0 + 120, 330, 22, 70); // where the drip leaves the cap (u = 0.55)
  }

  // --- drip swatch: dark, glossy, sticky
  {
    const gr = g.createLinearGradient(360, 240, 480, 300);
    gr.addColorStop(0, "#4a2208");
    gr.addColorStop(1, "#2a1105");
    g.fillStyle = gr;
    g.fillRect(360, 240, 120, 60);
    g.fillStyle = "#5a2f10";
    g.fillRect(370, 250, 30, 8); // a lighter, wet glint
  }

  // --- label (drawn at true proportions: 512 x 226 px = 142 x 63 mm)
  {
    const LH = 226;
    // yellowed paper
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, "#bfae86");
    gr.addColorStop(0.5, "#ddd0b0");
    gr.addColorStop(1, "#bcab84");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, LH);

    // brand band at the top
    g.fillStyle = "#2f6f6a";
    g.fillRect(0, 0, W, 52);
    g.fillStyle = "#e8dfc6";
    g.font = "bold 34px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("NORVEX", 256, 27);

    // product name
    g.fillStyle = "#1f4f4b";
    g.font = "bold 62px sans-serif";
    g.fillText("COUGH", 256, 92);
    g.font = "bold 34px sans-serif";
    g.fillText("& COLD SYRUP", 256, 136);

    // a honey drop mark either side of the flavour line
    const drop = (cx, cy) => {
      g.fillStyle = "#c98a1a";
      g.beginPath();
      g.moveTo(cx, cy - 13);
      g.quadraticCurveTo(cx + 12, cy + 2, cx, cy + 10);
      g.quadraticCurveTo(cx - 12, cy + 2, cx, cy - 13);
      g.fill();
    };
    g.fillStyle = "#6a3a10";
    g.font = "italic 24px sans-serif";
    g.fillText("Honey Lemon  200 ml", 256, 168);
    drop(150, 168);
    drop(362, 168);

    // bottom band
    g.fillStyle = "#c26a1c";
    g.fillRect(0, 190, W, 36);
    g.fillStyle = "#f0e6cc";
    g.font = "bold 19px sans-serif";
    g.fillText("ADULTS AND CHILDREN OVER 12", 256, 208);

    // small print on the sides and the back (the label wraps round)
    g.fillStyle = "#4b4638";
    g.font = "11px sans-serif";
    g.textAlign = "left";
    const lines = ["DIRECTIONS", "Adults: 10 ml every", "6 hours. Do not", "exceed 4 doses", "in 24 hours.", "Shake well."];
    lines.forEach((t, i) => {
      g.fillText(t, 12, 70 + i * 16);
      g.fillText(t, 408, 70 + i * 16);
    });
    g.strokeStyle = "#4b4638";
    g.lineWidth = 2;
    g.strokeRect(8, 60, 110, 108);
    g.strokeRect(404, 60, 100, 108);

    // wear: scuffs, stains, an edge peeled back to the amber
    g.strokeStyle = "rgba(255,250,235,0.5)";
    g.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const sx = rnd() * W, sy = rnd() * LH;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (rnd() - 0.5) * 30, sy + (rnd() - 0.5) * 10);
      g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(90,60,20,${0.08 + rnd() * 0.12})`;
      g.beginPath();
      g.arc(rnd() * W, rnd() * LH, 6 + rnd() * 22, 0, 6.3);
      g.fill();
    }
    // the sticky drip stain on the label, a darker halo round the raised drip
    // (the drip sits on the face at 15 degrees: u = (15+150)/300)
    const dx = Math.round(165 / 300 * W);
    const sg = g.createLinearGradient(0, 0, 0, LH);
    sg.addColorStop(0, "rgba(40,18,4,0.0)");
    sg.addColorStop(0.15, "rgba(40,18,4,0.55)");
    sg.addColorStop(0.7, "rgba(40,18,4,0.55)");
    sg.addColorStop(1, "rgba(40,18,4,0.0)");
    g.fillStyle = sg;
    g.fillRect(dx - 11, 0, 22, LH);
    g.fillStyle = "rgba(40,18,4,0.35)";
    g.fillRect(dx - 24, 60, 14, 120);
    // the worn bottom corner, peeled back to amber plastic
    g.fillStyle = "#8c4d12";
    g.beginPath();
    g.moveTo(0, 150);
    g.lineTo(22, 226);
    g.lineTo(0, 226);
    g.fill();
    g.beginPath();
    g.moveTo(512, 20);
    g.lineTo(512, 90);
    g.lineTo(490, 40);
    g.fill();
    // fade the label's edges to the back
    const eg = g.createLinearGradient(0, 0, W, 0);
    eg.addColorStop(0, "rgba(40,24,8,0.35)");
    eg.addColorStop(0.1, "rgba(40,24,8,0)");
    eg.addColorStop(0.9, "rgba(40,24,8,0)");
    eg.addColorStop(1, "rgba(40,24,8,0.35)");
    g.fillStyle = eg;
    g.fillRect(0, 0, W, LH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- helpers ----------
  const uvOf = (px, py) => [px / W, 1 - py / W];

  // body profile (radius, height), metres
  const BODY = [
    [0.0222, 0.0],
    [0.0266, 0.0035],
    [0.0275, 0.0085],
    [0.0275, 0.079],
    [0.0254, 0.0885],
    [0.0158, 0.0985],
  ];
  const CAP = [
    [0.0158, 0.0985],
    [0.0158, 0.103],
    [0.0172, 0.1035],
    [0.0172, 0.1265],
    [0.0152, 0.130],
  ];

  const bodyV = (y) => 1 - (500 - (y / 0.1) * 260) / W;
  const capV = (y) => 1 - (400 - ((y - 0.0985) / 0.0315) * 160) / W;

  function lathe(profile, mapFn) {
    const geo = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      SIDES
    );
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const [u, v] = mapFn(uv.getX(i), pos.getY(i));
      uv.setXY(i, u, v);
    }
    return geo;
  }

  const meshes = [];

  // ---------- amber bottle ----------
  const bodyGeo = lathe(BODY, (u, y) => [(0.5 + u * 98) / W, bodyV(y)]);
  const baseGeo = new THREE.CircleGeometry(0.0222, SIDES);
  baseGeo.rotateX(Math.PI / 2);
  {
    const uv = baseGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 50 / W, bodyV(0.001));
  }
  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.32,
    metalness: 0.0,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  const base = new THREE.Mesh(baseGeo, bodyMat);
  meshes.push(body, base);

  // ---------- cap ----------
  const capGeo = lathe(CAP, (u, y) => [(110 + u * 240) / W, capV(y)]);
  const topGeo = new THREE.CircleGeometry(0.0152, SIDES);
  topGeo.rotateX(-Math.PI / 2);
  topGeo.translate(0, 0.130, 0);
  {
    const uv = topGeo.attributes.uv;
    const [tu, tv] = uvOf(117, 248);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, tu, tv);
  }
  const capMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.7,
    metalness: 0.0,
  });
  meshes.push(new THREE.Mesh(capGeo, capMat), new THREE.Mesh(topGeo, capMat));

  // ---------- label: a wrap of 300 degrees, a gap at the back ----------
  const LY0 = 0.012, LY1 = 0.075;
  const labelGeo = new THREE.CylinderGeometry(0.0275 + 0.0004, 0.0275 + 0.0004, LY1 - LY0, 10, 1, true,
    -Math.PI * 5 / 6, Math.PI * 5 / 3);
  labelGeo.translate(0, (LY0 + LY1) / 2, 0);
  {
    const uv = labelGeo.attributes.uv;
    const LH = 226;
    for (let i = 0; i < uv.count; i++) {
      const v = uv.getY(i); // 0 bottom, 1 top
      uv.setY(i, 1 - (LH * (1 - v)) / W);
    }
  }
  const labelMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.85,
    metalness: 0.0,
  });
  meshes.push(new THREE.Mesh(labelGeo, labelMat));

  // ---------- the sticky drip: a raised strip down the face at 15 degrees ----------
  {
    const phi = Math.PI / 12; // centre of the face between two corners
    const sinP = Math.sin(phi), cosP = Math.cos(phi);
    const rAt = (y) => {
      for (let i = 0; i < BODY.length - 1; i++) {
        const [r0, y0] = BODY[i], [r1, y1] = BODY[i + 1];
        if (y >= y0 && y <= y1) return y1 === y0 ? r1 : r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
      }
      return 0.0275;
    };
    // [height, width]: it starts under the cap, runs thin, ends in a fat bead
    const rows = [
      [0.0978, 0.0050],
      [0.0885, 0.0046],
      [0.0790, 0.0036],
      [0.0600, 0.0030],
      [0.0460, 0.0080],
      [0.0405, 0.0],
    ];
    const verts = [], norms = [], uvs = [], idx = [];
    const [du, dv] = uvOf(430, 270);
    rows.forEach(([y, w], i) => {
      const rho = rAt(y) * cosP + 0.0009;
      const cx = rho * sinP, cz = rho * cosP;
      const tx = cosP, tz = -sinP;
      verts.push(cx - tx * w / 2, y, cz - tz * w / 2, cx + tx * w / 2, y, cz + tz * w / 2);
      norms.push(sinP, 0, cosP, sinP, 0, cosP);
      uvs.push(du, dv, du, dv);
      if (i > 0) {
        const a = (i - 1) * 2, b = a + 1, c = i * 2, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    });
    const dripGeo = new THREE.BufferGeometry();
    dripGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    dripGeo.setAttribute("normal", new THREE.Float32BufferAttribute(norms, 3));
    dripGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    dripGeo.setIndex(idx);
    const dripMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.15,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    meshes.push(new THREE.Mesh(dripGeo, dripMat));
  }

  const group = new THREE.Group();
  group.name = "medicine-bottle";
  meshes.forEach((m) => group.add(m));
  return group;
}
