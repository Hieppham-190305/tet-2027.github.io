import { introLength, openLights } from "./lights.js?v=mai-slope";

const canvas = document.querySelector("#fireworks");
const context = canvas.getContext("2d");
const scene = document.querySelector("#scene");
const ending = document.querySelector("#ending");
const launch = document.querySelector("#launch");
const restart = document.querySelector("#restart");
const playback = document.querySelector("#playback");
const controls = document.querySelector("#controls");
const piano = document.querySelector("#piano");
const sound = document.querySelector("#sound");
const soundLabel = sound.querySelector(".sound-label");
const title = document.querySelector("#title");
const announcement = document.querySelector("#announcement");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const gold = { core: "#fff5cc", tail: "#ffb44d", mist: [236, 156, 89] };
const silver = { core: "#fffaff", tail: "#abd5ff", mist: [125, 165, 221] };
const ivory = { core: "#fffdf4", tail: "#ffddab", mist: [210, 190, 177] };
const rose = { core: "#ff7984", tail: "#ff142e", mist: [255, 42, 64] };
const jade = { core: "#66ffbc", tail: "#09f484", mist: [45, 243, 151] };
const blue = { core: "#6cd9ff", tail: "#1673ff", mist: [46, 138, 255] };
const violet = { core: "#cc8bff", tail: "#8725ff", mist: [146, 64, 255] };
const pink = { core: "#ff8ac8", tail: "#ff2395", mist: [255, 70, 152] };
const amber = { core: "#ffca56", tail: "#ff6908", mist: [255, 137, 30] };
const cores = new Map([
  [gold, rose], [rose, amber], [blue, violet], [violet, pink], [pink, blue],
  [jade, gold], [silver, blue], [ivory, jade], [amber, pink],
]);
const spectrum = [rose, amber, gold, jade, blue, violet, pink];
const tau = Math.PI * 2;

// Audio positions are absolute. Shell and panorama cues are relative to the
// first note of the chorus, after the scene forms and the countdown finishes.
const countFrom = 10;
const chorusAt = introLength + countFrom;
const repriseAt = 16;
const finaleAt = repriseAt + 16;
const saluteAt = finaleAt + 10.44;

let width = 0;
let height = 0;
let sky = 0;
let pixelScale = 1;
let horizonMask;
let letterShells;
let finishTime;

function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  pixelScale = Math.max(.8, Math.min(width / 840, 1.23));
  const scale = Math.min(Math.max(1.5, devicePixelRatio), 2, 2200 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.lineCap = "round";
  context.globalCompositeOperation = "lighter";
  const yearColors = [rose, gold, jade, blue];
  const textColors = [pink, gold, violet, blue, jade, pink, amber];
  const layout = lights.resize((type, i) => type === "year" ? yearColors[i] : textColors[i % textColors.length]);
  sky = layout.sky;
  const columns = Math.min(13, Math.max(5, Math.round(width / sky) * 2 + 3));
  if (backdrop?.columns !== columns) backdrop = panorama(columns);
  finishTime = layout.finish;
  letterShells = layout.launches.map(({ type, at, x, y, radius, color }) => {
    const year = type === "year";
    const heading = type === "heading";
    const origin = .5 + (x / width - .5) * (year ? .38 : 1.33);
    const burst = makeShell(at, x / width, y / sky, year ? .48 : .18, color, "letter", origin);
    burst.radius = radius * (year ? 1.22 : 1.1);
    burst.ascent = year ? 1.04 : heading ? .97 : .78;
    burst.pace = year ? .85 : .56;
    return burst;
  });
  horizonMask = context.createLinearGradient(0, sky * .87, 0, sky * 1.22);
  horizonMask.addColorStop(0, "#000");
  horizonMask.addColorStop(1, "transparent");
}

// Build soft plumes from several scales of noise. Smoke lingers and drifts
// between volleys, catching the light of the next shell.
function smokeTexture(color) {
  const size = 192;
  const result = document.createElement("canvas");
  result.width = result.height = size;
  const brush = result.getContext("2d");
  const grains = document.createElement("canvas");
  let opacity = 1;
  for (const res of [6, 12, 24, 48, 96]) {
    grains.width = grains.height = res;
    const grid = grains.getContext("2d");
    const samples = grid.createImageData(res, res);
    for (let i = 0; i < samples.data.length; i += 4) {
      samples.data[i] = samples.data[i + 1] = samples.data[i + 2] = Math.random() * 255;
      samples.data[i + 3] = 255;
    }
    grid.putImageData(samples, 0, 0);
    brush.globalAlpha = opacity;
    brush.drawImage(grains, 0, 0, size, size);
    opacity *= .56;
  }
  const map = brush.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size * 2 - 1;
    const y = Math.floor(i / size) / size * 2 - 1;
    const edge = Math.max(0, 1 - x * x - y * y);
    const density = Math.max(0, map.data[i * 4] / 255 - .24);
    map.data[i * 4] = color.mist[0];
    map.data[i * 4 + 1] = color.mist[1];
    map.data[i * 4 + 2] = color.mist[2];
    map.data[i * 4 + 3] = 600 * density * edge * edge;
  }
  brush.putImageData(map, 0, 0);
  return result;
}

function flareTexture(color) {
  const result = document.createElement("canvas");
  result.width = result.height = 64;
  const brush = result.getContext("2d");
  const glow = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "#ffffff");
  glow.addColorStop(.065, color.core);
  glow.addColorStop(.2, color.tail + "79");
  glow.addColorStop(.52, color.tail + "22");
  glow.addColorStop(1, color.tail + "00");
  brush.fillStyle = glow;
  brush.fillRect(0, 0, 64, 64);
  return result;
}

for (const color of cores.keys()) {
  color.smoke = smokeTexture(color);
  color.flare = flareTexture(color);
}

