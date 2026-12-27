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
import image from '../../../src/blocks/image/settings';
import {
	altHelp,
	imageFromMedia,
	isAllowedImageUrl,
} from '../../../src/blocks/image/media';

describe( 'webora/image', () => {
	beforeAll( () => registerBlockType( image.metadata, image.settings ) );
	afterAll( () => unregisterBlockType( 'webora/image' ) );

	it( 'saves a figure with a linked image and a caption', () => {
		const html = serialize(
			createBlock( 'webora/image', {
				id: 12,
				url: 'https://example.com/a.jpg',
				alt: 'A',
				width: 1200,
				height: 800,
				caption: 'Hello',
				href: 'https://example.com',
				linkTarget: '_blank',
				rel: 'noopener',
				wbStyle: {
					version: 1,
					values: { objectFit: { desktop: 'cover' } },
				},
			} )
		);
		expect( html ).toContain(
			'<figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="https://example.com" target="_blank" rel="noopener"><img class="wp-image-12" src="https://example.com/a.jpg" alt="A" width="1200" height="800"/></a><figcaption class="wp-element-caption">Hello</figcaption></figure>'
		);
		expect( html ).not.toMatch( /wb-[0-9a-f]{8}|style="/ );
	} );

	it( 'omits the link and an empty caption', () => {
		const html = serialize(
			createBlock( 'webora/image', {
				id: 3,
				url: 'https://example.com/b.jpg',
				alt: '',
			} )
		);
		expect( html ).toContain(
			'<figure class="wp-block-webora-image"><img class="wp-image-3" src="https://example.com/b.jpg" alt=""/></figure>'
		);
	} );

	it( 'saves nothing without an image', () => {
		expect( serialize( createBlock( 'webora/image', {} ) ) ).toBe(
			'<!-- wp:webora/image /-->'
		);
	} );

	it( 'reads sizes from media library and REST shapes', () => {
		expect(
			imageFromMedia(
				{
					id: 1,
					url: 'full.jpg',
					alt: 'x',
					sizes: {
						large: { url: 'l.jpg', width: 1024, height: 683 },
					},
				},
				'large'
			)
		).toEqual( {
			id: 1,
			url: 'l.jpg',
			width: 1024,
			height: 683,
			alt: 'x',
			sizeSlug: 'large',
		} );
		expect(
			imageFromMedia(
				{
					id: 2,
					source_url: 'f.jpg',
					alt_text: 'y',
					media_details: { width: 10, height: 5, sizes: {} },
				},
				'large'
			)
		).toEqual( {
			id: 2,
			url: 'f.jpg',
			width: 10,
			height: 5,
			alt: 'y',
			sizeSlug: 'large',
		} );
	} );

	it( 'accepts only http(s) image URLs', () => {
		expect( isAllowedImageUrl( 'https://example.com/a.jpg' ) ).toBe( true );
		expect( isAllowedImageUrl( 'javascript:alert(1)' ) ).toBe( false );
		expect( isAllowedImageUrl( 'data:image/png;base64,AAA' ) ).toBe(
			false
		);
	} );

	it( 'asks for alt text when the image is a link', () => {
		expect( altHelp( undefined ) ).toMatch( /decorative/ );
		expect( altHelp( 'https://example.com' ) ).toMatch( /Required/ );
	} );
} );
