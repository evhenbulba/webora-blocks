/**
 * WordPress dependencies
 */
import { registerBlockType, unregisterBlockType } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import gallery from '../../../src/blocks/gallery/settings';
import image from '../../../src/blocks/image/settings';
import { imagesToBlocks } from '../../../src/blocks/gallery/media';
import { transforms } from '../../../src/blocks/gallery/transforms';

const coreImage = ( attributes ) => ( {
	name: 'core/image',
	attributes,
	innerBlocks: [],
} );

describe( 'gallery editor helpers', () => {
	beforeAll( () => {
		registerBlockType( image.metadata, image.settings );
		registerBlockType( gallery.metadata, gallery.settings );
	} );
	afterAll( () => {
		unregisterBlockType( 'webora/gallery' );
		unregisterBlockType( 'webora/image' );
	} );

	it( 'turns chosen media into Advanced Image blocks', () => {
		const [ block ] = imagesToBlocks( [
			{
				id: 7,
				url: 'https://example.com/full.jpg',
				alt: 'Seven',
				sizes: {
					large: {
						url: 'https://example.com/large.jpg',
						width: 1024,
						height: 768,
					},
				},
			},
		] );
		expect( block.name ).toBe( 'webora/image' );
		expect( block.attributes ).toMatchObject( {
			id: 7,
			url: 'https://example.com/large.jpg',
			alt: 'Seven',
			width: 1024,
			height: 768,
			sizeSlug: 'large',
		} );
	} );

	it( 'converts a core gallery', () => {
		const fromCore = transforms.from.find( ( item ) =>
			item.blocks.includes( 'core/gallery' )
		);
		const block = fromCore.transform( {}, [
			coreImage( {
				id: 3,
				url: 'https://example.com/3.jpg',
				alt: 'Three',
				caption: 'Caption',
				href: 'https://example.com',
				width: '300',
			} ),
			{ name: 'core/paragraph', attributes: {}, innerBlocks: [] },
		] );
		expect( block.name ).toBe( 'webora/gallery' );
		expect( block.innerBlocks ).toHaveLength( 1 );
		expect( block.innerBlocks[ 0 ].attributes ).toMatchObject( {
			id: 3,
			url: 'https://example.com/3.jpg',
			alt: 'Three',
			href: 'https://example.com',
			width: 300,
		} );
	} );

	it( 'groups selected Advanced Images into a gallery', () => {
		const fromImages = transforms.from.find(
			( item ) => item.isMultiBlock
		);
		const block = fromImages.transform( [
			{ url: 'https://example.com/a.jpg', alt: 'A' },
			{ url: 'https://example.com/b.jpg', alt: 'B' },
		] );
		expect(
			block.innerBlocks.map( ( item ) => item.attributes.alt )
		).toEqual( [ 'A', 'B' ] );
	} );
} );
