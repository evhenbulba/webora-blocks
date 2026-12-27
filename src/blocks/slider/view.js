/**
 * Internal dependencies
 */
import { initSliders } from './slider';

initSliders();
// Cards added by "Load more" (Loop Builder) may hold sliders.
document.addEventListener( 'wb:content-added', ( event ) =>
	initSliders( event.detail.root )
);
