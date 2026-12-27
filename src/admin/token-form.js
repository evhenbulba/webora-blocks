/**
 * WordPress dependencies
 */
import {
	Button,
	ColorPicker,
	GradientPicker,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { slugify, uniqueSlug } from './state';

const field = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };

const DEFAULTS = {
	colors: { color: '#000000' },
	gradients: {
		gradient: 'linear-gradient(135deg, #000000 0%, #ffffff 100%)',
	},
	fontSizes: { size: '1rem' },
	spacing: { size: '1rem' },
	shadows: {
		shadow: {
			x: '0',
			y: '4px',
			blur: '12px',
			spread: '0',
			color: 'rgba(0,0,0,0.15)',
			inset: false,
		},
	},
};

export function TokenForm( { type, token, takenSlugs, onSave, onCancel } ) {
	const [ draft, setDraft ] = useState(
		token ?? { slug: '', name: '', ...DEFAULTS[ type ] }
	);
	const [ slugTouched, setSlugTouched ] = useState( !! token );
	const set = ( patch ) =>
		setDraft( ( current ) => ( { ...current, ...patch } ) );
	const setShadow = ( patch ) =>
		set( { shadow: { ...draft.shadow, ...patch } } );

	const onName = ( name ) =>
		set( {
			name,
			...( slugTouched
				? {}
				: { slug: uniqueSlug( slugify( name ), takenSlugs ) } ),
		} );

	return (
		<form
			className="wb:flex wb:flex-col wb:gap-3 wb:rounded wb:border wb:border-gray-300 wb:bg-white wb:p-4"
			onSubmit={ ( event ) => {
				event.preventDefault();
				onSave( draft );
			} }
		>
			<div className="wb:grid wb:grid-cols-2 wb:gap-3">
				<TextControl
					{ ...field }
					label={ __( 'Name', 'webora-blocks' ) }
					value={ draft.name }
					onChange={ onName }
				/>
				<TextControl
					{ ...field }
					label={ __( 'Slug', 'webora-blocks' ) }
					value={ draft.slug }
					onChange={ ( slug ) => {
						setSlugTouched( true );
						set( { slug } );
					} }
				/>
			</div>
			{ type === 'colors' && (
				<ColorPicker
					color={ draft.color }
					enableAlpha
					onChange={ ( color ) => set( { color } ) }
				/>
			) }
			{ type === 'gradients' && (
				<GradientPicker
					gradients={ [] }
					clearable={ false }
					value={ draft.gradient }
					onChange={ ( gradient ) => set( { gradient } ) }
				/>
			) }
			{ ( type === 'fontSizes' || type === 'spacing' ) && (
				<TextControl
					{ ...field }
					label={ __( 'Size', 'webora-blocks' ) }
					value={ draft.size }
					onChange={ ( size ) => set( { size } ) }
				/>
			) }
			{ type === 'fontSizes' && (
				<>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Fluid', 'webora-blocks' ) }
						checked={ !! draft.fluid }
						onChange={ ( fluid ) =>
							set( {
								fluid: fluid
									? { min: draft.size, max: draft.size }
									: undefined,
							} )
						}
					/>
					{ draft.fluid && (
						<div className="wb:grid wb:grid-cols-2 wb:gap-3">
							<TextControl
								{ ...field }
								label={ __( 'Minimum size', 'webora-blocks' ) }
								value={ draft.fluid.min }
								onChange={ ( min ) =>
									set( { fluid: { ...draft.fluid, min } } )
								}
							/>
							<TextControl
								{ ...field }
								label={ __( 'Maximum size', 'webora-blocks' ) }
								value={ draft.fluid.max }
								onChange={ ( max ) =>
									set( { fluid: { ...draft.fluid, max } } )
								}
							/>
						</div>
					) }
				</>
			) }
			{ type === 'shadows' && (
				<>
					<div className="wb:grid wb:grid-cols-4 wb:gap-3">
						<TextControl
							{ ...field }
							label={ __( 'X offset', 'webora-blocks' ) }
							value={ draft.shadow.x }
							onChange={ ( x ) => setShadow( { x } ) }
						/>
						<TextControl
							{ ...field }
							label={ __( 'Y offset', 'webora-blocks' ) }
							value={ draft.shadow.y }
							onChange={ ( y ) => setShadow( { y } ) }
						/>
						<TextControl
							{ ...field }
							label={ __( 'Blur', 'webora-blocks' ) }
							value={ draft.shadow.blur }
							onChange={ ( blur ) => setShadow( { blur } ) }
						/>
						<TextControl
							{ ...field }
							label={ __( 'Spread', 'webora-blocks' ) }
							value={ draft.shadow.spread }
							onChange={ ( spread ) => setShadow( { spread } ) }
						/>
					</div>
					<ColorPicker
						color={ draft.shadow.color }
						enableAlpha
						onChange={ ( color ) => setShadow( { color } ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Inset', 'webora-blocks' ) }
						checked={ !! draft.shadow.inset }
						onChange={ ( inset ) => setShadow( { inset } ) }
					/>
				</>
			) }
			<div className="wb:flex wb:gap-2">
				<Button variant="primary" type="submit">
					{ __( 'Save token', 'webora-blocks' ) }
				</Button>
				<Button variant="tertiary" onClick={ onCancel }>
					{ __( 'Cancel', 'webora-blocks' ) }
				</Button>
			</div>
		</form>
	);
}
