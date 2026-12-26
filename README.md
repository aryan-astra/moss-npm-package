# Moss for the web

[Play with all 18 pets](https://getmoss.pages.dev/)

Add a pet to your page or give it a playground of its own. All 18 pets come in `original` and `anime` styles. In v0.3.0 every companion is drawn live on canvas. Each animal has its own gait, from Clover’s hops to Inky’s eight moving arms. They track your pointer with their eyes, lean into turns and roll when you scroll.

## Use the hosted module

Paste both lines into the body of your page.

```html
<script type="module" crossorigin="anonymous" src="https://getmoss.pages.dev/v0.3.0/moss-pet.js"></script>
<moss-pet pet="ducky" variant="anime" size="80" yarn></moss-pet>
```

Move the pointer or tap a destination to lead your pet. Click or tap nearby for a pat, or rub the pointer across its face for dizzy eyes. Your pet naps after 15 seconds of inactivity. Clicks pass through the pet to the page.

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
- **Artwork** — The drawing functions render directly at the display resolution. No sprite sheets or image URLs are needed. Earlier embeds can keep their versioned script URL. When switching to v0.3.0 you can remove `asset-base`.
- **Audio** — If you enable sound, make sure the build resolves `./sounds/*.mp3` relative to the emitted JavaScript module. If the bundler leaves these URLs unchanged, copy `sounds/` beside that module.

## Confine the pet to a container

```html
<section style="position:relative;min-height:380px;overflow:hidden">
  <moss-pet id="buddy" pet="midnight" mode="local" size="100" yarn sound></moss-pet>
</section>
<button type="button" id="hello">Say hello</button>
<button type="button" id="pause">Pause</button>
<script type="module">
  import 'https://getmoss.pages.dev/v0.3.0/moss-pet.js';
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

Pet names are `ducky`, `midnight`, `snorlax`, `moss`, `pip`, `lark`, `inky`, `clover`, `puck`, `waffle`, `maple`, `ember`, `boba`, `soot`, `skipper`, `ayush`, `pipkin` and `bramble`.

Change options with `setAttribute()`. Remove a boolean attribute to turn it off. Even `sound="false"` enables sound.

## Methods and events

- `play(action)` plays `'pat'`, `'dizzy'`, `'wave'`, `'dance'` or `'roll'` and resumes following. `'sleep'` and `'idle'` hold a pose. Unknown actions throw a `RangeError`.
- `follow()` clears the current action. `home()` also resets the pet and ball to their starting positions.
- `toss()` launches the ball when `yarn` is present and motion is enabled.
- `pause()` and `resume()` set and remove `paused`.

All events bubble across shadow boundaries. Read their data from `event.detail`.

| Event | Detail |
| --- | --- |
| `moss-ready` | `{ pet, variant, src }` with an empty `src` for live pets |
| `moss-error` | `{ pet, variant, src, message }` for invalid selections |
| `moss-action` | `{ action }` when a reaction starts |
| `moss-yarn` | `{ event }` with `'grab'`, `'throw'`, `'bat'` or `'rest'` |

## Development

Run `npm test` with a modern Node.js installation. Run `npm pack --dry-run` to inspect the distributable. The JavaScript and type declarations need no build step.

`art/companions.js` maps every identifier to its drawing function. Each receives a continuous pose from `art/motion.js`. Tests check the paths at successive 120 Hz samples in both styles. The Windows build uses the same drawing functions with native path rendering.

MIT licensed. Keep the [license notice](LICENSE) with redistributed copies.
