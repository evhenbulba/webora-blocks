/**
 * Internal dependencies
 */
import cases from '../../fixtures/validators/shadow.json';
import { shadow } from '../../../src/style-engine/validators';

describe( 'shadow', () => {
	it.each( cases.map( ( item ) => [ item.input, item.expected ] ) )(
		'%p → %p',
		( input, expected ) => {
			expect( shadow( input ) ).toBe( expected );
		}
	);
} );
