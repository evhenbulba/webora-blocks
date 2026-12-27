/**
 * WordPress dependencies
 */
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { Fragment } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { FIELD_LABELS, FIELDS, SOURCES, sourcesFor } from './sources';

// Stable empty value: useSelect compares results between calls.
const NO_TAXONOMIES = [];

function SourceSettings( { spec, taxonomies, onChange } ) {
	const set = ( patch ) => onChange( { ...spec, ...patch } );
	switch ( spec.source ) {
		case 'post-excerpt':
			return (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type="number"
					min={ 0 }
					max={ 100 }
					label={ __( 'Excerpt length (words)', 'webora-blocks' ) }
					help={ __( '0 keeps the whole excerpt.', 'webora-blocks' ) }
					value={ spec.length ?? 0 }
					onChange={ ( length ) =>
						set( { length: parseInt( length, 10 ) || 0 } )
					}
				/>
			);
		case 'post-date':
			return (
				<>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Date format', 'webora-blocks' ) }
						help={ __(
							'PHP date format. Leave empty to use the site format.',
							'webora-blocks'
						) }
						value={ spec.format ?? '' }
						onChange={ ( format ) => set( { format } ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Last modified date', 'webora-blocks' ) }
						checked={ !! spec.modified }
						onChange={ ( modified ) => set( { modified } ) }
					/>
				</>
			);
		case 'post-terms':
			return (
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Taxonomy', 'webora-blocks' ) }
					value={ spec.taxonomy ?? '' }
					options={ [
						{ value: '', label: __( 'Select', 'webora-blocks' ) },
						...taxonomies.map( ( taxonomy ) => ( {
							value: taxonomy.slug,
							label: taxonomy.name,
						} ) ),
					] }
					onChange={ ( taxonomy ) => set( { taxonomy } ) }
				/>
			);
		case 'post-meta':
			return (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Meta key', 'webora-blocks' ) }
					help={ __(
						'Only fields registered with show_in_rest and without a leading underscore are shown.',
						'webora-blocks'
					) }
					value={ spec.key ?? '' }
					onChange={ ( key ) => set( { key: key.trim() } ) }
				/>
			);
	}
	return null;
}

export function DynamicDataPanel( {
	name,
	attributes,
	setAttributes,
	context,
} ) {
	const postType = context?.postType || 'post';
	const taxonomies = useSelect(
		( select ) =>
			select( 'core' ).getTaxonomies( {
				type: postType,
				per_page: -1,
			} ) ?? NO_TAXONOMIES,
		[ postType ]
	);
	const dynamic = attributes.wbDynamic ?? {};
	const update = ( field, spec ) => {
		const { [ field ]: removed, ...rest } = dynamic;
		setAttributes( {
			wbDynamic: spec ? { ...rest, [ field ]: spec } : rest,
		} );
	};

	return (
		<PanelBody
			title={ __( 'Dynamic data', 'webora-blocks' ) }
			initialOpen={ Object.keys( dynamic ).length > 0 }
		>
			{ Object.entries( FIELDS[ name ] ).map( ( [ field, type ] ) => (
				<Fragment key={ field }>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ FIELD_LABELS[ field ] }
						value={ dynamic[ field ]?.source ?? '' }
						options={ [
							{ value: '', label: __( 'None', 'webora-blocks' ) },
							...sourcesFor( type ).map( ( source ) => ( {
								value: source,
								label: SOURCES[ source ].label,
							} ) ),
						] }
						onChange={ ( source ) =>
							update( field, source ? { source } : null )
						}
					/>
					{ dynamic[ field ] && (
						<SourceSettings
							spec={ dynamic[ field ] }
							taxonomies={ taxonomies }
							onChange={ ( spec ) => update( field, spec ) }
						/>
					) }
				</Fragment>
			) ) }
		</PanelBody>
	);
}
