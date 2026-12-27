/**
 * Internal dependencies
 */
import { validate } from './validators';

const isObject = ( value ) =>
	!! value && typeof value === 'object' && ! Array.isArray( value );
const has = ( object, key ) =>
	Object.prototype.hasOwnProperty.call( object, key );

function sanitizeValue( prop, raw ) {
	if ( ! prop.sides ) {
		return validate( prop, raw );
	}
	if ( ! isObject( raw ) ) {
		return null;
	}
	const sides = {};
	for ( const side of Object.keys( prop.sides ) ) {
		if ( ! has( raw, side ) ) {
			continue;
		}
		const value = validate( prop, raw[ side ] );
		if ( value !== null ) {
			sides[ side ] = value;
		}
	}
	return Object.keys( sides ).length ? sides : null;
}

// Parts never use the entrance animation or the ::before overlay: both
// belong to the root, which alone gets their classes.
const rootOnly = ( prop ) =>
	prop.type === 'entrance' || prop.target === '::before';

function sanitizeGroup( schema, group, isState, inPart = false ) {
	if ( ! isObject( group ) ) {
		return {};
	}
	const result = {};
	for ( const [ name, prop ] of Object.entries( schema.properties ) ) {
		if (
			! isObject( group[ name ] ) ||
			( isState && ! prop.states ) ||
			( inPart && rootOnly( prop ) )
		) {
			continue;
		}
		for ( const device of schema.devices ) {
			if ( ! has( group[ name ], device ) ) {
				continue;
			}
			const value = sanitizeValue( prop, group[ name ][ device ] );
			if ( value !== null ) {
				result[ name ] = { ...result[ name ], [ device ]: value };
			}
		}
	}
	return result;
}

function sanitizeRoot( schema, style, states, inPart ) {
	const result = {};
	const values = sanitizeGroup( schema, style.values, false, inPart );
	if ( Object.keys( values ).length ) {
		result.values = values;
	}
	for ( const state of states ) {
		const group = sanitizeGroup(
			schema,
			isObject( style.states ) ? style.states[ state ] : null,
			true,
			inPart
		);
		if ( Object.keys( group ).length ) {
			result.states = { ...result.states, [ state ]: group };
		}
	}
	return result;
}

/**
 * Mirrors Sanitizer::sanitize() in PHP.
 *
 * @param {Object} schema Style schema.
 * @param {Object} style  Raw wbStyle attribute.
 * @param {Object} parts  Parts of the block, from normalizeParts().
 * @return {Object} Normalized values.
 */
export function sanitize( schema, style, parts = {} ) {
	if ( ! isObject( style ) ) {
		return {};
	}
	const result = sanitizeRoot(
		schema,
		style,
		Object.keys( schema.states ),
		false
	);
	for ( const [ name, part ] of Object.entries( parts ) ) {
		const raw = isObject( style.parts ) ? style.parts[ name ] : null;
		const group = isObject( raw )
			? sanitizeRoot( schema, raw, Object.keys( part.states ), true )
			: {};
		if ( Object.keys( group ).length ) {
			result.parts = { ...result.parts, [ name ]: group };
		}
	}
	return result;
}
