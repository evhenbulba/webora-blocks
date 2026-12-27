=== Webora Blocks ===
Contributors: yevhenbulba
Tags: blocks, gutenberg, layout, grid, flexbox
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Responsive layout and design blocks for the block editor: containers, grids, sliders, tabs, loops, patterns and a site-wide design system.

== Description ==

Webora Blocks adds Container, Advanced Heading, Text, Button, Image, Gallery, Loop Builder, Accordion, Tabs, Slider, Icon, Spacer and Divider blocks with responsive layout, typography, spacing, backgrounds, borders, effects and hover/focus states for desktop, tablet and mobile.

* Works inside the standard block editor, in its own "Webora Blocks" category; content is stored as regular blocks.
* No account, API key or external service.
* No JavaScript on the front end, except small scripts on pages with entrance animations (1 KB), a lightbox (3 KB), tabs (2 KB), a slider (3 KB) or a "Load more" button (1.5 KB); styles are generated only for blocks used on the page.

Design System: add site-wide colors, gradients, font sizes, spacing and shadows under Webora Blocks → Design System. They appear in the color, size and spacing controls of every block, next to the theme presets. The Breakpoints tab sets the widths up to which tablet and phone styles apply.

Style presets: save the styles of a Webora block as a named preset and apply it to other blocks of the same type. Changing the preset updates every block that uses it; values set on a block override the preset. Manage presets under Webora Blocks → Style Presets.

Import & Export: download the design tokens, style presets, breakpoints and custom icons as a JSON file and import them on another site. New items are added; existing ones are replaced only when you choose to. The same works with WP-CLI: `wp webora-blocks design export` and `wp webora-blocks design import`.

Entrance animations: any Webora block can fade, slide or zoom in when it scrolls into view, with its own duration, delay and easing per device. Content stays visible without JavaScript and for visitors who prefer reduced motion.

Clickable cards: link a whole Container. Links and buttons inside the card keep working, and screen readers get a proper link name.

Gallery and lightbox: arrange Advanced Images in a responsive grid with shared cropping, and let visitors enlarge images in an accessible full-screen viewer with keyboard and swipe navigation.

Loop Builder: list posts in a grid with a card made of Webora blocks, filtered by type, category, tag and author, with pagination or a "Load more" button, or as the slides of a Slider. Headings, text, buttons, images and container links can show the title, excerpt, date, author, terms, featured image or link of the post.

Pattern library: 33 ready-made sections and 4 full pages (landing, about, services, blog) made of Webora blocks. Insert them from the block inserter, the Webora Library window or when you create a page. Sections follow your theme's colors and fonts.

Accordion and Tabs: native collapsible items with optional FAQ structured data, and accessible tabs that can turn into an accordion on phones and tablets. Style headers, icons, tabs and panels — including the open item and the selected tab — from the Styles tab.

Slider: a carousel of slides made of any blocks, with slides per view and gap per device, arrows, dots, looping and accessible autoplay that pauses on hover and focus and respects reduced motion. Without JavaScript it stays a swipeable strip.

Custom icons: upload your own SVG icons in the icon picker and use them in Icon and Button blocks. Only the shapes are kept — scripts, styles and links are removed — and icons take the text color and size.

If the plugin is deactivated, content stays in place but Webora styles are no longer applied.

== Frequently Asked Questions ==

= Does it work with my theme? =

Yes. The blocks work with block themes and classic themes, and use the colors, fonts and spacing of your theme.

= Does it slow down my site? =

Only the styles of the blocks used on a page are printed. Scripts load only on pages with an entrance animation, lightbox, tabs, slider or "Load more" button.

= Does the plugin collect data or connect to other services? =

No. Everything, including icons and pattern images, is part of the plugin.

= What happens to my content if I deactivate or delete the plugin? =

Your content stays in the posts, but Webora styles are no longer applied. Deleting the plugin also removes its settings: design tokens, style presets, breakpoints and custom icons. Export them first if you may need them later.

== Screenshots ==

1. A landing page made of Webora blocks in the block editor.
2. An empty Container offers a choice of layouts.
3. Webora Library: ready-made sections and pages.
4. Design System: colors, gradients, font sizes, spacing, shadows and breakpoints.
5. The same landing page on the site.

== Source code ==

The JavaScript and CSS in the `build` folder are compiled from the sources at https://github.com/evhenbulba/webora-blocks with `@wordpress/scripts`. To build the plugin, run `npm install` and `npm run build`.

== Credits ==

Icons: Lucide (https://lucide.dev), ISC License.

== Changelog ==

= 1.0.0 =
* Container block with a choice of starting layouts, and Webora Style Engine.
* Advanced Heading, Advanced Text and Advanced Button blocks; typography for Container.
* Advanced Image, Icon, Spacer and Divider blocks; icons in Button; transform, filter, opacity and transition effects.
* Design System screen with design tokens.
* Style presets with a live link to blocks and a Style Presets screen.
* Design export and import.
* Entrance animations on scroll.
* Link a whole Container (clickable cards).
* Advanced Gallery block and a lightbox for images.
* Loop Builder block and dynamic data from posts.
* Pattern library with ready-made sections, 4 pages and the Webora Library window.
* Accordion and Tabs blocks, block parts with open and active states, FAQ structured data.
* FAQ, features in tabs and monthly/yearly pricing patterns.
* Slider block; testimonials, logos and features carousel patterns.
* Loop Builder: "Load more" button and posts as slides of a Slider; latest posts carousel pattern.
* Tabs can turn into an accordion on small screens.
* WP-CLI commands for design export and import.
* Configurable tablet and phone breakpoints, also in design export and import.
* Custom SVG icons for Icon and Button, cleaned on upload, also in design export and import.
