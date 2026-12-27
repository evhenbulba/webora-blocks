# Icons

Webora Blocks uses [Lucide](https://lucide.dev) icons (ISC license) from the `lucide-static` npm package,
and custom SVG icons uploaded on the site (see "Custom icons" below).

## Data

`npm run build` runs `scripts/build-icons.js`, which writes:

- `icons/index.json` — every icon's tags and geometry; the editor loads it only when an icon is shown or picked.
- `icons/svg/<name>.icon.json` — one icon's geometry; PHP reads only the icons a page uses.

`icons/` is generated (not in git) and shipped in the plugin ZIP.

## Rendering

Blocks store only the icon name (`^[a-z0-9-]+$`) in the block comment. On the server,
`Icons::svg()` builds the SVG from data: only `path`, `circle`, `line`, `polyline`, `polygon`,
`rect`, `ellipse`; only geometry attributes plus `fill` (`currentColor`/`none`); every value escaped.
Icons use `currentColor` and `1em`, so the text color and font size style them.
Without a label an icon is decorative (`aria-hidden`); with a label it gets `role="img"` and `aria-label`.

The editor renders the same data with the same allowlist (`src/icons/icon-svg.js`).

## Updating Lucide

1. `npm install --save-dev --save-exact lucide-static@<version>`
2. `npm run build`
3. Run the tests. Icons renamed or removed by Lucide render nothing; their blocks keep their markup.

## Custom icons

The icon picker of Advanced Icon and Button has two tabs, **Lucide** and **Custom**. On **Custom**,
users who can edit theme options (`edit_theme_options`) upload an SVG file (**Upload SVG**), rename
and delete icons; everyone who edits posts can pick them. Blocks store the name `custom:<slug>`, so
a renamed icon keeps working and a deleted one renders no icon (the block itself stays valid).

### What is kept

The file is not stored. `Icons\SvgSanitizer` reads it and keeps only geometry:

- elements `path`, `circle`, `line`, `polyline`, `polygon`, `rect`, `ellipse` and `g` (up to 8 levels);
- coordinates and sizes, `d`, `points`, `transform` (`matrix`, `translate`, `scale`, `rotate`,
  `skewX`, `skewY`), `fill-rule`, `clip-rule`, stroke width, caps and joins, opacities;
- every color becomes `currentColor` (`none` stays), so the icon takes the text color.

Everything else is dropped: scripts, `style` elements and attributes, event handlers, links,
`<use>`, images, text, gradients, masks, clip paths and filters. Files with a `DOCTYPE` or
`ENTITY` are refused before parsing, and a DTD found after parsing (another encoding) too. Rendering
checks every tag and value again, and the icon is printed only through `Icons::svg()`.

| Limit | Value |
| --- | --- |
| File size | 100 KB |
| Elements | 1000 |
| Data of one icon | 50 KB |
| Icons on a site | 200 |

### Rendering

The icon keeps the `viewBox` of the file (or `0 0 width height`) and is `1em` × `1em`:

```html
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 16" width="1em" height="1em" fill="currentColor" class="wb-icon wb-icon--custom" aria-hidden="true" focusable="false">…</svg>
```

A file whose root has `fill="none"` and a `stroke` is an outline icon: it is drawn with
`stroke="currentColor"` and the stroke width, caps and joins of its root. Other files are filled with
`currentColor`.

### Storage and REST

Icons live in the `webora_blocks_custom_icons` option (not autoloaded; removed on uninstall) as
`{ slug, label, viewBox, mode, stroke?, nodes }`. Uploading needs the PHP DOM extension; without it
the upload fails with `webora_svg_unsupported`, while saved icons still render.

| Method and path | Permission | Body | Response |
| --- | --- | --- | --- |
| `GET /webora-blocks/v1/custom-icons` | `edit_posts` | — | icons |
| `POST /webora-blocks/v1/custom-icons` | `edit_theme_options` | `{ label, svg }` | the icon (`201`) |
| `PATCH /webora-blocks/v1/custom-icons/<slug>` | `edit_theme_options` | `{ label }` | the icon |
| `DELETE /webora-blocks/v1/custom-icons/<slug>` | `edit_theme_options` | — | `{ deleted, slug }` |

Errors: `400 webora_svg_invalid`, `webora_svg_empty`, `webora_svg_too_large`,
`webora_svg_unsupported`, `webora_icons_limit`; `404 webora_icon_not_found`.

Custom icons are part of the design export and import, on the Import & Export screen and in WP-CLI
(`docs/design-transfer.md`).
