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
					blocks: [ 'core/heading' ],
					transform: ( { content, level } ) =>
						createBlock( 'webora/heading', { content, level } ),
				},
				{
					type: 'block',
					blocks: [ 'webora/text' ],
					transform: ( { content, wbStyle } ) =>
						createBlock( 'webora/heading', { content, wbStyle } ),
				},
			],
			to: [
				{
					type: 'block',
					blocks: [ 'core/heading' ],
					transform: ( { content, level } ) =>
						createBlock( 'core/heading', { content, level } ),
				},
				{
					type: 'block',
					blocks: [ 'webora/text' ],
					transform: ( { content, wbStyle } ) =>
						createBlock( 'webora/text', { content, wbStyle } ),
				},
			],
		},
	},
};
