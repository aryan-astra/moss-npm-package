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

// Ears sit behind the forehead and hinge independently. On the far side
// of a turn the pinna gets narrower before the inner pink folds disappear.
function ear(c, p, coat, s, turn, front) {
  const flick = max(0, cos(p.time * 1.7 - 1.4 * s)) ** 26;
  const depth = unit((front + .55 * turn * s + .38) * 1.1);
  c.save();
  c.translate(s * (5.7 + 1.6 * abs(front)) - 1.55 * turn, -4.7 + .62 * s * turn);
  c.scale(s * (1 - .16 * abs(turn)), 1);
  c.rotate(.26 * flick + .46 * p.sleep + .16 * p.purr - .39 * turn * s * p.sprint);
  c.beginPath();
  c.moveTo(-5, -.8);
  c.bezierCurveTo(-3, -4.15, 2.2, -9.88, 3.4, -9.35);
  c.bezierCurveTo(4.83, -8.7, 4.15, -.63, 3.1, 2.3);
  fill(c, coat.fur, 1.04);
  if (depth > 0) {
    c.globalAlpha = depth;
    c.beginPath();
    c.moveTo(-1.86, -2.83);
    c.quadraticCurveTo(.1, -5.84, 2.5, -7.02);
    c.quadraticCurveTo(3.1, -5.45, 2.23, .24);
    c.lineTo(1.36, -1.49);
    c.lineTo(.64, -.53);
    fill(c, coat.stripe ? '#f98176' : '#de7c9c');
    c.beginPath(); c.moveTo(-.5, -2.66);
    c.quadraticCurveTo(.88, -4.36, 2.19, -5.21);
    c.lineTo(1.65, -.9);
    fill(c, '#ffb4ac');
  }
  c.restore();
}

function eye(c, p, coat, iris, s, yaw) {
  const angle = yaw - s * .46;
  const depth = sin(angle);
  if (depth < .015) return;
  const close = max(p.blink, unit(2 * p.sleep), unit(3 * p.purr), unit(1.6 * p.stretch), p.curl);
  const ink = coat.stripe ? '#402332' : '#ffdb77';
  c.save();
  c.translate((10.25 - 1.4 * cos(yaw) ** 2) * cos(angle), -.06 + .64 * p.gazeY);
  c.scale(sqrt(depth), 1);
  if (iris || p.purr > .1 || coat.stripe) {
    const blush = coat.stripe ? '#ff847c' : '#c8688a';
    oval(c, 1.83 * s, 3.02, 1.74, .82, blush);
    if (iris || p.purr) {
      for (const i of sides) oval(c, 1.83 * s + i * .51, 3.07, .17, .42, '#ffbfbd', 0, .48);
    }
  }
  if (p.dizzy > .35 && p.dizzy < 1.85) {
    c.beginPath();
    c.moveTo(-1.48, -1.48); c.lineTo(1.48, 1.48);
    c.moveTo(-1.48, 1.48); c.lineTo(1.48, -1.48);
    line(c, ink, 1);
  } else if (close > .84) {
    c.beginPath();
    c.moveTo(-2.1, .32);
    c.quadraticCurveTo(0, p.purr ? -2.21 : 2, 2.1, .32);
    line(c, ink, .91);
  } else if (iris) {
    c.scale(3.02, 3.32 * (1 - close));
    iris(c, p, coat.eye);
    c.beginPath(); c.moveTo(-s, -.25);
    c.bezierCurveTo(-.78 * s, -1.2, .4 * s, -1.5, 1.21 * s, -.49);
    line(c, '#22142e', .23);
  } else {
    c.scale(1, 1 - close);
    const shine = c.createLinearGradient(0,-2.7,0,2.7);
    shine.addColorStop(0, coat.stripe ? '#124356' : '#99401d');
    shine.addColorStop(.65, coat.eye);
    shine.addColorStop(1, coat.stripe ? '#bdffb5' : '#ffed7b');
    oval(c, 0, 0, 2.47, 2.73, shine, .61);
    const dx = p.gazeX * .41, dy = p.gazeY * .53;
    oval(c, dx, -.38 + dy, 1.91, 2.17, '#25182c');
    oval(c, dx - .72, -1.28 + dy, .81, .81, '#fffdf0');
    oval(c, dx + 1.03, .59 + dy, .39, .39, '#fffdf0');
  }
  c.restore();
}

