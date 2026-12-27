/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import { compile, hasOverlay } from '../../../src/style-engine';

describe( 'compile targets', () => {
	it( 'ignores properties whose target is not declared', () => {
		const custom = {
			...schema,
			properties: {
				...schema.properties,
				scriptColor: { css: 'color', type: 'color', target: ' script' },
			},
		};
		expect(
			compile(
				custom,
				{ values: { scriptColor: { desktop: '#000' } } },
				'.x'
			)
		).toEqual( [] );
	} );

	it( 'treats only ::before as an overlay', () => {
		expect(
			hasOverlay( schema, { values: { linkColor: { desktop: '#000' } } } )
		).toBe( false );
		expect(
			hasOverlay( schema, {
				values: { overlayColor: { desktop: '#000' } },
			} )
		).toBe( true );
	} );
} );