function sprite(image, x, y, radius, opacity) {
  if (opacity < .003 || radius <= 0) return;
  context.globalAlpha = Math.min(1, opacity);
  context.drawImage(image, x - radius, y - radius, 2 * radius, 2 * radius);
}

function makeShell(at, x, y, size, color, kind, origin) {
  const willow = kind === "willow";
  const fountain = kind === "fountain";
  const count = fountain ? 13 : Math.round(34 + 152 * size);
  const rotation = Math.random() * tau;
  const sparks = Array.from({ length: count }, (_, i) => {
    // Distribute the stars over a sphere, then project with a small amount
    // of perspective so near streaks spread faster than the ones behind.
    const z = (i + .5) / count * 2 - 1;
    const angle = fountain ? -Math.PI / 2 + z * .46 : rotation + i * 2.39996 + .16 * Math.random();
    const radial = fountain ? 1 : Math.sqrt(1 - z * z) / (1 - z * .19);
    // A slower, differently coloured core opens inside the outer shell.
    const inner = !fountain && kind !== "letter" && i % 4 === 1;
    const speed = radial * (.83 + .32 * Math.random()) * (inner ? .58 : 1);
    return {
      color: inner ? cores.get(color) : color,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (fountain ? .22 : .065),
      seed: Math.random() * tau,
      bright: .54 + .46 * Math.random(),
      drift: (Math.random() - .5) * .06,
      lifetime: (willow ? 1.95 : 1.15) + Math.random() * (willow ? 1.12 : .86),
      breadth: (.5 + Math.random() * .65) * (fountain ? 1.6 : 1),
      glitter: Math.random() < (willow ? .55 : .23),
    };
  });
  return {
    at, x, y, size, color, sparks, willow, fountain, origin,
    pace: fountain ? .54 : .53 + .65 * size,
    ascent: fountain ? 0 : .44 + .73 * size,
    spin: (Math.random() - .5) * .6,
  };
}

function choreograph() {
  const show = [];
  function shell(at, x, y, size, color = gold, kind = "peony", origin = x) {
    show.push(makeShell(at, x, y, size, color, kind, origin));
  }

  // A row of shells at staggered heights, with the launch points fanning out.
  function volley(at, count, tint, spread = .78) {
    for (let i = 0; i < count; i++) {
      const side = i / (count - 1) - .5;
      const x = .5 + side * spread;
      const y = .69 + .12 * Math.random() + Math.abs(side) * .12;
      const time = at + .5 * Math.abs(side) + Math.random() * .23;
      const color = Array.isArray(tint) ? tint[i % tint.length] : tint;
      shell(time, x, y, .21 + .18 * Math.random(), color, "peony", .5 + side * spread * .87);
      if (i % 2 === 0) shell(time - .52, x, 1.025, .18, gold, "fountain");
    }
  }

  // A flash at the horizon on the first note, then two answering pairs.
  for (const side of [-1, 1]) {
    shell(0, .5 + side * .09, .98, .26, gold, "fountain");
    shell(.265, .5 + side * .23, .97, .24, ivory, "fountain");
    shell(.53, .5 + side * .15, .72, .29, side < 0 ? rose : amber, "peony", .5);
    shell(1.06, .5 + side * .32, .54, .45, side < 0 ? blue : pink, "peony", .5 + side * .18);
  }
  shell(1.2, .45, .44, 1.03, rose, "willow", .36);
  shell(1.76, .28, .79, .38, amber);
  shell(1.96, .39, .67, .44, gold);
  shell(2.24, .61, .48, .56, blue);
  shell(2.36, .68, .42, .51, violet);
  shell(3.34, .29, .53, .84, pink, "willow", .32);
  shell(4.1, .64, .46, .76, jade);
  shell(4.29, .68, .43, .49, silver);
  volley(4.93, 5, [violet, blue, gold, jade, rose], .57);
  shell(5.94, .37, .59, .67, gold, "willow");
  shell(6.59, .74, .62, .47, pink);
  shell(6.88, .25, .68, .42, jade);

  // A silver crown, then paired willows above a low row of coloured shells.
  shell(7.73, .54, .42, 1.14, blue, "willow", .45);
  shell(8.13, .49, .49, .74, ivory);
  shell(8.39, .85, .72, .38, pink);
  shell(8.67, .79, .65, .47, rose);
  volley(9.12, 7, spectrum);
  shell(10.1, .33, .49, .9, violet, "willow");
  shell(10.41, .66, .51, .85, amber, "willow");
  shell(10.83, .57, .44, .44, gold);
  shell(11.64, .21, .63, .61, rose);
  shell(11.9, .77, .52, .69, blue);
  volley(12.15, 6, [pink, amber, jade, blue, violet, pink]);
  shell(13.3, .46, .43, 1.08, gold, "willow", .4);
  shell(13.86, .54, .49, .72, jade);
  shell(14.26, .73, .56, .53, violet);
  shell(14.68, .81, .65, .43, pink);
  volley(15.02, 8, [rose, amber, gold, ivory, ivory, gold, amber, rose]);

  // The second piano phrase opens like a fan and then travels back inward.
  // Each pair starts on the same beat, with a different colour on each side.
  function pair(beat, spread, y, size, left, right, kind = "peony", base = .16) {
    shell(repriseAt + beat, .5 - spread, y, size, left, kind, .5 - base);
    shell(repriseAt + beat, .5 + spread, y, size, right, kind, .5 + base);
  }
  pair(0, .12, .43, .74, rose, blue, "willow", .04);
  pair(.25, .25, .5, .54, pink, jade);
  pair(.5, .38, .63, .46, amber, violet);
  shell(repriseAt + 1, .5, .34, .92, ivory, "willow");
  pair(2, .36, .49, .62, violet, jade, "peony", .43);
  pair(2.25, .22, .57, .52, blue, pink, "peony", .32);
  pair(2.5, .1, .68, .41, jade, rose, "peony", .24);
  volley(repriseAt + 3, 7, [violet, pink, rose, gold, rose, pink, violet], .86);
  pair(4, .24, .39, .93, blue, silver, "willow");
  shell(repriseAt + 4.75, .52, .6, .7, jade);
  pair(5.5, .38, .57, .45, pink, amber);
  volley(repriseAt + 6, 8, spectrum, .9);
  shell(repriseAt + 6.75, .38, .37, .81, violet, "willow", .56);
  shell(repriseAt + 7.25, .62, .44, .86, rose, "willow", .44);

  // Two low, crossing runs climb to a high central bloom.
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const lift = Math.sin(Math.PI * u);
    pair(8 + .25 * i, .4 - .8 * u, .72 - .29 * lift, .32 + .17 * lift,
      spectrum[i], spectrum[6 - i], "peony", .35 - .7 * u);
  }
  shell(repriseAt + 10, .5, .37, 1.07, gold, "willow");
  pair(10.75, .29, .53, .69, rose, blue);
  volley(repriseAt + 11.25, 7, [amber, ivory, gold], .78);
  pair(12, .18, .43, .78, violet, jade, "willow");
  pair(12.75, .36, .54, .56, pink, amber);
  shell(repriseAt + 13.5, .5, .33, .81, silver);
  pair(14, .26, .55, .6, jade, violet);
  volley(repriseAt + 14.75, 9, spectrum, .91);

  shell(finaleAt - .16, .32, .46, .84, blue, "willow");
  shell(finaleAt + .05, .68, .48, .94, pink, "willow");
  shell(finaleAt + .45, .5, .39, 1.04, gold, "willow");
  volley(finaleAt + .95, 9, [rose, pink, violet, blue, jade, blue, violet, pink, rose], .86);
  volley(finaleAt + 1.51, 10, spectrum, .89);
  shell(finaleAt + 1.74, .5, .52, 1.19, gold, "willow", .45);
  // Overlap a final series of high canopies with the falling gold curtain.
  shell(finaleAt + 2.65, .24, .45, .81, jade, "willow", .36);
  shell(finaleAt + 2.88, .77, .47, .88, violet, "willow", .62);
  shell(finaleAt + 3.67, .52, .36, .83, pink);
  shell(finaleAt + 4.37, .17, .53, .7, blue);
  shell(finaleAt + 4.62, .8, .49, .69, rose);
  shell(finaleAt + 5.26, .48, .47, 1.07, silver, "willow", .5);
  shell(finaleAt + 5.87, .28, .56, .74, amber);
  shell(finaleAt + 6.07, .72, .53, .71, jade);
  volley(finaleAt + 6.72, 7, [rose, gold, ivory, amber, ivory, gold, rose], .9);
  shell(finaleAt + 7.03, .18, .42, .81, gold, "willow");
  shell(finaleAt + 7.22, .83, .42, .8, gold, "willow");
  shell(finaleAt + 7.57, .5, .44, 1.13, gold, "willow");
  return show;
}

