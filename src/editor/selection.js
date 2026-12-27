/**
 * The direct child of a block that holds the selection, such as the tab of
 * a Tabs block or the slide of a Slider block.
 *
 * @param {string[]} chain    Client IDs from the root to the selected block.
 * @param {string}   clientId Parent block.
 * @return {string|null} Client ID of the child, or null.
 */
export function childOfSelection( chain, clientId ) {
	const index = chain.indexOf( clientId );
	return index < 0 ? null : ( chain[ index + 1 ] ?? null );
}
