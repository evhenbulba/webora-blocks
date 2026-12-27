# Gallery and lightbox

**Advanced Gallery** (`webora/gallery`) is a grid of Advanced Image blocks. Advanced Image and the
gallery can open their images in a lightbox: a full-screen viewer with arrows, keyboard and swipe
navigation. The lightbox script and styles are loaded only on pages that use it.

## Gallery

- The gallery holds `webora/image` blocks only, so every image keeps its own caption, link, effects
  and entrance animation.
- Layout is the regular `wbStyle` of the gallery. The default in `block.json` is a grid of 3 columns
  (2 on mobile) with a 16px gap; as a default it is not written into the block comment.
- **Settings → Gallery**: column presets 1–6 and grid tracks per device (as in Container), **Gap**
  and **Open images in lightbox**.
- **Styles → Images**: **Aspect ratio**, **Fit** and **Position** target ` img`, so they crop every
  image of the gallery the same way.
- An empty gallery shows the media placeholder (several images at once); the toolbar button
  **Add images** appends more. Images are inserted at the `large` size.
- Transforms: from a core Gallery (`id`, `url`, `alt`, `caption`, `href`, `width`, `height` of its
  images) and from several selected Advanced Images.

## Lightbox

| Block | Attribute | Effect |
| --- | --- | --- |
| Advanced Image | `lightbox` (`false`) | The image opens in the lightbox |
| Advanced Gallery | `lightbox` (`false`) | Every image of the gallery opens in the lightbox, whatever its own attribute |

A link wins: a linked image opens its link, never the lightbox. In Advanced Image the toggle is off
and disabled while the image has a link.

### Rendering

The saved markup of Advanced Image does not change. The renderer (`Rendering\Lightbox`, decorators
of `webora/image` and `webora/gallery`) adds `wb-has-lightbox` to each unlinked image figure and a
button right after its image:

```html
<figure class="wp-block-webora-image wb-1a2b3c4d wb-has-lightbox">
	<img class="wp-image-42" src="photo-1024x768.jpg" alt="Harbour"/>
	<button type="button" class="wb-lightbox__trigger" aria-haspopup="dialog"
		aria-label="Enlarge image: Harbour" data-wb-full="photo.jpg"></button>
</figure>
```

- `data-wb-full` is the full size of the attachment (`wp-image-N` class), otherwise the `src` of the
  image.
- A figure gets one trigger even when both the image and its gallery turn the lightbox on.
- The first trigger of a request enqueues `webora-blocks-lightbox` (`build/lightbox/index.js`,
  deferred, about 3 KB, and `style-index.css`) with the translated labels in
  `window.weboraBlocksLightbox`. Pages without triggers load neither.

### Viewer

- One shared native `<dialog>` named “Image viewer”, opened with `showModal()`: focus stays inside,
  Escape closes it and focus returns to the trigger. The page does not scroll while it is open.
- Images of the same gallery form a group: **Previous image** / **Next image**, the ← and → keys and
  horizontal swipes over 50px move around it in a loop; a counter (“2 / 5”) is announced politely.
  A single image has neither arrows nor a counter.
- Clicking the backdrop or **Close** closes the viewer.
- The caption is copied as text: formatting and links of the caption are not carried over.
- The triggers stay hidden until the script runs, so without JavaScript nothing clickable is
  offered. The opening fade runs only for visitors without reduced motion.

## Limitations

- No zoom, panning, fullscreen, slideshow, carousel or masonry layout.
- Images only: no video or embeds in the lightbox.
- Core Image blocks use their own lightbox.
