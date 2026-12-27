/**
 * WordPress dependencies
 */
import { useBlockProps } from '@wordpress/block-editor';

export default function save( { attributes } ) {
	const { url, linkTarget, rel, label } = attributes;
	const blockProps = useBlockProps.save();
	if ( url ) {
		return (
			<a
				{ ...blockProps }
				href={ url }
				target={ linkTarget || undefined }
				rel={ rel || undefined }
				aria-label={ label || undefined }
			/>
		);
	}
	return <span { ...blockProps } />;
}
