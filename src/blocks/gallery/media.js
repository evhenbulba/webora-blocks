/**
 * WordPress dependencies
 */
import { createBlock } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import { imageFromMedia } from '../image/media';

/**
 * Advanced Image blocks for media chosen in the media library.
 *
 * @param {Object[]} items Media items.
 * @return {Object[]} Blocks.
 */
export function imagesToBlocks( items ) {
	return ( items ?? [] ).map( ( item ) =>
		createBlock( 'webora/image', imageFromMedia( item, 'large' ) )
	);
}
