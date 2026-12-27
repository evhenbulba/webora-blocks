/**
 * Internal dependencies
 */
import {
	isAllowedUrl,
	normalizeUrl,
	toggleNoopener,
} from '../../../src/editor/url';

describe( 'isAllowedUrl', () => {
	it.each( [
		[ 'https://example.com', true ],
		[ 'http://example.com', true ],
		[ 'mailto:hi@example.com', true ],
		[ 'tel:+123', true ],
		[ '/contact', true ],
		[ '?page=2', true ],
		[ '#top', true ],
		[ '', true ],
		[ 'javascript:alert(1)', false ],
		[ 'JavaScript:alert(1)', false ],
		[ 'java\tscript:alert(1)', false ],
		[ 'data:text/html,hi', false ],
		[ 'page', false ],
		[ undefined, false ],
	] )( '%p → %p', ( url, expected ) => {
		expect( isAllowedUrl( url ) ).toBe( expected );
	} );
} );

describe( 'normalizeUrl', () => {
	it( 'adds http to bare domains and keeps other forms', () => {
		expect( normalizeUrl( ' example.com ' ) ).toBe( 'http://example.com' );
		expect( normalizeUrl( 'mailto:hi@example.com' ) ).toBe(
			'mailto:hi@example.com'
		);
		expect( normalizeUrl( '#top' ) ).toBe( '#top' );
		expect( normalizeUrl( 'javascript:alert(1)' ) ).toBe(
			'javascript:alert(1)'
		);
		expect( normalizeUrl( '' ) ).toBe( '' );
	} );
} );

describe( 'toggleNoopener', () => {
	it( 'adds and removes noopener without touching other values', () => {
		expect( toggleNoopener( undefined, true ) ).toBe( 'noopener' );
		expect( toggleNoopener( 'nofollow', true ) ).toBe(
			'nofollow noopener'
		);
		expect( toggleNoopener( 'nofollow noopener', false ) ).toBe(
			'nofollow'
		);
		expect( toggleNoopener( 'noopener', false ) ).toBeUndefined();
	} );
} );
