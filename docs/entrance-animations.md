# Entrance animations

Every Webora block can fade, slide or zoom in when it scrolls into view. The animation is the
`entrance` property of `wbStyle`, so it is set per device, inherited like other properties and
included in style presets and design exports.

## Value

```json
"entrance": {
  "desktop": { "effect": "fade-up", "duration": 600, "delay": 0, "easing": "ease-out", "distance": "32px" },
  "mobile":  { "effect": "none" }
}
```

| Field | Accepted | Default |
| --- | --- | --- |
| `effect` | `none`, `fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right`, `zoom-in`, `zoom-out` (required) | — |
| `duration` | integer 100–3000 (ms) | 600 |
| `delay` | integer 0–3000 (ms) | 0 |
| `easing` | `ease`, `ease-out`, `ease-in-out`, `linear` | `ease-out` |
| `distance` | `0` or 0–200 `px`, used by `fade-*` | `32px` |

Unknown keys are ignored; any invalid field makes the whole value invalid. `none` turns the
animation off for the device (and smaller devices without their own value).

The value compiles to custom properties on the block class, so devices use ordinary media queries:
`--wb-enter-name`, `--wb-enter-hide`, `--wb-enter-duration`, `--wb-enter-delay`, `--wb-enter-easing`
and `--wb-enter-distance`. Names are fixed in the compiler and values are numbers, units and listed
keywords only.

## On the site

- The renderer adds `wb-has-entrance` to a block with an `entrance` value and enqueues
  `build/entrance/index.js` (about 1.3 KB, deferred) and `build/entrance/style-index.css` (about 1 KB)
  once per request. Pages without animated blocks load neither.
- The stylesheet hides `.wb-has-entrance:not(.is-entered)` and plays `wb-enter-<effect>` on
  `.is-entered`. Keyframes set only the start, so a block animates to its own opacity and transform.
- The script observes the blocks with `IntersectionObserver` and adds `is-entered` once, when a block
  scrolls into view. Without `IntersectionObserver` every block is marked as entered at once.

## Accessibility and safety

- Hiding and animation apply only under `@media (scripting: enabled) and (prefers-reduced-motion:
  no-preference)`. Without JavaScript, or with reduced motion, blocks are visible and do not move.
- If the script never runs, a failsafe animation shows hidden blocks after 3 seconds. The script adds
  `wb-enter-js` to `<html>`, which turns the failsafe off.
- The animation plays once and never runs again on scrolling back.

## Editor

Blocks are never hidden in the editor: the front-end script is not loaded there and the hiding
class is added only when rendering on the site. The **Animation** panel in the Styles tab of every
Webora block edits the value per device; **Play** adds the classes to the block in the editor canvas
and removes them after `delay + duration`. The stylesheet with the keyframes is loaded into the
editor iframe.

## Limitations

- In classic themes block styles, including these, are printed in the footer, so blocks on the first
  screen may show for a moment before they are hidden and animated.
- Blocks added to the page later by scripts (AJAX) are not observed.
- Staggered delays for child blocks, repeat on every entry and scroll-linked animations are not
  supported.
