/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';
import { createReduxStore, register } from '@wordpress/data';
import { addQueryArgs } from '@wordpress/url';

export const STORE_NAME = 'webora-blocks/style-presets';
const PATH = '/webora-blocks/v1/style-presets';

// PHP prints the presets with the page (editor and settings screen), so the
// store starts filled and needs no resolver.
function initialState() {
	const data =
		typeof window !== 'undefined'
			? window.weboraBlocksStylePresets
			: undefined;
	return {
		presets: Array.isArray( data?.presets ) ? data.presets : [],
		canManage: !! data?.canManage,
	};
}

export function reducer( state = initialState(), action ) {
	switch ( action.type ) {
		case 'RECEIVE_PRESET': {
			const { preset } = action;
			const exists = state.presets.some(
				( item ) => item.id === preset.id
			);
			return {
				...state,
				presets: exists
					? state.presets.map( ( item ) =>
							item.id === preset.id ? preset : item
						)
					: [ ...state.presets, preset ],
			};
		}
		case 'REMOVE_PRESET':
			return {
				...state,
				presets: state.presets.filter(
					( item ) => item.id !== action.id
				),
			};
	}
	return state;
}

const receive = ( preset ) => ( { type: 'RECEIVE_PRESET', preset } );

// On a conflict the server sends its current preset and on "not found" the
// preset is gone: the store follows the server, then the caller shows the error.
async function send( dispatch, options, id ) {
	try {
		return await apiFetch( options );
	} catch ( error ) {
		if ( error?.code === 'webora_preset_conflict' && error.data?.preset ) {
			dispatch( receive( error.data.preset ) );
		}
		if ( error?.code === 'webora_preset_not_found' && id ) {
			dispatch( { type: 'REMOVE_PRESET', id } );
		}
		throw error;
	}
}

export const actions = {
	createPreset:
		( { name, block, style } ) =>
		async ( { dispatch } ) => {
			const preset = await send( dispatch, {
				path: PATH,
				method: 'POST',
				data: { name, block, style },
			} );
			dispatch( receive( preset ) );
			return preset;
		},
	updatePreset:
		( id, changes, revision ) =>
		async ( { dispatch } ) => {
			const preset = await send(
				dispatch,
				{
					path: `${ PATH }/${ id }`,
					method: 'PUT',
					data: { ...changes, revision },
				},
				id
			);
			dispatch( receive( preset ) );
			return preset;
		},
	duplicatePreset:
		( id ) =>
		async ( { dispatch } ) => {
			const preset = await send(
				dispatch,
				{
					path: `${ PATH }/${ id }/duplicate`,
					method: 'POST',
					data: {},
				},
				id
			);
			dispatch( receive( preset ) );
			return preset;
		},
	deletePreset:
		( id, revision ) =>
		async ( { dispatch } ) => {
			await send(
				dispatch,
				{
					path: addQueryArgs( `${ PATH }/${ id }`, { revision } ),
					method: 'DELETE',
				},
				id
			);
			dispatch( { type: 'REMOVE_PRESET', id } );
		},
};

export const selectors = {
	getPresets: ( state ) => state.presets,
	getPreset: ( state, id ) =>
		state.presets.find( ( item ) => item.id === id ),
	canManage: ( state ) => state.canManage,
};

export const store = createReduxStore( STORE_NAME, {
	reducer,
	actions,
	selectors,
} );

register( store );
