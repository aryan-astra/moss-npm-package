const { PI, abs, sin, cos, max, min, sqrt } = Math;
const sides = [-1, 1];
const ink = '#281e31';
const orange = '#ffa038';
const ember = '#eb6423';
const coats = {
  puck: { down: '#354771', shade: '#243052', wing: '#304066', belly: '#fff6df', eye: '#54bfff' },
  waffle: { down: '#ffe06a', shade: '#ffb841', wing: '#ffcd48', belly: '#fff1bb', eye: '#e68b37' },
  skipper: { down: '#fffdf5', shade: '#eadfea', wing: '#fff9ef', belly: '#ffffff', eye: '#24ceda' },
};

function fill(c, color, width = .93) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.stroke();
  }
}

function oval(c, x, y, w, h, color, width = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * PI);
  fill(c, color, width);
}

function arc(c, x, y, a, b, u, v, color, width) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(a, b, u, v);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function foot(c, p, s, x, z, up, tuck, climb) {
  const step = p.travel * s * cos(p.stride);
  const lift = p.travel * max(0, -s * sin(p.stride));
  const reach = (4.5 + 1.85 * p.sprint) * step + 1.8 * p.sit;
  const hanging = p.drag * sin(8 * p.time + s);
  const hip = s * z * 4.6;
  const heel = hip + x * reach + 1.25 * hanging;
  const y = -2.7 - up - 4 * lift - 4.1 * tuck - 1.6 * climb +
    .24 * (z * reach - 4 * s * x) + .9 * hanging;
  c.beginPath();
  c.moveTo(hip - 1.45, -10 - up);
  c.lineTo(heel - 1.3, y + .2);
  c.lineTo(heel + 1.3, y + .2);
  c.lineTo(hip + 1.45, -10 - up);
  fill(c, ember, .8);
  // Keep the heel pinned while the web rolls from its outer toes to the sole.
  c.save();
  c.translate(heel, y);
  c.rotate(-.5 * step * x - .15 * s * z + .34 * hanging);
  c.translate(1.2 * x, 0);
  c.scale(1 + .08 * abs(x), .9 + .18 * lift + .25 * p.drag);
  const base = -1.2 * x;
  c.beginPath();
  c.moveTo(base - 1.55, -1.1);
  c.quadraticCurveTo(base, -2.1, base + 1.55, -1.1);
  c.bezierCurveTo(4.7, .26, 4.1, 2.85, 1.54, 1.91);
  c.quadraticCurveTo(0, 3.92, -1.6, 1.91);
  c.bezierCurveTo(-4.2, 2.85, -4.75, .1, base - 1.55, -1.1);
  fill(c, orange, .82);
  for (const i of sides) arc(c, i * 1.55, 1.9, i * 1.5, 1.6, i * 1.21, 1.1, '#b64b27', .49);
  c.restore();
}

