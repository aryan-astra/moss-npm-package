const { PI, abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const tau = 2 * PI;
const ink = '#2d1e32';
const cream = '#fff0c8';
const sides = [-1, 1];
const clamp = n => min(1, max(0, n));
const mix = (a, b, t) => a + (b - a) * t;

function fill(c, color, width = .9) {
  c.fillStyle = color;
  c.fill();
  if (width) {
    c.lineWidth = width;
    c.stroke();
  }
}

function oval(c, x, y, w, h, color, width = 0, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  fill(c, color, width);
}

function curve(c, x, y, mx, my, ex, ey, width = .75, color = ink) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(mx, my, ex, ey);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
  c.strokeStyle = ink;
}

// The cheeks and eyes turn independently around the face. Fade the far
// cheek first, then narrow the far eye as it rounds the silhouette.
function face(c, p, iris, pet, yaw, radius, color) {
  const turn = cos(yaw), front = sin(yaw);
  const bean = pet === 'moss', rabbit = pet === 'clover';
  const happy = max(p.purr, p.stretch);
  const lid = clamp(max(p.blink, p.sleep * 1.65, happy * 2.1));
  const breath = sin(p.time * 3);
  c.save();
  c.translate(0, p.gazeY * 1.8 - .55 * happy);
  for (const s of sides) {
    const a = yaw - s * .48;
    const visible = sin(a);
    if (visible <= .005) continue;
    c.save();
    const profile = s * turn > 0 ? (rabbit ? -.24 : -1.8) : (rabbit ? 1.84 : 1.25);
    c.translate(radius * cos(a) - turn ** 3 * profile, .38 - .6 * visible);
    c.scale(sqrt(visible), 1);
    const blush = clamp(visible * 2);
    oval(c, s * 1.35, 2.58, (1.62 + .46 * happy) * blush, .86, iris ? '#ff8da2' : '#f69987');
    if (iris) {
      for (const offset of [-.4, .4]) {
        const x = s * 1.35 + offset;
        curve(c, x + .16, 2.25, x, 2.6, x - .16, 2.88, .31, '#fff2cf');
      }
    }
    c.translate(.55 * p.gazeX, 0);
    if (p.dizzy > .35 && p.dizzy < 1.85) {
      for (const d of sides) curve(c, -1.4, d * 1.4, 0, 0, 1.4, -d * 1.4, .92);
    } else if (lid > .83) {
      curve(c, -1.8, 0, 0, happy > .4 ? -2.25 : 1.68, 1.8, 0, .98);
    } else {
      c.scale(1, 1 - lid);
      if (iris) {
        curve(c, s * 1.45, -1.3, s * 2.6, -1.64, s * 2.72, -2.35, .65);
        c.scale(bean ? 2.17 : 2.39, bean ? 2.55 : 2.82);
        iris(c, p, color);
      } else {
        oval(c, 0, 0, 1.46, 1.86, ink);
        oval(c, -.44, -.65, .54, .54, '#fff');
        oval(c, .42, .86, .25, .25, '#f9dad4');
      }
    }
    c.restore();
  }
  const show = clamp((front + .15) * 2.32);
  if (show) {
    c.save();
    c.translate(turn * (radius + (rabbit ? -.43 : 1.04)), 1.9 + .12 * breath);
    c.scale(show, 1);
    if (rabbit) {
      const sniff = max(0, sin(2.35 * p.time)) ** 6 * sin(22 * p.time) * (1 - p.sleep);
      c.translate(0, .31 * sniff);
      for (const s of sides) curve(c, 0, .2, .86 * s, 1.75, s * 1.87, .49);
      oval(c, 0, -.24, .97, .64, '#ed8995', .51);
    } else if (p.sleep > .44 || (!bean && p.purr < .2 && p.paw < .4)) {
      curve(c, -1.25, 0, 0, 1.54, 1.25, 0, .8);
    } else {
      const gape = 1 + .28 * p.paw + .14 * breath;
      c.scale(1, gape);
      c.beginPath();
      c.moveTo(-1.68, 0);
      c.quadraticCurveTo(0, .29, 1.68, 0);
      c.bezierCurveTo(1.35, 2.53, -1.35, 2.53, -1.68, 0);
      fill(c, ink, .55);
      oval(c, 0, 1.32, .79, .4, '#ff8d91');
    }
    c.restore();
  }
  c.restore();
}

