/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

/**
 * Image attributes from a media library item or a REST attachment.
 *
 * @param {Object} media    Media object.
 * @param {string} sizeSlug Image size.
 * @return {Object} Block attributes.
 */
export function imageFromMedia( media, sizeSlug ) {
	const size =
		media?.sizes?.[ sizeSlug ] ?? media?.media_details?.sizes?.[ sizeSlug ];
	return {
		id: media.id,
		url: size?.url ?? size?.source_url ?? media.url ?? media.source_url,
		width: size?.width ?? media.width ?? media.media_details?.width,
		height: size?.height ?? media.height ?? media.media_details?.height,
		alt: media.alt ?? media.alt_text ?? '',
		sizeSlug,
	};
}

export function isAllowedImageUrl( url ) {
	return typeof url === 'string' && /^https?:\/\//i.test( url.trim() );
}

/**
 * Help for the alt text: a linked image needs it to name the link.
 *
 * @param {string} href Link of the image.
 * @return {string} Help text.
 */
export function altHelp( href ) {
	return href
		? __( 'Required: names the link for screen readers.', 'webora-blocks' )
		: __(
				'Describe the image for people who cannot see it. Leave empty if it is decorative.',
				'webora-blocks'
			);
}
