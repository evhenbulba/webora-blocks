/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent } from '@testing-library/react';

/**
 * Internal dependencies
 */
import { initLightbox } from '../../../src/lightbox/lightbox';

// jsdom has <dialog> without showModal()/close(), and no PointerEvent (without
// it testing-library drops clientX).
beforeAll( () => {
	window.PointerEvent = window.PointerEvent ?? window.MouseEvent;
	window.HTMLDialogElement.prototype.showModal = function () {
		this.open = true;
	};
	window.HTMLDialogElement.prototype.close = function () {
		this.open = false;
		this.dispatchEvent( new window.Event( 'close' ) );
	};
} );

const figure = ( src, alt, caption = '' ) =>
	`<figure class="wp-block-webora-image wb-has-lightbox"><img src="${ src }-s.jpg" alt="${ alt }"/><button type="button" class="wb-lightbox__trigger" data-wb-full="${ src }.jpg"></button>${
		caption ? `<figcaption>${ caption }</figcaption>` : ''
	}</figure>`;

function page() {
	document.documentElement.className = '';
	document.body.innerHTML = `<div class="wp-block-webora-gallery">${ figure(
		'/a',
		'A',
		'<strong>First</strong> <img src=x onerror=alert(1)>'
	) }${ figure( '/b', 'B' ) }${ figure(
		'/c',
		'C'
	) }</div>${ figure( '/solo', 'Solo' ) }`;
	return initLightbox( document, { counter: '%1$d of %2$d' } );
}

const triggers = () => document.querySelectorAll( '.wb-lightbox__trigger' );
const dialog = () => document.querySelector( 'dialog.wb-lightbox' );
const shown = () => dialog().querySelector( 'img' );

describe( 'lightbox', () => {
	it( 'opens the full image of the clicked trigger', () => {
		page();
		expect( document.documentElement ).toHaveClass( 'wb-lightbox-js' );
		fireEvent.click( triggers()[ 1 ] );
		expect( dialog().open ).toBe( true );
		expect( dialog() ).toHaveAttribute( 'aria-label', 'Image viewer' );
		expect( shown() ).toHaveAttribute( 'src', '/b.jpg' );
		expect( shown() ).toHaveAttribute( 'alt', 'B' );
		expect(
			dialog().querySelector( '.wb-lightbox__counter' )
		).toHaveTextContent( '2 of 3' );
		expect( document.documentElement ).toHaveClass( 'wb-lightbox-open' );
	} );

	it( 'shows the caption as text', () => {
		page();
		fireEvent.click( triggers()[ 0 ] );
		const caption = dialog().querySelector( 'figcaption' );
		expect( caption.textContent ).toBe( 'First ' );
		expect( caption.querySelector( 'img, strong' ) ).toBeNull();
	} );

	it( 'moves around the gallery with buttons and arrow keys', () => {
		page();
		fireEvent.click( triggers()[ 2 ] );
		fireEvent.click( dialog().querySelector( '.wb-lightbox__next' ) );
		expect( shown() ).toHaveAttribute( 'src', '/a.jpg' );
		fireEvent.keyDown( dialog(), { key: 'ArrowLeft' } );
		expect( shown() ).toHaveAttribute( 'src', '/c.jpg' );
		fireEvent.keyDown( dialog(), { key: 'ArrowRight' } );
		expect( shown() ).toHaveAttribute( 'src', '/a.jpg' );
	} );

	it( 'swipes to the next and previous image', () => {
		page();
		fireEvent.click( triggers()[ 0 ] );
		fireEvent.pointerDown( dialog(), { clientX: 300 } );
		fireEvent.pointerUp( dialog(), { clientX: 200 } );
		expect( shown() ).toHaveAttribute( 'src', '/b.jpg' );
		fireEvent.pointerDown( dialog(), { clientX: 200 } );
		fireEvent.pointerUp( dialog(), { clientX: 230 } );
		expect( shown() ).toHaveAttribute( 'src', '/b.jpg' );
	} );

	it( 'shows a single image without navigation', () => {
		page();
		fireEvent.click( triggers()[ 3 ] );
		expect( shown() ).toHaveAttribute( 'src', '/solo.jpg' );
		expect( dialog().querySelector( '.wb-lightbox__next' ).hidden ).toBe(
			true
		);
		expect( dialog().querySelector( '.wb-lightbox__counter' ).hidden ).toBe(
			true
		);
	} );

	it( 'closes from the button or the backdrop and returns focus to the trigger', () => {
		page();
		const trigger = triggers()[ 1 ];
		trigger.focus();
		fireEvent.click( trigger );
		fireEvent.click( dialog().querySelector( '.wb-lightbox__close' ) );
		expect( dialog().open ).toBe( false );
		expect( document.activeElement ).toBe( trigger );
		expect( document.documentElement ).not.toHaveClass(
			'wb-lightbox-open'
		);

		fireEvent.click( trigger );
		fireEvent.click( dialog() );
		expect( dialog().open ).toBe( false );
	} );
} );
