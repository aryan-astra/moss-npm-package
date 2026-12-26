const { min, max, hypot, exp, PI, sin } = Math;
const clamp = (v, low, high) => max(low, min(v, high));

// Paint the windings once. The wool turns under a stationary pool of light.
function wind(canvas) {
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  c.scale(2.56, 2.56);
  c.fillStyle = '#b83f61';
  c.fillRect(0, 0, 100, 100);
  function strand(x, y, ...curve) {
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(...curve);
    c.lineWidth = 13;
    c.strokeStyle = '#82244477';
    c.stroke();
    c.lineWidth = 9;
    c.strokeStyle = '#ff7586';
    c.stroke();
    c.beginPath();
    c.moveTo(x - 1.6, y - 1.6);
    c.bezierCurveTo(...curve.map(v => v - 1.6));
    c.lineWidth = 2.7;
    c.strokeStyle = '#ffb19d';
    c.stroke();
    c.setLineDash([2, 5]);
    c.lineWidth = 1.3;
    c.strokeStyle = '#ffe0bd';
    c.stroke();
    c.setLineDash([]);
  }
  for (let y = 4; y <= 120; y += 10) strand(-8, y + 6, 18, y - 24, 69, y - 21, 108, y + 9);
  for (let x = 0; x <= 50; x += 10) strand(44 + x, -8, 29 + x, 23, 42 + x, 43, -12 + x, 85);
  for (let y = 0; y <= 36; y += 12) strand(-8, 23 + y, 36, 26 + y, 35, 80 + y, 105, 74 + y);
}

