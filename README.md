# Moss for the web

[Play with all 40 pets](https://getmoss.pages.dev/)

Add a pet to your page or give it a playground of its own. Every companion is drawn live on canvas in `original` or `anime` style. Try Midnight’s walk, Clover’s paired hops and Inky’s rippling arms. Pets watch your pointer, lean into turns, reach for clicks and roll when you scroll. In v0.5.0 each planted paw remembers where it landed as the pet turns or brakes.

## Use the hosted module

Paste both lines into the body of your page.

```html
<script type="module" crossorigin="anonymous" src="https://getmoss.pages.dev/v0.5.0/moss-pet.js"></script>
<moss-pet pet="midnight" size="80" yarn></moss-pet>
```

Move the pointer or tap a destination to lead your pet. Click or tap nearby for a pat. Rub the pointer gently across its face for a purr, or shake it quickly for dizzy eyes. Your pet stretches, then naps after 15 seconds of inactivity. Clicks pass through the pet to the page.

With `yarn`, drag and flick the ball or tap it to toss. It bounces off edges, trails a loose thread and gradually slows down. Your pet chases it and can bat it once per throw. With the ball focused, press Enter or Space to toss it and Escape to put it back.

Sound is off by default. Add `sound` for quacks, purrs, trills, taps and rolls. Browsers may block playback until the visitor interacts with the page.

## Install from GitHub

Install the GitHub tarball directly. This works without a public npm registry release.

```sh
npm install --allow-remote=root https://codeload.github.com/aryan-astra/moss-npm-package/tar.gz/refs/heads/main
```

The command uses npm 12's per-command opt-in for a direct tarball dependency. On earlier versions omit `--allow-remote=root`. For repeatable deployments use your lockfile or replace `refs/heads/main` in the install URL with a commit ID.

For a bundled app, replace the hosted script with this import in your browser entry point. Load only one version per document.

```js
import '@aryan-astra/moss-pet';
```

### Bundling and self-hosting

- **JavaScript** — Let your bundler follow the imports into `art/*.js`. If serving the files directly, keep `moss-pet.js` alongside the complete `art/` and `sounds/` directories.
- **Artwork** — The drawing functions render directly at the display resolution. No sprite sheets or image URLs are needed. Earlier embeds can keep their versioned script URL. When switching from a sprite release, remove `asset-base`.
- **Audio** — The player in `art/sound.js` resolves `../sounds/*.mp3` against its own module URL. If your bundler leaves those URLs unchanged, copy `sounds/` one directory above the emitted audio module.

## Confine the pet to a container

```html
<section style="position:relative;min-height:380px;overflow:hidden">
  <moss-pet id="buddy" pet="midnight" mode="local" size="100" yarn sound></moss-pet>
</section>
<button type="button" id="hello">Say hello</button>
<button type="button" id="pause">Pause</button>
<script type="module">
  import 'https://getmoss.pages.dev/v0.5.0/moss-pet.js';
  const buddy = document.querySelector('#buddy');
  const pause = document.querySelector('#pause');
  document.querySelector('#hello').onclick = () => buddy.play('wave');
  pause.onclick = () => {
    const paused = buddy.toggleAttribute('paused');
    pause.textContent = paused ? 'Resume' : 'Pause';
  };
</script>
```

## Attributes

| Attribute | Default | Accepted values |
| --- | --- | --- |
| `pet` | `snorlax` | A name from the list below |
| `variant` | `original` | `original`, `anime` |
| `mode` | `page` | `page` follows inside the viewport. `local` uses the positioned parent. |
| `size` | `80` | 32–220, approximate CSS pixels, limited by available space |
| `speed` | `1` | 0.4–2, chase speed multiplier |
| `hue` | `0` | −180 to 180 degrees, affects the entire pet |
| `home-y` | `0.5` | Starting height from `0` (top) to `1` (bottom), adjusted to keep the pet in bounds |
| `yarn` | absent | Adds a throwable ball |
| `sound` | absent | Enables sound effects |
| `paused` | absent | Pauses animation, yarn and audio |
| `reduced-motion` | absent | Uses still poses and disables chasing and throws. Also honors the system preference. |

| Group | Values for `pet` |
| --- | --- |
| Cats | `midnight`, `snorlax`, `soot`, `persian`, `sphynx`, `bengal`, `ragdoll`, `munchkin`, `shorthair`, `bobtail`, `fold` |
| Dogs | `pip`, `spitz`, `collie`, `terrier`, `pug`, `dachshund`, `retriever` |
| Birds | `ducky`, `ayush`, `puck`, `waffle`, `skipper`, `lark` |
| Wild | `tiger`, `lion`, `wolf`, `capybara`, `maple`, `ember`, `boba` |
| Small | `moss`, `clover`, `inky`, `pipkin`, `bramble`, `hermit`, `frog`, `axolotl`, `hamster` |

The package exports a typed catalog for building pickers. For example, `petLabels.collie` gives “Border Collie”.

```js
import { petNames, petLabels, petGroups } from '@aryan-astra/moss-pet';
const cats = petGroups.cats.map(id => ({ id, name: petLabels[id] }));
```

Change options with `setAttribute()`. Remove a boolean attribute to turn it off. Even `sound="false"` enables sound.

## Methods and events

- `play(action)` plays `'pat'`, `'dizzy'`, `'wave'`, `'dance'`, `'jump'`, `'speak'` or `'roll'` and resumes following. `'sleep'`, `'busy'` and `'idle'` hold a pose. Unknown actions throw a `RangeError`.
- `sleeping` reports whether your pet is asleep, including automatic naps.
- `follow()` clears the current action. `home()` also resets the pet and ball to their starting positions.
- `toss()` launches the ball when `yarn` is present and motion is enabled.
- `pause()` and `resume()` set and remove `paused`.

All events bubble across shadow boundaries. Read their data from `event.detail`.

| Event | Detail |
| --- | --- |
| `moss-ready` | `{ pet, variant, src }` with an empty `src` for live pets |
| `moss-error` | `{ pet, variant, src, message }` for invalid selections |
| `moss-action` | `{ action }` when a reaction starts |
| `moss-sleep` | `{ sleeping }` on entering or leaving a nap |
| `moss-yarn` | `{ event }` with `'grab'`, `'throw'`, `'bat'` or `'rest'` |

## Development

Run `npm test` with a modern Node.js installation. Run `npm pack --dry-run` to inspect the distributable. The JavaScript and type declarations need no build step.

`art/companions.js` maps every identifier to its drawing function. Each receives a continuous pose from `art/motion.js`. Tests check the paths at successive 120 Hz samples in both styles. The Windows and Android apps in [Moss](https://github.com/aryan-astra/Moss) use the same drawing functions.

MIT licensed. Keep the [license notice](LICENSE) with redistributed copies.
