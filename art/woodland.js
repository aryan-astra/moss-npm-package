const { PI, sin, cos, min, max, sqrt } = Math;
const tau = 2 * PI;
const sides = [-1, 1];
const ink = '#40222b';
const cream = '#fff0d6';
const rosy = '#ffaca0';
const unit = n => min(1, max(0, n));

function fill(c, color, line = .91) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.stroke();
  }
}

function oval(c, x, y, w, h, color, line, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  fill(c, color, line);
}

function arc(c, x, y, a, b, u, v, line = .56) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(a, b, u, v);
  c.lineWidth = line;
  c.stroke();
}

function blossom(c) {
  c.beginPath();
  const petal = (a, r) => [r * cos(a), r * sin(a)];
  c.moveTo(...petal(-PI / 5, 1.25));
  for (let i = 0; i < 5; i++) {
    const a = i * tau / 5;
    c.bezierCurveTo(...petal(a - .46, 4.4), ...petal(a + .46, 4.4), ...petal(a + PI / 5, 1.25));
  }
  fill(c, '#ff7597', .64);
  oval(c, 0, 0, 1.18, 1.18, '#ffcf48', .55);
  oval(c, -.29, -.38, .42, .35, cream, 0);
}

function leaf(c) {
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-2, -3, .12, -5, 4, -5.45);
  c.quadraticCurveTo(4.53, -.23, 0, 0);
  fill(c, '#86c54e', .68);
  arc(c, 0, 0, 1, -2.04, 2.37, -3.35, .45);
  oval(c, -1.38, -.55, 1.65, 1.7, '#ff7a54', .67);
  oval(c, 1, .24, 1.67, 1.73, '#ef4559', .67);
  oval(c, .67, -.34, .5, .44, cream, 0);
}

// The two bends travel down the tail slightly out of phase.
function tail(c, p, x, z, y, tuck) {
  const wave = sin(2.8 * p.time) + .5 * p.travel * sin(2 * p.stride);
  const spring = cos(2.8 * p.time) + .47 * p.travel * cos(2 * p.stride);
  const swing = (-x * 19 - z * 14 + 1.3 * wave) * (1 - .46 * tuck);
  const tip = -13.5 + 3.25 * spring + 6.4 * tuck - 2 * p.drag;
  c.beginPath();
  c.moveTo(-4 * x, y + 4);
  c.bezierCurveTo(swing * .45, -2, swing, -2 + 2 * wave, swing, tip);
  c.bezierCurveTo(swing, tip - 5, .72 * swing, tip - 4, .78 * swing, tip - 1.2);
  c.lineWidth = 2.78;
  c.stroke();
  c.save();
  c.strokeStyle = rosy;
  c.lineWidth = 1.38;
  c.stroke();
  c.restore();
}

// Rounded roots and individually springing points keep the silhouette soft.
// The inner rows trail the outside row as Bramble curls into a ball.
function quills(c, p, x, bob, tuck) {
  const ripple = .09 * sin(p.time * 3) + .14 * bob + .22 * p.purr;
  const point = (angle, r) => [sin(angle) * r, -cos(angle) * r];
  const lean = .082 * x - .06 * ripple;
  c.scale(1, .96);
  const step = tau / 18;
  const tip = a => 16.5 + sin(5 * a + 2 * p.time) * .36 + tuck + ripple * cos(3 * a);
  c.beginPath();
  c.moveTo(...point(-step / 2, 14.4));
  for (let i = 0; i < 18; i++) {
    const a = i * step;
    c.quadraticCurveTo(...point(a - .08, 15.9), ...point(a - lean, tip(a)));
    c.quadraticCurveTo(...point(a + .17, 16), ...point(a + step / 2, 14.4));
  }
  fill(c, '#754330');
  for (let row = 0; row < 3; row++) {
    const count = 18 - row * 5;
    for (let i = 0; i < count; i++) {
      const a = (i + .5 * (row % 2)) * tau / count;
      const length = row ? 14.8 - 4.4 * row + .4 * cos(a * 4) : tip(a) - .98;
      c.save();
      c.rotate(a - lean);
      c.translate(0, -length);
      c.rotate(-.18 * x + ripple * .32 + .13 * sin(a * 3 + p.time * 3));
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-2.9, 2.3, -2.1, 4.72);
      c.quadraticCurveTo(.2, 6.74, 2.82, 4.12);
      c.quadraticCurveTo(2, .73, 0, 0);
      fill(c, cos(a) > -.3 ? (i % 2 ? '#ab653a' : '#975237') : '#85472e', 0);
      c.beginPath();
      c.moveTo(0, .15);
      c.quadraticCurveTo(-.88, 1.1, -1.14, 2.45);
      c.lineTo(.85, 1.64);
      fill(c, '#e4995d', 0);
      c.restore();
    }
  }
  for (const s of sides) {
    oval(c, 1.87 * s, 1.33 * s, 1.46, 2.26, '#9b5839', 0, -.64 * s);
    oval(c, 1.94 * s, 1.33 * s - .89, .62, .97, '#d88c57', 0, -.64 * s);
  }
}

