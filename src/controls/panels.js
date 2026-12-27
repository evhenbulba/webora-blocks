/**
 * WordPress dependencies
 */
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StateSwitcher } from './state-switcher';
import { StyleControl } from './style-control';

export const PROP_LABELS = {
	color: __( 'Text color', 'webora-blocks' ),
	backgroundColor: __( 'Background color', 'webora-blocks' ),
	fontFamily: __( 'Font', 'webora-blocks' ),
	fontSize: __( 'Font size', 'webora-blocks' ),
	fontWeight: __( 'Font weight', 'webora-blocks' ),
	fontStyle: __( 'Font style', 'webora-blocks' ),
	lineHeight: __( 'Line height', 'webora-blocks' ),
	letterSpacing: __( 'Letter spacing', 'webora-blocks' ),
	textAlign: __( 'Text alignment', 'webora-blocks' ),
	textTransform: __( 'Letter case', 'webora-blocks' ),
	textDecoration: __( 'Decoration', 'webora-blocks' ),
	linkColor: __( 'Link color', 'webora-blocks' ),
	linkHoverColor: __( 'Link hover color', 'webora-blocks' ),
	width: __( 'Width', 'webora-blocks' ),
	maxWidth: __( 'Max width', 'webora-blocks' ),
	minHeight: __( 'Min height', 'webora-blocks' ),
	padding: __( 'Padding', 'webora-blocks' ),
	margin: __( 'Margin', 'webora-blocks' ),
	border: __( 'Border', 'webora-blocks' ),
	borderRadius: __( 'Radius', 'webora-blocks' ),
	boxShadow: __( 'Shadow', 'webora-blocks' ),
	transform: __( 'Transform', 'webora-blocks' ),
	filter: __( 'Filter', 'webora-blocks' ),
	opacity: __( 'Opacity', 'webora-blocks' ),
	transition: __( 'Transition (ms)', 'webora-blocks' ),
	aspectRatio: __( 'Aspect ratio', 'webora-blocks' ),
	objectFit: __( 'Fit', 'webora-blocks' ),
	objectPosition: __( 'Position', 'webora-blocks' ),
	imageTransform: __( 'Image transform', 'webora-blocks' ),
	imageFilter: __( 'Image filter', 'webora-blocks' ),
	strokeWidth: __( 'Line width', 'webora-blocks' ),
	slidesPerView: __( 'Slides per view', 'webora-blocks' ),
	slideGap: __( 'Slide gap', 'webora-blocks' ),
	height: __( 'Height', 'webora-blocks' ),
};

export const TYPOGRAPHY_PROPS = [
	'fontFamily',
	'fontSize',
	'fontWeight',
	'fontStyle',
	'lineHeight',
	'letterSpacing',
	'textAlign',
	'textTransform',
];

export const EFFECT_PROPS = [ 'transform', 'filter', 'opacity', 'transition' ];

const toPair = ( item ) =>
	Array.isArray( item ) ? item : [ item, PROP_LABELS[ item ] ?? item ];

export function StylePanel( { title, props, initialOpen = false } ) {
	return (
		<PanelBody title={ title } initialOpen={ initialOpen }>
			{ props.map( toPair ).map( ( [ prop, label ] ) => (
				<StyleControl key={ prop } prop={ prop } label={ label } />
			) ) }
		</PanelBody>
	);
}

export function StatePanel( { title, props, initialOpen = false } ) {
	const [ state, setState ] = useState( 'normal' );
	return (
		<PanelBody title={ title } initialOpen={ initialOpen }>
			<StateSwitcher value={ state } onChange={ setState } />
			{ props.map( toPair ).map( ( [ prop, label ] ) => (
				<StyleControl
					key={ prop }
					prop={ prop }
					label={ label }
					state={ state }
				/>
			) ) }
		</PanelBody>
	);
}

/**
 * Inspector shared by Heading, Text and Button.
 *
 * @param {Object}  props          Props.
 * @param {Element} props.settings Extra controls for the Settings tab.
 * @param {Element} props.advanced Extra controls for the Advanced panel.
 * @param {boolean} props.effects  Whether to show the Effects panel.
 * @return {Element} Inspector controls.
 */
export function TextInspector( { settings, advanced, effects = false } ) {
	return (
		<>
			{ settings && <InspectorControls>{ settings }</InspectorControls> }
			<InspectorControls group="styles">
				<StylePanel
					title={ __( 'Typography', 'webora-blocks' ) }
					props={ TYPOGRAPHY_PROPS }
					initialOpen
				/>
				<StatePanel
					title={ __( 'Color', 'webora-blocks' ) }
					props={ [
						'color',
						'backgroundColor',
						'textDecoration',
						'linkColor',
						'linkHoverColor',
					] }
				/>
				<StylePanel
					title={ __( 'Spacing', 'webora-blocks' ) }
					props={ [ 'padding', 'margin' ] }
				/>
				<StylePanel
					title={ __( 'Dimensions', 'webora-blocks' ) }
					props={ [ 'width', 'maxWidth', 'minHeight' ] }
				/>
				<StatePanel
					title={ __( 'Border', 'webora-blocks' ) }
					props={ [ 'border', 'borderRadius', 'boxShadow' ] }
				/>
				{ effects && (
					<StatePanel
						title={ __( 'Effects', 'webora-blocks' ) }
						props={ EFFECT_PROPS }
					/>
				) }
			</InspectorControls>
			{ advanced && (
				<InspectorControls group="advanced">
					{ advanced }
				</InspectorControls>
			) }
		</>
	);
}
