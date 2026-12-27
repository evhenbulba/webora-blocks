/**
 * WordPress dependencies
 */
import { InspectorControls } from '@wordpress/block-editor';
import {
	FormTokenField,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StatePanel, StyleControl, StylePanel } from '../../controls';
import { GridColumnPresets } from '../container/inspector';
import { ORDER_BY } from './query';

const ORDER_LABELS = {
	date: __( 'Date', 'webora-blocks' ),
	modified: __( 'Last modified', 'webora-blocks' ),
	title: __( 'Title', 'webora-blocks' ),
	menu_order: __( 'Page order', 'webora-blocks' ),
	rand: __( 'Random', 'webora-blocks' ),
	comment_count: __( 'Comments count', 'webora-blocks' ),
};

// Stable empty value: useSelect compares results between calls.
const NONE = [];

function TermsControl( { taxonomy, value, onChange } ) {
	const terms = useSelect(
		( select ) =>
			select( 'core' ).getEntityRecords( 'taxonomy', taxonomy.slug, {
				per_page: 100,
				context: 'view',
			} ) ?? NONE,
		[ taxonomy.slug ]
	);
	const byName = ( name ) => terms.find( ( term ) => term.name === name );
	return (
		<FormTokenField
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ taxonomy.name }
			value={ ( value ?? [] )
				.map( ( id ) => terms.find( ( term ) => term.id === id )?.name )
				.filter( Boolean ) }
			suggestions={ terms.map( ( term ) => term.name ) }
			onChange={ ( tokens ) =>
				onChange(
					tokens
						.map(
							( token ) =>
								byName(
									typeof token === 'string'
										? token
										: token.value
								)?.id
						)
						.filter( Boolean )
				)
			}
		/>
	);
}