// Sweep up first, unfold the primaries, then set the tip on the pointer.
// An arched leading edge keeps an overhead reach clear of the bird's face.
function wing(c, p, coat, s, x, z, flap, climb, gesture) {
  const penguin = coat === coats.puck;
  const side = s * z;
  const beat = flap * (penguin ? .31 : .55);
  const sweep = x * abs(x) * (penguin ? .61 : 1.16) -
    side * (.26 + (penguin ? .32 : .69) * p.travel + beat);
  const rest = (1 - p.sleep) * sweep + p.sleep * (.58 * side + x);
  const lift = max(p.stretch, climb * (.75 + .25 * s * sin(p.stride)));
  const angle = rest + (-s * 2.35 - rest) * lift;
  let ax = 8.95 * side + .35 * x, ay = -2.15 - 1.75 * s * x;
  let length = 9.7 * (1 - .2 * p.curl - .13 * p.sleep);
  let dx = -sin(angle) * length, dy = cos(angle) * length;
  let bow = 0, fan = 0;
  if (gesture) {
    const { dir, raise, hit, targetX, targetY } = gesture;
    const high = min(1, max(0, -targetY / 17));
    const wind = 2.18 + .25 * sin(12 * p.time + dir * .4);
    const wrist = angle + (-dir * wind - angle) * raise;
    const across = min(1, max(0, -dir * targetX / 15)) * hit;
    ax += (dir * (8.08 + 1.8 * high - 8.15 * across) - ax) * raise;
    ay += (1.39 - 4.27 * high - ay) * raise;
    dx = -sin(wrist) * (length + 1.37 * raise);
    dy = cos(wrist) * (length + 1.37 * raise);
    dx += (targetX - ax - dx) * hit;
    dy += (targetY - ay - dy) * hit;
    // Trace a low arc across the breast on a backhand, so the wing
    // doesn't retract through its own shoulder halfway to contact.
    dy += 31 * across * (1 - hit);
    fan = raise;
    length = sqrt(dx * dx + dy * dy);
    if (length < 4.5) {
      // Fold at the shoulder for taps inside the silhouette.
      ax += dx - dir * 4.5;
      dx = dir * 4.5;
      length = sqrt(dx * dx + dy * dy);
    }
    bow = hit * (1.25 * dir * dx + 5.5 * dir * dy * high) / length;
  }
  c.save();
  c.translate(ax, ay);
  c.rotate(Math.atan2(-dx, dy));
  c.scale(s, 1);
  const span = 3.32 + .69 * fan;
  const end = length - 1.57;
  const bend = bow * s;
  c.beginPath();
  c.moveTo(-3.12, .9);
  c.bezierCurveTo(-3.54, -4.86, 3.71, -4.01, 3.64, .94);
  if (penguin) {
    c.bezierCurveTo(3.86 + bend, length * .41, 2.93 + .24 * bend, length, 0, length);
    c.bezierCurveTo(-2.92 + .24 * bend, length, -3.51 + bend, length * .42, -3.12, .9);
  } else {
    c.bezierCurveTo(span + bend, .38 * length, span + .46 * bend, length + .71, 1.56, end);
    c.quadraticCurveTo(.94, length, 0, length);
    c.quadraticCurveTo(-1, length, -1.56, end);
    c.bezierCurveTo(-span + .46 * bend, length + .61, -span + bend, .42 * length, -3.12, .9);
  }
  fill(c, coat.wing);
  arc(c, -2.11 + .25 * bend, .17 * length, -2.25 + 1.08 * bend, .61 * length,
    -.31 + .62 * bend, .73 * length, coat.shade, 1.13);
  if (!penguin) {
    for (const i of sides) arc(c, i * 1.56, end, i * 1.55 + .15 * bend, end - .68,
      i * 1.23 + .38 * bend, end - 1.53, ink, .54);
  }
  arc(c, .05, -.8, 1.58, -.78, 1.91, .74, penguin ? '#586ea1' : '#fff5d3', .78);
  if (gesture?.lead) c.anchor?.('paw', 0, length, 0);
  c.restore();
}

function tail(c, coat, x, z, wag) {
  const penguin = coat === coats.puck;
  c.save();
  c.translate(-x * 6.5, 1 - 1.4 * z);
  c.rotate(x * (penguin ? -1.95 : -1.16) + .14 * wag);
  c.scale(1, penguin ? .66 : 1);
  c.beginPath();
  c.moveTo(-3.75, 0);
  c.quadraticCurveTo(-5, -8.75, -1.92, -6.95);
  c.quadraticCurveTo(.05, -11.15, 1.99, -6.88);
  c.bezierCurveTo(5.45, -8.9, 4.74, -.64, 2.4, 1.68);
  c.quadraticCurveTo(-1.74, 4.35, -3.75, 0);
  fill(c, coat.wing, .9);
  arc(c, -.96, -5.71, -.1, -2.4, 2.36, -3.6, coat.shade, .94);
  c.restore();
}

// The scarf ends trail the neck on turns, then settle on the back.
function scarf(c, p, x, color) {
  const flutter = .4 * sin(3.1 * p.time) + p.travel * sin(2 * p.stride - .66);
  c.save();
  c.translate(-6.74 * x, -4.4);
  c.rotate(1.12 * x + .14 * flutter + p.tilt * .6);
  c.beginPath();
  c.moveTo(-2.23, 0);
  c.quadraticCurveTo(-3.68, 5, -1.7 + flutter, 10);
  c.lineTo(.19 + flutter, 8.48);
  c.lineTo(2.28 + flutter, 10);
  c.quadraticCurveTo(1.52, 6, 2.11, 0);
  fill(c, color, .86);
  arc(c, -1.61 + flutter, 6.2, .33 + flutter, 5.98, 1.34 + flutter, 5.69, '#fff0a4', .92);
  c.restore();
}

