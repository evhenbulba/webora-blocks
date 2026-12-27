/**
 * WordPress dependencies
 */
import { useEffect, useMemo, useState } from '@wordpress/element';

/**
 * Internal dependencies
 */
import {
	customIconMap,
	getCustomIcons,
	subscribeCustomIcons,
} from './custom-icons';

let request = null;

/**
 * Loads icons/index.json once per editor session. A failed request is
 * forgotten so the next call tries again.
 *
 * @return {Promise<Object>} Icons keyed by name.
 */
export function loadIcons() {
	if ( ! request ) {
		const url =
			typeof window !== 'undefined' ? window.weboraBlocksIconsUrl : '';
		request = url
			? window
					.fetch( url )
					.then( ( response ) => {
						if ( ! response.ok ) {
							throw new Error(
								`Icons: HTTP ${ response.status }`
							);
						}
						return response.json();
					} )
					.catch( ( error ) => {
						request = null;
						throw error;
					} )
			: Promise.resolve( {} );
	}
	return request;
}

/**
 * Icons for rendering, Lucide and custom ("custom:<slug>"): null while the
 * Lucide icons load, only custom icons when loading failed.
 *
 * @return {Object|null} Icons keyed by name.
 */
export function useIcons() {
	const [ icons, setIcons ] = useState( null );
	const [ custom, setCustom ] = useState( getCustomIcons );
	useEffect( () => {
		let active = true;
		loadIcons()
			.then( ( data ) => active && setIcons( data ) )
			.catch( () => active && setIcons( {} ) );
		const unsubscribe = subscribeCustomIcons( setCustom );
		return () => {
			active = false;
			unsubscribe();
		};
	}, [] );
	return useMemo(
		() => ( icons ? { ...icons, ...customIconMap( custom ) } : null ),
		[ icons, custom ]
	);
}

/**
 * Searches icon names and tags.
 *
 * @param {Object} icons Icons keyed by name.
 * @param {string} query Search text.
 * @param {number} limit Maximum names returned.
 * @return {Object} { names, total }.
 */
export function searchIcons( icons, query, limit = 200 ) {
	const needle = query.trim().toLowerCase();
	const names = Object.keys( icons ).filter(
		( name ) =>
			! needle ||
			name.includes( needle ) ||
			( icons[ name ].tags ?? [] ).some( ( tag ) =>
				tag.toLowerCase().includes( needle )
			)
	);
	return { names: names.slice( 0, limit ), total: names.length };
}
