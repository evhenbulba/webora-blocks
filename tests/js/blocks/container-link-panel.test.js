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
	ContainerLinkPanel,
	hasHeading,
} from '../../../src/blocks/container/link-panel';

// A registry with only the selector the panel reads from the block editor.
function setup( attributes, blocks = [] ) {
	const registry = createRegistry();
	registry.registerStore( 'core/block-editor', {
		reducer: ( state = {} ) => state,
		selectors: { getBlocks: () => blocks },
	} );
	const setAttributes = jest.fn();
	render(
		<RegistryProvider value={ registry }>
			<ContainerLinkPanel
				attributes={ attributes }
				setAttributes={ setAttributes }
				clientId="a"
			/>
		</RegistryProvider>
	);
	return setAttributes;
}

const WARNING =
	'Add a link label or a heading: without them screen readers read out the address.';

// Notices are also announced in an a11y live region that outlives a test.
const warning = () =>
	document.querySelector( '.components-notice__content' )?.textContent;

describe( 'ContainerLinkPanel', () => {
	it( 'is hidden without a link', () => {
		setup( { url: '' } );
		expect(
			screen.queryByRole( 'textbox', { name: 'Link label' } )
		).not.toBeInTheDocument();
	} );

	it( 'edits the label and warns when there is no name', () => {
		const setAttributes = setup( { url: '/a', linkLabel: '' } );
		expect( warning() ).toBe( WARNING );
		fireEvent.change(
			screen.getByRole( 'textbox', { name: 'Link label' } ),
			{
				target: { value: 'Read more' },
			}
		);
		expect( setAttributes ).toHaveBeenCalledWith( {
			linkLabel: 'Read more',
		} );
	} );

	it( 'does not warn with a label or a heading', () => {
		setup( { url: '/a', linkLabel: 'Read more' } );
		expect( warning() ).toBeUndefined();
	} );

	it( 'finds headings in nested blocks', () => {
		const heading = ( attributes = {} ) => ( {
			name: 'webora/heading',
			attributes,
			innerBlocks: [],
		} );
		expect(
			hasHeading( [
				{
					name: 'webora/container',
					attributes: {},
					innerBlocks: [ heading() ],
				},
			] )
		).toBe( true );
		expect(
			hasHeading( [
				{ name: 'core/heading', attributes: {}, innerBlocks: [] },
			] )
		).toBe( true );
		expect( hasHeading( [ heading( { tagName: 'p' } ) ] ) ).toBe( false );
		expect( hasHeading( [] ) ).toBe( false );
	} );
} );