function muzzle(c, p, coat, turn, front) {
  const show = unit((front + .21) * 2.5);
  if (!show) return;
  c.save();
  c.translate(turn * 8.76, 2.29 + .65 * p.gazeY);
  c.scale((.56 + .44 * max(front, 0)) * show, 1);
  const ink = coat.stripe ? coat.ink : '#ffe0c5';
  c.beginPath();
  c.moveTo(0, -1.44);
  c.bezierCurveTo(-2.45, -1.44, -2.5, .48, -4.08, .57);
  c.bezierCurveTo(-7.91, 1.1, -4.82, 5.44, 0, 5.45);
  c.bezierCurveTo(4.82, 5.44, 7.91, 1.1, 4.08, .57);
  c.bezierCurveTo(2.5, .48, 2.45, -1.44, 0, -1.44);
  fill(c, coat.bib, .62 * unit(1 - 2.1 * front));
  const happy = max(p.purr, .72 * p.paw, p.stretch);
  if (happy > .08) oval(c, 0, 1.54 + .65 * happy, 1.12, 1.37 * happy, '#ff8395', .55);
  c.beginPath();
  c.moveTo(-2.13, 1.25);
  c.quadraticCurveTo(-1.26, 2.88, 0, 1.13);
  c.quadraticCurveTo(1.26, 2.88, 2.13, 1.25);
  c.moveTo(0, 1.13);
  c.lineTo(0, .35);
  line(c, ink, .61);
  c.beginPath();
  c.moveTo(-1.09, .06);
  c.bezierCurveTo(-1.88, -1.16, 1.88, -1.16, 1.09, .06);
  c.quadraticCurveTo(0, 1.63, -1.09, .06);
  c.strokeStyle = coat.ink;
  fill(c, '#fb7889', .41);
  c.restore();
}

// Round forehead, sloping temples and a lower, wider pair of cheek tufts.
function skull(c) {
  c.beginPath();
  c.moveTo(-11.18, -.38);
  c.bezierCurveTo(-10.26, -6.84, -6.64, -9.31, 0, -9.31);
  c.bezierCurveTo(6.64, -9.31, 10.26, -6.84, 11.18, -.38);
  c.lineTo(12.23, .92); c.lineTo(11.32, 1.16);
  c.quadraticCurveTo(12.33, 2.41, 12.31, 2.93);
  c.lineTo(11.03, 2.78);
  c.bezierCurveTo(9.95, 10.27, -9.95, 10.27, -11.03, 2.78);
  c.lineTo(-12.31, 2.93);
  c.quadraticCurveTo(-12.33, 2.41, -11.32, 1.16);
  c.lineTo(-12.23, .92);
  c.closePath();
}

function head(c, p, coat, iris, yaw) {
  const turn = cos(yaw), front = sin(yaw);
  c.anchor?.('head', 0, 0, 10.42);
  for (const s of sides) ear(c, p, coat, s, turn, front);
  skull(c);
  fill(c, coat.fur, 1.07);
  c.save();
  skull(c); c.clip();
  c.beginPath(); c.moveTo(-12, 1.48);
  c.bezierCurveTo(-8, 8.31, 7.56, 8.42, 12, 1.43);
  c.lineTo(12, 10); c.lineTo(-12, 10);
  fill(c, coat.shade);
  if (coat.stripe) {
    for (const i of [-1, 0, 1]) {
      const x = turn * 5.81 + 3.27 * i;
      const y = -4.64 - abs(i) * .9 - 3 * unit(-front);
      c.beginPath(); c.moveTo(x - 1.52, -10);
      c.quadraticCurveTo(x - .93, y + .2, x + turn * 1.04 - i * .57, y);
      c.quadraticCurveTo(x + 1.11, y - .46, x + 1.52, -10);
      fill(c, coat.stripe);
    }
    for (const s of sides) {
      c.save();
      c.scale(s, 1);
      for (const y of [-1.66, .84]) {
        c.beginPath(); c.moveTo(11.95, y - .95);
        c.quadraticCurveTo(10, y - .49, 8.12, y + 1.19);
        c.quadraticCurveTo(10.92, y + .63, 11.88, y + 1.02);
        fill(c, coat.stripe);
      }
      c.restore();
    }
  }
  oval(c, -5.35, -6.4, 1.51, .56, coat.light || '#ffcc85', 0, -.4);
  oval(c, -7.36, -5.07, .5, .45, coat.light || '#ffcc85');
  c.restore();
  skull(c); line(c, coat.ink, .86);
  if (iris && coat.stripe) pin(c, yaw);
  if (iris && !coat.stripe && front > .01) {
    c.save(); c.translate(7.56 * turn, -5.78);
    c.scale(front, 1); moon(c, 0, 0, 1.91); c.restore();
  }
  muzzle(c, p, coat, turn, front);
  for (const s of sides) {
    eye(c, p, coat, iris, s, yaw);
    const visible = unit(sin(yaw - s * .43) * 1.68 + .08);
    if (!visible) continue;
    c.save();
    c.translate(7.64 * turn + 5.3 * s * max(0,front), 3.79 + p.gazeY);
    c.scale(s * visible * (1 - .17 * abs(turn)), 1);
    c.beginPath(); c.moveTo(.66, 0);
    c.quadraticCurveTo(5.9, -1.49, 9.36, -1.03);
    c.moveTo(.42, 1.1); c.quadraticCurveTo(5.41, 1.18, 9.17, 3.04);
    line(c, coat.stripe ? '#723533' : '#ffe3c8', .52);
    c.restore();
  }
}

