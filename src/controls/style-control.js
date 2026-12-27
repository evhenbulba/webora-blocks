/**
 * WordPress dependencies
 */
import { VisuallyHidden } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { useWbStyle } from '../editor/style-context';
import { DeviceSwitcher } from './device-switcher';
import { FontFamilyInput, FontSizeInput } from './font-inputs';
import {
	EntranceInput,
	FilterInput,
	TransformInput,
	TransitionInput,
} from './effect-inputs';
import {
	ColorInput,
	EnumInput,
	GradientInput,
	ImageInput,
	ShadowInput,
	TextInput,
} from './inputs';
import { BorderInput, SidesInput } from './sides-input';

const INPUTS = {
	length: TextInput,
	number: TextInput,
	span: TextInput,
	gridTracks: TextInput,
	enum: EnumInput,
	color: ColorInput,
	gradient: GradientInput,
	image: ImageInput,
	border: BorderInput,
	ratio: TextInput,
	transform: TransformInput,
	filter: FilterInput,
	transition: TransitionInput,
	entrance: EntranceInput,
};

const PRESET_INPUTS = {
	shadow: ShadowInput,
	'font-family': FontFamilyInput,
};

function resolveInput( definition ) {
	if ( definition.type === 'border' ) {
		return BorderInput;
	}
	if ( definition.sides ) {
		return SidesInput;
	}
	if ( definition.type === 'preset' ) {
		return PRESET_INPUTS[ definition.preset ];
	}
	if (
		definition.type === 'length' &&
		definition.tokens?.includes( 'font-size' )
	) {
		return FontSizeInput;
	}
	return INPUTS[ definition.type ];
}

export function StyleControl( { prop, label, state = 'normal' } ) {
	const { schema, get, inherited, overridden, set, isActive } = useWbStyle();
	const definition = schema.properties[ prop ];
	const Input = definition && resolveInput( definition );
	if (
		! Input ||
		! isActive( prop ) ||
		( state !== 'normal' && ! definition.states )
	) {
		return null;
	}
	return (
		<div className="wb-style-control">
			<div className="wb-style-control__header">
				<span className="wb-style-control__label">
					{ label }
					{ overridden( prop, state ) && (
						<span
							className="wb-style-control__override"
							title={ __(
								'Overrides the preset',
								'webora-blocks'
							) }
						>
							<VisuallyHidden>
								{ __(
									'Overrides the preset',
									'webora-blocks'
								) }
							</VisuallyHidden>
						</span>
					) }
				</span>
				<DeviceSwitcher />
			</div>
			<Input
				definition={ definition }
				label={ label }
				value={ get( prop, state ) }
				inheritedValue={ inherited( prop, state ) }
				onChange={ ( next ) => set( prop, next, state ) }
			/>
		</div>
	);
}
