/**
 * WordPress dependencies
 */
import { MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import {
	Button,
	ColorPalette,
	GradientPicker,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { validate } from '../style-engine';
import { enumOptions } from './labels';
import { usePresetGroups } from './presets';

const INVALID = __( 'Invalid value', 'webora-blocks' );

export const invalidHelp = ( definition, value ) =>
	value !== undefined &&
	value !== '' &&
	validate( definition, value ) === null
		? INVALID
		: undefined;

const displayValue = ( value ) =>
	typeof value === 'object' ? '' : ( value ?? '' );

export function TextInput( {
	definition,
	label,
	value,
	inheritedValue,
	onChange,
} ) {
	return (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ label }
			hideLabelFromVision
			value={ displayValue( value ) }
			placeholder={ displayValue( inheritedValue ) }
			help={ invalidHelp( definition, value ) }
			onChange={ onChange }
		/>
	);
}

export function EnumInput( {
	definition,
	label,
	value,
	inheritedValue,
	onChange,
} ) {
	const inherited = enumOptions( definition.values ).find(
		( option ) => option.value === inheritedValue
	);
	return (
		<SelectControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ label }
			hideLabelFromVision
			value={ value ?? '' }
			options={ [
				{
					value: '',
					label: inherited
						? `${ __( 'Inherit', 'webora-blocks' ) } (${ inherited.label })`
						: __( 'Default', 'webora-blocks' ),
				},
				...enumOptions( definition.values ),
			] }
			onChange={ ( next ) => onChange( next || undefined ) }
		/>
	);
}

function presetToken( type, presets, cssValue, key ) {
	const match = ( presets ?? [] ).find(
		( preset ) => preset[ key ] === cssValue
	);
	return match ? `var:preset|${ type }|${ match.slug }` : cssValue;
}

function presetValue( type, presets, value, key ) {
	const match =
		typeof value === 'string' &&
		value.match( new RegExp( `^var:preset\\|${ type }\\|(.+)$` ) );
	return match
		? ( presets ?? [] ).find( ( preset ) => preset.slug === match[ 1 ] )?.[
				key
			]
		: value;
}

export function ColorInput( { label, value, onChange } ) {
	const groups = usePresetGroups( 'color.palette', 'color.defaultPalette' );
	const palette = groups.flatMap( ( { presets } ) => presets );
	return (
		<fieldset aria-label={ label }>
			<ColorPalette
				colors={ groups.map( ( { name, presets } ) => ( {
					name,
					colors: presets,
				} ) ) }
				value={ presetValue( 'color', palette, value, 'color' ) }
				enableAlpha
				clearable
				onChange={ ( color ) =>
					onChange(
						color
							? presetToken( 'color', palette, color, 'color' )
							: undefined
					)
				}
			/>
		</fieldset>
	);
}

export function GradientInput( { label, value, onChange } ) {
	const groups = usePresetGroups(
		'color.gradients',
		'color.defaultGradients'
	);
	const gradients = groups.flatMap( ( { presets } ) => presets );
	return (
		<fieldset aria-label={ label }>
			<GradientPicker
				__experimentalIsRenderedInSidebar
				gradients={ groups.map( ( { name, presets } ) => ( {
					name,
					gradients: presets,
				} ) ) }
				value={
					presetValue( 'gradient', gradients, value, 'gradient' ) ??
					null
				}
				clearable
				onChange={ ( gradient ) =>
					onChange(
						gradient
							? presetToken(
									'gradient',
									gradients,
									gradient,
									'gradient'
								)
							: undefined
					)
				}
			/>
		</fieldset>
	);
}

export function ImageInput( { value, onChange } ) {
	return (
		<MediaUploadCheck>
			<MediaUpload
				allowedTypes={ [ 'image' ] }
				value={ value?.id }
				onSelect={ ( media ) =>
					onChange( { id: media.id, url: media.url } )
				}
				render={ ( { open } ) => (
					<div className="wb-image-input">
						{ value?.url && (
							<img
								src={ value.url }
								alt=""
								className="wb-image-input__preview"
							/>
						) }
						<Button variant="secondary" onClick={ open }>
							{ value?.url
								? __( 'Replace image', 'webora-blocks' )
								: __( 'Select image', 'webora-blocks' ) }
						</Button>
						{ value && (
							<Button
								variant="link"
								isDestructive
								onClick={ () => onChange( undefined ) }
							>
								{ __( 'Remove', 'webora-blocks' ) }
							</Button>
						) }
					</div>
				) }
			/>
		</MediaUploadCheck>
	);
}

export function ShadowInput( { label, value, onChange } ) {
	const groups = usePresetGroups( 'shadow.presets', 'shadow.defaultPresets' );
	return (
		<SelectControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ label }
			hideLabelFromVision
			value={ value ?? '' }
			options={ [
				{ value: '', label: __( 'None', 'webora-blocks' ) },
				...groups
					.flatMap( ( { presets } ) => presets )
					.map( ( preset ) => ( {
						value: `var:preset|shadow|${ preset.slug }`,
						label: preset.name,
					} ) ),
			] }
			onChange={ ( next ) => onChange( next || undefined ) }
		/>
	);
}
