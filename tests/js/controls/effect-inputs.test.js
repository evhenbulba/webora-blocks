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

function setup( props, wbStyle = {} ) {
	const onChange = jest.fn();
	render(
		<StyleProvider
			wbStyle={ wbStyle }
			onChange={ onChange }
			device="desktop"
			setDevice={ jest.fn() }
		>
			<StyleControl { ...props } />
		</StyleProvider>
	);
	return onChange;
}

describe( 'effect controls', () => {
	it( 'edits one transform part and keeps the others', () => {
		const onChange = setup(
			{ prop: 'transform', label: 'Transform' },
			{ values: { transform: { desktop: { rotate: '5' } } } }
		);
		fireEvent.change( screen.getByRole( 'textbox', { name: 'Scale' } ), {
			target: { value: '1.1' },
		} );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { transform: { desktop: { rotate: '5', scale: '1.1' } } },
		} );
	} );

	it( 'sets a filter amount', () => {
		const onChange = setup( { prop: 'filter', label: 'Filter' } );
		fireEvent.change(
			screen.getByRole( 'spinbutton', { name: 'Grayscale' } ),
			{
				target: { value: '100' },
			}
		);
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { filter: { desktop: { grayscale: 100 } } },
		} );
	} );

	it( 'sets a transition duration', () => {
		const onChange = setup( { prop: 'transition', label: 'Transition' } );
		fireEvent.change(
			screen.getByRole( 'spinbutton', { name: 'Transition' } ),
			{
				target: { value: '300' },
			}
		);
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { transition: { desktop: 300 } },
		} );
	} );

	it( 'flags transform parts that will be ignored', () => {
		setup(
			{ prop: 'transform', label: 'Transform' },
			{
				values: {
					transform: {
						desktop: {
							translateX: '10',
							rotate: '45deg',
							scale: '1.1',
						},
					},
				},
			}
		);
		expect( screen.getAllByText( 'Invalid value' ) ).toHaveLength( 2 );
	} );
} );
