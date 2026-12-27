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
import gallery from '../../../src/blocks/gallery/settings';
import image from '../../../src/blocks/image/settings';

describe( 'webora/gallery', () => {
	beforeAll( () => {
		registerBlockType( image.metadata, image.settings );
		registerBlockType( gallery.metadata, gallery.settings );
	} );
	afterAll( () => {
		unregisterBlockType( 'webora/gallery' );
		unregisterBlockType( 'webora/image' );
	} );

	it( 'saves a wrapper around its images and keeps the default layout out of the markup', () => {
		const block = createBlock( 'webora/gallery', {}, [
			createBlock( 'webora/image', {
				url: 'https://example.com/a.jpg',
				alt: 'A',
			} ),
		] );
		const html = serialize( block );
		expect( html ).toContain( '<div class="wp-block-webora-gallery">' );
		expect( html ).toContain( 'src="https://example.com/a.jpg"' );
		expect( html ).toContain( '<!-- wp:webora/gallery -->' );
	} );

	it( 'defaults to a responsive grid', () => {
		expect( gallery.metadata.attributes.wbStyle.default.values ).toEqual( {
			display: { desktop: 'grid' },
			gridTemplateColumns: {
				desktop: 'repeat(3, 1fr)',
				mobile: 'repeat(2, 1fr)',
			},
			gap: { desktop: { row: '16px', column: '16px' } },
		} );
	} );
} );
