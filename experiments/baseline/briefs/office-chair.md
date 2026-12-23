# Office chair: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "office chair". Your folder is the one you were given.

**The detailed model:** the task chair, lowered, from field-guide/probes/office-chair/build.js (with its spec.json, and field-guide/probes/tools/probe.js for the shared code it calls). 1,324 triangles, with a 1024 px texture. That file builds every variant from sizes. You need only this one: write its points and sizes in as plain numbers. Its pictures are experiments/baseline/models/office-chair-source-*.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. The five-legged star base on small casters.
2. The single column up the middle.
3. A thick padded seat and a separate padded back, with soft rounded edges.
4. The spine joining them behind, and the two T-shaped arms.
5. The lever and mechanism under the seat, seen from low down.

**Where I expect the waste:** the five casters are 500 triangles, and each is about 40 pixels tall. 169 triangles are never seen, and 200 more are flat faces cut too finely. The cushions are 134 each, nearly all in their rounded edges: one bevel with smooth normals may do. Each cushion and its shell always touch, so they can be one shape. The cover hides the column.

**What must come off:** the five casters and the two arms, each its own mesh with nothing missing behind it.

**Watch for:** the chair must look like one designed object, not boxes stacked up: check that the arms, spine, seat and base really join. All parts are near-black, so the shading on the cushion edges is most of what you see. Protect it.
