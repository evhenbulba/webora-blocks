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
import { resolveHeadingTag } from '../../../src/blocks/heading/constants';

describe( 'webora/heading', () => {
	beforeAll( () => registerBlockType( heading.metadata, heading.settings ) );
	afterAll( () => unregisterBlockType( 'webora/heading' ) );

	it( 'saves the heading tag without style classes', () => {
		const html = serialize(
			createBlock( 'webora/heading', {
				content: 'Hello',
				level: 3,
				wbStyle: {
					version: 1,
					values: { fontSize: { desktop: '40px' } },
				},
			} )
		);
		expect( html ).toContain(
			'<h3 class="wp-block-webora-heading">Hello</h3>'
		);
		expect( html ).not.toMatch( /wb-[0-9a-f]{8}|style="/ );
	} );

	it( 'uses the tag override', () => {
		const html = serialize(
			createBlock( 'webora/heading', { content: 'Hello', tagName: 'p' } )
		);
		expect( html ).toContain(
			'<p class="wp-block-webora-heading">Hello</p>'
		);
	} );

	it( 'resolves only allowed tags', () => {
		expect( resolveHeadingTag( 9, '' ) ).toBe( 'h2' );
		expect( resolveHeadingTag( 3, 'script' ) ).toBe( 'h3' );
		expect( resolveHeadingTag( 1, 'span' ) ).toBe( 'span' );
	} );

	it( 'converts from core/heading keeping the level', () => {
		const [ from ] = heading.settings.transforms.from;
		const block = from.transform( { content: 'Hi', level: 4 } );
		expect( block.name ).toBe( 'webora/heading' );
		expect( block.attributes.level ).toBe( 4 );
	} );

	it( 'merges content', () => {
		expect(
			heading.settings.merge(
				{ content: 'Hello ' },
				{ content: 'world' }
			)
		).toEqual( { content: 'Hello world' } );
	} );
} );
