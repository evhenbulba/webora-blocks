/**
 * WordPress dependencies
 */
import { InspectorControls } from '@wordpress/block-editor';
import {
	createContext,
	useCallback,
	useContext,
	useMemo,
} from '@wordpress/element';

/**
 * Internal dependencies
 */
import { PresetPanel } from '../presets/preset-panel';
import {
	getSchema,
	getValue,
	getInheritedValue,
	getEffectiveValue,
	merge,
	setPart,
	setValue,
} from '../style-engine';

const StyleContext = createContext( null );

/**
 * Style context of a Webora block. Controls read (`get`) and write (`set`)
 * the block's own values; fallbacks, effective values and `when` conditions
 * read the block style merged over its preset.
 *
 * @param {Object}       props             Props.
 * @param {Object}       props.wbStyle     Block's own (migrated) wbStyle.
 * @param {Function}     props.onChange    Receives the next own wbStyle.
 * @param {string}       props.device      Current device.
 * @param {Function}     props.setDevice   Changes the device.
 * @param {Object|null}  props.presetStyle Migrated preset style.
 * @param {Object|null}  props.presetPanel Props of the Style preset panel.
 * @param {Element|null} props.panels      Panels shown after the block's own, in the Styles tab.
 * @param {Array|null}   props.states      States offered by the controls; the schema states by default.
 * @param {Element}      props.children    Children.
 * @return {Element} Provider.
 */
export function StyleProvider( {
	wbStyle,
	onChange,
	device,
	setDevice,
	presetStyle = null,
	presetPanel = null,
	panels = null,
	states = null,
	children,
} ) {
	const value = useMemo( () => {
		const schema = getSchema();
		const merged = presetStyle
			? merge( schema, presetStyle, wbStyle )
			: wbStyle;
		const inheritedFrom = ( style, prop, state ) =>
			getInheritedValue( style, prop, device, state, schema.devices );
		const fromPreset = ( prop, state ) =>
			presetStyle
				? ( getValue( presetStyle, prop, device, state ) ??
					inheritedFrom( presetStyle, prop, state ) )
				: undefined;
		return {
			schema,
			device,
			setDevice,
			merged,
			own: wbStyle,
			presetStyle,
			onChange,
			states: states ?? Object.keys( schema.states ),
			get: ( prop, state = 'normal' ) =>
				getValue( wbStyle, prop, device, state ),
			// What applies when the block's own value for this device is cleared.
			inherited: ( prop, state = 'normal' ) =>
				( presetStyle
					? getValue( presetStyle, prop, device, state )
					: undefined ) ?? inheritedFrom( merged, prop, state ),
			effective: ( prop, state = 'normal' ) =>
				getValue( merged, prop, device, state ) ??
				inheritedFrom( merged, prop, state ),
			overridden: ( prop, state = 'normal' ) =>
				getValue( wbStyle, prop, device, state ) !== undefined &&
				fromPreset( prop, state ) !== undefined,
			set: ( prop, next, state = 'normal' ) =>
				onChange(
					setValue(
						wbStyle,
						{ prop, device, state, value: next },
						schema.version
					)
				),
			isActive: ( prop ) =>
				Object.entries( schema.properties[ prop ]?.when ?? {} ).every(
					( [ dependency, allowed ] ) =>
						allowed.includes(
							getEffectiveValue(
								merged,
								dependency,
								device,
								schema.devices
							)
						)
				),
		};
	}, [ wbStyle, presetStyle, onChange, device, setDevice, states ] );

	return (
		<StyleContext.Provider value={ value }>
			{ presetPanel && (
				<InspectorControls group="styles">
					<PresetPanel
						{ ...presetPanel }
						wbStyle={ wbStyle }
						mergedStyle={ value.merged }
					/>
				</InspectorControls>
			) }
			{ children }
			{ panels && (
				<InspectorControls group="styles">{ panels }</InspectorControls>
			) }
		</StyleContext.Provider>
	);
}

export function useWbStyle() {
	return useContext( StyleContext );
}

const EMPTY = {};

/**
 * Style context of one part of the block: the same controls read and write
 * wbStyle.parts[ part ], with the part's preset values and states.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.part     Part name.
 * @param {string[]} props.states   States of the part.
 * @param {Element}  props.children Children.
 * @return {Element} Provider.
 */
export function PartStyleProvider( { part, states, children } ) {
	const { own, presetStyle, onChange, device, setDevice, schema } =
		useWbStyle();
	const onPartChange = useCallback(
		( next ) => onChange( setPart( own, part, next, schema.version ) ),
		[ own, part, onChange, schema ]
	);
	return (
		<StyleProvider
			wbStyle={ own?.parts?.[ part ] ?? EMPTY }
			presetStyle={ presetStyle?.parts?.[ part ] ?? null }
			onChange={ onPartChange }
			device={ device }
			setDevice={ setDevice }
			states={ states }
		>
			{ children }
		</StyleProvider>
	);
}
