function effective( schema, values, name, device ) {
	let result = null;
	for ( const candidate of schema.devices ) {
		if ( values[ name ]?.[ candidate ] !== undefined ) {
			result = values[ name ][ candidate ];
		}
		if ( candidate === device ) {
			break;
		}
	}
	return result;
}

function isActive( schema, prop, device, base ) {
	return Object.entries( prop.when ?? {} ).every(
		( [ dependency, allowed ] ) =>
			allowed.includes( effective( schema, base, dependency, device ) )
	);
}

function expand( prop, value ) {
	if ( ! prop.sides ) {
		// Types such as entrance validate to a set of declarations.
		return typeof value === 'object' && value !== null
			? Object.entries( value )
			: [ [ prop.css, value ] ];
	}
	const pairs = [];
	for ( const [ side, property ] of Object.entries( prop.sides ) ) {
		if ( value[ side ] === undefined ) {
			continue;
		}
		if ( typeof value[ side ] === 'object' ) {
			for ( const [ part, partValue ] of Object.entries(
				value[ side ]
			) ) {
				pairs.push( [ `${ property }-${ part }`, partValue ] );
			}
		} else {
			pairs.push( [ property, value[ side ] ] );
		}
	}
	return pairs;
}

function declarations( schema, group, device, base ) {
	const byTarget = {};
	for ( const [ name, prop ] of Object.entries( schema.properties ) ) {
		if (
			group?.[ name ]?.[ device ] === undefined ||
			! isActive( schema, prop, device, base )
		) {
			continue;
		}
		const target = prop.target ?? '';
		if ( target && ! ( schema.targets ?? [] ).includes( target ) ) {
			continue;
		}
		byTarget[ target ] = byTarget[ target ] ?? {};
		for ( const [ property, value ] of expand(
			prop,
			group[ name ][ device ]
		) ) {
			byTarget[ target ][ property ] =
				byTarget[ target ][ property ] !== undefined
					? `${ byTarget[ target ][ property ] }, ${ value }`
					: value;
		}
	}
	return byTarget;
}

function addRules( rules, byTarget, selector, rulesGroup ) {
	for ( const [ target, decls ] of Object.entries( byTarget ) ) {
		rules.push( {
			selector: selector + target,
			declarations: decls,
			...( rulesGroup ? { rulesGroup } : {} ),
		} );
	}
}

function compileGroup( schema, rules, group, selector, states ) {
	const values = group.values ?? {};
	for ( const device of schema.devices ) {
		const breakpoint = schema.breakpoints[ device ];
		const rulesGroup = breakpoint
			? `@media (max-width: ${ breakpoint }px)`
			: '';
		addRules(
			rules,
			declarations( schema, values, device, values ),
			selector,
			rulesGroup
		);
		for ( const [ state, stateSelector ] of Object.entries( states ) ) {
			addRules(
				rules,
				declarations( schema, group.states?.[ state ], device, values ),
				stateSelector,
				rulesGroup
			);
		}
	}
}

const prefixed = ( selector, states ) =>
	Object.fromEntries(
		Object.entries( states ).map( ( [ state, suffix ] ) => [
			state,
			selector + suffix,
		] )
	);

/**
 * Mirrors Compiler::compile() in PHP: the root, then each part in
 * declaration order with its own selector and states.
 *
 * @param {Object} schema     Style schema.
 * @param {Object} normalized Output of sanitize().
 * @param {string} selector   Base selector.
 * @param {Object} parts      Parts of the block, from normalizeParts().
 * @return {Array} Rules.
 */
export function compile( schema, normalized, selector, parts = {} ) {
	const rules = [];
	compileGroup(
		schema,
		rules,
		normalized,
		selector,
		prefixed( selector, schema.states )
	);
	for ( const [ name, part ] of Object.entries( parts ) ) {
		const group = normalized.parts?.[ name ];
		if ( group ) {
			compileGroup(
				schema,
				rules,
				group,
				selector + part.selector,
				prefixed( selector, part.states )
			);
		}
	}
	return rules;
}

/**
 * Mirrors Compiler::to_css() in PHP.
 *
 * @param {Array} rules Rules from compile().
 * @return {string} CSS.
 */
export function toCss( rules ) {
	return rules
		.map( ( rule ) => {
			const body = Object.entries( rule.declarations )
				.map( ( [ property, value ] ) => `${ property }:${ value };` )
				.join( '' );
			const block = `${ rule.selector }{${ body }}`;
			return rule.rulesGroup ? `${ rule.rulesGroup }{${ block }}` : block;
		} )
		.join( '' );
}

/**
 * Whether normalized values use a property that targets the ::before overlay.
 *
 * @param {Object} schema     Style schema.
 * @param {Object} normalized Output of sanitize().
 * @return {boolean} True when an overlay is present.
 */
export function hasOverlay( schema, normalized ) {
	const groups = [
		normalized.values ?? {},
		...Object.values( normalized.states ?? {} ),
	];
	return groups.some( ( group ) =>
		Object.keys( group ).some(
			( name ) => schema.properties[ name ]?.target === '::before'
		)
	);
}
