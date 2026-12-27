/**
 * Internal dependencies
 */
import { initTabs } from '../../../src/blocks/tabs/tabs';

const markup = ( prefix, inner = [ '', '', '' ] ) => `
<div class="wp-block-webora-tabs">
	<div class="wb-tabs__list" role="tablist">${ inner
		.map(
			( _, i ) =>
				`<button type="button" role="tab" class="wb-tabs__tab" id="${ prefix }-tab-${
					i + 1
				}" aria-controls="${ prefix }-panel-${
					i + 1
				}" aria-selected="${ i === 0 }"${
					i ? ' tabindex="-1"' : ''
				}>T${ i + 1 }</button>`
		)
		.join( '' ) }</div>
	${ inner
		.map(
			( content, i ) =>
				`<div class="wp-block-webora-tab" id="${ prefix }-panel-${
					i + 1
				}" role="tabpanel"${
					i ? ' hidden="until-found"' : ''
				}>${ content }</div>`
		)
		.join( '' ) }
</div>`;

const tab = ( prefix, n ) =>
	document.getElementById( `${ prefix }-tab-${ n }` );
const panel = ( prefix, n ) =>
	document.getElementById( `${ prefix }-panel-${ n }` );
const press = ( target, key ) =>
	target.dispatchEvent(
		new window.KeyboardEvent( 'keydown', { key, bubbles: true } )
	);

describe( 'tabs script', () => {
	beforeEach( () => {
		window.HTMLElement.prototype.scrollIntoView = jest.fn();
	} );

	it( 'activates a tab on click', () => {
		document.body.innerHTML = markup( 'a' );
		initTabs();
		tab( 'a', 2 ).click();
		expect( tab( 'a', 2 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		expect( tab( 'a', 2 ).tabIndex ).toBe( 0 );
		expect( tab( 'a', 1 ).getAttribute( 'aria-selected' ) ).toBe( 'false' );
		expect( tab( 'a', 1 ).tabIndex ).toBe( -1 );
		expect( panel( 'a', 2 ).hasAttribute( 'hidden' ) ).toBe( false );
		expect( panel( 'a', 1 ).getAttribute( 'hidden' ) ).toBe(
			'until-found'
		);
		expect( tab( 'a', 2 ).scrollIntoView ).toHaveBeenCalledWith( {
			block: 'nearest',
			inline: 'nearest',
		} );
	} );

	it( 'moves with arrows around the list, Home and End', () => {
		document.body.innerHTML = markup( 'a' );
		initTabs();
		press( tab( 'a', 1 ), 'ArrowLeft' );
		expect( document.activeElement ).toBe( tab( 'a', 3 ) );
		expect( tab( 'a', 3 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		press( tab( 'a', 3 ), 'ArrowRight' );
		expect( document.activeElement ).toBe( tab( 'a', 1 ) );
		press( tab( 'a', 1 ), 'End' );
		expect( tab( 'a', 3 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		press( tab( 'a', 3 ), 'Home' );
		expect( tab( 'a', 1 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		press( tab( 'a', 1 ), 'ArrowDown' );
		expect( tab( 'a', 1 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
	} );

	it( 'reverses arrows in right-to-left text', () => {
		document.body.innerHTML = markup( 'a' );
		document.querySelector( '.wb-tabs__list' ).style.direction = 'rtl';
		initTabs();
		press( tab( 'a', 1 ), 'ArrowLeft' );
		expect( document.activeElement ).toBe( tab( 'a', 2 ) );
	} );

	it( 'opens the tab whose hidden panel a page search found', () => {
		document.body.innerHTML = markup( 'a' );
		initTabs();
		panel( 'a', 3 ).dispatchEvent( new window.Event( 'beforematch' ) );
		expect( tab( 'a', 3 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		expect( panel( 'a', 3 ).hasAttribute( 'hidden' ) ).toBe( false );
	} );

	it( 'handles nested tabs independently and only once', () => {
		document.body.innerHTML = markup( 'out', [ markup( 'in' ), '', '' ] );
		initTabs();
		initTabs();
		tab( 'in', 2 ).click();
		expect( tab( 'out', 1 ).getAttribute( 'aria-selected' ) ).toBe(
			'true'
		);
		expect( tab( 'in', 2 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		tab( 'out', 2 ).click();
		expect( tab( 'in', 2 ).getAttribute( 'aria-selected' ) ).toBe( 'true' );
		// One listener per list: a second init must not toggle twice.
		press( tab( 'out', 2 ), 'ArrowRight' );
		expect( tab( 'out', 3 ).getAttribute( 'aria-selected' ) ).toBe(
			'true'
		);
	} );
} );
