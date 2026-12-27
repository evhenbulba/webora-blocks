/**
 * Internal dependencies
 */
import { initSliders } from '../../../src/blocks/slider/slider';

const WIDTH = 100;

const slidesMarkup = ( count, inner = () => '' ) =>
	Array.from(
		{ length: count },
		( _, i ) =>
			`<div class="wp-block-webora-slide" role="group">${ inner(
				i
			) }</div>`
	).join( '' );

const markup = ( id, count, { loop = true, autoplay = 0, inner } = {} ) => `
<div class="wp-block-webora-slider" id="${ id }"${ loop ? ' data-wb-loop' : '' }${
	autoplay ? ` data-wb-autoplay="${ autoplay }"` : ''
}>
	<div class="wb-slider__track" id="${ id }-track" tabindex="0" aria-live="polite">${ slidesMarkup(
		count,
		inner
	) }</div>
	<div class="wb-slider__controls">
		<button type="button" class="wb-slider__arrow wb-slider__arrow--prev" aria-label="Previous slide"></button>
		<button type="button" class="wb-slider__arrow wb-slider__arrow--next" aria-label="Next slide"></button>
		<div class="wb-slider__dots" data-wb-label="Go to slide %d"></div>
		${
			autoplay
				? '<button type="button" class="wb-slider__pause" aria-label="Pause" data-wb-play-label="Play"></button>'
				: ''
		}
	</div>
</div>`;

// jsdom has no layout: every track is three slides wide, slides sit side by
// side and move with the track's scrollLeft.
const layout = { perView: {}, rtl: false };
const observers = { resize: [], intersection: [] };

function installLayout() {
	Object.defineProperty( window.HTMLElement.prototype, 'scrollLeft', {
		configurable: true,
		get() {
			return this.wbScroll ?? 0;
		},
		set( value ) {
			this.wbScroll = value;
		},
	} );
	window.HTMLElement.prototype.scrollBy = jest.fn( function ( { left } ) {
		this.scrollLeft += left;
		this.dispatchEvent( new window.Event( 'scroll' ) );
	} );
	window.HTMLElement.prototype.getBoundingClientRect = function () {
		const trackWidth = 3 * WIDTH;
		if ( this.classList.contains( 'wb-slider__track' ) ) {
			return { left: 0, right: trackWidth, width: trackWidth };
		}
		const track = this.parentElement;
		const index = Array.from( track.children ).indexOf( this );
		const offset = track.scrollLeft;
		if ( layout.rtl ) {
			const right = trackWidth - index * WIDTH - offset;
			return { left: right - WIDTH, right, width: WIDTH };
		}
		const left = index * WIDTH - offset;
		return { left, right: left + WIDTH, width: WIDTH };
	};
	window.getComputedStyle = ( element ) => ( {
		direction: layout.rtl ? 'rtl' : 'ltr',
		getPropertyValue: ( name ) =>
			name === '--wb-slides'
				? String( layout.perView[ element.id ] ?? 3 )
				: '',
	} );
	window.ResizeObserver = class {
		constructor( callback ) {
			observers.resize.push( callback );
		}
		observe() {}
	};
	window.IntersectionObserver = class {
		constructor( callback ) {
			observers.intersection.push( callback );
		}
		observe() {}
	};
}

const $ = ( selector ) => document.querySelector( selector );
const track = ( id ) => document.getElementById( `${ id }-track` );
const arrow = ( id, which ) =>
	$( `#${ id } > .wb-slider__controls > .wb-slider__arrow--${ which }` );
const dots = ( id ) =>
	Array.from(
		$( `#${ id } > .wb-slider__controls > .wb-slider__dots` ).children
	);
const activeDot = ( id ) =>
	dots( id ).findIndex(
		( dot ) => dot.getAttribute( 'aria-current' ) === 'true'
	) + 1;
const settle = () => jest.advanceTimersByTime( 150 );

