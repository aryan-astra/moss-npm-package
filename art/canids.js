const { PI, abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const sides = [-1, 1];
const ink = '#2b1b27';
const milk = '#fff2d9';
const pip = { coat: '#df9b58', dark: '#82432f', shade: '#bf7541', eye: '#b66934' };
const ember = { coat: '#ed7937', dark: '#54312d', shade: '#c95129', eye: '#cb7036' };
const animePip = { coat: '#f7b263', dark: '#9a503e', shade: '#de8246', eye: '#f7973b' };
const animeEmber = { coat: '#ff8538', dark: '#523139', shade: '#dc502e', eye: '#ffb225' };

function fill(c, color, width = 0) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (width) {
    c.lineWidth = width;
    c.stroke();
  }
}

function oval(c, x, y, w, h, color, width) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * PI);
  fill(c, color, width);
}

// Draw along the wag axis. The white tip uses the same curves as the
// silhouette so it stays sewn to the fur as the tail bends and shortens.
function tail(c, p, fox, fur, hip, x, z, rest) {
  const wag = sin(p.time * (fox ? 3.3 : 8.1) + sin(p.stride) * .33);
  const beat = p.travel * sin(p.stride - .95);
  const swing = (1 - p.sleep) * (wag + .48 * beat);
  const sweep = 12.4 + 2 * p.sprint + swing * 1.8;
  const dx = -x * sweep + z * ((fox ? 3 : 6) * swing - 12 * rest - 2.5);
  const dy = (fox ? -8 : -11.6) + 4 * p.sprint + 2.36 * swing + 3.5 * rest + 4.8 * p.sleep;
  const len = hypot(dx, dy);
  const w = fox ? 5.3 : 2.7;
  c.save();
  c.translate(hip[0] - x * 2.5, hip[1] - .8);
  c.rotate(atan2(dy, dx));
  c.scale((5 + 13 * Math.tanh(len / 14)) / 16, 1);
  const tip = (fox ? 1.27 : 1.85) * dx / max(2, len);
  function brush() {
    c.bezierCurveTo(14, -w, 18, -w - tip, 16, -w + 1.9);
    c.quadraticCurveTo(15, w * .44, 10, w * .76);
  }
  function outline() {
    c.beginPath();
    c.moveTo(-1, -1.6);
    c.bezierCurveTo(1, -w * .83, 5, -w - 1, 10, -w);
    brush();
    c.bezierCurveTo(5, w * 1.2, 1, 2.5, -1, 1.6);
    c.quadraticCurveTo(-2.1, 0, -1, -1.6);
  }
  outline();
  fill(c, fur.coat);
  c.beginPath();
  c.moveTo(10, -w);
  brush();
  c.quadraticCurveTo(9.4, w * .45, 8.54, .8);
  c.lineTo(10.56, .55);
  c.quadraticCurveTo(9.35, -w * .49, 10, -w);
  fill(c, milk);
  outline();
  c.lineWidth = .96;
  c.stroke();
  c.restore();
}

function leg(c, fur, fox, fore, far, base, foot, wave, angle, leading) {
  const dx = foot[0] - base[0], dy = foot[1] - base[1];
  const length = hypot(dx, dy);
  const width = fore ? 2.38 : 3.05;
  const socks = fox ? fur.dark : far ? '#e7cab2' : milk;
  c.save();
  c.translate(...base);
  c.rotate(atan2(-dx, dy));
  if (!far && wave <= .1) oval(c, 0, 0, width, width, fur.coat);
  c.beginPath();
  c.moveTo(-width, 0);
  c.quadraticCurveTo(-width - .25, length * .48, -2.03, length);
  c.lineTo(2.03, length);
  c.quadraticCurveTo(width + .25, length * .48, width, 0);
  if (far || wave > .1) c.bezierCurveTo(width, -width * 1.4, -width, -width * 1.4, -width, 0);
  c.fillStyle = far ? fur.shade : fur.coat;
  c.fill();
  c.lineWidth = .88;
  c.stroke();
  c.beginPath();
  c.moveTo(-1.73, length);
  c.lineTo(-1.8, length * .58);
  c.quadraticCurveTo(.12, length * .75, 1.8, length * .58);
  c.lineTo(1.73, length);
  fill(c, socks);
  c.restore();
  c.save();
  c.translate(...foot);
  c.rotate(angle);
  if (leading) c.anchor?.('paw', 0, 0, 0);
  oval(c, 0, 0, 2.62, 2.07 + wave * .5, socks, .86);
  if (wave > .05) {
    c.globalAlpha = wave;
    oval(c, 0, .65, 1.15, .88, '#ed8992');
    for (const s of sides) oval(c, s * .97, -.86, .45, .56, '#ed8992');
  }
  c.restore();
}

