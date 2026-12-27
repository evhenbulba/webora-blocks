/* eslint-disable no-console */
const { execFileSync } = require( 'child_process' );
const fs = require( 'fs' );
const { statSync } = fs;

const zip = process.argv[ 2 ];
const entries = execFileSync( 'unzip', [ '-Z1', zip ], { encoding: 'utf8' } )
	.split( '\n' )
	.filter( Boolean )
	.map( ( entry ) => entry.replace( /^webora-blocks\//, '' ) );

const required = [
	'webora-blocks.php',
	'readme.txt',
	'schema/style-schema.json',
	'includes/Core/Plugin.php',
	'includes/StyleEngine/Compiler.php',
	'build/editor/index.js',
	'build/blocks/container/block.json',
	'build/blocks/container/style-index.css',
	'build/blocks/gallery/block.json',
	'build/blocks/loop/block.json',
	'build/blocks/loop/style-index.css',
	'includes/Rendering/Loop.php',
	'includes/Rendering/Dynamic.php',
	'build/blocks/heading/block.json',
	'build/blocks/text/block.json',
	'build/blocks/button/block.json',
	'schema/base-styles.json',
	'icons/index.json',
	'icons/LICENSE',
	'uninstall.php',
	'build/admin/index.js',
	'build/admin/index.css',
	'icons/svg/arrow-right.icon.json',
	'build/blocks/image/block.json',
	'build/blocks/icon/block.json',
	'build/blocks/spacer/block.json',
	'build/blocks/divider/block.json',
	'includes/StyleEngine/Merger.php',
	'includes/StylePresets/Presets.php',
	'includes/StylePresets/RestController.php',
	'includes/DesignTransfer/Exporter.php',
	'includes/DesignTransfer/Importer.php',
	'includes/DesignTransfer/RestController.php',
	'build/entrance/index.js',
	'build/entrance/style-index.css',
	'build/lightbox/index.js',
	'build/lightbox/style-index.css',
	'includes/Rendering/Lightbox.php',
	'includes/Core/LightboxAssets.php',
	'includes/Core/EntranceAssets.php',
	'patterns/manifest.php',
	'patterns/hero-centered.php',
	'patterns/page-landing.php',
	'assets/patterns/hero.svg',
	'includes/Patterns/Library.php',
	'build/library/index.js',
	'build/library/index.css',
	'build/blocks/accordion/block.json',
	'build/blocks/accordion/style-index.css',
	'build/blocks/accordion-item/block.json',
	'build/blocks/tabs/block.json',
	'build/blocks/tabs/view.js',
	'build/blocks/tabs/style-index.css',
	'build/blocks/tab/block.json',
	'includes/StyleEngine/Parts.php',
	'includes/Rendering/Accordion.php',
	'includes/Rendering/FaqSchema.php',
	'includes/Rendering/Tabs.php',
	'build/blocks/slider/block.json',
	'build/blocks/slider/view.js',
	'build/blocks/slider/style-index.css',
	'build/blocks/slide/block.json',
	'includes/Rendering/Slider.php',
	'build/loop-more/index.js',
	'includes/Core/LoopMoreAssets.php',
	'includes/DesignTransfer/Cli.php',
	'includes/DesignSystem/Breakpoints.php',
	'includes/Rendering/BlockCss.php',
	'includes/Icons/SvgSanitizer.php',
	'includes/Icons/CustomIcons.php',
	'includes/Icons/RestController.php',
];
const forbidden = [
	/^src\//,
	/^tests\//,
	/^node_modules\//,
	/^vendor\//,
	/^\.github\//,
	/^docs\//,
	/\.map$/,
];
const budgets = {
	'build/blocks/container/style-index.css': 2048,
	'build/editor/index.js': 153600,
	'build/admin/index.js': 153600,
	'build/admin/index.css': 51200,
	'build/entrance/index.js': 1536,
	'build/entrance/style-index.css': 1536,
	'build/lightbox/index.js': 3072,
	'build/lightbox/style-index.css': 2048,
	'build/blocks/loop/style-index.css': 1024,
	'build/library/index.js': 20480,
	'build/library/index.css': 4096,
	'build/blocks/accordion/style-index.css': 2048,
	'build/blocks/tabs/view.js': 2048,
	'build/blocks/tabs/style-index.css': 1536,
	'build/blocks/slider/view.js': 3072,
	'build/blocks/slider/style-index.css': 2048,
	'build/loop-more/index.js': 1536,
};

const problems = [
	...required
		.filter( ( file ) => ! entries.includes( file ) )
		.map( ( file ) => `missing: ${ file }` ),
	...entries
		.filter( ( entry ) =>
			forbidden.some( ( pattern ) => pattern.test( entry ) )
		)
		.map( ( entry ) => `forbidden: ${ entry }` ),
	...Object.entries( budgets )
		.filter( ( [ file, max ] ) => statSync( file ).size > max )
		.map( ( [ file, max ] ) => `over budget (${ max } bytes): ${ file }` ),
];

const read = ( file ) => fs.readFileSync( file, 'utf8' );
const adminCss = read( 'build/admin/index.css' );
if ( ! adminCss.includes( '.wb\\:' ) ) {
	problems.push( 'build/admin/index.css: no wb: utilities' );
}
// Preflight resets html and box-sizing/border on every element; Tailwind's
// @property fallback (custom properties on *, ::before) is allowed.
if (
	/html\s*,\s*:host\s*\{|box-sizing:\s*border-box;\s*border:\s*0\s+solid/.test(
		adminCss
	)
) {
	problems.push( 'build/admin/index.css: Tailwind preflight found' );
}
for ( const file of [
	'build/editor/index.css',
	'build/blocks/container/style-index.css',
] ) {
	if (
		read( file ).includes( '--wb-' ) ||
		read( file ).includes( '.wb\\:' )
	) {
		problems.push( `${ file }: Tailwind output leaked` );
	}
}

const illustrations = entries
	.filter(
		( entry ) =>
			entry.startsWith( 'assets/patterns/' ) && entry.endsWith( '.svg' )
	)
	.reduce( ( sum, entry ) => sum + statSync( entry ).size, 0 );
if ( illustrations > 40960 ) {
	problems.push(
		`assets/patterns: ${ illustrations } bytes, over budget (40960)`
	);
}

if ( problems.length ) {
	console.error( problems.join( '\n' ) );
	process.exit( 1 );
}
console.log( `${ zip }: ${ entries.length } files OK` );
