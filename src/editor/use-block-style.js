/**
 * WordPress dependencies
 */
import { useMemo } from '@wordpress/element';

/**
 * Internal dependencies
 */
import {
	compile,
	getSchema,
	hasOverlay,
	migrate,
	sanitize,
	toCss,
} from '../style-engine';
import { MIGRATIONS } from '../style-engine/migrations';

const NO_PARTS = {};

/**
 * Compiles a block's wbStyle for the editor preview. In the editor iframe the
 * theme's global styles are printed in <body>, after our <style> in <head>, so
 * the selector is scoped to `.editor-styles-wrapper` (the iframe body) to beat
 * `:root :where(...)` theme rules just as the late front-end stylesheet does.
 *
 * @param {string} clientId Block client ID.
 * @param {Object} wbStyle  Raw attribute.
 * @param {Object} parts    Parts of the block, from normalizeParts().
 * @return {Object} { css, hasOverlay }.
 */
export function useBlockStyle( clientId, wbStyle, parts = NO_PARTS ) {
	return useMemo( () => {
		const schema = getSchema();
		const normalized = sanitize(
			schema,
			migrate( wbStyle ?? {}, schema.version, MIGRATIONS ),
			parts
		);
		return {
			css: toCss(
				compile(
					schema,
					normalized,
					`.editor-styles-wrapper [id="block-${ clientId }"]`,
					parts
				)
			),
			hasOverlay: hasOverlay( schema, normalized ),
		};
	}, [ clientId, wbStyle, parts ] );
}
