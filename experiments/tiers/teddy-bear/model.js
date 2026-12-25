import * as THREE from "three";

// Teddy bear at four tier steps: "far", "lowest", "one up", "two up". Metres, Y up, facing +Z, sitting on y = 0.
// One description: every soft lump is a smooth, stretched ball (PARTS). A step is a small set of corners on those balls
// (CORNERS), placed by a script to follow the smooth bear's outline from every side, with the faces buried in a
// neighbour left out. Shading and the place in the texture come from the smooth ball, so all steps share one texture.
// The far step is the same with four to six corners a lump: flat ears (one triangle each side), a muzzle open at the back, no arms.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const frame = (p, r = [0, 0, 0], order = "XYZ") => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], order)), V(1, 1, 1));

// ---------- The bear: smooth lumps ----------
// size: half width, height, depth. taper: [along y, along z], how much the sides swell toward the + end. sole: where the foot is cut flat. seat: where the body is, underneath.
// charts: how the lump is laid flat in the 1024 px atlas: [facing, how far round it reaches in degrees, x, y, size].

const HEAD = frame([0, 0.402, 0.03], [0.07, -0.12, 0.15]);
const inHead = (p, r) => HEAD.clone().multiply(frame(p, r));
const arm = (side, rx, rz) => frame(V(side * 0.116, 0.282, 0.016).add(V(0, -0.076, 0).applyEuler(new THREE.Euler(rx, 0, rz))).toArray(), [rx, 0, rz]);
const leg = (side) => frame([side * 0.103, 0.066, 0.118], [-0.3, side * 0.32, 0], "YXZ");

export const PARTS = {
  body: { size: [0.142, 0.166, 0.128], taper: [-0.16, 0], seat: 0.88, frame: frame([0, 0.172, -0.012], [0.12, 0, 0]), charts: [["+z", 125, 352, 0, 352], ["-z", 125, 704, 0, 320]] },
  head: { size: [0.118, 0.1, 0.1], taper: [-0.07, 0], frame: HEAD, charts: [["+z", 125, 0, 0, 352], ["-z", 125, 0, 352, 256]] },
  muzzle: { size: [0.054, 0.043, 0.056], taper: [-0.1, 0], frame: inHead([0, -0.031, 0.086], [0.1, 0, 0]), charts: [["+z", 140, 832, 352, 192]] },
  "left ear": { size: [0.047, 0.047, 0.024], taper: [0, 0], frame: inHead([0.079, 0.072, -0.002], [0, 0.5, 0]), charts: [["+z", 120, 448, 640, 160], ["-z", 120, 768, 640, 160]] },
  "right ear": { size: [0.046, 0.041, 0.024], taper: [0, 0], frame: inHead([-0.084, 0.067, -0.002], [0.1, -0.35, 0.4]), charts: [["+z", 120, 608, 640, 160], ["-z", 120, 768, 640, 160]] },
  "left arm": { size: [0.049, 0.092, 0.048], taper: [-0.12, 0], frame: arm(1, -0.85, 0.28), charts: [["+z", 125, 0, 640, 224], ["-z", 125, 0, 864, 160]] },
  "right arm": { size: [0.049, 0.092, 0.048], taper: [-0.12, 0], frame: arm(-1, -0.2, -0.75), charts: [["+z", 125, 224, 640, 224], ["-z", 125, 160, 864, 160]] },
  "left leg": { size: [0.064, 0.06, 0.107], taper: [0, 0.1], sole: 0.86, frame: leg(1), charts: [["+z", 130, 256, 352, 288], ["-z", 130, 736, 896, 128]] },
  "right leg": { size: [0.064, 0.06, 0.107], taper: [0, 0.1], sole: 0.86, mirrorOf: "left leg", frame: leg(-1), charts: [["+z", 130, 544, 352, 288], ["-z", 130, 864, 896, 128]] },
  nose: { size: [0.024, 0.017, 0.016], taper: [0.18, 0], frame: inHead([0, -0.018, 0.137], [0.15, 0, 0]), charts: [["+z", 140, 832, 544, 96]] },
  eye: { size: [0.0155, 0.0155, 0.011], taper: [0, 0], frame: inHead([0.0505, 0.029, 0.0825], [-0.2, 0.42, 0]), charts: [["+z", 140, 928, 544, 96]] },
  tail: { size: [0.036, 0.034, 0.036], taper: [0, 0], frame: frame([0, 0.078, -0.135]), charts: [["-z", 150, 448, 800, 160]] },
};
const RIBBON = [608, 800, 320, 96], TUFT = [608, 896, 128];
const LUMPS = Object.keys(PARTS);

// The point on a lump that a direction d (unit length) stands for.
export function surface(part, d) {
  const { size: [a, b, c], taper: [ty, tz], sole, seat } = part, w = 1 + ty * d.y, k = 1 + tz * d.z;
  const z = sole && d.z > sole ? sole + 0.25 * (d.z - sole) : d.z;
  const y = seat && d.y < -seat ? -seat + 0.35 * (d.y + seat) : d.y;
  return V(a * d.x * w * k, b * y * k, c * z * w);
}
const round = (part) => ({ ...part, sole: 0, seat: 0 });
export function normal(part, d) {
  const p = round(part), t = Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0), u = t.cross(d).normalize(), v = d.clone().cross(u), e = 1e-3;
  const at = (q, s) => surface(p, d.clone().addScaledVector(q, s).normalize());
  return at(u, e).sub(at(u, -e)).cross(at(v, e).sub(at(v, -e))).normalize();
}
// Closed convex skin round a few points, as triangles facing out.
export function hull(P) {
  const n = P.length, faces = [], ab = V(), ac = V();
  const face = (a, b, c) => { const N = ab.subVectors(P[b], P[a]).clone().cross(ac.subVectors(P[c], P[a])); const L = N.length() || 1; return { t: [a, b, c], x: N.x / L, y: N.y / L, z: N.z / L, d: N.dot(P[a]) / L }; };
  const above = (f, p) => f.x * p.x + f.y * p.y + f.z * p.z - f.d;
  let i3 = 3, f0 = face(0, 1, 2);
  while (i3 < n && Math.abs(above(f0, P[i3])) < 1e-7) i3++;
  if (i3 >= n) return [];
  const [a, b, c] = above(f0, P[i3]) > 0 ? [0, 2, 1] : [0, 1, 2];
  faces.push(face(a, b, c), face(a, i3, b), face(b, i3, c), face(c, i3, a));
  for (let i = 3; i < n; i++) {
    if (i === i3) continue;
    const seen = faces.filter((f) => above(f, P[i]) > 1e-8);
    if (!seen.length) continue;
    const edges = new Set(seen.flatMap(({ t }) => [`${t[0]},${t[1]}`, `${t[1]},${t[2]}`, `${t[2]},${t[0]}`]));
    for (const f of seen) faces.splice(faces.indexOf(f), 1);
    for (const e of edges) { const [p, q] = e.split(",").map(Number); if (!edges.has(`${q},${p}`)) faces.push(face(p, q, i)); }
  }
  return faces.map((f) => f.t);
}

// ---------- The steps: p = corners as [direction x, y, z, how far out], in thousandths; t = triangles ----------

