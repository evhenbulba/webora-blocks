/**
 * Internal dependencies
 */
import { initEntrance } from '../../src/entrance/entrance';

function addCard( html ) {
	const card = document.createElement( 'div' );
	card.className = 'wb-loop__item';
	card.innerHTML = html;
	document.body.append( card );
	return card;
}

const added = ( card ) =>
	card.dispatchEvent(
		new CustomEvent( 'wb:content-added', {
			bubbles: true,
			detail: { root: card },
		} )
	);

const TABS =
	'<div class="wp-block-webora-tabs"><div class="wb-tabs__list" role="tablist">' +
	'<button role="tab" id="t-1" aria-controls="p-1" aria-selected="true">A</button>' +
	'</div><div id="p-1" role="tabpanel">A</div></div>';

const SLIDER =
	'<div class="wp-block-webora-slider"><div class="wb-slider__track">' +
	'<div class="wp-block-webora-slide">A</div></div></div>';

describe( 'wb:content-added', () => {
	afterEach( () => {
		delete window.IntersectionObserver;
		document.body.innerHTML = '';
	} );

	it( 'entrance observes added content', () => {
		document.body.innerHTML = '<p class="wb-has-entrance" id="old"></p>';
		const observe = jest.fn();
		window.IntersectionObserver = jest.fn( () => ( {
			observe,
			unobserve: jest.fn(),
		} ) );
		initEntrance();
		observe.mockClear();

		const card = addCard( '<p class="wb-has-entrance" id="new"></p>' );
		initEntrance( document, window, card );
		expect( observe ).toHaveBeenCalledTimes( 1 );
		expect( observe ).toHaveBeenCalledWith(
			document.getElementById( 'new' )
		);
	} );

	it( 'entrance index listens for added content', () => {
		const observe = jest.fn();
		window.IntersectionObserver = jest.fn( () => ( {
			observe,
			unobserve: jest.fn(),
		} ) );
		jest.isolateModules( () => require( '../../src/entrance/index' ) );
		observe.mockClear();

		added( addCard( '<p class="wb-has-entrance" id="new"></p>' ) );
		expect( observe ).toHaveBeenCalledWith(
			document.getElementById( 'new' )
		);
	} );

	it( 'tabs init added content', () => {
		document.body.innerHTML = TABS;
		jest.isolateModules( () => require( '../../src/blocks/tabs/view' ) );
		const old = document.querySelector( '.wb-tabs__list' );
		expect( old.dataset.wbTabs ).toBe( 'ready' );

		const card = addCard( TABS.replace( /"([tp])-1"/g, '"$1-2"' ) );
		added( card );
		expect( card.querySelector( '.wb-tabs__list' ).dataset.wbTabs ).toBe(
			'ready'
		);
	} );

	it( 'sliders init added content', () => {
		window.matchMedia = jest.fn( () => ( { matches: false } ) );
		jest.isolateModules( () => require( '../../src/blocks/slider/view' ) );
		const card = addCard( SLIDER );
		expect(
			card.querySelector( '.wp-block-webora-slider' ).dataset.wbSlider
		).toBeUndefined();
		added( card );
		expect(
			card.querySelector( '.wp-block-webora-slider' ).dataset.wbSlider
		).toBe( 'ready' );
	} );
} );
