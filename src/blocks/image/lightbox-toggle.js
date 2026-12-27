/**
 * WordPress dependencies
 */
import { ToggleControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * "Open in lightbox" for Advanced Image. A link wins over the lightbox, so
 * the toggle is off and disabled while the image is linked.
 *
 * @param {Object}   props          Props.
 * @param {boolean}  props.lightbox Lightbox attribute.
 * @param {string}   props.href     Link of the image.
 * @param {Function} props.onChange Receives the new value.
 * @return {Element} Toggle.
 */
export function LightboxToggle( { lightbox, href, onChange } ) {
	return (
		<ToggleControl
			__nextHasNoMarginBottom
			label={ __( 'Open in lightbox', 'webora-blocks' ) }
			help={
				href
					? __( 'A linked image opens its link.', 'webora-blocks' )
					: __(
							'Visitors can enlarge the image to full screen.',
							'webora-blocks'
						)
			}
			checked={ !! lightbox && ! href }
			disabled={ !! href }
			onChange={ onChange }
		/>
	);
}