// These more distant layers share the subpixel painter with the scenery. A
// wide screen gets more launch positions, a tall one gets more vertical depth.
function panorama(columns) {
  const rows = [];
  const fans = [];
  const rgb = color => color.slice(1).match(/../g).map(v => parseInt(v, 16));
  const dusk = [pink, violet, blue, jade, blue, violet, pink];
  const fire = [rose, amber, gold, ivory, gold, amber, rose];
  const pearl = [silver, ivory, gold];
  function row(at, height, size, colors, sweep, kind = "bloom", n = columns) {
    for (let i = 0; i < n; i++) {
      const x = (i + .5) / n;
      const delay = sweep < 0 ? (1 - x) * -sweep : x * sweep;
      const rain = kind === "rain";
      const split = kind === "split";
      const ring = kind === "ring";
      const color = colors[i % colors.length];
      const count = rain ? 96 : split ? 80 : ring ? 72 : 68;
      const side = i % 2 ? 1 : -1;
      const rotation = Math.random() * tau;
      const stars = Array.from({ length: count }, (_, j) => {
        const r = j / count;
        const second = ring ? j % 3 === 0 : j % 5 === 0;
        let angle = rotation + j * 2.39996 + .21 * Math.random();
        let speed = Math.sqrt(1 - (2 * r - 1) ** 2) * (.81 + .32 * Math.random());
        if (ring) {
          angle = rotation + tau * r;
          speed = (second ? .56 : 1) + .03 * Math.random();
        } else if (split) {
          // Ten straight rays, each opening into a small flower at its tip.
          angle = rotation + Math.floor(j / 8) * tau / 10;
          speed = .79;
        }
        return {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          forkX: split ? Math.cos(j * tau / 8 + rotation) : 0,
          forkY: split ? Math.sin(j * tau / 8 + rotation) : 0,
          inner: second,
          seed: Math.random() * tau,
          life: rain ? 1.8 + Math.random() * .98 : .88 + Math.random() * .7,
          strength: .56 + .44 * Math.random(),
        };
      });
      rows.push({
        x, at: at + delay + Math.random() * .11,
        y: height + (Math.random() - .5) * .12 + .045 * Math.cos(i * 2.55),
        size: size * (.87 + .22 * Math.random()), side, rain, split, ring, stars,
        tint: rgb(color.tail), core: rgb(color.core),
        accent: rgb(rain ? ivory.core : cores.get(color).core),
      });
    }
  }
  function fan(at, tint, spread, sweep) {
    for (let i = 0; i < columns; i++) {
      const x = (i + .5) / columns;
      for (let k = -3; k <= 3; k++) {
        fans.push({
          at: at + (sweep < 0 ? 1 - x : x) * Math.abs(sweep) + Math.abs(k) * .034,
          x, dx: k / 3 * 1.15 / columns, rise: spread * (1 - .04 * k * k),
          color: rgb((k % 2 ? tint : gold).core), seed: Math.random() * tau,
        });
      }
    }
  }

  // Opening fan, then two waves sweeping in opposite directions.
  fan(0, ivory, .44, 0);
  row(.61, .71, .19, fire, .48);
  row(1.16, .29, .27, dusk, 1.22);
  row(2.41, .62, .21, spectrum, -1.1);
  fan(3.05, jade, .36, -.92);
  row(3.52, .27, .244, pearl, -.88, "ring");
  row(4.26, .15, .17, [blue, violet, pink], .86);
  row(4.88, .51, .28, dusk, .95, "split");
  row(5.83, .24, .21, spectrum, -.82);
  row(6.67, .72, .22, fire, .69);
  // A silver waterfall behind double rings and crossing comets.
  row(7.38, .32, .31, [silver, blue, ivory], .5, "rain");
  fan(8.13, silver, .54, .8);
  row(9.12, .33, .219, dusk, -.9, "ring");
  row(10.19, .66, .22, spectrum, .91);
  row(10.25, .15, .17, [gold, pink, silver], .72);
  row(11.24, .26, .28, fire, -1.4);
  fan(11.93, pink, .39, -.54);
  row(12.81, .53, .24, dusk, .82, "ring");
  row(13.61, .27, .26, spectrum, .93);
  row(14.78, .59, .22, fire, -.65);
  // Sweep the distant layers behind the paired foreground volleys.
  fan(repriseAt, gold, .45, 0);
  row(repriseAt + .25, .27, .23, dusk, .8, "ring");
  row(repriseAt + 1.25, .6, .22, fire, -.65);
  row(repriseAt + 2, .24, .28, spectrum, -.94, "split");
  fan(repriseAt + 3, silver, .41, .54);
  row(repriseAt + 3.5, .24, .26, pearl, .92, "rain");
  row(repriseAt + 4.5, .65, .21, dusk, -.65, "ring");
  row(repriseAt + 5.55, .33, .23, spectrum, -.75);
  row(repriseAt + 6.5, .19, .18, [blue, silver, pink], .87, "split");
  fan(repriseAt + 7.45, jade, .38, -.62);
  row(repriseAt + 8, .28, .25, dusk, 1.5, "rain");
  row(repriseAt + 9.5, .64, .21, fire, -.72);
  row(repriseAt + 10.5, .22, .25, spectrum, .84, "ring");
  fan(repriseAt + 11.25, pink, .5, .5);
  row(repriseAt + 12, .36, .26, dusk, -.72, "split");
  row(repriseAt + 13, .61, .22, pearl, .92);
  row(repriseAt + 14, .24, .24, spectrum, -1.22);
  fan(finaleAt - .37, blue, .51, .6);
  row(finaleAt - .32, .31, .32, [violet, blue, jade, pink], .84, "rain");
  row(finaleAt + .86, .62, .26, spectrum, -.82);
  row(finaleAt + 1.75, .26, .24, pearl, .61, "split");
  // Stagger the canopies so the next one opens before the first goes dark.
  row(finaleAt + 2.61, .59, .29, dusk, -1.16, "ring");
  fan(finaleAt + 3.34, ivory, .48, .55);
  row(finaleAt + 3.6, .28, .28, fire, 1.36);
  row(finaleAt + 4.88, .67, .19, spectrum, -.96);
  row(finaleAt + 5.36, .29, .31, spectrum, .69, "rain");
  fan(finaleAt + 6.25, gold, .55, -.64);
  row(finaleAt + 6.47, .59, .24, [amber, gold, ivory], .36);
  row(finaleAt + 7.05, .2, .25, [gold, ivory], -.56, "rain", columns + 2);
  row(finaleAt + 7.72, .39, .34, [gold, amber, gold], .28, "rain");
  fan(finaleAt + 7.93, ivory, .39, .04);
  return { columns, rows, fans };
}

