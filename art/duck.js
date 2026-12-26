const { PI, sin, cos, abs, max, min } = Math;
const ink = "#161520";
const white = "#fff";
const orange = "#ffa019";
const blue = "#3274f5";
const sides = [-1, 1];

function paint(c, color, width = .94) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (width) {
    c.lineWidth = width;
    c.stroke();
  }
}

function round(c, x, y, w, h, color, width = .94) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * PI);
  paint(c, color, width);
}

function feet(c, p, x, z, bob) {
  // Each web swings ahead of its ankle, then the toes flatten at contact.
  for (const s of sides) {
    const step = s * cos(p.stride) * p.travel;
    const lift = max(0, -s * sin(p.stride)) * p.travel;
    const reach = step * (4.8 + 1.7 * p.sprint);
    const hip = s * 3.5 * z;
    const heel = hip + x * reach;
    const y = -2.8 - lift * 3.7 + .22 * (z * reach - 3 * s * x);
    c.beginPath();
    c.moveTo(hip - 1.4, -11 - bob);
    c.lineTo(heel - 1.3, y + 1);
    c.lineTo(heel + 1.3, y + 1);
    c.lineTo(hip + 1.4, -11 - bob);
    paint(c, orange, .83);
    c.save();
    c.translate(heel, y);
    c.rotate(-x * step * .52 - s * z * .18);
    c.translate(1.45 * x, 0);
    c.beginPath();
    c.moveTo(-1.4 * x - 1.3, -.35);
    c.quadraticCurveTo(-4.8, 2.8, -1.5, 1.84);
    c.quadraticCurveTo(0, 3.42, 1.4, 1.85);
    c.quadraticCurveTo(5, 2.8, 1.4 - 1.4 * x, -.35);
    paint(c, orange, .81);
    c.restore();
  }
}

// The tip of the wing is the pivot for the little toy sword.
function wing(c, p, x, z, s, aim) {
  const flap = sin(p.stride * 2 - .8) * p.travel;
  const hand = z < 0 ? -s : s;
  const lead = hand === (p.side || 1);
  const draw = lead && p.side ? p.paw * (1 - p.drag) : 0;
  const open = max(p.drag, p.side ? 0 : p.paw);
  const lift = max(draw, open);
  const sweep = x * (1.08 + .33 * flap + .23 * p.sprint) - z * s * (.42 + .68 * p.travel + .51 * flap);
  const shoulder = 6.55 * z * s + 1.4 * x;
  const raised = sweep + (-s * 2.15 - sweep) * p.stretch;
  const angle = raised + (-hand * (draw ? 1.82 : 2.15 - 1.26 * p.drag) - raised) * lift;
  const hit = aim ? min(lift, max(p.drag, p.attack || 0)) : 0;
  // The bare wings have less reach than the sword. Bring both shoulders
  // forward together so the far wing doesn't stretch across the whole bird.
  const grip = hit && open > .01 ? hit : 0;
  const reach = grip ? min(1, 14 / Math.hypot(...aim)) : 1;
  const dx = aim ? aim[0] * reach : 0, dy = aim ? aim[1] * reach : 0;
  const sx = shoulder + (hand * 8.4 - shoulder) * lift + grip * (.32 * dx - hand * 4);
  const sy = (-3 - 1.8 * s * x) * (1 - lift) + grip * dy * .32 - 2.3 * p.drag;
  const tx = dx - sx, ty = dy - sy;
  let wx = -8.6 * sin(angle), wy = 8.6 * cos(angle);
  c.save();
  c.translate(sx, sy);
  if (draw > .01) {
    // Rotate the sword about its guard so the tip meets the pointer
    // even on a cross-body swing.
    const swing = 1.49 - 1.19 * draw;
    let tipX = wx + hand * 15.6 * draw * sin(swing);
    let tipY = wy - 15.6 * draw * cos(swing);
    tipX += (tx - tipX) * hit;
    tipY += (ty - tipY) * hit;
    wx += (.42 * tx + 3.6 * hand - wx) * hit;
    wy += (.42 * ty + 3.5 - wy) * hit;
    c.save();
    c.translate(wx, wy);
    c.scale(hand, 1);
    c.rotate(Math.atan2(hand * (tipX - wx), wy - tipY));
    c.scale(1, Math.hypot(tipX - wx, tipY - wy) / 15.6);
    c.anchor?.('paw', 0, -15.6, 0);
    c.beginPath();
    c.moveTo(-1.8, -2);
    c.lineTo(-1.8, -11);
    c.quadraticCurveTo(-1.6, -17, -.25, -15.8);
    c.quadraticCurveTo(2, -14, 1.8, -2);
    paint(c, "#d6e3ff");
    c.fillStyle = white;
    c.fillRect(-1.3, -12, 1.5, 9);
    c.beginPath();
    c.rect(-1, -2, 2, 5.6);
    paint(c, "#97533b");
    c.beginPath();
    c.roundRect(-3, -3.6, 6, 2.1, .65);
    paint(c, "#ffcc42", .8);
    c.restore();
  } else {
    wx += (tx + hand * 3.3 - wx) * hit;
    wy += (ty + hand * dx * .23 - wy) * hit;
    if (lead) c.anchor?.('paw', wx, wy, 0);
  }
  c.rotate(Math.atan2(-wx, wy));
  c.scale(1, Math.hypot(wx, wy) / 8.6);
  c.beginPath();
  c.moveTo(-3.1, .1);
  c.bezierCurveTo(-3.1, -4.3, 3.3, -4.1, 3.45, .1);
  c.quadraticCurveTo(3.8, 2.6, 3.45, 6.9);
  c.quadraticCurveTo(3.25, 10, 1.4, 8.8);
  c.quadraticCurveTo(.1, 11, -1.2, 9);
  c.quadraticCurveTo(-3.35, 10, -3.25, 6.25);
  paint(c, white);
  c.beginPath();
  c.moveTo(-1.18, 9);
  c.lineTo(-1.35, 7.45);
  c.lineWidth = .58;
  c.stroke();
  c.restore();
}

