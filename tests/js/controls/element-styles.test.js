/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * Internal dependencies
 */
import { StyleProvider } from '../../../src/editor/style-context';
import { ElementStyles } from '../../../src/controls';

jest.mock( '@wordpress/block-editor', () => ( {
	...jest.requireActual( '@wordpress/block-editor' ),
	InspectorControls: ( { children } ) => children,
} ) );

const PARTS = {
	header: {
		label: 'Header',
		selector: ' > .h',
		states: { hover: ' > .h:hover', open: '[open] > .h' },
		panels: [ 'color', 'unknown' ],
	},
};

describe( 'ElementStyles', () => {
	it( 'shows the block panels, then the panels and states of a part', async () => {
		render(
			<StyleProvider
				wbStyle={ { version: 1 } }
				onChange={ jest.fn() }
				device="desktop"
				setDevice={ jest.fn() }
			>
				<ElementStyles parts={ PARTS }>
					<p>Block panels</p>
				</ElementStyles>
			</StyleProvider>
		);
		expect( screen.getByText( 'Block panels' ) ).toBeInTheDocument();
		expect(
			screen.getByRole( 'option', { name: 'Headers' } )
		).toBeInTheDocument();

		// The color panel of the part updates its palette after rendering.
		await act( async () => {
			fireEvent.change( screen.getByLabelText( 'Style element' ), {
				target: { value: 'header' },
			} );
		} );
		expect( screen.queryByText( 'Block panels' ) ).not.toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Open' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Hover' } )
		).toBeInTheDocument();
		expect(
			screen.queryByRole( 'button', { name: 'Focus' } )
		).not.toBeInTheDocument();
	} );
} );
