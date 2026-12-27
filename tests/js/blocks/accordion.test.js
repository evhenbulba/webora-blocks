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
import accordion from '../../../src/blocks/accordion/settings';
import accordionItem from '../../../src/blocks/accordion-item/settings';
import text from '../../../src/blocks/text/settings';
import { transforms } from '../../../src/blocks/accordion/transforms';
import { extraOpenItems, otherItems } from '../../../src/blocks/accordion/open';

describe( 'webora/accordion', () => {
	beforeAll( () => {
		registerBlockType( text.metadata, text.settings );
		registerBlockType( accordion.metadata, accordion.settings );
		registerBlockType( accordionItem.metadata, accordionItem.settings );
		// Stand-in for the core block: only its attributes matter here.
		registerBlockType( 'core/details', {
			apiVersion: 3,
			title: 'Details',
			category: 'text',
			attributes: {
				summary: { type: 'string' },
				showContent: { type: 'boolean', default: false },
			},
			save: () => null,
		} );
	} );
	afterAll( () => {
		unregisterBlockType( 'core/details' );
		unregisterBlockType( 'webora/accordion-item' );
		unregisterBlockType( 'webora/accordion' );
		unregisterBlockType( 'webora/text' );
	} );

	it( 'saves details, a summary title and the content', () => {
		const html = serialize(
			createBlock( 'webora/accordion', {}, [
				createBlock(
					'webora/accordion-item',
					{ title: 'Why <em>us</em>?', open: true },
					[ createBlock( 'webora/text', { content: 'Because.' } ) ]
				),
				createBlock( 'webora/accordion-item', { title: 'Price' } ),
			] )
		);
		expect( html ).toContain( '<!-- wp:webora/accordion -->' );
		expect( html ).toContain(
			'<!-- wp:webora/accordion-item {"open":true} -->'
		);
		expect( html ).toContain(
			'<details open class="wp-block-webora-accordion-item"><summary class="wp-block-webora-accordion-item__header"><span class="wp-block-webora-accordion-item__title">Why <em>us</em>?</span></summary><div class="wp-block-webora-accordion-item__content">'
		);
		expect( html ).toContain(
			'<details class="wp-block-webora-accordion-item"><summary class="wp-block-webora-accordion-item__header"><span class="wp-block-webora-accordion-item__title">Price</span></summary>'
		);
	} );

	it( 'keeps the default layout and parts out of the markup', () => {
		const html = serialize( createBlock( 'webora/accordion' ) );
		expect( html ).toBe(
			'<!-- wp:webora/accordion -->\n<div class="wp-block-webora-accordion"></div>\n<!-- /wp:webora/accordion -->'
		);
		expect(
			Object.keys( accordion.metadata.supports.webora.parts )
		).toEqual( [ 'item', 'header', 'icon', 'content' ] );
	} );

	it( 'turns selected core/details blocks into one accordion and back', () => {
		// Called directly, as in gallery-editor.test.js.
		const from = transforms.from.find( ( item ) =>
			item.blocks.includes( 'core/details' )
		);
		const inner = createBlock( 'webora/text', { content: 'A' } );
		const block = from.transform(
			[ { summary: 'One', showContent: true }, { summary: 'Two' } ],
			[ [ inner ], [] ]
		);
		expect( block.name ).toBe( 'webora/accordion' );
		expect( block.innerBlocks.map( ( item ) => item.attributes ) ).toEqual(
			[
				expect.objectContaining( { title: 'One', open: true } ),
				expect.objectContaining( { title: 'Two', open: false } ),
			]
		);
		expect( block.innerBlocks[ 0 ].innerBlocks[ 0 ].name ).toBe(
			'webora/text'
		);

		const to = transforms.to.find( ( item ) =>
			item.blocks.includes( 'core/details' )
		);
		const back = to.transform( block.attributes, block.innerBlocks );
		expect( back.map( ( item ) => item.name ) ).toEqual( [
			'core/details',
			'core/details',
		] );
		expect( back.map( ( item ) => item.attributes ) ).toEqual( [
			{ summary: 'One', showContent: true },
			{ summary: 'Two', showContent: false },
		] );
		expect( back[ 0 ].innerBlocks[ 0 ].name ).toBe( 'webora/text' );
	} );
} );

describe( 'one open item', () => {
	const item = ( clientId, open ) => ( {
		clientId,
		attributes: { open },
	} );

	it( 'finds open items after the first one', () => {
		expect(
			extraOpenItems( [
				item( 'a', false ),
				item( 'b', true ),
				item( 'c', true ),
				item( 'd', true ),
			] )
		).toEqual( [ 'c', 'd' ] );
		expect( extraOpenItems( [ item( 'a', true ) ] ) ).toEqual( [] );
	} );

	it( 'lists the other items of the accordion', () => {
		expect( otherItems( [ 'a', 'b', 'c' ], 'b' ) ).toEqual( [ 'a', 'c' ] );
	} );
} );
