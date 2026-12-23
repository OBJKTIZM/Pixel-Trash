# Lawn chair: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "lawn chair" and your folder is lawn-chair.

**The detailed model:** the classic variant, open, with plastic arm caps, from field-guide/probes/lawn-chair/build.js (with its spec.json, and field-guide/probes/tools/probe.js for the shared code it calls). 628 triangles; a 1024 px colour texture and a 1024 px one for shine and metal; two materials, the second for the see-through webbing. Its pictures are experiments/baseline/models/lawn-chair-source-*.png. Judged at 2 m, where 1 mm is about 0.74 pixels, so its 25 mm tubes are about 18 pixels wide.

That file builds every variant from sizes. You need only this one, so build it from plain numbers: work out the points its `solve()` gives for the classic, open, and write them in.

**Must still show:**
1. A thin, round-looking bare metal tube frame, its corners bent and not mitred to a point.
2. Seat and back of woven green, white and yellow straps, see-through between them, wrapped round the tubes.
3. Flat white arm rests, resting on the legs, with the back leaning on them.
4. Thin daylight between the parts, as now: legs, seat side, back leg and back frame each beside the next.

**Where I expect the waste:** 8 triangles in the arms are never seen, since each cap lies on its strip. The tubes are 544 of the 628: sides per tube, pieces per bend, and runs that are cut in two where one straight or bent piece would do (each leg and its base brace are one bent tube). Try fewer sides before fewer bend pieces, and judge both in the near picture.

**Watch for:** straps are printed on the tubes as well as the panels. When a tube loses sides, its strip must still wrap once round, and the prints must stay where the panel's straps meet them.