const CORNERS = /*CORNERS*/{
  "far": {
    "body": { p: [[0,-881,474,1400],[0,999,47,1500],[957,-204,-205,1400],[-957,-204,-205,1400]], t: [[0,2,1],[0,3,2],[2,3,1],[1,3,0]] },
    "head": { p: [[0,-899,439,1400],[0,-183,-983,1400],[0,976,220,1400],[990,-102,-94,1400],[-990,-102,-94,1400]], t: [[0,3,2],[2,3,1],[1,3,0],[0,2,4],[2,1,4],[1,0,4]] },
    "muzzle": { p: [[0,-358,934,1250],[0,-850,-527,1500],[786,618,20,1500],[-786,618,20,1500]], t: [[0,1,2],[0,3,1],[2,3,0]] },
    "left ear": { p: [[-780,640,90,1250],[780,640,90,1250],[0,-1000,60,1300],[-780,640,-90,1250],[780,640,-90,1250],[0,-1000,-60,1300]], t: [[0,2,1],[3,4,5]] },
    "right ear": { p: [[-780,640,90,1250],[780,640,90,1250],[0,-1000,60,1300],[-780,640,-90,1250],[780,640,-90,1250],[0,-1000,-60,1300]], t: [[0,2,1],[3,4,5]] },
    "left leg": { p: [[673,-640,370,1400],[-568,-615,-547,1400],[-258,438,861,1400],[193,840,-508,1500]], t: [[0,2,1],[0,3,2],[2,3,1],[1,3,0]] },
  },
  "lowest": {
    "body": { p: [[0,-85,-996,1065],[0,-855,-518,1065],[394,710,-584,1065],[-394,710,-584,1065],[496,-672,550,1284],[-496,-672,550,1284],[918,86,-387,1065],[-918,86,-387,1065],[517,845,136,1065],[-517,845,136,1065],[779,-538,-322,1065],[-779,-538,-322,1065],[648,241,723,1065],[-648,241,723,1065]], t: [[0,3,2],[1,4,5],[0,2,6],[3,0,7],[2,3,8],[6,2,8],[3,7,9],[8,3,9],[1,0,10],[0,6,10],[4,1,10],[6,4,10],[0,1,11],[7,0,11],[1,5,11],[5,7,11],[5,4,12],[4,6,12],[6,8,12],[8,9,12],[7,5,13],[9,7,13],[5,12,13],[12,9,13]] },
    "head": { p: [[0,-341,940,1281],[0,809,588,1065],[0,983,-182,1065],[0,-120,-993,1065],[0,-966,-260,1500],[869,-325,374,1065],[-869,-325,374,1065],[825,563,56,1208],[-825,563,56,1208],[866,-265,-424,1065],[-866,-265,-424,1065],[429,309,849,1030],[-429,309,849,1030],[458,397,-795,1065],[-458,397,-795,1065]], t: [[5,0,4],[4,0,6],[2,1,7],[1,2,8],[5,4,9],[4,3,9],[7,5,9],[3,4,10],[4,6,10],[6,8,10],[0,5,11],[5,7,11],[1,0,11],[7,1,11],[0,1,12],[1,8,12],[6,0,12],[8,6,12],[2,7,13],[7,9,13],[9,3,13],[8,2,14],[3,10,14],[10,8,14],[2,13,14],[13,3,14]] },
    "muzzle": { p: [[0,400,917,1190],[319,-573,755,1080],[-319,-573,755,1080],[330,-944,-20,1120],[-330,-944,-20,1120],[837,2,547,1105],[-837,2,547,1105],[947,-319,-23,1079],[-947,-319,-23,1079],[528,839,-130,1309],[-528,839,-130,1309]], t: [[0,2,1],[2,3,1],[3,2,4],[0,1,5],[2,0,6],[1,3,7],[5,1,7],[4,2,8],[2,6,8],[3,4,9],[7,3,9],[0,5,9],[5,7,9],[6,0,10],[0,9,10],[8,6,10],[4,8,10],[9,4,10]] },
    "left ear": { p: [[219,919,-329,1090],[-323,897,301,1090],[755,615,226,1090],[-870,146,-471,1500],[-295,95,951,1065],[975,-11,-223,1089],[368,-815,447,1497]], t: [[0,1,2],[0,3,1],[1,3,4],[2,1,4],[3,0,5],[0,2,5],[2,4,6],[5,2,6],[4,3,6],[3,5,6]] },
    "right ear": { p: [[93,995,-38,1090],[-331,795,508,1065],[-886,452,-102,1090],[709,573,-411,1090],[-448,119,886,1065],[755,-3,655,1500],[-102,-95,-990,1500],[-882,-470,25,1090]], t: [[0,2,1],[1,2,4],[3,0,5],[0,1,5],[1,4,5],[0,3,6],[2,0,6],[3,5,6],[4,2,7],[2,6,7],[5,4,7],[6,5,7]] },
    "left arm": { p: [[-702,674,232,1500],[528,799,288,1090],[388,-59,920,1090],[-141,-283,-949,1065],[139,-848,512,1090],[-836,-548,-5,1065],[56,-927,-371,1090],[957,-224,-182,1090]], t: [[0,2,1],[1,3,0],[0,3,5],[2,0,5],[4,2,5],[4,5,6],[5,3,6],[3,1,7],[6,3,7],[1,2,7],[2,4,7],[4,6,7]] },
    "right arm": { p: [[416,873,-254,1500],[-713,659,239,1090],[-843,-204,497,1090],[-789,-123,-602,1090],[981,-107,-161,1090],[-498,-859,121,1090],[308,-855,417,1090],[491,-791,-366,1090]], t: [[0,3,1],[1,3,2],[2,3,5],[0,1,6],[1,2,6],[4,0,6],[2,5,6],[3,0,7],[0,4,7],[5,3,7],[4,6,7],[6,5,7]] },
    "left leg": { p: [[-76,997,2,1090],[394,523,756,1090],[697,220,-682,1065],[-864,102,493,1065],[-771,-21,-637,1065],[945,-245,217,1090],[-44,-836,-547,1089],[334,-362,870,1090],[-433,-625,650,1090],[228,-943,241,1090]], t: [[0,1,2],[0,3,1],[3,0,4],[0,2,4],[2,1,5],[4,2,6],[2,5,6],[1,3,7],[5,1,7],[3,4,8],[4,6,8],[7,3,8],[6,5,9],[5,7,9],[7,8,9],[8,6,9]] },
  },
  "one up": {
    "body": { p: [[0,273,962,1065],[0,292,-956,1046],[0,-372,-928,1065],[0,-871,-491,1033],[0,-912,409,1036],[413,638,-651,1058],[-413,638,-651,1058],[556,-828,-72,1059],[-556,-828,-72,1059],[624,-11,-782,1065],[-624,-11,-782,1065],[200,966,167,1210],[-200,966,167,1210],[459,-589,-665,1063],[-459,-589,-665,1063],[525,-462,715,1204],[-525,-462,715,1204],[918,339,206,1128],[-918,339,206,1128],[911,-342,-231,1058],[-911,-342,-231,1058]], t: [[5,1,6],[4,3,7],[3,4,8],[1,5,9],[2,1,9],[1,2,10],[6,1,10],[5,6,11],[0,11,12],[11,6,12],[3,2,13],[7,3,13],[2,9,13],[2,3,14],[3,8,14],[10,2,14],[4,7,15],[8,4,16],[4,15,16],[15,0,16],[9,5,17],[5,11,17],[11,0,17],[0,15,17],[6,10,18],[12,6,18],[0,12,18],[16,0,18],[7,13,19],[13,9,19],[9,17,19],[15,7,19],[17,15,19],[10,14,20],[14,8,20],[18,10,20],[8,16,20],[16,18,20]] },
    "head": { p: [[0,347,938,1065],[0,934,358,1061],[0,609,-794,1065],[0,-133,-991,1065],[0,-750,-661,1065],[525,-171,834,1065],[-525,-171,834,1065],[359,-850,384,1065],[-359,-850,384,1065],[572,618,539,1065],[-572,618,539,1065],[406,883,-237,1065],[-406,883,-237,1065],[655,-623,-427,1065],[-655,-623,-427,1065],[962,143,231,1065],[-962,143,231,1065],[832,116,-542,1065],[-832,116,-542,1065],[865,-463,193,1065],[-865,-463,193,1065]], t: [[5,0,6],[5,6,7],[4,7,8],[7,6,8],[0,5,9],[1,0,9],[0,1,10],[6,0,10],[1,9,11],[10,1,12],[1,11,12],[11,2,12],[4,3,13],[7,4,13],[3,4,14],[4,8,14],[9,5,15],[11,9,15],[6,10,16],[10,12,16],[3,2,17],[13,3,17],[2,11,17],[11,15,17],[2,3,18],[3,14,18],[12,2,18],[16,12,18],[5,7,19],[15,5,19],[7,13,19],[13,17,19],[17,15,19],[8,6,20],[6,16,20],[14,8,20],[16,18,20],[18,14,20]] },
    "muzzle": { p: [[0,944,330,1117],[345,-530,774,1111],[-345,-530,774,1111],[330,-944,-20,1120],[-330,-944,-20,1120],[593,358,721,1120],[-593,358,721,1120],[865,-362,348,1080],[-865,-362,348,1080],[794,301,-528,1500],[-794,301,-528,1500]], t: [[2,3,1],[3,2,4],[2,1,5],[2,5,6],[5,0,6],[1,3,7],[5,1,7],[4,2,8],[2,6,8],[3,4,9],[7,3,9],[0,5,9],[5,7,9],[6,0,10],[8,6,10],[4,8,10],[9,4,10],[0,9,10]] },
    "left ear": { p: [[276,911,-307,1090],[-412,892,187,1090],[350,771,532,1090],[-590,192,-784,1500],[848,529,15,1055],[872,-54,487,1090],[-805,293,516,1090],[99,-345,933,1090],[877,-83,-473,1090],[598,-800,39,1140]], t: [[0,1,2],[0,3,1],[0,2,4],[4,2,5],[1,3,6],[2,1,6],[5,2,7],[2,6,7],[3,0,8],[0,4,8],[4,5,8],[6,3,9],[7,6,9],[5,7,9],[8,5,9],[3,8,9]] },
    "right ear": { p: [[192,938,288,1090],[-493,668,557,1090],[-239,879,-412,1090],[-948,317,-26,1090],[608,732,-307,1065],[-262,-178,948,1090],[951,150,271,1090],[-423,-162,-891,1090],[530,208,-822,1065],[-778,-618,111,1190]], t: [[0,2,1],[2,3,1],[2,0,4],[1,3,5],[0,1,5],[4,0,6],[0,5,6],[3,2,7],[2,4,8],[7,2,8],[4,6,8],[5,3,9],[3,7,9],[6,5,9],[7,8,9],[8,6,9]] },
    "left arm": { p: [[-617,773,-147,1482],[351,906,238,1065],[901,433,0,1090],[-753,-49,656,1065],[295,389,873,1090],[680,105,-726,1090],[780,-306,546,1090],[-5,-363,932,1090],[-543,-320,-776,1090],[212,-894,395,1090],[-546,-812,207,1090],[25,-904,-426,1090],[792,-571,-217,1090]], t: [[0,3,4],[1,0,4],[2,1,4],[0,1,5],[1,2,5],[2,4,6],[4,3,7],[6,4,7],[3,0,8],[0,5,8],[6,7,9],[7,3,10],[9,7,10],[3,8,10],[8,5,11],[9,10,11],[10,8,11],[5,2,12],[2,6,12],[11,5,12],[6,9,12],[9,11,12]] },
    "right arm": { p: [[-27,438,-899,1065],[284,957,62,1090],[-436,823,365,1084],[-871,101,480,1090],[-794,486,-366,1090],[491,-32,871,1090],[-713,-401,-575,1090],[914,348,-210,1500],[-732,-611,302,1090],[431,-422,-797,1090],[44,-834,549,1090],[-188,-941,-281,1090],[620,-783,-55,1090]], t: [[2,1,4],[1,0,4],[3,2,4],[2,3,5],[1,2,5],[3,4,6],[4,0,6],[0,1,7],[1,5,7],[3,6,8],[6,0,9],[0,7,9],[5,3,10],[3,8,10],[8,6,11],[10,8,11],[6,9,11],[7,5,12],[5,10,12],[9,7,12],[10,11,12],[11,9,12]] },
    "left leg": { p: [[-28,962,272,1065],[-85,658,749,1090],[719,630,293,1090],[-749,662,-29,1090],[200,715,-670,1337],[527,156,835,1065],[871,-59,-488,1064],[-962,-273,7,1090],[-616,66,785,1090],[-157,-245,-957,1089],[901,-174,398,1090],[-143,-872,-468,1090],[289,-546,786,1065],[651,-743,-156,1090],[-437,-618,653,1090],[53,-962,269,1065]], t: [[0,1,2],[0,3,1],[3,0,4],[0,2,4],[2,1,5],[4,2,6],[1,3,8],[3,7,8],[5,1,8],[3,4,9],[7,3,9],[4,6,9],[2,5,10],[6,2,10],[7,9,11],[5,8,12],[10,5,12],[9,6,13],[11,9,13],[6,10,13],[10,12,13],[8,7,14],[12,8,14],[7,11,14],[11,13,15],[14,11,15],[13,12,15],[12,14,15]] },
    "nose": { p: [[0,940,341,1119],[525,302,795,1120],[-525,302,795,1120],[442,670,-597,1120],[-442,670,-597,1120],[547,-726,417,1120],[-547,-726,417,1120],[980,189,-60,1120],[-980,189,-60,1120]], t: [[0,2,1],[0,3,4],[1,2,5],[4,3,5],[4,5,6],[5,2,6],[3,0,7],[0,1,7],[1,5,7],[5,3,7],[2,0,8],[0,4,8],[4,6,8],[6,2,8]] },
  },
  "two up": {
    "body": { p: [[0,451,892,1063],[0,918,398,1067],[0,-68,-998,1025],[0,-586,-810,1068],[0,-913,-407,1038],[0,-809,587,1065],[0,-267,964,1065],[534,170,828,1065],[-534,170,828,1065],[328,402,-855,1055],[-328,402,-855,1055],[555,-824,116,1054],[-555,-824,116,1054],[659,664,353,1062],[-659,664,353,1062],[593,-198,-780,1065],[-593,-198,-780,1065],[652,-456,605,1077],[-652,-456,605,1077],[382,865,-325,1065],[-382,865,-325,1065],[488,-721,-493,1047],[-488,-721,-493,1047],[964,0,266,1050],[-964,0,266,1050],[870,335,-362,1065],[-870,335,-362,1065],[896,-387,-215,1058],[-896,-387,-215,1058]], t: [[7,0,6],[6,0,8],[9,2,10],[5,4,11],[4,5,12],[0,7,13],[1,0,13],[0,1,14],[8,0,14],[3,2,15],[2,9,15],[2,3,16],[10,2,16],[7,6,17],[6,5,17],[5,11,17],[5,6,18],[12,5,18],[6,8,18],[9,10,19],[1,13,19],[19,10,20],[14,1,20],[1,19,20],[4,3,21],[11,4,21],[3,15,21],[3,4,22],[4,12,22],[16,3,22],[13,7,23],[7,17,23],[8,14,24],[18,8,24],[15,9,25],[9,19,25],[19,13,25],[13,23,25],[10,16,26],[20,10,26],[14,20,26],[24,14,26],[17,11,27],[23,17,27],[11,21,27],[21,15,27],[15,25,27],[25,23,27],[12,18,28],[18,24,28],[16,22,28],[22,12,28],[24,26,28],[26,16,28]] },
    "head": { p: [[0,329,944,1065],[0,932,362,1065],[0,927,-376,1046],[0,-31,-1000,1039],[0,-673,-739,1065],[519,-180,836,1065],[-519,-180,836,1065],[377,475,-795,1065],[-377,475,-795,1065],[305,-835,458,1058],[-305,-835,458,1058],[551,549,629,1057],[-551,549,629,1057],[533,-347,-772,1065],[-533,-347,-772,1065],[643,765,-33,1107],[-643,765,-33,1107],[480,-842,-247,1065],[-480,-842,-247,1065],[951,62,301,1065],[-951,62,301,1065],[873,171,-456,1059],[-873,171,-456,1059],[779,-548,305,1053],[-779,-548,305,1053],[913,-335,-235,1049],[-913,-335,-235,1049]], t: [[5,0,6],[2,7,8],[7,3,8],[5,6,9],[9,6,10],[0,5,11],[1,0,11],[0,1,12],[6,0,12],[4,3,13],[3,7,13],[3,4,14],[8,3,14],[2,1,15],[1,11,15],[7,2,15],[1,2,16],[12,1,16],[2,8,16],[9,10,17],[4,13,17],[14,4,18],[4,17,18],[17,10,18],[11,5,19],[15,11,19],[6,12,20],[12,16,20],[13,7,21],[7,15,21],[15,19,21],[8,14,22],[16,8,22],[20,16,22],[5,9,23],[19,5,23],[9,17,23],[10,6,24],[6,20,24],[18,10,24],[17,13,25],[13,21,25],[23,17,25],[21,19,25],[19,23,25],[14,18,26],[22,14,26],[20,22,26],[24,20,26],[18,24,26]] },
    "muzzle": { p: [[0,-570,822,1074],[0,679,-735,1500],[0,-994,108,1120],[450,98,888,1113],[-450,98,888,1113],[387,825,412,1091],[-387,825,412,1091],[745,-636,-203,1089],[-745,-636,-203,1089],[671,-584,457,1096],[-671,-584,457,1096],[972,185,148,1120],[-972,185,148,1120]], t: [[0,3,4],[4,3,5],[4,5,6],[5,1,6],[1,7,8],[7,2,8],[3,0,9],[0,2,9],[2,7,9],[2,0,10],[8,2,10],[0,4,10],[1,5,11],[7,1,11],[5,3,11],[3,9,11],[9,7,11],[6,1,12],[1,8,12],[4,6,12],[10,4,12],[8,10,12]] },
    "left ear": { p: [[357,890,-283,1090],[-251,899,358,1090],[-333,877,-347,1055],[491,673,554,1090],[-856,517,-20,1065],[877,480,35,1048],[-267,-56,-962,1500],[866,-131,482,1090],[-645,-132,753,1235],[-30,20,999,1065],[870,-61,-490,1090],[677,-715,-176,1090],[370,-595,713,1065]], t: [[0,2,1],[1,3,0],[1,2,4],[0,3,5],[2,0,6],[4,2,6],[5,3,7],[1,4,8],[4,6,8],[3,1,9],[1,8,9],[7,3,9],[0,5,10],[6,0,10],[5,7,10],[8,6,11],[6,10,11],[10,7,11],[7,9,12],[11,7,12],[9,8,12],[8,11,12]] },
    "right ear": { p: [[237,947,218,1065],[-331,798,503,1065],[-195,879,-435,1090],[-830,556,45,1065],[601,731,-324,1065],[-480,63,875,1089],[974,213,-72,1065],[-954,-64,291,1054],[-302,-83,-950,1090],[560,-195,805,1294],[-892,-105,-439,1090],[498,223,-838,1065],[-298,-945,136,1487]], t: [[0,2,1],[2,3,1],[2,0,4],[1,3,5],[4,0,6],[5,3,7],[0,1,9],[1,5,9],[6,0,9],[3,2,10],[2,8,10],[7,3,10],[2,4,11],[8,2,11],[4,6,11],[5,7,12],[9,5,12],[10,8,12],[7,10,12],[11,6,12],[8,11,12]] },
    "left arm": { p: [[-405,905,128,1065],[141,859,-492,1090],[296,891,345,1075],[877,480,10,1090],[-277,533,799,1090],[-137,47,-989,1090],[-951,309,2,1202],[515,278,811,1074],[840,-163,-517,1087],[-686,-301,662,1090],[853,-304,425,1090],[84,-332,939,1083],[-649,-585,-487,1090],[194,-587,-786,1090],[224,-776,589,1079],[-488,-811,323,1084],[-89,-974,-209,1057],[588,-800,-117,1090]], t: [[0,2,1],[2,3,1],[2,0,4],[0,1,6],[1,5,6],[4,0,6],[3,2,7],[2,4,7],[1,3,8],[5,1,8],[4,6,9],[3,7,10],[8,3,10],[7,4,11],[4,9,11],[10,7,11],[6,5,12],[9,6,12],[5,8,13],[12,5,13],[10,11,14],[11,9,15],[14,11,15],[9,12,15],[12,13,16],[15,12,16],[14,15,16],[8,10,17],[13,8,17],[16,13,17],[10,14,17],[14,16,17]] },
    "right arm": { p: [[289,850,-439,1139],[-89,922,378,1090],[-374,84,-924,1090],[772,353,529,1090],[-564,751,-343,1088],[-31,268,963,1090],[-759,529,380,1065],[865,279,-417,1244],[-768,-157,621,1065],[-987,30,-159,1090],[129,-558,820,1090],[-735,-518,-438,1053],[877,-437,198,1090],[-735,-616,284,1064],[479,-633,-609,1090],[-253,-931,262,1046],[-281,-868,-410,1065],[336,-940,65,1057]], t: [[1,3,0],[0,2,4],[1,0,4],[3,1,5],[1,4,6],[5,1,6],[0,3,7],[2,0,7],[5,6,8],[4,2,9],[6,4,9],[8,6,9],[3,5,10],[5,8,10],[9,2,11],[7,3,12],[3,10,12],[8,9,13],[9,11,13],[10,8,13],[2,7,14],[7,12,14],[10,13,15],[11,2,16],[2,14,16],[13,11,16],[15,13,16],[12,10,17],[10,15,17],[14,12,17],[15,16,17],[16,14,17]] },
    "left leg": { p: [[24,978,207,1069],[-47,625,779,1083],[682,625,379,1084],[-688,716,119,1090],[333,802,-496,1090],[512,193,837,1043],[-864,92,-495,1082],[950,225,-217,1076],[-625,170,762,1090],[-985,-64,162,1090],[414,-116,-903,1090],[-182,-410,894,1044],[-313,-355,-881,1065],[901,-160,402,1090],[-655,-473,589,1042],[111,-797,-594,1055],[358,-503,787,1045],[-681,-718,-144,1090],[781,-557,-282,1090],[-195,-832,519,1073],[518,-803,296,1048],[57,-998,-16,1040]], t: [[0,1,2],[0,3,1],[3,0,4],[0,2,4],[2,1,5],[3,4,6],[4,2,7],[1,3,8],[3,6,9],[8,3,9],[4,7,10],[5,1,11],[1,8,11],[6,4,12],[4,10,12],[2,5,13],[7,2,13],[8,9,14],[11,8,14],[12,10,15],[5,11,16],[13,5,16],[9,6,17],[6,12,17],[14,9,17],[12,15,17],[10,7,18],[15,10,18],[7,13,18],[11,14,19],[16,11,19],[14,17,19],[13,16,20],[18,13,20],[16,19,20],[17,15,21],[19,17,21],[15,18,21],[18,20,21],[20,19,21]] },
    "nose": { p: [[0,929,369,1120],[478,53,877,1120],[-478,53,877,1120],[418,675,-608,1120],[-418,675,-608,1120],[515,-785,344,1120],[-515,-785,344,1120],[794,564,227,1120],[-794,564,227,1120],[889,-154,-431,1120],[-889,-154,-431,1120]], t: [[0,2,1],[0,3,4],[1,2,5],[5,2,6],[3,0,7],[0,1,7],[1,5,7],[2,0,8],[0,4,8],[6,2,8],[4,3,9],[3,7,9],[7,5,9],[6,8,10],[8,4,10],[4,9,10]] },
    "eye": { p: [[181,964,-195,1090],[83,696,713,1090],[-693,721,11,1090],[895,420,-148,1088],[-327,-104,939,1090],[896,-402,189,1090],[-989,-146,18,1090],[-496,-812,307,1090],[325,-903,280,1090]], t: [[0,2,1],[1,3,0],[1,2,4],[3,1,5],[1,4,5],[0,3,6],[2,0,6],[4,2,6],[4,6,7],[3,5,8],[6,3,8],[7,6,8],[5,4,8],[4,7,8]] },
    "tail": { p: [[524,810,-264,1090],[-436,892,-120,1090],[-335,360,-871,1090],[981,-56,-188,1090],[-995,41,93,1090],[327,-438,-838,1090],[-426,-751,505,1090],[-535,-651,-539,1090],[206,-976,-65,1090]], t: [[0,2,1],[1,2,4],[0,3,5],[2,0,5],[3,0,6],[0,1,6],[1,4,6],[4,2,7],[2,5,7],[6,4,7],[5,3,8],[3,6,8],[6,7,8],[7,5,8]] },
  },
}/*END*/;

