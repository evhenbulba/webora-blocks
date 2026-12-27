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
import button from '../../../src/blocks/button/settings';
import image from '../../../src/blocks/image/settings';
import container from '../../../src/blocks/container/settings';

const blocks = { heading, text, button, image, container };

describe( 'wbDynamic attribute', () => {
	it.each( Object.keys( blocks ) )(
		'%s declares it with the post context',
		( key ) => {
			const { metadata } = blocks[ key ];
			expect( metadata.attributes.wbDynamic ).toEqual( {
				type: 'object',
				default: {},
			} );
			expect( metadata.usesContext ).toEqual( [ 'postId', 'postType' ] );
		}
	);

	it( 'keeps the saved markup and stores the sources in the comment', () => {
		registerBlockType( heading.metadata, heading.settings );
		const html = serialize(
			createBlock( 'webora/heading', {
				content: 'Static',
				wbDynamic: { content: { source: 'post-title' } },
			} )
		);
		unregisterBlockType( 'webora/heading' );
		expect( html ).toBe(
			'<!-- wp:webora/heading {"wbDynamic":{"content":{"source":"post-title"}}} -->\n<h2 class="wp-block-webora-heading">Static</h2>\n<!-- /wp:webora/heading -->'
		);
	} );
} );
