/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';
import { createRegistry, RegistryProvider } from '@wordpress/data';

/**
 * Internal dependencies
 */
import { PresetsApp, countProperties } from '../../../src/admin/presets-app';
import { store } from '../../../src/presets/store';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

const cta = {
	id: 'cta',
	name: 'CTA',
	block: 'webora/button',
	revision: 2,
	style: {
		version: 1,
		values: {
			color: { desktop: '#000' },
			padding: { desktop: { top: '1px' } },
		},
		states: { hover: { color: { desktop: '#fff' } } },
	},
};
const title = {
	id: 'title',
	name: 'Title',
	block: 'webora/heading',
	revision: 1,
	style: { version: 1 },
};
const blocks = {
	'webora/button': 'Advanced Button',
	'webora/heading': 'Advanced Heading',
};

function setup( presets = [ title, cta ] ) {
	window.weboraBlocksStylePresets = { presets, canManage: true, blocks };
	const registry = createRegistry();
	registry.register( store );
	render(
		<RegistryProvider value={ registry }>
			<PresetsApp blocks={ blocks } />
		</RegistryProvider>
	);
	return registry;
}

const notice = () => document.querySelector( '.components-notice__content' );

describe( 'Style Presets screen', () => {
	beforeEach( () => {
		apiFetch.mockReset();
		window.confirm = jest.fn( () => true );
	} );

	it( 'counts properties across values and states', () => {
		expect( countProperties( cta.style ) ).toBe( 2 );
		expect( countProperties( {} ) ).toBe( 0 );
	} );

	it( 'groups presets by block title', () => {
		setup();
		expect(
			screen
				.getAllByRole( 'heading', { level: 2 } )
				.map( ( heading ) => heading.textContent )
		).toEqual( [ 'Advanced Button', 'Advanced Heading' ] );
		expect( screen.getByText( '2 properties' ) ).toBeInTheDocument();
		expect( screen.getByText( '0 properties' ) ).toBeInTheDocument();
	} );

	it( 'explains where presets come from when there are none', () => {
		setup( [] );
		expect( screen.getByText( /Save as new preset/ ) ).toBeInTheDocument();
	} );

	it( 'renames a preset', async () => {
		apiFetch.mockResolvedValueOnce( { ...cta, name: 'Main', revision: 3 } );
		setup( [ cta ] );
		fireEvent.click( screen.getByRole( 'button', { name: 'Rename' } ) );
		fireEvent.change(
			screen.getByRole( 'textbox', { name: 'Preset name' } ),
			{ target: { value: 'Main' } }
		);
		await act( async () =>
			fireEvent.click( screen.getByRole( 'button', { name: 'Save' } ) )
		);

		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/style-presets/cta',
			method: 'PUT',
			data: { name: 'Main', revision: 2 },
		} );
		expect( screen.getByText( 'Main' ) ).toBeInTheDocument();
		expect( notice() ).toHaveTextContent( 'Preset renamed.' );
	} );

	it( 'duplicates and deletes presets', async () => {
		apiFetch.mockResolvedValueOnce( {
			...cta,
			id: 'cta-copy',
			name: 'CTA (copy)',
			revision: 1,
		} );
		setup();
		await act( async () =>
			fireEvent.click(
				screen.getAllByRole( 'button', { name: 'Duplicate' } )[ 0 ]
			)
		);
		expect( screen.getByText( 'CTA (copy)' ) ).toBeInTheDocument();

		apiFetch.mockResolvedValueOnce( { deleted: true, id: 'title' } );
		const headingGroup = screen
			.getByRole( 'heading', { name: 'Advanced Heading' } )
			.closest( 'section' );
		await act( async () =>
			fireEvent.click(
				headingGroup.querySelector( 'button.is-destructive' )
			)
		);
		expect( apiFetch ).toHaveBeenLastCalledWith( {
			path: '/webora-blocks/v1/style-presets/title?revision=1',
			method: 'DELETE',
		} );
		expect(
			screen.queryByRole( 'heading', { name: 'Advanced Heading' } )
		).not.toBeInTheDocument();
	} );

	it( 'shows a conflict and keeps the server version', async () => {
		apiFetch.mockRejectedValueOnce( {
			code: 'webora_preset_conflict',
			message: 'Changed',
			data: { preset: { ...cta, name: 'Server', revision: 5 } },
		} );
		const registry = setup( [ cta ] );
		fireEvent.click( screen.getByRole( 'button', { name: 'Rename' } ) );
		await act( async () =>
			fireEvent.click( screen.getByRole( 'button', { name: 'Save' } ) )
		);
		expect( notice() ).toHaveTextContent( 'Changed' );
		expect( registry.select( store ).getPreset( 'cta' ).name ).toBe(
			'Server'
		);
	} );
} );
