/* eslint-disable no-console */
const fs = require( 'fs' );
const path = require( 'path' );
const nodes = require( 'lucide-static/icon-nodes.json' );
const tags = require( 'lucide-static/tags.json' );

const NAME = /^[a-z0-9-]+$/;

/**
 * Writes icons/index.json (editor), icons/svg/<name>.icon.json (PHP) and the
 * Lucide license, which must ship with the icon data.
 *
 * @param {string} outDir Output directory.
 * @return {number} Number of icons written.
 */
function buildIcons( outDir ) {
	const svgDir = path.join( outDir, 'svg' );
	fs.rmSync( outDir, { recursive: true, force: true } );
	fs.mkdirSync( svgDir, { recursive: true } );
	const index = {};
	for ( const [ name, iconNodes ] of Object.entries( nodes ) ) {
		if ( ! NAME.test( name ) ) {
			continue;
		}
		index[ name ] = { tags: tags[ name ] ?? [], nodes: iconNodes };
		fs.writeFileSync(
			path.join( svgDir, `${ name }.icon.json` ),
			JSON.stringify( iconNodes )
		);
	}
	fs.copyFileSync(
		path.join(
			path.dirname( require.resolve( 'lucide-static/icon-nodes.json' ) ),
			'LICENSE'
		),
		path.join( outDir, 'LICENSE' )
	);
	fs.writeFileSync(
		path.join( outDir, 'index.json' ),
		JSON.stringify( index )
	);
	return Object.keys( index ).length;
}

module.exports = { buildIcons };

if ( require.main === module ) {
	const count = buildIcons( path.resolve( __dirname, '../icons' ) );
	console.log( `webora-blocks: ${ count } icons written to icons/` );
}
