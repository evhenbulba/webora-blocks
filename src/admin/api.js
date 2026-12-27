/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';

export function saveTokens( tokens, revision ) {
	return apiFetch( {
		path: '/webora-blocks/v1/design-tokens',
		method: 'PUT',
		data: { tokens, revision },
	} );
}

export function saveBreakpoints( { tablet, mobile }, revision ) {
	return apiFetch( {
		path: '/webora-blocks/v1/breakpoints',
		method: 'POST',
		data: { tablet, mobile, revision },
	} );
}

export function exportDesign( { tokens, presets, breakpoints, icons } ) {
	return apiFetch( {
		path: addQueryArgs( '/webora-blocks/v1/design-export', {
			tokens,
			presets,
			breakpoints,
			icons,
		} ),
	} );
}

export function previewImport( data, decisions ) {
	return apiFetch( {
		path: '/webora-blocks/v1/design-import/preview',
		method: 'POST',
		data: { data, decisions },
	} );
}

export function runImport( data, decisions, base ) {
	return apiFetch( {
		path: '/webora-blocks/v1/design-import',
		method: 'POST',
		data: { data, decisions, base },
	} );
}
