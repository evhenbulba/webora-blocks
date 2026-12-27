/**
 * WordPress dependencies
 */
import { useSettings } from '@wordpress/block-editor';
import { SelectControl } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { TextInput } from './inputs';

/**
 * Presets come either as a list or grouped by origin (custom, theme, default).
 *
 * @param {Array|Object} value Setting value.
 * @return {Array} Presets with slug and name.
 */
export function flattenPresets( value ) {
	if ( Array.isArray( value ) ) {
		return value;
	}
	return [
		...( value?.custom ?? [] ),
		...( value?.theme ?? [] ),
		...( value?.default ?? [] ),
	];
}

export function FontFamilyInput( { label, value, onChange } ) {
	const [ families ] = useSettings( 'typography.fontFamilies' );
	return (
		<SelectControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ label }
			hideLabelFromVision
			value={ value ?? '' }
			options={ [
				{ value: '', label: __( 'Default', 'webora-blocks' ) },
				...flattenPresets( families ).map( ( family ) => ( {
					value: `var:preset|font-family|${ family.slug }`,
					label: family.name,
				} ) ),
			] }
			onChange={ ( next ) => onChange( next || undefined ) }
		/>
	);
}

export function FontSizeInput( props ) {
	const { label, value, onChange } = props;
	const [ sizes ] = useSettings( 'typography.fontSizes' );
	const isPreset =
		typeof value === 'string' &&
		value.startsWith( 'var:preset|font-size|' );
	return (
		<div className="wb-font-size-input">
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ sprintf(
					/* translators: %s: control label, e.g. "Font size". */
					__( '%s preset', 'webora-blocks' ),
					label
				) }
				hideLabelFromVision
				value={ isPreset ? value : '' }
				options={ [
					{ value: '', label: __( 'Custom', 'webora-blocks' ) },
					...flattenPresets( sizes ).map( ( size ) => ( {
						value: `var:preset|font-size|${ size.slug }`,
						label: size.name,
					} ) ),
				] }
				onChange={ ( next ) => onChange( next || undefined ) }
			/>
			{ ! isPreset && <TextInput { ...props } /> }
		</div>
	);
}
