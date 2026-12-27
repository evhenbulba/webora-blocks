/**
 * WordPress dependencies
 */
import {
	createBlock,
	getBlockTypes,
	registerBlockType,
	unregisterBlockType,
} from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import {
	allowedBlocksOf,
	blocksFor,
	contentOf,
	hasContent,
} from '../../../src/blocks/slider/content';

const NAMES = [
	'webora/slide',
	'webora/loop',
	'webora/text',
	'webora/container',
	'webora/image',
	'webora/heading',
];

describe( 'slider content', () => {
	beforeAll( () => {
		// Minimal types: only names and attributes matter here.
		for ( const name of NAMES ) {
			registerBlockType( name, {
				apiVersion: 3,
				title: name,
				category: 'design',
				attributes: {
					content: { type: 'string' },
					query: { type: 'object' },
					level: { type: 'number' },
					wbDynamic: { type: 'object' },
				},
				save: () => null,
			} );
		}
	} );
	afterAll( () => {
		getBlockTypes().forEach( ( { name } ) => unregisterBlockType( name ) );
	} );

	const slide = ( ...inner ) => createBlock( 'webora/slide', {}, inner );

	it( 'tells slides from posts', () => {
		expect( contentOf( [ slide() ] ) ).toBe( 'slides' );
		expect( contentOf( [] ) ).toBe( 'slides' );
		expect( contentOf( [ createBlock( 'webora/loop' ) ] ) ).toBe( 'posts' );
	} );

	it( 'allows slides or the loop, not both', () => {
		expect( allowedBlocksOf( [ slide() ] ) ).toEqual( [ 'webora/slide' ] );
		// The same array every time.
		expect( allowedBlocksOf( [ slide() ] ) ).toBe( allowedBlocksOf( [] ) );
		expect( allowedBlocksOf( [ createBlock( 'webora/loop' ) ] ) ).toEqual( [
			'webora/loop',
		] );
	} );

	it( 'makes a loop of nine posts with the default card', () => {
		const [ loop, ...rest ] = blocksFor( 'posts' );
		expect( rest ).toEqual( [] );
		expect( loop.name ).toBe( 'webora/loop' );
		expect( loop.attributes.query ).toMatchObject( {
			postType: 'post',
			perPage: 9,
		} );
		expect( loop.innerBlocks[ 0 ].name ).toBe( 'webora/container' );
		expect(
			loop.innerBlocks[ 0 ].innerBlocks.map( ( block ) => block.name )
		).toEqual( [ 'webora/image', 'webora/heading', 'webora/text' ] );
	} );

	it( 'makes three empty slides', () => {
		const blocks = blocksFor( 'slides' );
		expect( blocks.map( ( block ) => block.name ) ).toEqual( [
			'webora/slide',
			'webora/slide',
			'webora/slide',
		] );
		expect( blocks[ 0 ].innerBlocks[ 0 ].name ).toBe( 'webora/text' );
		expect( hasContent( blocks ) ).toBe( false );
	} );

	it( 'finds content worth a confirmation', () => {
		const empty = createBlock( 'webora/text' );
		expect( hasContent( [ slide( empty ), slide() ] ) ).toBe( false );
		// The editor keeps rich text as an object.
		const richText = ( html ) => ( { toString: () => html } );
		expect(
			hasContent( [
				slide(
					createBlock( 'webora/text', { content: richText( '' ) } )
				),
			] )
		).toBe( false );
		expect(
			hasContent( [
				slide(
					createBlock( 'webora/text', {
						content: richText( '<b>Hi</b>' ),
					} )
				),
			] )
		).toBe( true );
		expect(
			hasContent( [
				slide( createBlock( 'webora/text', { content: 'Hi' } ) ),
			] )
		).toBe( true );
		expect( hasContent( [ slide( createBlock( 'webora/image' ) ) ] ) ).toBe(
			true
		);
		expect( hasContent( [ createBlock( 'webora/loop' ) ] ) ).toBe( true );
	} );
} );
