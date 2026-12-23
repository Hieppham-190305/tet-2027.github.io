// Each light is an independent point, including the embroidery and tiny windows.
// Packed coordinates are in the original 1536 x 1024 drawing space.
const HOUSE = 0;
const CHURCH = 1;
const GIRL = 2;
const MAI = 3;
const TERRACE = 4;
const GARDEN = 5;
const TAU = Math.PI * 2;
export const introLength = 6.8;

function ease(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function pointCloud(buffer) {
  const data = new DataView(buffer);
  if (!data.byteLength || data.byteLength % 8) throw new Error("Invalid light data");
  const points = [];
  for (let i = 0; i < data.byteLength; i += 8) {
    const x = data.getUint16(i, true);
    const y = data.getUint16(i + 2, true);
    const detail = data.getUint8(i + 7);
    const group = detail >> 5;
    const size = (detail & 31) / 12;
    let red = data.getUint8(i + 4);
    let green = data.getUint8(i + 5);
    let blue = data.getUint8(i + 6);

    // Strips of paving included in the original flower and dress masks
    // used to sway with the branch and double up with the stationary path.
    if (group === MAI && x < 1228 && y >= 926 && (y >= 928 || blue > 50)) continue;
    if (group === GIRL && y >= 915 && (x < 802 || x > 1073) && green > red * .38) continue;

    // The source path also picked up red flowers and green leaves. Keep
    // the sparkle intensity but give the paving its own warm gold palette.
    if (group === TERRACE) {
      const light = Math.max(red, green, blue);
      const highlight = ease((light - 155) / 100);
      red = light;
      green = light * (.58 + .14 * highlight);
      blue = light * (.19 + .19 * highlight);
    }

    addLight(group, x, y, size, red, green, blue);
  }
  addMaiSprigs(addLight);
  return points;

  function addLight(group, x, y, size, red, green, blue) {
    // Lights come in waves. The girl forms from her shoes to her headband,
    // while the branch grows from the bottom right towards the sky.
    const rise = (1024 - y) / 630;
    let arrival;
    switch (group) {
      case HOUSE: arrival = 1.75 + rise * .92 + x * .00082; break;
      case CHURCH: arrival = 2.55 + rise * .91; break;
      case GIRL: arrival = 3.05 + rise * 1.43; break;
      case MAI: arrival = 3.94 + rise * 1.13 + (1536 - x) * .00096; break;
      case TERRACE: arrival = 1.42 + x * .00136; break;
    }

    const phase = Math.random() * TAU;
    const duration = 1.32 + Math.random() * 1.45;
    const end = arrival + .78 * Math.random() + .14 * Math.sin(x / 74 + y / 113);
    points.push({
      x, y, red, green, blue, size, group, phase,
      start: Math.max(.05, end - duration),
      end, angle: Math.random() * TAU, distance: .47 + Math.random() * .74,
      turn: (Math.random() < .5 ? -1 : 1) * (.6 + Math.random() * 1.55),
      depth: .6 + Math.random() * 1.5,
      speed: .9 + Math.random() * 1.4,
    });
  }
}

// Grow extra sprigs in the same drawing coordinates as the original branch.
// Each dot shares the branch's arrival wave, wind and glow.
function addMaiSprigs(addLight) {
  function twig(x, y, cx, cy, endX, endY) {
    const steps = Math.ceil((Math.hypot(cx - x, cy - y) + Math.hypot(endX - cx, endY - cy)) / 4);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const px = u * u * x + 2 * u * t * cx + t * t * endX;
      const py = u * u * y + 2 * u * t * cy + t * t * endY;
      addLight(MAI, px, py, 1.9 - .48 * t, 235, 123 + 54 * t, 23);
    }
  }

  // Elliptical clusters of lights, with a brighter rim and a warm centre.
  function petal(x, y, angle, length, width) {
    const count = Math.round(length * width / 5);
    const c = Math.cos(angle), s = Math.sin(angle);
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt((i + .5) / count);
      const a = i * 2.39996;
      const u = length * r * Math.cos(a);
      const v = width * r * Math.sin(a);
      addLight(MAI, x + u * c - v * s, y + u * s + v * c, 1.85 + .45 * r,
        255, 161 + 61 * r, 22 + 36 * r);
    }
  }

  function flower(x, y, size, angle) {
    for (let i = 0; i < 5; i++) {
      const a = angle + i * TAU / 5;
      petal(x + size * .59 * Math.cos(a), y + size * .54 * Math.sin(a),
        a, size * .43, size * .31);
    }
    petal(x, y, angle, size * .2, size * .2);
  }

  function bud(x, y, tx, ty, size) {
    twig(x, y, tx, y, tx, ty);
    petal(tx, ty, Math.atan2(ty - y, tx - x), size, size * .65);
  }

  twig(1322, 583, 1300, 503, 1248, 482);
  twig(1248, 482, 1212, 449, 1180, 454);
  bud(1180, 454, 1164, 444, 10);
  bud(1201, 455, 1198, 429, 12);
  bud(1241, 474, 1200, 493, 11);
  bud(1285, 511, 1257, 527, 9);
  bud(1296, 526, 1307, 493, 13);
  flower(1248, 482, 39, -.51);

  twig(1282, 610, 1259, 663, 1210, 681);
  twig(1210, 681, 1170, 672, 1143, 691);
  bud(1143, 691, 1131, 685, 9);
  bud(1170, 681, 1157, 657, 11);
  bud(1253, 652, 1257, 700, 12);
  flower(1210, 681, 32, .28);

  twig(1530, 921, 1476, 968, 1383, 957);
  bud(1383, 957, 1364, 948, 9);
  bud(1429, 957, 1403, 966, 8);
  bud(1493, 944, 1497, 965, 10);
  flower(1453, 953, 21, -.18);
}

// Sample the same passing gust everywhere, with a delay for distance and
// flexibility. The animation clock can pause or restart without any catch-up.
function breeze(t) {
  return .16 + .30 * Math.sin(1.65 * t + 1.4) + .094 * Math.sin(2.86 * t + .75)
    + .082 * Math.sin(.81 * t + 1.4);
}

