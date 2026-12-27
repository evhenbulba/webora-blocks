/**
 * Internal dependencies
 */
import baseStylesJson from '../../schema/base-styles.json';
import { compile, toCss } from './compile';
import { sanitize } from './sanitize';

const MODIFIER = /^(\.[a-z0-9-]+)*$/;

/**
 * Base styles of block variants: the PHP-filtered copy in the editor,
 * the repository JSON otherwise.
 *
 * @return {Object} Base styles keyed by block name.
 */
export function getBaseStyles() {
	if ( typeof window !== 'undefined' && window.weboraBlocksBaseStyles ) {
		return window.weboraBlocksBaseStyles;
	}
	return baseStylesJson;
}

/**
 * Mirrors Stylesheet::base_css() in PHP.
 *
 * @param {Object} schema     Style schema.
 * @param {Object} baseStyles Base styles keyed by block name.
 * @param {string} blockName  Block name.
 * @param {string} root       Root selector.
 * @param {string} scope      Optional ancestor selector with a trailing space,
 *                            used by the editor to outrank theme styles.
 * @return {string} CSS.
 */
export function compileBaseStyles(
	schema,
	baseStyles,
	blockName,
	root,
	scope = ''
) {
	const entries = Array.isArray( baseStyles?.[ blockName ] )
		? baseStyles[ blockName ]
		: [];
	return entries
		.filter(
			( entry ) =>
				entry &&
				typeof entry.modifier === 'string' &&
				MODIFIER.test( entry.modifier ) &&
				entry.style &&
				typeof entry.style === 'object'
		)
		.map( ( { modifier, style } ) =>
			toCss(
				compile(
					schema,
					sanitize( schema, style ),
					`:root ${ scope }:where(${ root }${ modifier })`
				)
			)
		)
		.join( '' );
}
