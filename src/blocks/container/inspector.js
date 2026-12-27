/**
 * WordPress dependencies
 */
import { InspectorControls } from '@wordpress/block-editor';
import { Button, PanelBody, SelectControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import {
	EFFECT_PROPS,
	StatePanel,
	StyleControl,
	StylePanel,
} from '../../controls';
import { useWbStyle } from '../../editor/style-context';
import { ALLOWED_TAGS } from './constants';

export function GridColumnPresets() {
	const { isActive, set } = useWbStyle();
	if ( ! isActive( 'gridTemplateColumns' ) ) {
		return null;
	}
	return (
		<div className="wb-grid-presets">
			{ [ 1, 2, 3, 4, 5, 6 ].map( ( count ) => (
				<Button
					key={ count }
					variant="secondary"
					size="small"
					label={ sprintf(
						/* translators: %d: number of grid columns. */
						__( '%d columns', 'webora-blocks' ),
						count
					) }
					onClick={ () =>
						set(
							'gridTemplateColumns',
							count === 1 ? '1fr' : `repeat(${ count }, 1fr)`
						)
					}
				>
					{ count }
				</Button>
			) ) }
		</div>
	);
}

export function ContainerInspector( { attributes, setAttributes, clientId } ) {
	const isChildOfContainer = useSelect(
		( select ) => {
			const { getBlockName, getBlockRootClientId } =
				select( 'core/block-editor' );
			const parent = getBlockRootClientId( clientId );
			return !! parent && getBlockName( parent ) === 'webora/container';
		},
		[ clientId ]
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Layout', 'webora-blocks' ) }>
					<StyleControl
						prop="display"
						label={ __( 'Display', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="flexDirection"
						label={ __( 'Direction', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="flexWrap"
						label={ __( 'Wrap', 'webora-blocks' ) }
					/>
					<GridColumnPresets />
					<StyleControl
						prop="gridTemplateColumns"
						label={ __( 'Columns', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="gridTemplateRows"
						label={ __( 'Rows', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="gridAutoFlow"
						label={ __( 'Auto flow', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="justifyContent"
						label={ __( 'Justify content', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="alignItems"
						label={ __( 'Align items', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="alignContent"
						label={ __( 'Align content', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="gap"
						label={ __( 'Gap', 'webora-blocks' ) }
					/>
				</PanelBody>
				{ isChildOfContainer && (
					<PanelBody
						title={ __( 'Item', 'webora-blocks' ) }
						initialOpen={ false }
					>
						<StyleControl
							prop="flexGrow"
							label={ __( 'Grow', 'webora-blocks' ) }
						/>
						<StyleControl
							prop="flexShrink"
							label={ __( 'Shrink', 'webora-blocks' ) }
						/>
						<StyleControl
							prop="flexBasis"
							label={ __( 'Basis', 'webora-blocks' ) }
						/>
						<StyleControl
							prop="alignSelf"
							label={ __( 'Align self', 'webora-blocks' ) }
						/>
						<StyleControl
							prop="order"
							label={ __( 'Order', 'webora-blocks' ) }
						/>
						<StyleControl
							prop="gridColumn"
							label={ __( 'Column span', 'webora-blocks' ) }
						/>
						<StyleControl
							prop="gridRow"
							label={ __( 'Row span', 'webora-blocks' ) }
						/>
					</PanelBody>
				) }
			</InspectorControls>
			<InspectorControls group="styles">
				<PanelBody
					title={ __( 'Dimensions', 'webora-blocks' ) }
					initialOpen={ false }
				>
					<StyleControl
						prop="width"
						label={ __( 'Width', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="minWidth"
						label={ __( 'Min width', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="maxWidth"
						label={ __( 'Max width', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="height"
						label={ __( 'Height', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="minHeight"
						label={ __( 'Min height', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="maxHeight"
						label={ __( 'Max height', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="overflow"
						label={ __( 'Overflow', 'webora-blocks' ) }
					/>
				</PanelBody>
				<PanelBody title={ __( 'Spacing', 'webora-blocks' ) }>
					<StyleControl
						prop="padding"
						label={ __( 'Padding', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="margin"
						label={ __( 'Margin', 'webora-blocks' ) }
					/>
				</PanelBody>
				<StylePanel
					title={ __( 'Typography', 'webora-blocks' ) }
					props={ [
						'color',
						'fontFamily',
						'fontSize',
						'fontWeight',
						'lineHeight',
						'letterSpacing',
						'textAlign',
						'textTransform',
						'linkColor',
						'linkHoverColor',
					] }
				/>
				<StatePanel
					title={ __( 'Background', 'webora-blocks' ) }
					props={ [
						[
							'backgroundColor',
							__( 'Background color', 'webora-blocks' ),
						],
						[
							'backgroundGradient',
							__( 'Background gradient', 'webora-blocks' ),
						],
						[
							'backgroundImage',
							__( 'Background image', 'webora-blocks' ),
						],
						[
							'backgroundPosition',
							__( 'Image position', 'webora-blocks' ),
						],
						[
							'backgroundSize',
							__( 'Image size', 'webora-blocks' ),
						],
						[
							'backgroundRepeat',
							__( 'Image repeat', 'webora-blocks' ),
						],
						[
							'overlayColor',
							__( 'Overlay color', 'webora-blocks' ),
						],
						[
							'overlayGradient',
							__( 'Overlay gradient', 'webora-blocks' ),
						],
						[
							'overlayOpacity',
							__( 'Overlay opacity', 'webora-blocks' ),
						],
					] }
				/>
				<StatePanel
					title={ __( 'Border', 'webora-blocks' ) }
					props={ [
						'border',
						[ 'borderRadius', __( 'Radius', 'webora-blocks' ) ],
						[ 'boxShadow', __( 'Shadow', 'webora-blocks' ) ],
					] }
				/>
				<StatePanel
					title={ __( 'Effects', 'webora-blocks' ) }
					props={ EFFECT_PROPS }
				/>
			</InspectorControls>
			<InspectorControls group="advanced">
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'HTML element', 'webora-blocks' ) }
					value={ attributes.tagName }
					options={ ALLOWED_TAGS.map( ( tag ) => ( {
						value: tag,
						label: `<${ tag }>`,
					} ) ) }
					onChange={ ( tagName ) => setAttributes( { tagName } ) }
				/>
			</InspectorControls>
		</>
	);
}