function createWind() {
  // Delay samples are 20 ms apart. Neighbouring particles move together.
  const gust = new Float32Array(160);
  const ripple = new Float32Array(160);
  const light = new Float32Array(160);
  return {
    gust, ripple, light,
    update(time) {
      const strength = ease((time - 3.8) / 2.8);
      for (let i = 0; i < gust.length; i++) {
        const t = time - (i - 64) * .02;
        gust[i] = strength * (breeze(t) - .095);
        ripple[i] = strength * (.7 * Math.sin(3.8 * t) + .3 * Math.sin(5.3 * t + .7));
        light[i] = 1 + strength * (.077 * Math.sin(t * 1.36) + .036 * Math.sin(t * 2.04));
      }
      this.breath = strength * Math.sin(time * 1.54);
      this.lean = strength * (2.5 * Math.sin(time * .88) + 1.4 * Math.sin(time * 1.23));
      this.tilt = strength * (.017 * Math.sin(time * .84 + .6) + .01 * Math.sin(time * 1.37));
    },
  };
}

// Trace the actual curls in the drawing. The tips turn back towards the
// shoulder, so their distance along a lock is different from their height.
function hairGuides() {
  const curves = [
    [[912,550],[914,577],[922,602],[923,624],[928,644],[940,659],[959,670],[971,682],[972,694],[964,705],[952,710],[945,706]],
    [[928,550],[933,573],[941,595],[946,619],[955,639],[973,652],[987,667],[989,683],[984,702],[972,712],[959,715]],
    [[949,550],[959,575],[968,604],[980,622],[996,636],[1007,654],[1010,673],[1005,695],[998,711],[989,718]],
    [[975,550],[988,574],[998,600],[1015,617],[1030,631],[1040,652],[1042,673],[1035,700],[1018,716],[1001,724],[991,724]],
    [[1005,550],[1009,575],[1016,597],[1030,614],[1051,631],[1062,649],[1066,667],[1061,685],[1051,702],[1031,713]],
    [[1036,550],[1033,574],[1039,596],[1054,612],[1074,627],[1086,645],[1089,664],[1085,680],[1071,698],[1045,710]],
    [[1068,550],[1057,572],[1056,589],[1064,606],[1081,618],[1096,630],[1106,645],[1108,663],[1102,678],[1090,687]],
    // Two fine wisps break away from the outside of the thicker locks.
    [[1057,573],[1059,587],[1068,601],[1084,612],[1100,621],[1115,633],[1122,646],[1123,656],[1120,666]],
    [[921,589],[921,603],[918,620],[918,637],[924,655],[938,668],[952,676],[960,686],[959,695],[951,700],[942,697]],
  ];
  return curves.map((curve, index) => {
    const side = index < 7 ? (index - 3) / 3 : index === 7 ? 1.4 : -1.4;
    const softness = [1.04, .98, 1.01, .96, 1, 1.06, 1.14, 1.48, 1.32][index];
    const bones = curve.slice(1).map(([endX, endY], i) => {
      const [x, y] = curve[i];
      const vx = endX - x;
      const vy = endY - y;
      return { x, y, vx, vy, length: Math.hypot(vx, vy), angle: 0, speed: 0 };
    });
    const length = bones.reduce((sum, bone) => sum + bone.length, 0);
    let distance = 0;
    for (const b of bones) {
      b.u = (distance + b.length / 2) / length;
      b.flex = ease(b.u / .78) * softness;
      b.frequency = (16 - b.u * 8.7) / softness;
      distance += b.length;
    }
    return { bones, side, fine: index >= 7 };
  });
}

// Bind each light once. Soft weights keep neighbouring locks connected
// without flattening the individual curls at the ends.
function bindHair(p, guides) {
  const weights = guides.map(({ bones }) => {
    let best = Infinity;
    let bone;
    for (const b of bones) {
      const x = p.x - b.x;
      const y = p.y - b.y;
      const t = Math.max(0, Math.min(1, (x * b.vx + y * b.vy) / (b.length * b.length)));
      const d2 = (x - t * b.vx) ** 2 + (y - t * b.vy) ** 2;
      if (d2 < best) {
        best = d2;
        bone = b;
      }
    }
    return { bone, weight: 1 / (72 + best) ** 1.55, x: p.x - bone.x, y: p.y - bone.y };
  });
  const nearest = weights.sort((a, b) => b.weight - a.weight).slice(0, 3);
  const total = nearest.reduce((sum, a) => sum + a.weight, 0);
  for (const a of nearest) a.weight /= total;
  return nearest;
}

function simulateHair(guides) {
  const rate = 120;
  const start = Math.round(5.25 * rate);
  let tick = start;
  return time => {
    // Fixed time steps keep the momentum consistent on slow phones. Replay
    // and direct chapter links start from the same settled state.
    const target = Math.max(start, Math.floor(time * rate));
    if (target < tick || target - tick > 3 * rate) {
      tick = Math.max(start, target - 3 * rate);
      for (const { bones } of guides) {
        for (const b of bones) b.angle = b.speed = 0;
      }
    }
    while (tick < target) {
      const now = ++tick / rate;
      const strength = ease((now - 5.25) / 1.3);
      for (const { bones, side, fine } of guides) {
        const air = now + side * .12;
        const eddy = (fine ? .19 : .086) * Math.sin(4.15 * air + side * 2);
        let parent = 0;
        for (const b of bones) {
          const u = b.u;
          const flow = breeze(air - .37 * u);
          const curl = u * (.075 * Math.sin(3.64 * air - 3.8 * u + side) + u * eddy);
          // A damped torsion spring follows the previous link and the wind.
          // The lighter ends continue moving briefly when the gust subsides.
          const force = strength * ((.89 + .15 * u) * flow + curl);
          const rest = .54 * parent + .46 * force;
          const k = b.frequency;
          const damping = 1.58 - .56 * u;
          b.speed += (k * k * (rest - b.angle) - damping * k * b.speed) / rate;
          b.angle += b.speed / rate;
          parent = b.angle;
        }
      }
    }
    for (const { bones } of guides) {
      let dx = 0;
      let dy = 0;
      for (const b of bones) {
        // Rotate each original segment about its moving parent. Its length
        // stays fixed even where a lock bends upwards at the tip.
        const angle = b.flex * (b.angle + b.speed * Math.max(0, time - tick / rate));
        b.sin = Math.sin(angle);
        b.cosDelta = Math.cos(angle) - 1;
        b.dx = dx;
        b.dy = dy;
        dx += b.vx * b.cosDelta + b.vy * b.sin;
        dy += b.vy * b.cosDelta - b.vx * b.sin;
      }
    }
  };
}

