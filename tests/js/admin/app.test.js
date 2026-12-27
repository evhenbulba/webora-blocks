/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';

/**
 * Internal dependencies
 */
import { App } from '../../../src/admin/app';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

const red = { slug: 'red', name: 'Red', color: '#ff0000' };
const blue = { slug: 'blue', name: 'Blue', color: '#0000ff' };

async function setup( tokens = { colors: [ red, blue ] }, revision = 3 ) {
	window.confirm = jest.fn( () => true );
	// TabPanel updates its tabs asynchronously after mounting.
	await act( async () => {
		render( <App initial={ { tokens, revision } } /> );
	} );
}

const notice = () => document.querySelector( '.components-notice__content' );

describe( 'Design System screen', () => {
	beforeEach( () => apiFetch.mockReset() );

	it( 'saves the edited set with the current revision', async () => {
		apiFetch.mockResolvedValue( {
			tokens: { colors: [ red ] },
			revision: 4,
		} );
		await setup();
		const save = screen.getByRole( 'button', { name: 'Save changes' } );
		expect( save ).toBeDisabled();

		fireEvent.click(
			screen.getAllByRole( 'button', { name: 'Delete' } )[ 1 ]
		);
		expect( save ).toBeEnabled();
		await act( async () => fireEvent.click( save ) );

		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/design-tokens',
			method: 'PUT',
			data: {
				tokens: {
					colors: [ red ],
					gradients: [],
					fontSizes: [],
					spacing: [],
					shadows: [],
				},
				revision: 3,
			},
		} );
		expect( notice() ).toHaveTextContent( 'Design tokens saved.' );
		expect( save ).toBeDisabled();
	} );

	it( 'save button is disabled while saving', async () => {
		let resolve;
		apiFetch.mockReturnValue(
			new Promise( ( done ) => ( resolve = done ) )
		);
		await setup();
		fireEvent.click(
			screen.getAllByRole( 'button', { name: 'Delete' } )[ 1 ]
		);
		const save = screen.getByRole( 'button', { name: 'Save changes' } );
		fireEvent.click( save );
		expect( save ).toBeDisabled();
		fireEvent.click( save );
		expect( apiFetch ).toHaveBeenCalledTimes( 1 );
		await act( async () =>
			resolve( { tokens: { colors: [ red ] }, revision: 4 } )
		);
	} );

	it( 'shows server errors next to the token', async () => {
		apiFetch.mockRejectedValue( {
			code: 'webora_invalid_tokens',
			message: 'Some tokens are invalid.',
			data: {
				status: 400,
				errors: { 'colors[0].color': 'Invalid value' },
			},
		} );
		await setup();
		fireEvent.click(
			screen.getAllByRole( 'button', { name: 'Delete' } )[ 1 ]
		);
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'button', { name: 'Save changes' } )
			)
		);
		expect( notice() ).toHaveTextContent( 'Some tokens are invalid.' );
		expect( screen.getByText( 'Invalid value' ) ).toHaveAttribute(
			'role',
			'alert'
		);
	} );

	it( 'offers a reload on conflict', async () => {
		apiFetch.mockRejectedValue( {
			code: 'webora_tokens_conflict',
			message: 'Changed by someone else.',
			data: { status: 409 },
		} );
		await setup();
		fireEvent.click(
			screen.getAllByRole( 'button', { name: 'Delete' } )[ 1 ]
		);
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'button', { name: 'Save changes' } )
			)
		);
		expect(
			screen.getByRole( 'button', { name: 'Reload' } )
		).toBeInTheDocument();
	} );

	it( 'suggests a slug from the name when adding a token', async () => {
		await setup( {} );
		fireEvent.click( screen.getByRole( 'button', { name: 'Add token' } ) );
		fireEvent.change( screen.getByRole( 'textbox', { name: 'Name' } ), {
			target: { value: 'Brand Blue' },
		} );
		expect( screen.getByRole( 'textbox', { name: 'Slug' } ) ).toHaveValue(
			'brand-blue'
		);
	} );

	it( 'shows errors for a whole token type and enforces the limit', async () => {
		const many = Array.from( { length: 50 }, ( item, index ) => ( {
			slug: `c${ index }`,
			name: `C${ index }`,
			color: '#000000',
		} ) );
		apiFetch.mockRejectedValue( {
			code: 'webora_invalid_tokens',
			message: 'Some tokens are invalid.',
			data: {
				status: 400,
				errors: { colors: 'No more than 50 tokens.' },
			},
		} );
		await setup( { colors: many } );
		expect(
			screen.getByRole( 'button', { name: 'Add token' } )
		).toBeDisabled();
		fireEvent.click(
			screen.getAllByRole( 'button', { name: 'Delete' } )[ 0 ]
		);
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'button', { name: 'Save changes' } )
			)
		);
		expect( screen.getByText( 'No more than 50 tokens.' ) ).toHaveAttribute(
			'role',
			'alert'
		);
	} );
} );

describe( 'Design System screen tabs', () => {
	it( 'shows the breakpoints with their own Save button', async () => {
		await act( async () => {
			render(
				<App
					initial={ { tokens: { colors: [] }, revision: 1 } }
					breakpoints={ {
						tablet: 1024,
						mobile: 767,
						revision: 0,
						defaults: { tablet: 1024, mobile: 767 },
						ranges: { tablet: [ 781, 1600 ], mobile: [ 480, 777 ] },
					} }
				/>
			);
		} );
		const tokensSave = screen.getByRole( 'button', {
			name: 'Save changes',
		} );
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'tab', { name: 'Breakpoints' } )
			)
		);
		expect( screen.getByLabelText( 'Tablet — up to (px)' ) ).toHaveValue(
			1024
		);
		expect( tokensSave.parentElement ).not.toBeVisible();
		expect(
			screen.getByRole( 'button', { name: 'Save breakpoints' } )
		).toBeInTheDocument();
	} );
} );