function tail(c, p, coat, hip, x, z, gather) {
  const sway = sin(2.41 * p.time + .4) * 2.23 + 1.42 * p.travel * cos(p.stride);
  const flick = 2.65 * cos(2.41 * p.time) + 2 * p.tilt;
  const run = p.sprint;
  const sit = p.sit * (1 - gather);
  const reach = -x * (10 + run) - z * (13.1 + sway - 3 * run + 1.4 * sit);
  const a = hip;
  const b = [a[0] + reach * 1.21, a[1] + 3.07 + 2.11 * sit];
  const d = [a[0] + reach * 1.18 + flick, a[1] - 14 - sway + 11 * run + 8.5 * sit];
  const e = [d[0] - reach * .22 * (1 - run), d[1] - 2.94 - run * 2 - flick * .54];
  const nest = -x * 11 - z * 12;
  b[0] = mix(b[0], nest * 1.42, gather);
  b[1] = mix(b[1], -8.5, gather);
  d[0] = mix(d[0], nest * 1.24, gather);
  d[1] = mix(d[1], -1.88, gather);
  e[0] = mix(e[0], nest * .61 + .28 * flick, gather);
  e[1] = mix(e[1], -2.78, gather);

  const r = coat.stripe ? 2.28 : 1.97;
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


function torso(c, coat, hip, chest, sit, rest) {
  const dx = chest[0] - hip[0], dy = chest[1] - hip[1];
  const length = hypot(dx, dy), r = 7.22 + 1.68 * sit - .8 * rest;
  c.save();
  c.translate(...hip);
  c.rotate(atan2(dy, dx));
  c.beginPath();
  c.moveTo(0, -r);
  c.bezierCurveTo(-1.32 * r, -r, -1.38 * r, r, 0, r);
  c.bezierCurveTo(length * .54, r + 1.3, length + 6.75, r, length + 6.75, 0);
  c.bezierCurveTo(length + 6.75, -r, length * .78, -r, 0, -r);
  fill(c, coat.fur, 1.02);
  if (coat.stripe) {
    for (let i = 0; i < 2; i++) {
      const x = -.5 + 3.6 * i;
      c.beginPath(); c.moveTo(x - 1.5, -r + .53);
      c.quadraticCurveTo(x + .1, -r + 4.3, x + 1.04, -r + 5.73 - i);
      c.quadraticCurveTo(x + 1.63, -r + 3.53, x + 1.32, -r + .53);
      fill(c, coat.stripe);
    }
  }
  c.restore();
}

// Bend the wrist and elbow separately. The tapered foreleg has an open
// shoulder so its outline flows into the chest instead of making a tube.
function limb(c, coat, a, b, color, far, fore, wave, lead, bend, sit) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
  const r = fore ? 2.24 : 2.64;
  c.save();
  c.translate(...a);
  c.rotate(atan2(-dx, dy));
  const shoulder = r + (fore ? .04 : .72 + sit * .66);
  c.beginPath();
  c.moveTo(-shoulder, 0);
  c.bezierCurveTo(-shoulder, len * .44, bend - r, len * .56, -r, len);
  c.lineTo(r, len);
  c.bezierCurveTo(bend + r, len * .56, shoulder, len * .44, shoulder, 0);
  c.bezierCurveTo(shoulder, -3.5, -shoulder, -3.5, -shoulder, 0);
  fill(c, color, far ? .92 : 0);
  if (!far) {
    c.beginPath();
    c.moveTo(-shoulder, 0);
    c.bezierCurveTo(-shoulder, len * .44, bend - r, len * .56, -r, len);
    c.moveTo(shoulder, 0);
    c.bezierCurveTo(shoulder, len * .44, bend + r, len * .56, r, len);
    line(c, coat.ink, .83);
  }
  c.restore();
  c.save();
  c.translate(...b);
  if (lead) c.anchor?.('paw', 0, 0, 0);
  c.rotate(.07 * bend + .27 * wave * atan2(-dx,dy));
  c.scale(1 + .21 * wave, 1 + .4 * wave);
  if (!coat.stripe && wave > .12) c.strokeStyle = '#b7a5c9';
  oval(c, 0, .19, r + .54, 2.18, coat.sock, .86);
  if (wave > .08) {
    c.globalAlpha = unit((wave - .08) * 2);
    const pad = coat.stripe ? '#f4828e' : '#ff95a4';
    oval(c, 0, .81, 1.14, .77, pad);
    for (let i = -1; i <= 1; i++)
      oval(c, i * 1.24, -.92 + .32 * abs(i), .46, .53, pad, 0, .4 * i);
  } else {
    c.beginPath();
    for (const s of sides) {
      c.moveTo(s * .78, 1.97);
      c.quadraticCurveTo(s * .98, 1.32, s * .7, .82);
    }
    line(c, coat.stripe ? '#cd9868' : coat.light, .46);
  }
  c.restore();
}

