const loopsWithId = ( root, id ) =>
	[ ...root.querySelectorAll( '[data-wb-loop-id]' ) ].filter(
		( loop ) => loop.dataset.wbLoopId === id
	);

/**
 * Loads the page the link points to and moves the cards of the same Loop
 * Builder from it into this one.
 *
 * @param {Element} link "Load more" link.
 * @param {Element} loop Loop Builder.
 * @param {Window}  win  Window.
 */
async function loadMore( link, loop, win ) {
	const doc = loop.ownerDocument;
	const id = loop.dataset.wbLoopId;
	// Copied loops keep their queryId: match by order among equal ids.
	const index = loopsWithId( doc, id ).indexOf( loop );
	const nav = link.closest( '.wb-loop__pagination' );
	loop.setAttribute( 'aria-busy', 'true' );
	link.setAttribute( 'aria-disabled', 'true' );
	try {
		const response = await win.fetch( link.href, {
			credentials: 'same-origin',
		} );
		if ( ! response.ok ) {
			throw new Error( response.status );
		}
		const page = new win.DOMParser().parseFromString(
			await response.text(),
			'text/html'
		);
		const source = loopsWithId( page, id )[ index ];
		if ( ! source ) {
			throw new Error( 'No loop' );
		}
		const items = [
			...source.querySelectorAll( ':scope > .wb-loop__item' ),
		].map( ( item ) => doc.importNode( item, true ) );
		items.forEach( ( item ) => loop.insertBefore( item, nav ) );
		const next = source.querySelector(
			':scope > .wb-loop__pagination .wb-loop__more'
		);
		if ( next ) {
			link.setAttribute( 'href', next.getAttribute( 'href' ) );
		} else {
			nav.remove();
		}
		const status = loop.querySelector( ':scope > .wb-loop__status' );
		if ( status ) {
			status.textContent = ( status.dataset.wbStatus || '%d' ).replace(
				'%d',
				items.length
			);
		}
		if ( items[ 0 ] ) {
			items[ 0 ].tabIndex = -1;
			items[ 0 ].focus();
		}
		items.forEach( ( item ) =>
			item.dispatchEvent(
				new win.CustomEvent( 'wb:content-added', {
					bubbles: true,
					detail: { root: item },
				} )
			)
		);
	} catch {
		win.location.assign( link.href );
	} finally {
		loop.removeAttribute( 'aria-busy' );
		link.removeAttribute( 'aria-disabled' );
	}
}

/**
 * Loads the next page of a Loop Builder in place when its "Load more" link
 * is clicked. Without this script the link opens the next page.
 *
 * @param {Document} doc Document.
 * @param {Window}   win Window.
 */
export function initLoopMore( doc = document, win = window ) {
	doc.addEventListener( 'click', ( event ) => {
		const link = event.target.closest?.( '.wb-loop__more' );
		const loop = link?.closest( '[data-wb-loop-id]' );
		if (
			! loop ||
			event.defaultPrevented ||
			event.button ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return;
		}
		event.preventDefault();
		if ( ! loop.hasAttribute( 'aria-busy' ) ) {
			loadMore( link, loop, win );
		}
	} );
}
