/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';

const PATH = '/webora-blocks/v1/custom-icons';

export function uploadIcon( label, svg ) {
	return apiFetch( { path: PATH, method: 'POST', data: { label, svg } } );
}

export function renameIcon( slug, label ) {
	return apiFetch( {
		path: `${ PATH }/${ slug }`,
		method: 'PATCH',
		data: { label },
	} );
}

export function deleteIcon( slug ) {
	return apiFetch( { path: `${ PATH }/${ slug }`, method: 'DELETE' } );
}

/**
 * Text of a chosen file.
 *
 * @param {File} file File.
 * @return {Promise<string>} Its text.
 */
export function readText( file ) {
	return new Promise( ( resolve, reject ) => {
		const reader = new window.FileReader();
		reader.onload = () => resolve( String( reader.result ) );
		reader.onerror = () => reject( reader.error );
		reader.readAsText( file );
	} );
}
