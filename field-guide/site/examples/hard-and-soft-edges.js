/* Hard and soft edges: the same can with three ways of setting its normals, at 20 and 8 sides. */
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { buildCan, loadCan } from "../shapes.js";

async function panels() {
  const { real, wall, cap } = await loadCan();
  const can = (n, shading) => buildCan(n, wall.clone(), cap.clone(), shading);
  return [
    { label: "All smooth", note: "20 sides", object: can(20, "smooth") },
    { label: "All flat", note: "20 sides", object: can(20, "flat") },
    { label: "Split (your can)", note: "20 sides", object: real },
    { label: "All smooth", note: "8 sides", object: can(8, "smooth") },
    { label: "All flat", note: "8 sides", object: can(8, "flat") },
    { label: "Split", note: "8 sides", object: can(8, "split") },
  ];
}

const lesson = {
  id: "hard-and-soft-edges",
  title: "Hard and soft edges",
  intro: "The same can three ways. The triangles never change, only which edges are shaded as smooth or crisp.",
  look: "Compare the rims, then the walls. Which shading hides a low number of sides, and what does flat shading cost in vertices? Here the wall and lid use different materials, so the crisp rim is free. With one material it would add vertices.",
  distances: [2, 5, 10],
  panels,
};

let still = null;
export async function mount(stage) {
  still ??= panels().then((list) => renderStill(list.slice(0, 3).map((p) => p.object)));
  mountCard(stage, await still, lesson);
}
