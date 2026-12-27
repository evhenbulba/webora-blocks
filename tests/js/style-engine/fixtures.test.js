/**
 * External dependencies
 */
import fs from 'fs';
import path from 'path';

/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import {
	compile,
	normalizeParts,
	sanitize,
	toCss,
} from '../../../src/style-engine';

const dir = path.join( __dirname, '../../fixtures/style' );
const files = fs
	.readdirSync( dir )
	.filter( ( file ) => file.endsWith( '.json' ) );

describe( 'shared style fixtures', () => {
	it.each( files )( '%s', ( file ) => {
		const fixture = JSON.parse(
			fs.readFileSync( path.join( dir, file ), 'utf8' )
		);
		const parts = normalizeParts( fixture.parts );
		const css = toCss(
			compile(
				schema,
				sanitize( schema, fixture.input, parts ),
				'{{selector}}',
				parts
			)
		);
		expect( css ).toBe( fixture.expected.join( '' ) );
	} );
} );

describe( 'custom breakpoints', () => {
	it( 'compile the fixtures with the saved widths', () => {
		const custom = { ...schema, breakpoints: { tablet: 900, mobile: 600 } };
		for ( const file of files ) {
			const fixture = JSON.parse(
				fs.readFileSync( path.join( dir, file ), 'utf8' )
			);
			const parts = normalizeParts( fixture.parts );
			const css = toCss(
				compile(
					custom,
					sanitize( custom, fixture.input, parts ),
					'{{selector}}',
					parts
				)
			);
			// Same as PHP: FixturesTest::test_custom_breakpoints().
			expect( css ).toBe(
				fixture.expected
					.join( '' )
					.replaceAll( '(max-width: 1024px)', '(max-width: 900px)' )
					.replaceAll( '(max-width: 767px)', '(max-width: 600px)' )
			);
		}
	} );
} );
