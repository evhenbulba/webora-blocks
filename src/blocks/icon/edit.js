/**
 * WordPress dependencies
 */
import {
	BlockControls,
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import {
	EFFECT_PROPS,
	LinkToolbar,
	StatePanel,
	StylePanel,
} from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { IconControl, IconPreview } from '../../icons';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const { icon, label, url, linkTarget, rel } = attributes;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const blockProps = useBlockProps( { ref: styleRef } );

	return (
		<StyleProvider { ...providerProps }>
			<BlockControls group="block">
				<LinkToolbar
					url={ url }
					linkTarget={ linkTarget }
					rel={ rel }
					onChange={ setAttributes }
				/>
			</BlockControls>
			<InspectorControls>
				<PanelBody title={ __( 'Settings', 'webora-blocks' ) }>
					<IconControl
						label={ __( 'Icon', 'webora-blocks' ) }
						value={ icon }
						allowRemove={ false }
						onChange={ ( next ) => setAttributes( { icon: next } ) }
					/>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Accessible label', 'webora-blocks' ) }
						help={
							url
								? __(
										'Required: names the link for screen readers.',
										'webora-blocks'
									)
								: __(
										'Leave empty for a decorative icon.',
										'webora-blocks'
									)
						}
						value={ label }
						onChange={ ( next ) =>
							setAttributes( { label: next } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="styles">
				<StylePanel
					title={ __( 'Icon', 'webora-blocks' ) }
					props={ [
						[ 'fontSize', __( 'Size', 'webora-blocks' ) ],
						'strokeWidth',
					] }
					initialOpen
				/>
				<StatePanel
					title={ __( 'Color', 'webora-blocks' ) }
					props={ [ 'color', 'backgroundColor' ] }
				/>
				<StatePanel
					title={ __( 'Effects', 'webora-blocks' ) }
					props={ EFFECT_PROPS }
				/>
				<StylePanel
					title={ __( 'Spacing', 'webora-blocks' ) }
					props={ [ 'padding', 'margin' ] }
				/>
				<StatePanel
					title={ __( 'Border', 'webora-blocks' ) }
					props={ [ 'border', 'borderRadius', 'boxShadow' ] }
				/>
			</InspectorControls>
			<span { ...blockProps }>
				<IconPreview name={ icon } label={ label } />
			</span>
		</StyleProvider>
	);
}
