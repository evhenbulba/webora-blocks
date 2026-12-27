/**
 * WordPress dependencies
 */
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, SelectControl } from '@wordpress/components';
import { useMemo, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { PartStyleProvider } from '../editor/style-context';
import { StatePanel, StylePanel, TYPOGRAPHY_PROPS } from './panels';

const PART_LABELS = {
	item: __( 'Items', 'webora-blocks' ),
	header: __( 'Headers', 'webora-blocks' ),
	icon: __( 'Icons', 'webora-blocks' ),
	content: __( 'Content', 'webora-blocks' ),
	list: __( 'Tab list', 'webora-blocks' ),
	tab: __( 'Tabs', 'webora-blocks' ),
	panel: __( 'Panels', 'webora-blocks' ),
	slide: __( 'Slides', 'webora-blocks' ),
	arrow: __( 'Arrows', 'webora-blocks' ),
	dot: __( 'Dots', 'webora-blocks' ),
};

// Panels a part can list in block.json (supports.webora.parts.*.panels).
const PANELS = {
	typography: () => (
		<StylePanel
			title={ __( 'Typography', 'webora-blocks' ) }
			props={ TYPOGRAPHY_PROPS }
		/>
	),
	color: () => (
		<StatePanel
			title={ __( 'Color', 'webora-blocks' ) }
			props={ [ 'color', 'backgroundColor', 'backgroundGradient' ] }
			initialOpen
		/>
	),
	spacing: () => (
		<StylePanel
			title={ __( 'Spacing', 'webora-blocks' ) }
			props={ [ 'padding', 'margin' ] }
		/>
	),
	border: () => (
		<StatePanel
			title={ __( 'Border', 'webora-blocks' ) }
			props={ [ 'border', 'borderRadius', 'boxShadow' ] }
		/>
	),
	layout: () => (
		<StylePanel
			title={ __( 'Layout', 'webora-blocks' ) }
			props={ [ 'justifyContent', 'gap' ] }
			initialOpen
		/>
	),
	icon: () => (
		<StylePanel
			title={ __( 'Icon', 'webora-blocks' ) }
			props={ [ [ 'fontSize', __( 'Size', 'webora-blocks' ) ] ] }
			initialOpen
		/>
	),
	size: () => (
		<StylePanel
			title={ __( 'Size', 'webora-blocks' ) }
			props={ [ 'width', 'height' ] }
			initialOpen
		/>
	),
};

/**
 * Styles tab of a block with parts: an element picker, then the block's own
 * panels (children) or the panels of the chosen part.
 *
 * @param {Object}  props          Props.
 * @param {Object}  props.parts    Raw part declarations (useBlockParts).
 * @param {Element} props.children Panels of the block itself.
 * @return {Element} Inspector controls.
 */
export function ElementStyles( { parts, children } ) {
	const [ element, setElement ] = useState( 'block' );
	const part = parts[ element ];
	const states = useMemo( () => Object.keys( part?.states ?? {} ), [ part ] );
	return (
		<>
			<InspectorControls group="styles">
				<PanelBody>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Style element', 'webora-blocks' ) }
						value={ element }
						options={ [
							{
								value: 'block',
								label: __( 'Block', 'webora-blocks' ),
							},
							...Object.entries( parts ).map(
								( [ name, definition ] ) => ( {
									value: name,
									label:
										PART_LABELS[ name ] ??
										definition.label ??
										name,
								} )
							),
						] }
						onChange={ setElement }
					/>
				</PanelBody>
			</InspectorControls>
			{ part ? (
				<PartStyleProvider part={ element } states={ states }>
					<InspectorControls group="styles">
						{ ( part.panels ?? [] )
							.filter( ( key ) => PANELS[ key ] )
							.map( ( key ) => {
								const Panel = PANELS[ key ];
								return <Panel key={ key } />;
							} ) }
					</InspectorControls>
				</PartStyleProvider>
			) : (
				children
			) }
		</>
	);
}
