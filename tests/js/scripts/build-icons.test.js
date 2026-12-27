/**
 * External dependencies
 */
import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * Internal dependencies
 */
import nodes from 'lucide-static/icon-nodes.json';
import { buildIcons } from '../../../scripts/build-icons';

describe( 'buildIcons', () => {
	it( 'writes an index and one file per icon', () => {
		const dir = fs.mkdtempSync( path.join( os.tmpdir(), 'webora-icons-' ) );
		const count = buildIcons( dir );
		const index = JSON.parse(
			fs.readFileSync( path.join( dir, 'index.json' ), 'utf8' )
		);

		expect( count ).toBe( Object.keys( nodes ).length );
		expect( Object.keys( index ) ).toHaveLength( count );
		expect( index[ 'arrow-right' ].tags ).toContain( 'next' );
		expect(
			JSON.parse(
				fs.readFileSync(
					path.join( dir, 'svg', 'arrow-right.icon.json' ),
					'utf8'
				)
			)
		).toEqual( nodes[ 'arrow-right' ] );
		expect(
			Object.keys( index ).every( ( name ) =>
				/^[a-z0-9-]+$/.test( name )
			)
		).toBe( true );
		expect(
			fs.readFileSync( path.join( dir, 'LICENSE' ), 'utf8' )
		).toMatch( /ISC License/ );
		fs.rmSync( dir, { recursive: true } );
	} );
} );
