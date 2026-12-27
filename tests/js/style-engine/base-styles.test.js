/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import baseStyles from '../../../schema/base-styles.json';
import fixture from '../../fixtures/base-styles/button.json';
import { compileBaseStyles } from '../../../src/style-engine';

describe( 'compileBaseStyles', () => {
	it( 'matches the shared fixture', () => {
		expect(
			compileBaseStyles( schema, baseStyles, fixture.block, fixture.root )
		).toBe( fixture.expected.join( '' ) );
	} );

	it( 'ignores invalid entries and unknown blocks', () => {
		const custom = {
			'x/y': [
				{
					modifier: '{}',
					style: { values: { color: { desktop: '#000' } } },
				},
				{ modifier: '.ok' },
				'broken',
			],
		};
		expect( compileBaseStyles( schema, custom, 'x/y', '.r' ) ).toBe( '' );
		expect(
			compileBaseStyles( schema, custom, 'unknown/block', '.r' )
		).toBe( '' );
	} );
} );
