# Migrations

## Which version to bump

- `version` (schema version): the structure or meaning of stored `wbStyle` data changes —
  a property is renamed, split, or its value format changes. Requires a migration.
- `compilerVersion`: the generated CSS changes for the same stored data. No migration; the
  class hashes change, so every block gets fresh CSS.

## Writing a migration

1. Increase `version` in `schema/style-schema.json`.
2. PHP: pass the migration to `Migrator` in `Stylesheet::__construct()` as
   `array( <from version> => callable )`. The callable receives the whole attribute and returns it.
3. JS: add the same function to `MIGRATIONS` in `src/style-engine/migrations.js`, keyed by the same version.
   `useStyleAttribute` (block editing) and `useBlockStyle` (preview) both use it.
4. Add `tests/fixtures/migrations/v<N>-to-v<N+1>.json` with input and expected output, and run it
   from both a PHPUnit test and a Jest test.
5. Never delete unknown keys: copy the attribute and change only what you migrate.

PHP migrates at render time. The editor migrates when the block is opened: `useStyleAttribute`
writes the migrated attribute back (stamped with the new `version`) so the next save stores it, and
controls always edit migrated data.

## Markup changes

The saved HTML of a static block is validated by the editor. Any change to a block's `save()`
markup needs a `deprecated` entry for the previous version, or existing content will show
"This block contains unexpected or invalid content". Keep `save()` minimal for this reason —
styles never live in the saved markup.
