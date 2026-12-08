import * as THREE from "three";

// Paper clip (Gem type), lying on the ground, outer loop sprung up off the floor.
// Units: metres. Built as one wire with a 3-sided section, smooth normals.

const MM = 0.001;
const R = 0.58 * MM; // section radius (wire is about 1 mm thick)

function pathPoints() {
  // [x, z, y-lift] in mm. Four legs at 3 mm spacing, three turns, no crossings.
  const p = [];
  // free end of leg 1, then up to the outer turn (this loop is lifted)
  p.push([4.7, -9.5, 0.0]);
  p.push([4.5, 12, 2.4]);
  // outer turn, radius 4.5 around (0, 12)
  const cx = 0, cz = 12, r = 4.5;
  for (let i = 1; i <= 4; i++) {
    const a = (i * Math.PI) / 5;
    p.push([cx + r * Math.cos(a), cz + r * Math.sin(a), 2.4 - (0.7 * a) / Math.PI + 0.55 * Math.sin(a)]);
  }
  p.push([-4.5, 12, 1.7]);
  // down leg 2, then the bottom turn, radius 3 around (-1.5, -13.5)
  p.push([-4.5, -13.5, 0.0]);
  for (let i = 1; i <= 3; i++) {
    const a = Math.PI + (i * Math.PI) / 4;
    p.push([-1.5 + 3 * Math.cos(a), -13.5 + 3 * Math.sin(a), 0]);
  }
  p.push([1.5, -13.5, 0.0]);
  // leg 3 up, small inner turn, leg 4 down to the second free end
  p.push([1.5, 9.5, 0.0]);
  p.push([0.75, 10.8, 0.0]);
  p.push([-0.75, 10.8, 0.0]);
  p.push([-1.5, 9.5, 0.0]);
  p.push([-1.4, -6.2, 0.0]);
  return p.map(([x, z, y]) => new THREE.Vector3(x * MM, y * MM, z * MM));
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  // zinc-grey steel base
  g.fillStyle = "#a3a7a8";
  g.fillRect(0, 0, 128, 128);
  // fine noise
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    const v = 130 + rnd() * 60;
    g.fillStyle = `rgba(${v},${v + 2},${v + 3},0.35)`;
    g.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 5, 1 + rnd() * 3);
  }
  // darker tarnish bands
  for (let i = 0; i < 10; i++) {
    g.fillStyle = "rgba(70,72,72,0.22)";
    g.beginPath();
    g.ellipse(rnd() * 128, rnd() * 128, 6 + rnd() * 14, 20 + rnd() * 50, 0, 0, 7);
    g.fill();
  }
  // rust: tall ellipses (the v direction wraps around a thin wire)
  const rust = (x, w, a) => {
    for (let k = 0; k < 6; k++) {
      g.fillStyle = `rgba(${128 + rnd() * 35},${70 + rnd() * 25},${40 + rnd() * 16},${a})`;
      g.beginPath();
      g.ellipse(x + (rnd() - 0.5) * w, rnd() * 128, w * (0.2 + rnd() * 0.5), 14 + rnd() * 70, 0, 0, 7);
      g.fill();
    }
  };
  rust(10, 10, 0.6); // near the first free end
  rust(40, 14, 0.4);
  rust(66, 10, 0.5); // the bottom turn
  rust(92, 12, 0.55);
  rust(120, 10, 0.7); // second free end
  // specks of dark rust
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 40},${40 + rnd() * 20},20,${0.4 + rnd() * 0.4})`;
    g.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 3, 1 + rnd() * 6);
  }
  // bright scuffed lengthwise glint
  g.fillStyle = "rgba(225,228,228,0.5)";
  g.fillRect(0, 36, 128, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export default function make() {
  const pts = pathPoints();
  const n = pts.length;
  const up = new THREE.Vector3(0, 1, 0);

  // lengths along the wire for u
  const lens = [0];
  for (let i = 1; i < n; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const total = lens[n - 1];

  const pos = [], nor = [], uv = [], idx = [];
  const center = R * 0.5; // flat side of the section rests on the ground

  const frames = [];
  for (let i = 0; i < n; i++) {
    const d0 = i > 0 ? pts[i].clone().sub(pts[i - 1]).normalize() : pts[1].clone().sub(pts[0]).normalize();
    const d1 = i < n - 1 ? pts[i + 1].clone().sub(pts[i]).normalize() : d0.clone();
    const t = d0.clone().add(d1).normalize();
    const side = new THREE.Vector3().crossVectors(t, up).normalize();
    const upv = new THREE.Vector3().crossVectors(side, t).normalize();
    const miter = 1 / Math.max(0.5, t.dot(d0));
    frames.push({ t, side, upv, miter });
  }

  // rings: 3 corners, first repeated for the texture seam
  for (let i = 0; i < n; i++) {
    const f = frames[i];
    for (let k = 0; k <= 3; k++) {
      const a = Math.PI / 2 + ((k % 3) * 2 * Math.PI) / 3;
      const s = Math.cos(a), u = Math.sin(a);
      const p = pts[i].clone()
        .addScaledVector(f.side, s * R * f.miter)
        .addScaledVector(f.upv, u * R + center);
      const nn = f.side.clone().multiplyScalar(s).addScaledVector(f.upv, u).normalize();
      pos.push(p.x, p.y, p.z);
      nor.push(nn.x, nn.y, nn.z);
      uv.push(lens[i] / total, k / 3);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < 3; k++) {
      const a = i * 4 + k, b = i * 4 + k + 1, c = (i + 1) * 4 + k, d = (i + 1) * 4 + k + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // end caps (one triangle each)
  const cap = (i, dir) => {
    const f = frames[i];
    const base = pos.length / 3;
    for (let k = 0; k < 3; k++) {
      const a = Math.PI / 2 + (k * 2 * Math.PI) / 3;
      const p = pts[i].clone()
        .addScaledVector(f.side, Math.cos(a) * R)
        .addScaledVector(f.upv, Math.sin(a) * R + center);
      pos.push(p.x, p.y, p.z);
      nor.push(f.t.x * dir, f.t.y * dir, f.t.z * dir);
      uv.push(dir > 0 ? 0.99 : 0.01, 0.5);
    }
    if (dir > 0) idx.push(base, base + 1, base + 2);
    else idx.push(base, base + 2, base + 1);
  };
  cap(0, -1);
  cap(n - 1, 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  // centre on x/z of the bounding box, sit on the ground
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    metalness: 0.45,
    roughness: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "paper-clip";
  const group = new THREE.Group();
  group.name = "paper clip";
  group.add(mesh);
  return group;
}
