/**
 * WordPress dependencies
 */
import { createBlock } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import metadata from './block.json';
import Edit from './edit';
import save from './save';

export default {
	metadata,
	settings: {
		edit: Edit,
		save,
		merge: ( attributes, attributesToMerge ) => ( {
			content:
				( attributes.content || '' ) +
				( attributesToMerge.content || '' ),
		} ),
		transforms: {
			from: [
				{
					type: 'block',
					blocks: [ 'core/paragraph' ],
					transform: ( { content } ) =>
						createBlock( 'webora/text', { content } ),
				},
			],
			to: [
				{
					type: 'block',
					blocks: [ 'core/paragraph' ],
					transform: ( { content } ) =>
						createBlock( 'core/paragraph', { content } ),
				},
			],
		},
	},
};
