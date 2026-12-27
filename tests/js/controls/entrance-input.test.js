/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * Internal dependencies
 */
import { StyleProvider } from '../../../src/editor/style-context';
import { StyleControl } from '../../../src/controls';

function setup( wbStyle = {}, device = 'desktop' ) {
	const onChange = jest.fn();
	render(
		<StyleProvider
			wbStyle={ wbStyle }
			onChange={ onChange }
			device={ device }
			setDevice={ jest.fn() }
		>
			<StyleControl prop="entrance" label="Entrance" />
		</StyleProvider>
	);
	return onChange;
}

const effect = () => screen.getByRole( 'combobox', { name: 'Effect' } );

describe( 'EntranceInput', () => {
	it( 'writes the effect for the current device', () => {
		const onChange = setup();
		expect(
			screen.queryByRole( 'textbox', { name: 'Distance' } )
		).not.toBeInTheDocument();
		fireEvent.change( effect(), { target: { value: 'fade-up' } } );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { entrance: { desktop: { effect: 'fade-up' } } },
		} );
	} );

	it( 'shows timing fields and distance only where they apply', () => {
		setup( { values: { entrance: { desktop: { effect: 'zoom-in' } } } } );
		expect(
			screen.getByRole( 'spinbutton', { name: 'Duration (ms)' } )
		).toBeInTheDocument();
		expect(
			screen.queryByRole( 'textbox', { name: 'Distance' } )
		).not.toBeInTheDocument();
	} );

	it( 'edits distance of slide effects and flags invalid values', () => {
		const onChange = setup( {
			values: {
				entrance: { desktop: { effect: 'fade-up', distance: '5rem' } },
			},
		} );
		expect( screen.getByText( 'Invalid value' ) ).toBeInTheDocument();
		fireEvent.change( screen.getByRole( 'textbox', { name: 'Distance' } ), {
			target: { value: '48px' },
		} );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: {
				entrance: { desktop: { effect: 'fade-up', distance: '48px' } },
			},
		} );
	} );

	it( 'clears the device value and shows what is inherited', () => {
		const onChange = setup(
			{
				values: {
					entrance: {
						desktop: { effect: 'fade' },
						mobile: { effect: 'none' },
					},
				},
			},
			'mobile'
		);
		fireEvent.change( effect(), { target: { value: '' } } );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { entrance: { desktop: { effect: 'fade' } } },
		} );
	} );
} );