function ears(c, p, mouse, x, z, fur, anime, sway, tuck) {
  for (const s of sides) {
    const twitch = max(0, cos(2.34 * p.time + s * .56)) ** 28;
    const flop = tuck + .57 * twitch + .2 * sway + .39 * p.purr;
    const earX = s * (mouse ? 8.74 : 8.48) * z - (mouse ? 7.15 : 3.82) * x;
    const earY = (mouse ? -8.12 : -6.68) + 1.66 * s * x + 2.63 * flop;
    c.save();
    c.translate(earX, earY);
    if (!mouse) {
      const visible = 1 - max(0, x * s) ** 8;
      if (visible < .01) {
        c.restore();
        continue;
      }
      c.scale(visible, visible);
    }
    c.rotate(s * (.44 + .44 * flop) - .12 * sway);
    const w = (mouse ? 7.33 : 3.64) * (1 - .26 * x * x);
    const h = (mouse ? 8.35 : 4.05) - .84 * tuck;
    oval(c, 0, 0, w, h, fur);
    const pink = unit(.68 + 1.28 * z - .28 * s * x);
    if (pink > .055) {
      oval(c, .18 * w * x, .18, w * .75 * pink, h * .75, mouse ? '#e98782' : '#da805c', .48);
      oval(c, .18 * w * x, .21 * h, w * .65 * pink, h * .56, mouse ? '#ffb4a5' : '#f29c76', 0);
      if (mouse) oval(c, .18 * w * x - 1.5 * pink, -3.16, 1.34 * pink, .63, '#ffdebe', 0, -.35);
    }
    if (mouse && anime && s > 0) {
      c.translate(.55 * w, -3);
      c.rotate(-.3 + .17 * sway);
      blossom(c);
    }
    c.restore();
  }
}

function eye(c, p, iris, mouse, s, angle) {
  const depth = sin(angle);
  if (depth < .015) return;
  const closed = max(p.blink, p.sleep, .76 * p.stretch, unit(4 * p.purr));
  c.save();
  c.translate(8.92 * cos(angle), .52 - depth + p.gazeY * .75);
  c.scale(sqrt(depth), 1);
  oval(c, s * 1.1, 2.65, 1.59 + .85 * p.purr, .84, iris ? '#ff8d9a' : '#f29783', 0);
  if (closed > .66) {
    const bend = p.purr > .16 || p.stretch > .6 ? -2.57 : 1.71;
    arc(c, -1.77, 0, 0, bend, 1.77, 0, .91);
  } else if (p.dizzy > .32 && p.dizzy < 1.97) {
    arc(c, -1.3, -1.38, 0, 0, 1.3, 1.38, .91);
    arc(c, -1.3, 1.38, 0, 0, 1.3, -1.38, .91);
  } else {
    c.translate(.24 * p.gazeX, 0);
    c.scale(1, 1 - closed);
    if (iris) {
      c.scale(2.32, 2.7);
      iris(c, p, mouse ? '#f18355' : '#8fcd4c');
    } else {
      oval(c, 0, 0, 1.81, 2.02, '#271b24', 0);
      oval(c, -.44, -.78, .65, .65, '#fff', 0);
      oval(c, .68, .7, .32, .29, cream, 0);
    }
  }
  c.restore();
}

function muzzle(c, p, mouse, x, z, sniff) {
  const reveal = unit(1 + 2.6 * z);
  if (reveal < .01) return;
  c.save();
  c.translate(x * (9.45 + sniff), 3.7 + .65 * p.gazeY - .24 * sniff);
  c.scale(reveal, reveal);
  oval(c, -.52 * x, .05, 4.36, 3.39, cream, 0);
  if (mouse) {
    for (const s of sides) {
      const f = unit(z + .48 + s * x);
      if (!f) continue;
      for (const dy of sides) {
        const y = .48 + .83 * dy;
        arc(c, 3.63 * s, y, (3.63 + 5.5 * f) * s, y + dy * 1.4,
          (3.63 + 8.63 * f) * s, 2.87 * dy + .36 * sniff + .58, .43);
      }
    }
  }
  const grin = max(p.purr, p.paw);
  c.translate(1.06 * x, -.46);
  c.scale(1 - .34 * x * x, 1);
  if (grin > .04) oval(c, 0, 1.52, 1.06, 1.18 * grin, '#fc7887', .48);
  for (const s of sides) arc(c, 0, .7, s * .86, 2, 1.8 * s, .85, .57);
  c.beginPath();
  c.moveTo(0, 1);
  c.bezierCurveTo(-1, .64, -2.62, -1.32, 0, -1.32);
  c.bezierCurveTo(2.62, -1.32, 1, .64, 0, 1);
  fill(c, mouse ? '#ff8b93' : '#38202c', .61);
  oval(c, -.39, -.67, .51, .29, cream, 0);
  c.restore();
}

