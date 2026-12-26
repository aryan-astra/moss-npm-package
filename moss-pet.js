import { createMotion } from './art/motion.js';
import { createPainter } from './art/paint.js';
import { createYarn } from './art/yarn.js';

const livePets = new Set(['ducky', 'midnight']);
const pets = new Set([
  'snorlax', 'moss', 'pip', 'lark', 'inky', 'clover', 'puck', 'waffle',
  'maple', 'ember', 'boba', 'soot', 'skipper', 'ayush', 'pipkin', 'bramble',
]);

// Sheet row, seconds per cycle, number of cycles before resuming the chase.
const clips = {
  roll: [0, .65, 1],
  idle: [0, 2.4, Infinity],
  pat: [3, 1.2, 1],
  wave: [4, 1.45, 1],
  sleep: [5, 2.8, Infinity],
  dizzy: [6, 1.25, 2],
  dance: [7, 1.05, 3],
};
const controls = 'a[href],button,input,textarea,select,label,summary,[contenteditable],[role=button],[role=link]';
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

export class MossPet extends (globalThis.HTMLElement ?? class {}) {
  static observedAttributes = [
    'pet', 'variant', 'size', 'mode', 'speed', 'hue', 'paused', 'reduced-motion', 'asset-base',
    'yarn', 'sound', 'home-y',
  ];

  #canvas;
  #live;
  #painter;
  #model = createMotion();
  #toy;
  #press;
  #side = 1;
  #audio;
  #cueAt = 0;
  #listeners;
  #resize;
  #intersection;
  #motion;
  #visible = true;
  #pending;
  #sheet;
  #frame;
  #timer;
  #last;
  #drawn;
  #width = 0;
  #height = 0;
  #size = 80;
  #speed = 1;
  #x;
  #y;
  #vx = 0;
  #vy = 0;
  #direction = 1;
  #stride = 0;
  #target;
  #rub;
  #action;
  #age = 0;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = this.ownerDocument.createElement('style');
    style.textContent = `
      :host {
        position: fixed; inset: 0; display: block; z-index: 2147483646;
        contain: strict; overflow: hidden; pointer-events: none;
      }
      :host([mode="local"]) { position: absolute; z-index: auto; }
      :host([hidden]) { display: none; }
      canvas { position: absolute; top: 0; left: 0; pointer-events: none; }
      ::slotted(*) { pointer-events: auto; }
    `;
    this.#canvas = this.ownerDocument.createElement('canvas');
    this.#canvas.setAttribute('aria-hidden', 'true');
    root.append(style, this.#canvas, this.ownerDocument.createElement('slot'));
  }

