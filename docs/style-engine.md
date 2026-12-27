# Webora Style Engine

## The `wbStyle` attribute

Every Webora block stores its styles in one attribute, `wbStyle` (`style` is reserved by core).
Values are stored per property, then per device; only values that were set are stored.

```json
{
  "version": 1,
  "values": {
    "display":             { "desktop": "grid" },
    "gridTemplateColumns": { "desktop": "repeat(3, 1fr)", "mobile": "1fr" },
    "gap":                 { "desktop": { "row": "var:preset|spacing|40", "column": "24px" } },
    "padding":             { "desktop": { "top": "32px", "bottom": "32px" }, "mobile": { "top": "16px" } }
  },
  "states": {
    "hover": { "backgroundColor": { "desktop": "#111111" } }
  }
}
```

Unknown keys and invalid values are kept in the attribute and skipped when compiling, so newer
versions or extensions can still read them.

## Devices and inheritance

Desktop-first: desktop has no media query, tablet uses `@media (max-width: 1024px)`, mobile uses
`@media (max-width: 767px)` by default. A device without a value inherits through the cascade. Each
side of padding, margin, radius and border inherits independently.

Breakpoints live in the schema and are read by both PHP and JS. The widths saved under Design
System → Breakpoints (`DesignSystem\Breakpoints`, see `docs/design-system.md`) replace the schema
values in `Schema::get()` before the `webora_blocks_style_schema` filter, so a filter can still
override them. The editor gets the same schema (`window.weboraBlocksStyleSchema`). The style hash
includes the breakpoints: after a change every style gets a new class and new CSS, and saved posts
need no update because the class is added at render time.

## States

`hover` compiles to `:hover`, `focus` to `:focus-visible`. Only properties with `"states": true`
in the schema accept state values (colors, backgrounds, overlay, border, shadow). Block parts declare
their own states, such as `open` or `active` (see "Block parts").

## Overlay

Properties with `"target": "::before"` compile to `<selector>::before`. The renderer adds
`wb-has-overlay`, whose base CSS makes the block `position: relative; isolation: isolate` and puts
`::before` at `z-index: -1`: above the block background, below its content.

## Targets

Properties may set `"target"` to one of `schema.targets`: `::before` (overlay),
` a:where(:not(.wp-element-button))` (links inside the block, but not buttons — the same exclusion
core uses) and the same with `:hover`, ` img` (the image inside the block) and ` svg` (the icon inside
the block). Compilers skip properties whose target is not declared, so a schema filter
cannot inject arbitrary selectors; a filter that adds a property with a new target must also add the
target to `targets`, otherwise the property is skipped without a warning. Only `::before` adds the `wb-has-overlay` class.

## Block parts

A block can style inner elements, not only its root. It declares them in `block.json` under
`supports.webora.parts`:

```json
"supports": {
	"webora": {
		"parts": {
			"header": {
				"label": "Headers",
				"selector": " > .wp-block-webora-accordion-item > .wp-block-webora-accordion-item__header",
				"states": {
					"hover": " > .wp-block-webora-accordion-item > .wp-block-webora-accordion-item__header:hover",
					"open": " > .wp-block-webora-accordion-item[open] > .wp-block-webora-accordion-item__header"
				},
				"panels": [ "typography", "color", "spacing", "border" ]
			}
		}
	}
}
```

Values go to `wbStyle.parts.<name>`, with the same shape as the root (`values`, `states`):

```json
{ "version": 1, "parts": { "header": { "states": { "open": { "color": { "desktop": "#ff0000" } } } } } }
```

- `selector` and each state selector are appended to the block's class (`.wb-<hash>`). A state is a
  full selector of the part, so it may depend on an ancestor (`[open]`). Parts have only the states
  they declare; the root keeps the schema states.
- Selectors must match `^[ a-z0-9_>.:()\[\]="-]+$`: one selector, no lists, blocks or escapes.
  Part and state names match `^[a-z][a-z0-9-]*$`. Invalid declarations are ignored
  (`Parts::normalize()` in PHP, `normalizeParts()` in JS).
- Parts compile after the root, in declaration order; `when` conditions read the part's own values.
  `entrance` and `::before` properties are skipped in parts.
- Undeclared parts stay in the attribute but are not compiled. `Sanitizer::filter()` (presets,
  design files) keeps parts without checking declarations.
- The hash includes the declarations of the parts a style uses; styles without parts keep their
  hashes.
- Presets merge parts by name, like the root.
- `label` and `panels` are for the inspector: **Styles → Style element** picks the block or a part.
  Panel keys: `typography`, `color`, `spacing`, `border`, `layout` (`justifyContent`, `gap`), `icon`
  (`fontSize` as the icon size), `size` (`width`, `height`).

Shared fixtures: `tests/fixtures/style/parts*.json`, `tests/fixtures/merge/parts.json`.

## Typography

