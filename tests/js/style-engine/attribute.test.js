/**
 * Internal dependencies
 */
import {
	getValue,
	getInheritedValue,
	getEffectiveValue,
	setPart,
	setValue,
} from '../../../src/style-engine/attribute';

const devices = [ 'desktop', 'tablet', 'mobile' ];

describe( 'style attribute helpers', () => {
	const style = {
		version: 1,
		values: {
			padding: { desktop: { top: '32px' } },
			display: { desktop: 'grid', mobile: 'flex' },
		},
		states: { hover: { backgroundColor: { desktop: '#111' } } },
		custom: 'kept',
	};

	it( 'reads values per device and state', () => {
		expect( getValue( style, 'padding', 'desktop' ) ).toEqual( {
			top: '32px',
		} );
		expect( getValue( style, 'backgroundColor', 'desktop', 'hover' ) ).toBe(
			'#111'
		);
		expect( getValue( undefined, 'padding', 'desktop' ) ).toBeUndefined();
	} );

	it( 'returns the inherited value from wider devices', () => {
		expect(
			getInheritedValue( style, 'padding', 'mobile', 'normal', devices )
		).toEqual( { top: '32px' } );
		expect(
			getInheritedValue( style, 'padding', 'desktop', 'normal', devices )
		).toBeUndefined();
		expect( getEffectiveValue( style, 'display', 'tablet', devices ) ).toBe(
			'grid'
		);
		expect( getEffectiveValue( style, 'display', 'mobile', devices ) ).toBe(
			'flex'
		);
	} );

	it( 'sets values immutably and keeps unknown keys', () => {
		const next = setValue(
			style,
			{ prop: 'gap', device: 'tablet', value: { row: '8px' } },
			1
		);
		expect( next.values.gap ).toEqual( { tablet: { row: '8px' } } );
		expect( next.custom ).toBe( 'kept' );
		expect( style.values.gap ).toBeUndefined();
	} );

	it( 'removes empty values, sides and groups', () => {
		let next = setValue(
			style,
			{ prop: 'padding', device: 'desktop', value: { top: '' } },
			1
		);
		expect( next.values.padding ).toBeUndefined();
		next = setValue(
			next,
			{
				prop: 'backgroundColor',
				device: 'desktop',
				state: 'hover',
				value: undefined,
			},
			1
		);
		expect( next.states ).toBeUndefined();
		next = setValue(
			{},
			{
				prop: 'padding',
				device: 'desktop',
				value: { top: '4px', left: '' },
			},
			1
		);
		expect( next ).toEqual( {
			version: 1,
			values: { padding: { desktop: { top: '4px' } } },
		} );
	} );
} );

describe( 'setPart', () => {
	it( 'stores a part without its own version and removes empty parts', () => {
		const style = { version: 1, values: { width: { desktop: '50%' } } };
		const withPart = setPart(
			style,
			'header',
			{ version: 1, values: { color: { desktop: '#000' } } },
			1
		);
		expect( withPart ).toEqual( {
			version: 1,
			values: { width: { desktop: '50%' } },
			parts: { header: { values: { color: { desktop: '#000' } } } },
		} );
		expect( setPart( withPart, 'header', { version: 1 }, 1 ) ).toEqual(
			style
		);
	} );
} );
