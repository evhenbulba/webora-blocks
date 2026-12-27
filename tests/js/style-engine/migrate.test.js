/**
 * Internal dependencies
 */
import { migrate } from '../../../src/style-engine';

describe( 'migrate', () => {
	it( 'stamps unversioned styles as version 1', () => {
		const style = { values: { display: { desktop: 'flex' } } };
		expect( migrate( style, 1 ) ).toEqual( { ...style, version: 1 } );
	} );

	it( 'runs migrations in order and keeps unknown keys', () => {
		const result = migrate( { version: 1, custom: 'kept' }, 3, {
			1: ( style ) => ( { ...style, trail: [ 'v1-v2' ] } ),
			2: ( style ) => ( {
				...style,
				trail: [ ...style.trail, 'v2-v3' ],
			} ),
		} );
		expect( result ).toEqual( {
			version: 3,
			custom: 'kept',
			trail: [ 'v1-v2', 'v2-v3' ],
		} );
	} );

	it( 'leaves future versions untouched', () => {
		const style = { version: 9, values: {} };
		expect( migrate( style, 1 ) ).toEqual( style );
	} );
} );
