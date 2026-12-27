const SETTLE = 100;

const prefersReducedMotion = ( win ) =>
	!! win.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches;

function setup( root ) {
	const doc = root.ownerDocument;
	const win = doc.defaultView;
	const track = root.querySelector( ':scope > .wb-slider__track' );
	if ( ! track ) {
		return;
	}
	const slides = Array.from( track.children ).filter( ( element ) =>
		element.classList.contains( 'wp-block-webora-slide' )
	);
	if ( ! slides.length ) {
		return;
	}
	const controls = root.querySelector( ':scope > .wb-slider__controls' );
	const part = ( name ) =>
		controls?.querySelector( `:scope > .wb-slider__${ name }` );
	const prev = part( 'arrow--prev' );
	const next = part( 'arrow--next' );
	const dots = part( 'dots' );
	const loop = root.hasAttribute( 'data-wb-loop' );
	const interval = Number( root.dataset.wbAutoplay ) || 0;
	const reduced = prefersReducedMotion( win );

	const style = () => win.getComputedStyle( track );
	const perView = () =>
		Math.min(
			slides.length,
			Math.max(
				1,
				Math.round(
					parseFloat( style().getPropertyValue( '--wb-slides' ) ) || 1
				)
			)
		);
	const positions = () => Math.max( 1, slides.length - perView() + 1 );
	// The start edge: right in right-to-left layouts, left otherwise.
	const edge = ( element ) => {
		const rect = element.getBoundingClientRect();
		return style().direction === 'rtl' ? rect.right : rect.left;
	};
	const current = () => {
		const start = edge( track );
		let best = 0;
		let bestDistance = Infinity;
		slides.forEach( ( slide, index ) => {
			const distance = Math.abs( edge( slide ) - start );
			if ( distance < bestDistance ) {
				best = index;
				bestDistance = distance;
			}
		} );
		return Math.min( best, positions() - 1 );
	};
	const go = ( index ) =>
		track.scrollBy( {
			left: edge( slides[ index ] ) - edge( track ),
			behavior: reduced ? 'auto' : 'smooth',
		} );
	const step = ( direction, wrap = loop ) => {
		const count = positions();
		let target = current() + direction;
		if ( target >= count ) {
			target = wrap ? 0 : count - 1;
		} else if ( target < 0 ) {
			target = wrap ? count - 1 : 0;
		}
		go( target );
	};

	const update = () => {
		const index = current();
		const count = positions();
		if ( prev ) {
			prev.disabled = ! loop && index === 0;
		}
		if ( next ) {
			next.disabled = ! loop && index === count - 1;
		}
		if ( ! dots ) {
			return;
		}
		if ( dots.children.length !== count ) {
			dots.replaceChildren(
				...Array.from( { length: count }, ( _, i ) => {
					const dot = doc.createElement( 'button' );
					dot.type = 'button';
					dot.className = 'wb-slider__dot';
					dot.setAttribute( 'aria-controls', track.id );
					dot.setAttribute(
						'aria-label',
						( dots.dataset.wbLabel || 'Go to slide %d' ).replace(
							'%d',
							String( i + 1 )
						)
					);
					dot.addEventListener( 'click', () => go( i ) );
					return dot;
				} )
			);
		}
		Array.from( dots.children ).forEach( ( dot, i ) =>
			dot.setAttribute( 'aria-current', String( i === index ) )
		);
	};

	let settle;
	track.addEventListener( 'scroll', () => {
		win.clearTimeout( settle );
		settle = win.setTimeout( update, SETTLE );
	} );
	track.addEventListener( 'scrollend', update );
	track.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Home' || event.key === 'End' ) {
			event.preventDefault();
			go( event.key === 'Home' ? 0 : positions() - 1 );
		}
	} );
	prev?.addEventListener( 'click', () => step( -1 ) );
	next?.addEventListener( 'click', () => step( 1 ) );
	if ( win.ResizeObserver ) {
		new win.ResizeObserver( update ).observe( track );
	}
	update();

	if ( ! interval ) {
		return;
	}
	const pause = part( 'pause' );
	let timer = null;
	let stopped = reduced;
	let hovered = false;
	let focused = false;
	let visible = true;
	const pauseLabel = pause?.getAttribute( 'aria-label' );
	const sync = () => {
		win.clearInterval( timer );
		timer = null;
		if ( ! stopped && ! hovered && ! focused && visible && ! doc.hidden ) {
			// Autoplay always wraps around, even without loop.
			timer = win.setInterval( () => step( 1, true ), interval );
		}
		track.setAttribute( 'aria-live', timer ? 'off' : 'polite' );
		if ( pause ) {
			pause.classList.toggle( 'is-paused', stopped );
			pause.setAttribute(
				'aria-label',
				stopped ? pause.dataset.wbPlayLabel || 'Play' : pauseLabel
			);
		}
	};
	const watch = ( target, type, change ) =>
		target.addEventListener( type, ( event ) => {
			change( event );
			sync();
		} );
	if ( pause ) {
		watch( pause, 'click', () => ( stopped = ! stopped ) );
	}
	watch( root, 'mouseenter', () => ( hovered = true ) );
	watch( root, 'mouseleave', () => ( hovered = false ) );
	watch( root, 'focusin', () => ( focused = true ) );
	watch( root, 'focusout', ( event ) => {
		focused = root.contains( event.relatedTarget );
	} );
	doc.addEventListener( 'visibilitychange', sync );
	if ( win.IntersectionObserver ) {
		new win.IntersectionObserver( ( [ entry ] ) => {
			visible = entry.isIntersecting;
			sync();
		} ).observe( root );
	}
	sync();
}

/**
 * Makes every Webora slider on the page interactive. Without this script a
 * slider stays a scrollable strip of slides and its controls stay hidden.
 *
 * @param {Document|Element} root Where to look for sliders.
 */
export function initSliders( root = document ) {
	const doc = root.ownerDocument ?? root;
	doc.documentElement.classList.add( 'wb-slider-js' );
	for ( const slider of root.querySelectorAll( '.wp-block-webora-slider' ) ) {
		if ( slider.dataset.wbSlider ) {
			continue;
		}
		slider.dataset.wbSlider = 'ready';
		setup( slider );
	}
}
