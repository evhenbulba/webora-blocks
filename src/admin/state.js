export const TYPES = [
	'colors',
	'gradients',
	'fontSizes',
	'spacing',
	'shadows',
];

const FONT_SLUGS = [ 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl' ];

export function emptyTokens() {
	return Object.fromEntries( TYPES.map( ( type ) => [ type, [] ] ) );
}

const complete = ( tokens ) => ( { ...emptyTokens(), ...( tokens ?? {} ) } );

export function initialState( data ) {
	const tokens = complete( data?.tokens );
	return {
		tokens,
		saved: tokens,
		revision: data?.revision ?? 0,
		errors: {},
		status: 'idle',
		notice: null,
	};
}

export const LIMIT = 50;

// Server errors point at list positions; once a list changes they no longer
// match its tokens, so the errors of that type are dropped.
const withList = ( state, type, list ) => ( {
	...state,
	tokens: { ...state.tokens, [ type ]: list },
	errors: Object.fromEntries(
		Object.entries( state.errors ).filter(
			( [ key ] ) => key !== type && ! key.startsWith( `${ type }[` )
		)
	),
} );

export function reducer( state, action ) {
	const list = state.tokens[ action.tokenType ] ?? [];
	switch ( action.type ) {
		case 'add':
			return withList( state, action.tokenType, [
				...list,
				action.token,
			] );
		case 'update':
			return withList(
				state,
				action.tokenType,
				list.map( ( token, index ) =>
					index === action.index ? action.token : token
				)
			);
		case 'remove':
			return withList(
				state,
				action.tokenType,
				list.filter( ( token, index ) => index !== action.index )
			);
		case 'move': {
			const to = action.index + action.offset;
			if ( to < 0 || to >= list.length ) {
				return state;
			}
			const next = [ ...list ];
			[ next[ action.index ], next[ to ] ] = [
				next[ to ],
				next[ action.index ],
			];
			return withList( state, action.tokenType, next );
		}
		case 'replace':
			return withList( state, action.tokenType, action.tokens );
		case 'saving':
			return { ...state, status: 'saving', notice: null };
		case 'saved': {
			const tokens = complete( action.tokens );
			return {
				...state,
				tokens,
				saved: tokens,
				revision: action.revision,
				errors: {},
				status: 'idle',
				notice: { status: 'success', message: action.message },
			};
		}
		case 'failed':
			return {
				...state,
				status: action.conflict ? 'conflict' : 'idle',
				errors: action.errors ?? {},
				notice: { status: 'error', message: action.message },
			};
		case 'dismiss':
			return { ...state, notice: null };
	}
	return state;
}

export function isDirty( state ) {
	return JSON.stringify( state.tokens ) !== JSON.stringify( state.saved );
}

export function errorsFor( errors, type, index ) {
	const prefix = `${ type }[${ index }]`;
	return Object.entries( errors ?? {} )
		.filter(
			( [ key ] ) => key === prefix || key.startsWith( `${ prefix }.` )
		)
		.map( ( [ , message ] ) => message );
}

export function slugify( name ) {
	return String( name ?? '' )
		.toLowerCase()
		.replace( /ß/g, 'ss' )
		.normalize( 'NFKD' )
		.replace( /[̀-ͯ]/g, '' )
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' )
		.slice( 0, 40 );
}

export function uniqueSlug( slug, taken ) {
	const base = slug || 'token';
	let candidate = base;
	let counter = 2;
	while ( taken.includes( candidate ) ) {
		candidate = `${ base }-${ counter++ }`;
	}
	return candidate;
}

/**
 * Builds a modular scale around the base value (third step = base).
 *
 * @param {string} type           'spacing' or 'fontSizes'.
 * @param {Object} settings       Scale settings.
 * @param {string} settings.base  Base size, e.g. "1rem".
 * @param {number} settings.ratio Ratio between steps (1–3).
 * @param {number} settings.steps Number of steps (5–7).
 * @return {Array|null} Tokens, or null for invalid settings.
 */
export function generateScale( type, { base, ratio, steps } ) {
	const match = String( base ?? '' )
		.trim()
		.match( /^(\d*\.?\d+)(px|rem|em)$/ );
	const factor = Number( ratio );
	const count = Number( steps );
	if (
		! match ||
		! ( factor > 1 && factor <= 3 ) ||
		! Number.isInteger( count ) ||
		count < 5 ||
		count > 7
	) {
		return null;
	}
	const value = Number( match[ 1 ] );
	return Array.from( { length: count }, ( item, index ) => {
		const size =
			Math.round( value * factor ** ( index - 2 ) * 1000 ) / 1000;
		const slug =
			type === 'fontSizes'
				? FONT_SLUGS[ index ]
				: String( ( index + 1 ) * 10 );
		return {
			slug,
			name: slug.toUpperCase(),
			size: `${ size }${ match[ 2 ] }`,
		};
	} );
}

/**
 * Text form of a token value, as shown in token lists.
 *
 * @param {string} type  Token type.
 * @param {Object} token Token.
 * @return {string} Value.
 */
export function tokenValue( type, token ) {
	switch ( type ) {
		case 'colors':
			return token.color;
		case 'gradients':
			return token.gradient;
		case 'shadows':
			return [
				token.shadow?.x,
				token.shadow?.y,
				token.shadow?.blur,
				token.shadow?.spread,
				token.shadow?.color,
			].join( ' ' );
	}
	return token.fluid
		? `${ token.fluid.min } → ${ token.fluid.max }`
		: token.size;
}
