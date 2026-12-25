# Dumpster: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "dumpster". Your folder is dumpster.

**The detailed model:** experiments/scout/dumpster/model.js, 1,310 triangles, one 2048 px texture, 2 materials. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/dumpster-source-*.png. Judged at 3 m, where 1 mm is about 0.5 pixels.

**Must still show:**
1. A big steel box, tall at the back and sloping down to the front, open on top. You can look into it, down to the floor.
2. The rolled rusty rail round the top, sagging at the front.
3. The one plastic lid standing straight up at the back, with a corner broken off, a skirt round its edge and a crack. The other lid is gone, and its bent pin and stub are left.
4. The hollow fork pocket along each side, one bent at its mouth, one crushed.
5. The three skids under it, sticking out at the front and back.
6. The dents, the rust holes at the foot, "ZEKO", "HOLLOW CREEK", the other prints and all the rust.

**What must come off:** the lid. It is a separate part named "lid" with its origin on the hinge line, and stays one.

**Watch for:** the detailed model pays for shallow dents in walls you see from the front, where only the shading shows them. Keep in the mesh the dents that bend the rail, a corner or the foot, and give the rest to a normal map. The inner walls follow the same dents. The lid runs off the top of the near picture, so check it in the around picture and up close from above.
