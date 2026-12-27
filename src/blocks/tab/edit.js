/**
 * WordPress dependencies
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StatePanel, StylePanel } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';

const TEMPLATE = [ [ 'webora/text' ] ];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const innerBlocksProps = useInnerBlocksProps(
		useBlockProps( { ref: styleRef } ),
		{ template: TEMPLATE }
	);

	return (
		<StyleProvider { ...providerProps }>
			<InspectorControls>
				<PanelBody title={ __( 'Tab', 'webora-blocks' ) }>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Title', 'webora-blocks' ) }
						value={ attributes.title }
						onChange={ ( title ) => setAttributes( { title } ) }
					/>
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="styles">
				<StatePanel
					title={ __( 'Color', 'webora-blocks' ) }
					props={ [ 'color', 'backgroundColor' ] }
				/>
				<StatePanel
					title={ __( 'Border', 'webora-blocks' ) }
					props={ [ 'border', 'borderRadius', 'boxShadow' ] }
				/>
				<StylePanel
					title={ __( 'Spacing', 'webora-blocks' ) }
					props={ [ 'padding', 'margin' ] }
				/>
			</InspectorControls>
			<div { ...innerBlocksProps } />
		</StyleProvider>
	);
}
