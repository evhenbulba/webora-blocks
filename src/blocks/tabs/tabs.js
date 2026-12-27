const STEPS = { ArrowRight: 1, ArrowLeft: -1 };

// Defaults for markup without data-wb-media (pages cached before it).
const QUERIES = {
	mobile: '(max-width: 767px)',
	tablet: '(max-width: 1024px)',
};

function setup( list ) {
	const root = list.parentElement;
	const tabs = Array.from( list.children ).filter(
		( element ) => element.getAttribute( 'role' ) === 'tab'
	);
	const panelOf = ( tab ) =>
		list.ownerDocument.getElementById(
			tab.getAttribute( 'aria-controls' )
		);
	// Accordion headers the server adds before the panels, in tab order.
	const toggles = Array.from( root.children ).filter( ( element ) =>
		element.classList.contains( 'wb-tabs__toggle' )
	);
	const toggleOf = ( tab ) => toggles[ tabs.indexOf( tab ) ];
	let accordion = false;

	// Opens the panel of a tab; null closes all (accordion only).
	const show = ( current ) => {
		for ( const tab of tabs ) {
			const selected = tab === current;
			tab.setAttribute( 'aria-selected', String( selected ) );
			tab.tabIndex = selected && ! accordion ? 0 : -1;
			toggleOf( tab )?.setAttribute(
				'aria-expanded',
				String( selected )
			);
			const panel = panelOf( tab );
			if ( ! panel ) {
				continue;
			}
			if ( selected ) {
				panel.removeAttribute( 'hidden' );
			} else {
				// Page search still finds text in hidden panels.
				panel.setAttribute( 'hidden', 'until-found' );
			}
		}
	};

	const select = ( current, focus ) => {
		show( current );
		if ( focus ) {
			current.focus();
		}
		current.scrollIntoView( { block: 'nearest', inline: 'nearest' } );
	};

	// Panels are regions named by their headers in the accordion and tab
	// panels named by their tabs otherwise; the open panel stays open.
	const setMode = ( on ) => {
		accordion = on;
		for ( const tab of tabs ) {
			const panel = panelOf( tab );
			const toggle = toggleOf( tab );
			if ( panel && toggle ) {
				panel.setAttribute( 'role', on ? 'region' : 'tabpanel' );
				panel.setAttribute(
					'aria-labelledby',
					on ? toggle.id : tab.id
				);
			}
		}
		const current = tabs.find(
			( tab ) => tab.getAttribute( 'aria-selected' ) === 'true'
		);
		show( current ?? ( on ? null : tabs[ 0 ] ) );
	};

	const mode = Object.keys( QUERIES ).find( ( key ) =>
		root.classList.contains( `wb-tabs--accordion-${ key }` )
	);
	const win = list.ownerDocument.defaultView;
	if ( mode && toggles.length && win.matchMedia ) {
		const media = win.matchMedia( root.dataset.wbMedia || QUERIES[ mode ] );
		setMode( media.matches );
		media.addEventListener( 'change', ( event ) =>
			setMode( event.matches )
		);
		root.addEventListener( 'click', ( event ) => {
			const toggle = event.target.closest( '.wb-tabs__toggle' );
			if ( toggles.includes( toggle ) ) {
				show(
					toggle.getAttribute( 'aria-expanded' ) === 'true'
						? null
						: tabs[ toggles.indexOf( toggle ) ]
				);
			}
		} );
	}

	list.addEventListener( 'click', ( event ) => {
		const tab = event.target.closest( '[role="tab"]' );
		if ( tabs.includes( tab ) ) {
			select( tab, false );
		}
	} );
	list.addEventListener( 'keydown', ( event ) => {
		const index = tabs.indexOf( event.target );
		if ( index < 0 ) {
			return;
		}
		const rtl =
			list.ownerDocument.defaultView.getComputedStyle( list )
				.direction === 'rtl';
		let next;
		if ( STEPS[ event.key ] ) {
			const step = STEPS[ event.key ] * ( rtl ? -1 : 1 );
			next = tabs[ ( index + step + tabs.length ) % tabs.length ];
		} else if ( event.key === 'Home' ) {
			next = tabs[ 0 ];
		} else if ( event.key === 'End' ) {
			next = tabs[ tabs.length - 1 ];
		}
		if ( next ) {
			event.preventDefault();
			select( next, true );
		}
	} );
	for ( const tab of tabs ) {
		panelOf( tab )?.addEventListener( 'beforematch', () =>
			select( tab, false )
		);
	}
}

/**
 * Makes every Webora tab list on the page interactive. The server renders
 * the first tab selected; this only switches tabs.
 *
 * @param {Document|Element} root Where to look for tab lists.
 */
export function initTabs( root = document ) {
	for ( const list of root.querySelectorAll( '.wb-tabs__list' ) ) {
		if ( list.dataset.wbTabs ) {
			continue;
		}
		list.dataset.wbTabs = 'ready';
		setup( list );
	}
}
