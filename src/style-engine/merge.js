const isObject = ( value ) =>
	!! value && typeof value === 'object' && ! Array.isArray( value );
const has = ( object, key ) =>
	Object.prototype.hasOwnProperty.call( object, key );

// Sides inherit independently, so they merge by key; a border side also
// merges by part (width, style, color). Other values replace the preset value.
function mergeValue( definition, base, value ) {
	if ( ! definition?.sides || ! isObject( base ) || ! isObject( value ) ) {
		return value;
	}
	const result = { ...base };
	for ( const [ side, part ] of Object.entries( value ) ) {
		result[ side ] =
			definition.type === 'border' &&
			isObject( base[ side ] ) &&
			isObject( part )
				? { ...base[ side ], ...part }
				: part;
	}
	return result;
}

function mergeGroup( schema, base, over ) {
	const result = isObject( base ) ? { ...base } : {};
	if ( ! isObject( over ) ) {
		return result;
	}
	for ( const [ name, devices ] of Object.entries( over ) ) {
		if ( ! isObject( devices ) || ! isObject( result[ name ] ) ) {
			result[ name ] = devices;
			continue;
		}
		const merged = { ...result[ name ] };
		for ( const [ device, value ] of Object.entries( devices ) ) {
			merged[ device ] = has( merged, device )
				? mergeValue(
						schema.properties[ name ],
						merged[ device ],
						value
					)
				: value;
		}
		result[ name ] = merged;
	}
	return result;
}

/**
 * Mirrors Merger::merge() in PHP: the block's own values over a preset's.
 * Both styles must already be migrated.
 *
 * @param {Object} schema Style schema.
 * @param {Object} preset Preset style.
 * @param {Object} style  Block wbStyle.
 * @return {Object} Merged style.
 */
export function merge( schema, preset, style ) {
	if ( ! isObject( preset ) ) {
		return style;
	}
	const own = isObject( style ) ? style : {};
	const result = { ...preset, ...own };
	const values = mergeGroup( schema, preset.values, own.values );
	if ( Object.keys( values ).length ) {
		result.values = values;
	} else {
		delete result.values;
	}
	const presetStates = isObject( preset.states ) ? preset.states : {};
	const ownStates = isObject( own.states ) ? own.states : {};
	const states = {};
	for ( const state of new Set( [
		...Object.keys( presetStates ),
		...Object.keys( ownStates ),
	] ) ) {
		const group = mergeGroup(
			schema,
			presetStates[ state ],
			ownStates[ state ]
		);
		if ( Object.keys( group ).length ) {
			states[ state ] = group;
		}
	}
	if ( Object.keys( states ).length ) {
		result.states = states;
	} else {
		delete result.states;
	}

	// Parts merge by name the same way as the root.
	const presetParts = isObject( preset.parts ) ? preset.parts : {};
	const ownParts = isObject( own.parts ) ? own.parts : {};
	const parts = {};
	for ( const name of new Set( [
		...Object.keys( presetParts ),
		...Object.keys( ownParts ),
	] ) ) {
		const part = merge(
			schema,
			isObject( presetParts[ name ] ) ? presetParts[ name ] : {},
			isObject( ownParts[ name ] ) ? ownParts[ name ] : {}
		);
		if ( Object.keys( part ).length ) {
			parts[ name ] = part;
		}
	}
	if ( Object.keys( parts ).length ) {
		result.parts = parts;
	} else {
		delete result.parts;
	}
	return result;
}
