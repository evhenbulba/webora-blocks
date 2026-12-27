/**
 * Internal dependencies
 */
import { initEntrance } from './entrance';
import './style.scss';

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => initEntrance() );
} else {
	initEntrance();
}
// Cards added by "Load more" (Loop Builder).
document.addEventListener( 'wb:content-added', ( event ) =>
	initEntrance( document, window, event.detail.root )
);
