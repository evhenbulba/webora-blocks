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
import button from '../../../src/blocks/button/settings';
import { resolveSize } from '../../../src/blocks/button/constants';

describe( 'webora/button', () => {
	beforeAll( () => registerBlockType( button.metadata, button.settings ) );
	afterAll( () => unregisterBlockType( 'webora/button' ) );

	it( 'saves a link with target, rel and size classes', () => {
		const html = serialize(
			createBlock( 'webora/button', {
				text: 'Go',
				url: 'https://example.com',
				linkTarget: '_blank',
				rel: 'noopener',
				size: 'large',
				wbStyle: { version: 1, values: { color: { desktop: '#fff' } } },
			} )
		);
		expect( html ).toContain(
			'<a class="wp-block-webora-button wp-element-button has-size-large" href="https://example.com" target="_blank" rel="noopener">Go</a>'
		);
		expect( html ).not.toMatch( /wb-[0-9a-f]{8}|style="/ );
	} );

	it( 'saves a link-less button', () => {
		const html = serialize(
			createBlock( 'webora/button', { text: 'Go' } )
		);
		expect( html ).toContain(
			'<a class="wp-block-webora-button wp-element-button has-size-medium">Go</a>'
		);
	} );

	it( 'falls back to the medium size', () => {
		expect( resolveSize( 'huge' ) ).toBe( 'medium' );
		expect( resolveSize( 'small' ) ).toBe( 'small' );
	} );

	it( 'icon does not change saved markup', () => {
		const element = ( html ) => html.replace( /<!--[^>]*-->/g, '' ).trim();
		const plain = serialize(
			createBlock( 'webora/button', { text: 'Go' } )
		);
		const withIcon = serialize(
			createBlock( 'webora/button', {
				text: 'Go',
				icon: 'arrow-right',
				iconPosition: 'before',
			} )
		);
		expect( withIcon ).toContain( '"icon":"arrow-right"' );
		expect( element( withIcon ) ).toBe( element( plain ) );
	} );
} );
