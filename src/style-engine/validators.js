// Mirrors includes/StyleEngine/Validator.php; both run against tests/fixtures/style.

const UNITS = 'px|em|rem|%|vw|vh|svh|dvh';
const LENGTH = new RegExp( `^(-?)(\\d*\\.?\\d+)(${ UNITS })$` );
const FORBIDDEN = /[;{}<>\\]|\/\*|javascript:|expression\(|url\(/i;
const BORDER_STYLES = [ 'none', 'solid', 'dashed', 'dotted', 'double' ];
const FILTERS = {
	blur: [ 0, 50, 'px' ],
	brightness: [ 0, 200, '%' ],
	contrast: [ 0, 200, '%' ],
	grayscale: [ 0, 100, '%' ],
	saturate: [ 0, 200, '%' ],
};
const TRANSITIONS = [
	'color',
	'background-color',
	'border-color',
	'box-shadow',
	'transform',
	'filter',
	'opacity',
];
const ENTRANCE_EFFECTS = [
	'none',
	'fade',
	'fade-up',
	'fade-down',
	'fade-left',
	'fade-right',
	'zoom-in',
	'zoom-out',
];
const ENTRANCE_EASINGS = [ 'ease', 'ease-out', 'ease-in-out', 'linear' ];
const isPlainObject = ( value ) =>
	!! value && typeof value === 'object' && ! Array.isArray( value );

function clean( value, max = 200 ) {
	if ( typeof value === 'number' && Number.isFinite( value ) ) {
		value = String( value );
	}
	if ( typeof value !== 'string' ) {
		return null;
	}
	value = value.trim();
	if ( value === '' || value.length > max || FORBIDDEN.test( value ) ) {
		return null;
	}
	return value;
}

export function preset( value, types ) {
	value = clean( value );
	const match = value?.match( /^var:preset\|([a-z0-9-]+)\|([a-z0-9-]+)$/ );
	if ( ! match || ! types.includes( match[ 1 ] ) ) {
		return null;
	}
	return `var(--wp--preset--${ match[ 1 ] }--${ match[ 2 ] })`;
}

export function length( value, prop = {} ) {
	value = clean( value );
	if ( value === null ) {
		return null;
	}
	if ( prop.tokens?.length && value.startsWith( 'var:' ) ) {
		return preset( value, prop.tokens );
	}
	const lower = value.toLowerCase();
	if ( ( prop.keywords ?? [] ).includes( lower ) ) {
		return lower;
	}
	if ( lower === '0' ) {
		return '0';
	}
	const match = lower.match( LENGTH );
	if ( ! match ) {
		return null;
	}
	if ( match[ 1 ] === '-' && ! prop.negative ) {
		return null;
	}
	if ( parseFloat( match[ 2 ] ) > 10000 ) {
		return null;
	}
	return lower;
}

export function color( value, allowTokens = true ) {
	value = clean( value );
	if ( value === null ) {
		return null;
	}
	if ( allowTokens && value.startsWith( 'var:' ) ) {
		return preset( value, [ 'color' ] );
	}
	const lower = value.toLowerCase();
	if ( [ 'transparent', 'currentcolor' ].includes( lower ) ) {
		return lower;
	}
	if ( /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test( lower ) ) {
		return lower;
	}
	if ( /^(rgba?|hsla?)\((?:[\d.%\s,\/+-]|deg)+\)$/.test( lower ) ) {
		return lower;
	}
	return null;
}

export function enumValue( value, allowed ) {
	return typeof value === 'string' && allowed.includes( value )
		? value
		: null;
}

export function number( value, prop ) {
	if ( typeof value === 'string' && /^-?\d*\.?\d+$/.test( value.trim() ) ) {
		value = Number( value.trim() );
	}
	if ( typeof value !== 'number' || ! Number.isFinite( value ) ) {
		return null;
	}
	if ( prop.integer && ! Number.isInteger( value ) ) {
		return null;
	}
	if ( value < prop.min || value > prop.max ) {
		return null;
	}
	return String( Math.round( value * 1000 ) / 1000 );
}

export function span( value ) {
	if ( value === 'auto' ) {
		return 'auto';
	}
	if ( value === 'full' ) {
		return '1 / -1';
	}
	if ( typeof value === 'string' && /^\d+$/.test( value ) ) {
		value = Number( value );
	}
	if ( Number.isInteger( value ) && value >= 1 && value <= 12 ) {
		return `span ${ value }`;
	}
	return null;
}

function trackSize( token = '' ) {
	if ( [ 'auto', 'min-content', 'max-content' ].includes( token ) ) {
		return token;
	}
	if ( /^\d*\.?\d+fr$/.test( token ) ) {
		return token;
	}
	return length( token );
}

function track( state, allowRepeat ) {
	const { tokens } = state;
	const token = tokens[ state.pos++ ];
	if ( token === 'repeat(' && allowRepeat ) {
		const count = tokens[ state.pos++ ] ?? '';
		const valid =
			[ 'auto-fill', 'auto-fit' ].includes( count ) ||
			( /^\d+$/.test( count ) &&
				Number( count ) >= 1 &&
				Number( count ) <= 24 );
		if ( ! valid || tokens[ state.pos++ ] !== ',' ) {
			return null;
		}
		const inner = trackList( state, false );
		if ( ! inner || tokens[ state.pos++ ] !== ')' ) {
			return null;
		}
		return `repeat(${ count }, ${ inner.join( ' ' ) })`;
	}
	if ( token === 'minmax(' ) {
		const min = trackSize( tokens[ state.pos++ ] );
		if ( min === null || tokens[ state.pos++ ] !== ',' ) {
			return null;
		}
		const max = trackSize( tokens[ state.pos++ ] );
		if ( max === null || tokens[ state.pos++ ] !== ')' ) {
			return null;
		}
		return `minmax(${ min }, ${ max })`;
	}
	return trackSize( token );
}

function trackList( state, allowRepeat ) {
	const tracks = [];
	while (
		state.pos < state.tokens.length &&
		state.tokens[ state.pos ] !== ')'
	) {
		const result = track( state, allowRepeat );
		if ( result === null ) {
			return null;
		}
		tracks.push( result );
	}
	return tracks.length ? tracks : null;
}

export function gridTracks( value ) {
	value = clean( value );
	if ( value === null ) {
		return null;
	}
	const tokens =
		value.toLowerCase().match( /[a-z-]+\(|[(),]|[^\s(),]+/g ) ?? [];
	const state = { tokens, pos: 0 };
	const tracks = trackList( state, true );
	if ( ! tracks || state.pos !== tokens.length || tracks.length > 12 ) {
		return null;
	}
	return tracks.join( ' ' );
}

function splitArgs( inner ) {
	const args = [];
	let depth = 0;
	let current = '';
	for ( const char of inner ) {
		if ( char === '(' ) {
			depth++;
		} else if ( char === ')' ) {
			depth--;
			if ( depth < 0 ) {
				return null;
			}
		} else if ( char === ',' && depth === 0 ) {
			args.push( current.trim() );
			current = '';
			continue;
		}
		current += char;
	}
	if ( depth !== 0 ) {
		return null;
	}
	args.push( current.trim() );
	return args.includes( '' ) ? null : args;
}

export function gradient( value ) {
	value = clean( value, 500 );
	if ( value === null ) {
		return null;
	}
	if ( value.startsWith( 'var:' ) ) {
		return preset( value, [ 'gradient' ] );
	}
	const lower = value.toLowerCase().replace( /\s+/g, ' ' );
	const match = lower.match( /^(linear|radial)-gradient\((.+)\)$/ );
	if ( ! match ) {
		return null;
	}
	const args = splitArgs( match[ 2 ] );
	if ( ! args ) {
		return null;
	}
	const parts = [];
	const direction =
		match[ 1 ] === 'linear'
			? /^(-?\d*\.?\d+deg|to (top|bottom|left|right)( (top|bottom|left|right))?)$/
			: /^(circle|ellipse)( at center)?$/;
	if ( direction.test( args[ 0 ] ) ) {
		parts.push( args.shift() );
	}
	if ( args.length < 2 ) {
		return null;
	}
	for ( let stop of args ) {
		let position = '';
		const stopMatch = stop.match( /^(.*\S) (\d*\.?\d+%)$/ );
		if ( stopMatch ) {
			stop = stopMatch[ 1 ];
			position = ` ${ stopMatch[ 2 ] }`;
		}
		const stopColor = color( stop, false );
		if ( stopColor === null ) {
			return null;
		}
		parts.push( stopColor + position );
	}
	return `${ match[ 1 ] }-gradient(${ parts.join( ', ' ) })`;
}

export function image( value ) {
	if (
		! value ||
		typeof value !== 'object' ||
		typeof value.url !== 'string'
	) {
		return null;
	}
	const url = value.url.trim();
	if (
		url.length > 2000 ||
		! /^https?:\/\/[^\s"'()\\<>;{}]+$/i.test( url )
	) {
		return null;
	}
	return `url("${ url }")`;
}

export function border( value ) {
	if ( ! value || typeof value !== 'object' || Array.isArray( value ) ) {
		return null;
	}
	const parts = {};
	const width = value.width !== undefined ? length( value.width ) : null;
	const style =
		value.style !== undefined
			? enumValue( value.style, BORDER_STYLES )
			: null;
	const borderColor = value.color !== undefined ? color( value.color ) : null;
	if ( width !== null ) {
		parts.width = width;
	}
	if ( style !== null ) {
		parts.style = style;
	}
	if ( borderColor !== null ) {
		parts.color = borderColor;
	}
	return Object.keys( parts ).length ? parts : null;
}

export function transform( value ) {
	if ( ! isPlainObject( value ) ) {
		return null;
	}
	const negative = { negative: true };
	const x =
		value.translateX !== undefined
			? length( value.translateX, negative )
			: null;
	const y =
		value.translateY !== undefined
			? length( value.translateY, negative )
			: null;
	const rotate =
		value.rotate !== undefined
			? number( value.rotate, { min: -360, max: 360 } )
			: null;
	const scale =
		value.scale !== undefined
			? number( value.scale, { min: 0, max: 3 } )
			: null;
	const parts = [];
	if ( x !== null || y !== null ) {
		parts.push( `translate(${ x ?? '0' }, ${ y ?? '0' })` );
	}
	if ( rotate !== null ) {
		parts.push( `rotate(${ rotate }deg)` );
	}
	if ( scale !== null ) {
		parts.push( `scale(${ scale })` );
	}
	return parts.length ? parts.join( ' ' ) : null;
}

export function filter( value ) {
	if ( ! isPlainObject( value ) ) {
		return null;
	}
	const parts = [];
	for ( const [ name, [ min, max, unit ] ] of Object.entries( FILTERS ) ) {
		if ( value[ name ] === undefined ) {
			continue;
		}
		const amount = number( value[ name ], { min, max } );
		if ( amount !== null ) {
			parts.push( `${ name }(${ amount }${ unit })` );
		}
	}
	return parts.length ? parts.join( ' ' ) : null;
}

export function transition( value ) {
	const ms = number( value, { min: 0, max: 3000, integer: true } );
	if ( ms === null ) {
		return null;
	}
	return TRANSITIONS.map( ( property ) => `${ property } ${ ms }ms` ).join(
		', '
	);
}

export function shadow( value ) {
	if ( ! isPlainObject( value ) || value.color === undefined ) {
		return null;
	}
	if ( value.inset !== undefined && typeof value.inset !== 'boolean' ) {
		return null;
	}
	const negative = { negative: true };
	const parts = [
		value.x !== undefined ? length( value.x, negative ) : '0',
		value.y !== undefined ? length( value.y, negative ) : '0',
		value.blur !== undefined ? length( value.blur ) : '0',
		value.spread !== undefined ? length( value.spread, negative ) : '0',
		color( value.color, false ),
	];
	if ( parts.includes( null ) ) {
		return null;
	}
	return ( value.inset ? 'inset ' : '' ) + parts.join( ' ' );
}

/**
 * Mirrors Validator::entrance() in PHP: the custom properties of an entrance
 * animation, or null when any field is invalid.
 *
 * @param {Object} value Raw value.
 * @return {Object|null} Declarations.
 */
export function entrance( value ) {
	if ( ! isPlainObject( value ) || value.effect === undefined ) {
		return null;
	}
	const effect = enumValue( value.effect, ENTRANCE_EFFECTS );
	const duration = number( value.duration ?? 600, {
		min: 100,
		max: 3000,
		integer: true,
	} );
	const delay = number( value.delay ?? 0, {
		min: 0,
		max: 3000,
		integer: true,
	} );
	const easing = enumValue( value.easing ?? 'ease-out', ENTRANCE_EASINGS );
	let distance = length( value.distance ?? '32px' );
	if ( distance !== null && distance !== '0' ) {
		const match = distance.match( /^(\d*\.?\d+)px$/ );
		if ( ! match || parseFloat( match[ 1 ] ) > 200 ) {
			distance = null;
		}
	}
	if ( [ effect, duration, delay, easing, distance ].includes( null ) ) {
		return null;
	}
	return {
		'--wb-enter-name': effect === 'none' ? 'none' : `wb-enter-${ effect }`,
		'--wb-enter-hide': effect === 'none' ? '0' : '1',
		'--wb-enter-duration': `${ duration }ms`,
		'--wb-enter-delay': `${ delay }ms`,
		'--wb-enter-easing': easing,
		'--wb-enter-distance': distance,
	};
}

export function ratio( value ) {
	value = clean( value );
	if ( value === null ) {
		return null;
	}
	if ( value.toLowerCase() === 'auto' ) {
		return 'auto';
	}
	const match = value.match( /^(\d+)\s*\/\s*(\d+)$/ );
	if ( ! match || Number( match[ 1 ] ) === 0 || Number( match[ 2 ] ) === 0 ) {
		return null;
	}
	return `${ Number( match[ 1 ] ) }/${ Number( match[ 2 ] ) }`;
}

export function validate( prop, value ) {
	switch ( prop.type ) {
		case 'length':
			return length( value, prop );
		case 'color':
			return color( value );
		case 'enum':
			return enumValue( value, prop.values );
		case 'number':
			return number( value, prop );
		case 'span':
			return span( value );
		case 'gridTracks':
			return gridTracks( value );
		case 'gradient':
			return gradient( value );
		case 'image':
			return image( value );
		case 'border':
			return border( value );
		case 'entrance':
			return entrance( value );
		case 'transform':
			return transform( value );
		case 'filter':
			return filter( value );
		case 'transition':
			return transition( value );
		case 'ratio':
			return ratio( value );
		case 'preset':
			return preset( value, [ prop.preset ] );
	}
	return null;
}