// A separate contact interval lets the body compress before pushing off.
function hop(p, stance) {
  const u = p.stride / tau;
  const t = clamp((u - stance) / (1 - stance));
  const load = sin(PI * clamp(u / stance)) ** 2 * p.travel;
  const air = 4 * t * (1 - t) * p.travel;
  return { load, air, rise: sin(tau * t) * air, lift: p.lift || 0 };
}

function sprout(c, p, turn) {
  const swing = sin(p.stride - .7) * p.travel;
  const flick = sin(2.5 * p.time) * .1;
  c.save();
  c.translate(-turn * 1.8, -12.61);
  c.scale(1, 1 - .12 * p.travel - .12 * p.drag);
  c.rotate(.21 * swing - .41 * turn * p.travel + flick - .72 * p.sleep - .54 * p.curl);
  curve(c, 0, .6, .16, -1.4, -.32, -2.96, 1.15);
  c.translate(-.32, -2.48);
  for (const s of sides) {
    c.save();
    c.scale(s, 1);
    c.rotate(-.54 - s * .27 + .21 * swing - .12 * s * flick + .33 * p.sleep);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(1.65, -4.08, 6.48, -4.53, 10.55, -.77);
    c.bezierCurveTo(8, 2.61, 3.72, 3.4, 0, 0);
    fill(c, '#b5dc4c');
    curve(c, .1, .03, 4.04, -1.55, 7.75, -.8, .58, '#688d31');
    curve(c, 3, -1.74, 4.4, -2.76, 6.65, -2.11, .58, '#f5ff9d');
    c.restore();
  }
  c.restore();
}

function daisy(c, x, y) {
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 5; i++) {
    oval(c, 0, -1.81, 1.18, 1.64, '#fffdf0', .36);
    c.rotate(tau / 5);
  }
  oval(c, 0, 0, 1.32, 1.32, '#ffb52c', .48);
  oval(c, -.33, -.33, .46, .39, '#fff9b0');
  c.restore();
}

