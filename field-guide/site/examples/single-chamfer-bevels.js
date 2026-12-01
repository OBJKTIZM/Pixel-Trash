/* Single-chamfer bevels: the parcel's shape with sharp, chamfered and fully rounded edges.
   All four wear one plain material, so only the edges differ. */
import * as THREE from "three";
import { loadTestModel, renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { buildBox } from "../shapes.js";

const BEVEL = 0.006;
const DULL = 0.93, SATIN = 0.3;      // the parcel's own roughness, and a painted or plastic surface
const plain = () => new THREE.MeshStandardMaterial({ color: 0x6a4527, roughness: DULL });

async function panels() {
  const parcel = await loadTestModel("b-parcel");
  parcel.traverse((o) => { if (o.isMesh) { o.material.map?.dispose(); o.material.dispose(); o.material = plain(); } });
  return [
    { label: "Sharp edges", object: buildBox(plain()) },
    { label: "Chamfer, flat shaded", object: buildBox(plain(), { bevel: BEVEL }) },
    { label: "Chamfer, weighted normals", object: buildBox(plain(), { bevel: BEVEL, shading: "weighted" }) },
    { label: "Your rounded parcel", note: "Vertex count includes its texture seams", object: parcel },
  ];
}

const lesson = {
  id: "single-chamfer-bevels",
  title: "Single-chamfer bevels",
  intro: "The parcel's shape with four kinds of edge, all in one plain, darker material so highlights show. The chamfers are 6 mm wide.",
  look: "Go to 1 m to see the edges up close, turn the boxes, then switch on the satin finish. Is a chamfer worth it on dull cardboard? Weighted normals make the chamfer shade like a soft round edge without extra vertices. The rebuilt boxes have no texture seams, which would add some.",
  distances: [1, 3, 10],
  viewer: { wide: true },
  toggles: [{
    label: "Satin finish",
    apply(on, list) { for (const { object } of list) object.traverse((o) => { if (o.isMesh && o.userData.finish) o.userData.finish.roughness = on ? SATIN : DULL; }); },
  }],
  // Remember each mesh's material, because wireframe view swaps it out.
  panels: async () => {
    const list = await panels();
    for (const { object } of list) object.traverse((o) => { if (o.isMesh) o.userData.finish = o.material; });
    return list;
  },
};

let still = null;
export async function mount(stage) {
  still ??= panels().then((list) => renderStill([list[0], list[2]].map((p) => p.object)));
  mountCard(stage, await still, lesson);
}
