import * as THREE from "three";

// Reel-to-reel tape deck, 440 x 210 x 430 mm. Built in millimetres, scaled at the end.

const TEX = 1024;
const AT = {
  face: [0, 0, 640, 640],
  back: [640, 0, 256, 256],
  wood: [640, 256, 192, 416],
  meter: [832, 256, 192, 128],
  head: [640, 684, 256, 100],
  metal: [0, 640, 256, 256],
  smoke: [256, 640, 256, 256],
  metalBack: [512, 672, 128, 128],
  smokeBack: [512, 800, 128, 128],
  pack: [896, 0, 128, 128],
  cap: [896, 128, 128, 128],
  knob: [832, 384, 96, 96],
  // swatches
  vinyl: [0, 904, 120, 112],
  vinylDust: [128, 904, 240, 112],
  woodDust: [376, 904, 56, 112],
  alu: [440, 904, 96, 112],
  aluDust: [544, 904, 96, 112],
  black: [648, 904, 64, 112],
  tape: [720, 904, 160, 48],
  tapeSide: [720, 960, 160, 56],
  headTop: [888, 904, 128, 112],
};

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const rand = rng(41);
  const rr = (a, b) => a + rand() * (b - a);

  function clip(r, fn) {
    g.save();
    g.beginPath();
    g.rect(...r);
    g.clip();
    fn(...r);
    g.restore();
  }
  function dab(x, y, rad, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // fine grain and slow unevenness
  function plain(r, base, amt = 7, soft = 0.07) {
    clip(r, (x, y, w, h) => {
      g.fillStyle = base;
      g.fillRect(x, y, w, h);
      const n = Math.ceil((w * h) / 2500) + 6;
      for (let i = 0; i < n; i++)
        dab(x + rr(0, w), y + rr(0, h), rr(18, 70), rand() < 0.5 ? "0,0,0" : "255,252,240", rr(0.02, soft));
      const im = g.getImageData(x, y, w, h);
      const d = im.data;
      for (let j = 0; j < h; j += 2)
        for (let i = 0; i < w; i += 2) {
          const v = rr(-amt, amt);
          for (let b = 0; b < 2 && j + b < h; b++)
            for (let a = 0; a < 2 && i + a < w; a++) {
              const k = ((j + b) * w + i + a) * 4;
              d[k] += v; d[k + 1] += v; d[k + 2] += v;
            }
        }
      g.putImageData(im, x, y);
    });
  }
  function brushed(r, n) {
    clip(r, (x, y, w, h) => {
      for (let i = 0; i < n; i++) {
        const l = rr(20, 160);
        g.fillStyle = rand() < 0.5 ? `rgba(255,255,250,${rr(0.03, 0.1)})` : `rgba(30,28,24,${rr(0.03, 0.08)})`;
        g.fillRect(x + rr(-60, w), y + rr(0, h), l, 1);
      }
    });
  }
  function line(x0, y0, x1, y1, col, w = 1.5) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  // a sunk opening: dark edge above, light edge below
  function sunk(x, y, w, h, fill) {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    line(x, y, x + w, y, "rgba(25,22,18,0.75)", 2.5);
    line(x, y, x, y + h, "rgba(25,22,18,0.45)", 2);
    line(x, y + h, x + w, y + h, "rgba(245,243,232,0.7)", 2);
    line(x + w, y, x + w, y + h, "rgba(245,243,232,0.4)", 1.5);
  }
  function screw(x, y, r = 4) {
    g.fillStyle = "#77756e";
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = "rgba(240,238,228,0.6)"; g.lineWidth = 1.2;
    g.beginPath(); g.arc(x, y, r + 0.8, 0.2, Math.PI - 0.2); g.stroke();
    line(x - r * 0.7, y - r * 0.5, x + r * 0.7, y + r * 0.5, "rgba(30,28,24,0.8)", 1.4);
  }
  function text(s, x, y, size, col = "rgba(42,40,36,0.85)", bold = 600) {
    g.fillStyle = col;
    g.font = `${bold} ${size}px Helvetica, Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(s, x, y);
  }

  // ---- aluminium face: x -204..204, y 12..418 mm
  const FX = (x) => ((x + 204) / 408) * 640;
  const FY = (y) => ((418 - y) / 406) * 640;
  plain(AT.face, "#9f9d95", 6, 0.06);
  brushed(AT.face, 2600);
  clip(AT.face, () => {
    // panel seams
    for (const y of [218, 76]) {
      line(0, FY(y), 640, FY(y), "rgba(40,36,30,0.6)", 2);
      line(0, FY(y) + 2.5, 640, FY(y) + 2.5, "rgba(245,243,232,0.6)", 1.5);
    }
    for (const x of [-192, 192]) for (const y of [406, 232, 204, 88, 24]) screw(FX(x), FY(y));
    // maker
    text("TALVERN", FX(0), FY(403), 25, "rgba(38,36,32,0.88)", 700);
    text("STEREO 4-TRACK", FX(0), FY(389), 11);
    // tape counter
    sunk(FX(-170), FY(126), FX(-124) - FX(-170), 30, "#2b2a27");
    for (let i = 0; i < 4; i++) {
      g.fillStyle = "#3b3a36";
      g.fillRect(FX(-168) + i * 17, FY(126) + 3, 15, 24);
      text("0384"[i], FX(-168) + i * 17 + 7.5, FY(126) + 16, 18, "#c9c4b0");
    }
    text("COUNTER", FX(-147), FY(96), 13);
    // speed selector: two buttons
    for (let i = 0; i < 2; i++) sunk(FX(126) + i * 40, FY(124), 30, 22, "#55534c");
    text("9.5", FX(126) + 15, FY(101), 13);
    text("19", FX(126) + 55, FY(101), 13);
    text("SPEED", FX(150), FY(87), 12);
    text("LEFT", FX(-52), FY(80.5), 11);
    text("RIGHT", FX(52), FY(80.5), 11);
    // lever slots and labels
    for (const [x, w] of [[-52, 9], [-18, 9], [40, 14]]) sunk(FX(x) - w / 2, FY(63), w, FY(28) - FY(63), "#24231f");
    text("RECORD", FX(-52), FY(20), 11);
    text("PAUSE", FX(-18), FY(20), 11);
    text("◀◀   STOP   ▶▶", FX(40), FY(71), 11);
    text("PLAY", FX(40), FY(20), 11);
    // knob scales
    for (const [x, name] of [[-164, "REC L"], [-112, "REC R"], [112, "OUTPUT"], [164, "TONE"]]) {
      const cx = FX(x), cy = FY(45);
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (0.75 + (i / 8) * 1.5);
        line(cx + Math.cos(a) * 31, cy + Math.sin(a) * 31, cx + Math.cos(a) * 37, cy + Math.sin(a) * 37, "rgba(42,40,36,0.75)", 1.5);
      }
      text(name, cx, FY(18.5), 12);
    }
    // two tape guide posts, flush beside the heads
    for (const x of [-97, 97]) {
      const cx = FX(x), cy = FY(180);
      g.fillStyle = "#7b7970"; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
      g.strokeStyle = "rgba(30,28,24,0.7)"; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, 15, 0.1, Math.PI - 0.1); g.stroke();
      g.strokeStyle = "rgba(245,243,232,0.75)"; g.beginPath(); g.arc(cx, cy, 15, Math.PI + 0.1, -0.1); g.stroke();
      screw(cx, cy, 5);
    }
    // soft shade the parts above throw onto the face
    for (const x of [-103, 103]) dab(FX(x), FY(300), 165, "30,27,22", 0.16);
    // chalky bloom along the bottom, thickest low down
    for (let i = 0; i < 1500; i++) {
      const x = rr(-10, 650);
      const tide = 52 + 20 * Math.sin(x * 0.013 + 1) + 13 * Math.sin(x * 0.041) + 9 * Math.sin(x * 0.11);
      const up = Math.pow(rand(), 1.6) * tide;
      dab(x, 640 - up, rr(4, 17), rand() < 0.8 ? "222,224,214" : "196,196,188", rr(0.06, 0.2));
    }
    for (let i = 0; i < 700; i++) dab(rr(0, 640), 640 - Math.pow(rand(), 2) * 45, rr(2, 6), "232,233,224", rr(0.12, 0.35));
    for (let i = 0; i < 160; i++) dab(rr(0, 640), 640 - rr(0, 40), rr(1.2, 2.5), "105,102,92", rr(0.2, 0.4));
  });

  // ---- back panel
  plain(AT.back, "#3f3e3a", 6, 0.07);
  clip(AT.back, (x, y) => {
    for (let i = 0; i < 9; i++) sunk(x + 36, y + 30 + i * 11, 184, 4, "#1b1a18");
    sunk(x + 40, y + 148, 176, 60, "#55544f");
    for (let i = 0; i < 4; i++) {
      g.fillStyle = "#1b1a18";
      g.beginPath(); g.arc(x + 66 + i * 30, y + 172, 8, 0, 7); g.fill();
      g.strokeStyle = "#8e8c84"; g.lineWidth = 2.5; g.stroke();
    }
    text("LINE IN    LINE OUT", x + 128, y + 196, 11, "#c4c0b2");
    text("AC 230 V  50 Hz  60 W", x + 128, y + 228, 11, "#b4b0a2");
    for (const [a, b] of [[14, 14], [242, 14], [14, 242], [242, 242]]) screw(x + a, y + b);
  });

  // ---- walnut side: z -105..86 across, y 430..0 down
  plain(AT.wood, "#5a4536", 6, 0.06);
  clip(AT.wood, (x, y, w, h) => {
    for (let i = 0; i < 170; i++) {
      let px = x + rr(0, w), py = y + rr(-80, h);
      const len = rr(50, 260), lean = rr(-7, 7);
      g.strokeStyle = rand() < 0.68 ? `rgba(34,22,14,${rr(0.07, 0.24)})` : `rgba(170,135,100,${rr(0.05, 0.15)})`;
      g.lineWidth = rr(0.7, 3.5);
      g.beginPath();
      g.moveTo(px, py);
      g.bezierCurveTo(px + rr(-5, 5), py + len * 0.33, px + lean + rr(-4, 4), py + len * 0.66, px + lean, py + len);
      g.stroke();
    }
    // greyed foot: one soft band, its upper edge drifting a little
    for (let i = 0; i < w; i += 2) {
      const top = 104 + 6 * Math.sin(i * 0.037) + 4 * Math.sin(i * 0.11 + 2) + rr(-3, 3);
      const foot = g.createLinearGradient(0, y + h - top, 0, y + h);
      foot.addColorStop(0, "rgba(158,152,140,0)");
      foot.addColorStop(0.45, "rgba(158,152,140,0.56)");
      foot.addColorStop(1, "rgba(158,152,140,0.88)");
      g.fillStyle = foot;
      g.fillRect(x + i, y + h - top, 2, top);
    }
    for (let i = 0; i < 70; i++) {
      const px = x + rr(0, w), py = y + h - rr(0, 45);
      line(px, py, px + rr(-1, 1), py - rr(12, 40), `rgba(62,48,36,${rr(0.12, 0.28)})`, rr(0.7, 1.6));
    }
  });

  // ---- level meter: bezel and glass
  plain(AT.meter, "#3a3935", 4, 0.05);
  clip(AT.meter, (x, y, w, h) => {
    sunk(x + 14, y + 13, w - 28, h - 26, "#a7a68f");
    g.strokeStyle = "#2c2b26"; g.lineWidth = 2;
    const cx = x + w / 2, cy = y + h + 14;
    g.beginPath(); g.arc(cx, cy, 98, -Math.PI * 0.73, -Math.PI * 0.36); g.stroke();
    g.strokeStyle = "#7c3a2b"; g.lineWidth = 6;
    g.beginPath(); g.arc(cx, cy, 101, -Math.PI * 0.36, -Math.PI * 0.27); g.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI * (0.73 - i * 0.046);
      line(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98, cx + Math.cos(a) * 107, cy + Math.sin(a) * 107, "#2c2b26", 2);
    }
    text("-20", x + 37, y + 31, 13, "#2c2b26");
    text("0", x + 122, y + 24, 13, "#2c2b26");
    text("+3", x + 158, y + 33, 13, "#7c3a2b");
    text("VU", cx, y + 76, 22, "#2c2b26", 700);
    line(cx - 16, y + h - 14, x + 56, y + 38, "#1d1c19", 3);
    g.fillStyle = "#262521"; g.fillRect(x + 15, y + h - 31, w - 30, 17);
    g.fillStyle = "rgba(120,135,120,0.14)"; g.fillRect(x + 14, y + 13, w - 28, h - 26);
    for (let i = 0; i < 120; i++) dab(x + rr(14, w - 14), y + h - 32 - Math.pow(rand(), 2) * 40, rr(4, 12), "196,194,184", rr(0.04, 0.13));
  });

  // ---- head cover, front
  plain(AT.head, "#86857e", 5, 0.06);
  brushed(AT.head, 250);
  clip(AT.head, (x, y, w, h) => {
    sunk(x + 18, y + 40, w - 36, 34, "#2a2925");
    for (const [a, c] of [[74, "#807e75"], [112, "#8d8b82"], [150, "#807e75"]]) {
      g.fillStyle = c; g.fillRect(x + a, y + 45, 22, 25);
      line(x + a + 11, y + 46, x + a + 11, y + 68, "#2a2925", 2);
    }
    g.fillStyle = "#161512";
    g.beginPath(); g.arc(x + 201, y + 57, 17, 0, 7); g.fill();
    g.fillStyle = "#9b998f";
    g.beginPath(); g.arc(x + 201, y + 57, 5, 0, 7); g.fill();
    g.fillStyle = "#b5b3a9"; g.fillRect(x + 44, y + 42, 7, 30); g.fillRect(x + 222, y + 42, 6, 30);
    text("SOUND HEADS  ·  SERIES 4", x + w / 2, y + 22, 13);
    line(x, y + 87, x + w, y + 87, "rgba(40,36,30,0.6)", 2);
    screw(x + 12, y + 16); screw(x + w - 12, y + 16);
  });

  // ---- reel flanges
  function disc([x, y, w], base, n) {
    plain([x, y, w, w], base, 5, 0.08);
    clip([x, y, w, w], () => {
      const c = w / 2;
      for (let i = 0; i < n; i++) {
        const a = rr(0, 7), rad = rr(10, c);
        g.strokeStyle = rand() < 0.5 ? `rgba(255,255,250,${rr(0.03, 0.1)})` : `rgba(20,20,20,${rr(0.03, 0.09)})`;
        g.lineWidth = 1;
        g.beginPath(); g.arc(x + c, y + c, rad, a, a + rr(0.3, 1.4)); g.stroke();
      }
      // pressed ridges at hub and rim
      for (const rad of [c * 0.9, c * 0.305]) {
        g.strokeStyle = "rgba(20,18,15,0.45)"; g.lineWidth = 2.5;
        g.beginPath(); g.arc(x + c, y + c, rad, 0, 7); g.stroke();
        g.strokeStyle = "rgba(240,240,232,0.4)"; g.lineWidth = 1.5;
        g.beginPath(); g.arc(x + c, y + c, rad - 2.5, 0, 7); g.stroke();
      }
    });
  }
  disc(AT.metal, "#8b9092", 260);
  disc(AT.smoke, "#625649", 90);
  clip(AT.metal, (x, y, w) => {
    text("18 cm · 540 m", x + w / 2, y + w / 2 + 31, 10);
  });
  // back flanges: the same windows cut clean through
  function backDisc([x, y, w], base, spokes, gone) {
    plain([x, y, w, w], base, 5, 0.06);
    const c = w / 2, R = 96, k = c / R;
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    const at = (r, a) => [x + c + Math.cos(a) * r * k, y + c - Math.sin(a) * r * k];
    for (let s = 0; s < 3; s++) {
      if (gone === s) continue;
      const a0 = THREE.MathUtils.degToRad(spokes + s * 120);
      const span = gone === (s + 1) % 3 ? 240 : 120;
      const a1 = a0 + THREE.MathUtils.degToRad(span);
      g.beginPath();
      for (let i = 0; i <= 16; i++) g.lineTo(...at(83, a0 + 0.182 + ((a1 - a0 - 0.364) * i) / 16));
      for (let i = 16; i >= 0; i--) g.lineTo(...at(33, a0 + 0.46 + ((a1 - a0 - 0.92) * i) / 16));
      g.fill();
    }
    g.restore();
  }
  backDisc(AT.metalBack, "#66696b", 102, -1);
  backDisc(AT.smokeBack, "#453c35", 115, 1);

  // ---- wound tape, seen face on: very dark brown
  plain(AT.pack, "#291f1a", 3, 0.05);
  clip(AT.pack, (x, y, w) => {
    for (let r = 20; r < 63; r += rr(1.5, 4)) {
      g.strokeStyle = rand() < 0.5 ? `rgba(120,98,82,${rr(0.08, 0.22)})` : `rgba(8,5,3,${rr(0.1, 0.3)})`;
      g.lineWidth = rr(0.8, 2);
      g.beginPath(); g.arc(x + w / 2, y + w / 2, r, 0, 7); g.stroke();
    }
  });
  // ---- spindle cap
  plain(AT.cap, "#9c9a92", 4, 0.05);
  clip(AT.cap, (x, y, w) => {
    const c = w / 2;
    g.strokeStyle = "rgba(30,28,24,0.5)"; g.lineWidth = 3;
    g.beginPath(); g.arc(x + c, y + c, 50, 0, 7); g.stroke();
    for (let s = 0; s < 3; s++) {
      const a = s * 2.094 - 1.57;
      line(x + c + Math.cos(a) * 14, y + c + Math.sin(a) * 14, x + c + Math.cos(a) * 46, y + c + Math.sin(a) * 46, "rgba(28,26,22,0.8)", 12);
    }
    g.fillStyle = "#4a4843";
    g.beginPath(); g.arc(x + c, y + c, 15, 0, 7); g.fill();
  });
  // ---- knob face with pointer line
  plain(AT.knob, "#b1afa6", 4, 0.05);
  clip(AT.knob, (x, y, w) => {
    const c = w / 2;
    for (let r = 6; r < 44; r += rr(2, 5)) {
      g.strokeStyle = rand() < 0.5 ? "rgba(255,255,250,0.2)" : "rgba(40,38,34,0.16)";
      g.lineWidth = 1;
      g.beginPath(); g.arc(x + c, y + c, r, 0, 7); g.stroke();
    }
    line(x + c, y + c, x + c - 24, y + 14, "#2d2b27", 7);
  });

  // ---- swatches
  plain(AT.vinyl, "#403e3a", 7, 0.08);
  plain(AT.alu, "#94928a", 6, 0.07);
  brushed(AT.alu, 90);
  plain(AT.black, "#2a2926", 4, 0.05);
  plain(AT.headTop, "#86857e", 5, 0.06);
  plain(AT.vinylDust, "#403e3a", 5, 0.02);
  plain(AT.woodDust, "#5a4536", 6, 0.08);
  plain(AT.aluDust, "#94928a", 6, 0.06);
  function dust(r, a, n) {
    clip(r, (x, y, w, h) => {
      g.fillStyle = `rgba(178,176,168,${a})`;
      g.fillRect(x, y, w, h);
      for (let i = 0; i < n; i++)
        dab(x + rr(0, w), y + rr(0, h), rr(3, 8), rand() < 0.7 ? "190,188,180" : "136,133,125", rr(0.04, 0.14));
    });
  }
  clip(AT.vinylDust, (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(174,172,164,0.1)");
    gr.addColorStop(0.4, "rgba(174,172,164,0.2)");
    gr.addColorStop(0.75, "rgba(174,172,164,0.3)");
    gr.addColorStop(1, "rgba(174,172,164,0.5)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    for (const cx of [x, x + w]) {
      dab(cx, y + h, 62, "178,176,168", 0.42);
      dab(cx, y, 34, "178,176,168", 0.22);
    }
  });
  dust(AT.woodDust, 0.48, 70);
  dust(AT.aluDust, 0.55, 90);
  dust(AT.headTop, 0.58, 120);
  // loose ribbon: very dark brown with a faint paler edge each side
  plain(AT.tape, "#291f1a", 3, 0.05);
  clip(AT.tape, (x, y, w, h) => {
    g.fillStyle = "rgba(146,122,104,0.34)";
    g.fillRect(x, y, w, 8);
    g.fillRect(x, y + h - 8, w, 8);
  });
  plain(AT.tapeSide, "#291f1a", 3, 0.05);
  clip(AT.tapeSide, (x, y, w, h) => {
    g.fillStyle = "rgba(150,124,104,0.28)";
    g.fillRect(x, y, w, 5);
    g.fillRect(x, y + h - 5, w, 5);
  });

  // dust where ledges meet the face
  clip(AT.face, () => {
    for (const x of [-52, 52]) for (let i = 0; i < 40; i++) dab(FX(x + rr(-42, 42)), FY(142) + rr(-2, 2), rr(3, 7), "188,186,176", rr(0.15, 0.4));
    for (let i = 0; i < 110; i++) dab(FX(rr(-80, 80)), FY(205) + rr(-3, 1), rr(3, 8), "188,186,176", rr(0.15, 0.4));
  });

  // crack in the smoky flange: from the rim inward, thinning away
  clip(AT.smoke, (x, y, w) => {
    const c = w / 2, k = c / 96;
    const at = (r, deg) => [x + c + Math.cos((deg * Math.PI) / 180) * r * k, y + c - Math.sin((deg * Math.PI) / 180) * r * k];
    const pts = [at(96, 266), at(89, 269), at(85, 267.5), at(83, 269)];
    const tail = [at(96, 208), at(90, 205), at(85, 206), at(77, 201)];
    for (const run of [pts, tail]) {
      for (let i = 0; i < run.length - 1; i++) line(...run[i], ...run[i + 1], "rgba(214,204,188,0.9)", 2.6 - i * 0.75);
    }
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvAt = (r, s, t) => [(r[0] + s * r[2]) / TEX, 1 - (r[1] + t * r[3]) / TEX];
const mid = (r) => uvAt(r, 0.5, 0.5);

class Bag {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // a triangle turned to face `out`; normals optional
  tri(p, uv, out, nm) {
    const n = V(0, 0, 0).subVectors(p[1], p[0]).cross(V(0, 0, 0).subVectors(p[2], p[0])).normalize();
    let order = [0, 1, 2];
    if (out && n.dot(out) < 0) { order = [0, 2, 1]; n.negate(); }
    for (const i of order) {
      this.p.push(p[i].x * 0.001, p[i].y * 0.001, p[i].z * 0.001);
      const m = nm ? nm[i] : n;
      this.n.push(m.x, m.y, m.z);
      this.u.push(uv[i][0], uv[i][1]);
    }
  }
  quad(p, uv, out, nm) {
    const pick = (a, i) => a && [a[i[0]], a[i[1]], a[i[2]]];
    for (const i of [[0, 1, 2], [0, 2, 3]]) this.tri(pick(p, i), pick(uv, i), out, pick(nm, i));
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// uv of a point laid flat over a swatch
const flat = (r, a, b, a0, a1, b0, b1) => uvAt(r, (a - a0) / (a1 - a0), (b1 - b) / (b1 - b0));

// a round part standing out of the face along +z
function peg(bag, cx, cy, z0, z1, r0, r1, sides, sideR, capR, dustR, turn = 0) {
  const ang = (i) => turn + (i / sides) * Math.PI * 2;
  const ring = (r, z, i) => V(cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r, z);
  const slope = (r0 - r1) / (z1 - z0);
  const nAt = (i) => V(Math.cos(ang(i)), Math.sin(ang(i)), slope).normalize();
  for (let i = 0; i < sides; i++) {
    const am = ang(i + 0.5);
    const r = Math.sin(am) > 0.7 && dustR ? dustR : sideR;
    const s0 = i / sides, s1 = (i + 1) / sides;
    bag.quad(
      [ring(r0, z0, i), ring(r0, z0, i + 1), ring(r1, z1, i + 1), ring(r1, z1, i)],
      [uvAt(r, s0, 0.9), uvAt(r, s1, 0.9), uvAt(r, s1, 0.1), uvAt(r, s0, 0.1)],
      V(Math.cos(am), Math.sin(am), 0),
      [nAt(i), nAt(i + 1), nAt(i + 1), nAt(i)]
    );
  }
  const uv = (p) => flat(capR, p.x, p.y, cx - r1, cx + r1, cy - r1, cy + r1);
  for (let i = 1; i < sides - 1; i++) {
    const p = [ring(r1, z1, 0), ring(r1, z1, i), ring(r1, z1, i + 1)];
    bag.tri(p, p.map(uv), V(0, 0, 1));
  }
}

export default function make() {
  const tex = paint();
  const base = { map: tex, roughness: 0.62, metalness: 0.18 };
  const solidMat = new THREE.MeshStandardMaterial(base);
  const sheetMat = new THREE.MeshStandardMaterial({ ...base, side: THREE.DoubleSide, alphaTest: 0.5 });
  const tapeMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.05, side: THREE.DoubleSide });
  const smokeMat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide, transparent: true, opacity: 0.74, depthWrite: false,
  });
  const solid = new Bag(), sheet = new Bag(), smoke = new Bag(), tape = new Bag();

  // ---- case between the cheeks: face, chamfers, top, back, bottom
  {
    const X = 204;
    const prof = [[68, 12], [68, 418], [62, 424], [-94, 424], [-100, 418], [-100, 12]]; // z, y
    const outs = [V(0, 0, 1), V(0, 1, 1), V(0, 1, 0), V(0, 1, -1), V(0, 0, -1), V(0, -1, 0)];
    for (let i = 0; i < 6; i++) {
      const [z0, y0] = prof[i], [z1, y1] = prof[(i + 1) % 6];
      const p = [V(-X, y0, z0), V(X, y0, z0), V(X, y1, z1), V(-X, y1, z1)];
      let uv;
      if (i === 0) uv = p.map((q) => flat(AT.face, q.x, q.y, -X, X, 12, 418));
      else if (i === 4) uv = p.map((q) => flat(AT.back, -q.x, q.y, -X, X, 12, 418));
      else if (i === 5) uv = p.map((q) => flat(AT.vinyl, q.x, q.z, -X, X, -100, 68));
      else if (i === 1) uv = p.map((q) => flat(AT.aluDust, q.x, q.y, -X, X, 418, 424));
      else uv = p.map((q) => flat(AT.vinylDust, q.x, q.z, -X, X, -100, 68));
      solid.quad(p, uv, outs[i]);
    }
  }

  // ---- walnut cheeks, outer edges chamfered
  for (const s of [-1, 1]) {
    const P = [[-105, 0], [82, 0], [86, 5], [86, 418], [74, 430], [-105, 430]]; // z, y
    const Q = [[-105, 0], [82, 0], [82, 6], [82, 416], [72, 426], [-101, 426]];
    const v = (x, [z, y]) => V(s * x, y, z);
    const wood = ([z, y]) => flat(AT.wood, z, y, -105, 86, 0, 430);
    const edge = (t, y) => uvAt(AT.wood, 0.55 + t * 0.3, 1 - y / 430);
    for (let i = 0; i < 6; i++) {
      const a = P[i], b = P[(i + 1) % 6], c = Q[(i + 1) % 6], d = Q[i];
      const dz = b[0] - a[0], dy = b[1] - a[1];
      const out = V(0, -dz, dy).normalize();
      const up = out.y > 0.6, down = out.y < -0.9;
      const at = (t, [z]) => uvAt(AT.woodDust, t, (z + 105) / 200);
      const uvs = (t0, t1) =>
        up ? [at(t0, a), at(t0, b), at(t1, b), at(t1, a)]
          : down ? [wood(a), wood(b), wood(b), wood(a)]
          : [edge(t0, a[1]), edge(t0, b[1]), edge(t1, b[1]), edge(t1, a[1])];
      solid.quad([v(204, a), v(204, b), v(216, b), v(216, a)], uvs(0, 0.75), out);
      solid.quad([v(216, a), v(216, b), v(220, c), v(220, d)], uvs(0.75, 1), out.clone().add(V(s, 0, 0)));
    }
    for (let i = 1; i < 5; i++) {
      solid.tri([v(220, Q[0]), v(220, Q[i]), v(220, Q[i + 1])], [Q[0], Q[i], Q[i + 1]].map(wood), V(s, 0, 0));
      solid.tri([v(204, P[0]), v(204, P[i]), v(204, P[i + 1])], [P[0], P[i], P[i + 1]].map(wood), V(-s, 0, 0));
    }
  }

  // ---- reels
  const RY = 318, R = 96;
  const rad = THREE.MathUtils.degToRad;
  function flange(bag, cx, z, region, spoke0, gone) {
    const at = (r, deg) => new THREE.Vector2(cx + r * Math.cos(rad(deg)), RY + r * Math.sin(rad(deg)));
    const outer = [];
    for (let i = 0; i < 18; i++) outer.push(at(R, i * 20 + 10));
    const holes = [];
    if (gone < 0) {
      for (let s = 0; s < 3; s++) {
        const a = spoke0 + s * 120, h = [];
        for (let i = 0; i <= 4; i++) h.push(at(83, a + 10.5 + (99 * i) / 4));
        for (let i = 2; i >= 0; i--) h.push(at(33, a + 26.5 + (67 * i) / 2));
        holes.push(h);
      }
    } else {
      const m = spoke0 + gone * 120; // the lost spoke
      const whole = spoke0 + ((gone + 1) % 3) * 120, h = [];
      for (let i = 0; i <= 4; i++) h.push(at(83, whole + 10.5 + (99 * i) / 4));
      for (let i = 2; i >= 0; i--) h.push(at(33, whole + 26.5 + (67 * i) / 2));
      holes.push(h);
      const a = m - 120, b = m + 120, w = [];
      for (let i = 0; i <= 4; i++) w.push(at(83, a + 10.5 + ((m - 14 - a - 10.5) * i) / 4));
      w.push(at(69, m - 9), at(76, m - 2), at(72, m + 3)); // jagged stub at the rim
      for (let i = 0; i <= 4; i++) w.push(at(83, m + 10 + ((b - 10.5 - m - 10) * i) / 4));
      for (let i = 0; i <= 2; i++) w.push(at(33, b - 26.5 - ((b - 26.5 - m - 20) * i) / 2));
      w.push(at(47, m + 7), at(40, m - 2), at(44, m - 9)); // and at the hub
      for (let i = 2; i >= 0; i--) w.push(at(33, a + 26.5 + ((m - 20 - a - 26.5) * i) / 2));
      holes.push(w);
    }
    const all = [outer, ...holes].flat();
    for (const f of THREE.ShapeUtils.triangulateShape(outer, holes)) {
      const p = f.map((i) => V(all[i].x, all[i].y, z));
      bag.tri(p, p.map((q) => flat(region, q.x, q.y, cx - R, cx + R, RY - R, RY + R)), V(0, 0, 1));
    }
  }
  function reel(cx, o) {
    const circle = (r, z, i, n, off = 0) => {
      const a = off + (i / n) * Math.PI * 2;
      return V(cx + r * Math.cos(a), RY + r * Math.sin(a), z);
    };
    // back flange
    for (let i = 1; i < 17; i++) {
      const p = [circle(R, 69.5, 0, 18, rad(10)), circle(R, 69.5, i, 18, rad(10)), circle(R, 69.5, i + 1, 18, rad(10))];
      sheet.tri(p, p.map((q) => flat(o.back, q.x, q.y, cx - R, cx + R, RY - R, RY + R)), V(0, 0, 1));
    }
    // wound tape; its edge only shows from above, so only the upper half has one
    const n = 14;
    const nAt = (i) => V(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2), 0);
    for (let i = 0; i < n / 2; i++) {
      tape.quad(
        [circle(o.pack, 69.5, i, n), circle(o.pack, 69.5, i + 1, n), circle(o.pack, 80, i + 1, n), circle(o.pack, 80, i, n)],
        [uvAt(AT.tapeSide, i / n, 1), uvAt(AT.tapeSide, (i + 1) / n, 1), uvAt(AT.tapeSide, (i + 1) / n, 0), uvAt(AT.tapeSide, i / n, 0)],
        nAt(i + 0.5),
        [nAt(i), nAt(i + 1), nAt(i + 1), nAt(i)]
      );
    }
    for (let i = 1; i < n - 1; i++) {
      const p = [circle(o.pack, 80, 0, n), circle(o.pack, 80, i, n), circle(o.pack, 80, i + 1, n)];
      tape.tri(p, p.map((q) => flat(AT.pack, q.x, q.y, cx - 68, cx + 68, RY - 68, RY + 68)), V(0, 0, 1));
    }
    flange(o.bag, cx, 82.5, o.front, o.spoke, o.gone);
    peg(solid, cx, RY, 82.5, 94, 17, 14, 10, AT.alu, AT.cap, AT.aluDust, o.turn);
  }
  reel(-103, { back: AT.metalBack, front: AT.metal, bag: sheet, spoke: 102, gone: -1, pack: 68, turn: rad(12) });
  reel(103, { back: AT.smokeBack, front: AT.smoke, bag: smoke, spoke: 115, gone: 1, pack: 52, turn: rad(25) });

  // ---- head cover
  {
    const X = 78;
    const prof = [[68, 148], [93, 148], [98, 153], [98, 195], [90, 204], [68, 204]]; // z, y
    for (let i = 0; i < 5; i++) {
      const [z0, y0] = prof[i], [z1, y1] = prof[i + 1];
      const p = [V(-X, y0, z0), V(X, y0, z0), V(X, y1, z1), V(-X, y1, z1)];
      const uv = i === 2 ? p.map((q) => flat(AT.head, q.x, q.y, -X, X, 150, 197))
        : i >= 3 ? p.map((q) => flat(AT.headTop, q.x, q.z, -X, X, 68, 98))
        : p.map((q) => flat(AT.alu, q.x, q.z, -X, X, 60, 100));
      solid.quad(p, uv, V(0, [-1, -1, 0, 1, 1][i], [0, 1, 1, 1, 0][i]));
    }
    for (const s of [-1, 1]) {
      const p = prof.map(([z, y]) => V(s * X, y, z));
      for (let i = 1; i < 5; i++) {
        const t = [p[0], p[i], p[i + 1]];
        solid.tri(t, t.map((q) => flat(AT.alu, q.z, q.y, 68, 98, 148, 204)), V(s, 0, 0));
      }
    }
  }
  // ---- meters
  for (const s of [-1, 1]) {
    const cx = s * 52, cy = 115;
    const c = (w, h, z) => [V(cx - w, cy - h, z), V(cx + w, cy - h, z), V(cx + w, cy + h, z), V(cx - w, cy + h, z)];
    const a = c(43, 27, 68), b = c(40, 24, 76);
    solid.quad(b, b.map((q) => flat(AT.meter, q.x, q.y, cx - 40, cx + 40, cy - 24, cy + 24)), V(0, 0, 1));
    for (let i = 0; i < 4; i++) {
      const p = [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]];
      const r = i === 2 ? AT.aluDust : AT.black;
      solid.quad(p, [uvAt(r, 0, 1), uvAt(r, 1, 1), uvAt(r, 1, 0), uvAt(r, 0, 0)], [V(0, -1, 1), V(1, 0, 1), V(0, 1, 1), V(-1, 0, 1)][i]);
    }
  }

  // ---- knobs
  for (const [x, r] of [[-164, 17], [-112, 17], [112, 16], [164, 16]])
    peg(solid, x, 45, 68, 92, r, r * 0.87, 10, AT.alu, AT.knob, AT.aluDust, rad(18));

  // ---- levers: tapered bars, tipped up or down
  function lever(x, y, y1, w, h, len, r) {
    const c = (cy, wx, hy, z) => [V(x - wx, cy - hy, z), V(x + wx, cy - hy, z), V(x + wx, cy + hy, z), V(x - wx, cy + hy, z)];
    const a = c(y, w * 0.7, h, 68), b = c(y1, w, h * 1.15, 68 + len);
    const sw = (s) => [uvAt(s, 0, 1), uvAt(s, 1, 1), uvAt(s, 1, 0), uvAt(s, 0, 0)];
    solid.quad(b, sw(r), V(0, 0, 1));
    for (let i = 0; i < 4; i++)
      solid.quad([a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]], sw(i === 2 ? AT.aluDust : r), [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)][i]);
  }
  lever(-52, 46, 56, 6, 5, 25, AT.black);
  lever(-18, 46, 35, 6, 5, 25, AT.alu);
  lever(40, 46, 49, 9, 7, 27, AT.black);

  // ---- tape ribbon: a smooth curve, cut finer where it bends
  function ribbon(pts, half, edgeOn, maxTurn, maxLen) {
    // pts: [x, y, z, twist]; twist 0 lies flat to the front
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), false, "centripetal");
    const N = (pts.length - 1) * 24;
    const P = [], T = [], W = [];
    let turn = 0, len = 0, lastP = curve.getPoint(0), lastT = curve.getTangent(0);
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPoint(u), t = curve.getTangent(u);
      turn += t.angleTo(lastT);
      len += p.distanceTo(lastP);
      lastP = p; lastT = t;
      if (i === 0 || i === N || turn > maxTurn || len > maxLen) {
        const f = u * (pts.length - 1), k = Math.min(Math.floor(f), pts.length - 2);
        P.push(p); T.push(t);
        W.push(pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (f - k));
        turn = len = 0;
      }
    }
    const side = P.map((p, i) => {
      if (edgeOn) return V(0, 0, half);
      return V(0, 0, 1).cross(T[i]).normalize().applyAxisAngle(T[i], W[i]).multiplyScalar(half);
    });
    for (let i = 1; i < side.length; i++) if (side[i].dot(side[i - 1]) < 0) side[i].negate();
    const face = side.map((s, i) => {
      const n = s.clone().cross(T[i]).normalize();
      return n.z < 0 ? n.negate() : n;
    });
    for (let i = 0; i < P.length - 1; i++) {
      const s0 = (i % 8) / 8, s1 = s0 + 1 / 8;
      tape.quad(
        [P[i].clone().sub(side[i]), P[i + 1].clone().sub(side[i + 1]), P[i + 1].clone().add(side[i + 1]), P[i].clone().add(side[i])],
        [uvAt(AT.tape, s0, 1), uvAt(AT.tape, s1, 1), uvAt(AT.tape, s1, 0), uvAt(AT.tape, s0, 0)],
        null,
        [face[i], face[i + 1], face[i + 1], face[i]]
      );
    }
  }
  // still threaded on the left: off the full reel, straight into the heads
  ribbon([[-169.5, 309, 74, 0], [-128, 244, 75, 0], [-76, 180, 76, 0]], 4, true, 0.3, 90);
  // spilled from the broken reel: down into one limp loop, back up, a second, and the loose end
  ribbon([
    [91, 268, 76, 0.6], [95, 244, 92, 0.4],
    [120, 216, 101, 0.2], [146, 172, 104, 0.2], [159, 122, 105, 0.5], [149, 87, 106, 0.9], [126, 77, 106, 0.8], [106, 97, 105, 0.3],
    [95, 145, 104, -0.1], [90, 200, 102, -0.5], [81, 228, 100, -0.8],
    [60, 217, 102, -0.6], [28, 180, 105, -0.1], [-8, 122, 106, 0.2], [-30, 70, 107, 0.5], [-18, 39, 107, 0.9],
    [12, 33, 107, 0.9], [39, 56, 106, 0.4], [51, 108, 106, -0.1], [58, 168, 105, -0.4],
    [70, 212, 105, -0.7], [82, 214, 107, -0.6], [83, 184, 108, 0.1], [73, 154, 108, 0.7],
  ], 4.3, false, 0.38, 48);

  // ---- cut cord at the back
  {
    const path = [V(130, 62, -100), V(131, 57, -106), V(134, 14, -107)];
    const ring = (i) => {
      const t = V(0, 0, 0).subVectors(path[Math.min(i + 1, 2)], path[Math.max(i - 1, 0)]).normalize();
      const u = V(1, 0, 0), w = V(0, 0, 0).crossVectors(t, u).normalize();
      return [0, 1, 2].map((k) => {
        const a = (k * Math.PI * 2) / 3;
        const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        return { p: path[i].clone().addScaledVector(n, 5), n };
      });
    };
    const m = mid(AT.black);
    for (let i = 0; i < 2; i++) {
      const a = ring(i), b = ring(i + 1);
      for (let k = 0; k < 3; k++) {
        const j = (k + 1) % 3;
        solid.quad([a[k].p, a[j].p, b[j].p, b[k].p], [m, m, m, m], a[k].n.clone().add(a[j].n), [a[k].n, a[j].n, b[j].n, b[k].n]);
      }
    }
    const e = ring(2).map((q) => q.p);
    const c = mid(AT.aluDust);
    solid.tri(e, [c, c, c], V(0, -1, 0));
  }

  const group = new THREE.Group();
  group.name = "reel_to_reel_deck";
  group.add(solid.mesh(solidMat, "deck"), sheet.mesh(sheetMat, "reels"), tape.mesh(tapeMat, "tape"), smoke.mesh(smokeMat, "smoked_flange"));
  return group;
}
