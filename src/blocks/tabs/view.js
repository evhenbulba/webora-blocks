/**
 * Internal dependencies
 */
import { initTabs } from './tabs';

initTabs();
// Cards added by "Load more" (Loop Builder) may hold tabs.
document.addEventListener( 'wb:content-added', ( event ) =>
	initTabs( event.detail.root )
);
