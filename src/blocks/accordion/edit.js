/**
 * WordPress dependencies
 */
import {
	ButtonBlockAppender,
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import {
	ElementStyles,
	StatePanel,
	StyleControl,
	StylePanel,
} from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useBlockParts } from '../../editor/use-block-parts';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { extraOpenItems } from './open';

const ALLOWED_BLOCKS = [ 'webora/accordion-item' ];
const TEMPLATE = [
	[ 'webora/accordion-item' ],
	[ 'webora/accordion-item' ],
	[ 'webora/accordion-item' ],
];

export default function Edit( props ) {
	const { attributes, setAttributes, clientId, name } = props;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const parts = useBlockParts( name );
	const items = useSelect(
		( select ) => select( 'core/block-editor' ).getBlocks( clientId ),
		[ clientId ]
	);
	const { updateBlockAttributes } = useDispatch( 'core/block-editor' );
	const innerBlocksProps = useInnerBlocksProps(
		useBlockProps( { ref: styleRef } ),
		{
			allowedBlocks: ALLOWED_BLOCKS,
			template: TEMPLATE,
			renderAppender: () => (
				<ButtonBlockAppender rootClientId={ clientId } />
			),
		}
	);

	const onSingle = ( single ) => {
		setAttributes( { single } );
		const extra = extraOpenItems( items );
		if ( single && extra.length ) {
			updateBlockAttributes( extra, { open: false } );
		}
	};

	return (
		<StyleProvider { ...providerProps }>
			<InspectorControls>
				<PanelBody title={ __( 'Accordion', 'webora-blocks' ) }>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Only one item open', 'webora-blocks' ) }
						checked={ attributes.single }
						onChange={ onSingle }
					/>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Icon', 'webora-blocks' ) }
						value={ attributes.icon }
						options={ [
							{
								value: 'chevron',
								label: __( 'Chevron', 'webora-blocks' ),
							},
							{
								value: 'plus',
								label: __( 'Plus', 'webora-blocks' ),
							},
							{
								value: 'none',
								label: __( 'None', 'webora-blocks' ),
							},
						] }
						onChange={ ( icon ) => setAttributes( { icon } ) }
					/>
					{ attributes.icon !== 'none' && (
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Icon position', 'webora-blocks' ) }
							value={ attributes.iconPosition }
							options={ [
								{
									value: 'end',
									label: __( 'End', 'webora-blocks' ),
								},
								{
									value: 'start',
									label: __( 'Start', 'webora-blocks' ),
								},
							] }
							onChange={ ( iconPosition ) =>
								setAttributes( { iconPosition } )
							}
						/>
					) }
					<StyleControl
						prop="gap"
						label={ __( 'Gap', 'webora-blocks' ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'FAQ schema', 'webora-blocks' ) }
						help={ __(
							'Adds FAQPage structured data for search engines. Use it only for real questions and answers.',
							'webora-blocks'
						) }
						checked={ attributes.faq }
						onChange={ ( faq ) => setAttributes( { faq } ) }
					/>
				</PanelBody>
			</InspectorControls>
			<ElementStyles parts={ parts }>
				<InspectorControls group="styles">
					<StylePanel
						title={ __( 'Spacing', 'webora-blocks' ) }
						props={ [ 'padding', 'margin' ] }
					/>
					<StatePanel
						title={ __( 'Color', 'webora-blocks' ) }
						props={ [ 'color', 'backgroundColor' ] }
					/>
					<StatePanel
						title={ __( 'Border', 'webora-blocks' ) }
						props={ [ 'border', 'borderRadius', 'boxShadow' ] }
					/>
				</InspectorControls>
			</ElementStyles>
			<div { ...innerBlocksProps } />
		</StyleProvider>
	);
}
