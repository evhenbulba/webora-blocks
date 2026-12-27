# Loop Builder and dynamic data

**Loop Builder** (`webora/loop`) lists posts from a query. Each post is shown with a card template
made of ordinary Webora blocks, so the card keeps all their styles and presets. Heading, Text,
Button, Image and Container can show data of a post (**dynamic data**) inside a loop and anywhere
else. No JavaScript is added to the site.

## Query

| Setting | Default | Notes |
| --- | --- | --- |
| Inherit query from template | off | Uses the query of the page (archives, search in theme templates); the other settings do not apply |
| Post type | `post` | Public post types available in the REST API, except media |
| Items per page | 6 | 1–24 |
| Order by / Order | date, descending | date, last modified, title, page order, random, comments count |
| Terms | none | Posts with one of the chosen terms of a taxonomy; several taxonomies must all match |
| Author | all | |
| Offset | 0 | 0–50 posts skipped, also on later pages |
| Exclude current post | off | For "related posts" on a single post |
| Sticky posts | show in order | Exclude them, or show only sticky posts (posts only) |

Only published posts without a password are listed. Every value is checked against an allowlist
on the server; unknown post types, taxonomies or orders fall back to the defaults.

Developers can change the query:

```php
add_filter(
	'webora_blocks_loop_query_args',
	function ( array $args, array $attributes, WP_Block $block ) {
		if ( 'events' === ( $attributes['className'] ?? '' ) ) {
			$args['meta_key'] = 'event_date';
			$args['orderby']  = 'meta_value';
		}
		return $args;
	},
	10,
	3
);
```

## Template and layout

- The inner blocks of the loop are the template. On the site it is rendered once per post inside
  `<div class="wb-loop__item">`, a grid item of the loop.
- A new loop starts with a linked Container holding the featured image, the title and a
  20-word excerpt.
- The layout is the loop's own style: by default a grid of 3 columns, 2 on tablet and 1 on mobile
  with a 24px gap. **Layout** has column presets, columns per device and the gap.
- A Loop Builder cannot be placed inside another one; an inner loop renders nothing.

## Pagination

**Page numbers** or **Previous and next** links are added below the posts when there is more than
one page. Each loop pages with its own parameter, `wb-loop-{queryId}` (for example
`?wb-loop-1=2`), so several loops on a page do not interfere. A new loop gets the next free
`queryId`; a copied loop keeps the number of the original. An inherited query uses the page's own
pagination.

When nothing matches, the **Empty text** is shown (default: "No posts found.").

### Load more

**Load more button** adds a link to the next page below the posts (**Button text**, default
"Load more"). A small script (about 1.5 KB, loaded only on pages with such a loop) fetches that page,
takes the cards of the same Loop Builder from it and adds them below the others; the link then points
to the following page or disappears after the last one. Without the script the link simply opens
the next page.

```html
<div data-wb-loop-id="1" class="wp-block-webora-loop wb-1a2b3c4d">
	<div class="wb-loop__item">…</div>
	<nav class="wb-loop__pagination" aria-label="Posts pagination">
		<a class="wb-loop__more" href="?wb-loop-1=2">Load more</a>
	</nav>
	<p class="wb-loop__status screen-reader-text" role="status" data-wb-status="%d more posts loaded."></p>
</div>
```

- Focus moves to the first new card, and screen readers hear "N more posts loaded.".
- The address of the page does not change. If loading fails, the link opens the next page.
- Loops are matched by `data-wb-loop-id` (`queryId`, or `inherit`) and by their order among loops
  with the same id, so copied loops on one page work.
- After adding a card the script dispatches `wb:content-added` on it (`bubbles`,
  `detail.root` = the card). Entrance animations, tabs and sliders inside the new cards listen to it;
  scripts of other plugins can too:

```js
document.addEventListener( 'wb:content-added', ( event ) => {
	myInit( event.detail.root );
} );
```

## In a slider

A Loop Builder placed right inside a Slider (**Settings → Slider → Content: Posts**) shows its posts
as the slides: each card renders as `<div class="wp-block-webora-slide wb-loop__item">` in the
track, without the loop's wrapper, layout or pagination. Slides per view, gap, arrows, dots,
autoplay and the slide part come from the slider (see `docs/slider.md`). A Loop Builder inside a
slide is an ordinary grid.

## Dynamic data

The **Dynamic data** panel (Settings tab) connects a field of a block to a source.

| Block | Fields |
| --- | --- |
| Heading, Text | Content |
| Button | Text, Link |
| Image | Image, Link |
| Container | Link of the card (see `docs/container-link.md`) |

| Source | Type | Settings |
| --- | --- | --- |
| Post title | text | |
| Post excerpt | text | Length in words (0 keeps the whole excerpt) |
| Post date | text | PHP date format (empty: site format), last modified date |
| Author name | text | |
| Post terms | text | Taxonomy; terms are separated by commas |
| Comments count | text | |
| Post meta | text, link | Meta key |
| Post link | link | |
| Author archive | link | |
| Featured image | image | Image size of the block |

- **Which post:** the post of the loop item, otherwise the current post of the page or template.
  Posts the visitor may not read show nothing.
- **Empty values hide the block:** a heading without an excerpt or an image without a featured
  image is not rendered, so cards have no empty boxes. An empty link removes the link but keeps
  the block.
- **Post meta** is printed only for keys registered with `show_in_rest` and without a leading
  underscore — data that is public already. Values are printed as text.
- **Image:** `src`, `srcset`, `sizes`, `width`, `height` and `wp-image-{id}` come from the
  featured image; the alt text is the image's, otherwise the post title. A dynamic link keeps the
  `target` and `rel` of an existing image link. The lightbox (`docs/gallery-lightbox.md`) opens
  the full size of the featured image.
- The values are filled in by the renderer (`Rendering\Dynamic`) before the style class and the
  decorators; the saved markup of the blocks does not change.
- In the editor a connected field shows the value of the post and cannot be edited. Without a post
  (for example in a template) it shows the name of the source. **Disconnect** in the block toolbar
  turns all fields back to static ones and keeps their current values.

Generated excerpts include the text of Advanced Heading and Advanced Text blocks, also inside
Containers, so posts written with Webora blocks have excerpts too.

## Limitations

- No infinite scroll or filters on the site; "Load more" does not change the page address.
- No meta queries, date queries or OR between taxonomies in the interface (use the filter).
- The editor preview shows "Random", "Comments count" and, outside pages, "Page order" by date;
  **Comments count** is shown by its name in the editor.
- Pagination numbers are not translated into pretty permalinks (`?wb-loop-1=2`).
