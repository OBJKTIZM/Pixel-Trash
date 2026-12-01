/* 2D sprite renders: a sheet of views really drawn from a model, played back beside the model itself. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { countMesh } from "../../app/engine.js";
import { textureBytes } from "../../examples/lib/b08-kit.js";
import { RAD, TAU, canvasOf, copyOf, loadProp, makeLoop, makeSet, nameOf, num, patchFor, pngOf, pointsOf, save, shadowed, size, turnOf } from "../../examples/lib/b16-kit.js";

const IDS = ["bear", "shoe", "trolley", "sprayer", "paint"], SHARP = 3, columnsFor = (angles) => (angles > 8 ? 8 : 4);

// A flat camera that fits the model at every turn, so all frames share one scale and one pivot.
function makeShooter(booth) {
  const set = makeSet(booth, { span: 0.3, floor: null }), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  let at = null;
  return {
    show(object) {
      if (at) { set.table.remove(at.copy, at.patch); at.patch.geometry.dispose(); at.patch.material.map.dispose(); at.patch.material.dispose(); }
      const copy = shadowed(copyOf(object)), points = pointsOf(copy);
      let reach = 0, high = 0;
      for (let i = 0; i < points.length; i += 3) { reach = Math.max(reach, Math.hypot(points[i], points[i + 2])); high = Math.max(high, points[i + 1]); }
      const span = Math.max(reach, high) * 1.4, patch = patchFor(copy, 0.55), c = set.light.shadow.camera;
      set.light.position.set(-0.75, 1.2, 0.95).multiplyScalar(span * 2);
      Object.assign(c, { left: -span, right: span, top: span, bottom: -span, far: span * 12 }); c.updateProjectionMatrix();
      set.light.shadow.normalBias = span * 0.012;
      set.table.add(copy, patch);
      at = { copy, patch, reach, high };
    },
    aim(tilt) {
      const p = tilt * RAD, half = Math.max(at.reach, (at.high * Math.cos(p)) / 2 + at.reach * Math.sin(p)) * 1.08, d = (at.reach + at.high) * 3;
      Object.assign(camera, { left: -half, right: half, top: half, bottom: -half, far: d * 3 });
      camera.position.set(0, at.high / 2 + Math.sin(p) * d, Math.cos(p) * d);
      camera.lookAt(0, at.high / 2, 0);
      camera.updateProjectionMatrix();
      // Where the model's pivot lands, as a share of the cell from its top
      return 0.5 + ((at.high / 2) * Math.cos(p)) / (2 * half);
    },
    draw(canvas, turn, shadow, w = canvas.width, h = canvas.height) {
      // A window wider or taller than the square cell shows more around it, at the same scale.
      const half = camera.top, a = w / h;
      Object.assign(camera, { left: -half * Math.max(1, a), right: half * Math.max(1, a), top: half * Math.max(1, 1 / a), bottom: -half * Math.max(1, 1 / a) });
      camera.updateProjectionMatrix();
      set.table.rotation.y = -turn;
      at.patch.visible = shadow;
      camera.aspect = a;
      booth.shoot(set.scene, camera, canvas, w, h);
      Object.assign(camera, { left: -half, right: half, top: half, bottom: -half });
    },
  };
}
function drawSheet(shooter, { angles, cell, tilt, shadow }) {
  const columns = columnsFor(angles), rows = Math.ceil(angles / columns), sheet = canvasOf(columns * cell, rows * cell), x = sheet.getContext("2d"), big = canvasOf(cell * SHARP), pivot = shooter.aim(tilt);
  x.imageSmoothingQuality = "high";
  for (let i = 0; i < angles; i++) {
    shooter.draw(big, (i / angles) * TAU, shadow);
    x.drawImage(big, (i % columns) * cell, Math.floor(i / columns) * cell, cell, cell);
  }
  return { sheet, columns, rows, pivot: Math.round(pivot * cell) };
}
function modelBytes(object) {
  let shape = 0, maps = 0;
  const seen = new Set();
  object.traverse((o) => {
    if (!o.isMesh) return;
    for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) if (a) shape += a.array.byteLength;
    for (const m of [o.material].flat()) for (const v of Object.values(m)) if (v?.isTexture && v.image && !seen.has(v.source.uuid)) { seen.add(v.source.uuid); maps += textureBytes(v.image.width, v.image.height); }
  });
  return { shape, maps };
}

// One frame, enlarged by the booth so it zooms with the model. Its colors pass through untouched.
function makeSprite(booth) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), map = new THREE.CanvasTexture(canvasOf(2));
  map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; map.premultiplyAlpha = true;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { map: { value: map } }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D map; varying vec2 at; void main() { gl_FragColor = texture2D(map, at); }",
  }));
  const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector3(x, y, 0))), new THREE.LineBasicMaterial({ color: 0x9a9a94, toneMapped: false }));
  sheet.position.z = edge.position.z = -1;
  scene.add(edge, sheet);
  let shown = "";
  return {
    set({ sheet: s, columns }, cell, f, key) {
      if (shown === key) return;
      shown = key;
      const c = canvasOf(cell);
      c.getContext("2d").drawImage(s, -(f % columns) * cell, -Math.floor(f / columns) * cell);
      map.dispose(); map.image = c; map.needsUpdate = true;
    },
    draw(c) {
      const a = c.width / c.height, x = Math.max(1, a), y = Math.max(1, 1 / a);
      Object.assign(camera, { left: -x, right: x, top: y, bottom: -y });
      camera.updateProjectionMatrix();
      booth.shoot(scene, camera, c);
    },
  };
}
// Checks behind what is already drawn, so see-through parts show as see-through.
let checks = null;
function checker(x, w, h, s) {
  if (checks?.s !== s) { const c = canvasOf(s * 2), k = c.getContext("2d"); k.fillStyle = "#f6f6f3"; k.fillRect(0, 0, s * 2, s * 2); k.fillStyle = "#e4e4df"; k.fillRect(0, 0, s, s); k.fillRect(s, s, s, s); checks = { s, c }; }
  x.save();
  x.globalCompositeOperation = "destination-over";
  x.fillStyle = x.createPattern(checks.c, "repeat");
  x.fillRect(0, 0, w, h);
  x.restore();
}
const behind = (c) => checker(c.getContext("2d"), c.width, c.height, Math.max(4, Math.round((10 * c.width) / c.clientWidth)));

export default {
  title: "2D sprite renders",
  intro: "A sprite sheet drawn from a 3D model, then played back beside the model as it turns. Change the views, the cell size and the camera.",
  about: "One 3D model can be drawn from several angles to make sprites for a 2D game. More views turn more smoothly and take more memory, and items that look the same all round need fewer. A sheet belongs to one camera: if the game's tilt changes, every frame has to be drawn again.",
  notes: `Every frame is drawn here from the model with one flat (orthographic) camera and one light, at ${SHARP} times the cell size, then made smaller. All frames share one scale and one pivot. The sprite is the sheet's nearest frame, enlarged to match the 3D view. Memory is four bytes a pixel without smaller copies for the sheet, and with them for the model's textures. Transparent space around the sprite is counted.`,
  tools: [
    { key: "play", label: "Play", type: "switch", value: false },
    { key: "turn", label: "Turn", type: "slider", min: 0, max: 359, step: 1, value: 0, format: (v) => `${v}°`, set: () => ({ play: false }) },
    { key: "item", label: "Model", type: "choice", value: "bear", options: IDS.map((id) => [id, nameOf(id)]) },
    { key: "angles", label: "Views", type: "choice", value: 8, options: [4, 8, 16, 32] },
    { key: "cell", label: "Cell in pixels", type: "choice", value: 128, options: [64, 128, 256] },
    { key: "tilt", label: "Camera tilt", type: "choice", value: 30, options: [[0, "Side, 0°"], [30, "2:1 iso, 30°"], [60, "High, 60°"]] },
    { key: "shadow", label: "Ground shadow", type: "switch", value: true },
    { key: "get", label: "Download the sheet", type: "action" },
  ],
  async start(state, kit) {
    const booth = makeBooth(), shooter = makeShooter(booth), sprite = makeSprite(booth);
    let turn = 0, sheet = null, made = null, png = null, model = null, used = 0, n = null, bytes = null, asked = 0, drawn = 0, shown = -1, told = 0;
    const frame = () => Math.round(turn * made.angles) % made.angles;
    async function remake() {
      const mine = ++asked, s = { item: state.item, angles: state.angles, cell: state.cell, tilt: state.tilt, shadow: state.shadow };
      if (made?.item !== s.item) { const o = await loadProp(s.item); if (mine !== asked) return; model = o; shooter.show(o); n = countMesh(o); bytes = modelBytes(o); }
      sheet = drawSheet(shooter, s);
      made = s; drawn++; png = null;
      const c = sheet.sheet, d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
      used = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) used++;
      kit.refresh();
      const blob = await pngOf(c);
      if (mine !== asked) return;
      png = blob;
      kit.refresh();
    }
    const loop = makeLoop((dt) => {
      turn = (turn + dt / 9) % 1;
      kit.set({ turn: turnOf(turn * 360) });
      // The words and the sheet change with the frame, and a few times a second.
      if (frame() !== shown || performance.now() - told > 350) kit.refresh(); else kit.draw();
    });
    const run = () => { if (state.play && !document.hidden) loop.play(); else loop.pause(); };
    document.addEventListener("visibilitychange", run);
    const every = () => num(360 / made.angles, 360 % made.angles ? 1 : 0), raw = () => sheet.sheet.width * sheet.sheet.height * 4;
    await remake();
    return {
      turn(dx) { turn = (((turn - dx / TAU) % 1) + 1) % 1; kit.set({ turn: turnOf(turn * 360), play: false }); run(); kit.refresh(); },
      windows: [
        { label: "The 3D model", lines: () => `Drawn again for every picture. Turned ${turnOf(turn * 360)}°. Any view`, draw(c) { shooter.aim(made.tilt); shooter.draw(c, turn * TAU, made.shadow); behind(c); } },
        { label: "The sprite", lines() { const f = frame(), off = ((turn * 360 - (f / made.angles) * 360 + 540) % 360) - 180; shown = f; told = performance.now(); return `Frame ${f + 1} of ${made.angles}, drawn at ${turnOf((f / made.angles) * 360)}°. Off by ${num(Math.abs(off))}°`; },
          draw(c) { const f = frame(); sprite.set(sheet, made.cell, f, `${drawn} ${f}`); sprite.draw(c); behind(c); } },
      ],
      maps: [{
        label: "The sheet", lines: () => `${sheet.columns} × ${sheet.rows} cells of ${made.cell} pixels, one view every ${every()}°, pivot at ${made.cell / 2}, ${sheet.pivot} in each cell`,
        draw(x, W, H) {
          const { sheet: s, columns, rows } = sheet, k = Math.min(W / s.width, H / s.height), w = s.width * k, h = s.height * k, cell = made.cell * k, f = frame();
          x.translate((W - w) / 2, (H - h) / 2);
          x.imageSmoothingQuality = "high";
          x.clearRect(0, 0, w, h);
          x.drawImage(s, 0, 0, w, h);
          checker(x, w, h, 10);
          x.lineWidth = 1; x.strokeStyle = "#bdbdb6";
          for (let i = 0; i < made.angles; i++) x.strokeRect((i % columns) * cell, Math.floor(i / columns) * cell, cell, cell);
          x.lineWidth = 3; x.strokeStyle = "#2f6bff";
          x.strokeRect((f % columns) * cell + 1.5, Math.floor(f / columns) * cell + 1.5, cell - 3, cell - 3);
          if (made.angles > 8) return;
          x.font = '12px "IBM Plex Sans", sans-serif'; x.fillStyle = "#3a3a38"; x.textBaseline = "top";
          for (let i = 0; i < made.angles; i++) x.fillText(`${turnOf((i / made.angles) * 360)}°`, (i % columns) * cell + 7, Math.floor(i / columns) * cell + 6);
        },
      }],
      numbers: () => [["PNG file", png ? size(png.size) : "…"], ["Sheet in memory", size(raw())], ["Model in memory", size(bytes.shape + bytes.maps)], ["Pixels that show something", `${num((used / (raw() / 4)) * 100)}%`]],
      table: () => ({ head: ["", "Sprite sheet", "The 3D model"], rows: [
        ["Views", `${made.angles}, one every ${every()}°`, "Any"],
        ["Size", `${sheet.sheet.width} × ${sheet.sheet.height} pixels`, `${num(n.tris)} triangles, ${num(n.verts)} vertices`],
        ["In memory", size(raw()), `Shape ${size(bytes.shape)}, textures ${size(bytes.maps)}`],
        ...[["Twice the cell size", 4], ["Twice the views", 2], ["A second tilt", 2], ["A second tilt and a second state", 4]].map(([t, k]) => [`In memory with ${t.toLowerCase()}`, size(raw() * k), ""]),
      ] }),
      update(key) {
        if (key === "get") { if (png) save(`${made.item}-${made.angles}x${made.cell}.png`, png); return; }
        if (key === "turn") turn = state.turn / 360;
        if (key === "play" || key === "turn") return run();
        return remake();
      },
    };
  },
};
