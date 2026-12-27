/**
 * Custom icons of the site, from `window.weboraBlocksCustomIcons` and
 * kept up to date after uploads and deletions in the icon picker.
 */
const editorData = () =>
	typeof window !== 'undefined' ? window.weboraBlocksCustomIcons : null;

// Read from the editor data on first use.
let icons = null;
const listeners = new Set();

export const CUSTOM_PREFIX = 'custom:';

/**
 * Whether the current user may upload, rename and delete custom icons.
 *
 * @return {boolean} True for users who manage the site design.
 */
export const canManageCustomIcons = () => Boolean( editorData()?.canManage );

/**
 * Custom icons in the order they were added.
 *
 * @return {Object[]} Icons { slug, label, viewBox, mode, stroke?, nodes }.
 */
export function getCustomIcons() {
	if ( icons === null ) {
		const data = editorData();
		icons = Array.isArray( data?.icons ) ? data.icons : [];
	}
	return icons;
}

/**
 * Replaces the custom icons and notifies subscribers.
 *
 * @param {Object[]} next Icons.
 */
export function setCustomIcons( next ) {
	icons = next;
	listeners.forEach( ( listener ) => listener( next ) );
}

/**
 * Calls a listener whenever the custom icons change.
 *
 * @param {Function} listener Listener.
 * @return {Function} Unsubscribe.
 */
export function subscribeCustomIcons( listener ) {
	listeners.add( listener );
	return () => listeners.delete( listener );
}

/**
 * Custom icons keyed by their block name ("custom:<slug>"), in the shape of
 * the Lucide index: searchable by their name.
 *
 * @param {Object[]} list Icons.
 * @return {Object} Icons keyed by name.
 */
export const customIconMap = ( list ) =>
	Object.fromEntries(
		list.map( ( icon ) => [
			CUSTOM_PREFIX + icon.slug,
			{ ...icon, custom: true, tags: [ icon.label ] },
		] )
	);
