/**
 * WordPress dependencies
 */
import { Button, SelectControl, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { link, linkOff } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { ColorInput, invalidHelp } from './inputs';
import { enumOptions, SIDE_LABELS } from './labels';

const BORDER_STYLES = [ 'none', 'solid', 'dashed', 'dotted', 'double' ];

const isUniform = ( value, sides ) =>
	! value ||
	sides.every(
		( side ) =>
			JSON.stringify( value[ side ] ) ===
			JSON.stringify( value[ sides[ 0 ] ] )
	);

export function SidesInput( {
	definition,
	label,
	value,
	inheritedValue,
	onChange,
} ) {
	const sides = Object.keys( definition.sides );
	const [ linked, setLinked ] = useState( () => isUniform( value, sides ) );
	const update = ( side, sideValue ) =>
		onChange(
			linked
				? Object.fromEntries(
						sides.map( ( item ) => [ item, sideValue ] )
					)
				: { ...( value ?? {} ), [ side ]: sideValue }
		);

	return (
		<div className="wb-sides-input">
			<Button
				icon={ linked ? link : linkOff }
				label={
					linked
						? __( 'Unlink sides', 'webora-blocks' )
						: __( 'Link sides', 'webora-blocks' )
				}
				size="small"
				isPressed={ linked }
				onClick={ () => setLinked( ! linked ) }
			/>
			{ ( linked ? [ sides[ 0 ] ] : sides ).map( ( side ) => (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					key={ side }
					label={ linked ? label : SIDE_LABELS[ side ] }
					hideLabelFromVision={ linked }
					value={ value?.[ side ] ?? '' }
					placeholder={ inheritedValue?.[ side ] ?? '' }
					help={ invalidHelp( definition, value?.[ side ] ) }
					onChange={ ( next ) => update( side, next ) }
				/>
			) ) }
		</div>
	);
}

// v1: one border for all sides; the attribute keeps sides separately (spec 12.5).
export function BorderInput( { definition, label, value, onChange } ) {
	const sides = Object.keys( definition.sides );
	const current = value?.[ sides[ 0 ] ] ?? {};
	const update = ( part, partValue ) => {
		const side = { ...current, [ part ]: partValue };
		onChange(
			Object.fromEntries( sides.map( ( item ) => [ item, side ] ) )
		);
	};
	return (
		<div className="wb-border-input">
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Border width', 'webora-blocks' ) }
				value={ current.width ?? '' }
				help={ invalidHelp( { type: 'length' }, current.width ) }
				onChange={ ( next ) => update( 'width', next ) }
			/>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Border style', 'webora-blocks' ) }
				value={ current.style ?? '' }
				options={ [
					{ value: '', label: __( 'Default', 'webora-blocks' ) },
					...enumOptions( BORDER_STYLES ),
				] }
				onChange={ ( next ) => update( 'style', next || undefined ) }
			/>
			<ColorInput
				label={ label }
				value={ current.color }
				onChange={ ( next ) => update( 'color', next ) }
			/>
		</div>
	);
}
