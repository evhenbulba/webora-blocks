/**
 * WordPress dependencies
 */
import {
	createBlock,
	registerBlockType,
	serialize,
	unregisterBlockType,
} from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import baseStyles from '../../../schema/base-styles.json';
import fixture from '../../fixtures/base-styles/spacer-divider.json';
import { compileBaseStyles } from '../../../src/style-engine';
import spacer from '../../../src/blocks/spacer/settings';
import divider from '../../../src/blocks/divider/settings';
import {
	alignmentFromMargin,
	marginForAlignment,
} from '../../../src/blocks/divider/edit';

describe( 'webora/spacer and webora/divider', () => {
	beforeAll( () => {
		registerBlockType( spacer.metadata, spacer.settings );
		registerBlockType( divider.metadata, divider.settings );
	} );
	afterAll( () => {
		unregisterBlockType( 'webora/spacer' );
		unregisterBlockType( 'webora/divider' );
	} );

	it( 'saves minimal markup', () => {
		expect( serialize( createBlock( 'webora/spacer' ) ) ).toContain(
			'<div aria-hidden="true" class="wp-block-webora-spacer"></div>'
		);
		expect( serialize( createBlock( 'webora/divider' ) ) ).toContain(
			'<hr class="wp-block-webora-divider"/>'
		);
	} );

	it( 'compiles base styles like PHP', () => {
		for ( const [ name, css ] of Object.entries( fixture.blocks ) ) {
			expect(
				compileBaseStyles(
					schema,
					baseStyles,
					name,
					`.wp-block-${ name.replace( '/', '-' ) }`
				)
			).toBe( css );
		}
	} );

	it( 'maps divider alignment to margins', () => {
		expect( marginForAlignment( 'center' ) ).toEqual( {
			left: 'auto',
			right: 'auto',
		} );
		expect( marginForAlignment( 'left' ) ).toEqual( {
			left: '0',
			right: 'auto',
		} );
		expect( marginForAlignment( 'right' ) ).toEqual( {
			left: 'auto',
			right: '0',
		} );
		expect( alignmentFromMargin( { left: 'auto', right: '0' } ) ).toBe(
			'right'
		);
		expect( alignmentFromMargin( undefined ) ).toBeUndefined();
	} );
} );
