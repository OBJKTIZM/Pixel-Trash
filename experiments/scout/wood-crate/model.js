import * as THREE from "three";

// Wood crate, as found: 600 x 400 x 400 mm closed; lid levered off at +X end.
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const R = (a, b) => a + (b - a) * rnd();

const D = 1365; // texels per metre
const REG = {
  wood: { x: 0, y: 0, w: 1024, h: 640 },
  dark: { x: 0, y: 640, w: 1024, h: 160 },
};

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  const grain = (x0, y0, w, h, base, light, dark, n) => {
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    for (let i = 0; i < 40; i++) { // slow tone drift
      g.fillStyle = `rgba(${rnd() < .5 ? light : dark},${R(.04, .09)})`;
      g.beginPath(); g.ellipse(x0 + R(0, w), y0 + R(0, h), R(80, 260), R(10, 40), 0, 0, 7); g.fill();
    }
    for (let i = 0; i < n; i++) {
      const y = y0 + R(0, h), x = x0 + R(-50, w), L = R(80, 500);
      g.strokeStyle = `rgba(${rnd() < .55 ? dark : light},${R(.05, .22)})`;
      g.lineWidth = R(.6, 2.2);
      g.beginPath(); g.moveTo(x, y);
      const ph = R(0, 6), am = R(.5, 2.5);
      for (let t = 0; t <= L; t += 20) g.lineTo(x + t, y + Math.sin(t / 60 + ph) * am);
      g.stroke();
    }
    g.restore();
  };
  grain(0, 0, 1024, 640, "#7a756b", "200,194,180", "60,55,48", 1500);
  grain(0, 640, 1024, 160, "#4f4b44", "110,104,94", "25,22,18", 400);
  // knots and cracks in the outer wood
  for (let i = 0; i < 9; i++) {
    const x = R(40, 984), y = R(30, 610);
    for (let r = 4; r < 22; r += 4) {
      g.strokeStyle = `rgba(50,44,36,${.5 - r / 60})`; g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(x, y, r * 1.8, r * .8, 0, 0, 7); g.stroke();
    }
    g.fillStyle = "rgba(40,34,28,.55)"; g.beginPath(); g.ellipse(x, y, 5, 3, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 14; i++) {
    let x = R(0, 900), y = R(0, 640);
    g.strokeStyle = "rgba(30,26,22,.55)"; g.lineWidth = R(.8, 1.8);
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += R(8, 30); y += R(-2, 2); g.lineTo(x, y); }
    g.stroke();
  }
  // grime / green-ish weathering near lower texture parts
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(40,36,28,${R(.02, .06)})`;
    g.beginPath(); g.ellipse(R(0, 1024), R(0, 800), R(10, 60), R(4, 14), 0, 0, 7); g.fill();
  }
  // stencil strip, y 800..960: text opaque, rest transparent
  g.clearRect(0, 800, 1024, 160);
  g.fillStyle = "#2c2924";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 92px Impact, 'Arial Black', sans-serif";
  g.fillText("HALVERSON DRY GOODS", 512, 850);
  g.font = "bold 50px Impact, 'Arial Black', sans-serif";
  g.fillText("THIS SIDE UP   •   NO. 40", 512, 928);
  // fade the print: punch holes, thin bridges (stencil), wear
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1100; i++) {
    g.fillStyle = `rgba(0,0,0,${R(.6, 1)})`;
    const s = R(1, 5); g.fillRect(R(0, 1024), R(800, 960), s * R(1, 3), s);
  }
  for (let i = 0; i < 18; i++) { g.fillStyle = "#000"; g.beginPath(); g.ellipse(R(0, 1024), R(800, 960), R(15, 50), R(6, 18), 0, 0, 7); g.fill(); }
  g.fillRect(0, 878, 1024, 3); // stencil bridge
  g.globalCompositeOperation = "source-over";
  // nail head swatch at 992..1024 x 992..1024
  g.clearRect(992, 992, 32, 32);
  const gr = g.createRadialGradient(1008, 1008, 1, 1008, 1008, 15);
  gr.addColorStop(0, "#6a5446"); gr.addColorStop(.55, "#3d3029"); gr.addColorStop(.85, "#5c3b25"); gr.addColorStop(1, "#2a1f19");
  g.fillStyle = gr; g.beginPath(); g.arc(1008, 1008, 14, 0, 7); g.fill();
  g.fillStyle = "rgba(150,90,50,.5)"; g.beginPath(); g.arc(1010, 1012, 6, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  quad(P, nrm, uvs) {
    const b = this.p.length / 3;
    for (let k = 0; k < 4; k++) { this.p.push(P[k].x, P[k].y, P[k].z); this.n.push(nrm.x, nrm.y, nrm.z); this.uv.push(uvs[k][0], uvs[k][1]); }
    const e1 = P[1].clone().sub(P[0]), e2 = P[2].clone().sub(P[0]);
    if (e1.cross(e2).dot(nrm) >= 0) this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    else this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  box(sx, sy, sz, m, reg = REG.wood) {
    const h = [sx / 2, sy / 2, sz / 2];
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const o = [(ax + 1) % 3, (ax + 2) % 3];
      let [ta, ba] = o; if (h[ba] > h[ta]) [ta, ba] = [ba, ta];
      const n = new THREE.Vector3(); n.setComponent(ax, sg);
      const mk = (s, t) => { const v = new THREE.Vector3(); v.setComponent(ax, sg * h[ax]); v.setComponent(ta, s * h[ta]); v.setComponent(ba, t * h[ba]); return v.applyMatrix4(m); };
      const P = [mk(-1, -1), mk(1, -1), mk(1, 1), mk(-1, 1)];
      let pa = h[ta] * 2 * D, pb = h[ba] * 2 * D;
      const k = Math.min(1, reg.w / pa, reg.h / pb); pa *= k; pb *= k;
      const u0 = reg.x + R(0, reg.w - pa), v0 = reg.y + R(0, reg.h - pb);
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => [(u0 + s * pa) / 1024, 1 - (v0 + t * pb) / 1024]);
      this.quad(P, n.applyMatrix3(nm).normalize(), uvs);
    }
  }
  plane(w, h, m, uvr) { // faces +Z locally
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => new THREE.Vector3(s * w / 2, t * h / 2, 0).applyMatrix4(m));
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const n = new THREE.Vector3(0, 0, 1).applyMatrix3(nm).normalize();
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => [(uvr.x + s * uvr.w) / 1024, 1 - (uvr.y + (1 - t) * uvr.h) / 1024]);
    this.quad(P, n, uvs);
  }
  extrude(shape, depth, m, vbase) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const pos = g.attributes.position, nor = g.attributes.normal;
    const idx = g.index ? g.index.array : [...Array(pos.count).keys()];
    const b = this.p.length / 3, nm = new THREE.Matrix3().getNormalMatrix(m);
    const u0 = R(0, 200);
    for (let k = 0; k < pos.count; k++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, k);
      const nn = new THREE.Vector3().fromBufferAttribute(nor, k).applyMatrix3(nm).normalize();
      this.uv.push((u0 + (v.x + .3) * D) / 1024, 1 - (vbase + (v.y + (v.z > 0 ? 0 : 0)) * D % 600 + 20) / 1024);
      v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.n.push(nn.x, nn.y, nn.z);
    }
    for (const i of idx) this.i.push(b + i);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    return new THREE.Mesh(g, mat);
  }
}

const T = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const NAIL = { x: 994, y: 994, w: 28, h: 28 };

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .95, metalness: 0, alphaTest: .5, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const B = new Builder();

  const H = .38, nb = 3, bh = H / nb - .003; // board height
  const bandY = (i) => i * (H / nb) + (H / nb) / 2;
  const zo = .19; // side board centre z
  const L = .53;

  // floor
  B.box(.53, .02, .36, T(0, .01, 0));
  // end panels (3 boards each) and cleats around each end
  for (const s of [-1, 1]) {
    for (let i = 0; i < nb; i++) B.box(.02, bh, .4 - .004 * (i === 1), T(s * .275, bandY(i), 0));
    const cx = s * .2925;
    B.box(.015, H, .045, T(cx, H / 2, .1775)); // cleats: two uprights, top and bottom bars
    B.box(.015, H, .045, T(cx, H / 2, -.1775));
    B.box(.015, .05, .31, T(cx, H - .025, 0));
    B.box(.015, .05, .31, T(cx, .025, 0));
  }
  // side boards
  for (const s of [-1, 1]) for (let i = 0; i < nb; i++) {
    const y = bandY(i);
    if (s === 1 && i === 1) continue; // the split board is made below
    B.box(L, bh, .02, T(0, y, s * zo + 0, 0, 0, s < 0 ? R(-.004, .004) : 0));
    // nails near both ends
    for (const e of [-1, 1]) for (const dy of [-.03, .03]) {
      B.plane(.009, .009, T(e * .25, y + dy, s * (zo + .0101), 0, s < 0 ? Math.PI : 0, 0), NAIL);
    }
  }
  // the split board (front, middle): two pieces, jagged break, one sagging
  {
    const y0 = -bh / 2, y1 = bh / 2, c = .03;
    const A = new THREE.Shape();
    A.moveTo(-L / 2, y0); A.lineTo(c, y0); A.lineTo(c + .014, y0 + .03); A.lineTo(c - .012, y0 + .062);
    A.lineTo(c + .02, y0 + .092); A.lineTo(c - .004, y1); A.lineTo(-L / 2, y1); A.closePath();
    const Bp = new THREE.Shape();
    Bp.moveTo(c + .03, y0); Bp.lineTo(L / 2, y0); Bp.lineTo(L / 2, y1); Bp.lineTo(c + .012, y1);
    Bp.lineTo(c + .03, y0 + .066); Bp.lineTo(c + .004, y0 + .036); Bp.closePath();
    const y = bandY(1), z = zo - .01;
    B.extrude(A, .02, T(0, y, z, 0, 0, .006), 80);
    // piece B hangs from its far nails: pivot at the +X end
    const pv = new THREE.Vector3(L / 2, 0, 0), rz = -.045;
    const mB = T(0, y - .004, z).multiply(new THREE.Matrix4().makeTranslation(pv.x, 0, 0)).multiply(T(0, 0, 0, 0, 0, rz)).multiply(new THREE.Matrix4().makeTranslation(-pv.x, 0, 0));
    B.extrude(Bp, .02, mB, 220);
    for (const dy of [-.03, .03]) { B.plane(.009, .009, T(-.25, y + dy, zo + .0101), NAIL); B.plane(.009, .009, T(.25, y + dy - .012, zo + .0101), NAIL); }
    // a splinter sticking out of the break
    B.box(.05, .006, .008, T(c + .0, y + .005, zo + .011, 0, .25, .35));
  }
  // end nails through cleats
  for (const s of [-1, 1]) for (const zz of [-.1775, .1775]) for (const yy of [.06, .19, .32])
    B.plane(.009, .009, T(s * .3005, yy, zz, 0, s * Math.PI / 2, 0), NAIL);

  // inner liners: darker, grimy surface just inside the walls
  const dk = REG.dark, inset = .0006;
  B.plane(.53, .36, T(0, .0206, 0, -Math.PI / 2, 0, 0), dk);
  B.plane(.53, H - .02, T(0, .02 + (H - .02) / 2, -(zo - .01 - inset)), dk);
  B.plane(.53, H - .02, T(0, .02 + (H - .02) / 2, zo - .01 - inset, 0, Math.PI, 0), dk);
  B.plane(.36, H - .02, T(-(.265 - inset), .02 + (H - .02) / 2, 0, 0, Math.PI / 2, 0), dk);
  B.plane(.36, H - .02, T(.265 - inset, .02 + (H - .02) / 2, 0, 0, -Math.PI / 2, 0), dk);

  // stencil decals (faded print), front and back, one end
  const st = { x: 0, y: 800, w: 1024, h: 160 };
  B.plane(.40, .0625, T(.02, bandY(2) + .002, zo + .0105), st);
  B.plane(.30, .047, T(-.03, bandY(2) + .002, -(zo + .0105), 0, Math.PI, 0), st);
  B.plane(.25, .039, T(.3005 + .0005, bandY(1), 0, 0, Math.PI / 2, 0), st);

  group.add(B.mesh(mat));

  // lid: four boards on two battens, levered off at +X, resting on the -X rim
  const Lb = new Builder();
  const lw = .098;
  for (let i = 0; i < 4; i++) {
    const zc = -.15 + i * .1;
    let len = .6, x0 = 0;
    if (i === 2) { len = .57; x0 = .02; }
    Lb.box(len, .02, lw, T(x0 + len / 2, .01, zc + (i === 3 ? .002 : 0), 0, i === 1 ? .012 : 0, 0));
    for (const bx of [.1, .5]) if (bx > x0 + .02 && bx < x0 + len - .02)
      Lb.plane(.009, .009, T(bx, .0201, zc, -Math.PI / 2, 0, 0), NAIL);
  }
  for (const bx of [.1, .5]) Lb.box(.045, .025, .355, T(bx, -.0125, 0));
  const lid = Lb.mesh(mat);
  const pivot = new THREE.Group();
  pivot.add(lid);
  pivot.rotation.order = "YXZ";
  pivot.rotation.set(0, .15, .21);
  pivot.position.set(-.33, H + .0015, .03);
  group.add(pivot);

  return group;
}
