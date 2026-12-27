/**
 * External dependencies
 */
import { renderHook } from '@testing-library/react';

/**
 * Internal dependencies
 */
import { useBlockStyle } from '../../../src/editor/use-block-style';
import { normalizeParts } from '../../../src/style-engine';

describe( 'useBlockStyle', () => {
	it( 'compiles CSS scoped to the editor block wrapper', () => {
		const { result } = renderHook( () =>
			useBlockStyle( 'abc', {
				values: { padding: { desktop: { top: '8px' } } },
			} )
		);
		expect( result.current ).toEqual( {
			css: '.editor-styles-wrapper [id="block-abc"]{padding-top:8px;}',
			hasOverlay: false,
		} );
	} );

	it( 'reports overlays and ignores invalid values', () => {
		const { result } = renderHook( () =>
			useBlockStyle( 'abc', {
				values: {
					overlayColor: { desktop: '#000' },
					width: { desktop: '12' },
				},
			} )
		);
		expect( result.current ).toEqual( {
			css: '.editor-styles-wrapper [id="block-abc"]::before{background-color:#000;}',
			hasOverlay: true,
		} );
	} );

	it( 'compiles the parts of the block', () => {
		const parts = normalizeParts( { h: { selector: ' > .h' } } );
		const { result } = renderHook( () =>
			useBlockStyle(
				'abc',
				{ parts: { h: { values: { width: { desktop: '50%' } } } } },
				parts
			)
		);
		expect( result.current.css ).toBe(
			'.editor-styles-wrapper [id="block-abc"] > .h{width:50%;}'
		);
	} );

	it( 'returns empty CSS for missing styles', () => {
		const { result } = renderHook( () =>
			useBlockStyle( 'abc', undefined )
		);
		expect( result.current ).toEqual( { css: '', hasOverlay: false } );
	} );
} );
