/**
 * Editor CSS that shows only the active panel. Panels are separate blocks,
 * so the tabs block hides them with a style rather than an attribute.
 *
 * @param {string}      clientId Tabs block.
 * @param {string|null} activeId Active tab.
 * @return {string} CSS.
 */
export function hiddenPanelsCss( clientId, activeId ) {
	return activeId
		? `.editor-styles-wrapper [id="block-${ clientId }"] > .wp-block-webora-tab:not([id="block-${ activeId }"]){display:none}`
		: '';
}
