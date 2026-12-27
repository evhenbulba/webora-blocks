/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import { StyleProvider } from '../../../src/editor/style-context';
import { StateSwitcher } from '../../../src/controls';

describe( 'StateSwitcher', () => {
	afterEach( () => {
		delete window.weboraBlocksStyleSchema;
	} );

	it( 'lists the states declared in the schema', () => {
		window.weboraBlocksStyleSchema = {
			...schema,
			states: { ...schema.states, pressed: ':active' },
		};
		const onChange = jest.fn();
		render(
			<StyleProvider
				wbStyle={ {} }
				onChange={ jest.fn() }
				device="desktop"
				setDevice={ jest.fn() }
			>
				<StateSwitcher value="normal" onChange={ onChange } />
			</StyleProvider>
		);
		expect(
			screen.getByRole( 'button', { name: 'Normal' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Hover' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Focus' } )
		).toBeInTheDocument();
		fireEvent.click( screen.getByRole( 'button', { name: 'pressed' } ) );
		expect( onChange ).toHaveBeenCalledWith( 'pressed' );
	} );
} );
