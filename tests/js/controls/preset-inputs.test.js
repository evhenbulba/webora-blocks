/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import { useSettings } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import {
	ColorInput,
	GradientInput,
	ShadowInput,
} from '../../../src/controls/inputs';

jest.mock( '@wordpress/block-editor', () => ( {
	...jest.requireActual( '@wordpress/block-editor' ),
	useSettings: jest.fn(),
} ) );

const setup = async ( Input, settings ) => {
	useSettings.mockImplementation( ( ...paths ) =>
		paths.map( ( path ) => settings[ path ] )
	);
	const onChange = jest.fn();
	render( <Input label="Input" onChange={ onChange } /> );
	// The color options register themselves after the first render.
	await act( async () => {} );
	return onChange;
};

const names = () =>
	screen
		.getAllByRole( 'option' )
		.map(
			( option ) =>
				option.getAttribute( 'aria-label' ) ?? option.textContent
		);

describe( 'preset inputs', () => {
	it( 'shows design tokens first and keeps them next to custom colors', async () => {
		const onChange = await setup( ColorInput, {
			'color.palette.theme': [
				{ slug: 'base', name: 'Base', color: '#ffffff' },
				{ slug: 'webora-brand', name: 'Brand', color: '#ff0000' },
			],
			'color.palette.custom': [
				{ slug: 'custom-mine', name: 'Mine', color: '#00ff00' },
			],
			'color.palette.default': [
				{ slug: 'black', name: 'Black', color: '#000000' },
			],
			'color.defaultPalette': false,
		} );
		expect( names() ).toEqual( [ 'Brand', 'Base', 'Mine' ] );
		expect( screen.getByText( 'Design System' ) ).toBeInTheDocument();
		fireEvent.click( screen.getByRole( 'option', { name: 'Brand' } ) );
		expect( onChange ).toHaveBeenCalledWith(
			'var:preset|color|webora-brand'
		);
	} );

	it( 'offers WordPress colors when the theme allows them', async () => {
		await setup( ColorInput, {
			'color.palette.default': [
				{ slug: 'black', name: 'Black', color: '#000000' },
			],
			'color.defaultPalette': true,
		} );
		expect( names() ).toEqual( [ 'Black' ] );
	} );

	it( 'shows gradients of every origin', async () => {
		const gradient = 'linear-gradient(90deg,#000 0%,#fff 100%)';
		await setup( GradientInput, {
			'color.gradients.theme': [
				{ slug: 'webora-fade', name: 'Fade', gradient },
			],
			'color.gradients.custom': [
				{
					slug: 'custom-mine',
					name: 'Mine',
					gradient: 'linear-gradient(0deg,#f00 0%,#00f 100%)',
				},
			],
		} );
		expect( names() ).toEqual(
			expect.arrayContaining( [ 'Gradient: Fade', 'Gradient: Mine' ] )
		);
	} );

	it( 'lists shadows, which WordPress groups by origin', async () => {
		const onChange = await setup( ShadowInput, {
			'shadow.presets.theme': [
				{ slug: 'webora-card', name: 'Card', shadow: '0 1px 2px #000' },
			],
			'shadow.presets.default': [
				{
					slug: 'natural',
					name: 'Natural',
					shadow: '6px 6px 9px #000',
				},
			],
			'shadow.defaultPresets': true,
		} );
		expect( names() ).toEqual( [ 'None', 'Card', 'Natural' ] );
		fireEvent.change( screen.getByRole( 'combobox' ), {
			target: { value: 'var:preset|shadow|webora-card' },
		} );
		expect( onChange ).toHaveBeenCalledWith(
			'var:preset|shadow|webora-card'
		);
	} );
} );
