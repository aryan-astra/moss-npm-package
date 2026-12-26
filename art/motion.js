// Moss companion poses, in screen coordinates. Positive y faces the viewer.
const { PI, abs, atan2, cos, exp, hypot, max, min, sin } = Math;
const tau = 2 * PI;
const front = 1.18;
const clamp = (v, lo, hi) => max(lo, min(v, hi));
const ease = t => .5 - .5 * cos(PI * clamp(t, 0, 1));
const angle = radians => atan2(sin(radians), cos(radians));
const smooth = (value, target, rate, dt) => target + (value - target) * exp(-rate * dt);
const depth = .62;
const drawingScale = size => 69 / (1.65 * max(1, size));

// Track the turning points of a stroke instead of counting pointer events.
// A slow rub must reach the pet. A vigorous shake can start farther away.
export function strokeReaction(stroke, x, time, size, near) {
  if (stroke.start == null || time - stroke.time > 360 || time - stroke.start > 1450) {
    Object.assign(stroke, { x, time, start: time, direction: 0, turns: 0, distance: 0, near });
    return;
  }
  const dx = x - stroke.x;
  const direction = Math.sign(dx);
  if (direction !== stroke.direction && abs(dx) < max(5, size * .13)) return;
  if (direction === -stroke.direction) stroke.turns++;
  stroke.distance += abs(dx);
  stroke.near ||= near;
  Object.assign(stroke, { x, time, direction });
  if (stroke.turns < 3) return;
  const rate = 1000 * stroke.distance / (size * max(1, time - stroke.start));
  stroke.start = null;
  if (rate > 4 && (stroke.near || rate > 8)) return 'dizzy';
  if (stroke.near) return 'pat';
}

// The spring is solved in CSS pixels. Distances for pacing are measured
// in the rig's ground plane, including the path taken through a turn.
export function pursue(body, target, size, width, height, dt, attacking) {
  const left = .74 * size, top = .68 * size;
  const right = width - left, bottom = height - .65 * size;
  const tx = clamp(target.stopX, left, right), ty = clamp(target.stopY, top, bottom);
  const { x, y, vx, vy } = body;
  const dx = tx - x, dy = ty - y;
  const units = drawingScale(size);
  const remaining = hypot(dx, dy / depth) * units;
  if (remaining < .05 && hypot(vx, vy) * units < 1) {
    Object.assign(body, { x: tx, y: ty, vx: 0, vy: 0 });
    return 0;
  }

  // Limit the driving force at a gallop. For a large warp, let the lead
  // grow with the gap, so even a tiny pet can catch up on a wide screen.
  const rate = attacking ? 34 : 26;
  const cruise = attacking ? 480 : 238;
  const boost = attacking ? 9 : 4;
  const limit = cruise + boost * max(0, remaining - 40);
  let nx, ny, speedX, speedY;
  if (rate * remaining > 2 * limit) {
    // Sample the remaining gap halfway through the step. Integrating the
    // speed response avoids an extra frame of lag on slower displays.
    const mx = dx - vx * dt / 2, my = dy - vy * dt / 2;
    const middle = max(.01, hypot(mx, my / depth) * units);
    const scale = (cruise + boost * max(0, middle - 40)) / middle;
    const ux = mx * scale, uy = my * scale;
    const decay = exp(-2 * rate * dt);
    const drift = (1 - decay) / (2 * rate);
    nx = x + ux * dt + (vx - ux) * drift;
    ny = y + uy * dt + (vy - uy) * drift;
    speedX = ux + (vx - ux) * decay;
    speedY = uy + (vy - uy) * decay;
  } else {
    // Close approaches use an exact critically damped solution.
    const decay = exp(-rate * dt);
    const cx = (vx - rate * dx) * dt, cy = (vy - rate * dy) * dt;
    nx = tx + (cx - dx) * decay;
    ny = ty + (cy - dy) * decay;
    speedX = (vx - rate * cx) * decay;
    speedY = (vy - rate * cy) * decay;
  }
  body.x = clamp(nx, left, right);
  body.y = clamp(ny, top, bottom);
  body.vx = nx === body.x ? speedX : 0;
  body.vy = ny === body.y ? speedY : 0;
  return hypot(body.x - x, (body.y - y) / depth) * units;
}