function moss(c, p, iris) {
  const { air, load, rise, lift } = hop(p, .24);
  const { sleep, drag, sit, stretch, travel, sprint, purr, curl } = p;
  const yaw = p.facing + .22 * cos(p.facing);
  const turn = cos(yaw), front = sin(yaw);
  const sway = sin(p.stride) * travel;
  const height = 1 + .021 * sin(p.time * 2.7) - .055 * sit - .27 * sleep - .21 * load
    + .094 * rise + .073 * stretch + .083 * drag - .085 * purr - .14 * curl;
  const jump = max((4.38 + 1.82 * sprint) * air, 1.8 * lift, curl * 5);
  c.translate(.92 * sway * front + purr * sin(p.time * 9), -13.1 * height - jump);
  c.rotate(p.tilt * .6 + .1 * sway + .11 * turn * travel + .12 * sin(p.time * 7) * drag);
  c.scale(1 / sqrt(height), height);
  c.anchor?.('head', 0, 0, 12.7);
  sprout(c, p, turn);
  // Overlapping cushions of moss frame the cream face.
  c.beginPath();
  c.moveTo(-13.45, 4.44);
  c.quadraticCurveTo(-15.74, 1.6, -14, -1.46);
  c.quadraticCurveTo(-14.85, -5.32, -11.52, -7.04);
  c.quadraticCurveTo(-10.52, -10.96, -6.52, -10.76);
  c.quadraticCurveTo(-3.95, -13.86, -.4, -12.46);
  c.quadraticCurveTo(3.08, -14.04, 6.09, -11.21);
  c.quadraticCurveTo(10.46, -11.35, 11.61, -7.43);
  c.quadraticCurveTo(14.9, -5.68, 14.23, -2.12);
  c.quadraticCurveTo(15.94, 1.42, 13.65, 4.42);
  c.quadraticCurveTo(13.9, 8.04, 10.66, 9.14);
  c.quadraticCurveTo(8.56, 12.7, 4.59, 11.98);
  c.quadraticCurveTo(.29, 14, -3.94, 12.35);
  c.quadraticCurveTo(-8.64, 12.56, -10.44, 9.3);
  c.quadraticCurveTo(-13.84, 8.56, -13.45, 4.44);
  fill(c, iris ? '#9acd51' : '#a6bd4c');
  c.beginPath();
  c.moveTo(-13.31, -2);
  c.quadraticCurveTo(-10.18, -1.24, -10.87, 1.7);
  c.quadraticCurveTo(-6.62, 1.57, -6.22, 5.88);
  c.quadraticCurveTo(-1.09, 4.59, 1.38, 7.98);
  c.quadraticCurveTo(9.29, 9.87, 13.11, 4.75);
  c.bezierCurveTo(10.5, 14.57, -14.84, 15.63, -13.31, -2);
  fill(c, iris ? '#68a449' : '#809639', 0);
  curve(c, -8.68, -7.54, -7.71, -9.09, -5.42, -8.35, .94, '#d7e977');
  curve(c, -5.42, -8.35, -4.16, -11.17, -1.05, -10.2, 1, '#d7e977');
  for (const s of sides) {
    oval(c, s * 11.6, -3.11, 1.27, .78, '#d8ea83', 0, .49 * s);
    oval(c, s * 10.03, -4.88, .53, .53, '#e9f694');
  }

  const show = min(clamp(.53 + 1.05 * front), (13.23 - 7.17 * abs(turn)) / 10.45);
  if (show) {
    c.save();
    c.translate((7.17 + 3.7 * max(0, -front)) * turn, 1.61);
    c.scale(show, 1);
    c.beginPath();
    c.moveTo(0, -7.77);
    c.bezierCurveTo(5.35, -8.7, 10.81, -4.57, 10.41, .49);
    c.bezierCurveTo(10.92, 10.28, -10.95, 10.51, -10.44, .35);
    c.bezierCurveTo(-10.87, -4.28, -5.58, -8.7, 0, -7.77);
    fill(c, cream, 0);
    c.restore();
    c.save();
    c.translate(0, 1.18);
    face(c, p, iris, 'moss', yaw, 9.11, '#80c640');
    c.restore();
  }
  if (iris && front > -.72) {
    c.save();
    c.translate(-6.45 + turn * 4.66, -6.51);
    const size = clamp((front + .72) * 2);
    c.scale(size, sqrt(size));
    daisy(c, 0, 0);
    c.restore();
  }
  for (const s of sides) {
    const reach = !p.side || p.side === s ? p.paw : 0;
    const visible = max(reach, clamp((.31 + front - .71 * turn * s) * 1.79));
    if (visible <= .08) continue;
    const spread = max(reach, stretch * .81, drag * .55);
    const hand = 6.18 * s * (.22 + .78 * front) + (8.74 - 3.32 * front) * turn;
    const x = mix(hand, 14.4 * s, spread) + s * 1.14 * purr;
    const y = 8.79 - 11.09 * spread + 1.22 * sway - 2.24 * purr + 1.54 * drag;
    c.anchor?.('paw', x, y, 0);
    c.save();
    c.globalAlpha = clamp(1.7 * visible);
    oval(c, x, y, 3.46 * visible, 3.19 * sqrt(visible), cream, .81, -.71 * s * spread);
    oval(c, x - .7, y - 1.23, 1.23 * visible, .71, '#fffada');
    c.restore();
  }
}


function star(c, x, y, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, -3.63);
  for (let i = 1; i < 10; i++) {
    const r = i % 2 ? 1.86 : 3.63;
    c.lineTo(r * sin(PI * i / 5), -r * cos(PI * i / 5));
  }
  c.closePath();
  fill(c, '#ffc747', .57);
  oval(c, -.56, -.69, .9, .54, '#fff6b0', 0, -.74);
  c.restore();
}

// The two sides of each taper share a moving elbow and wrist. Drawing
// in shoulder-to-pad coordinates keeps the suckers on the bending arm.
function tentacle(c, x, y, tx, ty, bend, tint, pads) {
  const dx = tx - x, dy = ty - y;
  const len = hypot(dx, dy);
  c.save();
  c.translate(x, y);
  c.rotate(atan2(-dx, dy));
  const elbow = len * .36, wrist = len * .88;
  c.beginPath();
  c.moveTo(-3.72, 0);
  c.bezierCurveTo(bend - 4.82, elbow, bend - 3.13, wrist, -2.22, len);
  c.bezierCurveTo(-1.83, len + 3.04, 1.83, len + 3.04, 2.22, len);
  c.bezierCurveTo(bend + 3.19, wrist, bend + 4.66, elbow, 3.72, 0);
  c.quadraticCurveTo(.1, -4.51, -3.72, 0);
  fill(c, tint, .83);
  if (pads) {
    oval(c, .31 * bend, len - .25, 1.19, .92, '#ffccde');
    oval(c, .31 * bend, len - .37, .58, .43, '#ed9ec8');
    oval(c, .59 * bend, len - 2.9, .86, .67, '#ffe2e2');
  }
  c.restore();
}