let backdrop;
function drawPanorama({ glow, width: w, sky: h }) {
  const t = phaseTime;
  const unit = Math.min(h, .86 * w);
  const dot = Math.max(.91, Math.min(1.98, Math.sqrt(unit / 270)));
  const limit = h * 1.04;
  for (const fan of backdrop.fans) {
    const age = (t - fan.at) / 1.16;
    if (age < 0 || age > 1.3) continue;
    const [r, g, b] = fan.color;
    for (let j = 0; j < 24; j++) {
      const u = age - j * .015;
      if (u < 0 || u > 1) continue;
      const trail = 1 - j / 24;
      const x = w * (fan.x + fan.dx * u) + .36 * j * Math.sin(fan.seed + j);
      const y = h * (1.01 - fan.rise * u * (2 - u));
      const energy = Math.min(1, (1 - u) * 3.8) * trail;
      glow(x, y, dot * (.73 + trail * .66), r, g, b, energy);
      if (!j) glow(x, y, dot * 2.2, 255, 233, 174, energy * .85);
    }
  }
  for (const shell of backdrop.rows) {
    const age = t - shell.at;
    if (age < -.56 || age > (shell.rain ? 3.28 : 1.85)) continue;
    const x = shell.x * w;
    const y = shell.y * h;
    const radius = shell.size * unit;
    if (age < 0) {
      const u = -age / .56;
      for (let j = 0; j < 12; j++) {
        const f = u + j * .019;
        const yy = y + (h - y) * f * (.47 + .53 * f);
        if (yy < h) glow(x + shell.side * radius * .27 * f, yy, dot * (j ? .77 : 1.5),
          255, 207, 135, 1 - j / 12);
      }
      continue;
    }
    // Sample earlier points on each curved path, not the previous screen.
    // Gold rain keeps descending after horizontal drag has stopped the tips.
    const samples = shell.rain ? 11 : shell.ring ? 3 : 6;
    const gravity = shell.rain ? .123 : .088;
    const intensity = Math.min(1, age * 8);
    for (let j = 0; j < samples; j++) {
      const u = age - j * (shell.rain ? .047 : .033);
      if (u <= 0) break;
      const travel = radius * (1 - Math.exp(-u * (shell.rain ? 2.25 : 3.4)));
      const fork = shell.split && u > .44 ? radius * .31 * (1 - Math.exp(-5 * (u - .44))) : 0;
      const cy = y + h * gravity * u * u - radius * .13 * u;
      const cx = x + h * .017 * u;
      const tail = 1 - j / samples;
      for (const star of shell.stars) {
        if (u > star.life) continue;
        const yy = cy + star.vy * travel + star.forkY * fork;
        if (yy > limit || yy < 0) continue;
        const xx = cx + star.vx * travel + star.forkX * fork;
        const glint = .68 + .32 * Math.cos(16 * u + star.seed * 9 + j * 2);
        const opacity = intensity * Math.min(1, (star.life - u) * 3, (limit - yy) * 9 / h);
        const rgb = star.inner ? shell.accent : j ? shell.tint : shell.core;
        const brightness = shell.split && !fork ? .28 : 1;
        const power = brightness * opacity * star.strength * (j ? tail * glint * .92 : .95 + glint * .5);
        glow(xx, yy, dot * (j ? .84 : 1.34), rgb[0], rgb[1], rgb[2], power);
        if (!j && glint > .87) glow(xx, yy, dot * 2.36, rgb[0], rgb[1], rgb[2], power * .32);
      }
    }
  }
}

