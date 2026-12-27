# Pattern library

Webora Blocks bundles 33 sections and 4 full pages made of Webora blocks. They are registered with
the core Block Patterns API, so they appear wherever WordPress offers patterns:

- the **Patterns** tab of the block inserter, in the categories below;
- the **Choose a pattern** window of a new page (full pages only);
- the Site Editor;
- the **Webora Library** window: **Options** menu (⋮) → **Webora Library** (in WordPress 7.2+ under **Panels**), or the command
  palette (Ctrl/⌘ + K) → **Open Webora Library**.

After insertion a pattern is a group of ordinary blocks: edit text, swap images, change styles and
presets as usual. Nothing ties the page to the pattern afterwards.

## Categories

| Category | Patterns |
| --- | --- |
| Webora: Hero | centered; with illustration; with background image; with numbers |
| Webora: Features | with icons; grid; alternating image and text; checklist; how it works; features in tabs; features carousel |
| Webora: Call to action | banner; two columns; simple |
| Webora: Testimonials | cards; large quote; testimonials carousel |
| Webora: Pricing | three plans; two plans; monthly and yearly (tabs) |
| Webora: Team | grid; with bios |
| Webora: Numbers | row; with text |
| Webora: Logos | row of logos; logos carousel (autoplay) |
| Webora: Gallery | gallery with lightbox |
| Webora: Posts | latest posts; featured post and list; latest posts carousel (Loop Builder) |
| Webora: FAQ | FAQ; FAQ with contact (accordions with FAQ schema) |
| Webora: Contact | contact details |
| Webora: Pages | landing, about, services, blog |

## Webora Library

The window lists the Webora categories and **My patterns** — patterns saved with **Create pattern**
in the editor. A synced pattern is inserted as a reference (editing it changes every copy), an
unsynced one as a copy of its blocks. Search looks through titles and keywords of all categories.

A pattern replaces the selected block when it is an empty paragraph; otherwise it is inserted after
the selected block, or at the end of the content.

## How the patterns look

- Colors and fonts come from the theme and the Design System. Patterns set only neutral translucent
  card fills (`rgba(0, 0, 0, 0.04)`) and borders (`rgba(0, 0, 0, 0.12)`), plus white text and a
  white button over the dark overlay of the hero with a background image.
- Spacing and font sizes have values for desktop, tablet and mobile. On phones, rows of buttons stack
  and take the full width.
- Sections start with `h2`; full pages start with the only `h1`.
- Illustrations are simple SVG shapes bundled with the plugin (about 12 KB in all). Decorative
  images, such as avatars next to a name, have an empty `alt`.

On dark themes the translucent fills and borders are faint; adjust them on the blocks or with a
style preset.

### Illustrations and removing the plugin

Inserted illustrations stay links to `wp-content/plugins/webora-blocks/assets/patterns/`, like the
images of theme patterns. Replace them with your own images: when the plugin is deleted, the links
stop working.

## Turning patterns off, removing or adding them

```php
// Turn off the bundled patterns and the Webora Library window.
add_filter( 'webora_blocks_patterns', '__return_empty_array' );

// Remove one pattern.
add_filter(
	'webora_blocks_patterns',
	function ( array $patterns ) {
		unset( $patterns['pricing-two'] );
		return $patterns;
	}
);

// Add a pattern of your own to a Webora category.
add_filter(
	'webora_blocks_patterns',
	function ( array $patterns ) {
		$patterns['my-hero'] = array(
			'title'      => __( 'My hero', 'my-plugin' ),
			'categories' => array( 'webora-hero' ),
			'keywords'   => array( 'banner' ),
			'blocks'     => array( 'webora/container', 'webora/heading' ),
			'filePath'   => __DIR__ . '/patterns/my-hero.php',
		);
		return $patterns;
	}
);
```

Patterns are registered as `webora-blocks/<slug>`. A pattern is skipped (with a `_doing_it_wrong`
notice) when its title or file is missing or one of its `blocks` is not registered. Only the
categories listed above are registered by the plugin; register your own category with
`register_block_pattern_category()`.

## Adding a bundled pattern

The files in `patterns/` and `assets/patterns/` are generated — do not edit them by hand.

1. Write the section as a function in `src/patterns/sections/<category>.js` with the helpers of
   `src/patterns/kit.js` (`section`, `grid`, `stack`, `heading`, `text`, `button`, `card`, `image`, …).
   Text goes through `t()` (or `ta()` in HTML attributes such as `alt`, `tj()` in block attributes
   stored in the block comment, such as a tab title); bundled images through `asset()`. Translated
   text must not contain `< > & "`, and `tj()` text no backslash.
2. Add it to `PATTERNS` in `src/patterns/index.js` with a slug, title, category and keywords. Full
   pages also get `postTypes: [ 'page' ]` and `blockTypes: [ 'core/post-content' ]`.
3. Run `npm run build:patterns`. It serializes the blocks with their real `save()` functions and
   writes `patterns/<slug>.php` (text as `esc_html_e()`, block attribute text as
   `Library::json_text( __() )`, images as `esc_url( Library::asset() )`),
   `patterns/manifest.php` and the illustrations.
4. `npm run test:js -- tests/js/patterns` checks that the files are up to date, that every block is
   valid, that no style value is dropped by the style engine and that only pages have an `h1`.

When the markup of a block changes, the tests report outdated patterns; `npm run build:patterns`
regenerates them.
