import * as THREE from "three";

// Ice cream tub, 17 cm across, 10 cm tall, lid sitting askew on a dented rim.
// One 512 atlas: body band (y 0-160), lid skirt band (160-224), lid top disc (bottom left),
// four solid swatches (bottom right).

const SEGS = 14;
const BODY_H = 0.095;
const LID_R = 0.091;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const R = rng(7);
  const cream = "#ece2cf";
  const pink = "#d46d88";
  const berry = "#7d2342";

  // ---- body band, y 0..160 (drawn in a space 512 x 100, stretched 1.6 down) ----
  g.save();
  g.beginPath(); g.rect(0, 0, 512, 160); g.clip();
  g.scale(1, 1.6);
  g.fillStyle = cream;
  g.fillRect(0, 0, 512, 100);
  // wavy pink lower band
  g.fillStyle = pink;
  g.beginPath();
  g.moveTo(0, 100);
  g.lineTo(0, 50);
  for (let x = 0; x <= 512; x += 8) g.lineTo(x, 50 + Math.sin(x / 512 * Math.PI * 2 * 6) * 5 + Math.sin(x / 512 * Math.PI * 2 * 14) * 2);
  g.lineTo(512, 100);
  g.closePath();
  g.fill();
  // lip stripe
  g.fillStyle = pink;
  g.fillRect(0, 0, 512, 5);
  g.fillStyle = "#f6efe2";
  g.fillRect(0, 5, 512, 3);
  // wordmark, front at x=256
  g.textAlign = "center";
  g.fillStyle = berry;
  g.font = "bold 17px Arial, Helvetica, sans-serif";
  g.fillText("SNOWDRIFT", 256, 30);
  g.font = "italic bold 8px Arial, Helvetica, sans-serif";
  g.fillText("old fashioned creamery", 256, 41);
  g.fillStyle = "#fbf1e6";
  g.font = "bold 10px Arial, Helvetica, sans-serif";
  g.fillText("STRAWBERRY RIPPLE", 256, 71);
  g.font = "bold 7px Arial, Helvetica, sans-serif";
  g.fillText("1.5 L  -  FROZEN DAIRY DESSERT", 256, 84);
  // little scoops beside the wordmark
  for (const sx of [180, 332]) {
    g.fillStyle = "#fbf1e6";
    g.beginPath(); g.arc(sx, 70, 8, 0, 7); g.fill();
    g.strokeStyle = berry; g.lineWidth = 1.6;
    g.beginPath(); g.arc(sx, 71, 5, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  }
  // side panels: nutrition table and barcode
  g.fillStyle = "#f6efe2";
  g.fillRect(40, 18, 70, 66);
  g.fillStyle = "#3a3330";
  for (let y = 26; y < 80; y += 5) g.fillRect(45, y, 60 - (y % 3) * 8, 1.5);
  g.fillRect(45, 21, 36, 2.5);
  g.fillStyle = "#f6efe2";
  g.fillRect(392, 24, 80, 52);
  g.fillStyle = "#2a2522";
  for (let x = 398; x < 466; x += 3) g.fillRect(x, 29, 1 + (x * 7 % 3), 30);
  g.font = "6px Arial";
  g.fillText("4 800123 456789", 432, 69);
  // grime on body
  for (let i = 0; i < 5; i++) {
    g.fillStyle = "rgba(255,248,230,0.15)";
    g.beginPath(); g.ellipse(R() * 512, 20 + R() * 60, 40 + R() * 40, 12 + R() * 15, 0, 0, 7); g.fill();
  }
  const gr = g.createLinearGradient(0, 60, 0, 100);
  gr.addColorStop(0, "rgba(60,48,35,0)");
  gr.addColorStop(1, "rgba(60,48,35,0.7)");
  g.fillStyle = gr; g.fillRect(0, 60, 512, 40);
  for (let i = 0; i < 18; i++) {
    const x = R() * 512, len = 20 + R() * 50;
    const sg = g.createLinearGradient(0, 0, 0, len);
    sg.addColorStop(0, "rgba(80,60,40,0.35)");
    sg.addColorStop(1, "rgba(80,60,40,0)");
    g.fillStyle = sg; g.fillRect(x, 0, 2 + R() * 4, len);
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(70,55,40,${0.06 + R() * 0.14})`;
    g.beginPath(); g.ellipse(R() * 512, R() * 100, 2 + R() * 8, 1.5 + R() * 4, R() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(255,255,255,0.3)"; g.lineWidth = 0.7;
  for (let i = 0; i < 22; i++) {
    const x = R() * 512, y = R() * 100;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 22, y + (R() - 0.5) * 5); g.stroke();
  }
  g.fillStyle = "rgba(40,30,25,0.45)";
  g.beginPath(); g.ellipse(490, 70, 22, 11, 0.4, 0, 7); g.fill();
  g.restore();

  // ---- lid skirt band, y 160..224 ----
  g.fillStyle = "#cf6683";
  g.fillRect(0, 160, 512, 64);
  g.fillStyle = "rgba(255,240,230,0.25)";
  g.fillRect(0, 160, 512, 6);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(60,45,35,${0.1 + R() * 0.25})`;
    g.beginPath(); g.ellipse(R() * 512, 160 + R() * 64, 3 + R() * 10, 2 + R() * 5, R() * 3, 0, 7); g.fill();
  }
  const lg = g.createLinearGradient(0, 160, 0, 224);
  lg.addColorStop(0.5, "rgba(50,40,30,0)"); lg.addColorStop(1, "rgba(50,40,30,0.5)");
  g.fillStyle = lg; g.fillRect(0, 160, 512, 64);

  // ---- lid top disc, centre (128,384) radius 128 ----
  g.fillStyle = "#4a3f3a"; g.fillRect(0, 256, 256, 256); // background corners, never seen
  g.save();
  g.beginPath(); g.arc(128, 384, 128, 0, 7); g.clip();
  g.fillStyle = "#d46d88"; g.fillRect(0, 256, 256, 256);
  // cream ring
  g.strokeStyle = "#f2e8d6"; g.lineWidth = 7;
  g.beginPath(); g.arc(128, 384, 118, 0, 7); g.stroke();
  // inner picture
  g.fillStyle = "#f2e8d6";
  g.beginPath(); g.arc(128, 384, 100, 0, 7); g.fill();
  g.textAlign = "center";
  g.fillStyle = berry;
  g.font = "bold 28px Arial, Helvetica, sans-serif";
  g.fillText("SNOWDRIFT", 128, 340);
  // scoop in a bowl
  g.fillStyle = "#d46d88";
  g.beginPath(); g.arc(128, 382, 32, Math.PI, 0); g.fill();
  g.fillRect(96, 382, 64, 4);
  g.fillStyle = "#f7b7c6";
  g.beginPath(); g.arc(116, 370, 9, 0, 7); g.fill();
  g.strokeStyle = berry; g.lineWidth = 4;
  g.beginPath(); g.moveTo(104, 376); g.quadraticCurveTo(118, 360, 128, 374); g.quadraticCurveTo(140, 388, 152, 372); g.stroke();
  // bowl
  g.fillStyle = berry;
  g.beginPath(); g.moveTo(90, 388); g.lineTo(166, 388); g.lineTo(150, 412); g.lineTo(106, 412); g.closePath(); g.fill();
  g.fillStyle = berry;
  g.font = "bold 15px Arial, Helvetica, sans-serif";
  g.fillText("STRAWBERRY RIPPLE", 128, 436);
  g.font = "11px Arial, Helvetica, sans-serif";
  g.fillText("1.5 L", 128, 452);
  // wear
  for (let i = 0; i < 50; i++) {
    g.fillStyle = `rgba(60,45,35,${0.05 + R() * 0.12})`;
    g.beginPath(); g.ellipse(R() * 256, 256 + R() * 256, 2 + R() * 6, 2 + R() * 4, R() * 3, 0, 7); g.fill();
  }
  // big muddy stain on one side
  const sg = g.createRadialGradient(190, 330, 4, 190, 330, 60);
  sg.addColorStop(0, "rgba(70,50,35,0.55)"); sg.addColorStop(1, "rgba(70,50,35,0)");
  g.fillStyle = sg; g.fillRect(0, 256, 256, 256);
  g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    const x = R() * 256, y = 256 + R() * 256;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + R() * 25, y + (R() - 0.5) * 14); g.stroke();
  }
  g.restore();

  // ---- swatches, 128 px each ----
  g.fillStyle = "#cbbfa9"; g.fillRect(256, 256, 128, 128);   // inside
  g.fillStyle = "#8d877b"; g.fillRect(384, 256, 128, 128);   // bottom
  g.fillStyle = "#e6dcc8"; g.fillRect(256, 384, 128, 128);   // rim top
  g.fillStyle = "#c46079"; g.fillRect(384, 384, 128, 128);   // tab

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const SW = {
  inner: [320, 320],
  bottom: [448, 320],
  rim: [320, 448],
  tab: [448, 448],
};
const sw = (k) => [SW[k][0] / 512, 1 - SW[k][1] / 512];

