# Lawn deer: notes

876 triangles down to 451, one 1024 px texture as before.

| Part | Triangles |
|---|---|
| Body, neck, head and the tops of the legs | 218 |
| Three whole legs, below the stifle or elbow | 112 |
| Snapped leg: shell 9, hollow 5 | 14 |
| Antlers | 40 |
| Ears | 16 |
| Tail | 16 |
| Stake socket | 5 |
| Rod | 13 |
| Stake | 17 |

The skin is one welded shape with free corners, fitted to the detailed deer and mirrored left to right. Its corners are stored as numbers in the model, with the detailed surface's normals.

**Into the texture:** the thickness of the snapped leg's edge, now a pale line on the inside.

**Fixed:** the detailed tail and antlers stood a little clear of the body. They now sink in.

**Watch for if the skin is changed:** the texture is laid out by flattening neighbouring faces together. If a corner slips behind its neighbour's edge, two faces share one patch and a pale fleck shows.

**Still looks different:**
- The neck meets the back with a slightly sharper bend.
- Hooves have five corners, not six: the front matches, and the heel is squarer.
- The front knees stand out less.
- The outline is up to 12 pixels off seen from high above, probably where the thighs have fewer corners.
