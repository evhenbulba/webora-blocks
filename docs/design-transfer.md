# Design export and import

Webora Blocks → Import & Export (users with `edit_theme_options`) downloads the design tokens,
style presets, breakpoints and custom icons of a site as one JSON file and imports such a file on another site. An import never
deletes anything: new items are added, and existing ones are replaced only when you choose to.

## File format

```json
{
  "format": "webora-blocks-design",
  "version": 1,
  "exportedAt": "2026-10-25T12:00:00Z",
  "site": "https://example.com",
  "schemaVersion": 1,
  "tokens": {
    "colors": [ { "slug": "primary", "name": "Primary", "color": "#1e40af" } ],
    "gradients": [], "fontSizes": [], "spacing": [], "shadows": []
  },
  "presets": [
    { "id": "primary-cta", "name": "Primary CTA", "block": "webora/button", "style": { "version": 1, "values": {} } }
  ],
  "breakpoints": { "tablet": 1024, "mobile": 767 },
  "icons": [
    { "slug": "logo", "label": "Logo", "viewBox": "0 0 32 16", "mode": "fill", "nodes": [ [ "path", { "d": "M0 0h32v16H0z" } ] ] }
  ]
}
```

- `format` and `version` are required. Another format or a newer version rejects the whole file.
- `schemaVersion` is the `wbStyle` schema version of the source site. A newer one rejects the file
  (styles cannot be migrated down); preset styles from an older one are migrated.
- `tokens`, `presets`, `breakpoints` and `icons` are optional; each can be left out when exporting. Revisions and the
  `webora-` slug prefix are not exported.
- `exportedAt` and `site` are shown in the preview and not checked. Unknown keys are ignored,
  so older plugin versions import a file with icons without the icons.
- The request body is limited to 5 MB. A site with many very detailed icons can exceed it:
  export such icons separately from the rest or simplify them. Exported files are named `webora-design-<host>-<YYYY-MM-DD>.json`.
- The file is read in the browser and sent as JSON: nothing is uploaded to the media library.

## Matching and statuses

Items are matched by key: `tokens/<type>/<slug>` for tokens, `presets/<id>` for presets,
`icons/<slug>` for custom icons and `breakpoints` for the breakpoints. The breakpoints are one item: `identical`, a `conflict` to keep
(default) or replace, or `invalid` when a width is outside its range (`docs/design-system.md`);
they always exist on the site, so they are never `new`. Replaced breakpoints are saved before the
tokens, and their revision is part of the `base` fingerprint.

| Status | When | Default | Choices |
| --- | --- | --- | --- |
| `new` | nothing on the site has the key | `add` | `add`, `skip` |
| `identical` | same key, same values | — | — |
| `conflict` | same key, different values | `keep` | `keep`, `replace` |
| `invalid` | fails the rules used when creating the item | — | skipped, with the error |

- A preset whose id belongs to a preset of **another block** is added under a free id (`-2`, `-3`…):
  replacing it would change the block type of a preset that blocks already link to.
- A new preset whose **name is taken** by another preset of the block gets ` (2)`, ` (3)`…
- A replaced preset keeps its id; it takes the name from the file unless another preset uses it.
- A preset that refers to **tokens missing** on the site (and not added by the import) is imported
  with a warning, like a block after a token is deleted.
- An icon keeps its slug, because blocks refer to `custom:<slug>`; a replaced icon changes in every
  block that uses it. Icon data is cleaned like an uploaded SVG (`docs/icons.md`): elements and
  attributes that are not allowed are dropped, and an icon left without shapes is invalid.
- A whole token type that is invalid (not a list, more than 50 tokens) is one invalid item; the rest
  of the file can still be imported.
- Limits (50 tokens of each type, 100 presets, 200 custom icons) are checked on the final set, so skipping new items
  can bring an import under them.

## Import

1. **Preview** compares the file with the site and writes nothing. It is requested again whenever a
   decision changes, because final ids, names, warnings and limits depend on the decisions.
2. **Import** applies the decisions under the same database lock as preset writes. It is rejected
   with `409` when the tokens, presets, breakpoints or icons changed after the preview (`base` fingerprint); preview again.

Tokens are saved through `Tokens::save()` (revision +1 when they change), then the preset list
(revision +1 for replaced presets, 1 for added ones). Identical items keep their revisions, so
importing the same file twice changes nothing.

## REST API

| Method and path | Body / parameters | Response |
| --- | --- | --- |
| `GET /webora-blocks/v1/design-export` | `tokens`, `presets`, `breakpoints`, `icons` (booleans, default `true`) | the file |
| `POST /webora-blocks/v1/design-import/preview` | `{ data, decisions? }` | `{ source, tokens, presets, breakpoints, icons, warnings, limits, summary, base }` |
| `POST /webora-blocks/v1/design-import` | `{ data, decisions?, base }` | `{ summary, tokens, presets }` |

`decisions` maps item keys to `add`, `skip`, `keep` or `replace`; missing keys use the defaults.
`summary` counts `add`, `replace`, `keep`, `skip`, `identical` and `invalid`.

Errors: `400 webora_import_invalid_file` (`data.errors` lists the reasons), `400 webora_import_too_large`,
`400 webora_import_limit` (`data.errors` by type, `presets` or `icons`), `409 webora_import_stale`,
`503 webora_presets_busy`.

## WP-CLI

The same export and import run from the command line, with the same format, rules, limits and lock:

```text
wp webora-blocks design export [<file>] [--no-tokens] [--no-presets] [--no-breakpoints] [--no-icons] [--force]
wp webora-blocks design import <file> [--dry-run] [--new=<add|skip>] [--conflicts=<keep|replace>] [--format=<table|json>] [--yes]
```

- `export` prints the file without `<file>`; an existing file is overwritten only with `--force`.
- `import` reads a file or STDIN (`-`), shows the preview as a table (key, status, action, name,
  note) with warnings and a summary, asks for confirmation (skipped with `--yes`) and imports.
  `--dry-run` stops after the preview; `--format=json` prints the preview as JSON.
- `--new` decides for every `new` item (default `add`), `--conflicts` for every `conflict`
  (default `keep`). Invalid items are skipped with their errors.
- Errors (invalid file, limits, a design changed after the preview, the presets lock) end the
  command with exit code 1.

```bash
wp webora-blocks design export design.json
wp webora-blocks design import design.json --dry-run
wp webora-blocks design import design.json --conflicts=replace --yes
```
