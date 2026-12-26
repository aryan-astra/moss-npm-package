const { PI, abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;
const sides = [-1, 1];
const unit = n => max(0, min(1, n));
const mix = (a, b, t) => a + (b - a) * t;

// Ayush's plumage, including the deep honey outline, stays gold in both styles.
const ayush = {
  ink: '#904711', crown: '#ffeb36', wing: '#ffd11c', tips: '#f4a917',
  belly: '#ffe13a', shine: '#fff791', blush: '#ffad27', iris: '#f79f22',
};
const lark = {
  ink: '#18243c', crown: '#73c9df', wing: '#438db9', tips: '#326798',
  belly: '#fff1d3', shine: '#c3eff3', blush: '#f59191', iris: '#8083ff',
};
const sky = { ...lark, crown: '#79dafe', wing: '#519fef', tips: '#466ac9', belly: '#fff6e4' };

function paint(c, color, width = .94) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (width) {
    c.lineWidth = width;
    c.stroke();
  }
}

function oval(c, x, y, rx, ry, color, width = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
  paint(c, color, width);
}

// Follow the ellipse from one cheek to the other. Moving the seam around
// the rim lets the bib disappear in profile without a clipping mask.
function bib(c, colors, x, z, rx, ry, arc) {
  const half = arc * unit((z + .46) / 1.31);
  if (half < .01) return;
  const mid = Math.sign(x) * (arc - half);
  const start = PI / 2 - mid - half;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, start, start + 2 * half);
  c.quadraticCurveTo(rx * sin(mid) * .68, ry * (cos(arc) - .14), rx * cos(start), ry * sin(start));
  paint(c, colors.belly, 0);
}

// The feet push off together. Fold them backwards under the belly on takeoff.
function feet(c, x, z, step, lift, tuck) {
  for (const s of sides) {
    const hip = 3.9 * s * z;
    const reach = step - 4 * tuck;
    const toe = hip + x * reach;
    const y = -2.25 - lift - 6.65 * tuck + .25 * (z * step - 2.6 * x * s);
    c.beginPath();
    c.moveTo(hip - .89, -10 - lift);
    c.lineTo(toe - .95, y + .35);
    c.lineTo(toe + .95, y + .35);
    c.lineTo(hip + .89, -10 - lift);
    paint(c, '#ffb422', .78);
    c.save();
    c.translate(toe, y);
    c.rotate(.14 * s * z + x * (.6 * tuck - .1 * step));
    c.beginPath();
    c.moveTo(-.86, -.4);
    c.quadraticCurveTo(-3.4 + x, 2.3, -1.15 + x, 1.6);
    c.quadraticCurveTo(x, 3.25, 1.15 + x, 1.6);
    c.quadraticCurveTo(3.4 + x, 2.3, .86, -.4);
    paint(c, '#ffb422', .78);
    c.restore();
  }
}

function tail(c, colors, x, z, rise, flight) {
  // At profile the base sits flush with the flank. It follows the back
  // around the turn while the ends of the feathers keep their full reach.
  const base = -x * (4 + 6.62 * x * x);
  const root = 1.03 + 1.97 * abs(z);
  for (const s of [-1, 1, 0]) {
    const length = (colors === ayush ? 13 : 16) + 3 * flight - abs(s) * 3;
    const across = s * (4 + 1.5 * flight);
    const dx = across * z - x * (length + 4) - base;
    const dy = rise - z * 7 - x * s * 2.5 - 2 * abs(s);
    c.save();
    c.translate(base, 1);
    c.rotate(atan2(dy, dx));
    const reach = hypot(dx, dy);
    c.beginPath();
    c.moveTo(0, -3.5);
    c.bezierCurveTo(reach, -3.3, reach + 3, -1.15, reach, 1.05);
    c.quadraticCurveTo(reach * .65, 3.7, 0, 3.5);
    c.bezierCurveTo(-root, 3.5, -root, -3.5, 0, -3.5);
    paint(c, s ? colors.wing : colors.tips);
    if (!s && colors !== ayush) oval(c, reach * .72, 0, reach * .16, .66, colors.wing);
    c.restore();
  }
}

