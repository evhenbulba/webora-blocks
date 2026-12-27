/**
 * Internal dependencies
 */
import { initTabs } from '../../../src/blocks/tabs/tabs';

const markup = ( mode = 'mobile' ) => `
<div class="wp-block-webora-tabs wb-tabs--accordion-${ mode }">
	<div class="wb-tabs__list" role="tablist">${ [ 1, 2, 3 ]
		.map(
			( n ) =>
				`<button type="button" role="tab" class="wb-tabs__tab" id="a-tab-${ n }" aria-controls="a-panel-${ n }" aria-selected="${
					n === 1
				}"${ n > 1 ? ' tabindex="-1"' : '' }>T${ n }</button>`
		)
		.join( '' ) }</div>
	${ [ 1, 2, 3 ]
		.map(
			( n ) =>
				`<button type="button" class="wb-tabs__toggle" id="a-toggle-${ n }" aria-controls="a-panel-${ n }" aria-expanded="${
					n === 1
				}"><span>T${ n }</span></button>` +
				`<div class="wp-block-webora-tab" id="a-panel-${ n }" role="tabpanel" aria-labelledby="a-tab-${ n }" tabindex="0"${
					n > 1 ? ' hidden="until-found"' : ''
				}>P${ n }</div>`
		)
		.join( '' ) }
</div>`;

const tab = ( n ) => document.getElementById( `a-tab-${ n }` );
const toggle = ( n ) => document.getElementById( `a-toggle-${ n }` );
const panel = ( n ) => document.getElementById( `a-panel-${ n }` );
const open = () =>
	[ 1, 2, 3 ].filter( ( n ) => ! panel( n ).hasAttribute( 'hidden' ) );

/**
 * A media query list the test can flip.
 *
 * @param {boolean} matches Initial state.
 * @return {Object} Query list with change().
 */
function mockMedia( matches ) {
	const listeners = [];
	const media = {
		matches,
		addEventListener: ( type, listener ) => listeners.push( listener ),
		change( value ) {
			media.matches = value;
			listeners.forEach( ( listener ) => listener( { matches: value } ) );
		},
	};
	window.matchMedia = jest.fn( () => media );
	return media;
}

describe( 'tabs as an accordion', () => {
	beforeEach( () => {
		window.HTMLElement.prototype.scrollIntoView = jest.fn();
	} );
	afterEach( () => {
		delete window.matchMedia;
	} );

	it( 'uses the query of its breakpoint', () => {
		mockMedia( false );
		document.body.innerHTML = markup( 'tablet' );
		initTabs();
		expect( window.matchMedia ).toHaveBeenCalledWith(
			'(max-width: 1024px)'
		);
		document.body.innerHTML = markup( 'mobile' );
		initTabs();
		expect( window.matchMedia ).toHaveBeenLastCalledWith(
			'(max-width: 767px)'
		);
	} );

	it( 'uses the query from data-wb-media', () => {
		mockMedia( false );
		document.body.innerHTML = markup().replace(
			'wb-tabs--accordion-mobile"',
			'wb-tabs--accordion-mobile" data-wb-media="(max-width: 600px)"'
		);
		initTabs();
		expect( window.matchMedia ).toHaveBeenCalledWith(
			'(max-width: 600px)'
		);
	} );

	it( 'gives panels region roles named by their headers', () => {
		mockMedia( true );
		document.body.innerHTML = markup();
		initTabs();
		expect( panel( 2 ).getAttribute( 'role' ) ).toBe( 'region' );
		expect( panel( 2 ).getAttribute( 'aria-labelledby' ) ).toBe(
			'a-toggle-2'
		);
		expect( tab( 1 ).tabIndex ).toBe( -1 );
		expect( open() ).toEqual( [ 1 ] );
	} );

	it( 'opens one panel and closes it again', () => {
		mockMedia( true );
		document.body.innerHTML = markup();
		initTabs();
		toggle( 2 ).click();
		expect( open() ).toEqual( [ 2 ] );
		expect( toggle( 2 ).getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		expect( toggle( 1 ).getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		expect( panel( 1 ).getAttribute( 'hidden' ) ).toBe( 'until-found' );

		toggle( 2 ).click();
		expect( open() ).toEqual( [] );
		expect( toggle( 2 ).getAttribute( 'aria-expanded' ) ).toBe( 'false' );
	} );

	it( 'restores tab roles and selects the first tab when all are closed', () => {
		const media = mockMedia( true );
		document.body.innerHTML = markup();
		initTabs();
		toggle( 1 ).click();
		expect( open() ).toEqual( [] );

		media.change( false );
		expect( panel( 2 ).getAttribute( 'role' ) ).toBe( 'tabpanel' );
		expect( panel( 2 ).getAttribute( 'aria-labelledby' ) ).toBe(
			'a-tab-2'
		);
		expect( open() ).toEqual( [ 1 ] );
		expect( tab( 1 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		expect( tab( 1 ).tabIndex ).toBe( 0 );
	} );

	it( 'keeps the selection when switching modes', () => {
		const media = mockMedia( false );
		document.body.innerHTML = markup();
		initTabs();
		tab( 3 ).click();
		media.change( true );
		expect( open() ).toEqual( [ 3 ] );
		expect( toggle( 3 ).getAttribute( 'aria-expanded' ) ).toBe( 'true' );

		toggle( 2 ).click();
		media.change( false );
		expect( tab( 2 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		expect( tab( 2 ).tabIndex ).toBe( 0 );
	} );

	it( 'opens the panel a page search found', () => {
		mockMedia( true );
		document.body.innerHTML = markup();
		initTabs();
		panel( 3 ).dispatchEvent( new window.Event( 'beforematch' ) );
		expect( open() ).toEqual( [ 3 ] );
		expect( toggle( 3 ).getAttribute( 'aria-expanded' ) ).toBe( 'true' );
	} );

	it( 'leaves tabs without the setting alone', () => {
		mockMedia( true );
		document.body.innerHTML = markup().replace(
			'wb-tabs--accordion-mobile',
			''
		);
		initTabs();
		expect( window.matchMedia ).not.toHaveBeenCalled();
		expect( panel( 1 ).getAttribute( 'role' ) ).toBe( 'tabpanel' );
	} );
} );
