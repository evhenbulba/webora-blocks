const DEFAULT_LABELS = {
	viewer: 'Image viewer',
	close: 'Close',
	previous: 'Previous image',
	next: 'Next image',
	counter: '%1$d / %2$d',
};

const SWIPE = 50;

/**
 * Opens Advanced Image lightbox triggers in one shared <dialog>. Images of
 * the same gallery form a group that can be browsed.
 *
 * @param {Document} doc    Document.
 * @param {Object}   labels Translated labels printed by PHP.
 * @return {Object} { open( trigger ), show( index ) }.
 */
export function initLightbox(
	doc = document,
	labels = window.weboraBlocksLightbox?.labels
) {
	const text = { ...DEFAULT_LABELS, ...( labels ?? {} ) };
	doc.documentElement.classList.add( 'wb-lightbox-js' );

	let dialog = null;
	let group = [];
	let index = 0;
	let opener = null;
	let startX = null;

	const part = ( name ) => dialog.querySelector( `.wb-lightbox__${ name }` );

	const show = ( next ) => {
		index = ( next + group.length ) % group.length;
		const trigger = group[ index ];
		const figure = trigger.closest( 'figure' );
		const image = part( 'figure' ).querySelector( 'img' );
		image.src = trigger.dataset.wbFull;
		image.alt = figure?.querySelector( 'img' )?.alt ?? '';
		// Text only: captions never bring markup into the dialog.
		part( 'figure' ).querySelector( 'figcaption' ).textContent =
			figure?.querySelector( 'figcaption' )?.textContent ?? '';
		const single = group.length < 2;
		part( 'previous' ).hidden = single;
		part( 'next' ).hidden = single;
		part( 'counter' ).hidden = single;
		part( 'counter' ).textContent = text.counter
			.replace( '%1$d', String( index + 1 ) )
			.replace( '%2$d', String( group.length ) );
	};

	const button = ( name, label ) => {
		const element = doc.createElement( 'button' );
		element.type = 'button';
		element.className = `wb-lightbox__${ name }`;
		element.setAttribute( 'aria-label', label );
		return element;
	};

	const build = () => {
		dialog = doc.createElement( 'dialog' );
		dialog.className = 'wb-lightbox';
		dialog.setAttribute( 'aria-label', text.viewer );
		const figure = doc.createElement( 'figure' );
		figure.className = 'wb-lightbox__figure';
		figure.append(
			doc.createElement( 'img' ),
			doc.createElement( 'figcaption' )
		);
		const counter = doc.createElement( 'p' );
		counter.className = 'wb-lightbox__counter';
		counter.setAttribute( 'aria-live', 'polite' );
		const close = button( 'close', text.close );
		const previous = button( 'previous', text.previous );
		const next = button( 'next', text.next );
		dialog.append( close, figure, previous, next, counter );

		close.addEventListener( 'click', () => dialog.close() );
		previous.addEventListener( 'click', () => show( index - 1 ) );
		next.addEventListener( 'click', () => show( index + 1 ) );
		dialog.addEventListener( 'click', ( event ) => {
			if ( event.target === dialog ) {
				dialog.close();
			}
		} );
		dialog.addEventListener( 'keydown', ( event ) => {
			if ( group.length > 1 && event.key === 'ArrowRight' ) {
				show( index + 1 );
			} else if ( group.length > 1 && event.key === 'ArrowLeft' ) {
				show( index - 1 );
			}
		} );
		dialog.addEventListener( 'pointerdown', ( event ) => {
			startX = event.clientX;
		} );
		dialog.addEventListener( 'pointerup', ( event ) => {
			const distance = startX === null ? 0 : event.clientX - startX;
			startX = null;
			if ( group.length > 1 && Math.abs( distance ) > SWIPE ) {
				show( distance < 0 ? index + 1 : index - 1 );
			}
		} );
		dialog.addEventListener( 'close', () => {
			doc.documentElement.classList.remove( 'wb-lightbox-open' );
			opener?.focus();
		} );
		doc.body.append( dialog );
	};

	const open = ( trigger ) => {
		if ( ! dialog ) {
			build();
		}
		const gallery = trigger.closest( '.wp-block-webora-gallery' );
		group = gallery
			? [ ...gallery.querySelectorAll( '.wb-lightbox__trigger' ) ]
			: [ trigger ];
		opener = trigger;
		show( group.indexOf( trigger ) );
		doc.documentElement.classList.add( 'wb-lightbox-open' );
		dialog.showModal();
	};

	doc.addEventListener( 'click', ( event ) => {
		const trigger = event.target.closest?.( '.wb-lightbox__trigger' );
		if ( trigger ) {
			open( trigger );
		}
	} );

	return { open, show };
}