// Revolve a list of segments [rA, yA, rB, yB, mode] around Y. Front (+Z) is u = 0.5.
function revolve(segments, deform) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const [ra, ya, rb, yb, mode] of segments) {
    const base = pos.length / 3;
    const dr = rb - ra, dy = yb - ya;
    const len = Math.hypot(dr, dy);
    const nr = dy / len, ny = -dr / len;
    for (const [r, y] of [[ra, ya], [rb, yb]]) {
      for (let i = 0; i <= SEGS; i++) {
        const phi = (i / SEGS - 0.5) * Math.PI * 2;
        let rr = r;
        if (deform) rr = deform(r, y, i % SEGS);
        const x = rr * Math.sin(phi), z = rr * Math.cos(phi);
        pos.push(x, y, z);
        nor.push(nr * Math.sin(phi), ny, nr * Math.cos(phi));
        let u, v;
        if (mode === "side") {
          u = i / SEGS;
          v = 1 - (160 * (1 - y / BODY_H)) / 512;
        } else if (mode === "skirt") {
          u = i / SEGS;
          v = 1 - (224 - 56 * (y / 0.014)) / 512;
        } else if (mode === "radial") {
          u = 0.25 + 0.25 * (r * Math.sin(phi)) / LID_R;
          v = 0.25 - 0.25 * (r * Math.cos(phi)) / LID_R;
        } else {
          [u, v] = sw(mode);
        }
        uv.push(u, v);
      }
    }
    const row = SEGS + 1;
    for (let i = 0; i < SEGS; i++) {
      const a0 = base + i, a1 = base + i + 1, b0 = base + row + i, b1 = base + row + i + 1;
      if (ra > 1e-6) idx.push(a0, a1, b1);
      if (rb > 1e-6) idx.push(a0, b1, b0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: paint(),
    roughness: 0.62,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  // body: dented rim at one vertex (i = 10, the +X side)
  const bodySegs = [
    [0, 0, 0.070, 0, "bottom"],
    [0.070, 0, 0.0845, 0.089, "side"],
    [0.0845, 0.089, 0.0875, 0.093, "side"],
    [0.0875, 0.093, 0.0825, 0.095, "rim"],
    [0.0825, 0.095, 0.0690, 0.012, "inner"],
    [0.0690, 0.012, 0, 0.012, "inner"],
  ];
  const dent = (r, y, i) => (i === 10 && y > 0.04 && r > 0 ? r - 0.006 * Math.min(1, (y - 0.04) / 0.05) : r);
  const body = new THREE.Mesh(revolve(bodySegs, dent), mat);
  body.name = "tub";
  group.add(body);

  // lid, resting crooked on the dent
  const lidSegs = [
    [LID_R, 0, LID_R, 0.014, "skirt"],
    [LID_R, 0.014, 0.0875, 0.0185, "radial"],
    [0.0875, 0.0185, 0.078, 0.0185, "radial"],
    [0.078, 0.0185, 0.074, 0.0162, "radial"],
    [0.074, 0.0162, 0, 0.0178, "radial"],
  ];
  const lid = new THREE.Group();
  lid.name = "lid";
  lid.add(new THREE.Mesh(revolve(lidSegs), mat));
  // pry tab on the front of the skirt
  const tabGeo = new THREE.BoxGeometry(0.03, 0.004, 0.012);
  const tuv = tabGeo.attributes.uv;
  const [tu, tv] = sw("tab");
  for (let i = 0; i < tuv.count; i++) tuv.setXY(i, tu, tv);
  const tab = new THREE.Mesh(tabGeo, mat);
  tab.position.set(0, 0.0045, LID_R + 0.005);
  tab.rotation.x = 0.25;
  lid.add(tab);
  lid.position.set(-0.004, 0.0865, 0.002);
  lid.rotation.set(0.03, 0.12, -0.11);
  group.add(lid);

  return group;
}
