/**
 * WordPress dependencies
 */
import { useCommand } from '@wordpress/commands';
import * as editor from '@wordpress/editor';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { symbol } from '@wordpress/icons';
import { registerPlugin } from '@wordpress/plugins';

/**
 * Internal dependencies
 */
import LibraryModal from './library-modal';
import './library.scss';

// WordPress 6.6 has the slot in wp.editor; older builds of the post editor only in wp.editPost.
const MenuItem =
	editor.PluginMoreMenuItem || window.wp?.editPost?.PluginMoreMenuItem;

function WeboraLibrary() {
	const [ isOpen, setOpen ] = useState( false );
	useCommand( {
		name: 'webora-blocks/open-library',
		label: __( 'Open Webora Library', 'webora-blocks' ),
		icon: symbol,
		callback: ( { close } ) => {
			close();
			setOpen( true );
		},
	} );
	return (
		<>
			{ MenuItem && (
				<MenuItem icon={ symbol } onClick={ () => setOpen( true ) }>
					{ __( 'Webora Library', 'webora-blocks' ) }
				</MenuItem>
			) }
			{ isOpen && <LibraryModal onClose={ () => setOpen( false ) } /> }
		</>
	);
}

registerPlugin( 'webora-blocks-library', { render: WeboraLibrary } );
