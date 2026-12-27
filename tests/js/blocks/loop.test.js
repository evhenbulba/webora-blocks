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
import loop from '../../../src/blocks/loop/settings';
import heading from '../../../src/blocks/heading/settings';
import {
	DEFAULT_QUERY,
	TEMPLATE,
	nextQueryId,
	restQuery,
} from '../../../src/blocks/loop/query';

describe( 'webora/loop', () => {
	beforeAll( () => {
		registerBlockType( heading.metadata, heading.settings );
		registerBlockType( loop.metadata, loop.settings );
	} );
	afterAll( () => {
		unregisterBlockType( 'webora/loop' );
		unregisterBlockType( 'webora/heading' );
	} );

	it( 'saves the template inside the wrapper and keeps defaults out of the comment', () => {
		const html = serialize(
			createBlock( 'webora/loop', { queryId: 2 }, [
				createBlock( 'webora/heading', { content: 'Card' } ),
			] )
		);
		expect( html ).toContain( '<!-- wp:webora/loop {"queryId":2} -->' );
		expect( html ).toContain(
			'<div class="wp-block-webora-loop"><!-- wp:webora/heading -->'
		);
	} );

	it( 'defaults to a responsive grid and the latest posts', () => {
		const { attributes } = loop.metadata;
		expect( attributes.query.default ).toEqual( DEFAULT_QUERY );
		expect( attributes.wbStyle.default.values ).toEqual( {
			display: { desktop: 'grid' },
			gridTemplateColumns: {
				desktop: 'repeat(3, 1fr)',
				tablet: 'repeat(2, 1fr)',
				mobile: '1fr',
			},
			gap: { desktop: { row: '24px', column: '24px' } },
		} );
	} );

	it( 'starts with a linked card of the featured image, title and excerpt', () => {
		const [ [ name, attributes, inner ] ] = TEMPLATE;
		expect( name ).toBe( 'webora/container' );
		expect( attributes.wbDynamic.url.source ).toBe( 'post-permalink' );
		expect(
			inner.map( ( [ block, { wbDynamic } ] ) => [
				block,
				Object.values( wbDynamic )[ 0 ].source,
			] )
		).toEqual( [
			[ 'webora/image', 'featured-image' ],
			[ 'webora/heading', 'post-title' ],
			[ 'webora/text', 'post-excerpt' ],
		] );
	} );

	it( 'maps the query to REST arguments for the preview', () => {
		expect(
			restQuery(
				{
					postType: 'post',
					perPage: 99,
					orderBy: 'rand',
					order: 'asc',
					terms: { category: [ 3 ], nope: [ 4 ] },
					author: 7,
					offset: 2,
					excludeCurrent: true,
					sticky: 'only',
				},
				{ category: 'categories' },
				12
			)
		).toEqual( {
			status: 'publish',
			per_page: 24,
			orderby: 'date',
			order: 'asc',
			categories: [ 3 ],
			author: 7,
			offset: 2,
			exclude: [ 12 ],
			sticky: true,
		} );
		expect(
			restQuery( { postType: 'page', orderBy: 'menu_order' } )
		).toMatchObject( {
			orderby: 'menu_order',
			per_page: 6,
		} );
	} );

	it( 'numbers a new loop after the others', () => {
		const blocks = [
			{
				clientId: 'a',
				name: 'webora/loop',
				attributes: { queryId: 4 },
				innerBlocks: [],
			},
			{
				clientId: 'b',
				name: 'webora/container',
				attributes: {},
				innerBlocks: [
					{
						clientId: 'c',
						name: 'webora/loop',
						attributes: { queryId: 9 },
						innerBlocks: [],
					},
				],
			},
			{
				clientId: 'd',
				name: 'webora/loop',
				attributes: {},
				innerBlocks: [],
			},
		];
		expect( nextQueryId( blocks, 'd' ) ).toBe( 10 );
		expect( nextQueryId( [], 'd' ) ).toBe( 1 );
	} );
} );