function torso(c, p, coat, x, z, wag, ribbon) {
  const width = 9.42 + (coat === coats.puck ? .4 : 1.17) * abs(x);
  const back = max(0, min(1, -z * 3));
  if (ribbon && back < 1) scarf(c, p, x, ribbon);
  if (back < 1) tail(c, coat, x, z, wag);
  oval(c, 0, 0, width, 9.33, coat.shade, .95);
  oval(c, 0, -.92, width - .47, 7.98, coat.down);
  const chest = max(0, min(1, .48 + z * .67));
  if (chest > .01) oval(c, x * (width - 1.6 - 6.7 * chest), 1.1,
    chest * 7.26, 7.18 * sqrt(chest), coat.belly);
  if (back > 0) {
    c.save();
    c.globalAlpha = back;
    tail(c, coat, x, z, wag);
    if (ribbon) scarf(c, p, x, ribbon);
    c.restore();
  }
  if (ribbon) {
    oval(c, x * 1.15, -2.02, 8.79, 4.11, ribbon, .88);
    arc(c, -4.85, .22, -.2, 1.98, 4.86, .22, '#fff1b5', .52);
    if (z > 0) {
      c.save();
      c.translate(6.84 * x, .44);
      c.scale(sqrt(z), 1);
      oval(c, 0, 0, 1.76, 1.76, '#ffbb4f', .59);
      oval(c, -.32, -.33, .76, .78, '#fff5b6');
      c.restore();
    }
  }
}

function bill(c, p, x, z, penguin) {
  // At the horizon, slide the bill around the cheek until just the tip shows.
  const visible = min(1, 1 + z * 1.77);
  if (visible < .01) return;
  const quack = max(.9 * p.paw, p.purr, p.stretch, .64 * p.drag);
  c.save();
  c.translate(x * (11.64 - (1 - visible) * .6), 4.36 + z * .07 + p.gazeY);
  c.scale(visible * (1 - .08 * abs(x)), .88 * sqrt(visible));
  const span = penguin ? 2.1 : 3.72;
  oval(c, 0, .89 + quack * .57, span * .87, 1.32 + .89 * quack, quack > .2 ? '#682538' : ember, .73);
  if (quack > .2) oval(c, 0, 1.57 + quack, span * .49, .66 * quack, '#ff868a');
  c.beginPath();
  c.moveTo(-span, .17);
  c.bezierCurveTo(-span, -2.67, span, -2.67, span, .17);
  if (penguin) {
    c.quadraticCurveTo(x * 1.6, 3.41, -span, .17);
  } else {
    c.quadraticCurveTo(0, 1.71, -span, .17);
  }
  fill(c, orange, .76);
  if (penguin) oval(c, -.45, -.88, .65, .28, '#ffdf7b');
  else for (const s of sides) oval(c, s * 1.23 + x * .76, -.67, .37, .29, '#a04a23');
  c.restore();
}

