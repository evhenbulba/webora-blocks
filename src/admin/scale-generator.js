/**
 * WordPress dependencies
 */
import { Button, SelectControl, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { generateScale } from './state';

const field = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };

export function ScaleGenerator( { type, hasTokens, onApply } ) {
	const [ settings, setSettings ] = useState( {
		base: '1rem',
		ratio: '1.25',
		steps: '5',
	} );
	const scale = generateScale( type, {
		...settings,
		steps: Number( settings.steps ),
	} );
	const set = ( patch ) =>
		setSettings( ( current ) => ( { ...current, ...patch } ) );

	return (
		<details className="wb:rounded wb:border wb:border-gray-300 wb:bg-white wb:p-4">
			<summary className="wb:cursor-pointer wb:font-semibold">
				{ __( 'Generate a scale', 'webora-blocks' ) }
			</summary>
			<div className="wb:mt-3 wb:grid wb:grid-cols-3 wb:gap-3">
				<TextControl
					{ ...field }
					label={ __( 'Base size', 'webora-blocks' ) }
					value={ settings.base }
					onChange={ ( base ) => set( { base } ) }
				/>
				<TextControl
					{ ...field }
					label={ __( 'Ratio', 'webora-blocks' ) }
					value={ settings.ratio }
					onChange={ ( ratio ) => set( { ratio } ) }
				/>
				<SelectControl
					{ ...field }
					label={ __( 'Steps', 'webora-blocks' ) }
					value={ settings.steps }
					options={ [ '5', '6', '7' ].map( ( value ) => ( {
						value,
						label: value,
					} ) ) }
					onChange={ ( steps ) => set( { steps } ) }
				/>
			</div>
			{ scale ? (
				<p className="wb:mt-3">
					{ scale
						.map( ( token ) => `${ token.slug }: ${ token.size }` )
						.join( ' · ' ) }
				</p>
			) : (
				<p className="wb:mt-3" role="alert">
					{ __(
						'Use a base like 1rem or 16px and a ratio between 1 and 3.',
						'webora-blocks'
					) }
				</p>
			) }
			<Button
				variant="secondary"
				disabled={ ! scale }
				onClick={ () => {
					if (
						! hasTokens ||
						// eslint-disable-next-line no-alert -- native, accessible; ConfirmDialog is experimental in WP 6.6.
						window.confirm(
							__(
								'Replace the current tokens of this tab with the scale?',
								'webora-blocks'
							)
						)
					) {
						onApply( scale );
					}
				} }
			>
				{ __( 'Apply scale', 'webora-blocks' ) }
			</Button>
		</details>
	);
}
