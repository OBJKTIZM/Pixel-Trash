# Plastic strapping: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "plastic strapping". Your folder is plastic-strapping.

**The detailed model:** experiments/scout/plastic-strapping/model.js, 888 triangles, 3 materials, a 1024 x 64 px and a 128 px texture. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/plastic-strapping-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. The thin flat ribbon in about two and a half wide, springy loops that lean and cross, as smooth curves from every side.
2. The ribbon's width turning: broad where it faces you, a thin line where it is seen edge-on.
3. The small bright crimped steel sleeve, with the second strap end poking out past it.
4. The free ends, cut square. The faded green-grey, the ghosted print and the scuffs.

**What must come off:** nothing.

**Watch for:** every piece of the ribbon is outline, so this is about the fewest joints that still make a smooth curve: start near one for every 15 degrees, more where a loop turns tighter, and look at the near picture for corners. Put the joints on the outer side of the curve by a hair, so the loops keep their size. The strap is 12 mm wide, about 9 pixels, with no thickness: keep it one two-sided strip of 2 triangles a piece. Where it is seen edge-on it must not break into dots any more than the detailed one does. The sleeve is about 25 pixels long: a flat box, its teeth painted. The ribbon in the detailed model shows blocky steps from light to dark along its length: smooth them.