const bursts = choreograph();
let lights;
let phase = entryPhase();
let phaseTime = 0;
let elapsed;
let playing = true;
let frame;
let lastFrame;
let lastDigit;

// Only a browser autoplay block should be cleared by tapping the scene.
// An explicit mute lasts through replays, pauses and tab changes.
let musicMode = "on";
const musicLabels = {
  on: "Tắt nhạc",
  muted: "Bật nhạc",
  blocked: "Chạm để bật nhạc",
  error: "Thử lại nhạc",
};
let musicAttempt = 0;
let stalledFor = 0;
const trackStart = { intro: 0, countdown: introLength, fireworks: chorusAt };

// Cue the official video during the piano prelude. The player is visible
// for the vocal section only, with its own playback controls available.
const chorus = document.querySelector("#chorus");
const listen = document.querySelector("#listen");
// ABBA's music video, lyric video and album recording. Availability varies
// by viewer and by site, so try the other official releases on embed errors.
const recordings = ["3Uo0JAUWijM", "6eLnnZnXcX8", "dpdz82zW0kU"];
let recording = 0;
const videoStart = 44;
const videoEnd = 82;
const vocalLength = videoEnd - videoStart;
let player;
let videoReady = false;
let videoFailed = false;
let vocals = false;
let videoPlaying = false;
let videoWaiting = 0;

function leaveVideo() {
  vocals = videoPlaying = false;
  videoWaiting = 0;
  if (videoReady) player.pauseVideo();
  chorus.hidden = true;
  sound.classList.remove("audible");
}

function resumePiano() {
  leaveVideo();
  syncMusic(true);
}

function videoError(event) {
  if (videoFailed) return;
  if (event?.target && event.target !== player) return;
  if ([100, 101, 150].includes(event?.data) && recording + 1 < recordings.length) {
    recording++;
    videoPlaying = videoReady = false;
    player.destroy();
    mountPlayer();
    return;
  }
  console.warn("YouTube playback unavailable", event?.data ?? "API load failed");
  videoFailed = true;
  if (vocals) resumePiano();
  updateSoundButton();
}

function videoBlocked() {
  if (!vocals || musicMode !== "on" || !playing || document.hidden) return;
  musicMode = "blocked";
  videoPlaying = false;
  updateSoundButton();
}

function onVideoState({ data, target }) {
  if (target !== player) return;
  if (!vocals || document.hidden || musicMode === "muted") {
    if (data === YT.PlayerState.PLAYING) player.pauseVideo();
    return;
  }
  if (data === YT.PlayerState.ENDED) return resumePiano();
  if (data === YT.PlayerState.PLAYING) {
    musicMode = "on";
    videoPlaying = true;
    videoWaiting = 0;
    sound.classList.add("audible");
    updateSoundButton();
    if (!playing) setPlaying(true);
  } else if (data === YT.PlayerState.PAUSED && videoPlaying && playing) {
    setPlaying(false);
  }
}

function mountPlayer() {
  player = new YT.Player("youtube", {
    width: 320, height: 200, videoId: recordings[recording],
    playerVars: { origin: location.origin, playsinline: 1, rel: 0, start: videoStart, end: videoEnd },
    events: {
      onReady({ target }) {
        if (target !== player) return;
        videoReady = true;
        if (vocals) syncMusic(true);
      },
      onStateChange: onVideoState, onError: videoError, onAutoplayBlocked: videoBlocked,
    },
  });
}

function prepareVideo() {
  window.onYouTubeIframeAPIReady = mountPlayer;
  const script = document.createElement("script");
  script.src = "https://www.youtube.com/iframe_api";
  script.onerror = videoError;
  document.head.append(script);
}

