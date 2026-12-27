/**
 * Internal dependencies
 */
import {
	errorsFor,
	generateScale,
	initialState,
	isDirty,
	reducer,
	slugify,
	tokenValue,
	uniqueSlug,
} from '../../../src/admin/state';

const red = { slug: 'red', name: 'Red', color: '#f00' };
const blue = { slug: 'blue', name: 'Blue', color: '#00f' };

describe( 'admin state', () => {
	it( 'fills missing token types and tracks changes', () => {
		const state = initialState( {
			tokens: { colors: [ red ] },
			revision: 3,
		} );
		expect( state.tokens.spacing ).toEqual( [] );
		expect( state.revision ).toBe( 3 );
		expect( isDirty( state ) ).toBe( false );

		const added = reducer( state, {
			type: 'add',
			tokenType: 'colors',
			token: blue,
		} );
		expect( added.tokens.colors ).toEqual( [ red, blue ] );
		expect( isDirty( added ) ).toBe( true );
	} );

	it( 'updates, moves and removes tokens', () => {
		let state = initialState( { tokens: { colors: [ red, blue ] } } );
		state = reducer( state, {
			type: 'move',
			tokenType: 'colors',
			index: 0,
			offset: 1,
		} );
		expect( state.tokens.colors ).toEqual( [ blue, red ] );
		expect(
			reducer( state, {
				type: 'move',
				tokenType: 'colors',
				index: 0,
				offset: -1,
			} )
		).toBe( state );
		state = reducer( state, {
			type: 'update',
			tokenType: 'colors',
			index: 1,
			token: { ...red, name: 'Rot' },
		} );
		expect( state.tokens.colors[ 1 ].name ).toBe( 'Rot' );
		state = reducer( state, {
			type: 'remove',
			tokenType: 'colors',
			index: 0,
		} );
		expect( state.tokens.colors ).toEqual( [ { ...red, name: 'Rot' } ] );
	} );

	it( 'records save results', () => {
		let state = initialState( {
			tokens: { colors: [ red ] },
			revision: 1,
		} );
		state = reducer( state, { type: 'saving' } );
		expect( state.status ).toBe( 'saving' );
		state = reducer( state, {
			type: 'failed',
			conflict: false,
			message: 'Bad',
			errors: { 'colors[0].color': 'Invalid value' },
		} );
		expect( state.status ).toBe( 'idle' );
		expect( errorsFor( state.errors, 'colors', 0 ) ).toEqual( [
			'Invalid value',
		] );
		state = reducer( state, {
			type: 'saved',
			tokens: { colors: [ blue ] },
			revision: 2,
			message: 'Saved',
		} );
		expect( state.revision ).toBe( 2 );
		expect( state.tokens.spacing ).toEqual( [] );
		expect( isDirty( state ) ).toBe( false );
		expect( state.errors ).toEqual( {} );
		expect(
			reducer( state, {
				type: 'failed',
				conflict: true,
				message: 'Conflict',
			} ).status
		).toBe( 'conflict' );
	} );

	it( 'creates slugs from names', () => {
		expect( slugify( ' Brand Blue! ' ) ).toBe( 'brand-blue' );
		expect( slugify( 'Größe XL' ) ).toBe( 'grosse-xl' );
		expect( slugify( '***' ) ).toBe( '' );
		expect( uniqueSlug( 'brand', [ 'brand', 'brand-2' ] ) ).toBe(
			'brand-3'
		);
		expect( uniqueSlug( '', [] ) ).toBe( 'token' );
	} );

	it( 'generates spacing and font size scales', () => {
		expect(
			generateScale( 'spacing', { base: '1rem', ratio: 1.5, steps: 5 } )
		).toEqual( [
			{ slug: '10', name: '10', size: '0.444rem' },
			{ slug: '20', name: '20', size: '0.667rem' },
			{ slug: '30', name: '30', size: '1rem' },
			{ slug: '40', name: '40', size: '1.5rem' },
			{ slug: '50', name: '50', size: '2.25rem' },
		] );
		expect(
			generateScale( 'fontSizes', {
				base: '16px',
				ratio: 1.25,
				steps: 7,
			} ).map( ( token ) => token.slug )
		).toEqual( [ 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl' ] );
		expect(
			generateScale( 'spacing', { base: '1', ratio: 1.5, steps: 5 } )
		).toBeNull();
		expect(
			generateScale( 'spacing', { base: '1rem', ratio: 1, steps: 5 } )
		).toBeNull();
		expect(
			generateScale( 'spacing', { base: '1rem', ratio: 1.5, steps: 8 } )
		).toBeNull();
	} );

	it( 'clears stale server errors of a type when its list changes', () => {
		let state = initialState( {
			tokens: { colors: [ red, blue ], spacing: [] },
		} );
		state = reducer( state, {
			type: 'failed',
			message: 'Bad',
			errors: {
				'colors[1].color': 'Invalid value',
				colors: 'Too many',
				'spacing[0].size': 'Invalid value',
			},
		} );
		state = reducer( state, {
			type: 'remove',
			tokenType: 'colors',
			index: 0,
		} );
		expect( state.errors ).toEqual( {
			'spacing[0].size': 'Invalid value',
		} );
	} );
} );

describe( 'tokenValue', () => {
	it( 'describes every token type', () => {
		expect( tokenValue( 'colors', { color: '#fff' } ) ).toBe( '#fff' );
		expect(
			tokenValue( 'gradients', {
				gradient: 'linear-gradient(#000, #fff)',
			} )
		).toBe( 'linear-gradient(#000, #fff)' );
		expect( tokenValue( 'spacing', { size: '1rem' } ) ).toBe( '1rem' );
		expect(
			tokenValue( 'fontSizes', {
				size: '2rem',
				fluid: { min: '1rem', max: '2rem' },
			} )
		).toBe( '1rem → 2rem' );
		expect(
			tokenValue( 'shadows', {
				shadow: {
					x: '0',
					y: '4px',
					blur: '8px',
					spread: '0',
					color: '#000',
				},
			} )
		).toBe( '0 4px 8px 0 #000' );
	} );
} );
