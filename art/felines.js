// Both kittens share a skeleton. Facing rotates the spine and the markings
// on the head independently, so a glance can lead a change of direction.
const { PI, cos, sin, abs, atan2, hypot, min, max, sqrt } = Math;
const sides = [-1, 1];
const tau = 2 * PI;
const unit = t => min(1, max(0, t));
const mix = (a, b, t) => a + (b - a) * t;

const tabby = {
  fur: '#ffa957', shade: '#e67b3e', stripe: '#b64b29', bib: '#fff4d9',
  sock: '#fff8df', ink: '#452638', eye: '#57d6ac',
};
const soot = {
  fur: '#28273d', shade: '#1b192e', bib: '#3a364e', sock: '#302e45',
  light: '#504d6b', ink: '#120f20', eye: '#ffbf39',
};
const comicTabby = { ...tabby, fur: '#ffab64', shade: '#e67554', stripe: '#cb5137', eye: '#20e5ce' };
const comicSoot = { ...soot, fur: '#353358', shade: '#23203d', bib: '#484369', sock: '#403a61', light: '#6d6799' };

function fill(c, color, width = 0) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (width) {
    c.lineWidth = width;
    c.stroke();
  }
}

function oval(c, x, y, w, h, color, width, rotation = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, rotation, 0, tau);
  fill(c, color, width);
}

function line(c, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function moon(c, x, y, size) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.beginPath();
  c.moveTo(-.06, -1);
  c.bezierCurveTo(-1.6, -.8, -1.1, 1.22, .29, .97);
  c.quadraticCurveTo(.95, .81, 1, .06);
  c.bezierCurveTo(.36, .82, -.79, -.13, -.06, -1);
  fill(c, '#ffda61');
  oval(c, .62, -.58, .15, .27, '#fffbdc');
  c.restore();
}

function pin(c, yaw) {
  const angle = yaw + .91;
  const show = sin(angle);
  if (show < .01) return;
  c.save();
  c.translate(8.4 * cos(angle), -4.6);
  c.scale(sqrt(show), 1);
  c.rotate(-.56);
  c.beginPath();
  c.roundRect(-2.35, -.65, 4.7, 1.3, .65);
  c.strokeStyle = '#11685f';
  fill(c, '#6df6d8', .43);
  c.rotate(.38);
  c.beginPath();
  c.moveTo(0, -1.98);
  for (let i = 1; i < 10; ++i) {
    const r = i % 2 ? .98 : 1.98;
    c.lineTo(r * sin(i * PI / 5), -r * cos(i * PI / 5));
  }
  c.strokeStyle = '#a84f2c';
  fill(c, '#ffe457', .4);
  oval(c, -.36, -.34, .32, .32, '#fff');
  c.restore();
}

function ear(c, p, coat, s, turn, front) {
  const twitch = max(0, cos(p.time * 1.58 - 2 * s)) ** 32;
  c.save();
  c.translate(s * (4.25 + 2.4 * abs(front)) - 2 * turn, -4.4 - .8 * s * turn);
  c.scale(s, coat.stripe ? 1 : 1.08);
  c.rotate(.27 * twitch + .58 * p.sleep + .12 * p.purr - .48 * turn * s * p.sprint);
  c.beginPath();
  c.moveTo(-5, -1.15);
  c.bezierCurveTo(-2.9, -4.3, .1, -10.2, 1.55, -10.24);
  c.bezierCurveTo(3.4, -10.3, 4.1, -2.8, 3.42, 2.55);
  fill(c, coat.fur, .9);
  const pink = unit(.32 + front + .58 * s * turn);
  if (pink) {
    c.globalAlpha = pink;
    c.beginPath();
    c.moveTo(-2.52, -2.1);
    c.quadraticCurveTo(-.9, -5.6, 1.37, -8.22);
    c.quadraticCurveTo(2.72, -4.57, 2.19, .61);
    c.lineTo(1.36, -1.47);
    c.lineTo(.75, -.22);
    c.lineTo(-.21, -2.26);
    fill(c, coat.stripe ? '#ff8b82' : '#eb889e');
    c.beginPath();
    c.moveTo(-1.28, -2.23);
    c.quadraticCurveTo(.31, -5.48, 1.32, -6.2);
    c.lineTo(.94, -2);
    fill(c, '#ffb9ae');
  }
  c.restore();
}

