# Container link

A Container can be clickable as a whole: a product, post or service card. Its own links, buttons
and fields keep working, the HTML stays valid and no JavaScript is added.

## Attributes

| Attribute | Default | Meaning |
| --- | --- | --- |
| `url` | `""` | Address; empty means no link |
| `linkTarget` | `""` | `_blank` opens a new tab |
| `rel` | `""` | Space-separated `rel` words |
| `linkLabel` | `""` | Accessible name of the link |

The attributes live in the block comment; the saved markup of the container does not change.

## Stretched link

Wrapping the whole content in `<a>` would nest the links and buttons of the card, which is invalid
HTML with unpredictable clicks. Instead the renderer (`Rendering\ContainerLink`, a decorator of
`webora/container`) adds `wb-has-link` to the container and a link as its last child:

```html
<div class="wp-block-webora-container wb-1a2b3c4d wb-has-link">
	<h3>Card title</h3>
	<p>Card text</p>
	<a class="wp-block-webora-button" href="/cart">Add to cart</a>
	<a class="wb-container__link" href="/product"><span class="screen-reader-text">Card title</span></a>
</div>
```

The link is stretched over the container (`position: absolute; inset: 0; z-index: 1`). Own links,
buttons, fields, `label`, `summary`, elements with `tabindex` and nested linked containers get
`position: relative; z-index: 2` through a zero-specificity `:where()` rule, so they stay clickable
and keep any positioning of their own. The focused link shows an outline around the whole card.

## Address and attributes

- The address passes `esc_url_raw()` with `http`, `https`, `mailto` and `tel`, as other links of the
  plugin. Anything else, or an empty address, leaves the markup unchanged.
- `rel` keeps only `nofollow`, `noopener`, `noreferrer`, `sponsored`, `ugc` and `external`. A new tab
  adds `noopener noreferrer`.

## Accessible name

The link text (visually hidden) is the first of:

1. the **Link label** of the container;
2. the text of the first `h1`–`h6` inside it;
3. the address without the protocol.

It is cut to 150 characters. The editor warns when there is neither a label nor a heading.

## Editor

The **Link** toolbar button is the one of Advanced Button (address check, **Open in new tab**,
`rel`). With a link set, the **Link** panel in the Settings tab edits the label. The stretched link
is not rendered in the editor, so inner blocks stay selectable.

## Limitations

- Text inside a linked card cannot be selected with the mouse.
- The `focus` state styles of the container do not apply when the link is focused; the link's own
  outline shows the focus.
- The address is static; links to the current post in a query loop will come with the Loop Builder.
