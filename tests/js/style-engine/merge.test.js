/**
 * External dependencies
 */
import fs from 'fs';
import path from 'path';

/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import { merge } from '../../../src/style-engine';

const dir = path.join( __dirname, '../../fixtures/merge' );
const files = fs
	.readdirSync( dir )
	.filter( ( file ) => file.endsWith( '.json' ) );

describe( 'shared merge fixtures', () => {
	it.each( files )( '%s', ( file ) => {
		const fixture = JSON.parse(
			fs.readFileSync( path.join( dir, file ), 'utf8' )
		);
		expect( merge( schema, fixture.preset, fixture.style ) ).toEqual(
			fixture.expected
		);
	} );
} );

describe( 'merge', () => {
	it( 'returns the block style when there is no preset', () => {
		const style = { version: 1, values: { width: { desktop: '50%' } } };
		expect( merge( schema, null, style ) ).toBe( style );
	} );

	it( 'does not change its arguments', () => {
		const preset = {
			values: { border: { desktop: { top: { width: '1px' } } } },
		};
		const copy = JSON.parse( JSON.stringify( preset ) );
		merge( schema, preset, {
			values: { border: { desktop: { top: { color: '#000' } } } },
		} );
		expect( preset ).toEqual( copy );
	} );
} );
