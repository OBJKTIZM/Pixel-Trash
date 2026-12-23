# Beer bottle: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "beer bottle". Your folder is the one you were given.

**The detailed model:** the longneck 12 oz, sealed, from field-guide/probes/beer-bottle/build.js (with its spec.json, and field-guide/probes/tools/probe.js for the shared code it calls). 492 triangles, 60 of them the cap, with a 512 px texture and two materials, one of them real see-through glass. That file builds every variant from sizes. You need only this one: write its points and sizes in as plain numbers. Its pictures are experiments/baseline/models/beer-bottle-source-*.png. Judged at 0.6 m, where 1 mm is about 2.5 pixels.

**Must still show:**
1. The straight body, the rounded foot, and the shoulder curving into a long neck.
2. The thick lip with the crimped cap over it.
3. See-through amber glass, with the highlights running down it.
4. Both paper labels, with the print as sharp as now.

**Where I expect the waste:** the glass has a full inside skin (132 triangles), and each label has a plain back seen through the glass. Work out what each really adds to the picture before you keep it: the glass uses transmission, so try the bottle with no inside skin, or with only the part near the liquid line and the base. A label that lies on the glass can be part of the glass's own band if you split it by material, and its back may be a two-sided face. The shoulder curve is the shape everybody knows: spend there.

**What must come off:** the cap, as its own mesh, with the lip still under it when it is gone.

**Watch for:** sort order and flicker between glass and labels. Look from the back and from above too.