function eye(c, p, coat, iris, s, yaw) {
  const angle = yaw - s * .465;
  const depth = sin(angle);
  if (depth < .01) return;
  const close = max(p.blink, unit(2 * p.sleep), unit(3 * p.purr), unit(1.6 * p.stretch), p.curl);
  const ink = coat.stripe ? coat.ink : '#ffdb77';
  c.save();
  c.translate((9.31 - 1.37 * cos(yaw) ** 2) * cos(angle), .6 + p.gazeY);
  c.scale(sqrt(depth), 1);
  if (iris || p.purr > .1) {
    const blush = coat.stripe ? '#ff807f' : '#c8688a';
    oval(c, 1.35 * s, 3.09, 1.62, .77, blush);
    for (const i of sides) oval(c, 1.35 * s + i * .51, 3.07, .17, .42, '#ffbfbd', 0, .48);
  }
  if (p.dizzy > .35 && p.dizzy < 1.85) {
    c.beginPath();
    c.moveTo(-1.48, -1.48);
    c.lineTo(1.48, 1.48);
    c.moveTo(-1.48, 1.48);
    c.lineTo(1.48, -1.48);
    line(c, ink, 1);
  } else if (close > .84) {
    c.beginPath();
    c.moveTo(-2.04, .32);
    c.quadraticCurveTo(0, p.purr ? -2.21 : 2, 2.04, .32);
    line(c, ink, .92);
  } else if (iris) {
    c.scale(2.86, 3.08 * (1 - close));
    iris(c, p, coat.eye);
    c.beginPath();
    c.moveTo(-s, -.25);
    c.bezierCurveTo(-.78 * s, -1.2, .4 * s, -1.5, 1.21 * s, -.49);
    line(c, '#22142e', .23);
  } else {
    c.scale(1, 1 - close);
    oval(c, 0, 0, 2.2, 2.45, coat.eye, .56);
    const glance = .36 * p.gazeX;
    oval(c, glance, -.22, 1.39, 1.93, '#211927');
    oval(c, glance - .63, -1.06, .66, .66, '#fff');
    oval(c, glance + .77, .7, .25, .25, '#fff5cc');
  }
  c.restore();
}

function muzzle(c, p, coat, turn, front) {
  const show = unit(.62 + front * 1.65);
  if (!show) return;
  c.save();
  c.translate(turn * 8.52, 2.65 + .55 * p.gazeY);
  c.scale((.33 + .67 * max(front, 0)) * show, 1);
  if (coat.stripe) {
    c.save();
    c.translate(-2.8 * turn, 0);
    c.scale(1, .48 + .52 * max(front, 0));
    c.beginPath();
    c.moveTo(0, -1.46);
    c.bezierCurveTo(-2.4, -1.62, -2.01, .55, -4.58, 1.37);
    c.bezierCurveTo(-7.8, 3.16, -3.9, 5.01, 0, 5.01);
    c.bezierCurveTo(3.9, 5.01, 7.8, 3.16, 4.58, 1.37);
    c.bezierCurveTo(2.01, .55, 2.4, -1.62, 0, -1.46);
    fill(c, coat.bib);
    c.restore();
  }
  const happy = max(p.purr, p.paw, p.stretch);
  if (happy > .08) oval(c, 0, 1.41 + .74 * happy, 1.12, 1.37 * happy, '#ff869b', .51);
  c.beginPath();
  c.moveTo(-2.13, 1.18);
  c.quadraticCurveTo(-1.26, 2.76, 0, 1.15);
  c.quadraticCurveTo(1.26, 2.76, 2.13, 1.18);
  c.moveTo(0, 1.15);
  c.lineTo(0, .35);
  line(c, coat.stripe ? coat.ink : '#ffd1b6', .54);
  c.beginPath();
  c.moveTo(-.87, .06);
  c.bezierCurveTo(-1.76, -1.01, 1.76, -1.01, .87, .06);
  c.quadraticCurveTo(0, 1.33, -.87, .06);
  c.strokeStyle = coat.ink;
  fill(c, '#ff91a0', .38);
  c.restore();
}

