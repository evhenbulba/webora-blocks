# Slider

**Slider** (`webora/slider` with `webora/slide`) is a carousel of slides made of any blocks. It is a
CSS scroll-snap strip: swipe, touchpad scrolling, momentum and keyboard scrolling come from the
browser. A small script (about 3 KB, loaded only on pages with a slider) adds arrows, dots, looping
and autoplay. Without the script the slider stays a scrollable strip and shows no controls.

Slides, arrows and dots are styled from the slider through **block parts**, including the active
dot (see "Block parts" in `docs/style-engine.md`).

## Settings

**Settings → Slider**:

| Setting | Attribute / property | Default | Effect |
| --- | --- | --- | --- |
| Content | inner blocks | Slides | **Slides** made of any blocks, or **Posts** of a Loop Builder |
| Slides per view | `wbStyle` `slidesPerView` | 3 / 2 / 1 (desktop / tablet / mobile) | Whole number 1–6, per device |
| Gap | `wbStyle` `slideGap` | 24px / — / 16px | Length or spacing token, per device |
| Arrows | `arrows` | `sides` | `sides`, `below` or `none` |
| Dots | `dots` | `true` | One dot per position |
| Loop | `loop` | `true` | Next on the last position goes to the first, Previous on the first goes to the last |
| Autoplay | `autoplay` | `false` | Moves forward on a timer, always wrapping around |
| Interval (seconds) | `interval` | `5000` (ms) | 2–15 seconds; out-of-range values are clamped |
| Label | `label` | `""` | Accessible name of the carousel; empty → "Carousel" |

`slidesPerView` and `slideGap` are style properties: they compile to the custom properties
`--wb-slides` and `--wb-slide-gap` on the slider, and the base CSS sizes each slide as
`(100% − (slides − 1) × gap) / slides`. Device preview, presets and design files handle them like
any other property.

With **Arrows: On the sides**, above the phone breakpoint (from 768px by default, see Design
System → Breakpoints) the slider keeps a 56px gutter on each side for the arrows; on phones the arrows join the row below the track. **Below** puts arrows and dots in one
row under the track.

New sliders start with three slides holding an Advanced Text block. **Add slide** under the track
appends one. Selecting a block inside a slide scrolls the track to that slide; the arrows in the
editor scroll by one slide.

## Posts as slides

**Content: Posts** replaces the slides with a Loop Builder (nine latest posts, the default card);
**Content: Slides** brings back three empty slides. The switch asks first when the slides have
content. A slider holds either slides or one Loop Builder, and **Add slide** is hidden with posts.

On the site every post is a slide (`wp-block-webora-slide wb-loop__item`), so the renderer labels
them "N of M" and the slide part styles them. In the editor the cards sit in one row, one slide wide
each. The query, card template and dynamic data are the Loop Builder's (`docs/loop-builder.md`);
its layout and pagination settings are hidden.

## Parts and states

| Part | Element | States | Panels |
| --- | --- | --- | --- |
| Slides (`slide`) | `.wp-block-webora-slide` | Hover | Color, Border, Spacing |
| Arrows (`arrow`) | `.wb-slider__arrow` | Hover, Focus | Icon size, Color, Border, Spacing |
| Dots (`dot`) | `.wb-slider__dot` | Hover, Focus, Active | Color, Border, Size |

Each slide also has its own `wbStyle` (color, border, spacing). The arrow and dot selectors are not
limited to direct children (`.wb-<hash> .wb-slider__arrow`), so a slider nested in a slide with the
same preset shares their look.

## Markup

The saved markup is the track with the slides:

```html
<div class="wp-block-webora-slider">
	<div class="wb-slider__track">
		<div class="wp-block-webora-slide">…</div>
	</div>
</div>
```

The renderer (`Rendering\Slider`) adds the ARIA attributes and the controls with translated labels:

```html
<div class="wp-block-webora-slider wb-1a2b3c4d wb-slider--arrows-sides" role="region" aria-roledescription="carousel" aria-label="Customer reviews" data-wb-loop data-wb-autoplay="5000">
	<div class="wb-slider__track" id="wb-slider-1-track" tabindex="0" aria-live="off">
		<div class="wp-block-webora-slide" role="group" aria-roledescription="slide" aria-label="1 of 5">…</div>
	</div>
	<div class="wb-slider__controls">
		<button type="button" class="wb-slider__arrow wb-slider__arrow--prev" aria-controls="wb-slider-1-track" aria-label="Previous slide"><svg …/></button>
		<button type="button" class="wb-slider__arrow wb-slider__arrow--next" aria-controls="wb-slider-1-track" aria-label="Next slide"><svg …/></button>
		<div class="wb-slider__dots" data-wb-label="Go to slide %d"></div>
		<button type="button" class="wb-slider__pause" aria-controls="wb-slider-1-track" aria-label="Pause" data-wb-play-label="Play">
			<span class="wb-slider__icon wb-slider__icon--pause"><svg …/></span>
			<span class="wb-slider__icon wb-slider__icon--play"><svg …/></span>
		</button>
	</div>
</div>
```

- The track ID starts with the block's anchor when it has one (`<anchor>-track`), otherwise
  `wb-slider-<n>-track`.
- Arrows (Lucide `chevron-left` / `chevron-right`) and the dots container are left out when turned
  off; the pause button is added only with autoplay. A slider with one slide gets no controls, no
  `data-wb-loop` and no `data-wb-autoplay`.
- The script builds the dots, because their number depends on the slides per view of the current
  screen: positions = slides − slides per view + 1. They are rebuilt when that changes.
- Nested sliders are independent: the renderer and the script look only at the slider's own track,
  slides and controls.

## Keyboard and accessibility

The slider follows the WAI-ARIA Carousel pattern: a labelled `region` with
`aria-roledescription="carousel"`, slides as `group`s labelled "N of M".

| Key | Action |
| --- | --- |
| ← / → (track focused) | Scrolls the track; scroll snapping settles on a slide |
| Home / End (track focused) | First / last position |
| Tab | Moves through links in the slides, then the arrows, dots and pause button |

Arrows and dots are buttons with labels. Without loop, Previous is disabled on the first position
and Next on the last. The active dot has `aria-current="true"`.

## Autoplay

Autoplay meets WCAG 2.2.2 (Pause, Stop, Hide):

- It is off by default and never starts when the visitor asks for reduced motion
  (`prefers-reduced-motion: reduce`); the pause button then offers **Play**.
- It pauses while the pointer is over the slider, while focus is inside it, while the browser tab
  is hidden and while the slider is off screen.
- The pause button is always shown while autoplay is on. After the visitor stops autoplay, hovering
  or focusing does not restart it; only **Play** does.
- The track has `aria-live="off"` while autoplay runs and `polite` otherwise, so screen readers are
  not interrupted by automatic changes.

Smooth scrolling is used only with `prefers-reduced-motion: no-preference`.

## Limits

- No fade, 3D or parallax effects.
- Looping rewinds to the first slide; there are no cloned slides for a seamless loop (no duplicate
  content or links for screen readers and search engines).
- No thumbnail navigation, synced sliders or vertical slider.
- A slider of posts shows one page of its query: there is no "Load more" for slides.
