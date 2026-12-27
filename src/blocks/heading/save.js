/**
 * WordPress dependencies
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import { resolveHeadingTag } from './constants';

export default function save( { attributes } ) {
	return (
		<RichText.Content
			tagName={ resolveHeadingTag(
				attributes.level,
				attributes.tagName
			) }
			{ ...useBlockProps.save() }
			value={ attributes.content }
		/>
	);
}
