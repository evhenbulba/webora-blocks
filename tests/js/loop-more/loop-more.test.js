/**
 * Internal dependencies
 */
import { initLoopMore } from '../../../src/loop-more/loop-more';

const card = ( title ) =>
	`<div class="wb-loop__item"><h2>${ title }</h2></div>`;

function loopHtml( id, titles, next ) {
	const nav = next
		? `<nav class="wb-loop__pagination"><a class="wb-loop__more" href="${ next }">Load more</a></nav>`
		: '';
	return (
		`<div class="wp-block-webora-loop" data-wb-loop-id="${ id }">` +
		titles.map( card ).join( '' ) +
		nav +
		'<p class="wb-loop__status" role="status" data-wb-status="%d more posts loaded."></p></div>'
	);
}

const response = ( body, ok = true ) =>
	Promise.resolve( { ok, text: () => Promise.resolve( body ) } );

function setup(
	body,
	fetch,
	doc = document.implementation.createHTMLDocument( '' )
) {
	const win = {
		fetch: fetch ?? jest.fn(),
		DOMParser: window.DOMParser,
		CustomEvent: window.CustomEvent,
		location: { assign: jest.fn() },
	};
	// Each test gets its own document so listeners do not pile up; only the
	// main document can take focus.
	doc.body.innerHTML = body;
	initLoopMore( doc, win );
	return { doc, win };
}

const flush = () => new Promise( ( resolve ) => setTimeout( resolve ) );

const titles = ( loop ) =>
	[ ...loop.querySelectorAll( '.wb-loop__item h2' ) ].map(
		( heading ) => heading.textContent
	);

