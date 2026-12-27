/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';
import { createRegistry } from '@wordpress/data';

/**
 * Internal dependencies
 */
import { store } from '../../../src/presets/store';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

const cta = {
	id: 'cta',
	name: 'CTA',
	block: 'webora/button',
	revision: 1,
	style: { version: 1 },
};

function setup( data = { presets: [ cta ], canManage: true } ) {
	window.weboraBlocksStylePresets = data;
	const registry = createRegistry();
	registry.register( store );
	return registry;
}

describe( 'style presets store', () => {
	beforeEach( () => apiFetch.mockReset() );
	afterEach( () => delete window.weboraBlocksStylePresets );

	it( 'starts from the data printed by PHP', () => {
		const registry = setup();
		expect( registry.select( store ).getPresets() ).toEqual( [ cta ] );
		expect( registry.select( store ).getPreset( 'cta' ) ).toBe( cta );
		expect( registry.select( store ).canManage() ).toBe( true );

		const empty = setup( null );
		expect( empty.select( store ).getPresets() ).toEqual( [] );
		expect( empty.select( store ).canManage() ).toBe( false );
	} );

	it( 'creates, updates, duplicates and deletes presets', async () => {
		const registry = setup();
		const big = { ...cta, id: 'big', name: 'Big' };
		apiFetch.mockResolvedValueOnce( big );
		await expect(
			registry.dispatch( store ).createPreset( {
				name: 'Big',
				block: 'webora/button',
				style: {},
			} )
		).resolves.toEqual( big );
		expect( apiFetch ).toHaveBeenLastCalledWith( {
			path: '/webora-blocks/v1/style-presets',
			method: 'POST',
			data: { name: 'Big', block: 'webora/button', style: {} },
		} );

		apiFetch.mockResolvedValueOnce( { ...cta, name: 'Main', revision: 2 } );
		await registry
			.dispatch( store )
			.updatePreset( 'cta', { name: 'Main' }, 1 );
		expect( apiFetch ).toHaveBeenLastCalledWith( {
			path: '/webora-blocks/v1/style-presets/cta',
			method: 'PUT',
			data: { name: 'Main', revision: 1 },
		} );

		apiFetch.mockResolvedValueOnce( { ...cta, id: 'cta-copy' } );
		await registry.dispatch( store ).duplicatePreset( 'cta' );
		expect( apiFetch ).toHaveBeenLastCalledWith( {
			path: '/webora-blocks/v1/style-presets/cta/duplicate',
			method: 'POST',
			data: {},
		} );

		apiFetch.mockResolvedValueOnce( { deleted: true, id: 'big' } );
		await registry.dispatch( store ).deletePreset( 'big', 1 );
		expect( apiFetch ).toHaveBeenLastCalledWith( {
			path: '/webora-blocks/v1/style-presets/big?revision=1',
			method: 'DELETE',
		} );

		const presets = registry.select( store ).getPresets();
		expect( presets.map( ( preset ) => preset.id ) ).toEqual( [
			'cta',
			'cta-copy',
		] );
		expect( presets[ 0 ].name ).toBe( 'Main' );
	} );

	it( 'keeps the server version on a conflict and forgets missing presets', async () => {
		const registry = setup();
		const current = { ...cta, name: 'Server', revision: 3 };
		apiFetch.mockRejectedValueOnce( {
			code: 'webora_preset_conflict',
			message: 'Changed',
			data: { status: 409, preset: current },
		} );
		await expect(
			registry.dispatch( store ).updatePreset( 'cta', { name: 'X' }, 1 )
		).rejects.toMatchObject( { code: 'webora_preset_conflict' } );
		expect( registry.select( store ).getPreset( 'cta' ) ).toEqual(
			current
		);

		apiFetch.mockRejectedValueOnce( {
			code: 'webora_preset_not_found',
			message: 'Gone',
		} );
		await expect(
			registry.dispatch( store ).deletePreset( 'cta', 3 )
		).rejects.toMatchObject( { code: 'webora_preset_not_found' } );
		expect( registry.select( store ).getPresets() ).toEqual( [] );
	} );
} );