function eyespot(c, p, coat, iris, yaw, s) {
  const angle = yaw - s * .565;
  const light = sin(angle);
  if (light <= .01) return;
  const joy = max(p.purr, p.stretch);
  const blink = max(p.blink, p.sleep, joy * 1.65, p.curl);
  const penguin = coat === coats.puck;
  const glint = iris ? '#fa859c' : '#fca188';
  c.save();
  c.translate((iris ? 10 : 10.34) * cos(angle) + .48 * p.gazeX * light,
    .28 + p.gazeY * .91 - .4 * light + (coat === coats.skipper ? .66 : 0));
  c.scale(sqrt(light), 1);
  oval(c, 1.16 * s, 3.39, iris ? 1.92 : 1.24, iris ? .8 : .53, glint);
  if (iris) {
    for (const i of sides) arc(c, 1.09 * s + .48 * i, 3.28, 1.01 * s + .48 * i, 3.42,
      .89 * s + .48 * i, 3.62, '#ffc8bd', .31);
  }
  if (blink > .8) {
    arc(c, -1.96, .39, 0, joy > .45 ? -2.58 : 2.12, 1.96, .39, ink, .94);
  } else if (p.dizzy > .35 && p.dizzy < 1.85) {
    arc(c, -1.37, -1.14, 0, 0, 1.37, 1.14, ink, .9);
    arc(c, -1.37, 1.14, 0, 0, 1.37, -1.14, ink, .9);
  } else {
    const surprise = 1 + .11 * max(0, p.paw - (p.attack ?? 0));
    c.scale(surprise, (1 - blink) * surprise);
    if (iris) {
      if (!penguin) {
        c.beginPath();
        c.moveTo(s * 1.62, -2.09);
        c.quadraticCurveTo(s * 3.09, -1.55, s * 3.91, -2.43);
        c.quadraticCurveTo(s * 3.69, -.7, s * 1.84, -.17);
        fill(c, ink, 0);
      }
      c.scale(2.65, 3.04);
      iris(c, p, coat.eye);
    } else {
      oval(c, 0, 0, 2.11, 2.52, ink);
      oval(c, .16, 1.13, 1.29, .82, penguin ? '#516999' : '#945049');
      oval(c, -.6, -.93, .74, .79, '#ffffff');
      oval(c, .79, .63, .36, .35, '#fff9ed');
    }
  }
  c.restore();
}

function goggles(c, p, yaw) {
  const z = sin(yaw);
  const lift = .27 * sin(2 * p.stride - .5) * p.travel + p.purr * .78;
  const belt = -4.58 - lift;
  arc(c, -10.1, belt, 0, belt - 4 * z, 10.1, belt, ink, 2.64);
  arc(c, -10.1, belt, 0, belt - 4 * z, 10.1, belt, '#994d30', 1.37);
  for (const s of sides) {
    const position = yaw - .58 * s;
    const visible = sin(position);
    if (visible <= -.25) continue;
    c.save();
    c.translate(9.29 * cos(position), belt - .98 - 1.09 * visible);
    c.scale(sqrt(min(1, .25 + visible)), .92);
    oval(c, 0, 0, 3.99, 3.94, '#f9b744', .84);
    oval(c, 0, .1, 3.05, 3.08, '#146070', .57);
    oval(c, -.2, -.46, 2.58, 2.35, '#2dc6bb');
    oval(c, .38, 1.83, 1.34, .54, '#5bedda');
    arc(c, -1.93, -.11, -1.96, -1.59, -.61, -2.06, '#e9ffed', .81);
    oval(c, 1.54, -.76, .38, .44, '#e9ffed');
    arc(c, .72, 1.29, 1.36, 1.04, 1.64, .42, '#89ffeb', .32);
    c.restore();
  }
}

function crest(c, p, x, sway) {
  const base = -1.6 * x;
  const tip = base - 2.22 * x - 1.45 * p.sprint * x + .8 * sway + .43 * sin(4 * p.time);
  const a = base - 3.26, b = base + 3.56;
  const top = u => -10.41 + .061 * u * u;
  c.beginPath();
  c.moveTo(a, top(a));
  c.bezierCurveTo(base - 3.69, -11.41, tip - 5.95, -15.76, tip - .53, -12.77);
  c.bezierCurveTo(tip - 1.61, -15.27, tip + .03, -14.68, tip + 1.82, -12.78);
  c.quadraticCurveTo(tip + 4.04, -13.69, b, top(b));
  c.lineWidth = 1.58;
  c.strokeStyle = ink;
  c.stroke();
  c.lineTo(base, -7.75);
  c.fillStyle = coats.waffle.down;
  c.fill();
  arc(c, tip - 1.79, -12.5, tip - .21, -11.65, base - .3, -10.14, '#ffba3e', .72);
}

function blossom(c, p, yaw) {
  const show = sin(yaw + .86);
  if (show < .01) return;
  c.save();
  c.translate(9.3 * cos(yaw + .86), -7.09);
  c.scale(sqrt(show), 1);
  c.rotate(.17 * sin(3 * p.time) - .6 * p.tilt);
  for (let i = 0; i < 5; ++i) {
    c.rotate(2 * PI / 5);
    oval(c, 0, -1.91, 1.44, 1.57, '#ff8996', .55);
  }
  oval(c, 0, 0, 1.51, 1.51, '#ffdf63', .62);
  oval(c, -.45, -.45, .39, .39, '#fff7dc');
  c.restore();
}