// A rounded shoulder, then three separate primaries. The wrist leads the tip
// on each downstroke and the trailing edge fans out as the wing opens.
function wing(c, colors, p, s, x, z, hop, flight, beat, reach, contact) {
  const open = max(p.stretch, p.drag, reach);
  const spread = max(flight, open);
  const side = s * z;
  const flap = sin(beat);
  const flutter = sin(25 * p.time) * p.drag;
  const active = p.side && reach;
  const outward = active ? mix(side, p.side, reach) : side;
  const shoulder = mix(7.6 * side, 8.1 * outward, open);
  const sweep = 6.6 + 2 * hop + 1.3 * sin(beat - .6) * flight;
  const fan = mix(2.4 + 4 * hop, 16.8 - 3.8 * flap * flap, flight);
  const dx = mix(side * fan - x * sweep, outward * 13 - x * (active ? 0 : 5), open);
  const dy = mix(mix(7.4 - 3.6 * hop, -13 * flap - 1.6, flight),
    active ? 2 : -11 - 3 * flutter, open);
  c.save();
  c.translate(shoulder, -2.4 - 1.55 * s * x);
  c.rotate(atan2(dy, dx));
  const tip = hypot(dx, dy);
  const bend = side * (flight * 2.65 * cos(beat) - open * 1.8);
  const w = 3.45 + 1.3 * spread;
  c.beginPath();
  c.moveTo(0, -w);
  c.quadraticCurveTo(tip * .58, -w - 1 + bend, tip - 1, -w + .35);
  c.quadraticCurveTo(tip + 2.8, -w + 1.1, tip - .74, -1.32);
  c.quadraticCurveTo(tip + 3.55, 0, tip - .74, 1.32);
  c.quadraticCurveTo(tip + 2.8, w - 1.1, tip - 1, w - .35);
  c.quadraticCurveTo(tip * .58, w + 1 + bend, 0, w);
  c.bezierCurveTo(-4.3, w, -4.3, -w, 0, -w);
  paint(c, colors.wing);
  for (const i of sides) {
    c.beginPath();
    c.moveTo(tip - .74, i * 1.32);
    c.quadraticCurveTo(tip * .71, i * 1.82 + bend * .35, tip * .57, i * 1.45 + bend * .55);
    c.lineWidth = .6;
    c.stroke();
  }
  c.beginPath();
  c.moveTo(0, -2);
  c.quadraticCurveTo(tip * .67, -1 + bend, tip * .3, bend * .45);
  c.quadraticCurveTo(tip * .53, 2 + bend, 0, 1.72);
  c.quadraticCurveTo(1.85, -.1, 0, -2);
  paint(c, colors.crown, 0);
  if (contact) c.anchor?.('paw', tip + 1, 0, 0);
  c.restore();
}

function pin(c, canary, yaw) {
  const angle = yaw + (canary ? .92 : -.92);
  const visible = unit(2 * sin(angle) + .65);
  if (!visible) return;
  c.save();
  c.translate(8.65 * cos(angle), -7.55 + .9 * sin(angle));
  c.scale(visible, visible);
  c.rotate(.3 * cos(angle));
  c.beginPath();
  c.moveTo(0, -1.65);
  for (let i = 0; i < 5; i++) {
    c.rotate(PI / 5);
    if (canary) {
      c.bezierCurveTo(-2.9, -3.8, 2.9, -3.8, .97, -1.34);
    } else {
      c.quadraticCurveTo(0, -4.9, .97, -1.34);
    }
    c.rotate(PI / 5);
  }
  paint(c, canary ? '#fff295' : '#ffcf4c', .7);
  if (canary) oval(c, 0, 0, 1.22, 1.22, '#ff9c12', .55);
  else oval(c, -.48, -.64, .71, .58, '#fff9dc');
  c.restore();
}

function eyes(c, colors, p, yaw, iris) {
  for (const s of sides) {
    const angle = yaw - s * .54;
    const visible = sin(angle);
    if (visible < .015) continue;
    c.save();
    c.translate(9.35 * cos(angle), 1.2 - visible * .62 + .86 * p.gazeY);
    c.scale(sqrt(visible), 1);
    oval(c, .57 * s, iris ? 3.45 : 2.72, 1.72, .77, colors.blush);
    c.strokeStyle = '#231726';
    if (p.blink > .77 || p.sleep > .45 || p.purr > .15 || p.stretch > .55) {
      c.beginPath();
      c.moveTo(-2, .25);
      c.quadraticCurveTo(0, p.purr || p.stretch ? -2.6 : 2.3, 2, .25);
      c.lineWidth = .88;
      c.stroke();
    } else if (p.dizzy > .35 && p.dizzy < 1.85) {
      c.beginPath();
      c.moveTo(-1.35, -1.35);
      c.lineTo(1.35, 1.35);
      c.moveTo(1.35, -1.35);
      c.lineTo(-1.35, 1.35);
      c.lineWidth = 1;
      c.stroke();
    } else {
      c.translate(p.gazeX * .38, 0);
      c.scale(1, 1 - p.blink);
      if (iris) {
        c.beginPath();
        c.moveTo(s * 1.92, -1.55);
        c.quadraticCurveTo(s * 3.48, -1.72, s * 3.48, -2.94);
        c.lineWidth = .9;
        c.stroke();
        c.scale(2.88, 3.16);
        iris(c, p, colors.iris);
      } else {
        oval(c, 0, 0, 2.26, 2.57, '#171320');
        oval(c, -.67, -.96, .78, .78, '#fff');
        oval(c, .86, .88, .38, .38, '#fff1c3');
      }
    }
    c.restore();
  }
}