const shoulders = [3, 8.2, 5.64, 1.93];
const armSpan = [6.88, 14.41, 10.13, 3.72];

function inky(c, p, iris) {
  const { stride, travel, time, sprint, drag, sleep, curl, stretch, purr } = p;
  const grip = p.climb || 0, lift = p.lift || 0;
  const wave = sin(stride) * travel, pulse = sin(2 * stride - .7) * travel;
  const breath = .43 * sin(2.52 * time);
  // Inky can paddle backwards. Keep the skirt stable when gliding past
  // the pointer and follow it with the mantle and eyes instead.
  const turn = cos(p.facing);
  const yaw = PI / 2 - .60 * turn - .055 * p.gazeX;
  const x = 1.48 * wave + 1.22 * turn + 1.54 * drag * sin(time * 6);
  const y = -20.6 - .98 * pulse - breath + 7.12 * sleep + 1.42 * p.sit
    - 1.69 * stretch - 1.92 * lift + 1.09 * purr + 1.85 * curl;
  const violet = iris ? '#c990ff' : '#bc92df';
  // Each pair lags the preceding pair by a quarter beat. At a wall,
  // adjacent pads alternate between a long hold and a short recovery.
  for (let pair = 0; pair < 4; pair++) {
    for (const s of sides) {
      const phase = stride + pair * PI / 2 + (s < 0 ? PI : 0);
      const ripple = sin(time * 2.84 + pair * 1.18 + s);
      const paddle = sin(phase) * travel;
      const pad = pair > 1;
      const reach = pair === 2 && (!p.side || p.side === s) ? p.paw : 0;
      const gripWeight = (pair === 1 || pair === 2) ? grip * clamp(.75 + sin(phase) * .95) : 0;
      const shoulder = x + s * shoulders[pair];
      const joint = y + (7.71 - 3 * sleep);
      const across = armSpan[pair];
      const push = (2.04 + sprint * 1.25) * cos(phase) * travel;
      let tx = s * (across * (1 - .25 * curl - .23 * drag) + .6 * ripple + 1.63 * stretch)
        + turn * push + drag * 2 * sin(time * 6 - 1.3);
      let ty = -9.97 + 2.32 * pair - max(0, paddle) * 3.51 - .41 * ripple
        - 3.06 * curl - 2.47 * lift + 2.68 * drag - 1.95 * purr;
      tx = mix(tx, 16.43 * s, reach);
      ty = mix(ty, -22.32 - 1.86 * ripple, reach);
      tx = mix(tx, 16.21 * s, gripWeight);
      ty = mix(ty, -23.65 - cos(phase) * 6.26, gripWeight);
      const bend = s * mix(1.43 + 1.22 * ripple + 1.48 * paddle, -5.52, max(reach, gripWeight));
      const tint = pair < 2 ? '#9465ba' : pair === 2 ? '#b37ce4' : violet;
      tentacle(c, shoulder, joint, tx, ty, bend, tint, pad);
      if (pair === 2) c.anchor?.('paw', tx, ty, 0);
    }
  }

  c.translate(x, y);
  c.rotate(.8 * p.tilt + .077 * wave + .09 * turn + .12 * drag * sin(time * 6));
  const h = 1 - .23 * sleep + .041 * pulse + .081 * drag + .05 * stretch - .09 * curl;
  c.scale(1 / sqrt(h), h);
  c.anchor?.('head', 0, 0, 12.42);
  c.beginPath();
  c.moveTo(-9.78, 8.63);
  c.bezierCurveTo(-16.76, 1.54, -12.62, -13.53, 0, -13.53);
  c.bezierCurveTo(12.62, -13.53, 16.76, 1.54, 9.78, 8.63);
  c.bezierCurveTo(6.05, 12.39, -6.05, 12.39, -9.78, 8.63);
  fill(c, violet);
  c.beginPath();
  c.moveTo(-11.93, 2.63);
  c.bezierCurveTo(-10.61, 9.97, -5.25, 10.96, .34, 10.87);
  c.quadraticCurveTo(9.58, 10.82, 11.44, 4.45);
  c.quadraticCurveTo(-1.06, 13.57, -11.93, 2.63);
  fill(c, iris ? '#b67bef' : '#a279cc', 0);
  oval(c, -7.97, -5.92, 2.12, 1.19, '#ead1ff', 0, -.79);
  oval(c, -4.9, -8.57, .81, .73, '#faeaff');
  oval(c, 8.27, -6.26, .72, 1.32, '#e7c5fa', 0, -.78);
  oval(c, 9.84, -3.66, .67, .67, '#e7c5fa');
  if (iris) star(c, -8.85 + 3.46 * turn, -7.09, -.37 + .17 * wave);
  c.translate(0, 1.93);
  face(c, p, iris, 'inky', yaw, 10.92, '#ff77ad');
}

