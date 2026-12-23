# Sandbag: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "sandbag". Your folder is the one you were given.

**The detailed model:** the woven plastic bag, filled, from field-guide/probes/sandbag/build.js (with its spec.json, and field-guide/probes/tools/probe.js for the shared code it calls). 324 triangles, with a 1024 px colour texture and a normal map. That file builds every variant from sizes. You need only this one: write its points and sizes in as plain numbers. Its pictures are experiments/baseline/models/sandbag-source-*.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A flat, heavy pillow lying flat, sagging on the ground, not a box and not a sausage.
2. One end gathered into a tied neck with a flared end; the other end square, with its sewn seam.
3. The woven cloth and soft creases.

**Where I expect the waste:** the underside lies flat on the ground and is cut into many triangles; it is one flat face. The body is an even grid, but its shape changes mostly at the shoulders and the two ends, and hardly at all along its middle. The neck takes 72 for something about 25 pixels thick. The creases are already in the normal map.

**What must come off:** nothing.

**Watch for:** soft shapes show their triangles in the shading before the outline. Set smooth normals from the soft shape, and turn each square's diagonal the way that bulges best. Sandbags are stacked in walls, so the outline from the side and end matters more than from above.
