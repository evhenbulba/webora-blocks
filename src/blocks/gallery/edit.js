/**
 * WordPress dependencies
 */
import {
	BlockControls,
	InspectorControls,
	MediaPlaceholder,
	MediaUpload,
	MediaUploadCheck,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody, ToggleControl, ToolbarButton } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StatePanel, StyleControl, StylePanel } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { GridColumnPresets } from '../container/inspector';
import { imagesToBlocks } from './media';

const ALLOWED_BLOCKS = [ 'webora/image' ];

export default function Edit( props ) {
	const { attributes, setAttributes, clientId } = props;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const hasImages = useSelect(
		( select ) =>
			select( 'core/block-editor' ).getBlockCount( clientId ) > 0,
		[ clientId ]
	);
	const { insertBlocks, replaceInnerBlocks } =
		useDispatch( 'core/block-editor' );
	const blockProps = useBlockProps( { ref: styleRef } );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		orientation: 'horizontal',
		renderAppender: false,
	} );

	if ( ! hasImages ) {
		return (
			<div { ...blockProps }>
				<MediaPlaceholder
					icon="format-gallery"
					labels={ {
						title: __( 'Advanced Gallery', 'webora-blocks' ),
						instructions: __(
							'Upload images or choose them from the media library.',
							'webora-blocks'
						),
					} }
					accept="image/*"
					allowedTypes={ [ 'image' ] }
					multiple
					onSelect={ ( items ) =>
						replaceInnerBlocks( clientId, imagesToBlocks( items ) )
					}
				/>
			</div>
		);
	}

	return (
		<StyleProvider { ...providerProps }>
			<BlockControls group="other">
				<MediaUploadCheck>
					<MediaUpload
						multiple
						allowedTypes={ [ 'image' ] }
						onSelect={ ( items ) =>
							insertBlocks(
								imagesToBlocks( items ),
								undefined,
								clientId
							)
						}
						render={ ( { open } ) => (
							<ToolbarButton onClick={ open }>
								{ __( 'Add images', 'webora-blocks' ) }
							</ToolbarButton>
						) }
					/>
				</MediaUploadCheck>
			</BlockControls>
			<InspectorControls>
				<PanelBody title={ __( 'Gallery', 'webora-blocks' ) }>
					<GridColumnPresets />
					<StyleControl
						prop="gridTemplateColumns"
						label={ __( 'Columns', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="gap"
						label={ __( 'Gap', 'webora-blocks' ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'Open images in lightbox',
							'webora-blocks'
						) }
						help={ __(
							'Linked images open their link.',
							'webora-blocks'
						) }
						checked={ !! attributes.lightbox }
						onChange={ ( lightbox ) =>
							setAttributes( { lightbox } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="styles">
				<StylePanel
					title={ __( 'Images', 'webora-blocks' ) }
					props={ [ 'aspectRatio', 'objectFit', 'objectPosition' ] }
					initialOpen
				/>
				<StylePanel
					title={ __( 'Spacing', 'webora-blocks' ) }
					props={ [ 'padding', 'margin' ] }
				/>
				<StatePanel
					title={ __( 'Color', 'webora-blocks' ) }
					props={ [ 'backgroundColor' ] }
				/>
				<StatePanel
					title={ __( 'Border', 'webora-blocks' ) }
					props={ [ 'border', 'borderRadius', 'boxShadow' ] }
				/>
			</InspectorControls>
			<div { ...innerBlocksProps } />
		</StyleProvider>
	);
}
