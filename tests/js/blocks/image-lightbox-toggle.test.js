/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * Internal dependencies
 */
import { LightboxToggle } from '../../../src/blocks/image/lightbox-toggle';

const toggle = () =>
	screen.getByRole( 'checkbox', { name: 'Open in lightbox' } );

describe( 'LightboxToggle', () => {
	it( 'turns the lightbox on and off', () => {
		const onChange = jest.fn();
		render( <LightboxToggle lightbox={ false } onChange={ onChange } /> );
		fireEvent.click( toggle() );
		expect( onChange ).toHaveBeenCalledWith( true );
	} );

	it( 'is off and disabled for a linked image', () => {
		render(
			<LightboxToggle
				lightbox
				href="https://example.com"
				onChange={ jest.fn() }
			/>
		);
		expect( toggle() ).not.toBeChecked();
		expect( toggle() ).toBeDisabled();
		expect(
			screen.getByText( 'A linked image opens its link.' )
		).toBeInTheDocument();
	} );
} );
