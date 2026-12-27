const path = require( 'path' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

const defaultEntry =
	typeof defaultConfig.entry === 'function' ? defaultConfig.entry() : defaultConfig.entry;

module.exports = {
	...defaultConfig,
	entry: {
		...defaultEntry,
		'editor/index': path.resolve( __dirname, 'src/editor/index.js' ),
		'admin/index': path.resolve( __dirname, 'src/admin/index.js' ),
		'entrance/index': path.resolve( __dirname, 'src/entrance/index.js' ),
		'lightbox/index': path.resolve( __dirname, 'src/lightbox/index.js' ),
		'library/index': path.resolve( __dirname, 'src/library/index.js' ),
		'loop-more/index': path.resolve( __dirname, 'src/loop-more/index.js' ),
	},
};