export function QueryPanel( { query, onChange } ) {
	const { allTypes, taxonomies, authors } = useSelect(
		( select ) => {
			const core = select( 'core' );
			return {
				allTypes: core.getPostTypes( { per_page: -1 } ) ?? NONE,
				taxonomies:
					core.getTaxonomies( {
						type: query.postType,
						per_page: -1,
					} ) ?? NONE,
				authors:
					core.getEntityRecords( 'root', 'user', {
						per_page: 100,
						has_published_posts: [ query.postType ],
						context: 'view',
					} ) ?? NONE,
			};
		},
		[ query.postType ]
	);
	const postTypes = allTypes.filter(
		( type ) => type.viewable && type.slug !== 'attachment'
	);

	return (
		<PanelBody title={ __( 'Query', 'webora-blocks' ) }>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Inherit query from template', 'webora-blocks' ) }
				help={ __(
					'Shows the posts of the archive or search page the template is used for.',
					'webora-blocks'
				) }
				checked={ !! query.inherit }
				onChange={ ( inherit ) => onChange( { inherit } ) }
			/>
			{ ! query.inherit && (
				<>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Post type', 'webora-blocks' ) }
						value={ query.postType }
						options={ postTypes.map( ( type ) => ( {
							value: type.slug,
							label: type.name,
						} ) ) }
						onChange={ ( postType ) =>
							onChange( { postType, terms: {} } )
						}
					/>
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Items per page', 'webora-blocks' ) }
						min={ 1 }
						max={ 24 }
						value={ query.perPage }
						onChange={ ( perPage ) => onChange( { perPage } ) }
					/>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Order by', 'webora-blocks' ) }
						value={ query.orderBy }
						options={ ORDER_BY.map( ( value ) => ( {
							value,
							label: ORDER_LABELS[ value ],
						} ) ) }
						onChange={ ( orderBy ) => onChange( { orderBy } ) }
					/>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Order', 'webora-blocks' ) }
						value={ query.order }
						options={ [
							{
								value: 'desc',
								label: __( 'Descending', 'webora-blocks' ),
							},
							{
								value: 'asc',
								label: __( 'Ascending', 'webora-blocks' ),
							},
						] }
						onChange={ ( order ) => onChange( { order } ) }
					/>
					{ taxonomies.map( ( taxonomy ) => (
						<TermsControl
							key={ taxonomy.slug }
							taxonomy={ taxonomy }
							value={ query.terms?.[ taxonomy.slug ] }
							onChange={ ( ids ) =>
								onChange( {
									terms: {
										...query.terms,
										[ taxonomy.slug ]: ids,
									},
								} )
							}
						/>
					) ) }
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Author', 'webora-blocks' ) }
						value={ String( query.author ?? 0 ) }
						options={ [
							{ value: '0', label: __( 'All', 'webora-blocks' ) },
							...authors.map( ( user ) => ( {
								value: String( user.id ),
								label: user.name,
							} ) ),
						] }
						onChange={ ( author ) =>
							onChange( { author: parseInt( author, 10 ) || 0 } )
						}
					/>
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Offset', 'webora-blocks' ) }
						min={ 0 }
						max={ 50 }
						value={ query.offset }
						onChange={ ( offset ) => onChange( { offset } ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Exclude current post', 'webora-blocks' ) }
						checked={ !! query.excludeCurrent }
						onChange={ ( excludeCurrent ) =>
							onChange( { excludeCurrent } )
						}
					/>
					{ query.postType === 'post' && (
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Sticky posts', 'webora-blocks' ) }
							value={ query.sticky }
							options={ [
								{
									value: 'ignore',
									label: __(
										'Show in order',
										'webora-blocks'
									),
								},
								{
									value: 'exclude',
									label: __( 'Exclude', 'webora-blocks' ),
								},
								{
									value: 'only',
									label: __(
										'Only sticky posts',
										'webora-blocks'
									),
								},
							] }
							onChange={ ( sticky ) => onChange( { sticky } ) }
						/>
					) }
				</>
			) }
		</PanelBody>
	);
}

export function PaginationPanel( { attributes, setAttributes } ) {
	return (
		<PanelBody title={ __( 'Pagination', 'webora-blocks' ) }>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Pagination', 'webora-blocks' ) }
				value={ attributes.pagination }
				options={ [
					{
						value: 'none',
						label: __( 'None', 'webora-blocks' ),
					},
					{
						value: 'numbers',
						label: __( 'Page numbers', 'webora-blocks' ),
					},
					{
						value: 'prev-next',
						label: __( 'Previous and next', 'webora-blocks' ),
					},
					{
						value: 'load-more',
						label: __( 'Load more button', 'webora-blocks' ),
					},
				] }
				onChange={ ( pagination ) => setAttributes( { pagination } ) }
			/>
			{ attributes.pagination === 'load-more' && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Button text', 'webora-blocks' ) }
					placeholder={ __( 'Load more', 'webora-blocks' ) }
					value={ attributes.moreText }
					onChange={ ( moreText ) => setAttributes( { moreText } ) }
				/>
			) }
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Empty text', 'webora-blocks' ) }
				help={ __(
					'Shown when no posts match. Leave empty for “No posts found.”',
					'webora-blocks'
				) }
				value={ attributes.emptyText }
				onChange={ ( emptyText ) => setAttributes( { emptyText } ) }
			/>
		</PanelBody>
	);
}

/**
 * Layout and pagination of the loop; in a slider the slider sets both.
 *
 * @param {Object}   props               Props.
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Attribute setter.
 * @param {boolean}  props.inSlider      Whether the loop is right in a slider.
 */
export function LayoutPanels( { attributes, setAttributes, inSlider } ) {
	if ( inSlider ) {
		return (
			<PanelBody>
				<p>
					{ __(
						'Layout and navigation are set on the slider.',
						'webora-blocks'
					) }
				</p>
			</PanelBody>
		);
	}
	return (
		<>
			<PanelBody title={ __( 'Layout', 'webora-blocks' ) }>
				<GridColumnPresets />
				<StyleControl
					prop="gridTemplateColumns"
					label={ __( 'Columns', 'webora-blocks' ) }
				/>
				<StyleControl
					prop="gap"
					label={ __( 'Gap', 'webora-blocks' ) }
				/>
			</PanelBody>
			<PaginationPanel
				attributes={ attributes }
				setAttributes={ setAttributes }
			/>
		</>
	);
}

export function LoopInspector( {
	attributes,
	setAttributes,
	query,
	inSlider = false,
} ) {
	return (
		<>
			<InspectorControls>
				<QueryPanel
					query={ query }
					onChange={ ( patch ) =>
						setAttributes( { query: { ...query, ...patch } } )
					}
				/>
				<LayoutPanels
					attributes={ attributes }
					setAttributes={ setAttributes }
					inSlider={ inSlider }
				/>
			</InspectorControls>
			<InspectorControls group="styles">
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
		</>
	);
}