// Clamp the two cheeks to the head's horizon independently. The heart
// above the bill becomes a single white crescent in profile.
function mask(c, yaw) {
  const view = Math.atan2(cos(yaw), sin(yaw));
  const edge = a => sin(min(PI / 2, max(-PI / 2, a)));
  const left = 11.35 * edge(view - 1.31), right = 11.35 * edge(view + 1.31);
  const width = right - left;
  if (width < .08) return;
  const middle = 11.35 * edge(view);
  const h = min(1, width * .34);
  const low = 1.45 + 10.16 * sqrt(width / 22);
  const crown = 1.45 - 5.13 * h;
  c.save();
  c.globalAlpha = h;
  c.beginPath();
  c.moveTo(.87 * middle, crown);
  c.bezierCurveTo(.45 * middle + .34 * right, crown - 4.77 * h,
    .98 * right, crown - 1.34 * h, right, 1.45);
  c.bezierCurveTo(right, low, left, low, left, 1.45);
  c.bezierCurveTo(.98 * left, crown - 1.34 * h,
    .45 * middle + .34 * left, crown - 4.77 * h, .87 * middle, crown);
  fill(c, '#fff8ec', 0);
  c.restore();
}

function head(c, p, coat, iris, yaw, sway) {
  const x = cos(yaw), z = sin(yaw);
  const penguin = coat === coats.puck;
  c.anchor?.('head', 0, 0, 11.6);
  c.beginPath();
  c.moveTo(0, -10.41);
  c.bezierCurveTo(7.58, -10.41, 12.08, -5.42, 12.08, 1.18);
  c.bezierCurveTo(12.08, 6.89, 7.68, 10.37, 0, 10.37);
  c.bezierCurveTo(-7.68, 10.37, -12.08, 6.89, -12.08, 1.18);
  c.bezierCurveTo(-12.08, -5.42, -7.58, -10.41, 0, -10.41);
  fill(c, coat.down, .99);
  if (coat === coats.waffle) crest(c, p, x, sway);
  c.beginPath();
  c.moveTo(-11.41, 2.45);
  c.bezierCurveTo(-9, 9.87, 9, 9.87, 11.41, 2.45);
  c.bezierCurveTo(9.96, 12.17, -9.96, 12.17, -11.41, 2.45);
  fill(c, coat.shade, 0);
  if (penguin) {
    mask(c, yaw);
    oval(c, -2.38, -8.65, .65, .43, '#768fbd');
  }
  arc(c, -7.94, -6.24, -6.46, -7.83, -4.44, -8.15, penguin ? '#667caa' : '#fff6ca', .82);
  if (coat === coats.skipper) goggles(c, p, yaw);
  if (coat === coats.waffle && iris) blossom(c, p, yaw);
  for (const s of sides) eyespot(c, p, coat, iris, yaw, s);
  bill(c, p, x, z, penguin);
}