function syncVideo(seek) {
  piano.pause();
  const enabled = musicMode !== "muted";
  chorus.hidden = !enabled;
  if (!videoReady) return;
  if (!enabled || !playing || document.hidden) {
    videoPlaying = false;
    player.pauseVideo();
    sound.classList.remove("audible");
    return;
  }
  if (musicMode === "blocked") return;
  videoWaiting = 0;
  if (seek) {
    videoPlaying = false;
    player.loadVideoById({ videoId: recordings[recording], startSeconds: videoStart + phaseTime, endSeconds: videoEnd });
  } else {
    player.playVideo();
  }
}

function musicPosition() {
  // Visitors opening the greeting or listening again get the whole chorus.
  return phase in trackStart ? trackStart[phase] + phaseTime : chorusAt;
}

// Drive the countdown and the launch cues from the sound the listener hears.
// A short buffer stall holds the scene. A failed stream mustn't trap it at 1.
function advanceClock(delta) {
  if (vocals && musicMode === "on") {
    const position = videoPlaying ? player.getCurrentTime() - videoStart : -1;
    if (position >= vocalLength - .05) {
      phaseTime = vocalLength;
      resumePiano();
      return;
    }
    if (position > phaseTime) {
      videoWaiting = 0;
      delta = position - phaseTime;
    } else {
      videoWaiting += delta;
      if (videoWaiting < (videoReady ? 4 : 6)) return;
      // Neither an unreachable embed nor a stalled stream can freeze the show.
      videoFailed = true;
      resumePiano();
      return;
    }
  } else if (musicMode === "on" && phase in trackStart) {
    const position = piano.currentTime - trackStart[phase];
    if (piano.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        !piano.seeking && !piano.paused && position > phaseTime) {
      stalledFor = 0;
      delta = position - phaseTime;
    } else {
      stalledFor += delta;
      if (stalledFor < 3) return;
      ++musicAttempt;
      musicMode = piano.paused && !piano.error ? "blocked" : "error";
      piano.pause();
      updateSoundButton();
    }
  }
  elapsed += delta;
  phaseTime += delta;
  if (vocals && phaseTime >= vocalLength) resumePiano();
}

function updateSoundButton() {
  const active = musicMode === "on";
  listen.hidden = !videoFailed || phase !== "fireworks" || musicMode === "muted";
  sound.setAttribute("aria-pressed", String(active));
  soundLabel.textContent = musicLabels[musicMode];
  playback.hidden = reducedMotion.matches && phase === "finished" && !active;
}

function syncMusic(seek = false) {
  const attempt = ++musicAttempt;
  stalledFor = 0;
  updateSoundButton();
  if (vocals) return syncVideo(seek);
  if (musicMode !== "on") {
    piano.pause();
    return;
  }
  if (piano.error) piano.load();
  if (seek && piano.readyState >= HTMLMediaElement.HAVE_METADATA) piano.currentTime = musicPosition();
  if (!playing || document.hidden) {
    piano.pause();
    return;
  }
  piano.play()?.catch(error => {
    if (attempt !== musicAttempt) return;
    musicMode = error.name === "NotAllowedError" || error.name === "AbortError" ? "blocked" : "error";
    updateSoundButton();
  });
}

function enableMusic() {
  musicMode = "on";
  syncMusic(true);
}

function tryMusic() {
  if (playing && !document.hidden && (musicMode === "blocked" ||
      (!vocals && musicMode === "on" && piano.paused))) enableMusic();
}

function setupMusic() {
  prepareVideo();
  if (document.hidden) piano.pause();
  document.querySelector("#music").hidden = false;
  sound.addEventListener("click", () => {
    if (musicMode !== "on") return enableMusic();
    musicMode = "muted";
    syncMusic();
  });
  // Mouse activation starts on press, touch and pen on release. Keep play()
  // in the event handler, including while fonts and particle data are loading.
  function firstInteraction(event) {
    if (event.target.closest?.("button, a") || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Escape" || event.key === "Tab" || event.button > 0) return;
    if (event.type === "pointerdown" && event.pointerType !== "mouse") return;
    tryMusic();
  }
  for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) {
    document.addEventListener(type, firstInteraction, { capture: true, passive: true });
  }
  window.addEventListener("focus", tryMusic);
  window.addEventListener("pageshow", tryMusic);
  // Some mobile browsers defer the first load until the play gesture.
  piano.addEventListener("loadedmetadata", () => {
    if (musicMode === "on") piano.currentTime = musicPosition();
  });
  piano.addEventListener("playing", () => {
    if (vocals || musicMode === "muted" || !playing || document.hidden) {
      piano.pause();
      return;
    }
    if (musicMode === "blocked") {
      musicMode = "on";
      piano.currentTime = musicPosition();
      updateSoundButton();
    }
    sound.classList.add("audible");
  });
  for (const event of ["pause", "waiting", "ended", "error"]) {
    piano.addEventListener(event, () => {
      if (!videoPlaying) sound.classList.remove("audible");
    });
  }
  piano.addEventListener("error", () => {
    if (vocals || musicMode === "muted") return;
    musicMode = "error";
    updateSoundButton();
  });
}

function setPhase(next, offset = 0) {
  const wasVideo = vocals;
  if (wasVideo) leaveVideo();
  phase = next;
  phaseTime = offset;
  vocals = next === "fireworks" && !videoFailed && offset < vocalLength;
  if (vocals && musicMode !== "muted") musicMode = "on";
  updateSoundButton();
  if (wasVideo && next === "finished") syncMusic(true);
  if (next !== "fireworks") context.clearRect(0, 0, width, height);
  ending.classList.toggle("visible", next === "finished");
  title.hidden = next !== "countdown";
  if (next === "intro") announcement.textContent = "Những chấm sáng đang tụ thành cảnh giao thừa.";
  if (next === "fireworks" || next === "salute") announcement.textContent = "Chúc mừng năm mới 2027!";
  if (next === "finished") announcement.textContent = document.querySelector("#wish").textContent;
}

