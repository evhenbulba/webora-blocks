/**
 * WordPress dependencies
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import { buttonClassName } from './constants';

export default function save( { attributes } ) {
	const { text, url, linkTarget, rel, size } = attributes;
	return (
		<RichText.Content
			tagName="a"
			{ ...useBlockProps.save( { className: buttonClassName( size ) } ) }
			href={ url || undefined }
			target={ linkTarget || undefined }
			rel={ rel || undefined }
			value={ text }
		/>
	);
}
