/**
 * WordPress dependencies
 */
import { useSelect } from '@wordpress/data';
import { useMemo } from '@wordpress/element';

/**
 * Internal dependencies
 */
import { getSchema, migrate } from '../style-engine';
import { MIGRATIONS } from '../style-engine/migrations';
import { store } from './store';

/**
 * The style preset linked to a block.
 *
 * @param {string} blockName Block name.
 * @param {string} id        Value of the wbPreset attribute.
 * @return {Object} { preset, style (migrated), missing }.
 */
export function usePreset( blockName, id ) {
	const record = useSelect(
		( select ) => ( id ? select( store ).getPreset( id ) : undefined ),
		[ id ]
	);
	const preset = record?.block === blockName ? record : null;
	const style = useMemo(
		() =>
			preset
				? migrate( preset.style ?? {}, getSchema().version, MIGRATIONS )
				: null,
		[ preset ]
	);
	return { preset, style, missing: !! id && ! preset };
}
