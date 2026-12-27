/**
 * WordPress dependencies
 */
import {
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import {
	Button,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { plus } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import {
	ElementStyles,
	StatePanel,
	StyleControl,
	StylePanel,
} from '../../controls';
import { IconPreview } from '../../icons';
import { childOfSelection } from '../../editor/selection';
import { StyleProvider } from '../../editor/style-context';
import { useBlockParts } from '../../editor/use-block-parts';
import { useWeboraBlock } from '../../editor/use-webora-block';
import {
	allowedBlocksOf,
	blocksFor,
	contentOf,
	emptySlide,
	hasContent,
} from './content';

const TEMPLATE = [ 1, 2, 3 ].map( () => [
	'webora/slide',
	{},
	[ [ 'webora/text' ] ],
] );

/**
 * Scrolls the track by one slide, the way the arrows do on the site.
 *
 * @param {Element} track     Track element.
 * @param {number}  direction 1 for next, -1 for previous.
 */
function scrollBySlide( track, direction ) {
	// With a Loop Builder the first child is the loop: measure a card.
	const slide = track?.querySelector(
		'.wp-block-webora-slide, .wb-loop__item'
	);
	if ( ! slide ) {
		return;
	}
	const style = track.ownerDocument.defaultView.getComputedStyle( track );
	const step =
		slide.getBoundingClientRect().width +
		( parseFloat( style.columnGap ) || 0 );
	const sign = style.direction === 'rtl' ? -1 : 1;
	track.scrollBy( { left: step * direction * sign } );
}

export default function Edit( props ) {
	const { attributes, setAttributes, clientId, name } = props;
	const { arrows, dots, loop, autoplay, interval, label } = attributes;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const parts = useBlockParts( name );
	const trackRef = useRef();
	const slides = useSelect(
		( select ) => select( 'core/block-editor' ).getBlocks( clientId ),
		[ clientId ]
	);
	const selectedSlide = useSelect(
		( select ) => {
			const { getSelectedBlockClientId, getBlockParents } =
				select( 'core/block-editor' );
			const selected = getSelectedBlockClientId();
			return selected
				? childOfSelection(
						[ ...getBlockParents( selected ), selected ],
						clientId
					)
				: null;
		},
		[ clientId ]
	);
	// Bring the slide that holds the selection into view.
	useEffect( () => {
		if ( selectedSlide ) {
			trackRef.current?.ownerDocument
				.getElementById( 'block-' + selectedSlide )
				?.scrollIntoView( { block: 'nearest', inline: 'nearest' } );
		}
	}, [ selectedSlide ] );
	const { insertBlock, replaceInnerBlocks } =
		useDispatch( 'core/block-editor' );
	const content = contentOf( slides );
	const allowedBlocks = allowedBlocksOf( slides );
	const changeContent = ( value ) => {
		if (
			value === content ||
			( hasContent( slides ) &&
				// eslint-disable-next-line no-alert
				! window.confirm(
					__(
						'Replace the content of the slider? Its slides or posts settings will be removed.',
						'webora-blocks'
					)
				) )
		) {
			return;
		}
		replaceInnerBlocks( clientId, blocksFor( value ) );
	};
	const blockProps = useBlockProps( {
		ref: styleRef,
		className: [
			'is-editor-preview',
			arrows !== 'none' && `wb-slider--arrows-${ arrows }`,
		]
			.filter( Boolean )
			.join( ' ' ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'wb-slider__track', ref: trackRef },
		{
			allowedBlocks,
			template: TEMPLATE,
			orientation: 'horizontal',
			renderAppender: false,
		}
	);

	const addSlide = () => insertBlock( emptySlide(), slides.length, clientId );

	return (
		<StyleProvider { ...providerProps }>
			<InspectorControls>
				<PanelBody title={ __( 'Slider', 'webora-blocks' ) }>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Content', 'webora-blocks' ) }
						help={
							content === 'posts'
								? __(
										'Posts of the Loop Builder inside are the slides.',
										'webora-blocks'
									)
								: undefined
						}
						value={ content }
						options={ [
							{
								value: 'slides',
								label: __( 'Slides', 'webora-blocks' ),
							},
							{
								value: 'posts',
								label: __( 'Posts', 'webora-blocks' ),
							},
						] }
						onChange={ changeContent }
					/>
					<StyleControl
						prop="slidesPerView"
						label={ __( 'Slides per view', 'webora-blocks' ) }
					/>
					<StyleControl
						prop="slideGap"
						label={ __( 'Gap', 'webora-blocks' ) }
					/>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Arrows', 'webora-blocks' ) }
						value={ arrows }
						options={ [
							{
								value: 'sides',
								label: __( 'On the sides', 'webora-blocks' ),
							},
							{
								value: 'below',
								label: __( 'Below', 'webora-blocks' ),
							},
							{
								value: 'none',
								label: __( 'None', 'webora-blocks' ),
							},
						] }
						onChange={ ( value ) =>
							setAttributes( { arrows: value } )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Dots', 'webora-blocks' ) }
						checked={ dots }
						onChange={ ( value ) =>
							setAttributes( { dots: value } )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Loop', 'webora-blocks' ) }
						help={ __(
							'After the last slide, go back to the first.',
							'webora-blocks'
						) }
						checked={ loop }
						onChange={ ( value ) =>
							setAttributes( { loop: value } )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Autoplay', 'webora-blocks' ) }
						checked={ autoplay }
						onChange={ ( value ) =>
							setAttributes( { autoplay: value } )
						}
					/>
					{ autoplay && (
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'Interval (seconds)',
								'webora-blocks'
							) }
							min={ 2 }
							max={ 15 }
							step={ 1 }
							value={ interval / 1000 }
							onChange={ ( seconds ) =>
								setAttributes( {
									interval: ( seconds ?? 5 ) * 1000,
								} )
							}
						/>
					) }
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Label', 'webora-blocks' ) }
						help={ __(
							'Describes the carousel for screen readers, for example "Customer reviews".',
							'webora-blocks'
						) }
						value={ label }
						onChange={ ( value ) =>
							setAttributes( { label: value } )
						}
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
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
				{ /* Static copy of the controls the server adds, so their styles show. */ }
				<div className="wb-slider__controls">
					{ arrows !== 'none' && (
						<>
							<button
								type="button"
								className="wb-slider__arrow wb-slider__arrow--prev"
								aria-label={ __(
									'Previous slide',
									'webora-blocks'
								) }
								onClick={ () =>
									scrollBySlide( trackRef.current, -1 )
								}
							>
								<IconPreview name="chevron-left" />
							</button>
							<button
								type="button"
								className="wb-slider__arrow wb-slider__arrow--next"
								aria-label={ __(
									'Next slide',
									'webora-blocks'
								) }
								onClick={ () =>
									scrollBySlide( trackRef.current, 1 )
								}
							>
								<IconPreview name="chevron-right" />
							</button>
						</>
					) }
					{ dots && (
						<div className="wb-slider__dots" aria-hidden="true">
							{ [ 0, 1, 2 ].map( ( index ) => (
								<span
									key={ index }
									className="wb-slider__dot"
									aria-current={ index === 0 }
								/>
							) ) }
						</div>
					) }
					{ autoplay && (
						<span className="wb-slider__pause" aria-hidden="true">
							<span className="wb-slider__icon wb-slider__icon--pause">
								<IconPreview name="pause" />
							</span>
						</span>
					) }
				</div>
				{ content === 'slides' && (
					<Button
						className="wb-slider__add"
						variant="secondary"
						icon={ plus }
						onClick={ addSlide }
					>
						{ __( 'Add slide', 'webora-blocks' ) }
					</Button>
				) }
			</div>
		</StyleProvider>
	);
}