// Separate the gold strands below the headband from the red shoulders and hands.
function rigHair(points) {
  const strands = [];
  const shoulders = [];
  const roots = 550;
  const guides = hairGuides();
  const mainLocks = guides.filter(g => !g.fine);
  const simulate = simulateHair(guides);

  for (const p of points) {
    const { x, y, red, green, blue } = p;
    if (p.group !== GIRL || y <= roots || y > 734 || x < 882) continue;
    const hair = y <= 724 && x >= 910 && (y < 601 ||
      (x >= 920 && green > red * .32 && (blue < 17 || green > red * .5) &&
        (y < 707 || x < 1062) && (y < 713 || x < 1036) && (y < 720 || x < 1014)));
    if (!hair) {
      if (y >= 601) shoulders.push(p);
      continue;
    }
    strands.push({ p, weights: bindHair(p, mainLocks) });
  }

  // Keep flyaway lights on their own guide, thinning towards the very end.
  const originalCount = strands.length;
  for (const guide of guides) {
    if (!guide.fine) continue;
    let along = 0;
    for (const bone of guide.bones) {
      for (; along < bone.length; along += 5.4) {
        const t = along / bone.length;
        const x = t * bone.vx;
        const y = t * bone.vy;
        const seed = strands[(strands.length - originalCount) % originalCount].p;
        const p = { ...seed, x: bone.x + x, y: bone.y + y, red: 240, green: 151, blue: 32,
          size: 1.57 - .64 * bone.u, exposure: .84 - .44 * bone.u };
        strands.push({ p, fine: true, weights: [{ bone, weight: 1, x, y }] });
        points.push(p);
      }
      along -= bone.length;
    }
  }

  // Continue the staggered red stitch pattern across the hidden back panel.
  const back = [];
  for (let row = 0; row < 20; row++) {
    const y = 608 + row * 6;
    for (let x = 922 + (row % 2) * 3; x < 1024 + row * 2.7; x += 6) {
      if (shoulders.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < 21)) continue;
      const stitch = shoulders[back.length % shoulders.length];
      back.push({ ...stitch, x: x + Math.sin(stitch.phase), y,
        red: 144 + stitch.phase * 12, green: 14, blue: 29, size: 1.65 });
    }
  }
  shoulders.push(...back);
  points.push(...back);

  // Index the fabric by row. Only dots within a strand's soft shadow
  // need a distance check when the wind exposes the back of the dress.
  const rows = Array.from({ length: 750 }, () => []);
  for (const p of shoulders) {
    for (let y = p.y - 12; y <= p.y + 12; y++) rows[y].push(p);
  }

  return function sway(time) {
    simulate(time);
    for (const p of shoulders) p.distance2 = 144;
    for (const { p, weights, fine } of strands) {
      let dx = 0;
      let dy = 0;
      for (const { bone: b, weight, x, y } of weights) {
        dx += weight * (b.dx + x * b.cosDelta + y * b.sin);
        dy += weight * (b.dy + y * b.cosDelta - x * b.sin);
      }
      p.windX = dx;
      p.windY = dy;
      const x = p.x + p.windX;
      const y = p.y + p.windY;
      if (fine || y >= rows.length - .5) continue;
      for (const dot of rows[Math.round(y)]) {
        const distance2 = (dot.x - x) ** 2 + (dot.y - y) ** 2;
        if (distance2 < dot.distance2) dot.distance2 = distance2;
      }
    }
    for (const p of shoulders) p.exposure = ease((Math.sqrt(p.distance2) - 5) / 7);
  };
}

// Render a small additive light with a hot centre and a dim halo. Reuse the
// subpixel footprints so thousands of moving dots need no per-frame gradients.
function makeStamps(stride) {
  const stamps = [];
  for (let size = 0; size <= 16; size++) {
    const radius = Math.max(.42, size * .2);
    const edge = Math.ceil(radius * 2.35);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const offsets = [];
        const weights = [];
        for (let dy = -edge; dy <= edge; dy++) {
          for (let dx = -edge; dx <= edge; dx++) {
            const d2 = ((dx - col / 4) ** 2 + (dy - row / 4) ** 2) / (radius * radius);
            const value = .97 * Math.exp(-1.72 * d2) + .115 * Math.exp(-.54 * d2);
            if (value < .011) continue;
            offsets.push((dy * stride + dx) * 4);
            weights.push(value);
          }
        }
        stamps.push({ offsets: Int32Array.from(offsets), weights: Float32Array.from(weights) });
      }
    }
  }
  return stamps;
}

function createPainter(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  // Let the canvas clip halos at the viewport edges. A padded row prevents
  // a stamp on the right from wrapping around to the left of the next row.
  const pad = 16;
  const frame = ctx.createImageData(canvas.width + 2 * pad, canvas.height + 2 * pad);
  const pixels = frame.data;
  const clear = new Uint32Array(pixels.buffer);
  const stamps = makeStamps(frame.width);

  function glow(x, y, radius, red, green, blue, energy) {
    x += pad;
    y += pad;
    if (x < 9 || y < 9 || x > frame.width - 10 || y > frame.height - 10 || energy < .01) return;
    const offset = ((y | 0) * frame.width + (x | 0)) * 4;
    const sample = Math.min(16, Math.round(radius * 5)) * 16 + ((y * 4) & 3) * 4 + ((x * 4) & 3);
    const stamp = stamps[sample];
    for (let k = 0; k < stamp.offsets.length; k++) {
      const j = offset + stamp.offsets[k];
      const alpha = energy * stamp.weights[k];
      pixels[j] += red * alpha;
      pixels[j + 1] += green * alpha;
      pixels[j + 2] += blue * alpha;
    }
  }
  return {
    begin() { clear.fill(0xff000000); },
    glow,
    finish() { ctx.putImageData(frame, -pad, -pad); },
  };
}

// Sample the numerals once, then move the same gold sparks between digits.
function numeral(text) {
  const glyph = document.createElement("canvas");
  glyph.width = 540;
  glyph.height = 176;
  const brush = glyph.getContext("2d", { willReadFrequently: true });
  brush.font = '184px "Times New Roman", Georgia, serif';
  brush.textAlign = "center";
  brush.textBaseline = "alphabetic";
  const advance = 111;
  for (let i = 0; i < text.length; i++) {
    brush.fillText(text[i], 270 + advance * (i - (text.length - 1) / 2), 150);
  }
  const pixels = brush.getImageData(0, 0, glyph.width, glyph.height).data;
  const targets = [];
  for (let y = 1; y < 176; y += 3) {
    for (let x = 1; x < 540; x += 3) {
      if (pixels[(y * 540 + x) * 4 + 3] > 94) {
        targets.push({ x: x - 270 + Math.random() * 1.4, y: y - 86 + Math.random() * 1.4 });
      }
    }
  }
  return targets;
}

