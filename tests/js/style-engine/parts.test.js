/**
 * Internal dependencies
 */
import schema from '../../../schema/style-schema.json';
import { normalizeParts, sanitize } from '../../../src/style-engine';

describe( 'normalizeParts', () => {
	it( 'keeps valid parts and states, without labels and panels', () => {
		expect(
			normalizeParts( {
				tab: {
					label: 'Tabs',
					selector: ' > .list > .tab',
					states: {
						active: ' > .list > .tab[aria-selected="true"]',
						Bad: ' > .tab',
					},
					panels: [ 'typography' ],
				},
			} )
		).toEqual( {
			tab: {
				selector: ' > .list > .tab',
				states: { active: ' > .list > .tab[aria-selected="true"]' },
			},
		} );
	} );

	it.each( [
		[ 'list', ' > .a, body' ],
		[ 'block', ' > .a{color:red}' ],
		[ 'statement', ' > .a;' ],
		[ 'tag', ' </style>' ],
		[ 'escape', ' > .\\61' ],
		[ 'empty', '   ' ],
		[ 'not text', [ '.a' ] ],
	] )( 'rejects an unsafe selector: %s', ( name, selector ) => {
		expect( normalizeParts( { x: { selector } } ) ).toEqual( {} );
		expect(
			normalizeParts( {
				x: { selector: ' > .x', states: { hover: selector } },
			} ).x.states
		).toEqual( {} );
	} );

	it( 'rejects bad part names and non-objects', () => {
		expect(
			normalizeParts( {
				Header: { selector: ' > .h' },
				0: { selector: ' > .h' },
			} )
		).toEqual( {} );
		expect( normalizeParts( 'nope' ) ).toEqual( {} );
		expect( normalizeParts( undefined ) ).toEqual( {} );
	} );
} );

describe( 'sanitize with parts', () => {
	it( 'skips entrance and overlay in parts', () => {
		const parts = normalizeParts( { h: { selector: ' > .h' } } );
		expect(
			sanitize(
				schema,
				{
					parts: {
						h: {
							values: {
								entrance: {
									desktop: { effect: 'fade' },
								},
								overlayOpacity: { desktop: 0.5 },
								opacity: { desktop: 0.5 },
							},
						},
					},
				},
				parts
			)
		).toEqual( {
			parts: { h: { values: { opacity: { desktop: '0.5' } } } },
		} );
	} );
} );