function drawRocket(burst, age, x, y) {
  const t = 1 + age / burst.ascent;
  const origin = burst.origin * width;
  const rise = sky * 1.12 - y;
  const headX = origin + (x - origin) * t;
  const headY = y + rise * (1 - t) * (1 - .51 * t);
  const tail = Math.max(0, t - .235);
  const tailX = origin + (x - origin) * tail;
  const tailY = y + rise * (1 - tail) * (1 - .51 * tail);
  const trail = context.createLinearGradient(headX, headY, tailX, tailY);
  trail.addColorStop(0, "#fffdfa");
  trail.addColorStop(.24, burst.color.core + "ef");
  trail.addColorStop(1, burst.color.tail + "00");
  context.globalAlpha = .87;
  context.lineWidth = (1 + burst.size) * pixelScale;
  context.strokeStyle = trail;
  context.beginPath();
  context.moveTo(headX, headY);
  context.lineTo(tailX, tailY);
  context.stroke();
  sprite(burst.color.flare, headX, headY, 14 * pixelScale, .9);
  context.fillStyle = burst.color.core;
  for (let i = 0; i < Math.min(45, burst.sparks.length); i++) {
    const drift = (t + burst.sparks[i].seed) % .51;
    if (drift > t) continue;
    const earlier = t - drift;
    const xx = origin + (x - origin) * earlier + Math.sin(i * 78) * drift * 11;
    const yy = y + rise * (1 - earlier) * (1 - .51 * earlier);
    context.globalAlpha = (.51 - drift) * 1.46;
    context.fillRect(xx, yy, pixelScale, pixelScale);
  }
}

function haze(burst, age, x, y, radius, light) {
  const { color, spin } = burst;
  const drift = age * sky * .029;
  const spread = radius * (.84 + .44 * age) + sky * .16;
  const decay = Math.max(0, 1 - age / 4.1);
  const strength = decay * (.067 + .108 * burst.size + .07 * light);
  sprite(color.smoke, x + drift, y - drift * .68, spread, strength);
  sprite(color.smoke, x - radius * spin + drift, y + radius * .37, spread * .71, strength * .48);
}

function drawShell(burst, age, x, y, radius) {
  const { sparks, color, willow, fountain } = burst;
  const t = age / burst.pace;
  if (t > (willow ? 3.55 : 2.38)) return;
  const flash = Math.exp(-t * 7);
  if (!fountain) {
    sprite(color.flare, x, y, radius * 1.9, flash * .88);
    sprite(color.flare, x, y, radius * .33, flash * 1.6);
  }

  // Radial velocity decays with air resistance while gravity bends each path.
  // Sample both the fresh streak and its longer, grainy wake at earlier times.
  const drag = willow ? 1.56 : 2.36;
  const gravity = fountain ? .39 : .116;
  const trailLength = willow ? .79 : .39;
  const steps = willow ? 20 : 9;
  const history = [];
  for (let j = 0; j <= steps; j++) {
    const u = Math.max(0, t - trailLength * j / steps);
    const travel = radius * (1 - Math.exp(-drag * u));
    const fall = radius * gravity * u * u;
    history.push({ u, travel, fall });
  }
  const rise = Math.min(1, t * 9);
  const streak = willow ? 6 : 4;
  for (const star of sparks) {
    const tint = star.color;
    const life = star.lifetime - t;
    if (life < -trailLength) continue;
    const intensity = rise * star.bright * Math.min(1, Math.max(0, life * 1.95));
    const headX = x + star.vx * history[0].travel + star.drift * radius * t;
    const headY = y + star.vy * history[0].travel + history[0].fall;
    const weight = star.breadth * pixelScale;
    if (intensity > 0) {
      context.strokeStyle = tint.tail;
      context.globalAlpha = intensity * (willow ? .44 : .72);
      context.lineWidth = weight;
      context.beginPath();
      context.moveTo(headX, headY);
      for (let j = 2; j <= streak; j += 2) {
        const sample = history[j];
        context.lineTo(x + star.vx * sample.travel + star.drift * radius * sample.u,
          y + star.vy * sample.travel + sample.fall);
      }
      context.stroke();

      const tail = history[2];
      context.strokeStyle = tint.core;
      context.globalAlpha = intensity;
      context.lineWidth = weight * 1.25;
      context.beginPath();
      context.moveTo(headX, headY);
      context.lineTo(x + star.vx * tail.travel + star.drift * radius * tail.u,
        y + star.vy * tail.travel + tail.fall);
      context.stroke();
      const twinkle = star.glitter ? Math.max(0, Math.sin(star.seed + 13 * t)) ** 6 : 0;
      sprite(tint.flare, headX, headY, weight * (5 + 9 * twinkle), intensity * (.45 + twinkle));
    }

    context.fillStyle = star.glitter ? tint.core : tint.tail;
    for (let j = 1; j < steps; j++) {
      const sample = history[j];
      if (sample.u <= 0 || sample.u > star.lifetime) continue;
      const phase = star.seed * 37 + j * 24.17;
      const spread = radius * .018 * j / steps;
      const xx = x + star.vx * sample.travel + star.drift * radius * sample.u;
      const yy = y + star.vy * sample.travel + sample.fall;
      const shine = .55 + .44 * Math.sin(phase + 13 * t);
      context.globalAlpha = star.bright * shine * (1 - j / steps);
      context.fillRect(xx + Math.sin(phase) * spread, yy + Math.cos(phase) * spread,
        weight * 1.22, weight * 1.22);
    }
  }
}

