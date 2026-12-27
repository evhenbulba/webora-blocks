/**
 * External dependencies
 */
import { renderHook } from '@testing-library/react';

/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import { useStyleAttribute } from '../../../src/editor/use-style-attribute';

const toFlex = ( style ) => ( {
	...style,
	values: { display: { desktop: 'flex' } },
} );

describe( 'useStyleAttribute', () => {
	afterEach( () => {
		delete window.weboraBlocksStyleSchema;
	} );

	it( 'migrates old styles on load and stores the result', () => {
		window.weboraBlocksStyleSchema = { ...schema, version: 2 };
		const setAttributes = jest.fn();
		const { result } = renderHook( () =>
			useStyleAttribute(
				{ values: { display: { desktop: 'grid' } } },
				setAttributes,
				{ 1: toFlex }
			)
		);
		const expected = {
			version: 2,
			values: { display: { desktop: 'flex' } },
		};
		expect( result.current[ 0 ] ).toEqual( expected );
		expect( setAttributes ).toHaveBeenCalledWith( { wbStyle: expected } );
	} );

	it( 'does not touch current styles', () => {
		const setAttributes = jest.fn();
		const { result } = renderHook( () =>
			useStyleAttribute(
				{ values: { display: { desktop: 'grid' } } },
				setAttributes,
				{}
			)
		);
		expect( result.current[ 0 ] ).toEqual( {
			version: 1,
			values: { display: { desktop: 'grid' } },
		} );
		expect( setAttributes ).not.toHaveBeenCalled();
	} );

	it( 'writes changes to the wbStyle attribute', () => {
		const setAttributes = jest.fn();
		const { result } = renderHook( () =>
			useStyleAttribute( {}, setAttributes, {} )
		);
		result.current[ 1 ]( { version: 1, values: {} } );
		expect( setAttributes ).toHaveBeenCalledWith( {
			wbStyle: { version: 1, values: {} },
		} );
	} );
} );