function ear(c, p, s, fox, fur, x, z) {
  const flick = max(0, sin(p.time * 2 + s * 1.7)) ** 22;
  const lag = ((1 - p.sprint) * sin(2 * p.stride - .85) + p.sprint * sin(p.stride - .85)) * p.travel;
  c.save();
  if (fox) {
    c.translate(s * (3.4 + 2.18 * abs(z)) - x, -4.5);
    c.scale(s, .955);
    c.rotate(.07 + .14 * flick + p.sleep * .7 + p.purr * .23 - s * x * (.34 * p.sprint + .09 * lag));
    c.beginPath();
    c.moveTo(-4.55, -.38);
    c.quadraticCurveTo(-2.3, -5.5, 1.6, -10.42);
    c.bezierCurveTo(3.1, -12.2, 4.33, -11.1, 4.46, -.4);
    c.quadraticCurveTo(4.6, 3.2, -4.55, -.38);
    fill(c, fur.dark, .94);
    if (z > -.35) {
      c.globalAlpha = min(1, (z + .35) * 2.5);
      c.beginPath();
      c.moveTo(-2.65, -1);
      c.lineTo(2.08, -8.2);
      c.quadraticCurveTo(3.08, -5.2, 2.99, -.15);
      fill(c, '#f69b80');
      c.beginPath();
      c.moveTo(-2.5, -1.14);
      c.lineTo(.35, -5.27);
      c.lineTo(.79, -3.3);
      c.lineTo(2.17, -4.3);
      c.lineTo(3.12, 1.1);
      fill(c, milk);
    }
  } else {
    const wrap = sin(PI * min(1, max(0, s * x) / .52));
    c.translate(s * (5.44 + 2.45 * abs(z) + 1.76 * wrap) - 2.34 * x, -5.45);
    c.scale(s * (.97 - .12 * abs(z)), 1);
    c.rotate(-.18 - .17 * flick - .16 * p.purr - .32 * p.drag
      + .21 * lag + s * x * (.79 * p.sprint + .11 * lag) + .16 * p.sleep);
    c.beginPath();
    c.moveTo(-1.31, .5);
    c.bezierCurveTo(-1.31, -3.84, 3.31, -3.95, 4.19, 1);
    c.bezierCurveTo(5.81, 7.1, 4.6, 12.31, 1.2, 12.31);
    c.bezierCurveTo(-3.17, 12.18, -2.42, 8.23, -1.31, .5);
    fill(c, fur.dark, .94);
    c.beginPath();
    c.moveTo(.18, -.19);
    c.quadraticCurveTo(2.02, -4.37, 3.25, 1.69);
    c.quadraticCurveTo(1.68, -.71, .18, -.19);
    fill(c, fur.shade);
  }
  c.restore();
}

