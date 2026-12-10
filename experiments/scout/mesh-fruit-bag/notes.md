# Mesh fruit bag

Built: a limp, flattened net sleeve lying along X, closed and gathered at the clip end, wrung into a tight twist at its middle and opening, frayed, at the far end. The faded label band (blue-white, invented fruit print, one bite torn out, a flap hanging, a torn corner), the small ribbed plastic clip and a dried leaf are solid pixels in the same texture; everything else is net as transparent holes. The net is a dusty orange-red, paler where the sun hits, dirt and mildew along the underside and packed into the twist, a tide-marked damp stain, snapped strands, a torn patch, and strands ending at different lengths at the open end. A wind mask (clip 0, free end 1) is carried in the vertex colours.

Check: 66 triangles, one mesh, one material, one 512 texture. Size 290 x 36 x 123 mm against 280 x ? x 120 asked: within a tenth.

With more time: finer net (the 512 texture makes strands about 2.5 mm, a little chunky), a metalnessMap so the clip could be metal, a second shape (the sleeve pulled straight), and a mip-safe net (alphaToCoverage) so it does not thin out at long range.

## Scout sheet
- Silhouette: a long, flat, twisted sleeve of orange net narrowing to a wrung-out waist in the middle, a small clip and a printed paper band at one end, a ragged open mouth at the other.
- Must show: the net holes (you see the ground and shadow through it), the clip and label band at one end, the wrung twist in the middle.
- Damage and variants: stretched and tangled, torn patch, snapped strands, frayed open end, label band bitten and torn, damp stain with a dark rim, mildew-green bloom underneath, a dried leaf caught in the net. Variants to add: a green or yellow bag, a bag with its band gone, a fuller bag still holding fruit.
- Hard parts: 4-point rings give a tent-shaped cross-section, not a true flat double layer; the net has to carry all the colour and wear itself, with the underside darker; strand thickness is a trade-off, since thin strands drop below alpha 0.5 in the mip chain and the net vanishes at range, so they are thick.
- Ways: 4 cutouts (the whole net, the band's torn edges and the frayed end are alpha), 5 motion data (wind mask in vertex colours, the free end flaps; no second shape). No normal map, no flat shading, smooth-lit. Triangles: 56 in the sleeve (7 segments of 4 panels, spent on the twist and the slump), 10 in the clip (5 faces); met the 40 to 80 target at 66.
- Change: finer net and mip-safe alpha, a stretched-straight second shape, a metal clip with a metalness map, and a flatter two-layer cross-section.
