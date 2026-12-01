/* LODs and billboards: a tire, its simplified stand-ins, and where each one takes over. */
import * as THREE from "three";
import { el, makeBooth } from "../../app/booth.js";
import { say } from "../../examples/lib/b06-kit.js";
import { groundPatch, makeGround } from "../../examples/lib/b11-grounds.js";
import { CELL, VIEWS, bakeBillboard, loadTire, makeLods } from "../../examples/lib/b11-lod.js";

// A 1080-pixel-high screen with a 60 degree view. EYE is the camera's height.
const PX = 540 / Math.tan(Math.PI / 6), EYE = 1.6, NEAR = 1.5, FAR = 60, TURN = 0.2;
const COLORS = ["#2f7d4f", "#2b6cb0", "#a16207", "#b4432f", "#7c3aed"];
const toT = (d) => Math.log(d / NEAR) / Math.log(FAR / NEAR), fromT = (t) => NEAR * (FAR / NEAR) ** t;
const metres = (d) => (d < 10 ? `${d.toFixed(1)} m` : `${Math.round(d)} m`);
const num = (v) => Math.round(v).toLocaleString("en-US");

async function studio(size) {
  const booth = makeBooth(), { renderer } = booth, scene = new THREE.Scene(), tire = await loadTire(), lods = await makeLods(tire);
  scene.environment = booth.roomEnv;
  scene.environmentIntensity = 0.55;
  const light = new THREE.DirectionalLight(0xfff3e2, 2.6);
  light.position.set(-1.6, 2.4, 1.4);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -0.7, right: 0.7, top: 0.7, bottom: -0.7, near: 0.5, far: 8 });
  light.shadow.normalBias = 0.01;
  scene.userData.lights = [light];
  scene.background = new THREE.Color(0x9db0bf);
  scene.fog = new THREE.Fog(0x9db0bf, 30, 130);
  const ground = groundPatch(makeGround("dirt", { size }), { width: 300, depth: 300 });
  const spot = new THREE.Group();
  spot.rotation.y = TURN;
  scene.add(light, ground, spot);
  const bill = bakeBillboard(renderer, scene, tire);
  const meshes = lods.map((l) => {
    const m = l.billboard ? bill.card : new THREE.Mesh(l.geometry, tire.material);
    m.castShadow = !l.billboard; m.receiveShadow = !l.billboard;
    spot.add(m);
    return m;
  });
  // The billboard can't cast the right shadow, so LOD0's is kept for it.
  const caster = new THREE.Mesh(tire.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  caster.castShadow = true;
  spot.add(caster);
  const ink = new THREE.LineBasicMaterial({ color: 0x1a3fd0 }), clay = new THREE.MeshStandardMaterial({ color: 0xb9b9b4, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wires = lods.map((l, i) => { const w = new THREE.LineSegments(new THREE.WireframeGeometry(l.billboard ? bill.card.geometry : l.geometry), ink); (l.billboard ? bill.card : spot).add(w); return w; });
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 400);
  const pose = (i, wire) => {
    meshes.forEach((m, k) => { m.visible = k === i; if (!lods[k].billboard) m.material = wire ? clay : tire.material; });
    wires.forEach((w, k) => { w.visible = wire && k === i; });
    caster.visible = !!lods[i].billboard && !wire;
  };
  return {
    booth, lods,
    // What the screen would show around the tire: w × h pixels of it, drawn at their true size into `canvas`.
    screen(i, distance, yaw, canvas, w, h) {
      pose(i, false);
      camera.fov = 2 * Math.atan((h / 2) / PX) * (180 / Math.PI);
      const flat = Math.sqrt(Math.max(0.2, distance ** 2 - EYE ** 2));
      camera.position.set(Math.sin(yaw) * flat, EYE, Math.cos(yaw) * flat);
      camera.lookAt(0, 0.09, 0);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      bill.card.face(camera, TURN);
      booth.shoot(scene, camera, canvas, w, h);
    },
    // Close up, with its edges drawn.
    edges(i, yaw, canvas) {
      const keep = scene.background;
      pose(i, true);
      ground.visible = false; scene.background = null;
      renderer.setClearColor(0x000000, 0);
      camera.fov = 20;
      camera.position.set(Math.sin(yaw) * 2.5, 1.35, Math.cos(yaw) * 2.5);
      camera.lookAt(0, 0.08, 0);
      camera.aspect = canvas.width / canvas.height;
      const wide = (2 * Math.atan(0.5 / camera.aspect / 2.7) * 180) / Math.PI;
      camera.fov = Math.max(13, wide * 0.8);
      camera.updateProjectionMatrix();
      bill.card.face(camera, TURN);
      booth.shoot(scene, camera, canvas);
      ground.visible = true; scene.background = keep;
    },
  };
}
// Where each stand-in may start: once its largest gap covers no more than `px` pixels.
const starts = (lods, px) => lods.map((l) => (l.gap ? (l.gap * PX) / px : 0));

// A small picture filling a window with its pixels kept square. It goes through the booth, so it zooms like the rest.
function enlarger(booth, source) {
  const map = new THREE.CanvasTexture(source), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  Object.assign(map, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.NearestFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  camera.position.z = 5;
  scene.add(m);
  return (canvas) => {
    map.dispose();                        // its size changes with the distance
    map.needsUpdate = true;
    const k = Math.max(canvas.width / source.width, canvas.height / source.height);
    m.scale.set(source.width * k, source.height * k, 1);
    Object.assign(camera, { left: -canvas.width / 2, right: canvas.width / 2, top: canvas.height / 2, bottom: -canvas.height / 2 });
    camera.updateProjectionMatrix();
    booth.shoot(scene, camera, canvas);
  };
}

// Near at the top, far at the bottom, on a logarithmic scale.
function drawBar(canvas, lods, at, cur, distance) {
  const c = canvas.getContext("2d"), { width: w, height: h } = canvas, dpr = Math.min(2, devicePixelRatio || 1), size = Math.max(10 * dpr, Math.min(15 * dpr, w / 11.4, h / 14)), ink = getComputedStyle(canvas).color, pad = size * 1.1;
  const wide = size * 2, left = w / 2 - size * 2.1, text = { size, color: ink, weight: 400, halo: "transparent" }, y = (d) => pad + Math.max(0, Math.min(1, toT(Math.max(NEAR, d)))) * (h - pad * 2);
  c.clearRect(0, 0, w, h);
  let labeled = -99;
  lods.forEach((l, i) => {
    const a = y(at[i]), b = i < lods.length - 1 ? y(at[i + 1]) : h - pad;
    if (b <= a) return;
    c.globalAlpha = i === cur ? 1 : 0.4;
    c.fillStyle = COLORS[i]; c.fillRect(left, a, wide, b - a);
    c.globalAlpha = i === cur ? 1 : 0.75;
    if (b - a > size) say(c, l.name, left + wide + size * 0.85, (a + b) / 2, { ...text, align: "left" });
    c.globalAlpha = 1;
    if (i && a < h - pad - 1) {
      c.fillStyle = ink; c.fillRect(left - size * 0.3, a - dpr / 2, wide + size * 0.3, dpr);
      labeled = Math.max(a, labeled + size * 1.15);
      say(c, metres(at[i]), left - size * 0.5, labeled, { ...text, align: "right" });
    }
  });
  const d = y(distance), s = size * 0.5;
  c.fillStyle = ink; c.fillRect(left, d - dpr, wide, dpr * 2);
  c.beginPath(); c.moveTo(left + wide - s, d); c.lineTo(left + wide + s, d - s); c.lineTo(left + wide + s, d + s); c.fill();
  canvas.setAttribute("role", "img");
  canvas.ariaLabel = `Switch points: ${lods.map((l, i) => `${l.name} from ${metres(at[i])}`).join(", ")}. The camera is at ${metres(distance)}.`;
}

export default {
  title: "LODs and billboards",
  intro: "One tire, three simplified versions and a flat billboard. Move the camera away and watch which one is used. The bar shows where each takes over.",
  about: "A faraway item covers few pixels, so a simpler version looks the same and costs less. Levels of detail are made in advance and swapped by distance, ending in a flat picture called a billboard. A switch is safe where the simpler version's error is too small to see, here a set number of pixels.",
  notes: `Each version starts where its largest error, measured against every corner of the full model, covers no more than the pixels you allow. Pixels are counted on a 1080-pixel-high screen with a 60 degree view. The billboard is ${VIEWS} pictures of ${CELL} pixels, taken from one height, so its error covers turning only. Its shadow is still cast by the full model. Distance is on a logarithmic scale.`,
  tools: [
    { key: "at", label: "Camera distance", type: "slider", min: 0, max: 100, step: 0.5, value: 48.5, format: (v) => metres(fromT(v / 100)) },
    { key: "px", label: "Error allowed", type: "slider", min: 0.5, max: 5, step: 0.5, value: 2, format: (v) => `${v} px` },
    { key: "lod", label: "Use", type: "choice", value: "auto", options: [["auto", "By distance"], ["0", "LOD0"], ["1", "LOD1"], ["2", "LOD2"], ["3", "LOD3"], ["4", "Billboard"]] },
  ],
  async start(state, kit) {
    const s = await studio(512), { lods } = s, read = el("canvas"), rx = el("canvas"), reads = [read, rx].map((c) => c.getContext("2d", { willReadFrequently: true }));
    const showRead = enlarger(s.booth, read), showRx = enlarger(s.booth, rx);
    let yaw = 0.5, last = null, shape = 1;
    const far = () => fromT(state.at / 100), points = () => starts(lods, state.px);
    const pick = () => { if (state.lod !== "auto") return Number(state.lod); let i = 0; points().forEach((d, k) => { if (far() >= d) i = k; }); return i; };
    // Pixels that differ from the full model: both are drawn at true screen size and compared.
    function compare() {
      const i = pick(), distance = far(), key = [i, distance, yaw, shape].join();
      if (last?.key === key) return last;
      const span = Math.min(720, Math.max(24, Math.ceil((0.95 * PX) / distance))), h = Math.max(12, Math.ceil(span * shape));
      for (const c of [read, rx]) { c.width = span; c.height = h; }
      s.screen(0, distance, yaw, read, span, h);
      s.screen(i, distance, yaw, rx, span, h);
      const a = reads[0].getImageData(0, 0, span, h).data, b = reads[1].getImageData(0, 0, span, h).data;
      let n = 0;
      for (let k = 0; k < a.length; k += 4) if (Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2])) > 24) n++;
      return last = { key, i, span, h, n };
    }
    return {
      turn(dx) { yaw -= dx; kit.refresh(); },
      groups: [
        { title: () => `On screen at ${metres(far())}`, windows: [
          { label: "LOD0", grow: 1.1, lines: "Screen pixels, enlarged", draw(c) { if (c.height / c.width !== shape) { shape = c.height / c.width; kit.refresh(); } compare(); showRead(c); } },
          { label: () => lods[pick()].name, grow: 1.1, lines: () => { const { i, n, span, h } = compare(); return i ? `${num(n)} of these ${num(span * h)} pixels differ from LOD0` : "This is the full model"; }, draw(c) { compare(); showRx(c); } },
          { label: () => `${lods[pick()].name}, close up`, grow: 0.95, lines: () => { const l = lods[pick()]; return `${num(l.tris)} triangles, ${num(l.verts)} vertices`; }, draw: (c) => s.edges(pick(), yaw, c) },
          { label: "Switch points", grow: 0.55, aspect: 0.75, lines: `${NEAR} to ${FAR} m`, draw: (c) => drawBar(c, lods, points(), pick(), far()) },
        ] },
        { title: "The five levels", windows: lods.map((l, i) => ({ label: l.name, on: () => pick() === i, lines: [`${num(l.tris)} triangles, ${num(l.verts)} vertices`, i ? `Off by up to ${(l.gap * 1000).toFixed(0)} mm` : "The full model"], draw: (c) => s.edges(i, yaw, c) })) },
      ],
      numbers: () => { const at = points(); return [["Tire on screen", `${num((0.66 * PX) / far())} pixels wide`], ...lods.map((l, i) => [l.name, i ? `from ${metres(at[i])}` : `up to ${metres(at[1])}`])]; },
    };
  },
};
