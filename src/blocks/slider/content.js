/**
 * WordPress dependencies
 */
import {
	createBlock,
	createBlocksFromInnerBlocksTemplate,
} from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import { DEFAULT_QUERY, TEMPLATE } from '../loop/query';

// Stable arrays: the block editor compares allowed blocks between renders.
const SLIDES = [ 'webora/slide' ];
const POSTS = [ 'webora/loop' ];

/**
 * What the slider shows: its own slides, or posts of a Loop Builder.
 *
 * @param {Object[]} blocks Inner blocks of the slider.
 * @return {string} 'posts' or 'slides'.
 */
export const contentOf = ( blocks ) =>
	blocks.some( ( block ) => block.name === 'webora/loop' )
		? 'posts'
		: 'slides';

/**
 * Blocks the track accepts: slides, or the one Loop Builder.
 *
 * @param {Object[]} blocks Inner blocks of the slider.
 * @return {string[]} Block names.
 */
export const allowedBlocksOf = ( blocks ) =>
	contentOf( blocks ) === 'posts' ? POSTS : SLIDES;

/**
 * A new slide with an empty Advanced Text block.
 *
 * @return {Object} Slide block.
 */
export const emptySlide = () =>
	createBlock( 'webora/slide', {}, [ createBlock( 'webora/text' ) ] );

/**
 * New inner blocks for a content type.
 *
 * @param {string} content 'posts' or 'slides'.
 * @return {Object[]} Blocks.
 */
export function blocksFor( content ) {
	if ( content === 'posts' ) {
		return [
			createBlock(
				'webora/loop',
				{ query: { ...DEFAULT_QUERY, perPage: 9 } },
				createBlocksFromInnerBlocksTemplate( TEMPLATE )
			),
		];
	}
	return [ emptySlide(), emptySlide(), emptySlide() ];
}

/**
 * Whether replacing the blocks would lose something the author made:
 * anything but empty Advanced Text blocks in the slides.
 *
 * @param {Object[]} blocks Inner blocks of the slider.
 * @return {boolean} True when there is content.
 */
export const hasContent = ( blocks ) =>
	blocks.some(
		( block ) =>
			block.name !== 'webora/slide' ||
			block.innerBlocks.some(
				( inner ) =>
					inner.name !== 'webora/text' ||
					// Rich text: a string or an object whose string is HTML.
					String( inner.attributes.content ?? '' ).trim() !== ''
			)
	);