  connectedCallback() {
    this.#listen();
    this.#resize = new ResizeObserver(this.#layout);
    this.#resize.observe(this);
    this.#intersection = new IntersectionObserver(([entry]) => {
      this.#visible = entry.isIntersecting;
      this.#restart();
    });
    this.#intersection.observe(this);
    this.#load();
  }

  disconnectedCallback() {
    this.#listeners?.abort();
    this.#toy?.destroy();
    this.#toy = this.#press = null;
    this.#audio?.pause();
    this.#listeners = this.#pending = this.#sheet = null;
    this.#resize?.disconnect();
    this.#intersection?.disconnect();
    this.#stop();
  }

  attributeChangedCallback(name, before, after) {
    if (!this.#listeners || before === after) return;
    if (['pet', 'variant', 'asset-base'].includes(name)) {
      this.#load();
    } else {
      if (name === 'mode') this.#listen();
      if (name === 'sound' && !this.hasAttribute('sound')) this.#audio?.pause();
      this.#layout();
    }
  }

  toss() { this.#toy?.toss(); }

  home() {
    this.#toy?.park();
    this.#target = null;
    this.#press = null;
    this.#vx = this.#vy = 0;
    this.#model.reset();
    this.follow();
    this.#layout();
  }

  pause() { this.setAttribute('paused', ''); }
  resume() { this.removeAttribute('paused'); }

  play(action) {
    if (typeof action !== 'string' || !Object.hasOwn(clips, action)) {
      throw new RangeError(`Unknown Moss action: ${String(action)}`);
    }
    this.#action = action;
    this.#sound(action === 'dance' || action === 'roll' || action === 'dizzy' ? 'roll' :
      action === 'wave' || action === 'pat' ? 'voice' : null);
    this.#age = this.#vx = this.#vy = 0;
    this.#rub = null;
    this.#restart();
    this.#emit('moss-action', { action });
  }

  follow() {
    this.#action = null;
    this.#age = 0;
    this.#restart();
  }

  #sound(cue) {
    const now = performance.now();
    if (!cue || !this.hasAttribute('sound') || this.ownerDocument.hidden ||
        this.hasAttribute('paused') || now < this.#cueAt) return;
    const pet = this.getAttribute('pet') ?? 'snorlax';
    const file = cue === 'voice'
      ? ['ducky','waffle','skipper'].includes(pet) ? 'duck'
        : ['midnight','soot','snorlax'].includes(pet) ? this.#action === 'pat' ? 'cat-purr' : 'cat-trill'
        : 'soft-tap'
      : cue;
    this.#cueAt = now + 120;
    this.#audio?.pause();
    const audio = this.#audio = new Audio(new URL('./sounds/' + file + '.mp3', import.meta.url).href);
    audio.volume = .48;
    void audio.play().catch(() => {});
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  #load() {
    this.#pending = this.#sheet = this.#drawn = this.#live = null;
    this.#model.reset();
    this.#stop();
    this.#canvas.hidden = true;
    this.#toy?.setPaused(true);
    const pet = this.getAttribute('pet') ?? 'snorlax';
    const variant = this.getAttribute('variant') ?? 'original';
    const detail = { pet, variant, src: '' };
    const fail = message => this.#emit('moss-error', { ...detail, message });
    if ((!pets.has(pet) && !livePets.has(pet)) || !['original', 'anime'].includes(variant)) {
      return fail('Unknown Moss pet or variant');
    }
    if (livePets.has(pet)) {
      this.#live = { pet, variant };
      this.#painter ??= createPainter(this.#canvas);
      this.#canvas.hidden = false;
      this.#layout();
      this.#emit('moss-ready', detail);
      return;
    }
    this.#layout();
    try {
      const base = this.getAttribute('asset-base');
      const folder = base ? new URL(base, this.baseURI) : new URL('./assets/', import.meta.url);
      if (!folder.pathname.endsWith('/')) folder.pathname += '/';
      detail.src = new URL(`${pet}-${variant}.webp`, folder).href;
    } catch {
      return fail('Invalid Moss asset base');
    }

    const image = this.#pending = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (this.#pending !== image) return;
      this.#pending = null;
      if (image.naturalWidth !== image.naturalHeight || image.naturalWidth % 8 !== 0) {
        return fail('Expected an 8 by 8 Moss sprite sheet');
      }
      this.#sheet = image;
      this.#canvas.hidden = false;
      this.#restart();
      this.#emit('moss-ready', detail);
    };
    image.onerror = () => {
      if (this.#pending !== image) return;
      this.#pending = null;
      fail('Could not load Moss sprite sheet');
    };
    image.src = detail.src;
  }

  #listen() {
    this.#listeners?.abort();
    this.#listeners = new AbortController();
    const options = { passive: true, capture: true, signal: this.#listeners.signal };
    const view = this.ownerDocument.defaultView;
    const scope = this.getAttribute('mode') === 'local' ? this.parentNode : view;
    scope.addEventListener('pointermove', this.#point, options);
    scope.addEventListener('pointerdown', this.#point, options);
    view.addEventListener('pointerup', this.#release, options);
    view.addEventListener('pointercancel', this.#release, options);
    view.addEventListener('blur', this.#release, options);
    scope.addEventListener('wheel', this.#wheel, options);
    // Click includes a completed tap. Never capture a touch or follow a scroll gesture.
    // Mobile WebKit only synthesizes taps on plain content with a listener in the body tree.
    const tapScope = scope === view ? this.ownerDocument.body ?? scope : scope;
    tapScope.addEventListener('click', this.#point, options);
    view.addEventListener('resize', this.#layout, options);
    this.ownerDocument.addEventListener('visibilitychange', this.#restart, options);
    this.#motion = view.matchMedia('(prefers-reduced-motion: reduce)');
    this.#motion.addEventListener('change', this.#restart, options);
    this.#target = this.#press = this.#rub = this.#x = this.#y = null;
    this.#vx = this.#vy = 0;
  }

  get #reduced() {
    return this.hasAttribute('reduced-motion') || this.#motion.matches;
  }

  #release = () => { this.#press = null; };

  #wheel = event => {
    if (!event.deltaY || !this.#live || !this.#visible || this.#reduced ||
        this.hasAttribute('paused') || event.ctrlKey || this.#action || this.#toy?.active ||
        event.composedPath().some(el => el.matches?.(controls))) return;
    this.#side = Math.sign(event.deltaY);
    this.play('roll');
  };

  #point = event => {
    const click = event.type === 'click';
    if ((!this.#sheet && !this.#live) || !this.#size || !this.#visible || this.hasAttribute('paused')) return;
    if (click && (event.button !== 0 || (!event.detail && !event.clientX && !event.clientY))) return;
    if (!click && (event.pointerType === 'touch' || !event.isPrimary)) return;
    if (event.composedPath().some(el => el.matches?.(controls))) return;
    const bounds = this.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    if (x < 0 || y < 0 || x > bounds.width || y > bounds.height) return;

    const near = Math.hypot(x - this.#x, y - this.#y) < this.#size * 0.6;
    if (click && near) return this.play('pat');
    if (this.#reduced || this.#toy?.active) return;
    if (event.type === 'pointerdown') {
      this.#press = { x, y };
      this.#side = event.button === 2 ? -1 : 1;
      if (!near) this.#sound('soft-tap');
    }
    this.#target = { x, y };
    if (this.#press && this.#live) this.#pose(0);
    if (!this.#action) this.#age = 0;
    this.#request();
    if (!near || click || this.#action === 'dizzy') {
      this.#rub = null;
      return;
    }
    // Ignore jitter. Three quick direction changes across the face count as a rub.
    const time = event.timeStamp;
    const rub = this.#rub;
    if (!rub || time - rub.time > 260) {
      this.#rub = { x, time, direction: 0, turns: 0 };
    } else if (Math.abs(x - rub.x) > this.#size * 0.12) {
      const direction = Math.sign(x - rub.x);
      if (direction === -rub.direction) rub.turns++;
      Object.assign(rub, { x, time, direction });
      if (rub.turns >= 3) this.play('dizzy');
    }
  };

  #number(name, fallback, min, max) {
    const raw = this.getAttribute(name)?.trim();
    return raw && Number.isFinite(+raw) ? clamp(+raw, min, max) : fallback;
  }

  #layout = () => {
    const { width, height } = this.getBoundingClientRect();
    this.#width = width;
    this.#height = height;
    this.#speed = this.#number('speed', 1, 0.4, 2);
    const extent = this.#live ? 1.65 : 2.2;
    const size = this.#size = Math.min(this.#number('size', 80, 32, 220), width / extent, height / extent);
    const homeY = height * this.#number('home-y', .5, 0, 1);
    if (this.hasAttribute('yarn')) {
      this.#toy ??= createYarn(this.shadowRoot, this.#chase, this.#toyEvent);
      this.#toy.resize(width, height, size, homeY);
    } else if (this.#toy) {
      this.#toy.destroy();
      this.#toy = null;
    }
    if (size > 0) {
      const parked = !this.#target;
      this.#x = clamp(parked ? width / 2 : this.#x, size * this.#rim, width - size * this.#rim);
      this.#y = clamp(parked ? homeY : this.#y, size * .68, height - size * .65);
      const side = size * extent;
      const ratio = clamp(this.ownerDocument.defaultView.devicePixelRatio, this.#live ? 2 : 1, 3);
      const pixels = Math.max(1, Math.round(side * ratio));
      const canvas = this.#canvas;
      if (pixels !== canvas.width || pixels !== canvas.height) {
        canvas.width = canvas.height = pixels;
        this.#drawn = null;
      }
      canvas.style.width = canvas.style.height = `${side}px`;
      const hue = this.#number('hue', 0, -180, 180);
      canvas.style.filter = hue ? `hue-rotate(${hue}deg)` : '';
    }
    this.#restart();
  };

  get #rim() { return this.#live ? .74 : .9; }

  #chase = (x, y) => {
    this.#target = { x, y };
    if (!this.#action) this.#age = 0;
    this.#request();
  };

  #toyEvent = event => {
    if (event === 'grab' || event === 'throw') {
      this.#action = null;
      this.#age = 0;
    }
    if (event === 'bat') {
      this.#side = this.#direction;
      this.#pose(0, true);
      this.#sound('soft-tap');
    }
    if (event === 'throw') this.#sound('roll');
    this.#emit('moss-yarn', { event });
  };

  #pose(dt, pressed = !!this.#press) {
    const dx = (this.#target?.x ?? this.#x) - this.#x;
    const dy = (this.#target?.y ?? this.#y) - this.#y;
    const dragging = this.#press && this.#target &&
      Math.hypot(this.#press.x - this.#target.x, this.#press.y - this.#target.y) > 6;
    this.#model.step(dt, {
      vx: this.#vx, vy: this.#vy, dx, dy, size: this.#size, speed: this.#speed,
      action: this.#action, age: this.#age, pressed, dragging, side: this.#side,
    });
  }

  #stop() {
    if (this.#frame != null) cancelAnimationFrame(this.#frame);
    clearTimeout(this.#timer);
    this.#frame = this.#timer = this.#last = null;
  }

  #restart = () => {
    this.#stop();
    if (!this.#listeners) return;
    const hidden = !this.#visible || this.ownerDocument.hidden;
    const suspended = hidden || this.hasAttribute('paused');
    if (suspended) {
      this.#audio?.pause();
      this.#press = null;
    }
    this.#toy?.setPaused(suspended || this.#reduced || (!this.#live && !this.#sheet));
    if ((!this.#live && !this.#sheet) || !this.#size || hidden) return;
    this.#tick(performance.now());
  };

  #request = () => {
    if ((!this.#live && !this.#sheet) || this.#frame != null || !this.#listeners || !this.#visible || this.ownerDocument.hidden) return;
    clearTimeout(this.#timer);
    this.#frame = requestAnimationFrame(this.#tick);
  };

  #move(dt) {
    const size = this.#size;
    const dx = this.#target.x - this.#x;
    const dy = this.#target.y - this.#y;
    const distance = Math.hypot(dx, dy);
    // Stop beside the pointer. Moving onto the pet should never push it away.
    const gap = this.#toy?.active ? size * .56 : size * .55 + 4;
    const fraction = Math.max(0, 1 - gap / Math.max(1, distance));
    const tx = clamp(this.#x + dx * fraction, size * this.#rim, this.#width - size * this.#rim) - this.#x;
    const ty = clamp(this.#y + dy * fraction, size * .68, this.#height - size * .65) - this.#y;
    const travel = Math.hypot(tx, ty);
    if (travel < 0.7) {
      this.#vx = this.#vy = 0;
      return 0;
    }
    const rate = Math.min(10, (520 + size * 3.4) / travel);
    const blend = 1 - Math.exp(-12 * dt);
    this.#vx += (tx * rate - this.#vx) * blend;
    this.#vy += (ty * rate - this.#vy) * blend;
    const stepX = clamp(this.#vx * dt, Math.min(0, tx), Math.max(0, tx));
    const stepY = clamp(this.#vy * dt, Math.min(0, ty), Math.max(0, ty));
    this.#x += stepX;
    this.#y += stepY;
    if (Math.abs(this.#vx) > 12) this.#direction = Math.sign(this.#vx);
    const run = Math.hypot(this.#vx, this.#vy) > size * 2.8;
    const strides = Math.hypot(stepX, stepY) / (size * (run ? 1.5 : 0.95));
    this.#stride = (this.#stride + Math.min(strides, 4 * dt)) % 1;
    return run ? 2 : 1;
  }

  #tick = now => {
    this.#frame = null;
    const paused = this.hasAttribute('paused');
    const reduced = this.#reduced;
    const elapsed = Math.max(0, (now - (this.#last ?? now)) / 1000);
    this.#last = now;
    if (!paused) this.#age += elapsed;
    if (this.#action) {
      const [, duration, cycles] = clips[this.#action];
      if (this.#age >= duration * cycles) {
        this.#age = 0;
        this.#action = null;
      }
    }

    const dt = paused || reduced ? 0 : Math.min(elapsed, .05);
    if (this.#toy?.active) this.#toy.step(dt, this.#x, this.#y, !this.#action);
    const gait = !paused && !this.#action && !reduced && this.#target && this.#move(dt * this.#speed);
    if (gait) this.#age = 0;
    const pose = this.#action ?? (this.#age >= 15 ? 'sleep' : 'idle');
    const [row, duration, cycles] = clips[pose];
    const phase = reduced ? (this.#action ? 0.5 : 0) : (this.#age % duration) / duration;
    if (this.#live) {
      if (reduced) {
        this.#model.reset();
        if (this.#action) {
          const age = this.#age;
          this.#age = duration / 2;
          this.#pose(0);
          this.#age = age;
          if (pose === 'sleep') this.#model.pose.sleep = 1;
        }
      } else this.#pose(dt);
      const inset = this.#size * .825;
      this.#canvas.style.transform = `translate3d(${this.#x - inset}px,${this.#y - inset}px,0)`;
      this.#painter(this.#live.pet, this.#model.pose, this.#live.variant);
    } else {
      this.#draw(gait || row, Math.floor((gait ? this.#stride : phase) * 8), gait ? this.#direction : 1);
      if (pose === 'roll') this.#canvas.style.transform += ' rotate(' + phase + 'turn)';
    }
    if (paused || (reduced && !Number.isFinite(cycles))) return;
    if (gait || this.#toy?.active || (!reduced && this.#live &&
        (this.#press || this.#age < 1 || (this.#action && Number.isFinite(cycles))))) this.#request();
    else {
      const delay = reduced ? duration * cycles - this.#age : this.#live ? 1 / 24 : duration / 8;
      this.#timer = setTimeout(this.#request, delay * 1000);
    }
  };

  #draw(row, frame, direction) {
    const x = this.#x - this.#size * 1.1;
    const y = this.#y - this.#size * 0.95;
    this.#canvas.style.transform = `translate3d(${x}px,${y}px,0) scaleX(${direction})`;
    const index = row * 8 + frame;
    if (index === this.#drawn) return;
    this.#drawn = index;
    const cell = this.#sheet.naturalWidth / 8;
    const side = this.#canvas.width;
    const context = this.#canvas.getContext('2d');
    context.clearRect(0, 0, side, side);
    context.drawImage(this.#sheet, frame * cell, row * cell, cell, cell, 0, 0, side, side);
  }
}

if (globalThis.customElements && !customElements.get('moss-pet')) {
  customElements.define('moss-pet', MossPet);
}
