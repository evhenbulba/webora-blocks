/**
 * WordPress dependencies
 */
import { createBlock } from '@wordpress/blocks';

const toNumber = ( value ) =>
	Number.isFinite( parseInt( value, 10 ) )
		? parseInt( value, 10 )
		: undefined;

/**
 * Advanced Image from a core image block.
 *
 * @param {Object} block core/image block.
 * @return {Object} webora/image block.
 */
export function imageFromCore( block ) {
	const { id, url, alt, caption, href, width, height } = block.attributes;
	return createBlock( 'webora/image', {
		id,
		url,
		alt: alt ?? '',
		caption,
		href,
		width: toNumber( width ),
		height: toNumber( height ),
	} );
}

export const transforms = {
	from: [
		{
			type: 'block',
			blocks: [ 'core/gallery' ],
			transform: ( attributes, innerBlocks ) =>
				createBlock(
					'webora/gallery',
					{},
					innerBlocks
						.filter( ( block ) => block.name === 'core/image' )
						.map( imageFromCore )
				),
		},
		{
			type: 'block',
			blocks: [ 'webora/image' ],
			isMultiBlock: true,
			transform: ( attributesList ) =>
				createBlock(
					'webora/gallery',
					{},
					attributesList.map( ( attributes ) =>
						createBlock( 'webora/image', attributes )
					)
				),
		},
	],
};
