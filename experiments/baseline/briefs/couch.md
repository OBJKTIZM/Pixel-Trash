# Couch: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "couch". Your folder is the one you were given.

**The detailed model:** experiments/scout/couch/model.js, 2,164 triangles, one 2048 px texture, plus shading stored in the corners' colours (vertex colours). Its pictures are experiments/baseline/models/couch-source-*.png. Judged at 3 m, where 1 mm is about 0.5 pixels. The couch is about 1,050 pixels wide there.

**Must still show:**
1. The low wide box, the two rolled arms with their round spiral ends, the back standing above the seat.
2. Three soft seat cushions, the middle one sunk, and three back cushions, the right one slumped.
3. The damage: the split cushion and the torn arm with foam coming out, the bricks under the missing leg, the broken leg on the ground, the hole in the back.
4. The plaid, the buttons and all the stains, as sharp as now.

**Where I expect the waste:** 711 triangles can never be seen, mostly where cushions press against each other and the frame, and 505 more are flat faces cut too finely. Build only the parts of each cushion that show. The arms' and frame's flat sides are grids: they may have been cut up only to hold the corner shading. If so, put that shading in the texture or in fewer corners. The back cushions are even grids for a gentle curve.

**What must come off:** nothing. The broken leg on the ground stays, as its own mesh.

**Watch for:** the soft shading in the creases is stored in the corners. If you take corners away, the shading smears across the big faces left behind. Move it into the texture where it matters: the gaps between cushions must stay dark. Each cushion must still look soft and separately stuffed.