const digits = Array.from({ length: 11 }, (_, i) => i ? numeral(String(i)) : []);
const seeds = Array.from({ length: Math.max(...digits.map(d => d.length)) }, () => Math.random() * TAU);
const yearDissolve = 4.25;
const greetingAt = 5.56;

// The layout determines both the rocket impact points and the letters.
// All coordinates here use canvas pixels, including on high-DPI displays.
function cluster(type, at, x, y, radius) {
  return { type, at, x, y, radius, stars: [] };
}

function addStar(group, x, y, size, energy, phase = Math.random() * TAU) {
  const spread = group.radius * (.15 + .68 * Math.random());
  group.stars.push({
    x, y, phase, size, energy,
    dx: Math.cos(phase) * spread,
    dy: Math.sin(phase) * spread - group.radius * .21,
    warmth: Math.random(),
    duration: .63 + .38 * Math.random(),
  });
}

// Fit the ink, including the calligraphic flourishes, into the launch area.
// Each numeral receives its own burst, even where adjacent strokes overlap.
function sampleYear(family) {
  const mask = document.createElement("canvas");
  const brush = mask.getContext("2d", { willReadFrequently: true });
  brush.font = "240px " + family;
  const glyphs = [..."2027"].map(char => ({ char, ...inkBounds(brush.measureText(char)) }));
  const gap = 12;
  const width = glyphs.reduce((sum, g) => sum + g.width + gap, -gap);
  const above = Math.max(...glyphs.map(g => g.above));
  const height = above + Math.max(...glyphs.map(g => g.below));
  const scale = Math.min(480 / width, 164 / height);
  let left = -width / 2;
  return glyphs.map(g => {
    mask.width = Math.ceil(g.width * scale) + 8;
    mask.height = Math.ceil(height * scale) + 8;
    brush.font = "240px " + family;
    brush.setTransform(scale, 0, 0, scale, 4, 4);
    brush.lineWidth = 1.1;
    brush.strokeText(g.char, g.left, above);
    brush.fillText(g.char, g.left, above);
    const pixels = brush.getImageData(0, 0, mask.width, mask.height).data;
    const points = [];
    for (let y = 1; y < mask.height; y += 2) {
      for (let x = 1; x < mask.width; x += 2) {
        const alpha = pixels[(y * mask.width + x) * 4 + 3] / 255;
        if (alpha < .15) continue;
        points.push({ x: left * scale + x - 4 + Math.random() * .75,
          y: y - 4 - height * scale / 2 + Math.random() * .75, alpha });
      }
    }
    const center = (left + g.width / 2) * scale;
    left += g.width + gap;
    return { center, points };
  });
}

function inkBounds(metrics) {
  return {
    left: metrics.actualBoundingBoxLeft,
    width: metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
    above: metrics.actualBoundingBoxAscent,
    below: metrics.actualBoundingBoxDescent,
  };
}

function yearGroups(view, numerals) {
  const { centerX, centerY, numberScale } = view;
  return numerals.map(({ center, points }, i) => {
    const group = cluster("year", 1.04 + i * .22, centerX + center * numberScale,
      centerY, 92 * numberScale);
    for (const { x, y, alpha } of points) {
      addStar(group, centerX + x * numberScale, centerY + y * numberScale,
        (.8 + Math.random() * .65) * Math.max(.54, numberScale), 1.3 * alpha);
    }
    return group;
  });
}

// Read the actual line breaks so a phone in portrait gets its own volleys.
// The DOM also supplies a readable alternative for reduced motion.
function measureLines(element) {
  const node = element.firstChild;
  const range = document.createRange();
  const lines = [];
  for (const word of node.textContent.matchAll(/\S+/gu)) {
    range.setStart(node, word.index);
    range.setEnd(node, word.index + word[0].length);
    const rect = range.getBoundingClientRect();
    const last = lines.at(-1);
    if (!last || Math.abs(last.top - rect.top) > 2) {
      lines.push({ text: word[0], top: rect.top, y: rect.top + rect.height / 2,
        left: rect.left, right: rect.right });
    } else {
      last.text += " " + word[0];
      last.right = rect.right;
    }
  }
  return lines;
}

function wordGroups(element, ratio, at, isHeading) {
  const style = getComputedStyle(element);
  const fontSize = parseFloat(style.fontSize) * ratio;
  const mask = document.createElement("canvas");
  const brush = mask.getContext("2d", { willReadFrequently: true });
  const result = [];
  for (const line of measureLines(element)) {
    const width = (line.right - line.left) * ratio;
    const cx = (line.left + line.right) * ratio / 2;
    const cy = line.y * ratio;
    const count = isHeading ? 3 : 2;
    const groups = Array.from({ length: count }, (_, i) =>
      cluster(isHeading ? "heading" : "wish", at + i * .15,
        cx + ((i + .5) / count - .5) * width, cy, fontSize * (isHeading ? 1.12 : 1.28)));
    mask.width = Math.ceil(width + fontSize);
    mask.height = Math.ceil(fontSize * 1.8);
    brush.font = style.fontStyle + " " + style.fontWeight + " " + fontSize + "px " + style.fontFamily;
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.fillText(line.text, mask.width / 2, mask.height / 2, width);
    const data = brush.getImageData(0, 0, mask.width, mask.height).data;
    const step = Math.max(1, Math.floor(fontSize / (isHeading ? 48 : 40)));
    for (let y = 0; y < mask.height; y += step) {
      for (let x = 0; x < mask.width; x += step) {
        const alpha = data[(y * mask.width + x) * 4 + 3] / 255;
        if (alpha < .1) continue;
        const px = x - mask.width / 2;
        const index = Math.floor((px / width + .5) * count);
        const group = groups[Math.min(count - 1, Math.max(0, index))];
        // Align small accents to the pixel grid, even on fractional line heights.
        addStar(group, Math.round(cx + px), Math.round(cy + y - mask.height / 2),
          step * .58, alpha * 1.15);
      }
    }
    result.push(...groups);
    at += isHeading ? 1.28 : .92;
  }
  return result;
}