function head(c, p, coat, iris, yaw) {
  const turn = cos(yaw), front = sin(yaw);
  c.anchor?.('head', 0, 0, 9.6);
  for (const s of sides) ear(c, p, coat, s, turn, front);

  c.beginPath();
  c.moveTo(-10.35, 1.6);
  c.bezierCurveTo(-10.65, -5.34, -6.45, -8.95, 0, -8.95);
  c.bezierCurveTo(6.45, -8.95, 10.65, -5.34, 10.35, 1.6);
  c.lineTo(11.17, 2.35);
  c.lineTo(9.82, 2.74);
  c.bezierCurveTo(10.37, 10.44, -10.37, 10.44, -9.82, 2.74);
  c.lineTo(-11.17, 2.35);
  fill(c, coat.fur, .92);
  c.beginPath();
  c.moveTo(-9.1, 4.67);
  c.bezierCurveTo(-4, 9.18, 6.91, 7.55, 9.38, 3.74);
  c.bezierCurveTo(7.84, 9.89, -6.75, 9.71, -9.1, 4.67);
  fill(c, coat.shade);

  if (coat.stripe) {
    // The three forehead stripes converge towards the nose.
    for (let i = -1; i <= 1; i++) {
      const x = 5.16 * turn + 2.69 * i;
      const y = -8.55 + .042 * x * x;
      const tip = mix(y + .31, -2.77 - abs(i) * .62, unit(1 + front));
      c.beginPath();
      c.moveTo(x - .89, y + .12);
      c.quadraticCurveTo(x - .27, y - .19, x + .96, y + .12);
      c.quadraticCurveTo(x + .93 + turn, mix(y, tip, .61), x - i * .41 + turn, tip);
      c.quadraticCurveTo(x - .71 + turn, mix(y, tip, .66), x - .89, y + .12);
      fill(c, coat.stripe);
    }
    for (const s of sides) {
      c.save();
      c.scale(s, 1);
      c.beginPath();
      c.moveTo(9.87, -.86);
      c.quadraticCurveTo(9.4, -.93, 7.63, .22);
      c.lineTo(9.93, .44);
      c.moveTo(9.86, 1.47);
      c.lineTo(7.35, 1.99);
      c.lineTo(9.46, 2.69);
      fill(c, coat.stripe);
      c.restore();
    }
    if (iris) pin(c, yaw);
  } else {
    oval(c, -4.25, -6.37, 1.7, .53, coat.light, 0, -.42);
    oval(c, -6.48, -5.21, .43, .43, coat.light);
    if (iris && front > .01) {
      c.save();
      c.translate(7.56 * turn, -5.25);
      c.scale(front, 1);
      moon(c, 0, 0, 1.91);
      c.restore();
    }
  }
  muzzle(c, p, coat, turn, front);
  for (const s of sides) {
    eye(c, p, coat, iris, s, yaw);
    const angle = yaw - s * .53;
    const visible = unit(sin(angle) * 1.5 + .09);
    if (!visible) continue;
    c.save();
    c.translate(9.27 * cos(angle), 3.86 + p.gazeY);
    c.scale(s * visible, 1);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(4.64, -1.52, 8.57, -1.68);
    c.moveTo(.59, .77);
    c.quadraticCurveTo(5.2, .05, 8.29, 1.55);
    line(c, coat.stripe ? '#6d3430' : '#ffe3c8', .46);
    c.restore();
  }
}

// A curved tail has a heavier tip on the tabby. Its bands are drawn in
// the local tangent frame so they follow the curl, even when it uncoils.
function tail(c, p, coat, hip, x, z, gather) {
  const sway = sin(2.41 * p.time + .4) * 2.23 + 1.42 * p.travel * cos(p.stride);
  const flick = 2.65 * cos(2.41 * p.time) + 2 * p.tilt;
  const run = p.sprint;
  const reach = -x * (9 + 2 * run) - z * (11 + sway - 1.73 * run);
  const a = hip;
  const b = [a[0] + reach, a[1] - 1.6 + 4 * gather];
  const d = [a[0] + reach + flick - x * run * 2, a[1] - 19 - sway + 14 * run + 2 * p.drag];
  const e = [d[0] - reach * .56 * (1 - run), d[1] + 1.12 - run * 2 - flick * .65];
  const nest = -x * 11 - z * 12;
  b[0] = mix(b[0], nest * 1.42, gather);
  b[1] = mix(b[1], -8.5, gather);
  d[0] = mix(d[0], nest * 1.24, gather);
  d[1] = mix(d[1], -1.88, gather);
  e[0] = mix(e[0], nest * .61 + .28 * flick, gather);
  e[1] = mix(e[1], -2.78, gather);

  const r = coat.stripe ? 2.16 : 1.93;
  c.save();
  c.beginPath();
  c.moveTo(...a);
  c.bezierCurveTo(...b, ...d, ...e);
  line(c, coat.ink, r * 2 + 1.78);
  line(c, coat.fur, r * 2);
  if (coat.stripe) {
    for (const t of [.4, .66, .92]) {
      const u = 1 - t;
      const at = i => u ** 3 * a[i] + 3 * t * u * u * b[i] + 3 * t * t * u * d[i] + t ** 3 * e[i];
      const tangent = i => u * u * (b[i] - a[i]) + 2 * u * t * (d[i] - b[i]) + t * t * (e[i] - d[i]);
      c.save();
      c.translate(at(0), at(1));
      c.rotate(atan2(tangent(1), tangent(0)));
      c.beginPath();
      c.moveTo(-1, -r);
      c.quadraticCurveTo(.12, 0, -1, r);
      c.lineTo(1.03, r);
      c.quadraticCurveTo(2.15, 0, 1.03, -r);
      fill(c, t > .9 ? coat.sock : coat.stripe);
      c.restore();
    }
    oval(c, ...e, r, r, coat.sock);
  }
  c.restore();
}

