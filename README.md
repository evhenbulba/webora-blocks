# Webora Blocks

Responsive layout and design blocks for the WordPress block editor, with a site-wide design system.

![A landing page made of Webora blocks in the block editor](.wordpress-org/screenshot-1.png)

## Features

- **13 blocks**: Container (flex and grid), Heading, Text, Button, Image, Gallery, Icon, Accordion, Tabs, Slider, Loop Builder, Spacer and Divider, all with settings per device and hover and focus states.
- **Design System**: colors, gradients, font sizes, spacing, shadows and breakpoints for the whole site, on top of `theme.json`.
- **Style presets**: named styles with a live link to every block that uses them.
- **Pattern library**: 33 sections and 4 full pages.
- **Dynamic data**: post titles, dates, images and links inside any card layout.
- **Import and export** of the design between sites, in the admin or with WP-CLI.

| | |
| --- | --- |
| ![Layout choice in an empty Container](.wordpress-org/screenshot-2.png) | ![Webora Library](.wordpress-org/screenshot-3.png) |
| ![Design System](.wordpress-org/screenshot-4.png) | ![Landing page on the site](.wordpress-org/screenshot-5.png) |

## How it works

- **One schema, two engines.** `schema/style-schema.json` describes every style property. A PHP engine compiles it for the site and a JavaScript engine for the editor preview.
- **Styles are data.** Blocks store validated values, not CSS. Class names are hashes of the values, so blocks with the same styles share one rule.
- **Little JavaScript on the site.** Scripts of 1–3 KB load only on pages with an animation, lightbox, tabs, slider or "Load more" button.
- **Accessible.** Tabs, slider and lightbox work with a keyboard and respect reduced motion.
- **Tested.** PHPUnit, Jest and Playwright; CI runs PHP 7.4 and 8.3 with WordPress 6.6 and the latest version.

More in [docs/architecture.md](docs/architecture.md).

## Requirements

WordPress 6.6+, PHP 7.4+. Development: Node (see `.nvmrc`) and Docker.

## Development

```bash
npm install
npm run wp-env start        # http://localhost:8890 (tests site: 8891), admin / password
npm run composer -- install
npm run start               # watch build
npm run build:patterns      # regenerate patterns/ after changing src/patterns
```

## Checks

```bash
npm run lint:js && npm run lint:css && npm run lint:php
npm run test:js
npm run build && npm run test:php   # PHP tests need the build
npm run test:e2e
```

## Release build

```bash
npm run build && npm run plugin-zip && node scripts/check-zip.js webora-blocks.zip
```

## Docs

- `docs/architecture.md` — modules, rendering path, extension points
- `docs/style-engine.md` — the `wbStyle` format, value types, adding a property
- `docs/migrations.md` — versioning and migrations
- `docs/performance.md` — benchmark and how to reproduce it
- `docs/design-system.md` — design tokens, breakpoints, theme.json integration, REST API
- `docs/style-presets.md` — style presets, merge rules, REST API
- `docs/design-transfer.md` — design export and import, also with WP-CLI
- `docs/entrance-animations.md` — entrance animations on scroll
- `docs/container-link.md` — linking a whole container (clickable cards)
- `docs/gallery-lightbox.md` — Advanced Gallery and the image lightbox
- `docs/loop-builder.md` — Loop Builder, "Load more", posts as slides and dynamic data
- `docs/pattern-library.md` — bundled patterns and the Webora Library
- `docs/accordion-tabs.md` — Accordion, Tabs and FAQ structured data
- `docs/slider.md` — Slider (carousel) with arrows, dots and autoplay
- `docs/icons.md` — Lucide and custom SVG icons

## License

GPL-2.0-or-later, see [LICENSE](LICENSE). Icons: [Lucide](https://lucide.dev), ISC License.
