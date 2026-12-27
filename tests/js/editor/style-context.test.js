/**
 * External dependencies
 */
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * Internal dependencies
 */
import {
	PartStyleProvider,
	StyleProvider,
	useWbStyle,
} from '../../../src/editor/style-context';

function Probe( { prop, state = 'normal' } ) {
	const context = useWbStyle();
	return (
		<>
			<output data-testid="probe">
				{ JSON.stringify( {
					get: context.get( prop, state ),
					inherited: context.inherited( prop, state ),
					effective: context.effective( prop, state ),
					overridden: context.overridden( prop, state ),
					active: context.isActive( prop ),
				} ) }
			</output>
			<button onClick={ () => context.set( prop, '#abcdef', state ) }>
				Set
			</button>
		</>
	);
}

function probe( {
	wbStyle = {},
	presetStyle = null,
	device = 'desktop',
	prop,
} ) {
	const onChange = jest.fn();
	const { container } = render(
		<StyleProvider
			wbStyle={ wbStyle }
			presetStyle={ presetStyle }
			onChange={ onChange }
			device={ device }
			setDevice={ jest.fn() }
		>
			<Probe prop={ prop } />
		</StyleProvider>
	);
	// Scoped to this render: one test renders the provider twice.
	return {
		result: JSON.parse( container.querySelector( 'output' ).textContent ),
		onChange,
	};
}

const preset = {
	version: 1,
	values: {
		color: { desktop: '#000000', mobile: '#111111' },
		display: { desktop: 'grid' },
		border: { desktop: { top: { width: '2px', style: 'solid' } } },
	},
};

describe( 'style context with a preset', () => {
	it( 'reads own values and falls back to the preset', () => {
		const { result } = probe( {
			wbStyle: { values: { color: { desktop: '#ffffff' } } },
			presetStyle: preset,
			prop: 'color',
		} );
		expect( result ).toEqual( {
			get: '#ffffff',
			inherited: '#000000',
			effective: '#ffffff',
			overridden: true,
			active: true,
		} );
	} );

	it( 'lets a preset value of a smaller device win over an own larger one', () => {
		const { result } = probe( {
			wbStyle: { values: { color: { desktop: '#ffffff' } } },
			presetStyle: preset,
			device: 'mobile',
			prop: 'color',
		} );
		expect( result ).toMatchObject( {
			inherited: '#111111',
			effective: '#111111',
			overridden: false,
		} );
	} );

	it( 'checks `when` conditions against the merged style', () => {
		expect(
			probe( { presetStyle: preset, prop: 'gridTemplateColumns' } ).result
				.active
		).toBe( true );
		expect( probe( { prop: 'gridTemplateColumns' } ).result.active ).toBe(
			false
		);
	} );

	it( 'merges border parts for the effective value', () => {
		const { result } = probe( {
			wbStyle: {
				values: { border: { desktop: { top: { color: '#f00' } } } },
			},
			presetStyle: preset,
			prop: 'border',
		} );
		expect( result.effective ).toEqual( {
			top: { width: '2px', style: 'solid', color: '#f00' },
		} );
	} );

	it( 'writes only the block’s own style', () => {
		const { onChange } = probe( { presetStyle: preset, prop: 'color' } );
		fireEvent.click( screen.getByRole( 'button', { name: 'Set' } ) );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			values: { color: { desktop: '#abcdef' } },
		} );
	} );

	it( 'behaves as before without a preset', () => {
		const { result } = probe( {
			wbStyle: { values: { color: { desktop: '#ffffff' } } },
			device: 'tablet',
			prop: 'color',
		} );
		expect( result ).toEqual( {
			inherited: '#ffffff',
			effective: '#ffffff',
			overridden: false,
			active: true,
		} );
	} );
} );

describe( 'part style context', () => {
	it( 'reads and writes wbStyle.parts', () => {
		const onChange = jest.fn();
		const { container } = render(
			<StyleProvider
				wbStyle={ {
					version: 1,
					parts: {
						header: { values: { color: { desktop: '#111111' } } },
					},
				} }
				presetStyle={ {
					version: 1,
					parts: {
						header: { values: { color: { desktop: '#222222' } } },
					},
				} }
				onChange={ onChange }
				device="desktop"
				setDevice={ jest.fn() }
			>
				<PartStyleProvider part="header" states={ [ 'open' ] }>
					<Probe prop="color" />
				</PartStyleProvider>
			</StyleProvider>
		);
		expect(
			JSON.parse( container.querySelector( 'output' ).textContent )
		).toMatchObject( { get: '#111111', overridden: true } );
		fireEvent.click( screen.getByRole( 'button', { name: 'Set' } ) );
		expect( onChange ).toHaveBeenCalledWith( {
			version: 1,
			parts: { header: { values: { color: { desktop: '#abcdef' } } } },
		} );
	} );
} );
