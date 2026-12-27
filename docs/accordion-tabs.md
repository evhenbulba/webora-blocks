# Accordion and tabs

**Accordion** (`webora/accordion` with `webora/accordion-item`) is a list of collapsible items built on
native `<details>`/`<summary>`: it needs no JavaScript on the site. **Tabs** (`webora/tabs` with
`webora/tab`) follow the WAI-ARIA Tabs pattern; their script (about 1 KB) is loaded only on pages
with tabs.

Headers, icons, tabs and panels are styled from the parent block through **block parts**, including
the open item and the selected tab (see "Block parts" in `docs/style-engine.md`).

## Accordion

### Settings

| Attribute | Default | Effect |
| --- | --- | --- |
| `single` | `true` | Only one item is open at a time |
| `icon` | `chevron` | `chevron`, `plus` (turns into minus) or `none` |
| `iconPosition` | `end` | `end` or `start` of the header |
| `faq` | `false` | Adds FAQPage structured data (below) |

The default `wbStyle` is a column with an 8px gap. An item has `title` (rich text: bold, italic,
code) and `open` (open when the page loads; toolbar button **Open by default**). In single mode,
opening one item by default closes the others in the editor.

### Parts and states

| Part | Element | States | Panels |
| --- | --- | --- | --- |
| Items (`item`) | `details` | Hover, Open | Color, Border, Spacing |
| Headers (`header`) | `summary` | Hover, Focus, Open | Typography, Color, Spacing, Border |
| Icons (`icon`) | `.wb-accordion__icon` | Hover, Open | Icon size, Color |
| Content (`content`) | `.wp-block-webora-accordion-item__content` | — | Typography, Color, Spacing |

Each item also has its own `wbStyle` (color, border, spacing) over the parts of the accordion, to
highlight one item.

### Markup

The saved markup is plain `details`; the renderer (`Rendering\Accordion`) adds the rest:

```html
<div class="wp-block-webora-accordion wb-1a2b3c4d">
	<details name="wb-accordion-1" open class="wp-block-webora-accordion-item">
		<summary class="wp-block-webora-accordion-item__header">
			<span class="wp-block-webora-accordion-item__title">Question</span>
			<span class="wb-accordion__icon wb-accordion__icon--chevron" aria-hidden="true"><svg …/></span>
		</summary>
		<div class="wp-block-webora-accordion-item__content">…</div>
	</details>
</div>
```

- **Single mode** gives the accordion's own items the same `name` (`wb-accordion-<n>`, or
  `wb-accordion-<anchor>` when the block has an anchor); the browser then keeps one item open. If
  several items are saved open, only the first stays open. Items of nested accordions keep their
  own group. `name` is added at render time because kses removes it from `details` for authors
  without `unfiltered_html`.
- **Icons** are Lucide `chevron-down` and `plus`, decorative (`aria-hidden`).
- **Smooth opening** uses CSS only (`::details-content`, `interpolate-size`) and only with
  `prefers-reduced-motion: no-preference`. Browsers without support open items at once.
- The browser's find in page (Ctrl+F) opens a closed item that contains the text.
- In the editor an item is a `div` with the same classes (Space and Enter in the title must not fold
  it). It is shown open while it is open by default, selected or holds the selection, and gets the
  `open` attribute then, so Open styles preview in the editor too.

### FAQ structured data

With **FAQ schema** on, each item becomes a question: its title as text and its content as the
answer, with only the tags search engines accept (`h1`–`h6`, `p`, `div`, `br`, `ol`, `ul`, `li`,
`a href`, `b`, `strong`, `i`, `em`). Items without a question or an answer are skipped.

All accordions with FAQ schema on a page print **one** `FAQPage` JSON-LD script in the footer, and
only on singular pages (archives never mix the questions of several posts).

Google shows FAQ rich results mainly for well-known government and health websites; the markup is
still read by other search engines and answer engines. Use it only for real questions and answers.

Change or remove the data, for example when an SEO plugin prints its own:

```php
// Turn the Webora FAQ markup off.
add_filter( 'webora_blocks_faq_schema', '__return_null' );

// Or change it.
add_filter(
	'webora_blocks_faq_schema',
	static function ( array $data ) {
		$data['inLanguage'] = 'en';
		return $data;
	}
);
```

### Transforms

Several selected core **Details** blocks become one accordion (summary → title, open → open by
default, inner blocks kept), and an accordion becomes Details blocks again.

## Tabs

A tab panel (`webora/tab`) holds any blocks; its `title` is plain text stored in the block comment.
New tabs blocks start with three tabs.

### Parts and states