function body(c, x, z, wag) {
  c.save();
  c.scale(x < 0 ? -1 : 1, 1);
  const tail = abs(x);
  const w = 8.8 + tail * 1.65;
  const tip = -5 - 10 * tail;
  c.beginPath();
  c.moveTo(0, 8);
  c.bezierCurveTo(-6, 8, -w, 3.4, -w, .2);
  c.quadraticCurveTo(-w - 3 * tail, -4, tip - 1.2, -5 - tail * 4 + wag);
  c.quadraticCurveTo(tip - 2, -7 - tail * 5 + wag, tip, -6 - tail * 5 + wag);
  c.quadraticCurveTo(tip - .6, -9 - tail * 6 + wag, tip + 2, -6.6 - tail * 5 + wag);
  c.quadraticCurveTo(tip + 2, -9 - tail * 5 + wag, tip + 4, -6 - tail * 4 + wag);
  c.lineTo(-6, -6.5);
  c.bezierCurveTo(6, -11, w, -6, w, .2);
  c.bezierCurveTo(w, 5, 6, 8, 0, 8);
  paint(c, white);
  c.clip();
  c.beginPath();
  c.moveTo(-11, 1.5);
  c.quadraticCurveTo(0, 8.65, 11, 2);
  c.lineTo(11, 9);
  c.lineTo(-11, 9);
  paint(c, "#222c531f", 0);
  c.restore();

  if (z < -.35) round(c, -x * 6, 2, -4.35 * z, -3.65 * z, white);
  round(c, 3.25 * x, -5.1, 6.64, 3.41, blue);
  c.save();
  c.translate(x * (z < 0 ? -.3 : 6.9), -3.9);
  c.scale(1 - .32 * tail, 1);
  c.beginPath();
  if (z < 0) {
    c.moveTo(0, -1.6);
    c.quadraticCurveTo(-3.3, .4, -3.55, 4);
    c.quadraticCurveTo(-2.9, 6.7, .06, 2.4);
    c.quadraticCurveTo(3.3, 7.7, 3.53, 4.4);
    c.quadraticCurveTo(3.21, 1.7, 0, -1.6);
  } else {
    c.moveTo(-4.15, 0);
    c.lineTo(0, 7.65);
    c.lineTo(4.15, 0);
  }
  paint(c, blue);
  c.restore();
}

function shades(c, p, turn, z, iris) {
  const show = min(1, max(0, 1 + z * 2.35));
  const glance = max(0, sin(.87 * p.time - 1)) ** 18 * (1 - p.travel);
  const peek = glance * (1 - p.sleep) * show;
  // In Anime the aviators ride on the forehead, sliding down for naps.
  const lower = iris ? (-6.38 + .55 * glance) * (1 - p.sleep) * show : 3.8 * peek + .61 * p.blink;
  const bridge = turn * 7 * show + 7.98 * (1 - show);
  c.lineWidth = 1.11;
  c.beginPath();
  c.moveTo(-8 + 14.8 * max(0, -z) ** 1.8, -1.45);
  c.quadraticCurveTo(bridge - 4.6 * show, .8 + lower, bridge, .24 + lower);
  if (z < -.87) {
    c.moveTo(-8, -.38);
    c.lineTo(-8 + 12 * (-z - .87), .07);
  }
  c.stroke();
  for (const s of sides) {
    const span = (7.65 - (s > 0 ? 7.65 * turn : turn - 1.85 * sin(PI * turn))) * show;
    if (span < .9) continue;
    c.save();
    c.translate(bridge, .43);
    c.scale(s * span / 7.65, 1);
    if (iris) {
      if (p.sleep < .72) {
        c.save();
        const blush = min(1, max(0, 1.45 - s * turn * 5));
        if (blush) round(c, 5.75, 2.1, 1.28 * blush, .68, "#ff9fab", 0);
        c.translate(3.46, -.5);
        if (p.purr > .1 || p.blink > .68 || p.sleep > .38) {
          c.beginPath();
          c.moveTo(-1.7, .25);
          c.quadraticCurveTo(0, -2, 1.7, .25);
          c.stroke();
        } else {
          c.scale(1.94, 2.04 * (1 - p.blink));
          iris(c, p, '#3ecbff');
        }
        c.restore();
      }
    } else if (span > 2.1) {
      c.beginPath();
      c.moveTo(1.8, -3.05 - peek);
      c.quadraticCurveTo(3, -4.22 - peek, 4.35, -3.56 - peek);
      c.lineWidth = .86;
      c.stroke();
      if (peek > .26) {
        round(c, 3.15, -1.6, 1.42, 1.64 - 1.45 * p.blink, ink, 0);
        if (p.blink < .35) round(c, 2.7, -2.25, .48, .48, white, 0);
      }
    }
    c.translate(0, lower);
    c.beginPath();
    c.moveTo(-.1, .15);
    c.quadraticCurveTo(1.6, -1.64, 7.7, -1.68);
    c.bezierCurveTo(7.8, 4.1, .45, 5.7, -.1, .15);
    let lens = ink;
    if (iris) {
      lens = c.createLinearGradient(0, -1, .5, 4);
      lens.addColorStop(0, '#241845');
      lens.addColorStop(.65, '#5642b2');
      lens.addColorStop(1, '#52dfff');
    }
    paint(c, lens, .9);
    c.strokeStyle = white;
    c.lineWidth = .71;
    c.beginPath();
    c.moveTo(2.4, 1.8);
    c.lineTo(3.79, -.24);
    c.stroke();
    c.lineWidth = .42;
    c.beginPath();
    c.moveTo(4.55, .71);
    c.lineTo(5.2, -.29);
    c.stroke();
    c.restore();
  }
}