export function createMotion() {
  const pose = {};
  const repeats = [];
  let turn, nextBlink, wake, strike, wait, held, pace, flank;

  function reset() {
    Object.assign(pose, {
      time: 0, facing: front, stride: 0, strideDistance: 24, travel: 0, sprint: 0,
      push: 0, turn: 0, jump: 0, squash: 0,
      gazeX: .25, gazeY: .3, sleep: 0, blink: 0, tilt: 0, paw: 0,
      side: 1, sit: 1, stretch: 0, curl: 0, spin: 0, purr: 0, dizzy: 0,
      drag: 0, attack: 0, aimX: 0, aimY: 0, lift: 0, action: 'idle',
    });
    turn = wake = wait = pace = 0;
    flank = 1;
    strike = null;
    repeats.length = 0;
    held = false;
    nextBlink = 2.2;
  }

  // Latch a down edge independently of the held state. Even a down/up pair
  // between display frames gets a complete lift, contact and recovery.
  function begin(side) {
    strike = wait = 0;
    pose.side = side;
  }

  function swat(side) {
    // Let fast double-clicks finish their first contact. Discard stale taps
    // if the device sends more events than the pet can physically perform.
    if (strike !== null && strike < .19) {
      if (repeats.length === 2) repeats.shift();
      repeats.push(side);
    } else begin(side);
  }

  function step(dt, state) {
    const { vx, vy, dx, dy, size, speed, action, age, pressed, dragging, side } = state;
    pose.time += dt;
    // Unproject screen movement onto the same ground plane as the paws.
    // At high refresh rates displacement can be much smaller than a pixel.
    const units = drawingScale(size);
    const velocity = action ? 0 : hypot(vx, vy / depth) * units / speed;
    const moving = velocity > 3;
    const sleeping = action === 'sleep' ||
      (!action && !moving && !pressed && !dragging && age >= 15);
    const dancing = action === 'dance';
    const waving = action === 'wave';
    const rolling = action === 'roll';
    const jumping = action === 'jump';
    const speaking = action === 'speak';
    const busy = action === 'busy';
    const beat = tau * age / 1.05;
    const distance = hypot(dx, dy);
    const watching = !action && !sleeping && distance > 1;

    if (pressed && !held && strike === null) begin(side);
    held = pressed;
    if (action || dragging) repeats.length = 0;
    if (action) strike = null;
    if (strike !== null) {
      if (dragging) pose.side = 0;
      strike += dt;
      // A moving pet can wind up for longer than one blocked at the edge.
      if (strike > .08 && strike < .14 && distance > size * .84 && !dragging) {
        const hold = min(strike - .08, max(0, (moving ? .65 : .22) - wait));
        wait += hold;
        strike -= hold;
      }
      if (repeats.length && strike >= .19) begin(repeats.shift());
      if (pressed) strike = min(strike, .23);
      if (strike >= .45) strike = null;
    }
    const swiping = strike !== null;
    if (!swiping) pose.side = waving || dancing ? 0 : side;
    const recover = swiping ? ease((.45 - strike) / .22) : 0;
    pose.paw = swiping ? ease(strike / .08) * recover : 0;
    pose.attack = swiping ? ease((strike - .07) / .07) * recover : 0;
    pose.lift = (pose.paw - pose.attack) * (pose.side ? .72 : 1);
    // The 69-unit canvas is 1.65 pet sizes wide. Its visual center sits
    // 2.7 drawing units above the rig pivot at (0, -18).
    const ax = dx * units, ay = dy * units - 2.7;
    const reachLimit = max(1, hypot(ax, ay) / 23);
    pose.aimX = swiping ? ax / reachLimit : 0;
    pose.aimY = swiping ? ay / reachLimit : 0;

    if (!sleeping && pose.action === 'sleep' && pose.sleep > .6) wake = .65;
    wake = max(0, wake - dt);
    pose.action = action ?? (sleeping ? 'sleep' : moving ? null : 'idle');

    // Lead with the eyes, lean into a turn, then settle facing the viewer.
    // A little hysteresis at the centre keeps tiny strokes from repeatedly
    // switching flanks. Retain the last direction briefly after braking.
    if (watching && abs(dx) > size * .12) flank = Math.sign(dx);
    let heading = flank > 0 ? front : PI - front;
    if (swiping && watching) heading = atan2(max(.48 * distance, dy), dx);
    else if (moving) heading = atan2(vy / depth, vx);
    else if (dancing) heading = PI / 2 + .55 * sin(beat);
    else if (watching && age < .4 && distance >= size * .35) heading = atan2(dy / depth, dx);
    let arc = angle(heading - pose.facing);
    // On an about-face, turn through the front when both flanks are visible.
    if (abs(arc) > 2.45 && sin(heading) > -.25 && sin(pose.facing) > -.25 &&
        sin(pose.facing + arc / 2) < 0) arc -= Math.sign(arc) * tau;
    const delta = clamp(arc * (1 - exp(-18 * dt)), -15 * dt, 15 * dt);
    pose.facing = angle(pose.facing + delta);
    if (dt) turn = smooth(turn, delta / dt, 14, dt);
    pose.turn = clamp(turn / 15, -1, 1);
    const reach = max(distance, size * .35);
    const lookX = busy ? .6 * sin(age * 4.5) : watching ? dx / reach : cos(pose.facing);
    const lookY = watching ? dy / reach : sin(pose.facing);
    pose.gazeX = smooth(pose.gazeX, lookX * (.65 + pose.travel * .35), 22, dt);
    pose.gazeY = smooth(pose.gazeY, lookY * .35, 22, dt);
    pose.tilt = clamp(turn * .019, -.24, .24) + .05 * sin(pose.time * 2);
    pose.tilt += .16 * (pose.side || cos(pose.facing)) * (pose.attack - pose.lift);
    if (dancing) pose.tilt += .18 * cos(beat);
    if (waving) pose.tilt += .13 * sin(age * 9);
    if (speaking) pose.tilt += .17 * sin(PI * age);

    const travel = dancing ? 1 : moving ? min(1, velocity / 16) : 0;
    pose.travel = smooth(pose.travel, travel, travel ? 20 : 17, dt);
    const speedSample = min(velocity, 264);
    pose.push = smooth(pose.push, clamp((speedSample - pace) / 90, -1, 1), 22, dt);
    pace = smooth(pace, speedSample, 12, dt);
    pose.sprint = smooth(pose.sprint, dancing ? .65 : ease((velocity - 48) / 108), 14, dt);
    pose.strideDistance = 24 * (1 + pose.sprint);
    // Advance by measured distance, even through acceleration and braking.
    // A long pointer warp may outpace the fastest readable gallop.
    const distanceRun = state.distance ?? velocity * speed * dt;
    const cycles = dancing ? 2 * dt / 1.05 : min(5.5 * speed * dt, distanceRun / pose.strideDistance);
    pose.stride = (pose.stride + tau * cycles) % tau;
    pose.drag = smooth(pose.drag, dragging ? 1 : 0, 23, dt);
    const sitting = !travel && !swiping && !dragging && !rolling && !jumping && (!watching || age > 2);
    pose.sit = smooth(pose.sit, sitting ? 1 : 0, 8, dt);

    if (waving) pose.paw = ease(age / .18) * ease((1.45 - age) / .2) * (.72 + .28 * sin(age * 15));
    if (dancing) pose.paw = .5 - .5 * cos(2 * beat);
    pose.purr = action === 'pat' ? sin(PI * clamp(age / 1.2, 0, 1)) : 0;
    pose.dizzy = action === 'dizzy' ? max(0, 2.5 - age) : 0;
    pose.curl = rolling ? ease(age / .14) * ease((.65 - age) / .14) : smooth(pose.curl, 0, 13, dt);
    pose.spin = rolling ? side * tau * ease(age / .65) : smooth(angle(pose.spin), 0, 15, dt);

    // A crouch winds up the jump. The centre of mass follows a parabola
    // between toe-off and landing, then the legs absorb the impact.
    const flight = clamp((age - .1) / .36, 0, 1);
    pose.jump = jumping ? 4 * flight * (1 - flight) : 0;
    const compression = age < .1 ? age / .1 : (age - .46) / .12;
    pose.squash = jumping ? .14 * sin(PI * clamp(compression, 0, 1)) : 0;
    if (speaking) pose.squash = .075 * sin(PI * 4 * age) * sin(PI * age);

    pose.sleep = smooth(pose.sleep, sleeping ? 1 : 0, 6, dt);
    const stretch = !action && !moving && !pressed && !dragging && age > 12 && age < 13.3;
    pose.stretch = max(ease(wake / .65) * (1 - max(pose.travel, pose.paw)), stretch ? sin(PI * (age - 12) / 1.3) : 0);
    pose.blink = max(0, 1 - abs(pose.time - nextBlink) / .09);
    if (pose.time > nextBlink + .09) nextBlink += 3.6 + sin(pose.time * .82);
  }

  reset();
  return { pose, step, reset, swat, get attacking() { return strike !== null; } };
}
