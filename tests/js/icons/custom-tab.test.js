/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';

/**
 * Internal dependencies
 */
import { CustomTab } from '../../../src/icons/custom-tab';
import { IconPicker } from '../../../src/icons/icon-picker';
import * as store from '../../../src/icons/custom-icons';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

const LOGO = {
	slug: 'logo',
	label: 'Logo',
	viewBox: '0 0 16 16',
	mode: 'fill',
	nodes: [ [ 'path', { d: 'M0 0h16' } ] ],
};
const STAR = { ...LOGO, slug: 'star', label: 'Star' };

function setup( data, value = '' ) {
	window.weboraBlocksCustomIcons = { canManage: data.canManage };
	store.setCustomIcons( data.icons );
	const onChange = jest.fn();
	const onClose = jest.fn();
	render(
		<CustomTab value={ value } onChange={ onChange } onClose={ onClose } />
	);
	return { onChange, onClose };
}

const notice = () => document.querySelector( '.components-notice__content' );

describe( 'Custom icons tab', () => {
	beforeEach( () => apiFetch.mockReset() );

	it( 'lists and searches the custom icons and picks one', () => {
		const { onChange, onClose } = setup(
			{ icons: [ LOGO, STAR ], canManage: false },
			'custom:star'
		);
		expect(
			screen.getByRole( 'button', { name: 'Star' } )
		).toHaveAttribute( 'aria-pressed', 'true' );
		fireEvent.change( screen.getByRole( 'searchbox' ), {
			target: { value: 'lo' },
		} );
		expect(
			screen.queryByRole( 'button', { name: 'Star' } )
		).not.toBeInTheDocument();
		fireEvent.click( screen.getByRole( 'button', { name: 'Logo' } ) );
		expect( onChange ).toHaveBeenCalledWith( 'custom:logo' );
		expect( onClose ).toHaveBeenCalled();
	} );

	it( 'shows no management without the right', () => {
		setup( { icons: [ LOGO ], canManage: false } );
		expect( screen.queryByText( 'Upload SVG' ) ).not.toBeInTheDocument();
		expect(
			screen.queryByRole( 'button', { name: 'Delete Logo' } )
		).not.toBeInTheDocument();
	} );

	it( 'explains an empty library', () => {
		setup( { icons: [], canManage: true } );
		expect(
			screen.getByText( 'No custom icons yet.' )
		).toBeInTheDocument();
	} );

	it( 'uploads a file and picks the new icon', async () => {
		apiFetch.mockResolvedValueOnce( STAR );
		const { onChange, onClose } = setup( {
			icons: [ LOGO ],
			canManage: true,
		} );
		const input = document.querySelector( 'input[type="file"]' );
		expect( input ).toHaveAttribute( 'accept', '.svg,image/svg+xml' );
		const svg = '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>';
		await act( async () => {
			fireEvent.change( input, {
				target: {
					files: [
						new File( [ svg ], 'Star.SVG', {
							type: 'image/svg+xml',
						} ),
					],
				},
			} );
			await new Promise( ( resolve ) => setTimeout( resolve, 10 ) );
		} );
		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/custom-icons',
			method: 'POST',
			data: { label: 'Star', svg },
		} );
		expect( store.getCustomIcons() ).toEqual( [ LOGO, STAR ] );
		expect( onChange ).toHaveBeenCalledWith( 'custom:star' );
		expect( onClose ).toHaveBeenCalled();
	} );

	it( 'shows upload errors', async () => {
		apiFetch.mockRejectedValueOnce( {
			code: 'webora_svg_invalid',
			message: 'This file is not a valid SVG image.',
		} );
		const { onChange } = setup( { icons: [], canManage: true } );
		await act( async () => {
			fireEvent.change( document.querySelector( 'input[type="file"]' ), {
				target: { files: [ new File( [ 'x' ], 'x.svg' ) ] },
			} );
			await new Promise( ( resolve ) => setTimeout( resolve, 10 ) );
		} );
		expect( notice() ).toHaveTextContent(
			'This file is not a valid SVG image.'
		);
		expect( onChange ).not.toHaveBeenCalled();
	} );

	it( 'renames an icon', async () => {
		apiFetch.mockResolvedValueOnce( { ...LOGO, label: 'Brand' } );
		setup( { icons: [ LOGO ], canManage: true } );
		fireEvent.click(
			screen.getByRole( 'button', { name: 'Rename Logo' } )
		);
		fireEvent.change( screen.getByLabelText( 'Icon name' ), {
			target: { value: 'Brand' },
		} );
		await act( async () =>
			fireEvent.click( screen.getByRole( 'button', { name: 'Save' } ) )
		);
		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/custom-icons/logo',
			method: 'PATCH',
			data: { label: 'Brand' },
		} );
		expect( store.getCustomIcons()[ 0 ].label ).toBe( 'Brand' );
		expect( screen.getByText( 'Brand' ) ).toBeInTheDocument();
	} );

	it( 'deletes an icon after confirmation', async () => {
		apiFetch.mockResolvedValue( { deleted: true, slug: 'logo' } );
		setup( { icons: [ LOGO, STAR ], canManage: true } );

		window.confirm = jest.fn( () => false );
		fireEvent.click(
			screen.getByRole( 'button', { name: 'Delete Logo' } )
		);
		expect( window.confirm ).toHaveBeenCalledWith(
			expect.stringContaining(
				'Blocks that use this icon will show no icon.'
			)
		);
		expect( apiFetch ).not.toHaveBeenCalled();

		window.confirm = jest.fn( () => true );
		await act( async () =>
			fireEvent.click(
				screen.getByRole( 'button', { name: 'Delete Logo' } )
			)
		);
		expect( apiFetch ).toHaveBeenCalledWith( {
			path: '/webora-blocks/v1/custom-icons/logo',
			method: 'DELETE',
		} );
		expect( store.getCustomIcons() ).toEqual( [ STAR ] );
		expect(
			screen.queryByRole( 'button', { name: 'Logo' } )
		).not.toBeInTheDocument();
	} );
} );

describe( 'Icon picker tabs', () => {
	it( 'opens on the tab of the chosen icon and keeps the lists apart', async () => {
		window.weboraBlocksIconsUrl = '';
		window.weboraBlocksCustomIcons = { canManage: false };
		store.setCustomIcons( [ LOGO ] );
		await act( async () => {
			render(
				<IconPicker
					value="custom:logo"
					onChange={ jest.fn() }
					onClose={ jest.fn() }
				/>
			);
		} );
		expect( screen.getByRole( 'tab', { name: 'Custom' } ) ).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect( screen.getByRole( 'button', { name: 'Logo' } ) ).toBeVisible();

		await act( async () =>
			fireEvent.click( screen.getByRole( 'tab', { name: 'Lucide' } ) )
		);
		expect(
			screen.queryByRole( 'button', { name: 'Logo' } )
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole( 'button', { name: 'custom:logo' } )
		).not.toBeInTheDocument();
	} );
} );
