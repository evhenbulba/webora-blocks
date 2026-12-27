/**
 * WordPress dependencies
 */
import {
	RangeControl,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { length, number } from '../style-engine/validators';

const TRANSFORM_FIELDS = [
	[ 'translateX', __( 'Move X', 'webora-blocks' ) ],
	[ 'translateY', __( 'Move Y', 'webora-blocks' ) ],
	[ 'rotate', __( 'Rotate (deg)', 'webora-blocks' ) ],
	[ 'scale', __( 'Scale', 'webora-blocks' ) ],
];

// Mirrors the transform validator, so ignored parts are flagged.
const TRANSFORM_VALIDATORS = {
	translateX: ( value ) => length( value, { negative: true } ),
	translateY: ( value ) => length( value, { negative: true } ),
	rotate: ( value ) => number( value, { min: -360, max: 360 } ),
	scale: ( value ) => number( value, { min: 0, max: 3 } ),
};

const FILTER_FIELDS = [
	[ 'blur', __( 'Blur', 'webora-blocks' ), 50 ],
	[ 'brightness', __( 'Brightness', 'webora-blocks' ), 200 ],
	[ 'contrast', __( 'Contrast', 'webora-blocks' ), 200 ],
	[ 'grayscale', __( 'Grayscale', 'webora-blocks' ), 100 ],
	[ 'saturate', __( 'Saturation', 'webora-blocks' ), 200 ],
];

const withPart = ( value, key, next ) => ( {
	...( value ?? {} ),
	[ key ]: next === '' || next === null ? undefined : next,
} );

export function TransformInput( { label, value, inheritedValue, onChange } ) {
	return (
		<fieldset className="wb-effect-input" aria-label={ label }>
			{ TRANSFORM_FIELDS.map( ( [ key, fieldLabel ] ) => (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					key={ key }
					label={ fieldLabel }
					value={ value?.[ key ] ?? '' }
					placeholder={ inheritedValue?.[ key ] ?? '' }
					help={
						value?.[ key ] !== undefined &&
						value[ key ] !== '' &&
						TRANSFORM_VALIDATORS[ key ]( value[ key ] ) === null
							? __( 'Invalid value', 'webora-blocks' )
							: undefined
					}
					onChange={ ( next ) =>
						onChange( withPart( value, key, next ) )
					}
				/>
			) ) }
		</fieldset>
	);
}

export function FilterInput( { label, value, onChange } ) {
	return (
		<fieldset className="wb-effect-input" aria-label={ label }>
			{ FILTER_FIELDS.map( ( [ key, fieldLabel, max ] ) => (
				<RangeControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					key={ key }
					label={ fieldLabel }
					min={ 0 }
					max={ max }
					allowReset
					value={ value?.[ key ] }
					onChange={ ( next ) =>
						onChange( withPart( value, key, next ) )
					}
				/>
			) ) }
		</fieldset>
	);
}

export function TransitionInput( { label, value, onChange } ) {
	return (
		<RangeControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ label }
			hideLabelFromVision
			min={ 0 }
			max={ 3000 }
			step={ 50 }
			allowReset
			value={ value }
			onChange={ ( next ) => onChange( next ?? undefined ) }
		/>
	);
}

const ENTRANCE_EFFECTS = [
	[ 'none', __( 'None', 'webora-blocks' ) ],
	[ 'fade', __( 'Fade', 'webora-blocks' ) ],
	[ 'fade-up', __( 'Fade up', 'webora-blocks' ) ],
	[ 'fade-down', __( 'Fade down', 'webora-blocks' ) ],
	[ 'fade-left', __( 'Fade left', 'webora-blocks' ) ],
	[ 'fade-right', __( 'Fade right', 'webora-blocks' ) ],
	[ 'zoom-in', __( 'Zoom in', 'webora-blocks' ) ],
	[ 'zoom-out', __( 'Zoom out', 'webora-blocks' ) ],
];

const ENTRANCE_EASINGS = [
	[ 'ease-out', __( 'Ease out', 'webora-blocks' ) ],
	[ 'ease', __( 'Ease', 'webora-blocks' ) ],
	[ 'ease-in-out', __( 'Ease in and out', 'webora-blocks' ) ],
	[ 'linear', __( 'Linear', 'webora-blocks' ) ],
];

const effectLabel = ( value ) =>
	ENTRANCE_EFFECTS.find( ( [ key ] ) => key === value )?.[ 1 ] ?? value;

// Mirrors the entrance validator for the distance field.
const validDistance = ( value ) => {
	const result = length( value );
	return (
		result === '0' ||
		( result !== null &&
			/^\d*\.?\d+px$/.test( result ) &&
			parseFloat( result ) <= 200 )
	);
};

export function EntranceInput( { label, value, inheritedValue, onChange } ) {
	const shown = value ?? inheritedValue ?? {};
	// Editing a field of an inherited animation starts a value for this device.
	const set = ( key, next ) =>
		onChange( withPart( value ?? inheritedValue, key, next ) );
	const animated = shown.effect && shown.effect !== 'none';
	return (
		<fieldset className="wb-effect-input" aria-label={ label }>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Effect', 'webora-blocks' ) }
				value={ value?.effect ?? '' }
				options={ [
					{
						value: '',
						label: inheritedValue?.effect
							? sprintf(
									/* translators: %s: inherited effect name. */
									__( 'Inherited: %s', 'webora-blocks' ),
									effectLabel( inheritedValue.effect )
								)
							: __( 'Default', 'webora-blocks' ),
					},
					...ENTRANCE_EFFECTS.map( ( [ key, effectName ] ) => ( {
						value: key,
						label: effectName,
					} ) ),
				] }
				onChange={ ( next ) =>
					next === '' ? onChange( undefined ) : set( 'effect', next )
				}
			/>
			{ animated && (
				<>
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Duration (ms)', 'webora-blocks' ) }
						min={ 100 }
						max={ 3000 }
						step={ 50 }
						initialPosition={ 600 }
						allowReset
						value={ shown.duration }
						onChange={ ( next ) => set( 'duration', next ) }
					/>
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Delay (ms)', 'webora-blocks' ) }
						min={ 0 }
						max={ 3000 }
						step={ 50 }
						initialPosition={ 0 }
						allowReset
						value={ shown.delay }
						onChange={ ( next ) => set( 'delay', next ) }
					/>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Easing', 'webora-blocks' ) }
						value={ shown.easing ?? 'ease-out' }
						options={ ENTRANCE_EASINGS.map( ( [ key, name ] ) => ( {
							value: key,
							label: name,
						} ) ) }
						onChange={ ( next ) => set( 'easing', next ) }
					/>
				</>
			) }
			{ animated && shown.effect.startsWith( 'fade-' ) && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Distance', 'webora-blocks' ) }
					value={ shown.distance ?? '' }
					placeholder="32px"
					help={
						shown.distance !== undefined &&
						shown.distance !== '' &&
						! validDistance( shown.distance )
							? __( 'Invalid value', 'webora-blocks' )
							: undefined
					}
					onChange={ ( next ) => set( 'distance', next ) }
				/>
			) }
		</fieldset>
	);
}
