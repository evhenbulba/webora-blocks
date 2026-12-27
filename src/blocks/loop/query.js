export const DEFAULT_QUERY = {
	inherit: false,
	postType: 'post',
	perPage: 6,
	orderBy: 'date',
	order: 'desc',
	terms: {},
	author: 0,
	offset: 0,
	excludeCurrent: false,
	sticky: 'ignore',
};

export const ORDER_BY = [
	'date',
	'modified',
	'title',
	'menu_order',
	'rand',
	'comment_count',
];

// A linked card: featured image, title and excerpt of the post.
export const TEMPLATE = [
	[
		'webora/container',
		{ wbDynamic: { url: { source: 'post-permalink' } } },
		[
			[
				'webora/image',
				{ wbDynamic: { image: { source: 'featured-image' } } },
			],
			[
				'webora/heading',
				{ level: 3, wbDynamic: { content: { source: 'post-title' } } },
			],
			[
				'webora/text',
				{
					wbDynamic: {
						content: { source: 'post-excerpt', length: 20 },
					},
				},
			],
		],
	],
];

const clamp = ( value, min, max, fallback ) => {
	const number = parseInt( value, 10 );
	return Number.isFinite( number )
		? Math.min( max, Math.max( min, number ) )
		: fallback;
};

/**
 * REST arguments of the editor preview. The server applies the same query
 * with WP_Query; orders REST does not know fall back to the date here.
 *
 * @param {Object} query         Query attribute.
 * @param {Object} restBases     REST bases keyed by taxonomy.
 * @param {number} currentPostId Post being edited.
 * @return {Object} Arguments of getEntityRecords().
 */
export function restQuery( query = {}, restBases = {}, currentPostId = 0 ) {
	const q = { ...DEFAULT_QUERY, ...query };
	const byMenuOrder = q.orderBy === 'menu_order' && q.postType === 'page';
	const args = {
		status: 'publish',
		per_page: clamp( q.perPage, 1, 24, 6 ),
		orderby:
			[ 'date', 'modified', 'title' ].includes( q.orderBy ) || byMenuOrder
				? q.orderBy
				: 'date',
		order: q.order === 'asc' ? 'asc' : 'desc',
	};
	Object.entries( q.terms ?? {} ).forEach( ( [ taxonomy, ids ] ) => {
		if ( restBases[ taxonomy ] && Array.isArray( ids ) && ids.length ) {
			args[ restBases[ taxonomy ] ] = ids;
		}
	} );
	if ( q.author > 0 ) {
		args.author = q.author;
	}
	const offset = clamp( q.offset, 0, 50, 0 );
	if ( offset > 0 ) {
		args.offset = offset;
	}
	if ( q.excludeCurrent && currentPostId ) {
		args.exclude = [ currentPostId ];
	}
	if ( q.postType === 'post' && q.sticky !== 'ignore' ) {
		args.sticky = q.sticky === 'only';
	}
	return args;
}

/**
 * Number of a new loop: one more than the largest queryId of the others.
 *
 * @param {Object[]} blocks   Block tree.
 * @param {string}   clientId The new loop.
 * @return {number} queryId.
 */
export function nextQueryId( blocks, clientId ) {
	const ids = [];
	const walk = ( items ) =>
		items.forEach( ( block ) => {
			if (
				block.name === 'webora/loop' &&
				block.clientId !== clientId &&
				Number.isFinite( block.attributes?.queryId )
			) {
				ids.push( block.attributes.queryId );
			}
			walk( block.innerBlocks ?? [] );
		} );
	walk( blocks );
	return ids.length ? Math.max( ...ids ) + 1 : 1;
}