function drawCluster(view, group, time, age, release) {
  if (age < 0 || release > 1.6) return;
  const year = group.type === "year";
  const ivory = group.type === "wish";
  const { glow } = view;
  // The stars retain their shell's colour during the burst, then burn gold.
  const tint = .8 * (1 - ease((age - .52) / (year ? 1.86 : 1.08)));
  const [red, green, blue] = group.tint;
  for (const p of group.stars) {
    let x = p.x;
    let y = p.y;
    let energy = p.energy;
    let size = p.size;
    if (age < p.duration) {
      // Launch with a radial kick, then brake and settle into the glyph.
      const u = age / p.duration;
      const drag = (1 - u) ** 3;
      const arc = 6.75 * u * (1 - u) ** 2;
      x += (group.x - p.x) * drag + p.dx * arc;
      y += (group.y - p.y) * drag + p.dy * arc;
      energy *= .23 + .77 * ease(u);
      size *= 1 + .35 * arc;
      if (p.phase < 1.55) {
        const back = Math.max(0, u - .062);
        const tail = 6.75 * back * (1 - back) ** 2;
        glow(p.x + (group.x - p.x) * (1 - back) ** 3 + p.dx * tail,
          p.y + (group.y - p.y) * (1 - back) ** 3 + p.dy * tail,
          size * .85, red, green, blue, energy * .7);
      }
    }
    if (release > 0) {
      const fall = ease((release - p.warmth * .4) / 1.15);
      x += p.dx * fall;
      y += group.radius * fall * (.6 + fall) + p.dy * fall * .35;
      energy *= (1 - fall) ** 2;
    }
    const twinkle = Math.sin(time * 3 + p.phase);
    const glint = Math.max(0, Math.sin(time * 4.2 + p.phase * 17) - .968);
    energy *= .95 + (ivory ? .08 : .23) * twinkle + glint * 11;
    const g = ivory ? 211 + 32 * p.warmth : 163 + 74 * p.warmth;
    const b = ivory ? 154 + 62 * p.warmth : 51 + 100 * p.warmth;
    glow(x, y, size, 255 + (red - 255) * tint, g + (green - g) * tint, b + (blue - b) * tint, energy);
  }
}

function drawCountdown(view, digit, transition) {
  const { glow, centerX, centerY, numberScale } = view;
  const target = digits[digit];
  const previous = digits[digit + 1] ?? target;
  const t = ease(transition * 3.05);
  const scatter = 17 * Math.sin(t * Math.PI);
  for (let i = 0; i < Math.max(previous.length, target.length); i++) {
    const to = target[i % target.length];
    const from = previous[i % previous.length];
    const x = from.x * (1 - t) + to.x * t + Math.cos(seeds[i]) * scatter;
    const y = from.y * (1 - t) + to.y * t + Math.sin(seeds[i]) * scatter;
    const energy = i >= target.length ? 1 - t : previous === target || i >= previous.length ? t : 1;
    const warmth = seeds[i] / TAU;
    glow(centerX + x * numberScale, centerY + y * numberScale,
      (1.14 + .92 * warmth) * Math.max(.48, numberScale),
      255, 165 + 74 * warmth, 58 + 116 * warmth, energy * 1.26);
  }
}

// Build reusable garden details from the same lights as the balcony tree.
// Tree and hedge particles have their own flight and twinkle like the rest.
function gardenDetails(points) {
  const green = points.filter(p => p.group === HOUSE && p.green >= p.red * .98);
  const tree = green.filter(p => p.x >= 270 && p.x < 445 && p.y >= 640 && p.y < 750)
    .map(p => ({ ...p, group: GARDEN, x: p.x - 361, y: p.y - 645 }));
  const hedge = green.filter(p => p.x > 470 && p.x < 731 && p.y >= 794 && p.y < 919)
    .map(p => ({ ...p, group: GARDEN, x: (p.x - 470) / 261, y: p.y - 794 }));

  let seed = 0;
  for (const [dy, length, bend] of [[142, 108, 5], [92, 46, -40], [77, 32, 36]]) {
    for (let i = 0; i < length; i += 1.8) {
      const t = i / length;
      const x = bend * t ** 1.4 + 3 * Math.sin(t * 4) + Math.random() * 3;
      tree.push({ ...tree[seed++], x, y: dy - i, red: 194, green: 116, blue: 41, size: 1.8 - .55 * t });
    }
  }
  // Keep the original left-to-right arrival wave when sampling fewer lights.
  const path = points.filter(p => p.group === TERRACE).sort((a, b) => a.x - b.x);
  return { tree, hedge, path };
}

