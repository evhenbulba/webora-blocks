/**
 * Internal dependencies
 */
import cases from '../../fixtures/validators/entrance.json';
import { entrance, validate } from '../../../src/style-engine/validators';

describe( 'entrance', () => {
	it.each( cases.map( ( item ) => [ item.input, item.expected ] ) )(
		'%p → %p',
		( input, expected ) => {
			expect( entrance( input ) ).toEqual( expected );
			expect( validate( { type: 'entrance' }, input ) ).toEqual(
				expected
			);
		}
	);

	it( 'keeps the declaration order of PHP', () => {
		expect( Object.keys( entrance( { effect: 'fade' } ) ) ).toEqual( [
			'--wb-enter-name',
			'--wb-enter-hide',
			'--wb-enter-duration',
			'--wb-enter-delay',
			'--wb-enter-easing',
			'--wb-enter-distance',
		] );
	} );
} );
