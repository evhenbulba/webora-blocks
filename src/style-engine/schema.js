/**
 * Internal dependencies
 */
import baseSchema from '../../schema/style-schema.json';

/**
 * Returns the style schema. In the editor PHP prints the filtered schema to
 * `window.weboraBlocksStyleSchema`, so extensions registered in PHP apply here too.
 *
 * @return {Object} Style schema.
 */
export function getSchema() {
	if ( typeof window !== 'undefined' && window.weboraBlocksStyleSchema ) {
		return window.weboraBlocksStyleSchema;
	}
	return baseSchema;
}
