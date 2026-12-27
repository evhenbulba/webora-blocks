const path = require( 'path' );

// @wordpress/scripts drops its own PostCSS setup when a project config exists,
// so this repeats it and adds Tailwind only for the settings screen.
const adminDir = path.join( __dirname, 'src', 'admin' ) + path.sep;

module.exports = ( { file, mode } ) => {
	const resource = typeof file === 'string' ? file : file?.path ?? '';
	return {
		plugins: [
			...( resource.startsWith( adminDir )
				? [ require( '@tailwindcss/postcss' )() ]
				: [] ),
			...require( '@wordpress/postcss-plugins-preset' ),
			...( mode === 'production'
				? [
						require( 'cssnano' )( {
							preset: [ 'default', { discardComments: { removeAll: true } } ],
						} ),
				  ]
				: [] ),
		],
	};
};
