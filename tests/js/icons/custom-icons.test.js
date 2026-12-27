/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, render, renderHook, waitFor } from '@testing-library/react';
import fs from 'fs';
import path from 'path';

/**
 * Internal dependencies
 */
import {
	CUSTOM_ATTRIBUTES,
	CUSTOM_TAGS,
	IconSvg,
	customValue,
} from '../../../src/icons/icon-svg';
import { setCustomIcons } from '../../../src/icons/custom-icons';
import { useIcons } from '../../../src/icons/load-icons';

const LOGO = {
	slug: 'logo',
	label: 'Logo',
	viewBox: '0 0 32 16',
	mode: 'fill',
	nodes: [
		[ 'path', { d: 'M0 0h4' } ],
		[ 'g', { transform: 'translate(2 2)' }, [ [ 'circle', { r: '2' } ] ] ],
	],
};

const custom = ( icon ) => ( { ...icon, custom: true } );

describe( 'custom icons', () => {
	it( 'render with their own viewBox, filled with the text color', () => {
		const { container } = render(
			<IconSvg icon={ custom( LOGO ) } label="Our logo" />
		);
		const svg = container.querySelector( 'svg' );
		expect( svg ).toHaveAttribute( 'viewBox', '0 0 32 16' );
		expect( svg ).toHaveAttribute( 'fill', 'currentColor' );
		expect( svg ).toHaveClass( 'wb-icon', 'wb-icon--custom' );
		expect( svg ).toHaveAttribute( 'aria-label', 'Our logo' );
		expect( svg.querySelector( 'g' ) ).toHaveAttribute(
			'transform',
			'translate(2 2)'
		);
		expect( svg.querySelector( 'g > circle' ) ).toHaveAttribute( 'r', '2' );
	} );

	it( 'render stroked icons with their line style', () => {
		const { container } = render(
			<IconSvg
				icon={ custom( {
					...LOGO,
					mode: 'stroke',
					stroke: { width: '1.5', linecap: 'round', linejoin: 'x' },
				} ) }
			/>
		);
		const svg = container.querySelector( 'svg' );
		expect( svg ).toHaveAttribute( 'fill', 'none' );
		expect( svg ).toHaveAttribute( 'stroke', 'currentColor' );
		expect( svg ).toHaveAttribute( 'stroke-width', '1.5' );
		expect( svg ).toHaveAttribute( 'stroke-linecap', 'round' );
		expect( svg ).not.toHaveAttribute( 'stroke-linejoin' );
		expect( svg ).toHaveAttribute( 'aria-hidden', 'true' );
	} );

	it( 'check every value again', () => {
		const { container } = render(
			<IconSvg
				icon={ custom( {
					...LOGO,
					nodes: [
						[
							'path',
							{
								d: 'M0 0"/><script>',
								onclick: 'x',
								fill: 'url(javascript:x)',
								transform: 'url(#a)',
							},
						],
						[ 'script', { src: 'x.js' } ],
						[ 'image', { href: 'x.png' } ],
					],
				} ) }
			/>
		);
		const svg = container.querySelector( 'svg' );
		expect( svg.innerHTML ).toBe( '<path fill="currentColor"></path>' );
	} );

	it( 'render nothing with a broken viewBox', () => {
		const { container } = render(
			<IconSvg icon={ custom( { ...LOGO, viewBox: '0 0 x 1' } ) } />
		);
		expect( container ).toBeEmptyDOMElement();
	} );

	it( 'customValue mirrors the PHP rules', () => {
		expect( customValue( 'fill', '#f00' ) ).toBe( 'currentColor' );
		expect( customValue( 'stroke', ' none ' ) ).toBe( 'none' );
		expect( customValue( 'width', '12px' ) ).toBe( '12' );
		expect( customValue( 'width', '12em' ) ).toBeNull();
		expect( customValue( 'href', '#a' ) ).toBeNull();
		expect( customValue( 'opacity', '2' ) ).toBeNull();
		expect( customValue( 'stroke-linecap', 'pointy' ) ).toBeNull();
	} );

	it( 'use the same tags and attributes as the PHP sanitizer', () => {
		const php = fs.readFileSync(
			path.join( __dirname, '../../../includes/Icons/SvgSanitizer.php' ),
			'utf8'
		);
		const list = ( name ) =>
			[
				...php
					.match(
						new RegExp( `const ${ name } = array\\(([^;]*?)\\);` )
					)[ 1 ]
					.matchAll( /'([a-z0-9-]+)'/g ),
			].map( ( match ) => match[ 1 ] );
		expect( CUSTOM_TAGS ).toEqual( list( 'TAGS' ) );
		expect( CUSTOM_ATTRIBUTES ).toEqual( list( 'ATTRIBUTES' ) );
	} );

	it( 'join the Lucide icons in useIcons and follow changes', async () => {
		window.weboraBlocksIconsUrl = '';
		const { result } = renderHook( () => useIcons() );
		await waitFor( () => expect( result.current ).not.toBeNull() );
		expect( result.current[ 'custom:logo' ] ).toBeUndefined();

		act( () => setCustomIcons( [ LOGO ] ) );
		expect( result.current[ 'custom:logo' ] ).toMatchObject( {
			custom: true,
			label: 'Logo',
			tags: [ 'Logo' ],
		} );
		act( () => setCustomIcons( [] ) );
		expect( result.current[ 'custom:logo' ] ).toBeUndefined();
	} );
} );
