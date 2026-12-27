# Design System

Webora Blocks → Design System (users with `edit_theme_options`) manages site-wide tokens:
colors, gradients, font sizes (optionally fluid), spacing sizes and shadows.

## How tokens reach blocks

Tokens are stored in the `webora_blocks_design_tokens` option. A `wp_theme_json_data_theme`
filter appends them to the theme presets with a `webora-` slug prefix:

| Tokens | theme.json path | CSS variable |
| --- | --- | --- |
| colors | `settings.color.palette` | `--wp--preset--color--webora-<slug>` |
| gradients | `settings.color.gradients` | `--wp--preset--gradient--webora-<slug>` |
| fontSizes | `settings.typography.fontSizes` | `--wp--preset--font-size--webora-<slug>` |
| spacing | `settings.spacing.spacingSizes` | `--wp--preset--spacing--webora-<slug>` |
| shadows | `settings.shadow.presets` | `--wp--preset--shadow--webora-<slug>` |

Core prints the variables and shows the tokens in the palettes of Webora and core blocks and in
Global Styles. Theme presets are never changed: tokens are appended, and for classic themes the
presets declared with `add_theme_support()` are kept as the base.

Radius presets are not supported yet: WordPress 6.6 has no `border.radiusSizes`.

## Deleting tokens and deactivating the plugin

Blocks keep references like `var:preset|color|webora-brand`. If the token is deleted or the plugin
is deactivated, the variable is undefined and the property falls back to its default. Core blocks
that picked a Webora token lose that value too.

## Breakpoints

The **Breakpoints** tab sets the widths up to which tablet and phone styles apply:

| Device | Default | Range |
| --- | --- | --- |
| Tablet — up to | 1024px | 781–1600px |
| Phone — up to | 767px | 480–777px |

The ranges keep the editor preview right: **Tablet** previews 778px wide on WordPress 6.6 and 781px
on 7.1, **Mobile** 358px and 479px, so each preview shows the styles of its device. **Reset to
defaults** fills in 1024 / 767; **Save breakpoints** saves them on their own (the token Save button
is hidden on this tab).

All responsive Webora styles follow the new widths right away — block values, presets, base styles
and the media queries of the tabs accordion and the slider arrows (`Rendering\BlockCss`). Open
editors need a reload. The values are stored in the `webora_blocks_breakpoints` option
(`{ tablet, mobile, revision }`) and removed on uninstall.

## REST API

`GET /wp-json/webora-blocks/v1/breakpoints` → `{ tablet, mobile, revision, defaults, ranges }`

`POST /wp-json/webora-blocks/v1/breakpoints` with `{ tablet, mobile, revision }` saves them
(`edit_theme_options`). Errors: `400 webora_breakpoints_invalid` (`data.errors` by device),
`409 webora_breakpoints_stale`.

`GET /wp-json/webora-blocks/v1/design-tokens` → `{ tokens, revision }`

`PUT /wp-json/webora-blocks/v1/design-tokens` with `{ tokens, revision }` replaces the whole set.

- `400 webora_invalid_tokens` — `data.errors` maps `type[index].field` to a message.
- `409 webora_tokens_conflict` — the revision is out of date; reload and try again.

Limits: 50 tokens per type; slug `^[a-z0-9-]+$` (≤ 40); name ≤ 100 characters.
Deleting the plugin removes the option (`uninstall.php`).