function face(c, p, iris, mouse, fur, yaw, sway, tuck) {
  const x = cos(yaw), z = sin(yaw);
  const sniff = (.4 + .6 * max(0, sin(2 * p.time))) * sin(16 * p.time) * (1 - tuck);
  ears(c, p, mouse, x, z, fur, iris, sway, tuck);
  // Bramble's cream mask slides around the dome. At the back only
  // the ring of quills and ear tips remain in view.
  const width = mouse ? 1 : (1 - .28 * x * x) * unit(1 + 2.24 * min(0, z));
  if (!mouse) c.translate((6.4 + 12 * max(0, -z)) * x, 1.2);
  c.anchor?.('head', 0, 0, 10.2);
  if (width < .012) return;
  c.scale(width, mouse ? 1 : sqrt(unit(1 + 2.24 * z)));
  c.beginPath();
  c.moveTo(0, mouse ? -9.96 : -7.86);
  const brow = mouse ? -10.2 : -11.06;
  c.bezierCurveTo(6.68, brow, 9.51, -5.06, 10.24, -.1);
  c.bezierCurveTo(13.52, 6.6, 6.4, 9.02, 0, 9.02);
  c.bezierCurveTo(-6.4, 9.02, -13.52, 6.6, -10.24, -.1);
  c.bezierCurveTo(-9.51, -5.06, -6.68, brow, 0, mouse ? -9.96 : -7.86);
  fill(c, mouse ? fur : '#ffdc99');
  const phi = yaw + Math.atan2(x, z) * (mouse ? .16 : .44);
  const turn = cos(phi), front = sin(phi);
  if (mouse) {
    c.beginPath();
    c.moveTo(-3 - x, -8.38);
    c.quadraticCurveTo(-1 - x, -10, 2.42 - x, -8.4);
    c.quadraticCurveTo(1 - x, -8.38, .72 - x, -6.45);
    c.quadraticCurveTo(-.34 - x, -7.18, -.41 - x, -7.77);
    fill(c, '#f6ba8e', 0);
  } else if (iris) {
    c.save();
    c.translate(6.67 - 3 * turn, -7.7);
    c.rotate(.17 * sway + .17 * p.purr);
    leaf(c);
    c.restore();
  }
  muzzle(c, p, mouse, turn, front, sniff * (mouse ? .35 : .72));
  for (const s of sides) eye(c, p, iris, mouse, s, phi - s * .59);
}