function positionScene(points, garden, width, height, { portrait, churchOnly, tablet, phone }) {
  // Use the viewport's full width as the stage. Height limits the subjects,
  // never the distance between the left roof and the rightmost mai branch.
  const compact = phone || tablet;
  const scale = Math.min(width / (churchOnly ? 1210 : 1690),
    height / (portrait ? 2110 : compact ? 1750 : 1550));
  const span = width / scale;
  const bottom = height * (portrait ? .977 : .995);
  const girlSize = churchOnly && portrait ? 1.09 : 1;
  const houseSize = Math.min(compact ? 1.05 : 1.2, span / 1670);
  const houseEnd = churchOnly ? 0 : 470 * houseSize;
  // Centre the whole silhouette on phones, including the longer left hem.
  const girl = phone ? span / 2 + (953 - (755 + 1117) / 2) * girlSize
    : span * (churchOnly ? .535 : .59);
  // A shallow rise with a level crown and a smooth taper at both edges.
  function groundAt(x) {
    const t = Math.min(1, Math.abs(x - girl) / (x < girl ? girl : span - girl));
    return 70 + 50 * (1 - t * t) ** (x < girl ? 1.85 : 2.15);
  }
  const lift = groundAt(girl) - 96;
  const branchWidth = 1521 - 1119;
  const maiSize = phone ? Math.min(1.2, (span - girl - (1117 - 953 + 24) * girlSize) / branchWidth)
    : Math.min(1.2, (span - girl - 161 * girlSize) / 400);
  // Mirror the branch's inner edge and align the cross with its highest bud.
  const inset = 14 * girlSize;
  const churchSize = phone ? (branchWidth * maiSize - inset) / (650 - 446)
    : churchOnly ? 1.27 : Math.min(compact ? 1.23 : 1.32, span / 1590);
  const church = phone ? inset + (548 - 446) * churchSize
    : churchOnly ? span * .255 : Math.max(houseEnd + 115, span * .357);
  // Keep buildings upright. Let the slope hide the bottom of the walls.
  const foundation = groundAt(church);
  const maiTop = 84 + (941 - 382) * maiSize;
  // Follow the three tiers of low buds in the drawing. Ease their tips
  // towards the slope without moving the upper blooms or their falling petals.
  function maiElevation(x, y) {
    const rim = 925 + 16 * ease((x - 1185) / 42) + 32 * ease((x - 1320) / 78);
    const gap = 12 + 5 * ease((1400 - x) / 255);
    const ground = groundAt(span + (x - 1521) * maiSize);
    const original = maiTop - (y - 382) * maiSize + 48 * ease((y - 382) / (941 - 382));
    const lowered = ground + gap + (rim - y) * maiSize;
    return original + (lowered - original) * ease((y - 620) / 285);
  }
  const churchHeight = phone ? (maiTop - foundation) / (770 - 533) : churchSize;
  const churchBase = phone ? foundation - 23 * churchHeight : foundation + 120;
  const houseBase = groundAt(0);
  const activePoints = [];

  // Coordinates are measured from the left and up from the ground.
  function place(point, x, elevation, size, shade = 1, treeX) {
    // Trees follow the terrain at their roots without bending their crowns.
    const localHeight = elevation;
    if (point.group === GARDEN) elevation += groundAt(treeX ?? x) - 100;
    if (point.group === HOUSE || point.group === CHURCH || point.group === GARDEN) {
      shade *= ease((elevation - groundAt(x)) / 14);
    }
    if (shade <= .01 || x < -16 || x > span + 16) return;
    point.tx = x * scale;
    point.ty = bottom - elevation * scale;
    point.radius = Math.max(compact ? .57 : .67, point.size * scale * size * 1.04);
    point.shade = shade;
    const { group, x: px, y: py } = point;
    let lag = (x - girl) / span * 1.85;
    let dx = 0;
    let dy = 0;
    let flutter = 0;
    if (group === MAI) {
      // Each flowering sprig pivots from the branch entering at the right.
      // A bud at the free end traces a wider arc than one near the trunk.
      const length = 1534 - px;
      const tip = ease(length / 225);
      const height = ease((941 - py) / 560);
      lag += .08 + .44 * tip + .16 * height;
      dx = (15 + 39 * height) * ease(length / 180) * maiSize;
      // The low buds swing sideways, with less vertical travel near the hill.
      const swing = .32 + .68 * ease((918 - py) / 140);
      dy = -length * (.104 + .032 * height) * maiSize * swing;
      flutter = 3.2 * tip * maiSize;
    } else if (group === GARDEN) {
      if (treeX !== undefined) {
        const trunk = Math.max(0, localHeight - 121);
        const crown = ease(trunk / 150);
        lag += .13 + .35 * crown;
        dx = trunk * .085 * crown;
        dy = (x - treeX) * .09 * crown;
        flutter = crown * 2.5;
      } else {
        const leaf = ease((localHeight - 93) / 113);
        lag += .23 + leaf * .16;
        dx = leaf * 9;
        dy = leaf * -2;
        flutter = leaf * 1.4;
      }
    } else if (group === HOUSE && point.green >= point.red * .98 && point.blue < 45) {
      const leaf = ease((elevation - houseBase) / 120);
      lag += .31;
      dx = leaf * 12;
      dy = -leaf * 3;
      flutter = leaf * 1.7;
    } else if (group === GIRL) {
      // The shoulders rise with each breath. The two loose panels respond
      // below the waist while the trousers, shoes and path stay grounded.
      point.upper = ease((808 - py) / 189);
      point.head = ease((610 - py) / 56);
      if (py > 741 && py < 945 && (py < 896 || point.green < point.red * .46)) {
        const drop = ease((py - 741) / 165);
        const side = (px - 961) / 178;
        const loose = drop * (.12 + .88 * ease(Math.abs(side)));
        lag += .12 + drop * .54 + side * .13;
        dx = 38 * loose * girlSize;
        dy = -22 * side * loose * girlSize;
        flutter = 5.2 * loose * girlSize;
      }
    } else if (group === HOUSE || group === CHURCH) {
      // Group the warm windows by floor, leaving the walls in place.
      lag += py < 730 ? .65 : .21;
    }
    point.delay = Math.max(0, Math.min(159, Math.round(64 + 50 * lag)));
    point.bendX = dx * scale;
    point.bendY = dy * scale;
    point.flutter = flutter * scale;
    activePoints.push(point);
  }

  for (const p of points) {
    const { x, y } = p;
    switch (p.group) {
      case HOUSE:
        if (churchOnly) break;
        if (x < 470 || (x < 482 && y < 850)) {
          place(p, (x - 9) * houseSize, houseBase + (924 - y) * houseSize, houseSize);
        } else if (y >= 700) {
          // Distant windows and foliage belong to the hill below the church.
          place(p, church + (x - 548) * churchSize, churchBase + (793 - y) * churchSize, churchSize,
            ease((girl - 126 - church - (x - 548) * churchSize) / 65));
        }
        break;
      case CHURCH:
        // Ignore the corner of the original balcony that overlaps this layer.
        if (x < 476 && y >= 753) break;
        place(p, church + (x - 548) * churchSize, churchBase + (793 - y) * churchHeight, churchSize);
        break;
      case GIRL:
        // Skip stray lights from the distant windows and leaves near her sleeves.
        if (y > 742 && y < 795 && x < 842) break;
        if (p.green > p.red * .95 && (x < 860 || x > 1100)) break;
        place(p, girl + (x - 953) * girlSize, lift + 49 + (986 - y) * girlSize, girlSize);
        break;
      case MAI:
        place(p, span + (x - 1521) * maiSize, maiElevation(x, y), maiSize);
        break;
    }
  }

  // Fill deeper columns with more lights, keeping the spacing even on the slopes.
  const pitch = Math.max(5.2, 7.6 * scale);
  const columns = Math.max(1, Math.round(width / pitch));
  const heights = Array.from({ length: columns }, (_, i) => groundAt((i + .5) * span / columns));
  const totalHeight = heights.reduce((sum, h) => sum + h, 0);
  // Budget half a cell per column for rounding so no particle is used twice.
  const rowDensity = Math.min(scale / pitch, (garden.path.length - columns * .5) / totalHeight);
  const counts = heights.map(h => Math.max(1, Math.round(h * rowDensity)));
  const stride = garden.path.length / counts.reduce((a, b) => a + b, 0);
  let index = 0;
  for (let col = 0; col < columns; col++) {
    for (let row = 0; row < counts[col]; row++) {
      const p = garden.path[Math.floor(index++ * stride)];
      const jitterX = (p.phase / TAU - .5) * .56;
      const jitterY = (p.depth - 1.35) * .38;
      const x = (col + (row % 2 ? .68 : .32) + jitterX) * span / columns;
      const surface = groundAt(x);
      const elevation = (row + .5 + jitterY) * surface / counts[col];
      const foot = Math.abs((x - girl) / girlSize - 10);
      const clearShoes = 1 - ease((94 - foot) / 13) * ease((elevation - lift - 36) / 12);
      // Catch the light along the upper slope and soften it below the shoes.
      const depth = surface - elevation;
      const shadow = (1 - ease(foot / 120)) * Math.exp(-Math.abs(elevation - lift - 45) / 15);
      const shade = ease(elevation / 49) * (.63 + 1.08 * Math.exp(-depth / 29)) * (1 - .62 * shadow);
      place(p, x, elevation, pitch / (7.6 * scale), clearShoes * shade);
    }
  }

  // Keep the hedge out of the space between the lower buds and the path.
  const branchLeft = span - branchWidth * maiSize;
  function plant(p, x, elevation, size, shade, treeX) {
    const hem = 117 + 91 * ease((313 - elevation) / 183);
    const edge = x < girl ? girl - hem * girlSize - x : x - girl - 148 * girlSize;
    const opacity = shade * ease(edge / 34) * ease((branchLeft - x) / 70);
    if (opacity > .01) place({ ...p }, x, elevation, size, opacity, treeX);
  }

  const start = houseEnd || -30;
  const patches = Math.ceil((span - start) / 265);
  const step = (span + 24 - start) / patches;
  const hillRadius = phone ? 102 * churchSize : 98;
  const hedgeTop = 100 + (churchBase - foundation) + 9;
  for (let i = 0; i < patches; i++) {
    for (const p of garden.hedge) {
      const x = start + (i + (i % 2 ? 1 - p.x : p.x)) * step;
      const hill = ease((hillRadius + 162 - Math.abs(x - church)) / 162);
      const top = 207 + 24 * Math.sin(x / 117) + 13 * Math.cos(x / 44);
      plant(p, x, top + (hedgeTop - top) * hill - p.y * 1.2, 1.25, .85);
    }
  }

  function grove(from, to, heightFactor) {
    const gap = to - from;
    if (gap < 120) return;
    const count = Math.max(1, Math.round(gap / 196));
    const spacing = gap / count;
    for (let i = 0; i < count; i++) {
      const phase = from * .011 + i * 2.4;
      const cx = from + (i + .5 + .13 * Math.sin(phase)) * spacing;
      const h = heightFactor * (1.55 + .42 * Math.cos(phase));
      const w = Math.min(1.65, spacing / 131) * (i % 2 ? -1 : 1);
      for (const p of garden.tree) {
        const lean = (1 - p.y / 142) * 26 * Math.sin(phase);
        plant(p, cx + p.x * w + lean, 121 + (142 - p.y) * h, 1.27, .59 + .2 * Math.cos(phase), cx);
      }
    }
  }
  grove(churchOnly ? -90 : houseEnd - 16, church - 99 * churchSize, 1.14);
  grove(church + (churchOnly ? 102 : 200) * churchSize, girl - (phone ? 198 : 115) * girlSize, .86);
  grove(girl + 166 * girlSize, span - 207 * maiSize, .76);

  const sky = bottom - (lift + 57 + 590 * girlSize) * scale;
  return { activePoints, sky, bottom, scale, groundAt, maiElevation, maiScale: scale * maiSize,
    girlX: girl * scale, girlScale: scale * girlSize };
}

