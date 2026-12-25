# Trailer wheel: baseline

356 triangles, down from 876 (41%).

| Part | Triangles | Shape |
|---|---|---|
| tire | 240 | 20 sides, 6 bands: flange to sidewall, two-piece shoulders, flat crown, ground side |
| rim | 78 | flange band (20), dished cone (20 to 10), flat 10-sided centre |
| rim underside | 38 | shallow dish (20 to 10) and flat centre |

**Into the texture:** the rolled flange lip, the bore collar (a dark rusty ring) and the holes, now cut-outs (`alphaTest`). Both rim faces are one-sided, so you see straight through from either side. The painting and normal map are copied from the detailed model.

**Fault found in the detailed model:** the rim is only on top, so from below the tire is open. The new underside closes it.

**Still different:**
- From low down the bore looks paler and less deep: there is no collar wall.
- The flange lip has less of a ridge up close.
- The lower shoulder is a little more angular.
- Outline: worst 4 px, at the bore, where the cut-out is smaller.

No "under" version (light process). Looks used: 3.
