import { drawCat } from './midnight.js';
import { drawDuck } from './duck.js';

const { PI, sin, cos, min, max } = Math;
const tau = PI * 2;
const frame = 69;
const rim = '#fffcf6';

function sparkle(c, x, y, size) {
  c.beginPath();
  c.moveTo(x, y - size);
  c.quadraticCurveTo(x, y, x + size, y);
  c.quadraticCurveTo(x, y, x, y + size);
  c.quadraticCurveTo(x, y, x - size, y);
  c.quadraticCurveTo(x, y, x, y - size);
}

// The local unit circle inherits the foreshortening and blink of each eye.
function iris(c, p, color) {
  const jewel = c.createLinearGradient(0, -1, 0, 1);
  jewel.addColorStop(0, '#281637');
  jewel.addColorStop(.68, color);
  jewel.addColorStop(1, '#fffac3');
  c.beginPath();
  c.arc(0, 0, 1, 0, tau);
  c.fillStyle = jewel;
  c.fill();
  c.strokeStyle = '#291832';
  c.lineWidth = .19;
  c.stroke();
  c.fillStyle = '#1a112e';
  c.beginPath();
  c.ellipse(.13 * p.gazeX, -.12 + .1 * p.gazeY, .52, .69, 0, 0, tau);
  c.fill();
  c.fillStyle = '#fffef5';
  if (p.action === 'dance' || p.action === 'wave') {
    sparkle(c, -.3, -.34, .58);
  } else {
    c.beginPath();
    c.arc(-.3, -.34, .285, 0, tau);
  }
  c.fill();
  c.beginPath();
  c.arc(.36, .33, .15, 0, tau);
  c.fill();
}

function reaction(c, p) {
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = rim;
  if (p.sleep > .8) {
    for (let i = 0; i < 2; i++) {
      const age = (p.time * .46 + i / 2) % 1;
      const x = 11 + 6 * age, y = -22 - 17 * age;
      const size = 3 + age * 2;
      c.globalAlpha = sin(PI * age);
      c.beginPath();
      c.moveTo(x, y - size);
      c.lineTo(x + size, y - size);
      c.lineTo(x, y);
      c.lineTo(x + size, y);
      c.strokeStyle = rim;
      c.lineWidth = 2.6;
      c.stroke();
      c.strokeStyle = '#72a8ee';
      c.lineWidth = 1.45;
      c.stroke();
    }
  } else if (p.purr || p.dizzy > .3) {
    c.fillStyle = p.purr ? '#ff729e' : '#ffbf35';
    c.lineWidth = 1.45;
    for (let i = -1; i <= 1; i++) {
      const t = p.time * 6 + i * tau / 3;
      const x = 14 * cos(t), y = -42 + sin(t) * 2.6;
      if (p.purr) {
        c.beginPath();
        c.moveTo(x, y + 3);
        c.bezierCurveTo(x - 6.8, y - 1, x - 2.4, y - 5, x, y - 2);
        c.bezierCurveTo(x + 2.4, y - 5, x + 6.8, y - 1, x, y + 3);
      } else {
        sparkle(c, x, y, 3.7);
      }
      c.stroke();
      c.fill();
    }
  }
}

export function createPainter(canvas) {
  const stamp = canvas.ownerDocument.createElement('canvas');
  const c = canvas.getContext('2d');
  const sprite = stamp.getContext('2d');

  return (pet, p, variant) => {
    const { width, height } = canvas;
    if (!width || !height) return;
    if (stamp.width !== width || stamp.height !== height) {
      stamp.width = width;
      stamp.height = height;
    }
    const scale = min(width, height) / frame;
    const center = width / 2, feet = height / 2 + frame * .3 * scale;
    const eyes = variant === 'anime' ? iris : null;
    const tumble = p.dizzy ? min(1, max(0, (2.5 - p.dizzy) / .72)) : 0;
    const fall = tumble * PI * (.5 - .5 * cos(PI * min(1, p.dizzy / .36)));
    sprite.clearRect(0, 0, width, height);
    sprite.save();
    sprite.translate(center, feet);
    sprite.scale(scale, scale);
    // Rotate about the middle of the body so the ears stay inside the frame.
    sprite.translate(0, -18);
    sprite.rotate(p.spin + fall);
    sprite.translate(0, 18);
    if (pet === 'ducky') {
      const tuck = 1 - .22 * p.curl;
      sprite.scale(tuck, tuck);
      drawDuck(sprite, p, eyes);
    } else {
      const spin = tau * (tumble + (p.purr ? sin(p.purr * PI) * .12 : 0));
      drawCat(sprite, spin ? { ...p, facing: p.facing + spin } : p, eyes);
    }
    sprite.restore();

    // Form a single sticker edge around the silhouette, including overlapping limbs.
    // Composite at native resolution to keep the original ink strokes sharp.
    c.save();
    c.resetTransform();
    c.clearRect(0, 0, width, height);
    const border = scale * 1.05;
    for (let i = 0; i < 8; i++) {
      c.drawImage(stamp, cos(i * PI / 4) * border, sin(i * PI / 4) * border);
    }
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = rim;
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(stamp, 0, 0);
    c.translate(center, feet);
    c.scale(scale, scale);
    c.save();
    c.globalCompositeOperation = 'destination-over';
    c.translate(0, 1);
    c.scale(17, 4);
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#0006');
    shade.addColorStop(1, '#0000');
    c.fillStyle = shade;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
    reaction(c, p);
    c.restore();
  };
}