function body(c, coat, hip, chest, sit, nest) {
  const dx = chest[0] - hip[0], dy = chest[1] - hip[1];
  const length = hypot(dx, dy);
  const width = (coat.stripe ? 7.46 : 6.84) + 1.04 * sit - 1.35 * nest;
  c.save();
  c.translate(...hip);
  c.rotate(atan2(dy, dx));
  oval(c, length / 2, 0, width + length / 2, width, coat.fur, .94);
  if (coat.stripe) {
    for (const i of sides) {
      c.save();
      c.scale(1, i);
      for (const x of [0, length * .42]) {
        c.beginPath();
        c.moveTo(x - 1.29, width - 1.12);
        c.quadraticCurveTo(x - .12, width + .03, x + 1.2, width - .71);
        c.quadraticCurveTo(x + 1.09, 2.34, x - .1, 1.83);
        c.quadraticCurveTo(x - .52, 3.61, x - 1.29, width - 1.12);
        fill(c, coat.stripe);
      }
      c.restore();
    }
  }
  c.restore();
}

// The two strokes share their elbow and wrist. The toe cap lifts to show
// the pink pads as the wrist turns towards the viewer.
function leg(c, coat, base, foot, far, wave, lead, fore, bend) {
  const r = fore ? 2.39 : 2.72;
  const elbow = [mix(base[0], foot[0], .44) + bend, mix(base[1], foot[1], .57) + 3 * wave];
  const color = far ? coat.shade : coat.fur;
  c.save();
  c.beginPath();
  c.moveTo(...base);
  c.quadraticCurveTo(...elbow, ...foot);
  line(c, coat.ink, 2 * r + 1.75);
  line(c, color, 2 * r);
  c.translate(...foot);
  c.rotate(.085 * bend + .24 * wave * sin(foot[1] * .86));
  if (lead) c.anchor?.('paw', 0, 0, 0);
  c.beginPath();
  c.ellipse(0, 0, r + .39, 2.13 + wave * .67, 0, 0, tau);
  line(c, coat.ink, .82);
  c.fillStyle = coat.sock;
  c.fill();
  if (wave > .14) {
    c.globalAlpha = unit((wave - .14) * 2);
    oval(c, 0, .66, 1.24, .92, '#ff90a4');
    for (const i of [-1, 0, 1]) oval(c, i * 1.19, -1.18 + .34 * abs(i), .43, .54, '#ff90a4');
  } else {
    c.beginPath();
    for (const s of sides) {
      c.moveTo(s * .75, 1.88);
      c.lineTo(s * .68, 1.02);
    }
    line(c, coat.stripe ? '#cd9868' : coat.light, .41);
  }
  c.restore();
}

