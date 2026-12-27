# Architecture

Webora Blocks adds its own blocks (`webora/*`) to the standard block editor. Content is stored
as regular block markup in post content; there are no custom tables.

## Modules

| Module | Location | Responsibility | Depends on |
| --- | --- | --- | --- |
| Style schema | `schema/style-schema.json` | Properties, CSS names, value types, devices, breakpoints, states. Single source of truth for PHP and JS | — |
| Style Engine (PHP) | `includes/StyleEngine/` | `Migrator` → `Sanitizer` (+ `Validator`) → `Compiler` → `Stylesheet` (hash, cache, output) | schema |
| Style Engine (JS) | `src/style-engine/` | Same validation and compilation for the editor preview | schema |
| Core | `includes/Core/` | `Plugin` (wiring), `BlockRegistry`, `Assets` (editor only) | — |
| Rendering | `includes/Rendering/Renderer.php` | Shared `render_callback`: adds the `wb-<hash>` class, queues CSS | Style Engine |
| Editor | `src/editor/` | Device sync with the preview, style context, preview CSS | Style Engine (JS) |
| Editor helpers | `src/editor/use-webora-block.js`, `use-editor-style.js` | Migrated `wbStyle`, device sync, preview CSS in the iframe head | Style Engine (JS) |
| Design System | `includes/DesignSystem/` | Token validation and storage, theme.json integration, breakpoints (`Breakpoints`), REST | Style Engine validators |
| Style presets | `includes/StylePresets/`, `src/presets/` | Preset storage, REST, editor store and panel | Style Engine |
| Entrance animations | `src/entrance/`, `includes/Core/EntranceAssets.php` | Front script and styles, loaded only with animated blocks | Style Engine |
| Dynamic data | `includes/Rendering/Dynamic.php`, `src/dynamic/` | Post data in Webora blocks (`wbDynamic`) | Rendering |
| Loop Builder | `includes/Rendering/Loop.php`, `src/blocks/loop/`, `src/loop-more/` | Query, card template per post, pagination, "Load more" script, posts as slides in a slider | Rendering, Dynamic data |
| Patterns | `includes/Patterns/`, `src/patterns/`, `src/library/`, `patterns/` | Bundled patterns (generated from block trees), Webora Library window | Blocks, Dynamic data |
| Block parts | `includes/StyleEngine/Parts.php`, `src/style-engine/parts.js`, `src/controls/element-styles.js` | Inner elements of a block styled by `wbStyle.parts`, with their own states | Style Engine |
| Accordion and tabs | `includes/Rendering/{Accordion,FaqSchema,Tabs}.php`, `src/blocks/{accordion,accordion-item,tabs,tab}/` | Accordion decorators and FAQ JSON-LD, tab list and ARIA state of panels, tabs view script | Rendering, Block parts |
| Slider | `includes/Rendering/Slider.php`, `src/blocks/{slider,slide}/` | Carousel ARIA, slide labels and controls at render time, slider view script (dots, loop, autoplay) | Rendering, Block parts |
| Lightbox | `src/lightbox/`, `includes/Rendering/Lightbox.php`, `includes/Core/LightboxAssets.php` | Lightbox triggers and dialog, loaded only with lightbox images | Rendering |
| Design transfer | `includes/DesignTransfer/`, `src/admin/transfer*.js` | Design file export, import preview and merge; WP-CLI commands (`Cli`) | Design System, Style presets |
| Icons | `includes/Icons/`, `src/icons/` | Lucide and custom icons: SVG sanitizer, custom icon library and REST, rendering, icon picker | Rendering |
| Admin | `includes/Admin/`, `src/admin/` | Settings screens (React + Tailwind v4, loaded only on their pages) | Design System and Style presets REST |
| Controls | `src/controls/` | Schema-driven inspector controls | Editor |
| Blocks | `src/blocks/<name>/` | `block.json`, `edit`, `save`, styles | Controls, Editor |

The files in `patterns/` and `assets/patterns/` are generated from `src/patterns/` with
`npm run build:patterns` (see `docs/pattern-library.md`).

The front end depends only on Core, Rendering and the PHP Style Engine. Plugin JavaScript is loaded on public pages only when a block has an entrance animation (about 1 KB, see `docs/entrance-animations.md`) an image opens in the lightbox (about 3 KB, see `docs/gallery-lightbox.md`) the page has tabs (about 2 KB, see `docs/accordion-tabs.md`), a slider (about 3 KB, see `docs/slider.md`) or a Loop Builder with "Load more" (about 1.5 KB, see `docs/loop-builder.md`). The accordion needs no script.

## Rendering path

1. Blocks are static: `save()` outputs only the tag, block classes and inner blocks.
2. `BlockRegistry` registers every `build/blocks/*/block.json` with `Renderer::render` as `render_callback`.
3. `Renderer` passes the `wbStyle` attribute (merged over its style preset, see `docs/style-presets.md`) to `Stylesheet::process()`:
   migrate → sanitize → hash (`md5` of normalized values, compiler version, schema version and breakpoints).
4. CSS for a hash is compiled once per request (and cached with `wp_cache_*`), then queued.
5. `WP_HTML_Tag_Processor` adds `wb-<hash>` (and `wb-has-overlay` when needed) to the first tag.
6. If the root tag has `href`, it is passed through `esc_url_raw()` with `http`, `https`, `mailto`, `tel`;
   a disallowed link is removed. The editor rejects the same links before saving (`src/editor/url.js`).
7. When the first Webora block renders in a request, the base styles of all blocks are queued
   (`Stylesheet::add_base()`), so they precede every user rule — user rules are shared by hash
   between blocks.
8. `Stylesheet::flush()` prints queued CSS through a new inline style handle
   (`webora-blocks-styles-<n>`) on `wp_enqueue_scripts` (head; block themes render the template earlier)
   and on `wp_footer` priority 1 (late styles; classic themes).

### Why not the core style engine store

`wp_style_engine_get_stylesheet_from_css_rules()` filters every declaration through
`safecss_filter_attr()`. It does not allow `display`, `opacity`, `order`, `isolation` or
`grid-auto-flow`, and drops `rgb()`/`hsl()` colors. Our validators are the safety layer instead
(see `docs/style-engine.md`).

## Extension points

Register blocks from another plugin:

```php
add_action(
	'webora_blocks_register_blocks',
	static function ( \Webora\Blocks\Core\BlockRegistry $registry ) {
		$registry->register( __DIR__ . '/build/blocks/my-block' );
	}
);
```

The block gets the shared renderer, so its `wbStyle` attribute is compiled like any Webora block.

Add a style property:

```php
add_filter(
	'webora_blocks_style_schema',
	static function ( array $schema ) {
		$schema['properties']['zIndex'] = array( 'css' => 'z-index', 'type' => 'number', 'min' => -10, 'max' => 10, 'integer' => true );
		return $schema;
	}
);
```

The filtered schema is passed to the editor as `window.weboraBlocksStyleSchema`, so PHP and JS
always use the same schema. Use only existing value types; a new type needs a validator in both languages.

If an extension is deactivated, its saved blocks stay in post content; WordPress shows them as unsupported in the editor.
