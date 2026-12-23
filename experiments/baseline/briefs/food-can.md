# Food can: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "food can" and your folder is food-can.

**The detailed model:** experiments/scout/food-can/model.js, 288 triangles, one 512 px texture. Its pictures are experiments/baseline/models/food-can-source-*.png. Judged at 0.6 m, where 1 mm is about 2.5 pixels.

**What it is:** an opened tin of beans, with a rolled rim at both ends, two ribs, a worn paper label, food inside and the cut lid bent up behind.

**Must still show:**
1. The two rolled rims standing out past the label, in the outline.
2. The open top: a rim with a lip you can see over, the food sitting a little below it.
3. The bent-up lid, joined to the rim.
4. The whole label, its tears, the rust and the bean picture, as sharp as now.

**Where I expect the waste:** it has 14 sides and 11 bands from bottom to food. Go through the bands one at a time and ask what each does to the outline. The ribs are the hard question: they are cut 2 to 3 mm deep, so test them in the mesh against painted and in the normal map, and let the near picture decide.

**A fault to fix:** the lid floats just clear of the rim in the pictures. Join it with a short hinge that touches the rim. Keep its angle.
