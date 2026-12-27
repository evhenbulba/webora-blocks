/**
 * WordPress dependencies
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StatePanel, StylePanel } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';

const TEMPLATE = [ [ 'webora/text' ] ];

export default function Edit( props ) {
	const { styleRef, providerProps } = useWeboraBlock( props );
	const innerBlocksProps = useInnerBlocksProps(
		useBlockProps( { ref: styleRef } ),
		{ template: TEMPLATE }
	);

	return (
		<StyleProvider { ...providerProps }>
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