function eye(c, p, iris, fur, fox, s, yaw) {
  const angle = yaw - s * .46;
  const depth = sin(angle);
  if (depth <= .01) return;
  const height = max(0, 1 - max(p.blink, p.sleep * 1.96, p.purr * 3, p.stretch * 1.55));
  c.save();
  c.translate(8.21 * cos(angle) + .34 * p.gazeX, -.19 - depth * .46 + .55 * p.gazeY);
  c.scale(sqrt(depth), 1);
  if (iris) oval(c, s * .82, 2.87, 1.49, .73, '#fa8690');
  if (!fox) oval(c, -.18 * s, -3.28 + p.purr * .6, 1.06, .55, milk);
  if (p.dizzy > .35 && p.dizzy < 1.85) {
    c.beginPath();
    c.moveTo(-1.25, -1.25);
    c.lineTo(1.25, 1.25);
    c.moveTo(1.25, -1.25);
    c.lineTo(-1.25, 1.25);
    c.lineWidth = .96;
    c.stroke();
  } else if (height < .25) {
    c.beginPath();
    c.moveTo(-1.8, .34);
    c.quadraticCurveTo(0, p.purr ? -2.2 : 1.87, 1.8, .34);
    c.lineWidth = .94;
    c.stroke();
  } else if (iris) {
    if (fox) {
      c.beginPath();
      c.moveTo(0, -2.1 * height);
      c.quadraticCurveTo(2 * s, -1.07 * height, 3 * s, -2.25 * height);
      c.quadraticCurveTo(2.36 * s, -.15, 1.17 * s, .17);
      fill(c, ink);
    }
    c.scale(2.08, 2.33 * height);
    iris(c, p, fur.eye);
  } else {
    c.scale(1, height);
    oval(c, 0, 0, 1.58, 1.81, ink);
    oval(c, -.47, -.58, .55, .55, '#fff');
  }
  c.restore();
}

function muzzle(c, p, fox, x, z) {
  if (z < -.51) return;
  const show = min(1, 2 * (z + .51));
  const pant = max(p.purr, .8 * p.paw, p.travel * (.82 + .18 * sin(12 * p.time))) * (1 - p.sleep);
  c.save();
  c.translate(x * (7.15 + 1.21 * x * x), 3.85 + .86 * p.gazeY);
  c.scale(show * (1 - .33 * x * x), show);
  const w = fox ? 4.05 : 5.04;
  const rim = .89 * max(0, 2.12 * x * x - 1.12);
  oval(c, 0, 0, w, 3.13, milk, rim);
  oval(c, -.93 * x, -.22 * rim, w, 3.13, milk);
  c.translate(x * 1.6, 0);
  if (pant > .05 && !fox) {
    c.save();
    c.translate(0, .64);
    c.rotate(.12 * sin(12 * p.time) - .2 * x);
    c.scale(1, pant);
    c.beginPath();
    c.moveTo(-1.23, 0);
    c.bezierCurveTo(-1.6, 4.13, 1.6, 4.13, 1.23, 0);
    fill(c, '#ff7c8d', .63);
    c.restore();
  }
  c.beginPath();
  c.moveTo(0, -.62);
  c.lineTo(0, .49);
  c.moveTo(-1.88, .63);
  c.quadraticCurveTo(-.96, 1.68, 0, .49);
  c.quadraticCurveTo(.96, 1.68, 1.88, .63);
  c.lineWidth = .63;
  c.stroke();
  c.beginPath();
  c.moveTo(-1.54, -1.14);
  c.bezierCurveTo(-1.95, -2.93, 1.95, -2.93, 1.54, -1.14);
  c.quadraticCurveTo(0, 1.24, -1.54, -1.14);
  fill(c, ink);
  oval(c, -.43, -1.76, .51, .28, '#fff');
  c.restore();
}

