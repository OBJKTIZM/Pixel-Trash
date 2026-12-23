# Pizza box: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "pizza box". Your folder is the one you were given.

**The detailed model:** the 14 inch box, shut, from field-guide/probes/pizza-box/build.js (with its spec.json, and field-guide/probes/tools/probe.js for the shared code it calls). 82 triangles, with a 1024 px colour texture and a normal map. That file builds every variant from sizes. You need only this one: write its points and sizes in as plain numbers. Its pictures are experiments/baseline/models/pizza-box-source-*.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A wide, flat, sharp-cornered box of plain white board.
2. The lid as its own sheet: a thin line of brown board at its edge and at the box's corners, so it reads as folded cardboard and not a solid block.
3. The half-round thumb notch in the front, dark inside.
4. The red print on the lid.

**Where I expect the waste:** the walls are built as folded board with inside faces and cut edges of their own. Shut, almost none of that shows. Ask what each does at 2 m that a line in the texture can't. The notch takes 28 triangles or more: try it painted. It is about 38 mm across, and board edges 3 mm thick are about 2 pixels.

**What must come off:** nothing. This is the shut state only; the open box would be its own build.

**Watch for:** the lid may stand out past the walls or sit in flush. Look at what the outline does at the corners before you make it one plain box.
