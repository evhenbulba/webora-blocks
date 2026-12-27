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
import { enumOptions } from '../../../src/controls/labels';
import schema from '../../../schema/style-schema.json';

function setup( {
	wbStyle = {},
	device = 'desktop',
	presetStyle = null,
	...props
} ) {
	const onChange = jest.fn();
	const setDevice = jest.fn();
	render(
		<StyleProvider
			wbStyle={ wbStyle }
			presetStyle={ presetStyle }
			onChange={ onChange }
			device={ device }
			setDevice={ setDevice }
		>
			<StyleControl { ...props } />
		</StyleProvider>
	);
	return { onChange, setDevice };
}

describe( 'StyleControl', () => {
	it( 'writes a length for the current device', () => {
		const { onChange } = setup( {
			prop: 'minHeight',
			label: 'Min height',
		} );
		fireEvent.change(
			screen.getByRole( 'textbox', { name: 'Min height' } ),
			{ target: { value: '50vh' } }
		);
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { minHeight: { desktop: '50vh' } },
		} );
	} );

	it( 'shows the inherited value as placeholder', () => {
		setup( {
			prop: 'minHeight',
			label: 'Min height',
			device: 'tablet',
			wbStyle: { values: { minHeight: { desktop: '100px' } } },
		} );
		expect(
			screen.getByRole( 'textbox', { name: 'Min height' } )
		).toHaveAttribute( 'placeholder', '100px' );
	} );

	it( 'flags invalid values but still stores them', () => {
		const { onChange } = setup( {
			prop: 'minHeight',
			label: 'Min height',
			wbStyle: { values: { minHeight: { desktop: '12' } } },
		} );
		expect( screen.getByText( 'Invalid value' ) ).toBeInTheDocument();
		fireEvent.change(
			screen.getByRole( 'textbox', { name: 'Min height' } ),
			{ target: { value: '12p' } }
		);
		expect( onChange ).toHaveBeenCalledWith( {
			values: { minHeight: { desktop: '12p' } },
			version: 1,
		} );
	} );

	it( 'hides properties whose `when` condition is not met', () => {
		setup( {
			prop: 'gridTemplateColumns',
			label: 'Columns',
			wbStyle: { values: { display: { desktop: 'flex' } } },
		} );
		expect(
			screen.queryByRole( 'textbox', { name: 'Columns' } )
		).not.toBeInTheDocument();
	} );

	it( 'hides non-stateful properties in a state', () => {
		setup( { prop: 'padding', label: 'Padding', state: 'hover' } );
		expect( screen.queryByText( 'Padding' ) ).not.toBeInTheDocument();
	} );

	it( 'writes all sides at once while linked', () => {
		const { onChange } = setup( { prop: 'padding', label: 'Padding' } );
		fireEvent.change( screen.getByRole( 'textbox', { name: 'Padding' } ), {
			target: { value: '8px' },
		} );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: {
				padding: {
					desktop: {
						top: '8px',
						right: '8px',
						bottom: '8px',
						left: '8px',
					},
				},
			},
		} );
	} );

	it( 'switches device from the control header', () => {
		const { setDevice } = setup( {
			prop: 'minHeight',
			label: 'Min height',
		} );
		fireEvent.click( screen.getByRole( 'button', { name: 'Tablet' } ) );
		expect( setDevice ).toHaveBeenCalledWith( 'tablet' );
	} );

	it( 'renders enum options with an inherit option', () => {
		const { onChange } = setup( { prop: 'display', label: 'Display' } );
		fireEvent.change( screen.getByRole( 'combobox', { name: 'Display' } ), {
			target: { value: 'grid' },
		} );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { display: { desktop: 'grid' } },
		} );
	} );
} );

describe( 'enumOptions', () => {
	it( 'has a translated label for every enum value in the schema', () => {
		Object.values( schema.properties )
			.filter( ( prop ) => prop.type === 'enum' )
			.forEach( ( prop ) => {
				enumOptions( prop.values ).forEach( ( option ) => {
					expect( option.label ).not.toBe( option.value );
				} );
			} );
	} );

	it( 'shows the preset value as placeholder', () => {
		setup( {
			prop: 'minHeight',
			label: 'Min height',
			presetStyle: { values: { minHeight: { desktop: '200px' } } },
		} );
		expect(
			screen.getByRole( 'textbox', { name: 'Min height' } )
		).toHaveAttribute( 'placeholder', '200px' );
		expect(
			screen.queryByText( 'Overrides the preset' )
		).not.toBeInTheDocument();
	} );

	it( 'marks values that override the preset', () => {
		setup( {
			prop: 'minHeight',
			label: 'Min height',
			wbStyle: { values: { minHeight: { desktop: '50vh' } } },
			presetStyle: { values: { minHeight: { desktop: '200px' } } },
		} );
		expect(
			screen.getByText( 'Overrides the preset' )
		).toBeInTheDocument();
	} );
} );
