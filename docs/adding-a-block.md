# Adding a block

This walks through adding `webora/<name>`. Look at `src/blocks/text/` for the smallest complete example.

## 1. Files

src/blocks/<name>/
├── block.json      # metadata, attributes (always include "wbStyle": { "type": "object", "default": {} } and "wbPreset": { "type": "string", "default": "" })
├── edit.js         # editor UI
├── save.js         # minimal static markup: tag, useBlockProps.save(), content — never styles
├── settings.js     # export default { metadata, settings: { edit, save, transforms?, merge? } }
├── index.js        # only if the block has front-end CSS: import './style.scss';
└── style.scss      # optional, only properties themes do not set, wrapped in :where()

Set `"category": "webora-blocks"` so the block appears in the **Webora Blocks** section of the inserter.
Add `"editorScript": "file:./index.js", "style": "file:./style-index.css"` to block.json only when index.js exists.

## 2. Register

- Editor: import `settings.js` in `src/editor/index.js` and add it to the list passed to `registerBlockType`.
- Server: nothing to do. `BlockRegistry` registers every `build/blocks/*/block.json` with the shared renderer,
  which adds the `wb-<hash>` class, queues CSS and sanitizes a root `href`.

## 3. Edit component

    export default function Edit( props ) {
        const { styleRef, providerProps } = useWeboraBlock( props );
        const blockProps = useBlockProps( { ref: styleRef } );
        return (
            <StyleProvider { ...providerProps }>
                <TextInspector />            {/* or panels built from StylePanel / StatePanel */}
                <div { ...blockProps }>…</div>
            </StyleProvider>
        );
    }

`useWeboraBlock` migrates `wbStyle`, syncs the device with the editor preview and keeps preview CSS
(base styles + block styles) in the iframe head. Do not render `<style>` inside the block.
`StyleProvider` adds the Style preset panel to the Styles tab when the block declares `wbPreset`.

## 3a. Markup decorators

If a block's front-end markup needs data that is not saved in HTML (for example an icon), register a
decorator in `Plugin::init()`: `$renderer->add_decorator( 'webora/<name>', callable )`. It receives the
rendered HTML, the block attributes and the `WP_Block` instance (or `null`), and returns HTML. The
instance carries the block context, for example `postId` and `postType` when the block declares
them in `usesContext`. Attributes used by PHP must be stored in the block comment (no `source`):
`render_callback` does not parse HTML-sourced attributes.

Examples: `IconRenderer::button()` puts the icon SVG into Advanced Button, and
`ContainerLink::decorate()` adds the stretched link of a linked Container (`docs/container-link.md`).

A block whose markup is built entirely on the server registers its own callback before
`register_core_blocks()`: `$registry->add_dynamic( 'webora/<name>', callable )`. Its inner blocks are
not rendered beforehand (`skip_inner_blocks`); the callback renders them and can pass its wrapper to
`Renderer::render()` for the style class. Example: `Rendering\Loop` (`docs/loop-builder.md`).

## 4. Inspector

Use `StyleControl prop="…"` for any schema property, or the shared panels:
`StylePanel`, `StatePanel` (adds Normal/Hover/Focus), `TextInspector`. Labels come from `PROP_LABELS`.
New properties go to `schema/style-schema.json` first (see `docs/style-engine.md`).

## 5. Variants

Register block styles in block.json (`"styles"`). If a variant changes properties that themes style
(background, color, border, padding, font size), describe it in `schema/base-styles.json`:

    "webora/<name>": [ { "modifier": ".is-style-<variant>", "style": { "values": { … } } } ]

Base styles compile to `:root :where(.wp-block-webora-<name><modifier>)`, print after theme styles and
before user styles, in PHP and in the editor.

## 6. Tests

- Jest: serialize the block (`tests/js/blocks/<name>.test.js`) — saved HTML has no `wb-` class and no style values.
- PHPUnit: registration and render (`tests/php/Blocks/<Name>BlockTest.php`).
- E2E: insert, change a style per device, save, reload without validation errors, check the front end.
- New schema properties need a shared fixture in `tests/fixtures/style/`.
