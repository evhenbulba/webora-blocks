const NAME = /^[a-z][a-z0-9-]*$/;
const SELECTOR = /^[ a-z0-9_>.:()\[\]="-]+$/;

const isObject = ( value ) =>
	!! value && typeof value === 'object' && ! Array.isArray( value );
const isSelector = ( value ) =>
	typeof value === 'string' && value.trim() !== '' && SELECTOR.test( value );

/**
 * Mirrors Parts::normalize() in PHP: valid parts with their selector and
 * state selectors; labels and panels are left to the inspector.
 *
 * @param {Object} parts Raw supports.webora.parts.
 * @return {Object} Parts keyed by name.
 */
export function normalizeParts( parts ) {
	const result = {};
	for ( const [ name, part ] of Object.entries(
		isObject( parts ) ? parts : {}
	) ) {
		if (
			! NAME.test( name ) ||
			! isObject( part ) ||
			! isSelector( part.selector )
		) {
			continue;
		}
		const states = {};
		for ( const [ state, selector ] of Object.entries(
			isObject( part.states ) ? part.states : {}
		) ) {
			if ( NAME.test( state ) && isSelector( selector ) ) {
				states[ state ] = selector;
			}
		}
		result[ name ] = { selector: part.selector, states };
	}
	return result;
}