function drawShow(time, showTime) {
  const extent = Math.min(width * .37, sky * .54);
  const active = [];
  let light = 0;
  function collect(burst, age) {
    if (age < -burst.ascent || age > 4.1) return;
    const x = burst.x * width;
    const y = burst.y * sky;
    const radius = burst.radius ?? burst.size * extent;
    active.push({ burst, age, x, y, radius });
    if (age >= 0) light = Math.max(light, Math.exp(-age * 5) * burst.size);
  }
  if (time !== null) {
    for (const burst of bursts) collect(burst, time - burst.at);
  }
  if (showTime >= 0) {
    for (const burst of letterShells) collect(burst, showTime - burst.at);
  }
  for (const { burst, age, x, y, radius } of active) {
    if (age >= 0) haze(burst, age, x, y, radius, light);
  }
  for (const { burst, age, x, y, radius } of active) {
    if (age < 0) drawRocket(burst, age, x, y);
    else drawShell(burst, age, x, y, radius);
  }

  // Fade the smoke behind the silhouette instead of blanketing the foreground.
  context.globalCompositeOperation = "destination-in";
  context.globalAlpha = 1;
  context.fillStyle = horizonMask;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = "lighter";
  return light;
}

function paint() {
  if (phase === "intro" && phaseTime >= introLength) setPhase("countdown", phaseTime - introLength);
  if (phase === "countdown" && phaseTime >= countFrom) {
    setPhase("fireworks", phaseTime - countFrom);
    if (vocals) syncMusic(true);
  }
  const reduced = reducedMotion.matches;
  let showTime = -1;
  if (phase === "fireworks") showTime = phaseTime - saluteAt;
  if (phase === "salute") showTime = phaseTime;
  if (phase === "finished") showTime = finishTime + phaseTime;
  if ((phase === "fireworks" || phase === "salute") && (reduced ? phaseTime >= 3 : showTime >= finishTime)) {
    setPhase("finished");
    showTime = finishTime;
  }
  const digit = phase === "countdown" ? countFrom - Math.floor(phaseTime) : 0;
  if (digit && digit !== lastDigit) announcement.textContent = String(digit);
  lastDigit = digit;
  controls.hidden = elapsed < 1;
  playback.hidden = reduced && phase === "finished" && musicMode !== "on";
  // The same impact clock drives each rocket, flash and letter particle.
  let pulse = 0;
  if (phase === "fireworks" || (showTime >= 0 && showTime < finishTime + 3)) {
    context.clearRect(0, 0, width, height);
    const displayTime = phase === "fireworks" ? (reduced ? 2.64 : phaseTime) : null;
    pulse = drawShow(displayTime, reduced ? -1 : showTime);
  }
  const time = reduced ? introLength : elapsed;
  const panoramaVisible = !reduced && phase === "fireworks" && phaseTime < saluteAt + .65;
  lights.render(time, digit, reduced ? 1 : phaseTime % 1, pulse, reduced ? -1 : showTime,
    panoramaVisible ? drawPanorama : null);
}

function tick(now) {
  const delta = Math.max(0, (now - lastFrame) / 1000);
  // Keep the breeze smooth while the final wish stays on screen.
  if (delta >= (phase === "finished" && phaseTime > 2.15 ? .032 : .015)) {
    lastFrame = now;
    advanceClock(delta);
    paint();
  }
  if (!reducedMotion.matches || phase !== "finished") frame = requestAnimationFrame(tick);
}

function schedule(restartMusic = false) {
  cancelAnimationFrame(frame);
  scene.classList.toggle("paused", !playing || document.hidden);
  // Replaying, resuming and returning to the tab are also chances to start
  // the soundtrack. An intentional mute is independent of autoplay permission.
  if (playing && !document.hidden && musicMode === "blocked") {
    musicMode = "on";
    restartMusic = true;
  }
  syncMusic(restartMusic);
  if (!playing || document.hidden) return;
  lastFrame = performance.now();
  frame = requestAnimationFrame(tick);
}

function setPlaying(value, restartMusic = false) {
  playing = value;
  playback.classList.toggle("paused", !value);
  playback.title = value ? "Tạm dừng" : "Tiếp tục";
  playback.setAttribute("aria-label", playback.title);
  schedule(restartMusic);
}

function begin(next = reducedMotion.matches ? "countdown" : "intro", restartMusic = true) {
  elapsed = next === "intro" ? 0 : introLength;
  setPhase(next);
  setPlaying(true, restartMusic);
  paint();
}

function entryPhase() {
  if (location.hash === "#phao-hoa") return "fireworks";
  if (location.hash === "#loi-chuc") return reducedMotion.matches ? "finished" : "salute";
  return reducedMotion.matches ? "countdown" : "intro";
}

async function start() {
  try {
    setupMusic();
    lights = await openLights(document.querySelector("#lights"), document.querySelector("#bloom"));
    resize();
    // If native autoplay or an early tap has already started the intro, join
    // the audio clock without cutting off the first notes and replaying them.
    piano.autoplay = false;
    const next = entryPhase();
    begin(next, piano.paused || next !== "intro" || next !== phase);
    new ResizeObserver(() => {
      resize();
      paint();
    }).observe(canvas);
    window.addEventListener("hashchange", () => begin(entryPhase()));
    launch.addEventListener("click", () => begin("fireworks"));
    restart.addEventListener("click", () => begin());
    playback.addEventListener("click", () => setPlaying(!playing));
    document.addEventListener("visibilitychange", () => schedule());
    reducedMotion.addEventListener("change", () => {
      const skipIntro = reducedMotion.matches && phase === "intro";
      if (skipIntro) elapsed = phaseTime = introLength;
      paint();
      setPlaying(true, skipIntro);
    });
  } catch (error) {
    piano.autoplay = false;
    piano.pause();
    playing = false;
    document.querySelector("#error").hidden = false;
    console.error(error);
  }
}

start();