// ---------- Laying the lumps flat ----------

const SIZE = 1024, rad = Math.PI / 180;
function chart([facing, reach, x, y, s]) {
  const f = facing === "+z" ? 1 : -1, R = s / 2 - 2, cx = x + s / 2, cy = y + s / 2, per = R / (reach * rad);   // pixels for each radian
  return {
    f, x, y, s, reach: reach * rad, per,
    turn: (d) => Math.acos(THREE.MathUtils.clamp(d.z * f, -1, 1)),
    px(d) { const a = this.turn(d), h = Math.hypot(d.x, d.y) || 1; return [cx + (per * a * d.x * f) / h, cy - (per * a * d.y) / h]; },
    dir(px, py) { const dx = px - cx, dy = cy - py, r = Math.hypot(dx, dy), a = Math.min(r / per, this.reach), s = Math.sin(a) / (r || 1); return V(dx * s * f, dy * s, Math.cos(a) * f); },
  };
}

// ---------- Paint ----------

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z);
  let r = 0;
  for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = i >> 2; r += hash(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); }
  return r;
}
const step01 = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const FUR = [190, 126, 68], CREAM = [238, 208, 156], RED = [200, 34, 36], INK = [30, 22, 20], PRINT = [96, 58, 36], FLUFF = [240, 230, 206];
const BASE = { muzzle: CREAM, nose: INK, eye: INK, tail: FUR };
const NECK = 0.69;   // the ribbon covers the body above this height, as a share of its half height
const BOW = 0.102;   // the bow's height on the body, metres above its middle
const SOFT = ["body", "head", "muzzle", "left ear", "right ear", "left arm", "right arm", "left leg", "right leg", "tail"];

