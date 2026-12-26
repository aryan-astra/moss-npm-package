// Modus companion poses, in screen coordinates. Positive y faces the viewer.
const { PI, abs, atan2, cos, exp, hypot, max, min, sin } = Math;
const tau = 2 * PI;
const front = 1.18;
const clamp = (v, lo, hi) => max(lo, min(v, hi));
const ease = t => .5 - .5 * cos(PI * clamp(t, 0, 1));
const angle = radians => atan2(sin(radians), cos(radians));
const smooth = (value, target, rate, dt) => target + (value - target) * exp(-rate * dt);

export function createMotion() {
  const pose = {};
  const repeats = [];
  let turn, nextBlink, wake, strike, wait, held;

  function reset() {
    Object.assign(pose, {
      time: 0, facing: front, stride: 0, travel: 0, sprint: 0,
      gazeX: .25, gazeY: .3, sleep: 0, blink: 0, tilt: 0, paw: 0,
      side: 1, sit: 1, stretch: 0, curl: 0, spin: 0, purr: 0, dizzy: 0,
      drag: 0, attack: 0, aimX: 0, aimY: 0, lift: 0, action: 'idle',
    });
    turn = wake = wait = 0;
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
    // Convert CSS velocity to the original 38-unit drawing scale.
    const velocity = action ? 0 : hypot(vx, vy) * 38 / max(1, size);
    const moving = velocity > 13;
    const sleeping = action === 'sleep' ||
      (!action && !moving && !pressed && !dragging && age >= 15);
    const dancing = action === 'dance';
    const waving = action === 'wave';
    const rolling = action === 'roll';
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
      // Keep the paw raised during a dash. Bound the wait at the field edge.
      if (strike > .08 && strike < .14 && distance > size * .84 && wait < .22 && !dragging) {
        wait += strike - .08;
        strike = .08;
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
    const units = 69 / (1.65 * max(1, size));
    const ax = dx * units, ay = dy * units - 2.7;
    const reachLimit = max(1, hypot(ax, ay) / 23);
    pose.aimX = swiping ? ax / reachLimit : 0;
    pose.aimY = swiping ? ay / reachLimit : 0;

    if (!sleeping && pose.action === 'sleep' && pose.sleep > .6) wake = .65;
    wake = max(0, wake - dt);
    pose.action = action ?? (sleeping ? 'sleep' : moving ? null : 'idle');

    // Lead with the eyes, lean into a turn, then settle facing the viewer.
    let heading = front;
    if (swiping && watching) heading = atan2(max(.48 * distance, dy), dx);
    else if (moving) heading = atan2(vy / .62, vx);
    else if (dancing) heading = PI / 2 + .55 * sin(beat);
    else if (watching && (pressed || dragging || age < .35)) heading = atan2(dy / .62, dx);
    else if (watching && dx < 0) heading = PI - front;
    let arc = angle(heading - pose.facing);
    // On an about-face, turn through the front when both flanks are visible.
    if (abs(arc) > 2.45 && sin(heading) > -.25 && sin(pose.facing) > -.25 &&
        sin(pose.facing + arc / 2) < 0) arc -= Math.sign(arc) * tau;
    const delta = clamp(arc * (1 - exp(-18 * dt)), -15 * dt, 15 * dt);
    pose.facing = angle(pose.facing + delta);
    if (dt) turn = smooth(turn, delta / dt, 14, dt);
    const reach = max(distance, size * .35);
    const lookX = watching ? dx / reach : cos(pose.facing);
    const lookY = watching ? dy / reach : sin(pose.facing);
    pose.gazeX = smooth(pose.gazeX, lookX * (.65 + pose.travel * .35), 22, dt);
    pose.gazeY = smooth(pose.gazeY, lookY * .35, 22, dt);
    pose.tilt = clamp(turn * .019, -.24, .24) + .05 * sin(pose.time * 2);
    pose.tilt += .16 * (pose.side || cos(pose.facing)) * (pose.attack - pose.lift);
    if (dancing) pose.tilt += .18 * cos(beat);
    if (waving) pose.tilt += .13 * sin(age * 9);

    const travel = moving || dancing ? 1 : 0;
    const cadence = dancing ? 2 / 1.05 : clamp(velocity / 49, 1.2 * speed, 3.6 * speed);
    // Integrate the damped travel weight so a run has the same phase at 30 or 120 Hz.
    const before = pose.travel;
    pose.travel = smooth(before, travel, 17, dt);
    const walkingTime = travel * dt + (before - pose.travel) / 17;
    pose.stride = (pose.stride + tau * cadence * walkingTime) % tau;
    pose.sprint = smooth(pose.sprint, dancing ? .65 : ease((velocity - 74) / 114), 14, dt);
    pose.drag = smooth(pose.drag, dragging ? 1 : 0, 23, dt);
    const sitting = !travel && !swiping && !dragging && !rolling && (!watching || age > 6);
    pose.sit = smooth(pose.sit, sitting ? 1 : 0, 8, dt);

    if (waving) pose.paw = ease(age / .18) * ease((1.45 - age) / .2) * (.72 + .28 * sin(age * 15));
    if (dancing) pose.paw = .5 - .5 * cos(2 * beat);
    pose.purr = action === 'pat' ? sin(PI * clamp(age / 1.2, 0, 1)) : 0;
    pose.dizzy = action === 'dizzy' ? max(0, 2.5 - age) : 0;
    pose.curl = rolling ? ease(age / .14) * ease((.65 - age) / .14) : smooth(pose.curl, 0, 13, dt);
    pose.spin = rolling ? side * tau * ease(age / .65) : smooth(angle(pose.spin), 0, 15, dt);

    pose.sleep = smooth(pose.sleep, sleeping ? 1 : 0, 6, dt);
    const stretch = !action && !moving && !pressed && !dragging && age > 12 && age < 13.3;
    pose.stretch = max(ease(wake / .65), stretch ? sin(PI * (age - 12) / 1.3) : 0);
    pose.blink = max(0, 1 - abs(pose.time - nextBlink) / .09);
    if (pose.time > nextBlink + .09) nextBlink += 3.6 + sin(pose.time * .82);
  }

  reset();
  return { pose, step, reset, swat, get attacking() { return strike !== null; } };
}
