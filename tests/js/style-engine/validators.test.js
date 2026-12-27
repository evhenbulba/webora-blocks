/**
 * Internal dependencies
 */
import {
	length,
	color,
	number,
	span,
	gridTracks,
	gradient,
	image,
	border,
	preset,
	transform,
	filter,
	transition,
	ratio,
} from '../../../src/style-engine/validators';

describe( 'length', () => {
	it.each( [
		[ '32px', {}, '32px' ],
		[ '2REM', {}, '2rem' ],
		[ '.5em', {}, '.5em' ],
		[ '0', {}, '0' ],
		[ 0, {}, '0' ],
		[ '12', {}, null ],
		[ '12pt', {}, null ],
		[ '-4px', {}, null ],
		[ '-4px', { negative: true }, '-4px' ],
		[ 'auto', { keywords: [ 'auto' ] }, 'auto' ],
		[ 'auto', {}, null ],
		[
			'var:preset|spacing|40',
			{ tokens: [ 'spacing' ] },
			'var(--wp--preset--spacing--40)',
		],
		[ 'var:preset|color|red', { tokens: [ 'spacing' ] }, null ],
		[ '10px;color:red', {}, null ],
		[ 'calc(1px + 2px)', {}, null ],
		[ '20000px', {}, null ],
		[ [ '1px' ], {}, null ],
	] )( '%p with %p → %p', ( input, prop, expected ) => {
		expect( length( input, prop ) ).toBe( expected );
	} );
} );

describe( 'color', () => {
	it.each( [
		[ '#FFAA00', '#ffaa00' ],
		[ '#fff', '#fff' ],
		[ '#11223344', '#11223344' ],
		[ '#12345', null ],
		[ 'rgba(0, 0, 0, 0.5)', 'rgba(0, 0, 0, 0.5)' ],
		[ 'hsl(120deg 50% 50% / 0.5)', 'hsl(120deg 50% 50% / 0.5)' ],
		[ 'transparent', 'transparent' ],
		[ 'currentColor', 'currentcolor' ],
		[ 'var:preset|color|primary', 'var(--wp--preset--color--primary)' ],
		[ 'red', null ],
		[ 'rgb(0,0,0);background:url(x)', null ],
		[ 'rgb(alert)', null ],
	] )( '%p → %p', ( input, expected ) => {
		expect( color( input ) ).toBe( expected );
	} );
} );

describe( 'number', () => {
	it( 'formats and range-checks numbers', () => {
		const prop = { min: 0, max: 1 };
		expect( number( 0.5, prop ) ).toBe( '0.5' );
		expect( number( '1', prop ) ).toBe( '1' );
		expect( number( 0.33333, prop ) ).toBe( '0.333' );
		expect( number( 2, prop ) ).toBeNull();
		expect( number( '1e0', prop ) ).toBeNull();
		expect( number( true, prop ) ).toBeNull();
		expect( number( 1.5, { min: 0, max: 5, integer: true } ) ).toBeNull();
		expect( number( -2, { min: -99, max: 99, integer: true } ) ).toBe(
			'-2'
		);
	} );
} );

describe( 'span', () => {
	it( 'accepts 1-12, auto and full', () => {
		expect( span( 3 ) ).toBe( 'span 3' );
		expect( span( '3' ) ).toBe( 'span 3' );
		expect( span( 'auto' ) ).toBe( 'auto' );
		expect( span( 'full' ) ).toBe( '1 / -1' );
		expect( span( 13 ) ).toBeNull();
		expect( span( 0 ) ).toBeNull();
	} );
} );

describe( 'gridTracks', () => {
	it.each( [
		[ 'repeat(3,1fr)', 'repeat(3, 1fr)' ],
		[ '200px  1fr auto', '200px 1fr auto' ],
		[
			'repeat(auto-fill, minmax(200px, 1fr))',
			'repeat(auto-fill, minmax(200px, 1fr))',
		],
		[ 'min-content max-content', 'min-content max-content' ],
		[ 'repeat(2, repeat(2, 1fr))', null ],
		[ 'repeat(0, 1fr)', null ],
		[ '(1fr', null ],
		[ 'repeat(3, 1fr', null ],
		[ '1fr '.repeat( 13 ), null ],
		[ 'fit-content(100px)', null ],
		[ '1fr expression(alert(1))', null ],
	] )( '%p → %p', ( input, expected ) => {
		expect( gridTracks( input ) ).toBe( expected );
	} );
} );