const fur = '#fff5e9';
const shade = '#efd8d0';

function ear(c, p, s, turn, depth, air, load) {
  const twitch = max(0, sin(1.97 * p.time + 1.76 * s)) ** 24;
  const sweep = turn * (.58 * air + .23 * p.travel + .31 * p.sleep);
  const droop = .15 + .17 * twitch + .48 * load + .86 * p.sleep + .76 * p.curl;
  c.save();
  c.translate(s * (2.47 + 1.54 * abs(depth)) - .86 * turn, -5.43);
  c.rotate(s * droop - sweep - .06 * sin(p.time * 3 + s) - .12 * sin(p.stride - .43) * p.travel);
  c.scale(1, 1 - .15 * air - .15 * p.curl - .07 * p.drag - .04 * (p.lift || 0));
  c.beginPath();
  c.moveTo(-2.71, .31);
  c.bezierCurveTo(-5.2, -7.97, -2.84, -15.59, .21, -15.59);
  c.bezierCurveTo(3.49, -15.59, 4.38, -6.26, 2.54, .31);
  c.closePath();
  fill(c, s * turn > .5 ? shade : fur);
  if (depth > -.48) {
    c.save();
    c.scale(clamp(depth + .48), 1);
    c.beginPath();
    c.moveTo(-1.42, -.73);
    c.bezierCurveTo(-3.23, -7.82, -1.31, -13.67, .08, -13.67);
    c.bezierCurveTo(1.77, -13.67, 2.29, -6, 1.14, -.73);
    fill(c, '#ffa5ab', 0);
    curve(c, -.93, -9.01, -.66, -11.22, .04, -11.98, .55, '#ffc9bb');
    c.restore();
  }
  c.restore();
}

function bow(c, x, y, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (const s of sides) {
    c.save();
    c.scale(s, 1);
    c.beginPath();
    c.moveTo(.36, -.72);
    c.bezierCurveTo(5.2, -6.78, 6.73, 4.33, .36, .68);
    fill(c, '#fa6592', .69);
    curve(c, 2.49, -1.35, 3.27, -2.14, 3.61, -1.25, .51, '#ffbfcd');
    c.restore();
  }
  oval(c, 0, 0, 1.41, 1.39, '#ed497d', .57);
  c.restore();
}