function drawPoint(view, point, time, pulse) {
  if (time < point.start || !point.shade) return;
  const { phase, red, green, blue, radius, shade, group, delay } = point;
  const { wind, girlScale } = view;
  let x = point.tx;
  let y = point.ty;
  const twinkle = .89 + .18 * Math.sin(time * point.speed + phase);
  let energy = twinkle * shade * (1.32 + pulse * .57);
  let size = radius;
  // Moving targets also guide the last few frames of the gathering lights.
  if (point.bendX || point.bendY) {
    const gust = wind.gust[delay];
    const ripple = wind.ripple[delay] * point.flutter;
    x += gust * point.bendX + ripple;
    y += gust * point.bendY + .48 * ripple;
    energy *= 1 + .09 * wind.ripple[delay];
  } else if (group === HOUSE || group === CHURCH || group === TERRACE) {
    energy *= wind.light[delay];
  }
  if (group === GIRL && point.upper) {
    const tilt = point.head * wind.tilt;
    x += girlScale * (wind.lean * point.upper + tilt * (596 - point.y) + (point.windX ?? 0));
    y += girlScale * (-2.4 * wind.breath * point.upper + tilt * (point.x - 975) + (point.windY ?? 0));
  }
  if (time < point.end) {
    const t = (time - point.start) / (point.end - point.start);
    const distance = (1 - t) ** 1.72;
    const perspective = .74 + .39 * point.depth * distance;
    const angle = point.angle + point.turn * (1 - t);
    const flight = distance * point.distance * perspective;
    const dx = Math.cos(angle) * view.width * flight;
    const dy = Math.sin(angle) * view.height * flight;
    x += dx;
    y += dy;
    size *= .78 + .22 * t;
    energy *= ease(t * 5) * (.51 + .54 * t);
    if (phase < 1.15 && t < .9) {
      view.glow(x + dx * .027, y + dy * .027, size * .82, red, green, blue, energy * .55);
      view.glow(x + dx * .057, y + dy * .057, size * .62, red, green, blue, energy * .28);
    }
  } else {
    const age = time - point.end;
    if (age < .55) energy *= 1 + .64 * Math.sin(age * Math.PI / .55);
    energy += 5 * shade * Math.max(0, Math.sin(time * .8 + phase * 5) - .94);
  }
  view.glow(x, y, size, red, green, blue, energy * (point.exposure ?? 1));
}

