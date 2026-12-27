/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import { createRegistry, RegistryProvider } from '@wordpress/data';

/**
 * Internal dependencies
 */
import {
	LayoutPanels,
	PaginationPanel,
	QueryPanel,
} from '../../../src/blocks/loop/inspector';
import { DEFAULT_QUERY } from '../../../src/blocks/loop/query';

// Stable results: useSelect compares them between calls.
const POST_TYPES = [
	{ slug: 'post', name: 'Posts', viewable: true },
	{ slug: 'page', name: 'Pages', viewable: true },
	{ slug: 'attachment', name: 'Media', viewable: true },
	{ slug: 'wp_block', name: 'Patterns', viewable: false },
];
const NONE = [];

function setup( query ) {
	const registry = createRegistry();
	registry.registerStore( 'core', {
		reducer: ( state = {} ) => state,
		selectors: {
			getPostTypes: () => POST_TYPES,
			getTaxonomies: () => NONE,
			getEntityRecords: () => NONE,
		},
	} );
	const onChange = jest.fn();
	render(
		<RegistryProvider value={ registry }>
			<QueryPanel query={ query } onChange={ onChange } />
		</RegistryProvider>
	);
	return onChange;
}

describe( 'QueryPanel', () => {
	it( 'offers viewable post types and changes the query', () => {
		const onChange = setup( DEFAULT_QUERY );
		const type = screen.getByRole( 'combobox', { name: 'Post type' } );
		expect( [ ...type.options ].map( ( option ) => option.value ) ).toEqual(
			[ 'post', 'page' ]
		);
		fireEvent.change( type, { target: { value: 'page' } } );
		expect( onChange ).toHaveBeenCalledWith( {
			postType: 'page',
			terms: {},
		} );
	} );

	it( 'hides the query settings when the page query is inherited', () => {
		const onChange = setup( { ...DEFAULT_QUERY, inherit: true } );
		expect(
			screen.queryByRole( 'combobox', { name: 'Post type' } )
		).not.toBeInTheDocument();
		fireEvent.click(
			screen.getByRole( 'checkbox', {
				name: 'Inherit query from template',
			} )
		);
		expect( onChange ).toHaveBeenCalledWith( { inherit: false } );
	} );
} );

describe( 'PaginationPanel', () => {
	function panel( attributes ) {
		const setAttributes = jest.fn();
		render(
			<PaginationPanel
				attributes={ { emptyText: '', moreText: '', ...attributes } }
				setAttributes={ setAttributes }
			/>
		);
		return setAttributes;
	}

	it( 'offers the load more button', () => {
		const setAttributes = panel( { pagination: 'none' } );
		fireEvent.change(
			screen.getByRole( 'combobox', { name: 'Pagination' } ),
			{ target: { value: 'load-more' } }
		);
		expect( setAttributes ).toHaveBeenCalledWith( {
			pagination: 'load-more',
		} );
		expect(
			screen.queryByRole( 'textbox', { name: 'Button text' } )
		).not.toBeInTheDocument();
	} );

	it( 'sets the button text of load more', () => {
		const setAttributes = panel( { pagination: 'load-more' } );
		fireEvent.change(
			screen.getByRole( 'textbox', { name: 'Button text' } ),
			{ target: { value: 'More posts' } }
		);
		expect( setAttributes ).toHaveBeenCalledWith( {
			moreText: 'More posts',
		} );
	} );
} );

describe( 'LayoutPanels', () => {
	it( 'leaves layout and pagination to the slider', () => {
		render(
			<LayoutPanels
				attributes={ { pagination: 'numbers' } }
				setAttributes={ jest.fn() }
				inSlider
			/>
		);
		expect(
			screen.getByText( 'Layout and navigation are set on the slider.' )
		).toBeInTheDocument();
		expect(
			screen.queryByRole( 'combobox', { name: 'Pagination' } )
		).not.toBeInTheDocument();
	} );
} );
