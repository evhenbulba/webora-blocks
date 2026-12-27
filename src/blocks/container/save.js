/**
 * WordPress dependencies
 */
import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import { resolveTagName } from './constants';

export default function save( { attributes } ) {
	const TagName = resolveTagName( attributes.tagName );
	return <TagName { ...useInnerBlocksProps.save( useBlockProps.save() ) } />;
}