const drawn = {};
function textures(clean) {
  const key = clean ? "clean" : "worn";
  if (drawn[key]) return drawn[key];
  const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const [colour, g] = canvas(), [height, h] = canvas(), sheets = [];
  h.fillStyle = "#808080"; h.fillRect(0, 0, SIZE, SIZE); h.lineCap = g.lineCap = "round"; h.lineJoin = g.lineJoin = "round";
  const done = new Set();
  for (const name of LUMPS) for (const c of PARTS[name].charts) { const k = c.slice(2).join(); if (!done.has(k)) { done.add(k); sheets.push({ name, part: PARTS[name], c: chart(c) }); } }
  const on = (name, facing = 1) => sheets.find((s) => s.name === name && s.c.f === facing);
  const cell = ({ c }, fn) => { for (const q of [g, h]) { q.save(); q.beginPath(); q.rect(c.x, c.y, c.s, c.s); q.clip(); } fn(); g.restore(); h.restore(); };
  // Every pixel of a lump: fn gets the colour so far, the direction and the place in the world
  const pixels = (names, fn) => {
    for (const s of sheets.filter((q) => names.includes(q.name))) {
      const { x, y, s: n } = s.c, img = g.getImageData(x, y, n, n), D = img.data;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = (j * n + i) * 4, d = s.c.dir(x + i + 0.5, y + j + 0.5), p = surface(s.part, d).applyMatrix4(s.part.frame), out = fn([D[k], D[k + 1], D[k + 2]], d, p, s);
        D[k] = out[0]; D[k + 1] = out[1]; D[k + 2] = out[2]; D[k + 3] = 255;
      }
      g.putImageData(img, x, y);
    }
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Places on the front (or back) of a lump, given across and up in metres; drawing them follows its curve
  const place = (s, x, y) => { const { size: [a, b], taper: [ty] } = s.part, dy = THREE.MathUtils.clamp(y / b, -0.99, 0.99), dx = x / (a * (1 + ty * dy)), z = Math.sqrt(Math.max(0.0004, 1 - dx * dx - dy * dy)); return s.c.px(V(dx, dy, z * s.c.f).normalize()); };
  const path = (q, s, pts, close) => { q.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; if (!close && i === pts.length - 1) { q.lineTo(...place(s, x, y)); return; } for (let t = 0; t < 1; t += 0.25) { const P = place(s, x + (a - x) * t, y + (b - y) * t); i || t ? q.lineTo(...P) : q.moveTo(...P); } }); if (close) q.closePath(); };
  const oval = (x, y, a, b, turn = 0, n = 20) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, u = a * Math.cos(t), v = b * Math.sin(t); return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]; });
  const fill = (s, pts, c, a = 1) => { path(g, s, pts, true); g.fillStyle = css(c, a); g.fill(); };
  const stroke = (s, pts, c, w, a = 1, close) => { path(g, s, pts, close); g.strokeStyle = css(c, a); g.lineWidth = w; g.stroke(); };
  const groove = (s, pts, w, a = 0.6, close) => { path(h, s, pts, close); h.strokeStyle = `rgba(0,0,0,${a})`; h.lineWidth = w; h.stroke(); };

  // Pass one: the clean colours
  const R = rng(7);
  pixels(LUMPS, (_, d, p, s) => {
    const base = s.part.sole && d.z > s.part.sole ? CREAM : BASE[s.name] || FUR;
    return base.map((v) => v * (0.93 + 0.14 * noise(d.x * 3 + 9, d.y * 3 + 9, d.z * 3 + 9)));
  });
  for (const s of sheets.filter((q) => SOFT.includes(q.name))) cell(s, () => {   // fur: short strokes hanging down
    const n = Math.round((s.c.s / 352) ** 2 * 1500), base = BASE[s.name] || FUR;
    for (let i = 0; i < n; i++) {
      const x = s.c.x + R() * s.c.s, y = s.c.y + R() * s.c.s, d = s.c.dir(x, y);
      if (s.part.sole && d.z > s.part.sole - 0.03) continue;
      const e = d.clone().add(V((R() - 0.5) * 0.09, -0.07 - R() * 0.08, 0)).normalize(), k = (R() - 0.45) * 62, [a, b] = s.c.px(d), [a2, b2] = s.c.px(e), w = 1.2 + R() * 1.6;
      if (Math.hypot(a2 - a, b2 - b) > 30) continue;
      for (const [q, c] of [[g, css([base[0] + k, base[1] + k * 0.85, base[2] + k * 0.6], 0.5)], [h, k > 0 ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)"]]) { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(a, b); q.lineTo(a2, b2); q.stroke(); }
    }
  });
  const head = on("head"), mouth = on("muzzle"), chest = on("body"), back = on("body", -1);
  for (const side of ["left ear", "right ear"]) { const s = on(side), r = s.part.size; cell(s, () => { fill(s, oval(0, 0, r[0] * 0.64, r[1] * 0.64), [226, 168, 116]); stroke(s, oval(0, 0, r[0] * 0.64, r[1] * 0.64), [120, 72, 36], 2.5, 0.7, true); groove(s, oval(0, 0, r[0] * 0.64, r[1] * 0.64), 4, 0.6, true); }); }
  for (const side of ["left leg", "right leg"]) {   // the sole: a sewn felt disc with a paw print
    const s = on(side), r = Math.sqrt(1 - PARTS[side].sole ** 2) * 1.07, disc = (k) => oval(0, 0, 0.064 * r * k, 0.06 * r * k, 0, 32);
    const flat = { ...s, part: { ...s.part, size: [s.part.size[0] * 1.09, s.part.size[1] * 1.09] } };
    cell(s, () => {
      stroke(flat, disc(0.97), [120, 72, 36], 3, 0.8, true); groove(flat, disc(0.97), 5, 0.8, true);
      fill(flat, oval(0, -0.0085, 0.0155, 0.012), PRINT);
      for (const [x, y] of [[-0.0175, 0.0075], [0, 0.0145], [0.0175, 0.0075]]) fill(flat, oval(x, y, 0.0062, 0.0075), PRINT);
    });
  }
  const bead = (x, y) => { fill(head, oval(x, y, 0.0185, 0.0185), [110, 64, 30], 0.6); fill(head, oval(x, y, 0.0155, 0.0155), [16, 12, 12]); fill(head, oval(x - 0.005, y + 0.0055, 0.0042, 0.0035), [255, 250, 240], 0.95); };
  cell(head, () => { bead(0.0505, 0.031); if (clean) bead(-0.0505, 0.031); });
  cell(mouth, () => {   // mouth, and the nose the lowest step lives on
    const line = [[-0.021, -0.008], [-0.013, -0.0145], [-0.005, -0.0145], [0, -0.008], [0.005, -0.0145], [0.013, -0.0145], [0.021, -0.008]];
    for (const l of [[[0, 0.006], [0, -0.008]], line]) { stroke(mouth, l, INK, 3.2); groove(mouth, l, 4, 0.6); }
    fill(mouth, [[-0.021, 0.022], [-0.012, 0.0285], [0.012, 0.0285], [0.021, 0.022], [0.016, 0.011], [0, 0.004], [-0.016, 0.011]], INK);
    fill(mouth, oval(-0.006, 0.0225, 0.007, 0.0028, 0.1), [150, 140, 134], 0.85);
  });
  const zigzag = (s, x, from, to) => { groove(s, [[x, from], [x, to]], 4, 0.7); stroke(s, [[x, from], [x, to]], [110, 66, 32], 2.5, 0.7); for (let y = from; y > to; y -= 0.013) stroke(s, [[x - 0.006, y], [x, y - 0.006], [x + 0.006, y]], [70, 40, 22], 2.4); };
  cell(back, () => zigzag(back, 0, 0.1, -0.125));
  for (const n of ["nose", "eye"]) { const s = on(n), [a, b] = s.part.size; cell(s, () => fill(s, oval(-a * 0.32, b * 0.38, a * 0.3, b * 0.24, 0.2), n === "eye" ? [255, 250, 240] : [150, 140, 134], 0.9)); }
  // The ribbon: a band round the top of the body, and a bow on the chest
  pixels(["body"], (c, d) => { const t = step01(NECK - 0.012, NECK + 0.004, d.y); const dark = 1 - 0.45 * step01(NECK - 0.09, NECK - 0.01, d.y) * (1 - t); return mix(c.map((v) => v * dark), RED.map((v) => v * (0.9 + 0.2 * noise(Math.atan2(d.x, d.z) * 7, d.y * 9, 0))), t); });
  cell(chest, () => {
    const loop = (s) => [[0, BOW + 0.004], [s * 0.018, BOW + 0.018], [s * 0.036, BOW + 0.02], [s * 0.044, BOW + 0.008], [s * 0.042, BOW - 0.012], [s * 0.032, BOW - 0.017], [s * 0.014, BOW - 0.01], [0, BOW - 0.004]];
    const tail = (s) => [[s * 0.001, BOW], [s * 0.009, BOW], [s * 0.026, BOW - 0.044], [s * 0.017, BOW - 0.041], [s * 0.011, BOW - 0.05]];
    for (const s of [-1, 1]) { path(g, chest, loop(s).map(([x, y]) => [x * 1.06, y - 0.004]), true); g.fillStyle = css([70, 34, 16], 0.4); g.fill(); }
    for (const s of [-1, 1]) { fill(chest, tail(s), [176, 26, 30]); stroke(chest, tail(s), [96, 10, 14], 1.6, 0.8, true); }
    for (const s of [-1, 1]) { fill(chest, loop(s), RED); stroke(chest, loop(s), [96, 10, 14], 2, 0.85, true); fill(chest, oval(s * 0.026, BOW + 0.002, 0.012, 0.006, s * 0.15), [120, 12, 16], 0.75); stroke(chest, [[s * 0.012, BOW + 0.011], [s * 0.034, BOW + 0.015]], [246, 110, 100], 2, 0.6); }
    fill(chest, oval(0, BOW, 0.0085, 0.0095), [220, 50, 48]); stroke(chest, oval(0, BOW, 0.0085, 0.0095), [96, 10, 14], 2, 0.85, true);
  });
  { const [x, y, w, k] = RIBBON; g.fillStyle = css(RED); g.fillRect(x, y, w, k); const q = g.createLinearGradient(0, y, 0, y + k); q.addColorStop(0, "rgba(255,150,130,0.35)"); q.addColorStop(0.45, "rgba(255,150,130,0)"); q.addColorStop(1, "rgba(70,0,8,0.5)"); g.fillStyle = q; g.fillRect(x, y, w, k);
    for (let i = 0; i < 9; i++) { const a = x + R() * w; g.strokeStyle = R() < 0.5 ? "rgba(90,6,12,0.4)" : "rgba(255,140,120,0.25)"; g.lineWidth = 2 + R() * 2; g.beginPath(); g.moveTo(a, y); g.lineTo(a + (R() - 0.5) * 20, y + k); g.stroke(); } }
  { const [x, y, k] = TUFT; g.fillStyle = css([216, 200, 168]); g.fillRect(x, y, k, k); for (let i = 0; i < 200; i++) { const a = x + R() * k, b = y + R() * k; g.strokeStyle = css([216, 200, 168].map((v) => v + (R() - 0.7) * 60), 0.7); g.lineWidth = 2; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 8, b - 8, a + (R() - 0.5) * 24, b + (R() - 0.5) * 24); g.stroke(); } }
  // Soft shade where one lump sinks into another
  const inverse = Object.fromEntries(LUMPS.map((n) => [n, PARTS[n].frame.clone().invert()])), q = V();
  const near = (name, p) => { const { size } = PARTS[name]; q.copy(p).applyMatrix4(inverse[name]); return Math.hypot(q.x / size[0], q.y / size[1], q.z / size[2]); };
  const casts = ["body", "head", "muzzle", "left arm", "right arm", "left leg", "right leg", "left ear", "right ear"];
  pixels(SOFT, (c, d, p, s) => { let k = 1; for (const o of casts) if (o !== s.name && !(s.name === "head" && o === "muzzle")) k *= 1 - 0.3 * (1 - step01(1, 1.3, near(o, p))); return [c[0] * k, c[1] * k * k ** 0.15, c[2] * k * k ** 0.3]; });

  if (!clean) wear();

  // Pass two: age, heavy in a few places. The face, the chest and most of the head stay clean.
  function wear() {
    cell(head, () => {   // the lost eye, stitched shut
      const x = -0.0505, y = 0.031, a = 0.0155; fill(head, oval(x, y, 0.015, 0.016), [120, 74, 38], 0.75);
      for (const l of [[[x - a, y + a], [x + a, y - a]], [[x + a, y + a], [x - a, y - a]]]) { stroke(head, l, [24, 16, 14], 4.6); groove(head, l, 5); }
      stroke(head, [[x + a, y - a], [x + a + 0.006, y - a - 0.012]], [24, 16, 14], 2);
    });
    cell(chest, () => {
      // the rip, laced once and burst again, with stuffing bulging out
      const X = 0.046, Y = -0.004, rip = [[0, 0.034], [0.012, 0.02], [0.015, 0], [0.011, -0.018], [0, -0.036], [-0.013, -0.016], [-0.016, 0.004], [-0.011, 0.02]].map(([x, y]) => [X + (x + y * 0.25) * 1.2, Y + y * 1.2]);
      for (const y of [-0.032, -0.016, 0, 0.016, 0.032]) for (const s of [-1, 1]) stroke(chest, [[X + y * 0.25 + s * 0.012, Y + y], [X + y * 0.25 + s * 0.031, Y + y + 0.005 * s]], [58, 34, 20], 2.8, 0.95);
      fill(chest, rip, [44, 22, 14]); groove(chest, rip, 5, 0.6, true);
      for (const [x, y, r, k] of [[-0.004, -0.018, 0.0145, 0.82], [0.006, 0.016, 0.0145, 0.92], [0.001, -0.001, 0.0145, 1]]) { fill(chest, oval(X + x, Y + y, r, r * 0.95), FLUFF.map((v) => v * k)); stroke(chest, oval(X + x, Y + y, r, r * 0.95), [150, 126, 92], 1.6, 0.6, true); }
      // the patch: denim, sewn on with white thread
      const P = (u, v) => { const t = -0.22; return [-0.056 + u * Math.cos(t) - v * Math.sin(t), -0.042 + u * Math.sin(t) + v * Math.cos(t)]; }, box = (a, b) => [P(-a, -b), P(a, -b), P(a, b), P(-a, b)];
      fill(chest, box(0.027, 0.03), [52, 92, 150]); groove(chest, box(0.027, 0.03), 4, 0.6, true);
      for (let i = -2; i <= 2; i++) { stroke(chest, [P(i * 0.0108, -0.03), P(i * 0.0108, 0.03)], [104, 146, 196], 1.8, 0.6); stroke(chest, [P(-0.027, i * 0.012), P(0.027, i * 0.012)], [104, 146, 196], 1.8, 0.6); }
      g.setLineDash([6, 5]); stroke(chest, box(0.0235, 0.0265), [240, 234, 214], 2.6, 1, true); g.setLineDash([]);
    });
    pixels(SOFT, (c, d, p, s) => {
      const n = noise(p.x * 38 + 5, p.y * 38, p.z * 38 + 5) * 0.6 + noise(p.x * 95, p.y * 95, p.z * 95) * 0.4;
      let out = c;
      if (s.name === "right arm") { const t = step01(0.5, 0.78, -d.y + (n - 0.5) * 0.5); out = mix(out, [212, 186, 148].map((v) => v * (0.9 + 0.12 * noise(d.x * 40, d.y * 60, d.z * 40))), t); }   // the bald paw
      const low = ["body", "left leg", "right leg", "tail"].includes(s.name) ? 1 - step01(0.02, 0.088, p.y + (n - 0.5) * 0.09) : 0;
      out = mix(out, [70, 50, 35], low * 0.85);   // grime where it sat
      if (s.name === "right leg" && d.z > 0.75) out = mix(out, [92, 70, 48], step01(0.42, 0.62, n + d.x * 0.25) * 0.75);
      if (s.name === "right ear") out = mix(out, [84, 58, 38], step01(0.3, 0.62, n + d.y * 0.25) * 0.8);   // the chewed ear
      if (s.name === "left arm") out = mix(out, [78, 56, 38], step01(0.5, 0.75, n * 0.7 - d.y * 0.55) * 0.8);   // the paw it was dragged by
      if (s.name === "body" && d.z < 0.2) out = mix(out, [84, 96, 52], step01(0.2, 0.85, n + 0.3 - 1.0 * Math.hypot(d.x - 0.5, d.y + 0.25)) * 0.8);   // mould on the back
      return out;
    });
  }

  // The bumps: fur, seams and grooves, as a normal map
  const src = h.getImageData(0, 0, SIZE, SIZE).data, [bump, b] = canvas(), img = b.createImageData(SIZE, SIZE), at = (x, y) => src[(Math.min(SIZE - 1, Math.max(0, y)) * SIZE + Math.min(SIZE - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 1.6, ny = (at(x, y + 1) - at(x, y - 1)) * 1.6, l = Math.hypot(nx, ny, 1), k = (y * SIZE + x) * 4;
    img.data[k] = (nx / l * 0.5 + 0.5) * 255; img.data[k + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  b.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(colour), normalMap = new THREE.CanvasTexture(bump);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = 4;
  return (drawn[key] = { map, normalMap });
}

// ---------- Building ----------

function geometry(P, N, U) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return g;
}
export const corner = (part, [x, y, z, s]) => { const d = V(x, y, z).normalize(); return { d, p: surface(part, d).multiplyScalar(s / 1000) }; };

function lump(name, { p, t }) {
  const part = PARTS[name], flip = part.mirrorOf ? -1 : 1, charts = part.charts.map(chart), P = [], N = [], U = [];
  const pts = p.map((c) => { const { d, p } = corner(part, c); d.x *= flip; p.x *= flip; return { d, p: p.applyMatrix4(part.frame), n: normal(part, d).transformDirection(part.frame) }; });
  for (const tri of t) {
    const c3 = (flip < 0 ? [tri[0], tri[2], tri[1]] : tri).map((i) => pts[i]), far = (c) => Math.max(...c3.map((q) => c.turn(q.d))), c = charts.reduce((a, b) => (far(b) < far(a) ? b : a));
    for (const q of c3) { const [x, y] = c.px(q.d); P.push(...q.p.toArray()); N.push(...q.n.toArray()); U.push(x / SIZE, 1 - y / SIZE); }
  }
  return geometry(P, N, U);
}
// A small closed lump round a few points, with flat or soft faces, printed from the front out of one box of the atlas
function clump(points, m, [x, y, w, k = w], soft, skip = () => false) {
  const P = [], N = [], U = [], box = new THREE.Box3().setFromPoints(points), s = box.getSize(V()), mid = box.getCenter(V());
  for (const t of hull(points)) {
    const q = t.map((i) => points[i]), n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
    if (skip(n, q)) continue;
    for (const v of q) { P.push(...v.clone().applyMatrix4(m).toArray()); N.push(...n.clone().lerp(v.clone().sub(mid).divide(s).normalize(), soft).transformDirection(m).toArray()); U.push((x + 4 + (w - 8) * (v.x - box.min.x) / s.x) / SIZE, 1 - (y + 4 + (k - 8) * (box.max.y - v.y) / s.y) / SIZE); }
  }
  return geometry(P, N, U);
}
const join = (list) => geometry(...["position", "normal", "uv"].map((k) => list.flatMap((g) => [...g.attributes[k].array])));

// Where something stands on the chest: a frame on the body's surface, z pointing out
function onChest(x, y, out = 0) {
  const { body } = PARTS, dy = y / body.size[1], dx = x / (body.size[0] * (1 + body.taper[0] * dy)), d = V(dx, dy, Math.sqrt(1 - dx * dx - dy * dy)), n = normal(body, d), X = V(0, 1, 0).cross(n).normalize();
  return body.frame.clone().multiply(new THREE.Matrix4().makeBasis(X, n.clone().cross(X), n).setPosition(surface(body, d).addScaledVector(n, out)));
}
function bow(full) {
  const m = onChest(0, BOW, full ? 0.004 : 0), list = [], pts = (a) => a.map(([x, y, z]) => V(x / 1000, y / 1000, z / 1000)), hidden = (n) => n.z < -0.75;
  for (const s of [-1, 1]) {
    const L = full ? [[2, 4, 4], [2, -5, 4], [24, 22, 2], [43, 18, -4], [48, -4, -6], [36, -20, -4], [30, 3, 16], [26, 0, -10]] : [[2, 4, 4], [2, -5, 4], [36, 23, -2], [49, -2, -5], [35, -20, -3], [28, 2, 16]];
    list.push(clump(pts(L.map(([x, y, z]) => [s * x, y, z])), m, RIBBON, 0.4, hidden));
  }
  list.push(clump(pts(full ? [[-9, 8, 8], [9, 9, 8], [9, -9, 8], [-9, -8, 8], [0, 0, 16], [0, 0, 0]] : [[-9, 9, 6], [9, 9, 6], [9, -9, 6], [-9, -9, 6], [0, 0, 16]]), m, RIBBON, 0.5, (n) => n.z < 0.1));
  if (full) for (const s of [-1, 1]) list.push(clump(pts([[s * 1, 0, 6], [s * 10, 0, 6], [s * 30, -50, 9], [s * 17, -56, 11], [s * 14, -28, 13]]), m, RIBBON, 0.3, hidden));
  return join(list);
}
function band() {   // the ribbon round the neck, standing off the fur
  const { body } = PARTS, n = 10, ring = (y, k) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * Math.PI, d = V(Math.sin(a) * Math.sqrt(1 - y * y), y, Math.cos(a) * Math.sqrt(1 - y * y)); return { p: surface(body, d).multiplyScalar(k).applyMatrix4(body.frame), n: normal(body, d).transformDirection(body.frame), u: (RIBBON[0] + 4 + ((RIBBON[2] - 8) * Math.abs(i - (n - 1) / 2)) / (n / 2)) / SIZE, v: 1 - (RIBBON[1] + (y > 0.8 ? 6 : 84)) / SIZE }; });
  const rings = [ring(NECK - 0.02, 1.045), ring(0.9, 1.08)], P = [], N = [], U = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b, c, d] = [rings[0][i], rings[0][j], rings[1][j], rings[1][i]]; for (const q of [a, b, c, a, c, d]) { P.push(...q.p.toArray()); N.push(...q.n.toArray()); U.push(q.u, q.v); } }
  return geometry(P, N, U);
}
function stuffing() {
  const m = onChest(0.046, -0.004, 0), pts = (a, x, y, r) => a.map((v) => V(...v).normalize().multiplyScalar(r).add(V(x, y, 0.004))), hidden = (n) => n.z < -0.35;
  const A = [[-1, 0.1, 0], [-0.3, 1, 0.1], [0.9, 0.5, 0], [0.7, -0.8, 0.1], [-0.5, -1, 0], [-0.2, 0.2, 1], [0.6, -0.1, 0.9]];
  return join([clump(pts(A, 0.006, 0.014, 0.0215), m, TUFT, 0.7, hidden), clump(pts(A.map(([x, y, z]) => [-x, -y, z * 0.8]), -0.004, -0.017, 0.0185), m, TUFT, 0.7, hidden)]);
}

export const steps = ["far", "lowest", "one up", "two up"];
export default function make(step = "lowest", opts = {}) {
  const { map, normalMap } = textures(!!opts.clean), group = new THREE.Group(), set = CORNERS[step];
  const cloth = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.92 }), glass = new THREE.MeshStandardMaterial({ map, roughness: 0.3 });
  cloth.name = "cloth"; glass.name = "glass";
  const add = (name, g, m = cloth) => { const mesh = new THREE.Mesh(g, m); mesh.name = name; group.add(mesh); };
  for (const name of LUMPS) { const s = set[PARTS[name].mirrorOf || name]; if (s) add(name, lump(name, s), name === "nose" || name === "eye" ? glass : cloth); }
  if (step !== "far" && step !== "lowest") add("bow", bow(step === "two up"));
  if (step === "two up") { add("ribbon band", band()); if (!opts.clean) add("stuffing", stuffing()); }
  group.name = "teddy bear";
  const box = new THREE.Box3().setFromObject(group, true);
  for (const o of group.children) o.geometry.translate(0, -box.min.y, 0);
  return group;
}