export function drawWoodland(c, p, eyes, pet) {
  const mouse = pet === 'pipkin';
  const { time, facing, travel, sprint, paw, sit, drag, stretch, sleep, curl, climb = 0, lift = 0 } = p;
  const fur = mouse ? (eyes ? '#dc937a' : '#c78961') : '#a25b36';
  const pad = mouse ? '#ffa690' : '#c9794b';
  const x = cos(facing), z = sin(facing);
  const tuck = max(sleep, curl);
  // Pipkin takes two quick steps per cycle. Bramble plants each foot longer.
  const step = mouse ? 2 * p.stride : p.stride + .23 * sin(2 * p.stride);
  const sway = travel * sin(step);
  const bob = travel * (.78 - .78 * cos(step * 2)) * (mouse ? 1 : .72);
  const breath = .46 * sin(2.86 * time) + p.purr * .43 * sin(13 * time);
  const hover = max(lift, drag);
  const center = -.94 * x + (mouse ? .71 : 1.17) * sway * z;
  const belly = -12.6 + 1.71 * sit + 2.38 * sleep - .84 * bob - 4.3 * curl + .34 * breath;
  const headY = (mouse ? -22.5 : -20.1) - bob + breath + 1.55 * sprint
    + 8.81 * sleep + 2.3 * curl - 1.62 * stretch + 1.3 * p.purr;
  const headX = center + (mouse ? 3.2 + 1.95 * sprint : 1.15) * x + .52 * p.gazeX;
  const raise = max(stretch, p.side ? 0 : paw, hover * .55);
  const yaw = facing + .15 * (p.gazeY * x - p.gazeX * z) + .58 * x * raise;
  const tilt = p.tilt + .05 * sway + (.22 * sleep + .1 * sprint) * x;

  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = ink;
  if (mouse) tail(c, p, x, z, belly, tuck);

  // The heel leads on the outward stroke and rolls through the toes on landing.
  for (const s of sides) {
    const reach = travel * s * cos(step) * ((mouse ? 3.9 : 3.4) + sprint * 2.2);
    const kick = max(0, -s * sway);
    const heel = center + (5.13 + sit) * s * z + x * (reach + 1.53 + 2 * sit);
    const foot = -2.29 + .22 * (reach * z - 5 * s * x)
      - kick * 2.93 - 7 * curl - 1.4 * sleep + hover * (.45 + s * sin(time * 8));
    c.save();
    c.beginPath();
    c.moveTo(center + s * 3.87 * z, belly + 3.8);
    c.lineTo(heel - .91 * x, foot);
    c.lineWidth = 4.62;
    c.stroke();
    c.strokeStyle = fur;
    c.lineWidth = 3.08;
    c.stroke();
    c.restore();
    oval(c, heel, foot, 3.39, 2.17, pad, .86, -.27 * s * z + .5 * x * kick);
  }

  if (!mouse) {
    oval(c, center, belly, 9.02, 9.52 - sit - sleep * 2.52 - 1.67 * curl, '#754330');
    c.save();
    c.translate(center - x * 1.32, headY + 1.1 - 4.86 * sleep);
    c.rotate(.4 * tilt);
    c.scale(1 + .069 * sprint, 1 - .18 * sleep);
    quills(c, p, x, bob, tuck);
    c.restore();
  }
  c.save();
  c.translate(center, belly);
  c.rotate(.071 * sway + .12 * x * sprint);
  const w = 9.4 + .8 * sit + sprint + 1.26 * tuck;
  const h = 10.55 - sit - sleep * 2.52 - 1.67 * curl;
  const chest = mouse ? 1 : unit(1 + z * 2.53);
  if (chest > .01) {
    c.translate(9.5 * (1 - chest) * x, 0);
    c.scale(chest, sqrt(chest));
    oval(c, 0, 0, w, h, fur);
    const bib = unit(.65 + 1.84 * z);
    if (bib > .01) oval(c, 3.91 * x, 1.3, 6.4 * bib * (1 - .25 * x * x), h - 2.06,
      mouse ? cream : '#ffda97', 0);
  }
  c.restore();

  c.save();
  c.translate(headX, headY - 1.03 * sleep);
  c.rotate(tilt);
  if (eyes) c.scale(1.05, 1.05);
  face(c, p, eyes, mouse, fur, yaw, sway, tuck);
  c.restore();

  for (const s of sides) {
    const lead = !p.side || s === p.side;
    const reach = max(lead ? paw : 0, stretch, hover * .66, climb * (.7 + .3 * sway * s));
    const show = unit(1 + 3.24 * z + 1.76 * x * s + reach * 3);
    const armX = center + s * (5.2 + 1.64 * travel + 1.07 * p.purr) * (1 - .58 * x * x)
      + 2.74 * x - 2.74 * x * sway * s;
    const armY = belly + .58 + 1.04 * s * sway + 1.8 * sleep
      + 3.85 * curl + 1.93 * travel + .74 * p.purr;
    const extend = reach * (2 - reach);
    const handX = armX + (center + s * (14.12 + 1.16 * sin(time * 12)) - armX) * extend;
    const handY = armY + (-20.8 - 3.31 * climb - armY) * reach;
    if (lead && (p.side || s > 0)) c.anchor?.('paw', handX, handY, 0);
    if (show < .12) continue;
    c.save();
    if (reach > .01) {
      const thickness = unit(6.25 * reach) * show;
      c.beginPath();
      c.moveTo(center + s * 7.52, belly - .77);
      c.quadraticCurveTo(handX - s * 1.55, belly - 1.35, handX, handY);
      c.lineWidth = 4.57 * thickness;
      c.stroke();
      c.strokeStyle = fur;
      c.lineWidth = 3.02 * thickness;
      c.stroke();
      c.strokeStyle = ink;
    }
    c.translate(handX, handY);
    c.scale(show, show);
    c.rotate(s * (.34 + 1.88 * reach - .31 * sway));
    oval(c, 0, 0, 2.32, 2.9, pad, .82);
    if (reach > .12) oval(c, 0, .54, 1.25 * reach, 1.4 * reach, mouse ? '#e76870' : '#8d422e', 0);
    arc(c, -.58, 2.61, -.75, 2.24, -.67, 1.84, .44);
    c.restore();
  }
  c.restore();
}
