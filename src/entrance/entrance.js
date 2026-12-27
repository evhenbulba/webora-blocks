/**
 * Marks Webora blocks with an entrance animation as entered when they scroll
 * into view; style.scss plays the animation. Without this script the blocks
 * stay visible: hiding needs `scripting: enabled`, and a failsafe shows them
 * after 3 s unless `wb-enter-js` is set.
 *
 * @param {Document}         doc  Document.
 * @param {Window}           win  Window.
 * @param {Document|Element} root Where to look for blocks, such as cards
 *                                added by "Load more".
 * @return {IntersectionObserver|null} Observer, or null without support.
 */
export function initEntrance( doc = document, win = window, root = doc ) {
	doc.documentElement.classList.add( 'wb-enter-js' );
	const blocks = root.querySelectorAll( '.wb-has-entrance' );
	if ( typeof win.IntersectionObserver !== 'function' ) {
		blocks.forEach( ( block ) => block.classList.add( 'is-entered' ) );
		return null;
	}
	const observer = new win.IntersectionObserver(
		( entries ) => {
			entries.forEach( ( entry ) => {
				if ( entry.isIntersecting ) {
					entry.target.classList.add( 'is-entered' );
					observer.unobserve( entry.target );
				}
			} );
		},
		{ rootMargin: '0px 0px -10% 0px' }
	);
	blocks.forEach( ( block ) => observer.observe( block ) );
	return observer;
}
