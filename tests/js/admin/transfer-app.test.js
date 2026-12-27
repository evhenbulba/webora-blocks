/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react';

/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';

/**
 * Internal dependencies
 */
import { TransferApp } from '../../../src/admin/transfer-app';
import * as transfer from '../../../src/admin/transfer';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

const blue = { slug: 'blue', name: 'Blue', color: '#00ffff' };
const summary = {
	add: 1,
	replace: 0,
	keep: 1,
	skip: 0,
	identical: 0,
	invalid: 1,
};
const plan = ( changes = {} ) => ( {
	source: { site: 'https://source.test', exportedAt: '2026-10-25T12:00:00Z' },
	tokens: [
		{
			key: 'tokens/colors/blue',
			type: 'colors',
			slug: 'blue',
			name: 'Blue',
			status: 'conflict',
			decision: 'keep',
			incoming: blue,
			current: { ...blue, color: '#0000ff' },
		},
		{
			key: 'tokens/colors/bad',
			type: 'colors',
			slug: 'bad',
			name: 'Bad',
			status: 'invalid',
			errors: [ 'Invalid value' ],
		},
	],
	presets: [
		{
			key: 'presets/hero',
			id: 'hero',
			block: 'webora/heading',
			name: 'Hero',
			status: 'new',
			decision: 'add',
			finalId: 'hero',
			finalName: 'Hero',
			incoming: {
				name: 'Hero',
				style: { values: { color: { desktop: '#000' } } },
			},
		},
	],
	warnings: [
		'Preset "Hero" uses tokens that are not on this site: webora-x.',
	],
	limits: {},
	summary,
	base: 'abc',
	...changes,
} );

const design = { format: 'webora-blocks-design', version: 1 };
const notice = () => document.querySelector( '.components-notice__content' );

function setup() {
	render(
		<TransferApp
			counts={ { tokens: 3, presets: 2, icons: 4 } }
			host="example.com"
			blocks={ { 'webora/heading': 'Advanced Heading' } }
		/>
	);
}

// FileReader is asynchronous: wait for the preview request it leads to.
async function choose( text = JSON.stringify( design ), request = true ) {
	const input = screen.getByLabelText( 'Design file' );
	await act( async () => {
		fireEvent.change( input, {
			target: {
				files: [
					new File( [ text ], 'design.json', {
						type: 'application/json',
					} ),
				],
			},
		} );
	} );
	if ( request ) {
		await waitFor( () => expect( apiFetch ).toHaveBeenCalled() );
	}
}

