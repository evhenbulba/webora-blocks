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
import container from '../../../src/blocks/container/settings';
import { resolveTagName } from '../../../src/blocks/container/constants';

describe( 'webora/container', () => {
	beforeAll( () =>
		registerBlockType( container.metadata, container.settings )
	);
	afterAll( () => unregisterBlockType( 'webora/container' ) );

	it( 'saves minimal markup without style classes', () => {
		const block = createBlock( 'webora/container', {
			tagName: 'section',
			wbStyle: { version: 1, values: { display: { desktop: 'grid' } } },
		} );
		const html = serialize( block );
		expect( html ).toContain(
			'<section class="wp-block-webora-container"></section>'
		);
		expect( html ).not.toMatch( /wb-[0-9a-f]{8}/ );
	} );

	it( 'falls back to div for unknown tags', () => {
		expect( resolveTagName( 'script' ) ).toBe( 'div' );
		expect( resolveTagName( 'nav' ) ).toBe( 'nav' );
	} );

	it( 'keeps the link out of the saved markup', () => {
		const block = createBlock( 'webora/container', {
			url: 'https://example.com',
			linkTarget: '_blank',
			linkLabel: 'Read more',
		} );
		const html = serialize( block );
		expect( html ).toContain(
			'<div class="wp-block-webora-container"></div>'
		);
		expect( html ).toContain( '"url":"https://example.com"' );
		expect( html ).not.toContain( '<a ' );
	} );
} );
