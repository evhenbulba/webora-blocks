/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * Internal dependencies
 */
import LibraryBrowser from '../../../src/library/library-browser';

jest.mock( '@wordpress/block-editor', () => ( {
	...jest.requireActual( '@wordpress/block-editor' ),
	BlockPreview: () => <div data-testid="preview" />,
} ) );

const CATEGORIES = [
	{ name: 'webora-hero', label: 'Webora: Hero' },
	{ name: 'webora-pricing', label: 'Webora: Pricing' },
];
const PATTERNS = [
	{
		name: 'webora-blocks/hero-centered',
		title: 'Centered hero',
		categories: [ 'webora-hero' ],
		keywords: [],
		content: '',
	},
	{
		name: 'webora-blocks/pricing-three',
		title: 'Pricing: three plans',
		categories: [ 'webora-pricing' ],
		keywords: [ 'plans' ],
		content: '',
	},
];

describe( 'LibraryBrowser', () => {
	it( 'shows the first category, switches categories and searches', () => {
		const onInsert = jest.fn();
		render(
			<LibraryBrowser
				categories={ CATEGORIES }
				patterns={ PATTERNS }
				onInsert={ onInsert }
				onClose={ jest.fn() }
			/>
		);
		expect(
			screen.getByRole( 'dialog', { name: 'Webora Library' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'Insert Centered hero' } )
		).toBeInTheDocument();
		expect(
			screen.queryByRole( 'button', {
				name: 'Insert Pricing: three plans',
			} )
		).not.toBeInTheDocument();

		fireEvent.click(
			screen.getByRole( 'button', { name: 'Webora: Pricing' } )
		);
		fireEvent.click(
			screen.getByRole( 'button', {
				name: 'Insert Pricing: three plans',
			} )
		);
		expect( onInsert ).toHaveBeenCalledWith( PATTERNS[ 1 ] );

		fireEvent.change(
			screen.getByRole( 'searchbox', { name: 'Search patterns' } ),
			{ target: { value: 'nothing' } }
		);
		expect( screen.getByText( 'No patterns found.' ) ).toBeInTheDocument();
	} );

	it( 'renders previews progressively', async () => {
		render(
			<LibraryBrowser
				categories={ CATEGORIES }
				patterns={ PATTERNS }
				onInsert={ jest.fn() }
				onClose={ jest.fn() }
			/>
		);
		expect( await screen.findAllByTestId( 'preview' ) ).toHaveLength( 1 );
	} );
} );
