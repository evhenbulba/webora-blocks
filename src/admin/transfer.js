/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';

export const MAX_BYTES = 5242880;

/**
 * File name of an exported design.
 *
 * @param {string} host       Site host.
 * @param {string} exportedAt ISO date of the export.
 * @return {string} File name.
 */
export function exportFileName( host, exportedAt ) {
	const safeHost = String( host || 'site' ).replace( /[^a-z0-9.-]+/gi, '-' );
	const date =
		String( exportedAt ?? '' ).slice( 0, 10 ) ||
		new Date().toISOString().slice( 0, 10 );
	return `webora-design-${ safeHost }-${ date }.json`;
}

const readText = ( file ) =>
	new Promise( ( resolve, reject ) => {
		const reader = new window.FileReader();
		reader.onload = () => resolve( reader.result );
		reader.onerror = () => reject( reader.error );
		reader.readAsText( file );
	} );

/**
 * Reads a design file chosen by the user. The server checks the content;
 * this only rejects what cannot be sent.
 *
 * @param {File} file Chosen file.
 * @return {Promise<Object>} Decoded JSON object.
 */
export async function readDesignFile( file ) {
	if ( file.size > MAX_BYTES ) {
		throw new Error(
			__( 'The file is larger than 5 MB.', 'webora-blocks' )
		);
	}
	let data;
	try {
		data = JSON.parse( await readText( file ) );
	} catch {
		throw new Error( __( 'The file is not valid JSON.', 'webora-blocks' ) );
	}
	if ( ! data || typeof data !== 'object' || Array.isArray( data ) ) {
		throw new Error(
			__( 'This is not a Webora Blocks design file.', 'webora-blocks' )
		);
	}
	return data;
}

/**
 * Saves data as a JSON file through a temporary link.
 *
 * @param {Object} data Data.
 * @param {string} name File name.
 */
export function downloadJson( data, name ) {
	const url = window.URL.createObjectURL(
		new window.Blob( [ JSON.stringify( data, null, '\t' ) ], {
			type: 'application/json',
		} )
	);
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = name;
	document.body.appendChild( link );
	link.click();
	link.remove();
	window.URL.revokeObjectURL( url );
}