describe( 'slider script', () => {
	let reduce;
	let hidden;

	beforeEach( () => {
		jest.useFakeTimers();
		layout.perView = {};
		layout.rtl = false;
		observers.resize = [];
		observers.intersection = [];
		reduce = false;
		hidden = false;
		installLayout();
		window.matchMedia = jest.fn( () => ( { matches: reduce } ) );
		Object.defineProperty( document, 'hidden', {
			configurable: true,
			get: () => hidden,
		} );
		document.documentElement.className = '';
	} );

	afterEach( () => {
		jest.useRealTimers();
	} );

	it( 'builds one dot per position and marks the first', () => {
		document.body.innerHTML = markup( 'a', 5 );
		initSliders();
		expect(
			document.documentElement.classList.contains( 'wb-slider-js' )
		).toBe( true );
		expect(
			dots( 'a' ).map( ( dot ) => dot.getAttribute( 'aria-label' ) )
		).toEqual( [ 'Go to slide 1', 'Go to slide 2', 'Go to slide 3' ] );
		expect( dots( 'a' )[ 0 ].getAttribute( 'aria-controls' ) ).toBe(
			'a-track'
		);
		expect( activeDot( 'a' ) ).toBe( 1 );
	} );

	it( 'moves one slide forward and updates the dots after scrolling', () => {
		document.body.innerHTML = markup( 'a', 5 );
		initSliders();
		arrow( 'a', 'next' ).click();
		expect( track( 'a' ).scrollBy ).toHaveBeenLastCalledWith( {
			left: WIDTH,
			behavior: 'smooth',
		} );
		expect( activeDot( 'a' ) ).toBe( 1 );
		settle();
		expect( activeDot( 'a' ) ).toBe( 2 );
	} );

	it( 'wraps around with loop and disables the arrows without it', () => {
		document.body.innerHTML =
			markup( 'a', 5 ) + markup( 'b', 5, { loop: false } );
		initSliders();
		arrow( 'a', 'next' ).click();
		arrow( 'a', 'next' ).click();
		settle();
		expect( activeDot( 'a' ) ).toBe( 3 );
		arrow( 'a', 'next' ).click();
		settle();
		expect( activeDot( 'a' ) ).toBe( 1 );
		arrow( 'a', 'prev' ).click();
		settle();
		expect( activeDot( 'a' ) ).toBe( 3 );

		expect( arrow( 'b', 'prev' ).disabled ).toBe( true );
		expect( arrow( 'b', 'next' ).disabled ).toBe( false );
		arrow( 'b', 'next' ).click();
		arrow( 'b', 'next' ).click();
		settle();
		expect( activeDot( 'b' ) ).toBe( 3 );
		expect( arrow( 'b', 'next' ).disabled ).toBe( true );
		expect( arrow( 'b', 'prev' ).disabled ).toBe( false );
	} );

	it( 'rebuilds the dots when the slides per view change', () => {
		document.body.innerHTML = markup( 'a', 5 );
		initSliders();
		expect( dots( 'a' ) ).toHaveLength( 3 );
		layout.perView[ 'a-track' ] = 1;
		observers.resize.forEach( ( callback ) => callback() );
		expect( dots( 'a' ) ).toHaveLength( 5 );
		expect( dots( 'a' )[ 4 ].getAttribute( 'aria-label' ) ).toBe(
			'Go to slide 5'
		);
	} );

	it( 'goes to the position of a dot', () => {
		document.body.innerHTML = markup( 'a', 5 );
		initSliders();
		dots( 'a' )[ 2 ].click();
		expect( track( 'a' ).scrollBy ).toHaveBeenLastCalledWith( {
			left: 2 * WIDTH,
			behavior: 'smooth',
		} );
		settle();
		expect( activeDot( 'a' ) ).toBe( 3 );
	} );

	it( 'goes to the first and last position with Home and End', () => {
		document.body.innerHTML = markup( 'a', 5 );
		initSliders();
		const press = ( key ) =>
			track( 'a' ).dispatchEvent(
				new window.KeyboardEvent( 'keydown', {
					key,
					bubbles: true,
					cancelable: true,
				} )
			);
		press( 'End' );
		settle();
		expect( activeDot( 'a' ) ).toBe( 3 );
		press( 'Home' );
		settle();
		expect( activeDot( 'a' ) ).toBe( 1 );
	} );

	it( 'autoplays and pauses on hover, focus, hidden tab and off screen', () => {
		document.body.innerHTML = markup( 'a', 5, { autoplay: 3000 } );
		initSliders();
		const root = $( '#a' );
		expect( track( 'a' ).getAttribute( 'aria-live' ) ).toBe( 'off' );
		jest.advanceTimersByTime( 3000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 1 );

		root.dispatchEvent( new window.MouseEvent( 'mouseenter' ) );
		expect( track( 'a' ).getAttribute( 'aria-live' ) ).toBe( 'polite' );
		jest.advanceTimersByTime( 6000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 1 );
		root.dispatchEvent( new window.MouseEvent( 'mouseleave' ) );
		jest.advanceTimersByTime( 3000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 2 );

		track( 'a' ).dispatchEvent(
			new window.FocusEvent( 'focusin', { bubbles: true } )
		);
		jest.advanceTimersByTime( 6000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 2 );
		track( 'a' ).dispatchEvent(
			new window.FocusEvent( 'focusout', {
				bubbles: true,
				relatedTarget: null,
			} )
		);

		hidden = true;
		document.dispatchEvent( new window.Event( 'visibilitychange' ) );
		jest.advanceTimersByTime( 6000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 2 );
		hidden = false;
		document.dispatchEvent( new window.Event( 'visibilitychange' ) );

		observers.intersection[ 0 ]( [ { isIntersecting: false } ] );
		jest.advanceTimersByTime( 6000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 2 );
		observers.intersection[ 0 ]( [ { isIntersecting: true } ] );
		jest.advanceTimersByTime( 3000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 3 );
	} );

	it( 'autoplay wraps around even without loop', () => {
		document.body.innerHTML = markup( 'a', 4, {
			autoplay: 3000,
			loop: false,
		} );
		initSliders();
		jest.advanceTimersByTime( 3000 );
		settle();
		expect( activeDot( 'a' ) ).toBe( 2 );
		jest.advanceTimersByTime( 3000 );
		settle();
		expect( activeDot( 'a' ) ).toBe( 1 );
	} );

	it( 'stops and restarts autoplay with the pause button', () => {
		document.body.innerHTML = markup( 'a', 5, { autoplay: 3000 } );
		initSliders();
		const root = $( '#a' );
		const pause = $( '.wb-slider__pause' );
		pause.click();
		expect( pause.classList.contains( 'is-paused' ) ).toBe( true );
		expect( pause.getAttribute( 'aria-label' ) ).toBe( 'Play' );
		expect( track( 'a' ).getAttribute( 'aria-live' ) ).toBe( 'polite' );
		root.dispatchEvent( new window.MouseEvent( 'mouseenter' ) );
		root.dispatchEvent( new window.MouseEvent( 'mouseleave' ) );
		jest.advanceTimersByTime( 9000 );
		expect( track( 'a' ).scrollBy ).not.toHaveBeenCalled();

		pause.click();
		expect( pause.classList.contains( 'is-paused' ) ).toBe( false );
		expect( pause.getAttribute( 'aria-label' ) ).toBe( 'Pause' );
		jest.advanceTimersByTime( 3000 );
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'does not autoplay or scroll smoothly with reduced motion', () => {
		reduce = true;
		document.body.innerHTML = markup( 'a', 5, { autoplay: 3000 } );
		initSliders();
		const pause = $( '.wb-slider__pause' );
		expect( pause.classList.contains( 'is-paused' ) ).toBe( true );
		expect( pause.getAttribute( 'aria-label' ) ).toBe( 'Play' );
		jest.advanceTimersByTime( 9000 );
		expect( track( 'a' ).scrollBy ).not.toHaveBeenCalled();
		arrow( 'a', 'next' ).click();
		expect( track( 'a' ).scrollBy ).toHaveBeenLastCalledWith( {
			left: WIDTH,
			behavior: 'auto',
		} );
	} );

	it( 'keeps nested sliders independent', () => {
		document.body.innerHTML = markup( 'outer', 3, {
			inner: ( i ) => ( i === 0 ? markup( 'inner', 4 ) : '' ),
		} );
		layout.perView.outer = 1;
		layout.perView[ 'outer-track' ] = 1;
		initSliders();
		expect( dots( 'outer' ) ).toHaveLength( 3 );
		expect( dots( 'inner' ) ).toHaveLength( 2 );
		arrow( 'outer', 'next' ).click();
		expect( track( 'outer' ).scrollBy ).toHaveBeenCalledTimes( 1 );
		expect( track( 'inner' ).scrollLeft ).toBe( 0 );
		expect( track( 'outer' ).scrollLeft ).toBe( WIDTH );
	} );

	it( 'does not bind twice', () => {
		document.body.innerHTML = markup( 'a', 5 );
		initSliders();
		initSliders();
		arrow( 'a', 'next' ).click();
		expect( track( 'a' ).scrollBy ).toHaveBeenCalledTimes( 1 );
		expect( dots( 'a' ) ).toHaveLength( 3 );
	} );

	it( 'measures from the right edge in right-to-left layouts', () => {
		layout.rtl = true;
		document.body.innerHTML = markup( 'a', 5 );
		initSliders();
		arrow( 'a', 'next' ).click();
		expect( track( 'a' ).scrollBy ).toHaveBeenLastCalledWith( {
			left: -WIDTH,
			behavior: 'smooth',
		} );
		settle();
		expect( activeDot( 'a' ) ).toBe( 2 );
	} );
} );
