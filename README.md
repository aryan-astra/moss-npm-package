# Moss for the web

[Play with all 16 pets](https://moss-web.pages.dev/) · [Website source](https://github.com/aryan-astra/Moss-Web) · [Windows companion](https://github.com/aryan-astra/Moss)

Add one companion to a page or confine it to a playground. Move the pointer to lead it, click or tap near it for a pat, or rub quickly from side to side for dizzy eyes. The pet naps after 15 seconds without movement.

## Use the hosted module

Paste both lines inside the body of a page that allows external module scripts. No framework or account is required.

```html
<script type="module" src="https://moss-web.pages.dev/v0.1.0/moss-pet.js"></script>
<moss-pet pet="soot" variant="anime" size="80"></moss-pet>
```

The module loads one transparent WebP sheet for the selected pet and style. It makes no analytics calls, plays no audio and never replaces the pointer. The visual layer lets clicks pass through. For strict content policies, allow the asset and module origins in your page's image and script policies, or serve the files yourself.

## Install from GitHub

This preview is installable from GitHub. The scoped name below is the module's import name. There is no dependency on a public npm registry release.

```sh
npm install --allow-remote=root https://codeload.github.com/aryan-astra/moss-npm-package/tar.gz/refs/heads/main
```

```js
import '@aryan-astra/moss-pet';
```

The command uses npm 12's per-command opt-in for a direct tarball dependency. On earlier versions omit `--allow-remote=root`. For repeatable deployments use your lockfile or replace `refs/heads/main` in the install URL with a commit ID.

When bundling, copy the package's `assets` directory to a public folder and set `asset-base="/moss/assets/"`. Alternatively, serve `moss-pet.js` and its sibling `assets/` intact. Importing on the server does not register a browser element. Only load one version in a document.

## Confine the pet to a container

```html
<section style="position:relative;min-height:380px;overflow:hidden">
  <moss-pet id="buddy" pet="ayush" mode="local" size="100"></moss-pet>
</section>
<button id="hello">Say hello</button>
<script type="module">
  import 'https://moss-web.pages.dev/v0.1.0/moss-pet.js';
  const buddy = document.querySelector('#buddy');
  document.querySelector('#hello').onclick = () => buddy.play('wave');
  buddy.addEventListener('moss-action', event => console.log(event.detail.action));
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
| `paused` | absent | Boolean. Remove the attribute to resume. |
| `reduced-motion` | absent | Boolean. System reduced motion also enables this. |
| `asset-base` | sibling `assets/` | URL relative to the page, or absolute URL |

Pet names are `snorlax`, `moss`, `pip`, `lark`, `inky`, `clover`, `puck`, `waffle`, `maple`, `ember`, `boba`, `soot`, `skipper`, `ayush`, `pipkin` and `bramble`.

Use `setAttribute` to change an option. Call `play('pat')`, `play('dizzy')`, `play('wave')` or `play('dance')` to play a reaction and resume following. `play('sleep')` and `play('idle')` hold a pose. Use `follow()`, `pause()` and `resume()` to control it. All events bubble across the shadow boundary.

- `moss-ready` reports `{ pet, variant, src }` after the sheet loads.
- `moss-error` includes a `message` if a pet, style or asset fails.
- `moss-action` reports `{ action }` when a gesture or API request starts.

On touchscreens, tap to set a destination or pat a nearby companion. Scroll and form gestures keep their normal behavior. Offer visitors a visible pause control for persistent motion.

## Development

Run `npm test` with a modern Node.js installation. Run `npm pack --dry-run` to inspect the distributable. The JavaScript and type declarations need no build step.

The checked-in sheets contain 64 poses each, generated from the Moss 2.4.0 Windows renderer. To regenerate them on Windows with a compatible local Moss 2.4.0 source tree, build its Release configuration and run `tools/art/export.ps1 -Moss <path-to-Moss>` with .NET 8 and FFmpeg on PATH. Consumers only need the checked-in assets. Each sheet is an 8 × 8 grid with 192 px cells. In order, the rows are idle, walk, run, pat, wave, sleep, dizzy and dance.

MIT licensed. Keep the [license notice](LICENSE) with redistributed copies.