export function drawFeline(c, p, eyes, pet) {
  const coat = pet === 'soot' ? (eyes ? comicSoot : soot) : (eyes ? comicTabby : tabby);
  const { stride, travel, sprint, sleep, time, drag, curl, purr, paw, lift = 0, climb = 0 } = p;
  const x = cos(p.facing), z = sin(p.facing);
  const nest = max(curl, sleep);
  const stretch = p.stretch * (1 - nest);
  const attack = p.attack || 0;
  const wind = max(0, paw - attack);
  const guard = attack * unit((6 - (p.aimY || 0)) / 8);
  const sit = p.sit * (1 - nest) * (1 - stretch) * (1 - .56 * attack);
  const sway = sin(stride) * travel;
  const breath = .37 * sin(2.35 * time);
  const bound = travel * ((1 - cos(2 * stride)) * .51 + 1.33 * sprint * max(0, sin(stride)));
  const rise = bound + lift + .72 * purr;
  const length = 1 - .44 * sit - .64 * nest + .12 * sprint * sin(stride);
  const aim = Math.hypot(p.aimX || 0, p.aimY || 0);
  const lean = attack * (aim > 1 ? p.aimX / aim : x);
  // Screen depth is the forward coordinate projected onto the ground plane.
  const joint = (along, across, h) => [x * along + z * across, .315 * (z * along - x * across) - h - rise];
  const hip = joint(-7.2 * length, 0, 10.7 - 3.02 * sit - 4.5 * nest + 2 * stretch + 1.19 * sprint * cos(stride));
  const chest = joint(5.56 * length, 0, 12.72 + breath - 6 * nest - 4.37 * stretch - sprint * cos(stride) + climb);
  chest[0] += 1.73 * lean;
  const nose = joint(9.15 * length + 1.11 * stretch + .92 * nest, 0,
    20.43 + 1.86 * sit + breath - 11.83 * nest - 7.22 * stretch - 1.53 * sprint - 1.04 * drag + .77 * climb);
  nose[0] += .25 * p.gazeX + z * .52 * sway + 1.08 * lean - 4.85 * guard * x - 1.14 * wind * x;
  nose[1] += .58 * p.gazeY + purr * .78 * sin(9 * time) + .52 * attack - 4.36 * guard - .72 * wind;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = coat.ink;
  const back = z < -.47;
  if (!back) tail(c, p, coat, hip, x, z, nest);

  function face() {
    c.save();
    c.translate(...nose);
    c.rotate(.72 * p.tilt + .06 * sway + .22 * sleep - .13 * purr + .1 * x * sprint + .09 * lean);
    const size = (eyes ? 1.035 : 1) - .064 * sprint;
    c.scale(size, size);
    const yaw = p.facing + x * (.16 * sit + .05 * (1 - travel)) + .13 * (x * p.gazeY - z * p.gazeX);
    head(c, p, coat, eyes, yaw);
    c.restore();
  }

  // Draw planted feet in depth order, then put the striking paw on top
  // so the face can never hide the pad on the far side of a turn.
  function feet(layer) {
    for (const fore of [false, true]) for (const s of sides) {
      const lead = fore && s === (p.side || 1);
      const wave = fore ? max(drag, lead || !p.side ? paw : 0) : 0;
      const near = (fore ? z : -z) - 1.08 * x * s > 0 || (!fore && sit > .3 && z > -.45);
      if ((wave > .16 ? 2 : near ? 1 : 0) !== layer) continue;
      const phase = stride + (s > 0 ? PI - 2.26 * sprint : 0) + (fore ? PI + .37 : 0);
      const gait = travel * (1 - nest) * (1 - wave);
      const reach = cos(phase) * gait * (4.51 + 2.26 * sprint);
      const across = s * (3.33 + (fore ? -.07 : 3.11) * sit + (fore ? 0 : 1.5 * drag));
      const along = (fore ? 6.5 : -6.8) * length + reach + (fore ? 6.13 * stretch + 2.56 * nest : .74 * sit);
      const swing = max(0, -sin(phase)) * gait;
      const foot = joint(along, across, 2.45 + 4 * swing + 3.12 * curl);
      foot[1] += bound * .58 + .62 * purr;
      if (fore && wave) {
        const hit = attack && aim > 1;
        const extra = !p.side || drag ? 3.64 * s : 1.55 * s;
        let tx = hit ? p.aimX + extra : 7.45 * x + s * (11.23 + .75 * sin(14 * time + s));
        let ty = hit ? -18 + p.aimY : -15.8 - 1.26 * cos(14 * time);
        // Fold the wrist out in an arc, keeping a high catch beside the
        // cheek. A tap above the ears must not stretch a leg across the face.
        if (hit) {
          const high = unit((nose[1] + 7.6 - ty) / 10);
          const flank = !p.side || abs(p.aimX) < 4 ? s : Math.sign(p.aimX);
          tx = mix(tx, nose[0] + flank * (12 + 1.3 * abs(x)), high * unit((13 - abs(tx - nose[0])) / 6));
          ty = max(ty, nose[1] - 2.25);
          if (ty > -6) {
            tx += s * 3.1 * unit((ty + 6) / 5);
            ty = -6;
          }
        }
        const d = hypot(tx, ty + 18);
        const k = min(1, 24 / max(.01, d));
        const cock = max(0, wave - attack);
        foot[0] = mix(foot[0], tx * k, wave) + cock * (s * 4.25 - tx * .64);
        foot[1] = mix(foot[1], -18 + (ty + 18) * k, wave) + cock * (-13.65 - ty);
      }
      const base = fore ? chest : hip;
      const bend = x * (fore ? -1 : 1) * (1.07 + 2.36 * swing) + s * z * .79 * sit + wave * (Math.sign(foot[0] - base[0]) * (3.32 + 3.25 * wind));
      const root = [base[0] + z * s * (fore ? 3.17 : 4.55 + .94 * sit), base[1] + (fore ? 2.69 : .79)];
      if (wave > 0) {
        const load = unit(wave * 1.8);
        const dx = foot[0] - root[0], dy = foot[1] - root[1];
        const k = min(1, (14.2 + 3.7 * attack) / max(.01, hypot(dx, dy)));
        foot[0] = root[0] + dx * k;
        foot[1] = root[1] + dy * k;
        root[0] += load * (foot[0] - root[0]) * .12;
      }
      limb(c, coat, root, foot, near || wave > .16 ? coat.fur : coat.shade, !near && wave < .16, fore, wave, lead, bend, sit);
    }
  }
  feet(0);
  if (back) face();
  torso(c, coat, hip, chest, sit, nest);
  if (!back) {
    oval(c, chest[0] + x * 1.94, chest[1] + 1.21, 5.27, 6.03, coat.bib);
  }
  feet(1);
  if (back) tail(c, p, coat, hip, x, z, nest);
  else {
    if (nest < .8 && z > .07) {
      c.save();
      c.globalAlpha = unit((.8 - nest) * 2) * unit((z - .07) * 6);
      const cx = mix(chest[0], nose[0], .37), cy = nose[1] + 8.42;
      oval(c, cx, cy, 6.88, 1.56, coat.stripe ? '#169f93' : '#c74963', .64);
      if (z > -.18) {
        const bell = cx + x * 4.9;
        oval(c, bell, cy + 2.14, 1.93, 1.93, coat.stripe ? '#ffc449' : '#211b39', .56);
        if (coat.stripe) {
          oval(c, bell - .58, cy + 1.47, .57, .49, '#fff1a0');
          oval(c, bell, cy + 2.92, .42, .45, coat.ink);
        } else moon(c, bell, cy + 2.14, 1.46);
      }
      c.restore();
    }
    face();
  }
  feet(2);
  c.restore();
}
