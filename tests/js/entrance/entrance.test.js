import '@testing-library/jest-dom';

/**
 * Internal dependencies
 */
import { initEntrance } from '../../../src/entrance/entrance';

function page() {
	document.documentElement.className = '';
	document.body.innerHTML =
		'<div class="wb-has-entrance" id="a"></div><div class="wb-has-entrance" id="b"></div><div id="c"></div>';
}

describe( 'initEntrance', () => {
	afterEach( () => {
		delete window.IntersectionObserver;
	} );

	it( 'marks blocks as entered once they scroll into view', () => {
		page();
		let callback;
		const observe = jest.fn();
		const unobserve = jest.fn();
		window.IntersectionObserver = jest.fn( ( handler, options ) => {
			callback = handler;
			expect( options ).toEqual( { rootMargin: '0px 0px -10% 0px' } );
			return { observe, unobserve };
		} );

		initEntrance();
		expect( document.documentElement ).toHaveClass( 'wb-enter-js' );
		expect( observe ).toHaveBeenCalledTimes( 2 );

		const a = document.getElementById( 'a' );
		const b = document.getElementById( 'b' );
		callback( [
			{ target: a, isIntersecting: true },
			{ target: b, isIntersecting: false },
		] );
		expect( a ).toHaveClass( 'is-entered' );
		expect( b ).not.toHaveClass( 'is-entered' );
		expect( unobserve ).toHaveBeenCalledWith( a );
	} );

	it( 'shows every block without IntersectionObserver', () => {
		page();
		expect( initEntrance() ).toBeNull();
		expect( document.getElementById( 'a' ) ).toHaveClass( 'is-entered' );
		expect( document.getElementById( 'c' ) ).not.toHaveClass(
			'is-entered'
		);
	} );
} );
