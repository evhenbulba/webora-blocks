/**
 * WordPress dependencies
 */
import {
	BlockControls,
	InspectorControls,
	MediaPlaceholder,
	MediaReplaceFlow,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextareaControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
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
import { DynamicText, useDynamicField } from '../../dynamic/use-dynamic-value';
import { LightboxToggle } from './lightbox-toggle';
import { altHelp, imageFromMedia, isAllowedImageUrl } from './media';

const DYNAMIC_SIZES = [
	'thumbnail',
	'medium',
	'medium_large',
	'large',
	'full',
];

const fromUrl = ( url ) => ( {
	url,
	id: undefined,
	width: undefined,
	height: undefined,
} );

export default function Edit( props ) {
	const { attributes, setAttributes, isSelected } = props;
	const {
		id,
		url,
		alt,
		width,
		height,
		caption,
		sizeSlug,
		href,
		linkTarget,
		rel,
		lightbox,
	} = attributes;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const blockProps = useBlockProps( { ref: styleRef } );
	const media = useSelect(
		( select ) =>
			id
				? select( 'core' ).getMedia( id, { context: 'view' } )
				: undefined,
		[ id ]
	);
	const dynamicImage = useDynamicField( props, 'image' );
	const dynamicHref = attributes.wbDynamic?.url;

	const onSelect = ( item ) =>
		setAttributes( imageFromMedia( item, sizeSlug ) );
	const onSelectURL = ( next ) =>
		isAllowedImageUrl( next ) && setAttributes( fromUrl( next.trim() ) );

	if ( ! url && ! dynamicImage ) {
		return (
			<div { ...blockProps }>
				<MediaPlaceholder
					icon="format-image"
					labels={ {
						title: __( 'Advanced Image', 'webora-blocks' ),
					} }
					accept="image/*"
					allowedTypes={ [ 'image' ] }
					onSelect={ onSelect }
					onSelectURL={ onSelectURL }
				/>
			</div>
		);
	}

	const sizes = Object.keys( media?.media_details?.sizes ?? {} );

	return (
		<StyleProvider { ...providerProps }>
			{ ! dynamicImage && (
				<BlockControls group="other">
					<MediaReplaceFlow
						mediaId={ id }
						mediaURL={ url }
						allowedTypes={ [ 'image' ] }
						accept="image/*"
						onSelect={ onSelect }
						onSelectURL={ onSelectURL }
					/>
				</BlockControls>
			) }
			{ ! dynamicHref && (
				<BlockControls group="block">
					<LinkToolbar
						url={ href }
						linkTarget={ linkTarget }
						rel={ rel }
						onChange={ ( next ) =>
							setAttributes( {
								...( 'url' in next ? { href: next.url } : {} ),
								...( 'linkTarget' in next
									? { linkTarget: next.linkTarget }
									: {} ),
								...( 'rel' in next ? { rel: next.rel } : {} ),
							} )
						}
					/>
				</BlockControls>
			) }
			<InspectorControls>
				<PanelBody title={ __( 'Settings', 'webora-blocks' ) }>
					{ ! dynamicImage && (
						<TextareaControl
							__nextHasNoMarginBottom
							label={ __( 'Alternative text', 'webora-blocks' ) }
							help={ altHelp( href ) }
							value={ alt }
							onChange={ ( next ) =>
								setAttributes( { alt: next } )
							}
						/>
					) }
					{ dynamicImage && (
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Image size', 'webora-blocks' ) }
							value={ sizeSlug }
							options={ DYNAMIC_SIZES.map( ( slug ) => ( {
								value: slug,
								label: slug,
							} ) ) }
							onChange={ ( slug ) =>
								setAttributes( { sizeSlug: slug } )
							}
						/>
					) }
					{ ! dynamicImage && sizes.length > 0 && (
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Image size', 'webora-blocks' ) }
							value={ sizeSlug }
							options={ sizes.map( ( slug ) => ( {
								value: slug,
								label: slug,
							} ) ) }
							onChange={ ( slug ) =>
								setAttributes( {
									...imageFromMedia( media, slug ),
									alt,
								} )
							}
						/>
					) }
					<LightboxToggle
						lightbox={ lightbox }
						href={ href || dynamicHref?.source }
						onChange={ ( next ) =>
							setAttributes( { lightbox: next } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="styles">
				<StylePanel
					title={ __( 'Image', 'webora-blocks' ) }
					props={ [ 'aspectRatio', 'objectFit', 'objectPosition' ] }
					initialOpen
				/>
				<StatePanel
					title={ __( 'Effects', 'webora-blocks' ) }
					props={ [
						...EFFECT_PROPS,
						'imageTransform',
						'imageFilter',
					] }
				/>
				<StylePanel
					title={ __( 'Dimensions', 'webora-blocks' ) }
					props={ [ 'width', 'maxWidth' ] }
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
			<figure { ...blockProps }>
				{ dynamicImage && dynamicImage.value && (
					<img
						className={ `wp-image-${ dynamicImage.id }` }
						src={ dynamicImage.value }
						alt={ dynamicImage.alt }
						width={ dynamicImage.width }
						height={ dynamicImage.height }
					/>
				) }
				{ dynamicImage && ! dynamicImage.value && (
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							minHeight: 120,
							background: 'rgba(0, 0, 0, 0.05)',
						} }
					>
						<DynamicText field={ dynamicImage } />
					</div>
				) }
				{ ! dynamicImage && (
					<img
						className={ id ? `wp-image-${ id }` : undefined }
						src={ url }
						alt={ alt }
						width={ width }
						height={ height }
					/>
				) }
				{ ( isSelected || ! RichText.isEmpty( caption ) ) && (
					<RichText
						identifier="caption"
						tagName="figcaption"
						className="wp-element-caption"
						value={ caption }
						onChange={ ( value ) =>
							setAttributes( { caption: value } )
						}
						placeholder={ __( 'Add caption', 'webora-blocks' ) }
					/>
				) }
			</figure>
		</StyleProvider>
	);
}
