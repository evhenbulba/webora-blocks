/**
 * WordPress dependencies
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';

export default function save( { attributes } ) {
	const { id, url, alt, width, height, caption, href, linkTarget, rel } =
		attributes;
	if ( ! url ) {
		return null;
	}
	const image = (
		<img
			className={ id ? `wp-image-${ id }` : undefined }
			src={ url }
			alt={ alt }
			width={ width }
			height={ height }
		/>
	);
	return (
		<figure { ...useBlockProps.save() }>
			{ href ? (
				<a
					className="wp-block-webora-image__link"
					href={ href }
					target={ linkTarget || undefined }
					rel={ rel || undefined }
				>
					{ image }
				</a>
			) : (
				image
			) }
			{ ! RichText.isEmpty( caption ) && (
				<RichText.Content
					tagName="figcaption"
					className="wp-element-caption"
					value={ caption }
				/>
			) }
		</figure>
	);
}