export function drawFeline(c, p, eyes, pet) {
  const coat = pet === 'soot' ? (eyes ? comicSoot : soot) : (eyes ? comicTabby : tabby);
  const { stride, travel, sprint, sleep, time, drag, curl, purr, paw, lift = 0, climb = 0 } = p;
  const x = cos(p.facing), z = sin(p.facing);
  const gather = max(curl, sleep);
  const stretch = p.stretch * (1 - gather);
  const sit = p.sit * (1 - gather) * (1 - stretch);
  const rest = sit + gather;
  const sway = sin(stride) * travel;
  const breath = .39 * sin(2.35 * time);
  const bound = travel * ((1 - cos(2 * stride)) * .53 + 1.82 * sprint * max(0, sin(stride)));
  const rise = bound + 1.14 * lift + 1.04 * purr;
  const length = 1 - .59 * sit - .7 * gather + .17 * sprint * sin(stride);
  const joint = (along, across, h) => [x * along + z * across, .23 * (z * along - x * across) - h - rise];
  const hip = joint(-6.44 * length, 0, 11.1 - 3.14 * sit - 4.94 * gather + 1.8 * stretch + 1.4 * sprint * cos(stride));
  const chest = joint(4.42 * length, 0, 13.3 + breath - 6 * gather - 4.45 * stretch - sprint * cos(stride) + climb);
  const nose = joint(8.45 * length + 2.41 * stretch + 1.5 * gather, 0,
    22.36 + 2.56 * sit + breath - 13 * gather - 8.55 * stretch - 1.6 * sprint - 1.7 * drag + .82 * climb);
  nose[0] += .36 * p.gazeX + z * .52 * sway;
  nose[1] += .54 * p.gazeY + purr * .78 * sin(9 * time);

  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = coat.ink;
  const back = z < -.36;
  if (!back) tail(c, p, coat, hip, x, z, gather);

  function face() {
    c.save();
    c.translate(...nose);
    c.rotate(.84 * p.tilt + .07 * sway + .23 * sleep - .13 * purr + .11 * x * sprint);
    const size = (eyes ? 1.055 : 1) - .044 * sprint;
    c.scale(1.06 * size, size);
    const yaw = p.facing + x * (.32 * sit + .12 * (1 - travel)) + .15 * (x * p.gazeY - z * p.gazeX);
    head(c, p, coat, eyes, yaw);
    c.restore();
  }

  function feet(frontLayer) {
    for (const fore of [false, true]) {
      for (const s of sides) {
        const near = (fore ? z : -z) - 1.13 * x * s > 0;
        if (near !== frontLayer) continue;
        const lead = fore && s === (p.side || 1);
        const wave = fore && (lead || !p.side) ? paw : 0;
        const phase = stride + (s > 0 ? PI - 2.58 * sprint : 0) + (fore ? PI : 0);
        const gait = travel * (1 - gather) * (1 - wave);
        const reach = cos(phase) * gait * (4.17 + 2.45 * sprint);
        const across = s * (3.42 + (fore ? .28 : 2.46) * rest + 2 * drag);
        const along = (fore ? 6 : -6) * length + reach + (fore ? 6.73 * stretch + 3.13 * gather : 0);
        const swing = max(0, sin(phase)) * gait;
        const foot = joint(along, across, 2.28 + 3.78 * swing + 3.12 * curl);
        const dangle = drag * sin(time * 6.2 + s * 1.46 + (fore ? 0 : PI));
        foot[0] += 1.53 * dangle;
        foot[1] += bound * .54 + .63 * purr - 1.18 * dangle;
        foot[0] = mix(foot[0], nose[0] * .45 + s * (10.2 + .9 * sin(14 * time + s)), wave);
        foot[1] = mix(foot[1], -17.66 - 1.08 * cos(14 * time), wave);
        const base = fore ? chest : hip;
        const bend = x * (fore ? -1 : 1) * (1.07 + 2.54 * swing) + s * z * .79 * sit;
        leg(c, coat, [base[0] + z * s * 3.53, base[1] + 2.79], foot, !near, wave, lead, fore, bend);
      }
    }
  }

  feet(false);
  if (back) face();
  body(c, coat, hip, chest, sit, gather);
  if (!back) oval(c, chest[0] + x * 1.25, chest[1] + 1.33, 5.4, 5.58, coat.bib);
  feet(true);
  if (!back) {
    if (!coat.stripe && gather < .8) {
      c.save();
      c.globalAlpha = unit((.8 - gather) * 2) * unit((z + .36) * 4);
      const collarX = mix(chest[0], nose[0], .37);
      const collarY = nose[1] + 8.61;
      oval(c, collarX, collarY, 6.1, 1.94, '#c74963', .78);
      if (z > -.18) {
        oval(c, collarX + x * 4.7, collarY + 2.21, 1.86, 1.88, '#211b39', .46);
        moon(c, collarX + x * 4.7, collarY + 2.21, 1.46);
      }
      c.restore();
    }
    face();
  } else {
    tail(c, p, coat, hip, x, z, gather);
  }
  c.restore();
}
