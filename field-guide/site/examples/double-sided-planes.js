/* Double-sided planes: one curled newspaper sheet, drawn three ways. The mesh, textures and triangles are the same in each. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { free, groundDisc } from "./lib/b09-kit.js";
import { pages } from "./lib/b09-newspaper.js";

const W = 0.29, H = 0.385, NX = 12, NY = 16, R = 0.24;        // a sheet about the size of a tabloid page, bent to radius R

/* A flat sheet, with its top right corner rolled forward, then bent around a standing cylinder so it can stay up. */
function sheetGeometry() {
  const pos = [], uv = [], index = [];
  const along = [0.5, 0.86], roll = 0.034, start = 0.118;     // the roll's direction across the sheet, its radius, and where it begins
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NY;
    let x = (u - 0.5) * W, y = v * H, out = 0.003 * Math.sin(u * 7 + v * 5) + 0.002 * Math.sin(v * 13 - u * 4);
    const s = x * along[0] + (y - H / 2) * along[1] - start;
    if (s > 0) {
      const bent = roll * Math.sin(s / roll) - s;
      x += along[0] * bent; y += along[1] * bent; out += roll * (1 - Math.cos(s / roll));
    }
    const a = x / R, r = R + out;
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r - R * 0.88);
    uv.push(u, v);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    index.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

let print = null;
/* kind  "single"  back faces are not drawn
         "same"    both sides drawn, the back lit with the front's normals
         "own"     both sides drawn, the back lit with its normals turned around */
function paper(kind, shared) {
  const m = new THREE.MeshStandardMaterial({ map: print.front, roughness: 0.95, side: kind === "single" ? THREE.FrontSide : THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { backMap: { value: print.back } });
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D backMap; uniform float ownPage;")
      .replace("#include <map_fragment>", `
        vec4 page = gl_FrontFacing ? texture2D(map, vMapUv) : mix(texture2D(map, vMapUv), texture2D(backMap, vec2(1. - vMapUv.x, vMapUv.y)), ownPage);
        diffuseColor *= page;`);
    // three.js turns back normals around by itself, so this puts them back.
    if (kind === "same") s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal *= faceDirection;");
  };
  m.customProgramCacheKey = () => `b09-paper-${kind}`;
  return m;
}

const LIGHTS = { you: [0.35, 0.75, 0.8], behind: [-0.3, 0.6, -0.95] };
function scene(pose) {
  return ({ scene: world, table, object, size, light }) => {
    const pivot = new THREE.Group();
    table.add(pivot);
    pivot.add(object);
    const ground = groundDisc("concrete", 0.3, 23);
    ground.position.y = -size.y / 2;
    table.add(ground);
    object.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    world.environmentIntensity = 0.32;
    light.intensity = 2.6;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0008;
    light.shadow.normalBias = 0.004;
    Object.assign(light.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 0.2, far: 2.4 });
    const place = () => { pivot.rotation.y = pose.view === "behind" ? Math.PI : 0; light.position.set(...LIGHTS[pose.light]); };
    place();
    pose.place.push(place);
    return { dispose() { free(ground); light.shadow.dispose?.(); } };
  };
}

function panels(pose) {
  print = pages();
  pose.place = [];
  pose.shared = { ownPage: { value: 1 } };
  return [
    ["Single-sided", "single", "Back faces are skipped"],
    ["Double-sided, normals not flipped", "same", "Back is lit as if it were the front"],
    ["Double-sided, normals flipped", "own", "Each side is lit from its own side"],
  ].map(([label, kind, note]) => ({ label, note, object: new THREE.Mesh(sheetGeometry(), paper(kind, pose.shared)), setup: scene(pose), frame: { reach: 0.175, rise: 0.2 } }))
    .map((p) => { const g = new THREE.Group(); g.add(p.object); return { ...p, object: g }; });
}

const START = { view: "behind", light: "you" }, VIEW = { shadows: true, yaw: 0.45, pitch: 0.24 };
let pose = null;
const lesson = {
  id: "double-sided-planes",
  title: "Double-sided planes",
  intro: "The same newspaper sheet three times, standing on the ground with one corner rolled over. Only the way its back is drawn changes.",
  look: "Start behind the sheets, then look from the front. What goes missing on the single-sided one in each view? Then move the light. Which sheet has a bright side that faces away from it? Give the back no page of its own and read it: what do you see, and when would that be good enough? The sheet has no thickness, and the wireframe draws both sides of all three.",
  viewer: VIEW,
  spin: false,
  controls: [
    { key: "view", label: "Seen from", type: "choice", value: START.view, options: [["front", "The front"], ["behind", "Behind"]] },
    { key: "light", label: "Light", type: "choice", value: START.light, options: [["you", "On your side"], ["behind", "On the far side"]] },
    { key: "own", label: "Back has its own page", type: "toggle", value: true },
  ],
  update(state) {
    Object.assign(pose, { view: state.view, light: state.light });
    pose.shared.ownPage.value = state.own ? 1 : 0;
    for (const place of pose.place) place();
  },
  panels: async () => { pose = { ...START }; return panels(pose); },
};

let still = null;
export async function mount(stage) {
  still ??= (() => { const list = panels({ ...START }); return renderStill([list[0], list[2]], VIEW); })();
  mountCard(stage, still, lesson);
}
