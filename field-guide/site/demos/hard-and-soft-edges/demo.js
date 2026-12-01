/* Hard and soft edges: the same can with three ways of setting its normals, at 20 and 8 sides. */
import { buildCan, loadCan } from "../../shapes.js";

async function panels() {
  const { real, wall, cap } = await loadCan();
  const can = (n, shading) => buildCan(n, wall.clone(), cap.clone(), shading);
  return [
    { label: "All smooth", note: "20 sides", object: can(20, "smooth") },
    { label: "All flat", note: "20 sides", object: can(20, "flat") },
    { label: "Split (original)", note: "20 sides", object: real },
    { label: "All smooth", note: "8 sides", object: can(8, "smooth") },
    { label: "All flat", note: "8 sides", object: can(8, "flat") },
    { label: "Split", note: "8 sides", object: can(8, "split") },
  ];
}

export default {
  title: "Hard and soft edges",
  intro: "The same can three ways. The triangles never change, only which edges are shaded as smooth or crisp.",
  about: "Shading an edge smooth or hard changes how it looks without moving a triangle. Smooth sides hide a low number of segments and hard rims stay crisp, so most round items need both. A hard edge stores its vertices once for each side, which is the cost.",
  notes: "Here the wall and lid use different materials, so the crisp rim is free. With one material it would add vertices.",
  distances: [2, 5, 10],
  panels,
};
