# Performance

## Conditions

- Date: 2026-10-21.
- Machine: Apple M4, 24 GB RAM, Docker via `@wordpress/env`.
- WordPress 7.1.3, PHP 8.2.31 (wp-env development site, default object cache, no persistent cache).
- Content: 40 top-level containers, three nesting levels — 280 `webora/container` blocks.
  Half of the top-level containers share one style, half have a unique padding; all inner containers share one style.

## Results

| Metric | Value |
| --- | --- |
| Webora container blocks on the page | 280 |
| CSS rules after deduplication (including media-query rules) | 43 |
| Generated CSS | 3,147 bytes |
| Style Engine time for all blocks, median of 10 runs | 6.08 ms |
| `do_blocks()` for the whole page | 17.88 ms |
| Front-end JavaScript from the plugin | none |
| Front-end HTTP requests added by the plugin | none — WordPress inlines the 215-byte block stylesheet, generated CSS is an inline `<style>` |
| Editor bundle `build/editor/index.js` | 30,488 bytes (minified, not gzipped) |
| Editor styles `build/editor/index.css` | 666 bytes |

Deduplication works because classes are content hashes: 280 blocks produce 22 distinct style sets
(21 top-level + 1 shared inner), each with a desktop rule and, where set, a mobile rule.

## How to reproduce

```bash
npm run build
npm run wp-env run cli wp eval-file wp-content/plugins/webora-blocks/scripts/benchmark.php
curl -s "<post_url from the output>" -o /tmp/webora-bench.html
grep -o 'wp-content/plugins/webora-blocks[^"]*' /tmp/webora-bench.html | sort -u
wc -c build/blocks/container/style-index.css build/editor/index.js build/editor/index.css
```

Numbers depend on hardware and on Docker; compare runs on the same machine only.
No comparison with other page builders is claimed.
