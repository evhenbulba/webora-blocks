/**
 * WordPress dependencies
 */
import {
	RichText,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';

export default function save( { attributes } ) {
	return (
		<details
			{ ...useBlockProps.save( { open: attributes.open || undefined } ) }
		>
			<summary className="wp-block-webora-accordion-item__header">
				<RichText.Content
					tagName="span"
					className="wp-block-webora-accordion-item__title"
					value={ attributes.title }
				/>
			</summary>
			<div
				{ ...useInnerBlocksProps.save( {
					className: 'wp-block-webora-accordion-item__content',
				} ) }
			/>
		</details>
	);
}
