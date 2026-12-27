/**
 * WordPress dependencies
 */
import {
	createBlock,
	isUnmodifiedDefaultBlock,
	parse,
} from '@wordpress/blocks';

export const PREFIX = 'webora-blocks/';
export const MY_PATTERNS = 'webora-my-patterns';

export function weboraCategories( categories ) {
	return ( categories || [] ).filter( ( { name } ) =>
		name.startsWith( 'webora-' )
	);
}

export function weboraPatterns( patterns ) {
	return ( patterns || [] ).filter( ( { name } ) =>
		name.startsWith( PREFIX )
	);
}

/**
 * User patterns (wp_block posts) in the shape of registered patterns.
 *
 * @param {Object[]} records wp_block records.
 * @return {Object[]} Patterns.
 */
export function userPatterns( records ) {
	return ( records || [] ).map( ( record ) => ( {
		name: `core/block/${ record.id }`,
		id: record.id,
		title: record.title?.raw || record.title?.rendered || '',
		content: record.content?.raw || '',
		categories: [ MY_PATTERNS ],
		keywords: [],
		synced: record.wp_pattern_sync_status !== 'unsynced',
	} ) );
}

/**
 * Patterns of a category; a search looks through all categories.
 *
 * @param {Object[]} patterns        Patterns.
 * @param {Object}   filter          Filter.
 * @param {string}   filter.category Category name.
 * @param {string}   filter.search   Search text; when set, the category is ignored.
 * @return {Object[]} Matching patterns.
 */
export function filterPatterns( patterns, { category, search } ) {
	const query = ( search || '' ).trim().toLowerCase();
	if ( query ) {
		return patterns.filter( ( pattern ) =>
			[
				pattern.title,
				pattern.description,
				...( pattern.keywords || [] ),
			].some( ( value ) =>
				( value || '' ).toLowerCase().includes( query )
			)
		);
	}
	return patterns.filter( ( pattern ) =>
		( pattern.categories || [] ).includes( category )
	);
}

export function patternBlocks( pattern ) {
	return pattern.synced
		? [ createBlock( 'core/block', { ref: pattern.id } ) ]
		: parse( pattern.content );
}

/**
 * Where to insert a pattern: in place of an empty selected block, after the
 * selected block, or at the end of the document.
 *
 * @param {?Object}  selected     Selected block.
 * @param {string}   rootClientId Parent of the selected block.
 * @param {number}   index        Index of the selected block.
 * @param {Function} isEmpty      Tells an untouched default block.
 * @return {Object} Target.
 */
export function insertTarget(
	selected,
	rootClientId,
	index,
	isEmpty = isUnmodifiedDefaultBlock
) {
	if ( ! selected ) {
		return { type: 'append' };
	}
	if ( isEmpty( selected ) ) {
		return { type: 'replace', clientId: selected.clientId };
	}
	return { type: 'insert', rootClientId, index: index + 1 };
}
