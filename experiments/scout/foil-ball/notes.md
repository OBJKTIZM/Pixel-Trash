# Foil ball

A crumpled wad of dull grey kitchen foil, about 65 mm across (box 63 x 60 x 56 mm with the flap), squashed flat on its underside so it rests, with a torn flap sticking out of the front-right. 66 triangles, one 512 px colour texture and one 512 px normal map, one `MeshStandardMaterial` (metalness 0.62, roughness 0.6, flat-shaded). The body is a jittered lat-long lattice (8 columns x 4 rings and two poles) with a few dented facets and a flattened base; the flap is two triangles whose ragged tear is a cutout. The texture is layered: faded grey with blotches, fine grain, dirt along the facet edges, grease spots, burn marks, white bloom, scratches. With more time I would make the facets less regular (the lattice still shows) and give the flap a thicker, curled look.

**Scout sheet**
- Silhouette: a lumpy, faceted grey wad with a flat bottom and one small torn flap sticking out sideways; no smooth curve anywhere.
- Must show: the big flat facets meeting at sharp creases, the dark burn and grease spots on dull grey, the ragged torn flap.
- Damage and variants: squashed flat on the bottom, torn flap with a scorched root, burnt and greasy; variants would be a tighter, rounder wad, a wad with two flaps, or a half-unrolled one.
- Hard parts: with only about 64 body triangles the lattice reads a bit like a gem unless the radii are jittered hard; the pole fans needed lowering to avoid a spike; the flap's tear had to be a mask written into the alpha, because canvas compositing alone did not cut it.
- Ways: flat shading for the crumples (the main one), crinkles in a normal map (fine short creases, grain), cutouts for the torn flap; no wind mask or second shape. Triangles: 64 on the body outline and facets, 2 on the flap. Met the 40 to 80 target (66).
- Change: irregular facet layout (not a lat-long grid) so creases run at more angles; a curled, thicker flap; texture seams hidden better at the poles; paint a few more streaks of smoother metal along the creases.
