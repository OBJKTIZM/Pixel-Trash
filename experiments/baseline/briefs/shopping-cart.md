# Shopping cart: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "shopping cart". Your folder is the one you were given.

**The detailed model:** the standard cart, seat folded, from field-guide/probes/shopping-cart/build.js (with its spec.json, and field-guide/probes/tools/probe.js for the shared code it calls). 1,246 triangles, with a 1024 px texture and two materials, one for the see-through wire. That file builds every variant from sizes. You need only this one: write its points and sizes in as plain numbers. Its pictures are experiments/baseline/models/shopping-cart-source-*.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A deep see-through wire basket, narrower at the front, on a low frame.
2. The bent side tubes rising at the back to the handle, and the red grip across it.
3. The back gate in its own frame, the child seat and the ad panel.
4. Four small casters that read as wheels in forks.
5. A thin, crisp rim wire round the top of the basket.

**Where I expect the waste:** the casters are 576 triangles of it, each wheel about 90 pixels across. The rim, corner and gate wires are full tubes only 4 to 6 pixels thick, 316 triangles: try 3 sides, or work out which can be a printed line on the wire panels, which already carry wires. Brackets, bumpers and the hinge rod: ask which of them anyone sees at 2 m. The panels themselves are only 2 triangles each, so the see-through texture is the cheapest detail you have.

**What must come off:** the four casters, each its own mesh with nothing missing behind it.

**Watch for:** the wire panels must stay see-through and must not flicker against the rim. Every tube end must still meet what it joins. Look from behind and from low down, not just from the front.
