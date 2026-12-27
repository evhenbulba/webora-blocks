/**
 * External dependencies
 */
import fs from 'fs';
import path from 'path';

const dir = path.join( __dirname, '../../../src/blocks' );
const blocks = fs
	.readdirSync( dir )
	.filter( ( name ) =>
		fs.existsSync( path.join( dir, name, 'block.json' ) )
	);

describe( 'block.json declares wbPreset', () => {
	it.each( blocks )( '%s', ( name ) => {
		const metadata = JSON.parse(
			fs.readFileSync( path.join( dir, name, 'block.json' ), 'utf8' )
		);
		// The default keeps the attribute out of saved markup.
		expect( metadata.attributes.wbPreset ).toEqual( {
			type: 'string',
			default: '',
		} );
	} );
} );
