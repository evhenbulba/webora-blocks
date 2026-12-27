/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import { createRegistry, RegistryProvider } from '@wordpress/data';

/**
 * Internal dependencies
 */
import { ContainerLinkPanel } from '../../../src/blocks/container/link-panel';

describe( 'dynamic link of a container', () => {
	it( 'shows the link label for a dynamic address', () => {
		const registry = createRegistry();
		registry.registerStore( 'core/block-editor', {
			reducer: ( state = {} ) => state,
			selectors: { getBlocks: () => [] },
		} );
		render(
			<RegistryProvider value={ registry }>
				<ContainerLinkPanel
					attributes={ {
						url: '',
						wbDynamic: { url: { source: 'post-permalink' } },
					} }
					setAttributes={ jest.fn() }
					clientId="a"
				/>
			</RegistryProvider>
		);
		expect(
			screen.getByRole( 'textbox', { name: 'Link label' } )
		).toBeInTheDocument();
	} );
} );
