/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * Internal dependencies
 */
import { AccordionSetting } from '../../../src/blocks/tabs/accordion-setting';

describe( 'AccordionSetting', () => {
	it( 'offers never, phones and tablets', () => {
		const onChange = jest.fn();
		render( <AccordionSetting value="none" onChange={ onChange } /> );
		const select = screen.getByRole( 'combobox', {
			name: 'Accordion on small screens',
		} );
		expect(
			[ ...select.options ].map( ( option ) => option.text )
		).toEqual( [ 'Never', 'Phones', 'Phones and tablets' ] );
		expect(
			screen.queryByText(
				'On the site, tabs turn into an accordion on smaller screens.'
			)
		).not.toBeInTheDocument();
		fireEvent.change( select, { target: { value: 'tablet' } } );
		expect( onChange.mock.calls[ 0 ][ 0 ] ).toBe( 'tablet' );
	} );

	it( 'explains that the editor keeps showing tabs', () => {
		render( <AccordionSetting value="mobile" onChange={ jest.fn() } /> );
		expect(
			screen.getByText(
				'On the site, tabs turn into an accordion on smaller screens.'
			)
		).toBeInTheDocument();
	} );
} );
