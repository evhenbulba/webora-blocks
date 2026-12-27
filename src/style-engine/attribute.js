const isPlainObject = ( value ) =>
	!! value && typeof value === 'object' && ! Array.isArray( value );

function compact( value ) {
	if ( ! isPlainObject( value ) ) {
		return value === '' || value === null ? undefined : value;
	}
	const entries = Object.entries( value )
		.map( ( [ key, item ] ) => [ key, compact( item ) ] )
		.filter( ( [ , item ] ) => item !== undefined );
	return entries.length ? Object.fromEntries( entries ) : undefined;
}

function getGroup( wbStyle, state ) {
	return state === 'normal' ? wbStyle?.values : wbStyle?.states?.[ state ];
}

export function getValue( wbStyle, prop, device, state = 'normal' ) {
	return getGroup( wbStyle, state )?.[ prop ]?.[ device ];
}

export function getInheritedValue( wbStyle, prop, device, state, devices ) {
	let inherited;
	for ( const candidate of devices ) {
		if ( candidate === device ) {
			break;
		}
		const value = getValue( wbStyle, prop, candidate, state );
		if ( value !== undefined ) {
			inherited = value;
		}
	}
	return inherited;
}

export function getEffectiveValue( wbStyle, prop, device, devices ) {
	return (
		getValue( wbStyle, prop, device ) ??
		getInheritedValue( wbStyle, prop, device, 'normal', devices )
	);
}

/**
 * Returns a new wbStyle with one device value changed. Empty values remove
 * the entry and empty groups; unknown keys are preserved.
 *
 * @param {Object} wbStyle       Current attribute.
 * @param {Object} change        Change to apply.
 * @param {string} change.prop   Property name.
 * @param {string} change.device Device name.
 * @param {string} change.state  State name, "normal" by default.
 * @param {*}      change.value  New value; empty removes it.
 * @param {number} version       Schema version for new attributes.
 * @return {Object} Next attribute.
 */
export function setValue(
	wbStyle,
	{ prop, device, state = 'normal', value },
	version
) {
	const style = wbStyle ?? {};
	const isState = state !== 'normal';
	const propValues = { ...( getGroup( style, state )?.[ prop ] ?? {} ) };
	const nextValue = compact( value );
	if ( nextValue === undefined ) {
		delete propValues[ device ];
	} else {
		propValues[ device ] = nextValue;
	}

	const group = { ...( getGroup( style, state ) ?? {} ) };
	if ( Object.keys( propValues ).length ) {
		group[ prop ] = propValues;
	} else {
		delete group[ prop ];
	}

	const next = { ...style, version: style.version ?? version };
	if ( isState ) {
		const states = { ...( style.states ?? {} ) };
		if ( Object.keys( group ).length ) {
			states[ state ] = group;
		} else {
			delete states[ state ];
		}
		if ( Object.keys( states ).length ) {
			next.states = states;
		} else {
			delete next.states;
		}
	} else if ( Object.keys( group ).length ) {
		next.values = group;
	} else {
		delete next.values;
	}
	return next;
}

/**
 * Returns a new wbStyle with one part replaced. The part is stored without
 * a version of its own; an empty part is removed.
 *
 * @param {Object} wbStyle Current attribute.
 * @param {string} name    Part name.
 * @param {Object} next    Next part style (values and states).
 * @param {number} version Schema version for new attributes.
 * @return {Object} Next attribute.
 */
export function setPart( wbStyle, name, next, version ) {
	const style = wbStyle ?? {};
	const part = { ...( next ?? {} ) };
	delete part.version;
	const parts = { ...( style.parts ?? {} ) };
	if ( Object.keys( part ).length ) {
		parts[ name ] = part;
	} else {
		delete parts[ name ];
	}
	const result = { ...style, version: style.version ?? version };
	if ( Object.keys( parts ).length ) {
		result.parts = parts;
	} else {
		delete result.parts;
	}
	return result;
}
