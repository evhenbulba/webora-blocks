/**
 * External dependencies
 */
import { renderHook } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import { createRegistry, RegistryProvider } from '@wordpress/data';

/**
 * Internal dependencies
 */
import { store } from '../../../src/presets/store';
import { usePreset } from '../../../src/presets/use-preset';

const cta = {
	id: 'cta',
	name: 'CTA',
	block: 'webora/button',
	revision: 1,
	style: { values: { color: { desktop: '#000' } } },
};

function run( blockName, id ) {
	window.weboraBlocksStylePresets = { presets: [ cta ], canManage: false };
	const registry = createRegistry();
	registry.register( store );
	const wrapper = ( { children } ) => (
		<RegistryProvider value={ registry }>{ children }</RegistryProvider>
	);
	return renderHook( () => usePreset( blockName, id ), { wrapper } ).result
		.current;
}

describe( 'usePreset', () => {
	it( 'returns the migrated style of a preset of this block', () => {
		expect( run( 'webora/button', 'cta' ) ).toEqual( {
			preset: cta,
			style: { version: 1, values: { color: { desktop: '#000' } } },
			missing: false,
		} );
	} );

	it( 'reports missing and foreign presets', () => {
		const none = { preset: null, style: null };
		expect( run( 'webora/button', 'gone' ) ).toEqual( {
			...none,
			missing: true,
		} );
		expect( run( 'webora/heading', 'cta' ) ).toEqual( {
			...none,
			missing: true,
		} );
		expect( run( 'webora/button', '' ) ).toEqual( {
			...none,
			missing: false,
		} );
	} );
} );
