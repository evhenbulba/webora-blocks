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
import { PresetPanel } from '../../../src/presets/preset-panel';
import { store } from '../../../src/presets/store';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

// jsdom has no layout; ComboboxControl scrolls the selected suggestion into view.
window.HTMLElement.prototype.scrollIntoView = jest.fn();

const cta = {
	id: 'cta',
	name: 'CTA',
	block: 'webora/button',
	revision: 2,
	style: { version: 1, values: { color: { desktop: '#000000' } } },
};
const title = {
	id: 'title',
	name: 'Title',
	block: 'webora/heading',
	revision: 1,
	style: { version: 1 },
};
const own = { version: 1, values: { color: { desktop: '#ffffff' } } };
const linked = {
	id: 'cta',
	preset: cta,
	wbStyle: own,
	mergedStyle: own,
};

function setup( props = {}, canManage = true ) {
	window.weboraBlocksStylePresets = { presets: [ cta, title ], canManage };
	const registry = createRegistry();
	registry.register( store );
	const setAttributes = jest.fn();
	render(
		<RegistryProvider value={ registry }>
			<PresetPanel
				blockName="webora/button"
				id=""
				preset={ null }
				missing={ false }
				setAttributes={ setAttributes }
				wbStyle={ {} }
				mergedStyle={ {} }
				{ ...props }
			/>
		</RegistryProvider>
	);
	return { setAttributes, registry };
}

const button = ( name ) => screen.queryByRole( 'button', { name } );
// Notices are also announced in an a11y live region with the same text.
const notice = () => document.querySelector( '.components-notice__content' );

describe( 'PresetPanel', () => {
	beforeEach( () => {
		apiFetch.mockReset();
		window.confirm = jest.fn( () => true );
	} );

	it( 'offers presets of the block type and links one', () => {
		const { setAttributes } = setup();
		const combobox = screen.getByRole( 'combobox', { name: 'Preset' } );
		fireEvent.focus( combobox );
		fireEvent.change( combobox, { target: { value: 'T' } } );
		expect(
			screen.queryByRole( 'option', { name: 'Title' } )
		).not.toBeInTheDocument();
		fireEvent.click( screen.getByRole( 'option', { name: 'CTA' } ) );
		expect( setAttributes ).toHaveBeenCalledWith( { wbPreset: 'cta' } );
	} );

	it( 'lets authors apply presets but not change them', () => {
		setup( linked, false );
		expect( button( 'Save as new preset' ) ).not.toBeInTheDocument();
		expect( button( 'Update preset' ) ).not.toBeInTheDocument();
		expect( button( 'Reset overrides' ) ).toBeEnabled();
		expect( button( 'Detach' ) ).toBeEnabled();
	} );

	it( 'saves the merged style as a new preset and links it', async () => {
		apiFetch.mockResolvedValueOnce( { ...cta, id: 'big', name: 'Big' } );
		const { setAttributes } = setup( { wbStyle: own, mergedStyle: own } );
		fireEvent.click( button( 'Save as new preset' ) );
		fireEvent.change( screen.getByRole( 'textbox', { name: 'Name' } ), {
			target: { value: 'Big' },
		} );
		await act( async () => fireEvent.click( button( 'Save preset' ) ) );

		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/style-presets',
			method: 'POST',
			data: { name: 'Big', block: 'webora/button', style: own },
		} );
		expect( setAttributes ).toHaveBeenCalledWith( {
			wbPreset: 'big',
			wbStyle: {},
		} );
		expect( screen.queryByRole( 'dialog' ) ).not.toBeInTheDocument();
	} );

	it( 'writes overrides into the linked preset', async () => {
		apiFetch.mockResolvedValueOnce( { ...cta, revision: 3 } );
		const { setAttributes } = setup( linked );
		await act( async () => fireEvent.click( button( 'Update preset' ) ) );

		expect( window.confirm ).toHaveBeenCalled();
		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/style-presets/cta',
			method: 'PUT',
			data: { style: own, revision: 2 },
		} );
		expect( setAttributes ).toHaveBeenCalledWith( { wbStyle: {} } );
	} );

	it( 'disables update and reset without overrides', () => {
		setup( { ...linked, wbStyle: { version: 1 } } );
		expect( button( 'Update preset' ) ).toBeDisabled();
		expect( button( 'Reset overrides' ) ).toBeDisabled();
	} );

	it( 'resets overrides and detaches', () => {
		const { setAttributes } = setup( linked );
		fireEvent.click( button( 'Reset overrides' ) );
		expect( setAttributes ).toHaveBeenLastCalledWith( { wbStyle: {} } );
		fireEvent.click( button( 'Detach' ) );
		expect( setAttributes ).toHaveBeenLastCalledWith( {
			wbPreset: '',
			wbStyle: own,
		} );
	} );

	it( 'warns about a missing preset', () => {
		const { setAttributes } = setup( { id: 'gone', missing: true } );
		expect( notice() ).toHaveTextContent(
			'The preset "gone" no longer exists. The block uses only its own styles.'
		);
		fireEvent.click( button( 'Remove link' ) );
		expect( setAttributes ).toHaveBeenCalledWith( { wbPreset: '' } );
	} );

	it( 'shows a conflict and keeps the server version', async () => {
		apiFetch.mockRejectedValueOnce( {
			code: 'webora_preset_conflict',
			message: 'Changed by someone else',
			data: { status: 409, preset: { ...cta, revision: 5 } },
		} );
		const { setAttributes, registry } = setup( linked );
		await act( async () => fireEvent.click( button( 'Update preset' ) ) );

		expect( notice() ).toHaveTextContent( 'Changed by someone else' );
		expect( registry.select( store ).getPreset( 'cta' ).revision ).toBe(
			5
		);
		expect( setAttributes ).not.toHaveBeenCalled();
	} );
} );