function face(c, p, fox, fur, iris, head, yaw, nod) {
  const x = cos(yaw), z = sin(yaw);
  c.save();
  c.translate(...head);
  c.rotate(nod);
  if (iris) c.scale(1.07, 1.07);
  c.anchor?.('head', 0, 0, 9.8);
  for (const s of sides) if (fox || s * x > .22) ear(c, p, s, fox, fur, x, z);
  c.beginPath();
  c.moveTo(-9.32, .04);
  c.bezierCurveTo(-9.1, -12.68, 9.1, -12.68, 9.32, .04);
  if (fox) {
    c.lineTo(11.37, -.68);
    c.quadraticCurveTo(11.47, 1.56, 9.53, 2.86);
    c.lineTo(10.75, 3.12);
    c.bezierCurveTo(7.46, 10.66, -7.46, 10.66, -10.75, 3.12);
    c.lineTo(-9.53, 2.86);
    c.quadraticCurveTo(-11.47, 1.56, -11.37, -.68);
  } else {
    c.bezierCurveTo(9.77, 11.6, -9.77, 11.6, -9.32, .04);
  }
  fill(c, fur.coat, .97);

  // The cheek mask and forehead mark follow the front hemisphere.
  if (z > -.48) {
    c.save();
    c.globalAlpha = min(1, (z + .48) * 2.42);
    if (fox) {
      c.beginPath();
      c.moveTo(-9.99, 3.45);
      c.lineTo(-8.38, 3.14);
      c.lineTo(-10.38, 1.13);
      c.quadraticCurveTo(-6.51, 1.75, x * 7, 3.93);
      c.quadraticCurveTo(6.51, 1.75, 10.38, 1.13);
      c.lineTo(8.38, 3.14);
      c.lineTo(9.99, 3.45);
      c.bezierCurveTo(6.3, 9.92, -6.3, 9.92, -9.99, 3.45);
      fill(c, milk);
    }
    if (z > .19) {
      c.translate(x * 5.68, -5.49);
      c.scale((z - .19) / .81, 1);
      c.beginPath();
      c.moveTo(0, -2.58);
      c.lineTo(fox ? 1.53 : 1.03, 0);
      c.lineTo(0, fox ? 2.42 : 4.2);
      c.lineTo(fox ? -1.53 : -1.03, 0);
      fill(c, milk);
    }
    c.restore();
  }
  muzzle(c, p, fox, x, z);
  for (const s of sides) eye(c, p, iris, fur, fox, s, yaw);
  if (!fox) for (const s of sides) {
    if (s * x <= .22) ear(c, p, s, false, fur, x, z);
  }
  c.restore();
}

function collar(c, p, fox, iris, neck, x, z, sway) {
  if (fox && !iris) return;
  c.save();
  c.translate(...neck);
  c.rotate(.14 * x - .06 * sway);
  const fabric = fox ? '#22b8ab' : iris ? '#c53f5b' : '#a82b36';
  oval(c, 0, 0, 6.46, 2.53, fabric, .81);
  if (z > -.35) {
    c.translate(4.7 * x, 2.36);
    c.rotate(.24 * sway + .12 * x);
    c.scale(min(1, 2.9 * (z + .35)), 1);
    if (fox) {
      c.beginPath();
      c.moveTo(-3.91, -.83);
      c.lineTo(-.4, 3.65);
      c.lineTo(3.91, -.83);
      fill(c, fabric, .71);
      oval(c, 0, .45, .77, .77, '#ffe78a');
    } else if (iris) {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * PI / 5, r = i % 2 ? 1.27 : 2.39;
        if (!i) c.moveTo(0, -r);
        else c.lineTo(r * sin(a), -r * cos(a));
      }
      fill(c, '#ffcf45', .69);
      oval(c, -.43, -.31, .59, .43, '#fff7bb');
    } else {
      oval(c, 0, 0, 1.9, 1.9, '#ffbc35', .74);
      oval(c, -.55, -.65, .64, .49, '#fff7bb');
    }
  }
  c.restore();
}