export function drawPond(c, p, eyes, pet) {
  const coat = coats[pet];
  const penguin = pet === 'puck', chick = pet === 'waffle';
  const { time, stride, travel, sprint, sleep, drag, stretch, curl, gazeX, gazeY } = p;
  const climb = p.climb ?? 0;
  const x = cos(p.facing), z = sin(p.facing);
  const sway = travel * sin(stride);
  const tuck = max(curl, sleep);
  const sit = p.sit * (1 - stretch) * (1 - tuck);
  const flap = (travel * sin(2 * stride - .89) + drag * sin(15 * time)) * (1 - tuck);
  const up = (p.lift ?? 0) * .86 + (p.action === 'dance' ? 1.65 * p.paw : 0);
  const bob = travel * (1 - cos(2 * stride)) * ((penguin ? .55 : chick ? .84 : .72) + .36 * sprint);
  const breath = (.31 + .17 * sleep) * sin((chick ? 3.5 : 2.71) * time);
  const press = p.purr * (1.1 - .64 * sin(time * 10));
  const roll = sway * z * (penguin ? .15 : .097);
  const ribbon = eyes && !chick ? (penguin ? '#3dbadb' : '#fe5e53') : null;
  const near = x < 0 ? 1 : -1;
  const show = p.action === 'wave' || p.action === 'dance';
  const point = (p.aimX ?? 0) ** 2 + (p.aimY ?? 0) ** 2 > .01;
  const lead = p.side || (point && p.aimX < 0 ? -1 : 1);
  const arm = abs(x) > .45 ? near : z < 0 ? -lead : lead;
  const phase = min(1, max(0, (p.paw - .48) * 2));
  const hit = show ? 0 : max(drag, point ? (p.attack ?? phase) : phase);
  const reach = max(p.paw, hit);
  const wind = show ? 0 : reach - hit;
  const aimX = point ? p.aimX : 22.3 * lead;
  const aimY = point ? p.aimY : 5.25 + 8 * gazeY;
  const lean = hit * aimX / 23 - .54 * wind * lead;
  const bodyX = roll * 9 + lean * 2.18;
  const bodyY = -14.22 - up - bob + breath + 1.88 * sit + 5.24 * tuck + .42 * press +
    hit * 1.23 - wind * (1 - travel);
  const twist = roll + x * .082 * sprint + lean * .16;
  const width = 1 + .08 * tuck, height = 1 - .08 * tuck;

  c.save();
  c.lineCap = c.lineJoin = 'round';
  foot(c, p, -near, x, z, up, tuck, climb);
  foot(c, p, near, x, z, up, tuck, climb);
  c.translate(bodyX, bodyY);
  c.rotate(twist);
  c.scale(width, height);

  const active = s => s === arm || !p.side ? reach : drag;
  const front = max(0, min(1, (.62 - abs(x)) / .16));
  if (front < 1 && active(-near) < .12) wing(c, p, coat, -near, x, z, flap, climb);
  torso(c, p, coat, x, z, sway, ribbon);
  if (front && active(-near) < .12) {
    c.save();
    c.globalAlpha = front;
    wing(c, p, coat, -near, x, z, flap, climb);
    c.restore();
  }
  if (active(near) < .12) wing(c, p, coat, near, x, z, flap, climb);

  c.save();
  const neck = (penguin ? 2 : 3.69) + 1.2 * sprint + 1.76 * sleep;
  const yaw = p.facing + .26 * (gazeY * x - gazeX * z) + .11 * x * sit - .22 * lean * z;
  const dodge = hit * min(1, max(0, -aimY / 17));
  c.translate(neck * x * (1 - .54 * dodge) + .71 * gazeX + .8 * lean - 4.53 * lead * dodge,
    -12.26 + breath + 5.47 * tuck - 1.45 * stretch * (1 - travel) + press +
    .42 * gazeY + .39 * travel * sin(2 * stride - 1) + .51 * hit + .022 * aimY * hit);
  c.rotate(p.tilt + .062 * sway + sleep * .38 + .15 * p.purr * sin(7 * time) + .11 * x * sprint);
  if (eyes) c.scale(1.048, 1.048);
  head(c, p, coat, eyes, yaw, sway);
  c.restore();

  // Invert the body transform for contact. A turn or waddle cannot pull
  // the wing off its target. The supporting wing fans out on a drag.
  for (const s of [-arm, arm]) {
    const raise = active(s);
    if (raise < .001) continue;
    c.save();
    c.globalAlpha = min(1, raise / .12);
    const primary = s === arm;
    const dir = primary ? lead : -lead;
    const u = (primary ? aimX : dir * (19 + 1.8 * drag * sin(15 * time))) - bodyX;
    const v = (primary ? aimY : 4 - 7 * drag * cos(15 * time)) - 18 - bodyY;
    wing(c, p, coat, s, x, z, flap, climb, {
      dir, lead: primary && !show, raise,
      hit: primary || !p.side ? hit : drag,
      targetX: (u * cos(twist) + v * sin(twist)) / width,
      targetY: (v * cos(twist) - u * sin(twist)) / height,
    });
    c.restore();
  }
  c.restore();
}
