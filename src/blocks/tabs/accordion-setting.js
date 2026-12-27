/**
 * WordPress dependencies
 */
import { SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Where the tabs turn into an accordion on the site.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.value    none, mobile or tablet.
 * @param {Function} props.onChange Called with the new value.
 */
export function AccordionSetting( { value, onChange } ) {
	return (
		<SelectControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ __( 'Accordion on small screens', 'webora-blocks' ) }
			help={
				value !== 'none'
					? __(
							'On the site, tabs turn into an accordion on smaller screens.',
							'webora-blocks'
						)
					: undefined
			}
			value={ value }
			options={ [
				{ value: 'none', label: __( 'Never', 'webora-blocks' ) },
				{ value: 'mobile', label: __( 'Phones', 'webora-blocks' ) },
				{
					value: 'tablet',
					label: __( 'Phones and tablets', 'webora-blocks' ),
				},
			] }
			onChange={ onChange }
		/>
	);
}
