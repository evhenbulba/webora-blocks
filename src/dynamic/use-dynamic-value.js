/**
 * WordPress dependencies
 */
import { useSelect } from '@wordpress/data';
import { dateI18n, getSettings } from '@wordpress/date';
import { escapeHTML } from '@wordpress/escape-html';
import { decodeEntities } from '@wordpress/html-entities';

/**
 * Internal dependencies
 */
import { SOURCES } from './sources';

const plain = ( html ) =>
	decodeEntities( String( html ?? '' ).replace( /<[^>]*>/g, '' ) ).trim();

const words = ( text, length ) => {
	const list = text.split( /\s+/ ).filter( Boolean );
	return length > 0 && list.length > length
		? `${ list.slice( 0, length ).join( ' ' ) }…`
		: text;
};

function textOf( core, spec, post ) {
	switch ( spec.source ) {
		case 'post-title':
			return plain( post.title?.rendered );
		case 'post-excerpt':
			return words(
				plain( post.excerpt?.rendered ),
				parseInt( spec.length, 10 ) || 0
			);
		case 'post-date':
			return dateI18n(
				spec.format || getSettings().formats.date,
				spec.modified ? post.modified : post.date
			);
		case 'author-name':
		case 'author-archive': {
			if ( ! post.author ) {
				return '';
			}
			const user = core.getEntityRecord( 'root', 'user', post.author );
			if ( ! user ) {
				return null;
			}
			return spec.source === 'author-name' ? user.name : user.link;
		}
		case 'post-terms': {
			const taxonomy = spec.taxonomy && core.getTaxonomy( spec.taxonomy );
			const ids = taxonomy ? post[ taxonomy.rest_base ] : undefined;
			if ( ! Array.isArray( ids ) || ! ids.length ) {
				return taxonomy === undefined && spec.taxonomy ? null : '';
			}
			const terms = core.getEntityRecords( 'taxonomy', spec.taxonomy, {
				include: ids,
				per_page: 100,
				context: 'view',
			} );
			return terms
				? terms.map( ( term ) => plain( term.name ) ).join( ', ' )
				: null;
		}
		case 'post-meta': {
			const meta = post.meta?.[ spec.key ];
			return [ 'string', 'number' ].includes( typeof meta )
				? String( meta )
				: '';
		}
		case 'post-permalink':
			return post.link ?? '';
	}
	// comments-count: not in the REST post, shown by its name.
	return null;
}

/**
 * Editor value of a dynamic field. Flat, so useSelect can compare results.
 *
 * @param {Function} select   Registry select.
 * @param {Object}   spec     Source settings ({ source, … }).
 * @param {Object}   context  Block context ({ postId, postType }).
 * @param {string}   sizeSlug Image size of the block.
 * @return {Object|null} { label, value, … }; value null when unknown.
 */
export function resolveValue( select, spec, context = {}, sizeSlug = 'large' ) {
	if ( ! spec?.source || ! SOURCES[ spec.source ] ) {
		return null;
	}
	const label = SOURCES[ spec.source ].label;
	const { postId, postType } = context ?? {};
	const core = select( 'core' );
	const post =
		postId && postType
			? core.getEntityRecord( 'postType', postType, postId )
			: undefined;
	if ( ! post ) {
		return { label, value: null };
	}
	if ( spec.source !== 'featured-image' ) {
		return { label, value: textOf( core, spec, post ) };
	}
	if ( ! post.featured_media ) {
		return { label, value: '' };
	}
	const media = core.getEntityRecord( 'root', 'media', post.featured_media );
	if ( ! media ) {
		return { label, value: null };
	}
	const size = media.media_details?.sizes?.[ sizeSlug ];
	return {
		label,
		value: size?.source_url ?? media.source_url,
		id: media.id,
		width: size?.width ?? media.media_details?.width,
		height: size?.height ?? media.media_details?.height,
		alt: media.alt_text || plain( post.title?.rendered ),
	};
}

/**
 * Value of a source for the post of the block context.
 *
 * @param {Object} spec     Source settings.
 * @param {Object} context  Block context.
 * @param {string} sizeSlug Image size.
 * @return {Object|null} See resolveValue().
 */
export function useDynamicValue( spec, context, sizeSlug ) {
	const postId = context?.postId;
	const postType = context?.postType;
	return useSelect(
		( select ) =>
			resolveValue( select, spec, { postId, postType }, sizeSlug ),
		[ spec, postId, postType, sizeSlug ]
	);
}

/**
 * Value of a field of a block, or null when the field is static.
 *
 * @param {Object} props            Block edit props.
 * @param {Object} props.attributes Attributes.
 * @param {Object} props.context    Block context.
 * @param {string} field            Field name.
 * @return {Object|null} See resolveValue().
 */
export function useDynamicField( { attributes, context }, field ) {
	const spec = attributes.wbDynamic?.[ field ];
	const value = useDynamicValue( spec, context, attributes.sizeSlug );
	return spec ? value : null;
}

/**
 * Text of a dynamic field, or the source name while there is no value.
 *
 * @param {Object} props       Props.
 * @param {Object} props.field Value from useDynamicField().
 * @return {Element|string} Text.
 */
export function DynamicText( { field } ) {
	return field.value ? (
		field.value
	) : (
		<span style={ { opacity: 0.6 } }>{ field.label }</span>
	);
}

const TO_STATIC = {
	'webora/heading': {
		content: ( { value } ) => ( { content: escapeHTML( value ) } ),
	},
	'webora/text': {
		content: ( { value } ) => ( { content: escapeHTML( value ) } ),
	},
	'webora/button': {
		text: ( { value } ) => ( { text: escapeHTML( value ) } ),
		url: ( { value } ) => ( { url: value } ),
	},
	'webora/image': {
		image: ( { value, id, width, height, alt } ) => ( {
			id,
			url: value,
			width,
			height,
			alt,
		} ),
		url: ( { value } ) => ( { href: value } ),
	},
	'webora/container': { url: ( { value } ) => ( { url: value } ) },
};

/**
 * Attributes that keep the current values when the block is disconnected
 * from its sources. Unknown or empty values keep the static attribute.
 *
 * @param {string} name   Block name.
 * @param {Object} values Values keyed by field.
 * @return {Object} Attributes.
 */
export function staticAttributes( name, values ) {
	return Object.entries( values ).reduce(
		( attributes, [ field, item ] ) =>
			item && typeof item.value === 'string' && item.value !== ''
				? { ...attributes, ...TO_STATIC[ name ][ field ]( item ) }
				: attributes,
		{ wbDynamic: {} }
	);
}