function clover(c, p, iris) {
  const { time, travel, sprint, sleep, stretch, sit, curl, drag } = p;
  const { air, load, rise, lift } = hop(p, .39 - .11 * sprint);
  const turn = cos(p.facing), depth = sin(p.facing);
  const yaw = p.facing + .18 * turn;
  const hopY = (3.67 + sprint * 1.14) * air + 1.42 * lift + 3.41 * curl;
  const sway = sin(p.stride) * travel;
  const breath = .37 * sin(3.33 * time);
  const tuck = max(curl, sleep);
  const long = 1 - .44 * sit + .32 * air - .24 * curl;
  const hip = -4.52 * long * turn;
  const chest = 2.18 * turn * long;
  const headX = turn * (5.22 * long + 2 * stretch) + .64 * p.gazeX + 1.44 * sway * depth;
  const headY = -20.89 - breath + 2.91 * load + 9.72 * sleep + 4.94 * curl
    + 3.44 * stretch - .51 * rise - .85 * drag + .62 * p.gazeY + .83 * p.purr;
  const bodyY = -9.73 + 1.33 * load + 1.72 * tuck + .74 * sit + 1.49 * rise;
  c.translate(0, -hopY);

  const tail = () => {
    const x = hip - turn * 6.82;
    const y = bodyY - 1.21 + 3.85 * max(0, -depth) + .84 * sin(4.83 * time) - 1.8 * sway;
    oval(c, x, y, 3.93, 3.77, fur, .87);
    curve(c, x - 2.16, y + .17, x - .53, y + 2.53, x + 1.39, y + 1.49, .95, shade);
  };
  if (depth >= -.14) tail();
  oval(c, .63 * hip, bodyY, 8.26 + 1.19 * abs(turn) * long, 8.07, shade, .92);
  oval(c, chest, bodyY - .46, 6.57, 7.96, fur);
  for (const s of sides) {
    const near = 1 - s * turn;
    const haunch = hip + s * (1.33 + 4.91 * abs(depth)) + .92 * turn;
    const heel = haunch + turn * (1.21 + 4.1 * rise - 3.45 * air + 1.52 * sit);
    const y = -2.46 - 2 * air - 1.85 * curl - 1.34 * lift - .48 * near + .68 * drag;
    oval(c, haunch, bodyY + 2.75, 4.33, 5.57 - .63 * load, shade, .83, .35 * turn);
    oval(c, heel, y, 3.48 + 1.26 * abs(turn), 2.47, fur, .84, -.18 * s * depth + .36 * turn * air);
  }

  const forelegs = () => {
    for (const s of sides) {
      const reach = !p.side || p.side === s ? p.paw : 0;
      const base = s * (1.55 + 2.62 * abs(depth)) + 4.75 * turn;
      const x = mix(base + turn * (3.08 * air + 2.11 * rise + 4.03 * stretch), s * 13.09, reach);
      const y = -2.74 - 1.2 * air - 1.64 * lift - 3.18 * curl - 12.58 * reach
        - 1.63 * p.purr + .56 * drag - max(0, sway) * 1.66;
      const rootX = chest + 3.53 * s, rootY = bodyY - 1.45;
      const len = hypot(x - rootX, y - rootY);
      c.save();
      c.translate(rootX, rootY);
      c.rotate(atan2(rootX - x, y - rootY));
      c.beginPath();
      c.moveTo(-2.58, 0);
      c.quadraticCurveTo(-3.18, len / 2, -2.18, len);
      c.lineTo(2.18, len);
      c.quadraticCurveTo(3.18, len / 2, 2.58, 0);
      fill(c, fur, .79);
      c.anchor?.('paw', 0, len, 0);
      oval(c, 0, len, 2.94, 2.54, fur, .84);
      if (reach > .5) {
        oval(c, 0, len, 1.42, 1.08, '#ffa1ae');
      } else {
        for (const toe of sides) curve(c, .91 * toe, len + 2, .88 * toe, len + 1.43, .64 * toe, len + .88, .43, '#ae7e78');
      }
      c.restore();
    }
  };
  const visible = max(clamp((depth + .53) * 3.6), p.paw);
  if (visible) {
    c.save();
    c.globalAlpha = visible;
    forelegs();
    c.restore();
  }
  if (depth < -.14) tail();

  c.translate(headX, headY);
  c.rotate(p.tilt * .78 - .082 * turn * rise + .21 * sleep + .12 * drag * sin(time * 5.5));
  for (const s of sides) ear(c, p, s, turn, depth, air, load);
  c.scale(1 + .06 * load + .06 * sleep, 1 - .07 * load - .1 * sleep);
  c.anchor?.('head', 0, 0, 9.6);
  c.beginPath();
  c.moveTo(0, -9.49);
  c.bezierCurveTo(6.54, -9.49, 10.4, -5.63, 10.62, .59);
  c.bezierCurveTo(11.34, 6.71, 6.27, 9.16, 0, 9.16);
  c.bezierCurveTo(-6.27, 9.16, -11.34, 6.71, -10.62, .59);
  c.bezierCurveTo(-10.4, -5.63, -6.54, -9.49, 0, -9.49);
  fill(c, fur);
  c.beginPath();
  c.moveTo(-9.74, 2.58);
  c.bezierCurveTo(-7.55, 10.61, 6.67, 10.74, 9.5, 3.44);
  c.quadraticCurveTo(-.59, 10.13, -9.74, 2.58);
  fill(c, shade, 0);
  if (iris) bow(c, 4.92 + .98 * turn, -8.58, .17 + .16 * sway + .22 * turn);
  c.translate(0, 2.04);
  face(c, p, iris, 'clover', yaw, 8.67, '#ef6895');
}

export function drawSpring(c, p, iris, pet) {
  c.save();
  c.strokeStyle = ink;
  c.lineJoin = c.lineCap = 'round';
  if (pet === 'moss') moss(c, p, iris);
  else if (pet === 'inky') inky(c, p, iris);
  else clover(c, p, iris);
  c.restore();
}
