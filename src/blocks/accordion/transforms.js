/**
 * WordPress dependencies
 */
import { createBlock } from '@wordpress/blocks';

export const transforms = {
	from: [
		{
			type: 'block',
			blocks: [ 'core/details' ],
			isMultiBlock: true,
			// Multi-block transforms get a list of attributes and a list of
			// inner blocks, one entry per selected block.
			transform: ( attributes, innerBlocks ) =>
				createBlock(
					'webora/accordion',
					{},
					attributes.map( ( { summary, showContent }, index ) =>
						createBlock(
							'webora/accordion-item',
							{ title: summary ?? '', open: !! showContent },
							innerBlocks[ index ] ?? []
						)
					)
				),
		},
	],
	to: [
		{
			type: 'block',
			blocks: [ 'core/details' ],
			transform: ( attributes, innerBlocks ) =>
				innerBlocks.map( ( item ) =>
					createBlock(
						'core/details',
						{
							summary: item.attributes.title,
							showContent: item.attributes.open,
						},
						item.innerBlocks
					)
				),
		},
	],
};