function beak(c, x, z, open) {
  c.save();
  c.translate(x * 10.65, 3.05 + z * .85);
  c.scale(1.03 + .26 * abs(x), 1);
  c.beginPath();
  c.moveTo(-1.65, 0);
  c.quadraticCurveTo(x, 4.1 + 2.9 * open, 1.65, 0);
  paint(c, open > .25 ? '#b35217' : '#f57f15', .69);
  c.beginPath();
  c.moveTo(-1.96, .22);
  c.quadraticCurveTo(-x, -3.08, 1.96, .22);
  c.quadraticCurveTo(x, 1.9, -1.96, .22);
  paint(c, '#ffb321', .75);
  c.restore();
}

function head(c, colors, p, iris, yaw, flick, sing) {
  const canary = colors === ayush;
  const x = cos(yaw), z = sin(yaw);
  c.anchor?.('head', 0, 0, 10.5);
  c.save();
  c.translate(-x * 1.95, -8.34);
  c.rotate(flick - .42 * x);
  c.beginPath();
  c.moveTo(-2.08, 1.4);
  if (canary) {
    c.bezierCurveTo(-3.2, -1.72, -8.9, -3.95, -3.6, -3.1);
    c.bezierCurveTo(-7.6, -6.9, .6, -5.6, 3.72, .5);
  } else {
    c.quadraticCurveTo(-6, -8.77, -1.56, -4.2);
    c.quadraticCurveTo(-1.3, -7.4, 2.88, .6);
  }
  paint(c, canary ? colors.crown : colors.wing);
  c.restore();
  if (z < .18) beak(c, x, z, sing);
  oval(c, 0, 0, 11.15, 10.04, colors.crown, .96);
  bib(c, colors, x, z, 10.62, 9.5, 1.16);
  oval(c, -4.66, -6.5, 1.31, .62, colors.shine);
  eyes(c, colors, p, yaw, iris);
  if (z > -.15) {
    c.save();
    c.globalAlpha = unit((z + .15) / .33);
    beak(c, x, z, sing);
    c.restore();
  }
  if (iris) pin(c, canary, yaw);
}

export function drawSongbird(c, p, iris, pet) {
  const canary = pet === 'ayush';
  const colors = canary ? ayush : iris ? sky : lark;
  const { time, stride, travel, sleep, stretch, drag, purr, curl } = p;
  const x = cos(p.facing), z = sin(p.facing);
  const rest = max(sleep, curl);
  const sit = p.sit * (1 - stretch) * (1 - rest);
  const takeoff = p.flying ? 1 : unit(p.sprint * (canary ? 1.7 : 1.32)) * travel;
  const flight = p.action === 'dance' ? 0 : p.lift ?? takeoff;
  const beat = stride * (p.flying ? 1 : 2) + (canary ? .48 : 0);
  const ground = travel * (1 - flight);
  const hop = ground * max(0, .32 - .68 * cos(stride));
  const breath = .37 * sin(time * (canary ? 3.35 : 2.64));
  const jump = hop * (canary ? 3.65 : 3.07) + flight * (4 - 1.14 * sin(beat - .8));
  const chirp = max(0, sin(time * (canary ? 1.91 : 1.27) - 1.2)) ** 8 * (1 - rest);
  const sing = max(chirp * (.52 + .48 * sin(24 * time)), purr, p.paw, stretch);
  const sway = ground * sin(stride);
  const wag = .88 * sin(time * 3.66) + .86 * sway + chirp * 2;
  const headTurn = p.facing + .21 * (p.gazeY * x - p.gazeX * z) + chirp * (canary ? .08 : .28);
  const arm = abs(x) > .6 ? -Math.sign(x) : (p.side || 1) * Math.sign(z);

  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = colors.ink;
  if (canary) c.scale(.94, .94);
  feet(c, x, z, -2.66 * sway, jump, max(rest, flight, drag * .36));
  c.translate(z * sway, -14.25 - jump + 1.22 * sit + 4.3 * rest + breath);
  c.rotate(.075 * sway * z + x * .21 * flight);
  if (z >= 0) tail(c, colors, x, z, wag, flight);
  function wings(far) {
    for (const s of sides) {
      const front = unit((.59 - x * s) / .14);
      if (far ? front === 1 : front === 0) continue;
      const reach = !p.side || s === arm ? p.paw : 0;
      c.save();
      c.globalAlpha = far ? 1 : front;
      const contact = s === arm && (far ? front === 0 : front > 0);
      wing(c, colors, p, s, x, z, hop, flight, beat, reach, contact);
      c.restore();
    }
  }
  wings(true);
  const width = 9.36 + 1.6 * abs(x);
  oval(c, 0, 0, width, 10, colors.crown, .96);
  bib(c, colors, x, z, width - .64, 9.36, 2.03);
  if (z < 0) tail(c, colors, x, z, wag, flight);
  wings(false);
  c.translate((3.54 + 2.35 * flight + rest) * x + .55 * p.gazeX,
    -11.12 + breath + 1.03 * sway + 5.1 * rest - stretch + 1.4 * purr + flight);
  c.rotate(p.tilt + .14 * sway + .4 * rest + chirp * (canary ? -.09 : -.22));
  if (iris) c.scale(1.05, 1.05);
  head(c, colors, p, iris, headTurn, .18 * sway - .52 * x * flight - .29 * purr, sing);
  c.restore();
}