function head(c, p, x, z, sway, iris) {
  const back = z < -.5;
  const tuft = () => {
    c.save();
    c.translate(-x, -6.6 + (back ? 2 : 0));
    c.rotate(-.29 * x + sway);
    c.beginPath();
    c.moveTo(-2.25, 1);
    c.quadraticCurveTo(-6, -6, -2, -3.2);
    c.quadraticCurveTo(1.25, -8.55, 1.16, -3.56);
    c.quadraticCurveTo(5.95, -7.67, 2.27, .7);
    paint(c, white);
    c.restore();
  };
  const bill = () => {
    const lip = 1.45 + z * 2.2 + p.gazeY;
    round(c, x * 8.1, lip + 1.65 + 1.38 * p.paw, 3.75, 2.24, "#dc6c0e");
    round(c, x * 8.1, lip + .44, 4.55, 2.84, orange);
  };
  if (!back) tuft();
  if (z < -.22) bill();
  round(c, 0, 0, 8.35, 8.14, white);
  if (back) tuft();
  if (z >= -.22) bill();
  c.scale(x < 0 ? -1 : 1, 1);
  c.translate(0, p.gazeY);
  shades(c, p, abs(x), z, iris);
}

export function drawDuck(c, p, iris) {
  const { time, stride, travel, sprint, gazeX, gazeY, sleep, facing, paw } = p;
  const x = cos(facing), z = sin(facing);
  const sway = sin(stride) * travel;
  const bob = (1 - cos(stride * 2)) * travel * (.8 + .52 * sprint);
  const breath = sin(time * 2.8) * .35;
  const bodyX = sway * z * 1.25, bodyY = -15.3 - bob + breath + 6.05 * sleep + 2.4 * p.drag;
  const lean = .11 * sway * z + .05 * x * sprint + .14 * p.drag * x;
  // Convert the cursor from the shared spin centre to the bobbing body.
  const dx = p.aimX - bodyX, dy = p.aimY - 18 - bodyY;
  const aimed = p.aimX || p.aimY || (p.attack && p.aimX === 0 && p.aimY === 0);
  const aim = aimed ? [dx * cos(lean) + dy * sin(lean), dy * cos(lean) - dx * sin(lean)] : null;
  const active = s => p.drag > .01 || (paw > .01 && (!p.side || s === (z < 0 ? -p.side : p.side)));

  c.save();
  c.strokeStyle = ink;
  c.lineCap = "round";
  c.lineJoin = "round";
  feet(c, p, x, z, bob);
  c.translate(bodyX, bodyY);
  c.rotate(lean);
  for (const s of sides) {
    if (s * x > .42 && !active(s)) wing(c, p, x, z, s, aim);
  }
  body(c, x, z, sway * .82);
  for (const s of sides) {
    if (s * x <= .42 && !active(s)) wing(c, p, x, z, s, aim);
  }

  c.save();
  const yaw = facing + .24 * (gazeY * x - gazeX * z);
  c.translate((4.2 + sprint + 2.15 * sleep) * x + gazeX * .76, -10.8 + breath + 5.45 * sleep - p.stretch + .49 * gazeY);
  c.rotate(p.tilt + .12 * x * sprint + .52 * x * sleep + .07 * sway);
  c.anchor?.('head', 0, 0, 8.3);
  if (iris) c.scale(1.09, 1.09);
  head(c, p, cos(yaw), sin(yaw), .17 * sway - .29 * sprint * x, iris);
  c.restore();
  for (const s of sides) {
    if (active(s)) wing(c, p, x, z, s, aim);
  }
  c.restore();
}