| Part | Element | States | Panels |
| --- | --- | --- | --- |
| Tab list (`list`) | `.wb-tabs__list` | — | Layout, Color, Border, Spacing |
| Tabs (`tab`) | `.wb-tabs__tab` | Hover, Focus, Active | Typography, Color, Border, Spacing |
| Panels (`panel`) | `.wp-block-webora-tab` | — | Typography, Color, Border, Spacing |
| Accordion headers (`toggle`) | `.wb-tabs__toggle` | Hover, Focus, Active (open) | Typography, Color, Border, Spacing |

The default `wbStyle` makes the tab list a flex row with a 4px gap. Each panel also has its own
`wbStyle`.

### Markup

The renderer (`Rendering\Tabs`) builds the tab list from the panel titles and renders the first tab
selected, so nothing jumps before the script loads:

```html
<div class="wp-block-webora-tabs wb-1a2b3c4d">
	<div class="wb-tabs__list" role="tablist">
		<button type="button" role="tab" class="wb-tabs__tab" id="wb-tabs-1-tab-1" aria-controls="wb-tabs-1-panel-1" aria-selected="true">Monthly</button>
		<button type="button" role="tab" class="wb-tabs__tab" id="wb-tabs-1-tab-2" aria-controls="wb-tabs-1-panel-2" aria-selected="false" tabindex="-1">Yearly</button>
	</div>
	<div class="wp-block-webora-tab" id="wb-tabs-1-panel-1" role="tabpanel" aria-labelledby="wb-tabs-1-tab-1" tabindex="0">…</div>
	<div class="wp-block-webora-tab" id="wb-tabs-1-panel-2" role="tabpanel" aria-labelledby="wb-tabs-1-tab-2" tabindex="0" hidden="until-found">…</div>
</div>
```

IDs start with the block's anchor when it has one, otherwise `wb-tabs-<n>`. An empty title becomes
"Tab N". Nested tabs are handled separately.

### Script and keyboard

`build/blocks/tabs/view.js` is the block's `viewScript`: WordPress loads it only when a tabs block
renders. It switches tabs on click and with the keyboard (automatic activation):

| Key | Action |
| --- | --- |
| ← / → | Previous / next tab, around the list (reversed in right-to-left text) |
| Home / End | First / last tab |
| Tab | Moves into the selected panel |

Hidden panels use `hidden="until-found"`: find in page still finds their text and the script opens
their tab (`beforematch`). Browsers without `until-found` treat the panels as hidden and do not
search them.

On narrow screens the tab list stays one row and scrolls horizontally; the selected tab scrolls into
view.

### Accordion on small screens

**Settings → Tabs → Accordion on small screens**: Never (default), Phones (up to 767px) or Phones
and tablets (up to 1024px) — the breakpoints set under Design System → Breakpoints.

The renderer then adds the class `wb-tabs--accordion-mobile` (or `-tablet`) and a header button
before each panel:

```html
<button type="button" class="wb-tabs__toggle" id="wb-tabs-1-toggle-1" aria-controls="wb-tabs-1-panel-1" aria-expanded="true"><span>Monthly</span><svg …/></button>
<div class="wp-block-webora-tab" id="wb-tabs-1-panel-1" …>…</div>
```

- On small screens CSS hides the tab list and shows the headers; on wider screens the headers are
  hidden. The markup is the same on every screen. The media queries are built from the breakpoints
  (`Rendering\BlockCss`) and attached to the stylesheet of the tabs block.
- The script follows the same media query, which the renderer puts in `data-wb-media` on the root: in the accordion panels are `region`s named by their
  headers and the tabs leave the tab order; on wider screens they are `tabpanel`s named by their tabs
  again.
- One panel is open at a time — the selected tab. Clicking the open header closes it; clicking another
  header opens that one. The open panel stays selected when the screen turns, and with all panels
  closed the first tab is selected on wider screens.
- Without JavaScript the headers and the first panel show; find in page still opens hidden panels
  in browsers with `until-found`.
- Without the setting the tabs render as before.

### Editor

Tab titles are edited in the tab buttons; **Settings → Tab → Title** does the same. Clicking a tab or
selecting a block inside its panel shows that panel. The **+** button adds a tab at the end; move and
remove tabs with the toolbar of the panel block.

## Limits

- No vertical tabs, no default tab other than the first, no opening a tab or item from the URL
  hash. The editor always shows tabs, also with an accordion on small screens; the accordion opens
  one panel at a time.
- Accordion titles cannot be `h2`–`h6`: `summary` acts as a button, which hides heading semantics from
  some screen readers.
- Without JavaScript, tabs show the first panel only.
