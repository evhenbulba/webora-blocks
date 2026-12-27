# Style presets

A style preset is a named `wbStyle` set saved from a block. Blocks of the same type link to it;
when the preset changes, every linked block changes. Values set on a block override the preset.

## Model

Presets are stored in the `webora_blocks_style_presets` option (autoloaded):

```json
{
  "version": 1,
  "presets": [
    {
      "id": "primary-cta",
      "name": "Primary CTA",
      "block": "webora/button",
      "revision": 4,
      "style": { "version": 1, "values": { "backgroundColor": { "desktop": "var:preset|color|webora-primary" } } }
    }
  ]
}
```

- `id` is made from the name (`[a-z0-9-]`, up to 40 characters, `-2`, `-3`… on conflicts) and never changes.
- `name` is up to 100 characters and unique among the presets of the block type, ignoring case.
- `block` is a registered block that declares the `wbPreset` attribute. A preset belongs to one block type.
- `style` is migrated and filtered on save: invalid and unknown values are dropped, valid ones are kept
  in `wbStyle` form (token references and composite values stay as they are) and are validated again
  when the block renders. The incoming style is limited to 20 KB.
- `revision` grows with every change and protects against overwriting someone else's edit.
- At most 100 presets per site. Every write takes a MySQL named lock and re-reads the option, so two
  requests that change different presets do not overwrite each other.

## Live link

A block stores the preset id in its `wbPreset` attribute (default `""`, so it never appears in saved
markup). When rendering, `Renderer` merges the preset style under the block's `wbStyle`
(`Stylesheet::merge()`) **before** hashing and compiling. As a result:

- the block's values always win over the preset, whatever order the CSS is printed in;
- a changed preset gives a new `wb-<hash>` class, so the hash cache stays correct;
- unused presets print no CSS;
- blocks without a preset produce the same class and CSS as before.

The preset still beats variant base styles (`:root :where(...)`), like any block value.

## Merge rules

`Merger::merge()` (PHP) and `merge()` (JS) share the fixtures in `tests/fixtures/merge/`:

- A block value replaces the preset value for the same property and device; other devices are kept.
- Sides (`padding`, `margin`, `borderRadius`, `gap`) merge by side.
- `border` sides merge by side and by part (`width`, `style`, `color`), so changing a line color keeps
  the preset's width and style.
- `transform`, `filter` and `image` values are replaced as a whole.
- States merge per state; unknown properties and keys from both sides are kept.
- Device inheritance applies after the merge: a desktop value of the preset reaches mobile unless the
  preset or the block sets mobile.

## Editor

The Styles tab of every Webora block starts with the **Style preset** panel:

- **Preset** — links a preset of this block type; clearing the field removes the link.
- **Save as new preset** — saves the block style (merged over its current preset) as a new preset,
  links it and clears the block's own values.
- **Update preset** — writes the block's overrides into the linked preset and clears them. This changes
  every linked block; undo in the editor reverts the block, not the preset.
- **Reset overrides** — clears the block's own values.
- **Detach** — copies the merged style into the block and removes the link.

Controls show the block's own value; an empty field shows the preset value as its placeholder. A dot
next to the label marks a value that overrides the preset.

## Permissions

Anyone who can edit posts (`edit_posts`) reads and applies presets. Creating, changing and deleting
presets needs `edit_theme_options`, like design tokens. The **Style Presets** screen
(Webora Blocks → Style Presets) lists presets by block type and renames, duplicates and deletes them.

## REST API

| Method and path | Capability | Body | Response |
| --- | --- | --- | --- |
| `GET /webora-blocks/v1/style-presets` | `edit_posts` | — | `{ presets }` |
| `POST /webora-blocks/v1/style-presets` | `edit_theme_options` | `{ name, block, style }` | `201`, the preset |
| `PUT /webora-blocks/v1/style-presets/<id>` | `edit_theme_options` | `{ revision, name?, style? }` | the preset |
| `POST /webora-blocks/v1/style-presets/<id>/duplicate` | `edit_theme_options` | `{ name? }` | `201`, the copy |
| `DELETE /webora-blocks/v1/style-presets/<id>?revision=N` | `edit_theme_options` | — | `{ deleted: true, id }` |

Errors: `400 webora_invalid_preset` (`data.errors` by field: `name`, `block`, `style`),
`400 webora_presets_limit`, `404 webora_preset_not_found`, `409 webora_preset_conflict`
(`data.preset` is the current preset), `503 webora_presets_busy` (the lock was not acquired in 5 s).

## Deleted or moved presets

If the linked preset is deleted, or the content is moved to a site without it, or the id belongs to
another block type, the block renders with its own values only. The editor shows a warning with
**Remove link**.

## Extensions

A block registered through `webora_blocks_register_blocks` supports presets when its `block.json`
declares `"wbPreset": { "type": "string", "default": "" }`. The filter
`webora_blocks_style_preset( array $style, string $id, string $block_name )` changes a preset style
before it is merged.
