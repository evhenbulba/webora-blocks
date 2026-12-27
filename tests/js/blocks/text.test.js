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
import heading from '../../../src/blocks/heading/settings';
import text from '../../../src/blocks/text/settings';

describe( 'webora/text', () => {
	beforeAll( () => {
		registerBlockType( text.metadata, text.settings );
		registerBlockType( heading.metadata, heading.settings );
	} );
	afterAll( () => {
		unregisterBlockType( 'webora/text' );
		unregisterBlockType( 'webora/heading' );
	} );

	it( 'saves a paragraph without style classes', () => {
		const html = serialize(
			createBlock( 'webora/text', {
				content: 'Hello',
				wbStyle: { version: 1, values: { color: { desktop: '#222' } } },
			} )
		);
		expect( html ).toContain( '<p class="wp-block-webora-text">Hello</p>' );
		expect( html ).not.toMatch( /wb-[0-9a-f]{8}|style="/ );
	} );

	it( 'converts from core/paragraph', () => {
		const [ from ] = text.settings.transforms.from;
		expect( from.transform( { content: 'Hi' } ).name ).toBe(
			'webora/text'
		);
	} );

	it( 'converts to Advanced Heading keeping the style', () => {
		const wbStyle = { version: 1, values: { color: { desktop: '#222' } } };
		const to = heading.settings.transforms.from.find( ( item ) =>
			item.blocks.includes( 'webora/text' )
		);
		const block = to.transform( { content: 'Hi', wbStyle } );
		expect( block.name ).toBe( 'webora/heading' );
		expect( block.attributes.wbStyle ).toEqual( wbStyle );
	} );

	it( 'merges content', () => {
		expect(
			text.settings.merge( { content: 'Hello ' }, { content: 'world' } )
		).toEqual( { content: 'Hello world' } );
	} );
} );
