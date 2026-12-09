import * as THREE from "three";

// Mascara tube, lying along X, cap on, found as junk. Metres.
// Total 125 mm long, about 15 mm across.

const SIDES = 12;
const X0 = -0.0625, LEN = 0.125;          // length span
const MM = 0.001;

// Profile in mm: [x, radius]. Axis to axis, left (base) to right (cap tip).
const PROFILE = [
  [-62.5, 0],
  [-61.4, 5.2],   // rounded base
  [-58.8, 7.2],
  [-16, 7.2],     // body
  [-12, 6.4],     // shoulder
  [-11.4, 7.8],   // collar flare
  [-6, 7.8],      // silver collar
  [-6, 7.6],      // step to cap
  [52, 7.6],      // cap grip
  [52.4, 7.1],    // groove
  [61.4, 7.1],    // end piece
  [62.5, 5.6],    // chamfer
  [62.5, 0],      // flat tip
];

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  // Work in millimetres: 125 mm along, 48 mm around, so print keeps real proportions.
  g.scale(S / 125, S / 48);
  const X = (x) => x + 62.5;               // model x (mm) -> texture mm
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  g.fillStyle = "#17161a"; g.fillRect(0, 0, 125, 48);

  // body: faded plum plastic
  g.fillStyle = "#6b2548"; g.fillRect(X(-61), 0, 45.5, 48);
  g.fillStyle = "#7d3057"; g.fillRect(X(-61), 10, 45.5, 4); // light sheen band
  // base end and shoulder/neck: black
  g.fillStyle = "#1c1b1f"; g.fillRect(X(-62.5), 0, 2, 48);
  g.fillRect(X(-16), 0, 5, 48);
  // silver collar
  g.fillStyle = "#aeb2b6"; g.fillRect(X(-11.4), 0, 5.4, 48);
  g.fillStyle = "#8d9196"; g.fillRect(X(-11.4), 0, 0.8, 48); g.fillRect(X(-7), 0, 1, 48);
  // cap: glossy black
  g.fillStyle = "#1a191d"; g.fillRect(X(-6), 0, 58.4, 48);
  g.fillStyle = "#2a292f"; g.fillRect(X(-6), 14, 58.4, 3); // highlight band
  // end piece: dark grey
  g.fillStyle = "#26252a"; g.fillRect(X(52.4), 0, 10.1, 48);
  g.fillStyle = "#3a393f"; g.fillRect(X(52.4), 0, 0.6, 48);

  // print: front at v=0.5 -> y centre 24; also a small block on the back (edges)
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#e6c98a";
  g.font = "bold 6px sans-serif";
  g.fillText("NOIRELLE", X(-37.5), 20.5);
  g.fillStyle = "#f0e6dc";
  g.font = "2.4px sans-serif";
  g.fillText("LASH & CURL  -  BLACK 01", X(-37.5), 26.5);
  g.font = "2px sans-serif";
  g.fillText("WATERPROOF  7 ml", X(-37.5), 29.8);
  g.fillStyle = "#e6c98a"; g.fillRect(X(-55), 16.4, 35, 0.4); g.fillRect(X(-55), 32, 35, 0.4);
  // cap print: gold word along the cap, plus a thin ring line
  g.fillStyle = "#d8b66e";
  g.font = "bold 4px sans-serif";
  g.fillText("VOLUME  XL", X(22), 24);
  g.fillRect(X(-3), 0, 0.5, 48); g.fillRect(X(48), 0, 0.5, 48);
  // back: barcode block and batch code
  g.fillStyle = "#f0e6dc";
  for (let i = 0; i < 18; i++) g.fillRect(X(-48) + i * 1.3, -4 + 48 - 4, 0.5 + (i % 3) * 0.3, 8);
  for (let i = 0; i < 18; i++) g.fillRect(X(-48) + i * 1.3, 0, 0.5 + (i % 3) * 0.3, 4);
  g.font = "2px sans-serif"; g.fillText("L2214 03/27", X(-25), 46);

  // wear: print rubbed off where it was held, soft patches and fine strokes (no blocks)
  const patch = (cx, cy, rx, ry, col, alpha) => {
    g.save(); g.translate(cx, cy); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, col); gr.addColorStop(0.6, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = alpha; g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore(); g.globalAlpha = 1;
  };
  const strokes = (x0, x1, y0, y1, col, n, len) => {
    g.strokeStyle = col; g.lineWidth = 0.35;
    for (let i = 0; i < n; i++) {
      g.globalAlpha = 0.2 + rnd() * 0.4;
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.3) * len, y + (rnd() - 0.5) * 1.5); g.stroke();
    }
    g.globalAlpha = 1;
  };
  // cap grip: gold print rubbed down to dull grey plastic
  patch(X(24), 24, 22, 15, "#4d4b54", 0.85);
  patch(X(24), 24, 14, 9, "#5c5a64", 0.6);
  strokes(X(-2), X(46), 6, 42, "#5d5b66", 70, 6);
  // body: a light rubbed patch where the fingers sit, off to the print's lower edge
  patch(X(-26), 33, 9, 7, "#8a6075", 0.7);
  patch(X(-48), 12, 6, 5, "#8a6075", 0.5);
  strokes(X(-58), X(-18), 4, 44, "#4a1a33", 30, 5);
  // thin scratches, dirt on the collar
  g.strokeStyle = "#8c8a92"; g.lineWidth = 0.18;
  for (let i = 0; i < 60; i++) {
    const x = X(-5) + rnd() * 55, y = rnd() * 48;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1 + rnd() * 4, y + (rnd() - 0.5) * 1.2); g.stroke();
  }
  strokes(X(-11), X(-6), 0, 48, "#5b5e63", 14, 2);
  
  // grime overall
  patch(X(-45), 40, 12, 6, "#2c2420", 0.25); patch(X(40), 8, 12, 6, "#2c2420", 0.3);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeLathe() {
  const pos = [], nor = [], uv = [], idx = [];
  const ph = Math.PI / SIDES; // half step: a flat face lies on the ground
  for (let s = 0; s < PROFILE.length - 1; s++) {
    const [xa, ra] = PROFILE[s], [xb, rb] = PROFILE[s + 1];
    const dx = xb - xa, dr = rb - ra, L = Math.hypot(dx, dr);
    const nx = -dr / L, nr = dx / L; // outward normal in (x, r)
    const base = pos.length / 3;
    for (let k = 0; k < 2; k++) {
      const x = k ? xb : xa, r = k ? rb : ra;
      for (let j = 0; j <= SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2 + ph;
        // a = pi is the front (+Z); increasing a goes up the print
        const sy = -Math.sin(a), sz = -Math.cos(a);
        pos.push(x * MM, r * sy * MM, r * sz * MM);
        nor.push(nx, nr * sy, nr * sz);
        uv.push((x + 62.5) / 125, j / SIDES);
      }
    }
    const row = SIDES + 1;
    const tri = (p, q, w) => {
      // keep winding so the face normal agrees with the analytic normal
      const P = [p, q, w].map((i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
      const n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0]));
      const an = new THREE.Vector3(nor[p * 3], nor[p * 3 + 1], nor[p * 3 + 2]);
      if (n.lengthSq() < 1e-18) return;
      if (n.dot(an) < 0) idx.push(p, w, q); else idx.push(p, q, w);
    };
    for (let j = 0; j < SIDES; j++) {
      const a0 = base + j, a1 = base + j + 1, b0 = base + row + j, b1 = base + row + j + 1;
      tri(a0, a1, b0);
      tri(a1, b1, b0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0); // rest on the ground
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.5, metalness: 0.1,
  });
  const mesh = new THREE.Mesh(makeLathe(), mat);
  mesh.name = "mascara-tube";
  group.add(mesh);
  return group;
}
