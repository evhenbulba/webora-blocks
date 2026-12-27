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
import icon from '../../../src/blocks/icon/settings';

describe( 'webora/icon', () => {
	beforeAll( () => registerBlockType( icon.metadata, icon.settings ) );
	afterAll( () => unregisterBlockType( 'webora/icon' ) );

	it( 'saves an empty span with the icon in the block comment', () => {
		const html = serialize(
			createBlock( 'webora/icon', { icon: 'rocket', label: 'Launch' } )
		);
		expect( html ).toContain( '"icon":"rocket"' );
		expect( html ).toContain(
			'<span class="wp-block-webora-icon"></span>'
		);
		expect( html ).not.toContain( '<svg' );
	} );

	it( 'saves a link when a URL is set', () => {
		const html = serialize(
			createBlock( 'webora/icon', {
				icon: 'rocket',
				url: 'https://example.com',
				linkTarget: '_blank',
				rel: 'noopener',
			} )
		);
		expect( html ).toContain(
			'<a class="wp-block-webora-icon" href="https://example.com" target="_blank" rel="noopener"></a>'
		);
	} );

	it( 'gives a linked icon its label as the accessible name', () => {
		const html = serialize(
			createBlock( 'webora/icon', {
				icon: 'rocket',
				label: 'Launch',
				url: 'https://example.com',
			} )
		);
		expect( html ).toContain(
			'<a class="wp-block-webora-icon" href="https://example.com" aria-label="Launch"></a>'
		);
	} );
} );