describe( 'initLoopMore', () => {
	it( 'appends the cards of the next page and updates the link', async () => {
		const fetch = jest.fn( () =>
			response( loopHtml( '1', [ 'D', 'E', 'F' ], '/?wb-loop-1=3' ) )
		);
		const { doc } = setup(
			loopHtml( '1', [ 'A', 'B', 'C' ], '/?wb-loop-1=2' ),
			fetch
		);
		const loop = doc.querySelector( '[data-wb-loop-id]' );
		doc.querySelector( '.wb-loop__more' ).click();
		await flush();

		expect( fetch ).toHaveBeenCalledWith(
			expect.stringContaining( '/?wb-loop-1=2' ),
			{ credentials: 'same-origin' }
		);
		expect( titles( loop ) ).toEqual( [ 'A', 'B', 'C', 'D', 'E', 'F' ] );
		expect(
			doc.querySelector( '.wb-loop__more' ).getAttribute( 'href' )
		).toBe( '/?wb-loop-1=3' );
		// The cards go before the pagination.
		expect(
			loop.querySelector( '.wb-loop__pagination' ).previousElementSibling
				.textContent
		).toBe( 'F' );
	} );

	it( 'removes the pagination after the last page', async () => {
		const { doc } = setup(
			loopHtml( '1', [ 'A' ], '/?wb-loop-1=2' ),
			jest.fn( () => response( loopHtml( '1', [ 'B' ] ) ) )
		);
		doc.querySelector( '.wb-loop__more' ).click();
		await flush();
		expect( doc.querySelector( '.wb-loop__pagination' ) ).toBeNull();
		expect( titles( doc.querySelector( '[data-wb-loop-id]' ) ) ).toEqual( [
			'A',
			'B',
		] );
	} );

	it( 'focuses the first new card and announces it', async () => {
		const { doc } = setup(
			loopHtml( '1', [ 'A' ], '/?wb-loop-1=2' ),
			jest.fn( () => response( loopHtml( '1', [ 'B', 'C' ] ) ) ),
			document
		);
		doc.querySelector( '.wb-loop__more' ).click();
		await flush();
		const first = doc.querySelectorAll( '.wb-loop__item' )[ 1 ];
		expect( doc.activeElement ).toBe( first );
		expect( first.tabIndex ).toBe( -1 );
		expect( doc.querySelector( '.wb-loop__status' ).textContent ).toBe(
			'2 more posts loaded.'
		);
	} );

	it( 'dispatches wb:content-added for each card', async () => {
		const { doc } = setup(
			loopHtml( '1', [ 'A' ], '/?wb-loop-1=2' ),
			jest.fn( () => response( loopHtml( '1', [ 'B', 'C' ] ) ) )
		);
		const roots = [];
		doc.addEventListener( 'wb:content-added', ( event ) =>
			roots.push( event.detail.root )
		);
		doc.querySelector( '.wb-loop__more' ).click();
		await flush();
		expect( roots ).toEqual(
			[ ...doc.querySelectorAll( '.wb-loop__item' ) ].slice( 1 )
		);
	} );

	it( 'ignores clicks while loading', async () => {
		let resolve;
		const fetch = jest.fn(
			() => new Promise( ( done ) => ( resolve = done ) )
		);
		const { doc } = setup(
			loopHtml( '1', [ 'A' ], '/?wb-loop-1=2' ),
			fetch
		);
		const loop = doc.querySelector( '[data-wb-loop-id]' );
		const link = doc.querySelector( '.wb-loop__more' );
		link.click();
		expect( loop.getAttribute( 'aria-busy' ) ).toBe( 'true' );
		expect( link.getAttribute( 'aria-disabled' ) ).toBe( 'true' );
		link.click();
		expect( fetch ).toHaveBeenCalledTimes( 1 );

		resolve( {
			ok: true,
			text: () =>
				Promise.resolve( loopHtml( '1', [ 'B' ], '/?wb-loop-1=3' ) ),
		} );
		await flush();
		expect( loop.hasAttribute( 'aria-busy' ) ).toBe( false );
		expect( link.hasAttribute( 'aria-disabled' ) ).toBe( false );
	} );

	it.each( [
		[ 'the request fails', () => Promise.reject( new Error( 'offline' ) ) ],
		[ 'the response is an error', () => response( '', false ) ],
		[ 'the loop is missing', () => response( '<p>Other</p>' ) ],
	] )( 'follows the link when %s', async ( name, fetch ) => {
		const { doc, win } = setup(
			loopHtml( '1', [ 'A' ], '/?wb-loop-1=2' ),
			jest.fn( fetch )
		);
		const link = doc.querySelector( '.wb-loop__more' );
		link.click();
		await flush();
		expect( win.location.assign ).toHaveBeenCalledWith( link.href );
		expect( titles( doc.querySelector( '[data-wb-loop-id]' ) ) ).toEqual( [
			'A',
		] );
	} );

	it( 'finds the loop by order among equal ids', async () => {
		const page = ( a, b, next ) =>
			loopHtml( '1', [ a ], next ) + loopHtml( '1', [ b ], next );
		const { doc } = setup(
			page( 'A', 'X', '/?wb-loop-1=2' ),
			jest.fn( () => response( page( 'B', 'Y' ) ) )
		);
		const loops = doc.querySelectorAll( '[data-wb-loop-id]' );
		loops[ 1 ].querySelector( '.wb-loop__more' ).click();
		await flush();
		expect( titles( loops[ 0 ] ) ).toEqual( [ 'A' ] );
		expect( titles( loops[ 1 ] ) ).toEqual( [ 'X', 'Y' ] );
	} );

	it( 'leaves clicks with a modifier key to the browser', () => {
		const fetch = jest.fn();
		const { doc } = setup(
			loopHtml( '1', [ 'A' ], '/?wb-loop-1=2' ),
			fetch
		);
		const event = new window.MouseEvent( 'click', {
			bubbles: true,
			cancelable: true,
			ctrlKey: true,
		} );
		doc.querySelector( '.wb-loop__more' ).dispatchEvent( event );
		expect( event.defaultPrevented ).toBe( false );
		expect( fetch ).not.toHaveBeenCalled();
	} );
} );