describe( 'gradient', () => {
	it.each( [
		[
			'linear-gradient(135deg,#000 0%,  #FF0000 100%)',
			'linear-gradient(135deg, #000 0%, #ff0000 100%)',
		],
		[
			'linear-gradient(to  right, rgba(0,0,0,1), #fff)',
			'linear-gradient(to right, rgba(0,0,0,1), #fff)',
		],
		[
			'radial-gradient(circle, #000, #fff 50%)',
			'radial-gradient(circle, #000, #fff 50%)',
		],
		[ 'var:preset|gradient|sunset', 'var(--wp--preset--gradient--sunset)' ],
		[ 'linear-gradient(90deg, #000)', null ],
		[ 'linear-gradient(red, blue)', null ],
		[ 'linear-gradient(#000, #fff), url(x)', null ],
		[ 'linear-gradient(#000, #fff))', null ],
		[ 'conic-gradient(#000, #fff)', null ],
	] )( '%p → %p', ( input, expected ) => {
		expect( gradient( input ) ).toBe( expected );
	} );
} );

describe( 'image, border, preset', () => {
	it( 'validates image urls', () => {
		expect( image( { id: 5, url: 'https://example.com/a.jpg' } ) ).toBe(
			'url("https://example.com/a.jpg")'
		);
		expect( image( { url: 'javascript:alert(1)' } ) ).toBeNull();
		expect( image( { url: 'https://example.com/a.jpg")' } ) ).toBeNull();
		expect( image( { url: 'https://example.com/a b.jpg' } ) ).toBeNull();
		expect( image( 'https://example.com/a.jpg' ) ).toBeNull();
	} );

	it( 'keeps only valid border parts', () => {
		expect(
			border( { width: '2px', style: 'solid', color: '#000' } )
		).toEqual( { width: '2px', style: 'solid', color: '#000' } );
		expect( border( { width: '2', style: 'dashed' } ) ).toEqual( {
			style: 'dashed',
		} );
		expect( border( { width: 'x' } ) ).toBeNull();
	} );

	it( 'resolves presets', () => {
		expect( preset( 'var:preset|shadow|natural', [ 'shadow' ] ) ).toBe(
			'var(--wp--preset--shadow--natural)'
		);
		expect(
			preset( 'var:preset|shadow|Bad_Slug', [ 'shadow' ] )
		).toBeNull();
		expect( preset( '0 0 4px #000', [ 'shadow' ] ) ).toBeNull();
	} );
} );

describe( 'effects and ratio', () => {
	it( 'builds transforms, filters and transitions', () => {
		expect( transform( { translateY: '-4px' } ) ).toBe(
			'translate(0, -4px)'
		);
		expect( transform( { scale: 0 } ) ).toBe( 'scale(0)' );
		expect( transform( {} ) ).toBeNull();
		expect( transform( 'scale(2)' ) ).toBeNull();
		expect( filter( { saturate: 0, brightness: '120' } ) ).toBe(
			'brightness(120%) saturate(0%)'
		);
		expect( transition( 0 ) ).toBe(
			'color 0ms, background-color 0ms, border-color 0ms, box-shadow 0ms, transform 0ms, filter 0ms, opacity 0ms'
		);
		expect( transition( 1.5 ) ).toBeNull();
	} );

	it( 'validates ratios', () => {
		expect( ratio( ' 4 / 3 ' ) ).toBe( '4/3' );
		expect( ratio( 'auto' ) ).toBe( 'auto' );
		expect( ratio( '0/1' ) ).toBeNull();
		expect( ratio( '1.5/1' ) ).toBeNull();
	} );
} );
