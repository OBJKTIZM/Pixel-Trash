/* Single-chamfer bevels: the parcel's shape with sharp, chamfered and fully rounded edges.
   All four wear one plain material, so only the edges differ. */
import * as THREE from "three";
import { loadTestModel } from "../../app/engine.js";
import { buildBox } from "../../shapes.js";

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
    { label: "Original, rounded", note: "Vertex count includes its texture seams", object: parcel },
  ];
}

export default {
  title: "Single-chamfer bevels",
  intro: "The parcel's shape with four kinds of edge, all in one plain, darker material so highlights show. The chamfers are 6 mm wide.",
  about: "Real edges are rarely perfectly sharp, and a narrow bevel catches a highlight that makes a shape look solid. One flat strip per edge is usually enough. Weighted normals make it shade like a soft round edge without extra vertices. The effect is strongest on shiny surfaces and slight on dull cardboard.",
  notes: "The rebuilt boxes have no texture seams, which would add vertices.",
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
