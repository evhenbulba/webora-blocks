/**
 * WordPress dependencies
 */
import { getBlockType } from '@wordpress/blocks';

const NONE = {};

/**
 * Parts a block declares in block.json (supports.webora.parts), with the
 * labels and panels the inspector needs.
 *
 * @param {string} name Block name.
 * @return {Object} Raw part declarations.
 */
export function useBlockParts( name ) {
	return getBlockType( name )?.supports?.webora?.parts ?? NONE;
}