describe( 'Import & Export screen', () => {
	beforeEach( () => apiFetch.mockReset() );

	it( 'downloads the chosen parts', async () => {
		const download = jest
			.spyOn( transfer, 'downloadJson' )
			.mockImplementation( () => {} );
		apiFetch.mockResolvedValueOnce( {
			...design,
			exportedAt: '2026-10-25T12:00:00Z',
		} );
		setup();
		fireEvent.click(
			screen.getByRole( 'checkbox', { name: 'Style presets (2)' } )
		);
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'button', { name: 'Download' } )
			)
		);

		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/design-export?tokens=true&presets=false&breakpoints=true&icons=true',
		} );
		expect( download ).toHaveBeenCalledWith(
			expect.objectContaining( { format: 'webora-blocks-design' } ),
			'webora-design-example.com-2026-10-25.json'
		);
		fireEvent.click(
			screen.getByRole( 'checkbox', { name: 'Design tokens (3)' } )
		);
		expect(
			screen.getByRole( 'button', { name: 'Download' } )
		).toBeEnabled();
		fireEvent.click(
			screen.getByRole( 'checkbox', { name: 'Breakpoints' } )
		);
		fireEvent.click(
			screen.getByRole( 'checkbox', { name: 'Custom icons (4)' } )
		);
		expect(
			screen.getByRole( 'button', { name: 'Download' } )
		).toBeDisabled();
		download.mockRestore();
	} );

	it( 'shows a file error without asking the server', async () => {
		setup();
		await choose( 'nope', false );
		await waitFor( () =>
			expect( notice() ).toHaveTextContent(
				'The file is not valid JSON.'
			)
		);
		expect( apiFetch ).not.toHaveBeenCalled();
	} );

	it( 'previews a file and re-plans on every decision', async () => {
		apiFetch.mockResolvedValueOnce( plan() );
		setup();
		await choose();

		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/design-import/preview',
			method: 'POST',
			data: { data: design, decisions: {} },
		} );
		expect(
			await screen.findByText(
				'1 new, 1 conflicts, 0 identical, 1 invalid.'
			)
		).toBeInTheDocument();
		expect( screen.getByText( 'Advanced Heading' ) ).toBeInTheDocument();
		expect( screen.getByText( 'Invalid value' ) ).toBeInTheDocument();
		expect(
			screen.getByText( 'On this site: #0000ff' )
		).toBeInTheDocument();
		expect( notice() ).toHaveTextContent(
			'uses tokens that are not on this site'
		);

		apiFetch.mockResolvedValueOnce(
			plan( { summary: { ...summary, keep: 0, replace: 1 } } )
		);
		await act( async () =>
			fireEvent.change(
				screen.getByRole( 'combobox', { name: 'Action for Blue' } ),
				{ target: { value: 'replace' } }
			)
		);
		expect( apiFetch ).toHaveBeenLastCalledWith( {
			path: '/webora-blocks/v1/design-import/preview',
			method: 'POST',
			data: {
				data: design,
				decisions: { 'tokens/colors/blue': 'replace' },
			},
		} );
		expect( screen.getByText( 'Add 1, replace 1' ) ).toBeInTheDocument();

		apiFetch.mockResolvedValueOnce( plan() );
		await act( async () =>
			fireEvent.click( screen.getByRole( 'checkbox', { name: 'Add' } ) )
		);
		expect( apiFetch ).toHaveBeenLastCalledWith(
			expect.objectContaining( {
				data: {
					data: design,
					decisions: {
						'tokens/colors/blue': 'replace',
						'presets/hero': 'skip',
					},
				},
			} )
		);
	} );

	it( 'shows the breakpoints of the file and the site', async () => {
		apiFetch.mockResolvedValueOnce(
			plan( {
				breakpoints: [
					{
						key: 'breakpoints',
						name: 'Breakpoints',
						status: 'conflict',
						decision: 'keep',
						incoming: { tablet: 900, mobile: 600 },
						current: { tablet: 1024, mobile: 767 },
					},
				],
			} )
		);
		setup();
		await choose();
		expect(
			await screen.findByText(
				'1 new, 2 conflicts, 0 identical, 1 invalid.'
			)
		).toBeInTheDocument();
		expect(
			screen.getByText( ( text ) =>
				text.includes( 'Tablet 900px, phone 600px' )
			)
		).toBeInTheDocument();
		expect(
			screen.getByText( 'On this site: Tablet 1024px, phone 767px' )
		).toBeInTheDocument();

		apiFetch.mockResolvedValueOnce( plan() );
		await act( async () =>
			fireEvent.change(
				screen.getByRole( 'combobox', {
					name: 'Action for Breakpoints',
				} ),
				{ target: { value: 'replace' } }
			)
		);
		expect( apiFetch ).toHaveBeenLastCalledWith(
			expect.objectContaining( {
				data: {
					data: design,
					decisions: { breakpoints: 'replace' },
				},
			} )
		);
	} );

	it( 'shows custom icons of the file and the site', async () => {
		const icon = ( label, d ) => ( {
			slug: 'logo',
			label,
			viewBox: '0 0 16 16',
			mode: 'fill',
			nodes: [ [ 'path', { d } ] ],
		} );
		apiFetch.mockResolvedValueOnce(
			plan( {
				icons: [
					{
						key: 'icons/logo',
						slug: 'logo',
						name: 'New logo',
						status: 'conflict',
						decision: 'keep',
						incoming: icon( 'New logo', 'M1 1h2' ),
						current: icon( 'Old logo', 'M0 0h1' ),
					},
				],
			} )
		);
		setup();
		await choose();
		expect( await screen.findByText( 'New logo' ) ).toBeInTheDocument();
		expect(
			screen.getByText( 'On this site: Old logo' )
		).toBeInTheDocument();
		expect(
			[ ...document.querySelectorAll( '.wb-icon--custom path' ) ].map(
				( path ) => path.getAttribute( 'd' )
			)
		).toEqual( [ 'M1 1h2', 'M0 0h1' ] );

		apiFetch.mockResolvedValueOnce( plan() );
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'button', { name: 'Replace all conflicts' } )
			)
		);
		expect( apiFetch.mock.lastCall[ 0 ].data.decisions ).toMatchObject( {
			'icons/logo': 'replace',
		} );
	} );

	it( 'imports with the preview base and resets the form', async () => {
		apiFetch.mockResolvedValueOnce( plan() );
		setup();
		await choose();
		await screen.findByText( 'Add 1, replace 0' );

		apiFetch.mockResolvedValueOnce( { summary, tokens: {}, presets: [] } );
		await act( async () =>
			fireEvent.click( screen.getByRole( 'button', { name: 'Import' } ) )
		);
		expect( apiFetch ).toHaveBeenLastCalledWith( {
			path: '/webora-blocks/v1/design-import',
			method: 'POST',
			data: { data: design, decisions: {}, base: 'abc' },
		} );
		expect( notice() ).toHaveTextContent(
			'Imported: 1 added, 0 replaced.'
		);
		expect(
			screen.queryByRole( 'button', { name: 'Import' } )
		).not.toBeInTheDocument();
	} );

	it( 'offers a new preview when the site changed', async () => {
		apiFetch.mockResolvedValueOnce( plan() );
		setup();
		await choose();
		await screen.findByText( 'Add 1, replace 0' );

		apiFetch.mockRejectedValueOnce( {
			code: 'webora_import_stale',
			message: 'Changed after the preview.',
		} );
		await act( async () =>
			fireEvent.click( screen.getByRole( 'button', { name: 'Import' } ) )
		);
		expect( notice() ).toHaveTextContent( 'Changed after the preview.' );

		apiFetch.mockResolvedValueOnce( plan( { base: 'def' } ) );
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'button', { name: 'Preview again' } )
			)
		);
		expect( apiFetch ).toHaveBeenLastCalledWith(
			expect.objectContaining( {
				path: '/webora-blocks/v1/design-import/preview',
			} )
		);
	} );

	it( 'blocks the import over the limits or without changes', async () => {
		apiFetch.mockResolvedValueOnce(
			plan( {
				limits: { colors: 'No more than 50 tokens of each type.' },
			} )
		);
		setup();
		await choose();
		await waitFor( () =>
			expect(
				screen.getByRole( 'button', { name: 'Import' } )
			).toBeDisabled()
		);
		// Notices are also announced in an a11y live region with the same text.
		expect(
			[
				...document.querySelectorAll( '.components-notice__content' ),
			].map( ( element ) => element.textContent )
		).toContain( 'No more than 50 tokens of each type.' );
	} );
} );