export function drawCanid(c, p, eyes, pet) {
  const fox = pet === 'ember';
  const fur = fox ? (eyes ? animeEmber : ember) : (eyes ? animePip : pip);
  const { time, stride, travel, sprint, sleep, curl, drag, paw, lift = 0, climb = 0 } = p;
  const x = cos(p.facing), z = sin(p.facing);
  const gather = max(curl, sleep);
  const bow = p.stretch * (1 - gather);
  const sit = p.sit * (1 - gather) * (1 - bow);
  const run = travel * (1 - gather);
  const swing = run * sin(stride), bound = sprint * swing;
  const push = run * max(0, -sin(stride * 2)) * .8 + max(0, bound) * (fox ? 3.2 : 2.5);
  const bounce = push + (p.side ? 0 : 1.73 * paw) + .76 * lift;
  const breath = sin(time * (fox ? 2.41 : 2.8)) * .35;
  const spine = 1 + .14 * bound - .62 * sit - .71 * curl - .23 * sleep;
  const project = (along, across, up) => [
    along * x - across * z,
    .21 * (along * z + across * x) - up - bounce,
  ];
  const hip = project(-5.58 * spine, 0, 11.61 + 1.36 * sprint * cos(stride)
    - 4.44 * sit - 5.35 * gather + 1.73 * bow);
  const chest = project(4.15 * spine, .45 * swing, 12.52 + breath
    - 5.13 * gather - 3.93 * bow + 1.27 * sit - 1.07 * bound);
  const head = project(8.63 * spine + 1.4 * bow, .76 * swing, 23.73 + breath
    - 1.85 * sprint - 13.9 * gather - 8 * bow + .94 * sit + .58 * paw + .25 * climb);
  // Cushion the top of a leap so the fox's raised ears can still tumble freely.
  if (fox && head[1] < -25) head[1] = -25 - 1.22 * Math.tanh((-head[1] - 25) / 1.22);
  const yaw = p.facing + .25 * (p.gazeY * x - p.gazeX * z) + .54 * sit * x;
  const nod = p.tilt + .08 * swing + x * (.06 * sprint + .19 * bow + .15 * drag) + .21 * sleep;

  function paws(far) {
    for (const fore of [false, true]) {
      for (const s of sides) {
        const wave = fore && (p.side === 0 || s === -p.side) ? paw : 0;
        const near = (fore ? z : -z) * .68 + s * x;
        if ((near < 0 && wave < .05) !== far) continue;
        // The rear pair catches up during a bound, then reaches past
        // the front pair on the next compression.
        const phase = stride + (s < 0 ? PI - sprint * 2.75 : 0)
          + (fore ? PI * (.92 - .19 * sprint) : 0);
        const reach = cos(phase) * run * (4.35 + sprint * (fox ? 3.44 : 2.51));
        const liftFoot = max(0, -sin(phase)) * run * (3.22 + 1.74 * sprint);
        const spread = s * (3.39 + wave * 6.73 + drag * 1.8 + sit * (fore ? .23 : 2.92));
        const advance = (fore ? 5.1 : -5.45) * spine + reach + (fore ? 5.7 * bow : 0)
          + (fore ? 1 : -1) * (3.42 * drag + 2.28 * lift);
        const foot = project(advance + wave * 5.4, spread,
          2.46 + liftFoot + 12.62 * wave + 4.18 * curl + 1.26 * lift + (fore ? climb * 4 : 0));
        const base = fore ? chest : hip;
        const root = [base[0] - 3 * s * z, base[1] + 2.91 + s * x * .72];
        const pitch = -.08 * x * reach - .37 * wave * s + .14 * drag * s;
        const leading = fore && s === (p.side ? -p.side : 1);
        leg(c, fur, fox, fore, far, root, foot, wave, pitch, leading);
      }
    }
  }

  c.save();
  c.strokeStyle = ink;
  c.lineCap = c.lineJoin = 'round';
  c.scale(1 - .22 * curl, 1 - .22 * curl);
  if (z >= -.48) tail(c, p, fox, fur, hip, x, z, sit + gather);
  paws(true);
  c.save();
  const dx = chest[0] - hip[0], dy = chest[1] - hip[1];
  c.translate(hip[0] + .5 * dx, hip[1] + .5 * dy);
  c.rotate(atan2(dy, dx));
  oval(c, 0, 0, 6.84 + .53 * hypot(dx, dy), 6.86 + .6 * sit, fur.coat, .95);
  c.restore();
  if (z > -.5) {
    c.save();
    c.translate(chest[0] + 2.36 * x, chest[1]);
    c.scale(min(1, 2 * (z + .5)), 1);
    c.beginPath();
    c.moveTo(-4.88, -2.67);
    c.quadraticCurveTo(-4.91, 3.71, -.7 * x, 5.68);
    c.quadraticCurveTo(4.91, 3.71, 4.88, -2.67);
    fill(c, milk);
    c.restore();
  }
  paws(false);
  const neck = [chest[0] + .53 * (head[0] - chest[0]), chest[1] - 1.2 - sit];
  collar(c, p, fox, eyes, neck, x, z, swing);
  face(c, p, fox, fur, eyes, head, yaw, nod);
  if (z < -.48) tail(c, p, fox, fur, hip, x, z, sit + gather);
  c.restore();
}