// A handful of petals peel away from the flower clusters. The face of each
// petal narrows to a line as it rolls, then catches the light again.
const blooms = [[1394, 482], [1302, 583], [1416, 650], [1224, 782], [1225, 608], [1342, 454], [1323, 598]];
function drawBreeze(view, time) {
  const strength = ease((time - 6.3) / 2.5);
  if (!strength) return;
  const { width, bottom, scale, maiScale, glow } = view;
  for (let i = 0; i < blooms.length; i++) {
    const [bx, by] = blooms[i];
    const seed = i * 2.4;
    const age = (time + i * 1.51) % 10.57;
    const u = age / (4.7 + .65 * Math.cos(seed));
    if (u >= 1) continue;
    const drift = Math.sin(age * 2.5 + seed);
    const fall = u * (.74 + .26 * u) + .025 * Math.sin(age * 3.3);
    const origin = width + (bx - 1521) * maiScale;
    const space = Math.max(0, origin - view.girlX - 166 * view.girlScale);
    const arc = Math.min(space, (194 + 49 * Math.cos(seed)) * maiScale);
    const swing = .69 + .16 * drift - .22 * breeze(time - .8);
    const x = origin - arc * (Math.sin(u * Math.PI * .83) * swing + .14 * u);
    const start = view.maiElevation(bx, by);
    const y = bottom - (start + (view.groundAt(x / scale) - start) * fall) * scale;
    const alpha = strength * ease(u * 7) * ease((1 - u) * 5);
    const roll = Math.cos(age * 3.7 + seed);
    const angle = seed + age * 1.6 + .7 * drift;
    const length = 8.2 * maiScale;
    const vx = Math.cos(angle) * length;
    const vy = Math.sin(angle) * length;
    const radius = Math.max(.65, 1.95 * maiScale);
    for (let k = -3; k <= 3; k++) {
      const s = k / 3;
      const curve = (.23 + .12 * roll) * (1 - s * s);
      glow(x + vx * s - vy * curve, y + vy * s + vx * curve, radius, 255, 179, 20, alpha);
      glow(x + vx * s + vy * curve * roll, y + vy * s - vx * curve * roll,
        radius, 255, 218, 76, alpha * (.38 + .45 * Math.abs(roll)));
    }
  }

  // Tiny warm specks drift just above the garden, below the lettering.
  const count = Math.min(54, Math.ceil(width / (scale * 54)));
  for (let i = 0; i < count; i++) {
    const seed = i * 2.4;
    const age = (time / (6 + 2 * Math.sin(seed)) + i * .618) % 1;
    const x = width * ((i * .38197) % 1) + scale * (115 * (age - .5) + 24 * Math.sin(seed + 4 * age));
    const y = bottom - scale * (view.groundAt(x / scale) + 40 + age * 239 + 99 * Math.cos(seed) + 23 * Math.sin(8 * age + seed));
    const light = Math.sin(Math.PI * age) ** 2 * (.69 + .31 * Math.sin(time * 2 + seed));
    glow(x, y, Math.max(.73, scale * (2 + Math.cos(seed))), 255, 197, 64, light * strength);
  }
}

export async function openLights(canvas, bloom) {
  const greeting = document.querySelector("#greeting");
  const wish = document.querySelector("#wish");
  // The spark masks are cached. Wait for both faces before measuring any lines.
  const fonts = Promise.allSettled([greeting, wish].map(element => {
    const style = getComputedStyle(element);
    return document.fonts.load(style.fontWeight + " 64px " + style.fontFamily, element.textContent);
  }));
  const response = await fetch("./assets/lights.bin");
  if (!response.ok) throw new Error("Missing light data");
  const points = pointCloud(await response.arrayBuffer());
  const sway = rigHair(points);
  const wind = createWind();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const garden = gardenDetails(points);
  await fonts;
  const numerals = sampleYear(getComputedStyle(greeting).fontFamily);
  const halo = bloom.getContext("2d", { alpha: false });
  const stars = Array.from({ length: 240 }, () => ({
    x: Math.random(), y: Math.random(), phase: Math.random() * TAU,
    size: .45 + Math.random() ** 3 * 1.5, speed: .3 + Math.random() * .8,
  }));
  let view;

  function resize(colorAt) {
    const { clientWidth: w, clientHeight: h } = canvas;
    const ratio = Math.min(2.75, Math.max(1.5, devicePixelRatio), 2050 / Math.max(w, h));
    const width = canvas.width = Math.round(w * ratio);
    const height = canvas.height = Math.round(h * ratio);
    bloom.width = Math.ceil(width / 6);
    bloom.height = Math.ceil(height / 6);
    const phone = w <= 600 || (w <= 1000 && h <= 500);
    const shortSide = Math.min(w, h);
    const longSide = Math.max(w, h);
    const tablet = !phone && longSide <= 1400 && shortSide >= 600 &&
      (matchMedia("(pointer: coarse)").matches || (longSide / shortSide >= 1.2 && longSide / shortSide <= 1.6));
    const portrait = w < h * .92;
    const churchOnly = phone || (tablet && portrait);
    canvas.setAttribute("aria-label", churchOnly
      ? "Những chấm sáng tụ thành nhà thờ, cô gái chibi mặc áo dài đỏ thêu hoa và cành mai vàng."
      : "Những chấm sáng tụ thành ngôi nhà, tháp chuông nhà thờ, cô gái chibi mặc áo dài đỏ thêu hoa và cành mai vàng.");
    const layout = positionScene(points, garden, width, height, { portrait, churchOnly, tablet, phone });
    const { sky } = layout;
    const numberScale = Math.min(width / 725, height / 870, sky / 356);
    const centerY = sky * .47;
    const style = canvas.parentElement.style;
    style.setProperty("--title-y", (centerY - numberScale * 96) / ratio + "px");
    style.setProperty("--sky-height", sky / ratio + "px");
    view = { ...createPainter(canvas), ...layout, width, height, wind, numberScale, centerY, centerX: width / 2 };
    const heading = wordGroups(greeting, ratio, greetingAt, true);
    const letters = wordGroups(wish, ratio, heading.at(-1).at + 1.04, false);
    const year = yearGroups(view, numerals);
    view.groups = [...year, ...heading, ...letters];
    const launches = view.groups.map((group, i) => {
      const { type, at, x, y, radius } = group;
      const color = colorAt(type, type === "year" ? i : i - year.length);
      group.tint = color.tail.slice(1).match(/../g).map(hex => parseInt(hex, 16));
      return { type, at, x: x / ratio, y: y / ratio, radius: radius / ratio, color };
    });
    return {
      sky: sky / ratio,
      launches,
      finish: view.groups.at(-1).at + 1.4,
    };
  }

  function render(time, digit, fraction, pulse, showTime, skyEffects) {
    view.begin();
    for (const star of stars) {
      const phase = time * star.speed + star.phase;
      const x = star.x * view.width + Math.cos(phase * .23) * 11;
      const y = star.y * view.height + Math.sin(phase * .65) * 5;
      view.glow(x, y, star.size, 255, 194, 120, ease(time * .98) * (.38 + .31 * Math.sin(phase)));
    }
    if (skyEffects) skyEffects(view);
    const motionTime = reducedMotion.matches ? 0 : time;
    wind.update(motionTime);
    sway(motionTime);
    for (const point of view.activePoints) drawPoint(view, point, time, pulse);
    drawBreeze(view, motionTime);
    if (digit) drawCountdown(view, digit, fraction);
    else if (showTime > 0) {
      for (const group of view.groups) {
        const release = group.type === "year" ? showTime - yearDissolve : 0;
        drawCluster(view, group, time, showTime - group.at, release);
      }
    }
    view.finish();
    halo.drawImage(canvas, 0, 0, bloom.width, bloom.height);
  }
  return { resize, render };
}
