/**
 * WordPress dependencies
 */
import {
	createBlock,
	registerBlockType,
	serialize,
	unregisterBlockType,
} from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import tabs from '../../../src/blocks/tabs/settings';
import tab from '../../../src/blocks/tab/settings';
import text from '../../../src/blocks/text/settings';
import { hiddenPanelsCss } from '../../../src/blocks/tabs/editor-helpers';
import { childOfSelection } from '../../../src/editor/selection';

describe( 'webora/tabs', () => {
	beforeAll( () => {
		registerBlockType( text.metadata, text.settings );
		registerBlockType( tabs.metadata, tabs.settings );
		registerBlockType( tab.metadata, tab.settings );
	} );
	afterAll( () => {
		unregisterBlockType( 'webora/tab' );
		unregisterBlockType( 'webora/tabs' );
		unregisterBlockType( 'webora/text' );
	} );

	it( 'saves panels and keeps titles in the block comments', () => {
		const html = serialize(
			createBlock( 'webora/tabs', {}, [
				createBlock( 'webora/tab', { title: 'One' }, [
					createBlock( 'webora/text', { content: 'A' } ),
				] ),
			] )
		);
		expect( html ).toContain( '<!-- wp:webora/tabs -->' );
		expect( html ).toContain(
			'<div class="wp-block-webora-tabs"><!-- wp:webora/tab {"title":"One"} -->\n<div class="wp-block-webora-tab"><!-- wp:webora/text -->'
		);
		expect( html ).not.toContain( 'tablist' );
	} );

	it( 'declares the list, tab, panel and accordion header parts', () => {
		const { parts } = tabs.metadata.supports.webora;
		expect( Object.keys( parts ) ).toEqual( [
			'list',
			'tab',
			'panel',
			'toggle',
		] );
		expect( parts.tab.states.active ).toBe(
			' > .wb-tabs__list > .wb-tabs__tab[aria-selected="true"]'
		);
		expect( parts.toggle.states.active ).toBe(
			' > .wb-tabs__toggle[aria-expanded="true"]'
		);
	} );

	it( 'turns into an accordion on no screen by default', () => {
		expect( tabs.metadata.attributes.accordionOn ).toEqual( {
			type: 'string',
			enum: [ 'none', 'mobile', 'tablet' ],
			default: 'none',
		} );
	} );
} );

describe( 'tabs editor helpers', () => {
	it( 'finds the tab that holds the selection', () => {
		expect(
			childOfSelection( [ 'root', 'tabs', 'tab-2', 'text' ], 'tabs' )
		).toBe( 'tab-2' );
		expect( childOfSelection( [ 'root', 'tabs', 'tab-1' ], 'tabs' ) ).toBe(
			'tab-1'
		);
		expect( childOfSelection( [ 'root', 'tabs' ], 'tabs' ) ).toBeNull();
		expect( childOfSelection( [ 'other' ], 'tabs' ) ).toBeNull();
	} );

	it( 'hides every panel but the active one', () => {
		expect( hiddenPanelsCss( 'tabs', 'tab-2' ) ).toBe(
			'.editor-styles-wrapper [id="block-tabs"] > .wp-block-webora-tab:not([id="block-tab-2"]){display:none}'
		);
		expect( hiddenPanelsCss( 'tabs', null ) ).toBe( '' );
	} );
} );
