/**
 * External dependencies
 */
import '@testing-library/jest-dom';

/**
 * Internal dependencies
 */
import {
	findBlockElement,
	playEntrance,
} from '../../../src/controls/animation-panel';

describe( 'animation preview', () => {
	beforeEach( () => jest.useFakeTimers() );
	afterEach( () => jest.useRealTimers() );

	it( 'finds a block in the page or in the editor iframe', () => {
		document.body.innerHTML = '<div id="block-a"></div><iframe></iframe>';
		expect( findBlockElement( 'a' ) ).toBe(
			document.getElementById( 'block-a' )
		);
		const frame = document.querySelector( 'iframe' );
		frame.contentDocument.body.innerHTML = '<div id="block-b"></div>';
		expect( findBlockElement( 'b' ) ).toBe(
			frame.contentDocument.getElementById( 'block-b' )
		);
		expect( findBlockElement( 'c' ) ).toBeNull();
	} );

	it( 'plays the animation and removes the classes afterwards', () => {
		document.body.innerHTML = '<div id="block-a"></div>';
		const element = document.getElementById( 'block-a' );
		playEntrance( element, { effect: 'fade', duration: 400, delay: 100 } );
		expect( element ).toHaveClass( 'wb-has-entrance', 'is-entered' );
		jest.advanceTimersByTime( 599 );
		expect( element ).toHaveClass( 'is-entered' );
		jest.advanceTimersByTime( 1 );
		expect( element ).not.toHaveClass( 'wb-has-entrance' );
		expect( element ).not.toHaveClass( 'is-entered' );
	} );
} );
