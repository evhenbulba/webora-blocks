/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import { useSettings } from '@wordpress/block-editor';

/**
 * Internal dependencies
 */
import { StyleProvider } from '../../../src/editor/style-context';
import { StyleControl } from '../../../src/controls';

jest.mock( '@wordpress/block-editor', () => ( {
	...jest.requireActual( '@wordpress/block-editor' ),
	useSettings: jest.fn(),
} ) );

const SETTINGS = {
	'typography.fontFamilies': {
		theme: [
			{ slug: 'inter', name: 'Inter', fontFamily: 'Inter, sans-serif' },
		],
		custom: [ { slug: 'lora', name: 'Lora', fontFamily: 'Lora, serif' } ],
	},
	'typography.fontSizes': [ { slug: 'large', name: 'Large', size: '2rem' } ],
};

function setup( props, settings = SETTINGS ) {
	useSettings.mockImplementation( ( path ) => [ settings[ path ] ] );
	const onChange = jest.fn();
	render(
		<StyleProvider
			wbStyle={ {} }
			onChange={ onChange }
			device="desktop"
			setDevice={ jest.fn() }
		>
			<StyleControl { ...props } />
		</StyleProvider>
	);
	return onChange;
}

describe( 'font controls', () => {
	it( 'offers theme and custom fonts and stores a preset token', () => {
		const onChange = setup( { prop: 'fontFamily', label: 'Font' } );
		const select = screen.getByRole( 'combobox', { name: 'Font' } );
		expect(
			screen.getByRole( 'option', { name: 'Inter' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'option', { name: 'Lora' } )
		).toBeInTheDocument();
		fireEvent.change( select, {
			target: { value: 'var:preset|font-family|inter' },
		} );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { fontFamily: { desktop: 'var:preset|font-family|inter' } },
		} );
	} );

	it( 'stores a font size preset or a custom length', () => {
		const onChange = setup( { prop: 'fontSize', label: 'Font size' } );
		fireEvent.change(
			screen.getByRole( 'textbox', { name: 'Font size' } ),
			{
				target: { value: '40px' },
			}
		);
		expect( onChange ).toHaveBeenLastCalledWith( {
			version: 1,
			values: { fontSize: { desktop: '40px' } },
		} );
		fireEvent.change(
			screen.getByRole( 'combobox', { name: 'Font size preset' } ),
			{
				target: { value: 'var:preset|font-size|large' },
			}
		);
		expect( onChange ).toHaveBeenLastCalledWith( {
			version: 1,
			values: { fontSize: { desktop: 'var:preset|font-size|large' } },
		} );
	} );

	it( 'works without theme presets', () => {
		setup( { prop: 'fontFamily', label: 'Font' }, {} );
		expect(
			screen
				.getAllByRole( 'option' )
				.map( ( option ) => option.textContent )
		).toEqual( [ 'Default' ] );
	} );
} );
