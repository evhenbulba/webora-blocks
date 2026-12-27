/**
 * WordPress dependencies
 */
import { prependHTTP } from '@wordpress/url';

// Mirrors Renderer::PROTOCOLS in PHP.
const ALLOWED_PROTOCOLS = [ 'http', 'https', 'mailto', 'tel' ];

/**
 * Whether a link may be saved: allowed protocols, root-relative paths,
 * queries and anchors. An empty value means "no link" and is allowed.
 *
 * @param {string} url Link.
 * @return {boolean} True when allowed.
 */
export function isAllowedUrl( url ) {
	if ( typeof url !== 'string' ) {
		return false;
	}
	const value = url.trim();
	if ( value === '' || /^[/?#]/.test( value ) ) {
		return true;
	}
	const match = value.match( /^([a-z][a-z0-9+.-]*):/i );
	return !! match && ALLOWED_PROTOCOLS.includes( match[ 1 ].toLowerCase() );
}

/**
 * Trims a typed link and adds http:// to bare domains.
 *
 * @param {string} input Typed link.
 * @return {string} Normalized link.
 */
export function normalizeUrl( input ) {
	const value = ( input ?? '' ).trim();
	return value ? prependHTTP( value ) : '';
}

/**
 * Adds or removes "noopener" in a rel value.
 *
 * @param {string}  rel     Current rel.
 * @param {boolean} enabled Whether noopener is required.
 * @return {string|undefined} New rel, undefined when empty.
 */
export function toggleNoopener( rel, enabled ) {
	const parts = ( rel ?? '' )
		.split( /\s+/ )
		.filter( ( part ) => part && part !== 'noopener' );
	if ( enabled ) {
		parts.push( 'noopener' );
	}
	return parts.length ? parts.join( ' ' ) : undefined;
}
