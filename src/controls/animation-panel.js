/**
 * WordPress dependencies
 */
import { Button, PanelBody } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { useWbStyle } from '../editor/style-context';
import { StyleControl } from './style-control';

const PREVIEW = [ 'wb-has-entrance', 'is-entered' ];

/**
 * The block element in the page or in the editor canvas iframe.
 *
 * @param {string}   clientId Block client ID.
 * @param {Document} doc      Document to search.
 * @return {HTMLElement|null} Element.
 */
export function findBlockElement( clientId, doc = document ) {
	const id = `block-${ clientId }`;
	const element = doc.getElementById( id );
	if ( element ) {
		return element;
	}
	for ( const frame of doc.querySelectorAll( 'iframe' ) ) {
		try {
			const found = frame.contentDocument?.getElementById( id );
			if ( found ) {
				return found;
			}
		} catch {
			// A cross-origin frame cannot hold the block.
		}
	}
	return null;
}

/**
 * Plays an entrance animation on a block in the editor: the classes are set
 * as on the site and removed after the animation. A timer is used because
 * with reduced motion no animation runs and no animationend is fired.
 *
 * @param {HTMLElement} element Block element.
 * @param {Object}      value   Entrance value.
 */
export function playEntrance( element, value ) {
	if ( ! element ) {
		return;
	}
	element.classList.remove( ...PREVIEW );
	// Reading layout restarts the animation when Play is pressed again.
	element.getBoundingClientRect();
	element.classList.add( ...PREVIEW );
	const wait =
		Number( value?.duration ?? 600 ) + Number( value?.delay ?? 0 ) + 100;
	element.ownerDocument.defaultView.setTimeout(
		() => element.classList.remove( ...PREVIEW ),
		wait
	);
}

export function AnimationPanel( { clientId } ) {
	const { schema, effective } = useWbStyle();
	if ( ! schema.properties.entrance ) {
		return null;
	}
	const value = effective( 'entrance' );
	return (
		<PanelBody
			title={ __( 'Animation', 'webora-blocks' ) }
			initialOpen={ false }
		>
			<StyleControl
				prop="entrance"
				label={ __( 'Entrance', 'webora-blocks' ) }
			/>
			<Button
				variant="secondary"
				size="compact"
				disabled={ ! value?.effect || value.effect === 'none' }
				onClick={ () =>
					playEntrance( findBlockElement( clientId ), value )
				}
			>
				{ __( 'Play', 'webora-blocks' ) }
			</Button>
		</PanelBody>
	);
}
