/**
 * WordPress dependencies
 */
import { useRefEffect } from '@wordpress/compose';

/**
 * Keeps a <style> with the given CSS in the head of the document that holds
 * the block (the editor iframe), so preview CSS never becomes a child node of
 * the block itself.
 *
 * @param {string} css CSS text.
 * @return {Function} Ref callback for the block element.
 */
export function useEditorStyle( css ) {
	return useRefEffect(
		( node ) => {
			if ( ! css ) {
				return undefined;
			}
			const style = node.ownerDocument.createElement( 'style' );
			style.setAttribute( 'data-webora-blocks', '' );
			style.textContent = css;
			node.ownerDocument.head.appendChild( style );
			return () => style.remove();
		},
		[ css ]
	);
}
