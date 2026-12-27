/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, render } from '@testing-library/react';

/**
 * Internal dependencies
 */
import {
	IconSvg,
	IconPreview,
	loadIcons,
	searchIcons,
} from '../../../src/icons';

const ICONS = {
	'arrow-right': {
		tags: [ 'next', 'forward' ],
		nodes: [ [ 'path', { d: 'M5 12h14' } ] ],
	},
	rocket: { tags: [ 'launch' ], nodes: [ [ 'circle', { cx: '12' } ] ] },
};

describe( 'searchIcons', () => {
	it( 'finds icons by name and tag and limits results', () => {
		expect( searchIcons( ICONS, 'arrow' ).names ).toEqual( [
			'arrow-right',
		] );
		expect( searchIcons( ICONS, 'LAUNCH' ).names ).toEqual( [ 'rocket' ] );
		expect( searchIcons( ICONS, '', 1 ) ).toEqual( {
			names: [ 'arrow-right' ],
			total: 2,
		} );
	} );
} );

describe( 'IconSvg', () => {
	it( 'renders only allowed tags and attributes', () => {
		const { container } = render(
			<IconSvg
				nodes={ [
					[ 'script', { src: 'x' } ],
					[ 'path', { d: 'M0 0', onload: 'x', fill: 'red' } ],
					[ 'circle', { cx: '12', fill: 'currentColor' } ],
				] }
			/>
		);
		const svg = container.querySelector( 'svg' );
		expect( svg ).toHaveAttribute( 'aria-hidden', 'true' );
		expect( svg.querySelector( 'script' ) ).toBeNull();
		const path = svg.querySelector( 'path' );
		expect( path ).toHaveAttribute( 'd', 'M0 0' );
		expect( path ).not.toHaveAttribute( 'onload' );
		expect( path ).not.toHaveAttribute( 'fill' );
		expect( svg.querySelector( 'circle' ) ).toHaveAttribute(
			'fill',
			'currentColor'
		);
	} );
} );

describe( 'loadIcons', () => {
	afterEach( () => {
		delete window.weboraBlocksIconsUrl;
		delete window.fetch;
	} );

	it( 'loadIcons retries after a failure and then caches', async () => {
		window.weboraBlocksIconsUrl = 'https://example.com/icons/index.json';
		window.fetch = jest
			.fn()
			.mockRejectedValueOnce( new Error( 'offline' ) )
			.mockResolvedValue( { ok: true, json: async () => ICONS } );

		await expect( loadIcons() ).rejects.toThrow( 'offline' );
		await expect( loadIcons() ).resolves.toEqual( ICONS );
		await loadIcons();
		expect( window.fetch ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'IconPreview shows a placeholder while icons are unknown', async () => {
		const { container } = await act( async () =>
			render( <IconPreview name="missing" /> )
		);
		expect(
			container.querySelector( '.wb-icon-placeholder' )
		).not.toBeNull();
	} );
} );
