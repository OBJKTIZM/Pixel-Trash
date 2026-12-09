# What the cup taught

What the cup detail experiment learned (2026-12-08), written for the spec manager to read some day. This is research, not rules: nothing here asks the library to change. The experiment's own record, with its numbers and pictures, is the [README](README.md).

In short: the library's paper cup had 200 triangles and little detail. One generator rebuilt it at four counts, 76, 116, 212 and 284, with one 512 px texture set (colour, normal, roughness) shared by all four. The lid was reshaped four times from the owner's photos. Since 2026-12-08 the library's Paper cup shows it, with a Triangles slider through the four.

## The triangle slider

**Rings carry an object's look; sides only make it rounder.** Today's cup spent its 200 triangles on 20 sides with two rings each. That was all roundness and no profile, so it looked plain. Past about 12 sides the gain is hard to see at arm's length: at 0.6 m on a 1080p screen, 12 sides miss the true circle by about 2 px, 16 by 1 px, and 20 by less. The same triangles spent on rings bought the lid's steps, the ledge, the rim and the sleeve's edge, which are what make it read as a to-go cup.

**A round object's cost can be worked out before it's built.** Each band costs `2 × sides` and each flat disc about `sides`, so a cup with a base and a lid top costs `(2 × bands + 2) × sides − 4`. The four counts planned on paper matched the built ones exactly. This might let a spec give a range of counts and say what each one buys, without anyone building it first.

**One full profile, and each step picks from it.** The generator holds every ring the richest step uses. A step only chooses which rings to keep and how many sides. So each step is a rebuild, not a thinned copy, and the texture layout never moves. This matches the library's agreed triangle steps. It made the slider cheap to build, and the texture fits every step.

**The texture does more than the triangles.** At arm's length the cheapest step, at 76 triangles, read as a cup better than today's 200. The corrugated sleeve, the sip hole, the lid's lettering and its steps were all paint and normal map. The steps above it mostly add outline: rung 3 adds the lid's steps, seen from low down and close up, and rung 4 only rounds them off. The point where more stopped paying was about 212.

**Some shape costs nothing.** The spout, the front of the lid curving up, is made by lifting the front points of two rings that are there anyway, with no new triangles. A spec might separate shape that adds rings from shape that only moves points, since the second kind is free at every step.

**Where a detail goes can follow its size on screen.** At the judging distance a small object gets about 1.5 px per mm.
- Things on the outline, or bigger than about 5 px, earned a place in the mesh: the skirt's overhang, the raised middle, the ledge.
- Things of 1 to 2 px went in the normal map: the skirt's stacked steps, the rounded rims, the sleeve's flutes, the lettering.
- Flat print went in the colour: seams, the emblem, the sip hole's dark mouth.

A 512 px texture gave about 1.8 texels per mm on the cup's wall, a little more than the screen shows at that distance.

**Hidden faces are an easy saving.** A fifth of today's triangles were never seen: the cup's top under the lid, and the lid's underside resting on it.

**The probes' slider fit something that isn't a probe.** The browser's Triangles slider was built for the probes' ladders. It took the cup's four rungs with no new control: each rung needed only a step number, its triangle count and a line saying what it changes. Naming the rung in that line ("rung 2 of 4, 12 sides, the cup 34 and the lid 82") seemed clearer than a bare step number.

## Photo reference

**A description gave the "obvious" lid, which turned out not to be the common one.** The first lid was built from words: a narrow ring with a spout. The owner's photos showed a wide, flat raised middle over a stepped skirt, and a slot in its wall. Cup lids vary more than they seem to, and words didn't catch it.

**Photos set the proportions; the owner's taste set the details.** The second lid followed the photos closely, and lost things the owner had liked: the rim, the slight curve up at the front, and the hole on top. The kept lid takes its shape from the photos and its details from the owner. Where the two disagreed, it was worth asking rather than following the photo.

**A straight side view was the most useful photo.** The third lid looked like a top hat. Its raised middle was about three quarters of the lid's width, where real lids are about nine tenths, and a side view showed that at once. Ratios like that, the raised middle's width against the skirt's, or the overhang against the cup, might be what a spec most needs from a photo. They hold across sizes, where millimetres don't.

**Every reshaping kept the same counts.** All four lids used the same rings, moved to new places, so the slider's steps stayed where they were through every round of feedback. Changing the shape and the triangle budget turned out to be separate jobs.

**Photos also gave the list of small details.** The lettering round the edge, the recycling mark with its plastic code, the vent and the skirt's steps all came from looking closely at the photos. Each then went to the mesh, normal map or colour by its size, as above.

**Photos stay out of the repo.** One photo shows a maker's name, so they are kept locally, ignored by git. The print on the cup is invented. Sizes came from retail listings and are given as ranges.

## Things that went wrong

- **Round bands need a straight strip in the texture.** The lid was first unrolled round its middle, like a top view. With 10 to 16 sides, every ring and the sip hole came out wavy. Only a flat cap can take a top view.
- **Placement needs checking from where it's seen.** A sip hole on the rim's inner slope was hidden behind the spout from the front. It works astride the rim's top.
- **Fine noise in a normal map can read as a flaw.** A faint moulding grain on the lid looked like orange peel and was taken out.

## Left open

- **Is a lid a closure?** The shared lists give a closure, "like a cap", up to 100 triangles of its own. At rung 3 the lid has 130. If lids count as closures, rung 3's lid would need one ring fewer or 10 sides. The library also lists *cup lid* as its own object.
- **Could a spec carry a ladder?** The rungs here are an experiment's own words: which rings each step keeps, and what it moves into the texture. Whether a spec should say this, or leave it to whatever builds the model, is open.
- **The variants were never built.** These are a traveler lid, no lid, other sleeves, the 8 to 20 oz sizes, and damage. They might show whether one profile with steps stretches across a family of cups.
