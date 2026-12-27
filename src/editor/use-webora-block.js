/**
 * WordPress dependencies
 */
import { useMemo } from '@wordpress/element';

/**
 * Internal dependencies
 */
import { AnimationPanel } from '../controls/animation-panel';
import { usePreset } from '../presets/use-preset';
import {
	compileBaseStyles,
	getBaseStyles,
	getSchema,
	merge,
	normalizeParts,
} from '../style-engine';
import { useBlockParts } from './use-block-parts';
import { useBlockStyle } from './use-block-style';
import { useDevice } from './use-device';
import { useEditorStyle } from './use-editor-style';
import { useStyleAttribute } from './use-style-attribute';

/**
 * Everything a Webora block's edit component needs for styling: migrated
 * wbStyle merged over its style preset, the style context props and a ref
 * that keeps preview CSS (base variant styles first, then the block's own)
 * in the iframe head.
 *
 * @param {Object}   props               Block edit props.
 * @param {string}   props.name          Block name.
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Block setAttributes.
 * @param {string}   props.clientId      Block client ID.
 * @return {Object} { styleRef, hasOverlay, providerProps }.
 */
export function useWeboraBlock( {
	name,
	attributes,
	setAttributes,
	clientId,
} ) {
	const [ wbStyle, onChange ] = useStyleAttribute(
		attributes.wbStyle,
		setAttributes
	);
	const presetId = attributes.wbPreset ?? '';
	const { preset, style: presetStyle, missing } = usePreset( name, presetId );
	// Preview CSS comes from the block style merged over its preset, the same
	// input the PHP renderer compiles.
	const merged = useMemo(
		() =>
			presetStyle ? merge( getSchema(), presetStyle, wbStyle ) : wbStyle,
		[ presetStyle, wbStyle ]
	);
	const rawParts = useBlockParts( name );
	const parts = useMemo( () => normalizeParts( rawParts ), [ rawParts ] );
	const { css, hasOverlay } = useBlockStyle( clientId, merged, parts );
	const baseCss = useMemo(
		() =>
			compileBaseStyles(
				getSchema(),
				getBaseStyles(),
				name,
				`[id="block-${ clientId }"]`,
				'.editor-styles-wrapper '
			),
		[ name, clientId ]
	);
	const [ device, setDevice ] = useDevice();
	const styleRef = useEditorStyle( baseCss + css );

	return {
		styleRef,
		hasOverlay,
		providerProps: {
			wbStyle,
			onChange,
			device,
			setDevice,
			presetStyle,
			panels: <AnimationPanel clientId={ clientId } />,
			// Blocks without the attribute (extensions) get no preset panel.
			presetPanel:
				attributes.wbPreset === undefined
					? null
					: {
							blockName: name,
							id: presetId,
							preset,
							missing,
							setAttributes,
						},
		},
	};
}