export function createYarn(root, onTarget, onEvent, onWindup) {
  const doc = root.ownerDocument;
  const button = doc.createElement('button');
  button.className = 'yarn';
  button.type = 'button';
  button.setAttribute('aria-label', 'Toss yarn ball');
  button.title = 'Drag or toss the yarn ball';
  button.style.cssText = `
    position:absolute; top:0; left:0; padding:0; margin:0; border:0; border-radius:50%;
    background:transparent; cursor:grab; pointer-events:auto; touch-action:none;
    user-select:none; -webkit-user-select:none; outline-offset:3px; overflow:visible;
  `;
  const canvas = doc.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); pointer-events:none';
  const c = canvas.getContext('2d');
  const wool = doc.createElement('canvas');
  wind(wool);
  button.append(canvas);
  root.append(button);

  let width, height, size, home, scaleFactor, r, x, y;
  let vx = 0, vy = 0, roll = 0, age = 0, windup = 0;
  let held, paused = false, parked = true, batted = false;
  const thread = Array.from({ length: 13 }, () => ({ x: 0, y: 0 }));

  function layThread() {
    const side = width - x > r * 3 ? 1 : -1;
    thread.forEach((p, i) => {
      const t = i / (thread.length - 1);
      p.x = x + side * r * 2.9 * t;
      p.y = y + r * (.7 + t * .25 + .22 * sin(t * 3.5 * PI - 1.6));
    });
  }

  function draw() {
    button.style.transform = `translate3d(${x - r}px,${y - r}px,0)`;
    c.clearRect(-4, -4, 8, 8);
    c.save();
    c.translate(0, .92);
    c.scale(1.23, .3);
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, '#37152966');
    shadow.addColorStop(1, '#37152900');
    c.fillStyle = shadow;
    c.fillRect(-1, -1, 2, 2);
    c.restore();

    // The loose end stays on the ground until the segment ahead pulls it taut.
    thread[0].x = x;
    thread[0].y = y + r * .5;
    c.beginPath();
    c.moveTo(0, .5);
    for (let i = 1; i < thread.length; i++) {
      const p = thread[i], prev = thread[i - 1];
      const dx = p.x - prev.x, dy = p.y - prev.y;
      const pull = min(1, .28 * r / hypot(dx, dy));
      p.x = prev.x + dx * pull;
      p.y = prev.y + dy * pull;
      c.quadraticCurveTo((prev.x - x) / r, (prev.y - y) / r, (p.x + prev.x - 2 * x) / (2 * r), (p.y + prev.y - 2 * y) / (2 * r));
    }
    const end = thread.at(-1);
    c.lineTo((end.x - x) / r, (end.y - y) / r);
    c.lineCap = 'round';
    c.lineWidth = .15;
    c.strokeStyle = '#b23c60';
    c.stroke();
    c.lineWidth = .09;
    c.strokeStyle = '#ff8592';
    c.stroke();

    c.save();
    c.beginPath();
    c.arc(0, 0, .98, 0, 2 * PI);
    c.clip();
    c.save();
    c.rotate(roll);
    c.drawImage(wool, -1, -1, 2, 2);
    c.restore();
    const light = c.createRadialGradient(-.42, -.54, .02, -.1, -.11, 1.15);
    light.addColorStop(0, '#fff1d5a1');
    light.addColorStop(.43, '#ffac8b12');
    light.addColorStop(.8, '#ae124732');
    light.addColorStop(.94, '#65053191');
    light.addColorStop(1, '#ffadb050');
    c.fillStyle = light;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
    c.strokeStyle = '#a62b4cc9';
    c.lineWidth = .043;
    c.stroke();
  }

  function release() {
    const id = held?.id;
    held = null;
    button.style.cursor = 'grab';
    if (id != null && button.hasPointerCapture(id)) button.releasePointerCapture(id);
  }

  function stop() {
    release();
    vx = vy = 0;
  }

  function park() {
    stop();
    parked = true;
    roll = 0;
    if (!r) return;
    x = clamp(width / 2 + .9 * size, r, width - r);
    y = clamp(home + .28 * size, r, height - r);
    layThread();
    draw();
  }

  function resize(w, h, petSize, homeY = h * .5) {
    const ratio = clamp(doc.defaultView.devicePixelRatio, 2, 3);
    if (w === width && h === height && petSize === size && homeY === home && ratio === scaleFactor) return;
    width = w;
    height = h;
    size = petSize;
    home = homeY;
    scaleFactor = ratio;
    r = min(clamp(size * .21, 14, 34), w / 2, h / 2);
    button.hidden = !r;
    if (!r) return stop();
    button.style.width = button.style.height = `${2 * r}px`;
    canvas.style.width = canvas.style.height = `${8 * r}px`;
    canvas.width = canvas.height = Math.ceil(8 * r * ratio);
    const scale = canvas.width / 8;
    c.setTransform(scale, 0, 0, scale, 4 * scale, 4 * scale);
    if (parked) return park();
    x = clamp(x, r, width - r);
    y = clamp(y, r, height - r);
    layThread();
    draw();
  }

  function launch() {
    release();
    parked = batted = false;
    age = windup = 0;
    const cap = max(1, hypot(vx, vy) / 1250);
    vx /= cap;
    vy /= cap;
    onTarget(x, y);
    onEvent(vx || vy ? 'throw' : 'rest');
  }

  function toss() {
    if (paused || !r) return;
    vx = (x < width / 2 ? 1 : -1) * min(width * 1.08, 760);
    vy = (height / 2 - y) * .6 - min(145, height * .42);
    launch();
  }

  function step(dt, petX, petY, canBat = true) {
    if (paused || held || !(vx || vy) || dt <= 0) return;
    dt = min(.1, dt);
    age += dt;
    const damping = exp(-2.1 * dt);
    const travel = (1 - damping) / 2.1;
    const nx = x + vx * travel, ny = y + vy * travel;
    roll += (nx - x + .28 * (ny - y)) / r;
    x = clamp(nx, r, width - r);
    y = clamp(ny, r, height - r);
    vx *= damping * (x === nx ? 1 : -.76);
    vy *= damping * (y === ny ? 1 : -.76);
    const dx = x - petX, dy = y - petY;
    const distance = hypot(dx, dy);
    // Start lifting a paw before contact. A ball that slips out of reach
    // during the swing continues rolling without a phantom kick.
    const inReach = canBat && !batted && distance < size * .8 + 6;
    if (onWindup && inReach && !windup && age >= .23) {
      windup = age;
      onWindup();
    }
    if (inReach && (onWindup ? windup && age - windup >= .12 : age > .35)) {
      batted = true;
      const kick = min(460, size * 3.3);
      vx += distance > 1 ? kick * dx / distance : (x < width / 2 ? kick : -kick);
      vy += distance > 1 ? kick * dy / distance : -kick * .4;
      onEvent('bat');
    }
    if (!canBat || age - windup > .2) windup = 0;
    draw();
    onTarget(x, y);
    if (hypot(vx, vy) < 3) {
      stop();
      onEvent('rest');
    }
  }

  const controller = new AbortController();
  const listen = (name, fn) => button.addEventListener(name, fn, { signal: controller.signal });
  function point(e) {
    const host = root.host;
    const bounds = host.getBoundingClientRect();
    return {
      x: (e.clientX - bounds.left) * (bounds.width ? host.clientWidth / bounds.width : 1),
      y: (e.clientY - bounds.top) * (bounds.height ? host.clientHeight / bounds.height : 1),
    };
  }
  listen('pointerdown', e => {
    if (paused || held || !e.isPrimary || e.button !== 0) return;
    button.setPointerCapture(e.pointerId);
    button.style.cursor = 'grabbing';
    const p = point(e);
    held = { id: e.pointerId, dx: x - p.x, dy: y - p.y, time: e.timeStamp, moved: false };
    vx = vy = 0;
    parked = false;
    onTarget(x, y);
    onEvent('grab');
  });
  function move(e) {
    if (e.pointerId !== held?.id) return;
    const p = point(e);
    const dx = clamp(p.x + held.dx, r, width - r) - x;
    const dy = clamp(p.y + held.dy, r, height - r) - y;
    if (!held.moved && hypot(dx, dy) < 4) return;
    const elapsed = (e.timeStamp - held.time) / 1000;
    const dt = clamp(elapsed, .004, .05);
    // Filter over time, so high-frequency pointer events and a long hold
    // before the first flick both produce a throw at the intended speed.
    const keep = elapsed > .09 ? 0 : exp(-dt / .024);
    held.time = e.timeStamp;
    held.moved = true;
    vx = keep * vx + (1 - keep) * dx / dt;
    vy = keep * vy + (1 - keep) * dy / dt;
    roll += (dx + .28 * dy) / r;
    x += dx;
    y += dy;
    draw();
    onTarget(x, y);
  }
  listen('pointermove', move);
  listen('pointerup', e => {
    if (e.pointerId !== held?.id) return;
    // A quick flick may end between two coalesced pointermove events.
    const p = point(e);
    if (hypot(p.x + held.dx - x, p.y + held.dy - y) >= 4) move(e);
    if (!held.moved) return toss();
    if (e.timeStamp - held.time > 90) vx = vy = 0;
    launch();
  });
  function cancel(e) {
    if (e.pointerId !== held?.id) return;
    stop();
    onEvent('rest');
  }
  listen('pointercancel', cancel);
  listen('lostpointercapture', cancel);
  listen('click', e => { if (!e.detail) toss(); });
  listen('keydown', e => { if (e.key === 'Escape') park(); });

  return {
    resize, step, toss, park,
    get active() { return Boolean(held || vx || vy); },
    setPaused(value) {
      paused = button.disabled = value;
      button.style.pointerEvents = value ? 'none' : 'auto';
      if (paused && held) stop();
    },
    destroy() {
      controller.abort();
      stop();
      paused = true;
      button.remove();
    },
  };
}