`color`, `fontFamily` (`var:preset|font-family|slug` only — fonts come from theme.json and the
WordPress Font Library), `fontSize` (length or `var:preset|font-size|slug`), `fontWeight`
(`100`–`900`), `fontStyle`, `lineHeight` (unitless 0.5–5), `letterSpacing`, `textAlign`,
`textTransform`, `textDecoration` (with states), `linkColor`, `linkHoverColor`.
Without values a block keeps the theme's typography.

## Base styles

`schema/base-styles.json` holds variant styles per block (`modifier` + `wbStyle`). They compile to
`:root :where(<block root><modifier>)` and are printed once per request, before user rules, in the
same late `<style>`. Filter: `webora_blocks_base_styles`.

## Style presets

A block may link a style preset (`wbPreset`). The preset style is merged under the block's own
`wbStyle` before hashing (`Stylesheet::merge()` in PHP, `merge()` in JS, shared fixtures in
`tests/fixtures/merge/`), so the compiler and the hash cache work as for any other style.

See `docs/style-presets.md` for the merge rules, the editor panel and the REST API.

## Value types

| Type | Accepted |
| --- | --- |
| `length` | number + `px em rem % vw vh svh dvh`, `0`, keywords listed on the property, preset tokens listed in `tokens`; negative only with `"negative": true` |
| `color` | `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()/rgba()/hsl()/hsla()` with numeric arguments, `transparent`, `currentColor`, `var:preset\|color\|slug` |
| `enum` | exact values listed on the property |
| `number` | number within `min`/`max`, `integer` if set |
| `span` | integer 1–12 (`span N`), `auto`, `full` (`1 / -1`) |
| `gridTracks` | `fr`, lengths, `auto`, `min-content`, `max-content`, `minmax(a, b)`, `repeat(n \| auto-fill \| auto-fit, …)` without nesting, up to 12 tracks |
| `gradient` | `linear-gradient()`/`radial-gradient()` with an optional direction and two or more color stops, or `var:preset\|gradient\|slug` |
| `image` | `{ "id": 5, "url": "https://…" }`, http(s) only, no quotes, spaces or parentheses |
| `border` | `{ "width", "style", "color" }` per side |
| `preset` | only `var:preset\|<type>\|slug` of the configured type |
| `ratio` | `<int>/<int>` (both > 0) or `auto`; output without spaces |
| `transform` | object: `translateX`, `translateY` (length, negative allowed), `rotate` (−360…360, deg), `scale` (0…3) → `translate(x, y) rotate(…deg) scale(…)` |
| `filter` | object: `blur` (0–50 px), `brightness`, `contrast`, `saturate` (0–200 %), `grayscale` (0–100 %) |
| `transition` | integer 0–3000 (ms) → transition of color, background-color, border-color, box-shadow, transform, filter, opacity |
| `entrance` | `{ effect, duration?, delay?, easing?, distance? }` → custom properties `--wb-enter-*` (see `docs/entrance-animations.md`) |

Any string containing `; { } < > \`, `/*`, `javascript:`, `expression(` or `url(` is rejected before
type validation. `calc()` and free-form CSS are not accepted.

Preset tokens use the core format: `var:preset|spacing|40` → `var(--wp--preset--spacing--40)`, so
theme.json presets work without plugin code.

## Types with several declarations

Most types compile to one declaration named by the property's `css`. A type may instead validate to a
set of declarations (`entrance` returns the `--wb-enter-*` custom properties); `Compiler::expand()` and
`expand()` in JS print such a set as it is, the way sides are expanded. The names come from the
validator, never from stored data.

## Custom properties

A property whose `css` is a custom property sets a variable for the block's own CSS instead of a
CSS property. The slider uses two (see `docs/slider.md`):

| Property | CSS | Type |
| --- | --- | --- |
| `slidesPerView` | `--wb-slides` | `number`, whole, 1–6 |
| `slideGap` | `--wb-slide-gap` | `length` with `spacing` tokens |

They compile per device like any other property, for example
`.wb-1a2b3c4d{--wb-slides:3;--wb-slide-gap:24px;}` and `@media (max-width: 767px){…{--wb-slides:1;}}`
(fixture `tests/fixtures/style/slider.json`).

## Adding a property

1. Add it to `schema/style-schema.json` (order matters: it is the declaration order in the CSS).
2. A new value type needs a validator in `includes/StyleEngine/Validator.php` **and**
   `src/style-engine/validators.js`, with the same test cases in `ValidatorTest.php` and `validators.test.js`.
3. Add a fixture to `tests/fixtures/style/` — it runs in PHPUnit and Jest; both must produce the same CSS.
4. For an `enum`, add labels for its values in `src/controls/labels.js` (a test checks every value has one).
5. Add `<StyleControl prop="…" label={ __( '…', 'webora-blocks' ) } />` to the block's inspector.
6. If existing CSS output changes for the same data, increase `compilerVersion`.
