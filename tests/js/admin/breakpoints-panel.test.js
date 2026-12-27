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
import { BreakpointsPanel } from '../../../src/admin/breakpoints-panel';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

const INITIAL = {
	tablet: 1024,
	mobile: 767,
	revision: 2,
	defaults: { tablet: 1024, mobile: 767 },
	ranges: { tablet: [ 781, 1600 ], mobile: [ 480, 777 ] },
};

const tablet = () => screen.getByLabelText( 'Tablet — up to (px)' );
const phone = () => screen.getByLabelText( 'Phone — up to (px)' );
const save = () => screen.getByRole( 'button', { name: 'Save breakpoints' } );
// Notice also speaks its text in an a11y region.
const notice = () => document.querySelector( '.components-notice__content' );

describe( 'Breakpoints panel', () => {
	beforeEach( () => apiFetch.mockReset() );

	it( 'shows the widths of each device', () => {
		render( <BreakpointsPanel initial={ INITIAL } /> );
		expect( tablet() ).toHaveValue( 1024 );
		expect( phone() ).toHaveValue( 767 );
		expect(
			screen.getByText(
				'Desktop: from 1025px · Tablet: 768–1024px · Phone: up to 767px'
			)
		).toBeInTheDocument();
		expect(
			screen.getByText( 'From 781 to 1600 px.' )
		).toBeInTheDocument();
		expect( save() ).toBeDisabled();

		fireEvent.change( tablet(), { target: { value: '900' } } );
		expect(
			screen.getByText(
				'Desktop: from 901px · Tablet: 768–900px · Phone: up to 767px'
			)
		).toBeInTheDocument();
		expect( save() ).toBeEnabled();
	} );

	it( 'explains values out of range and keeps them from saving', () => {
		render( <BreakpointsPanel initial={ INITIAL } /> );
		fireEvent.change( tablet(), { target: { value: '750' } } );
		expect(
			screen.getByText( 'Use a whole number from 781 to 1600.' )
		).toBeInTheDocument();
		expect( save() ).toBeDisabled();
		fireEvent.change( tablet(), { target: { value: '900.5' } } );
		expect( save() ).toBeDisabled();
	} );

	it( 'saves with the revision and shows the result', async () => {
		apiFetch.mockResolvedValue( {
			...INITIAL,
			tablet: 900,
			mobile: 600,
			revision: 3,
		} );
		render( <BreakpointsPanel initial={ INITIAL } /> );
		fireEvent.change( tablet(), { target: { value: '900' } } );
		fireEvent.change( phone(), { target: { value: '600' } } );
		await act( async () => fireEvent.click( save() ) );
		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/breakpoints',
			method: 'POST',
			data: { tablet: 900, mobile: 600, revision: 2 },
		} );
		expect( notice() ).toHaveTextContent(
			'Breakpoints saved. Pages use the new widths right away; open editors need a reload.'
		);
		expect( save() ).toBeDisabled();

		fireEvent.change( phone(), { target: { value: '500' } } );
		await act( async () => fireEvent.click( save() ) );
		expect( apiFetch ).toHaveBeenLastCalledWith(
			expect.objectContaining( {
				data: { tablet: 900, mobile: 500, revision: 3 },
			} )
		);
	} );

	it( 'resets to the defaults without saving', () => {
		render(
			<BreakpointsPanel
				initial={ { ...INITIAL, tablet: 900, mobile: 600 } }
			/>
		);
		fireEvent.click(
			screen.getByRole( 'button', { name: 'Reset to defaults' } )
		);
		expect( tablet() ).toHaveValue( 1024 );
		expect( phone() ).toHaveValue( 767 );
		expect( apiFetch ).not.toHaveBeenCalled();
		expect( save() ).toBeEnabled();
	} );

	it( 'asks to reload after a change in another window', async () => {
		apiFetch.mockRejectedValue( {
			code: 'webora_breakpoints_stale',
			message: 'Stale',
		} );
		render( <BreakpointsPanel initial={ INITIAL } /> );
		fireEvent.change( tablet(), { target: { value: '900' } } );
		await act( async () => fireEvent.click( save() ) );
		expect( notice() ).toHaveTextContent(
			'Breakpoints were changed in another window. Reload the page.'
		);
	} );
} );
