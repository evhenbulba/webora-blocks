/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const computed = ( locator, property ) =>
	locator.evaluate(
		( element, name ) =>
			window.getComputedStyle( element ).getPropertyValue( name ),
		property
	);

const item = ( title, open = false ) =>
	`<!-- wp:webora/accordion-item${
		open ? ' {"open":true}' : ''
	} --><details${
		open ? ' open' : ''
	} class="wp-block-webora-accordion-item"><summary class="wp-block-webora-accordion-item__header"><span class="wp-block-webora-accordion-item__title">${ title }</span></summary><div class="wp-block-webora-accordion-item__content"><!-- wp:webora/text --><p class="wp-block-webora-text">Answer to ${ title }</p><!-- /wp:webora/text --></div></details><!-- /wp:webora/accordion-item -->`;

const accordion = ( attributes, inner ) =>
	`<!-- wp:webora/accordion ${ JSON.stringify(
		attributes
	) } --><div class="wp-block-webora-accordion">${ inner }</div><!-- /wp:webora/accordion -->`;

const tabs = ( titles, attributes ) =>
	`<!-- wp:webora/tabs${
		attributes ? ' ' + JSON.stringify( attributes ) : ''
	} --><div class="wp-block-webora-tabs">${ titles
		.map(
			( title ) =>
				`<!-- wp:webora/tab ${ JSON.stringify( {
					title,
				} ) } --><div class="wp-block-webora-tab"><!-- wp:webora/text --><p class="wp-block-webora-text">Panel ${ title }</p><!-- /wp:webora/text --></div><!-- /wp:webora/tab -->`
		)
		.join( '' ) }</div><!-- /wp:webora/tabs -->`;

const RED_OPEN_HEADER = {
	version: 1,
	values: {
		display: { desktop: 'flex' },
		flexDirection: { desktop: 'column' },
		gap: { desktop: { row: '8px', column: '8px' } },
	},
	parts: {
		header: { states: { open: { color: { desktop: '#ff0000' } } } },
	},
};

test.describe( 'Accordion and tabs', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'the accordion opens one item at a time without scripts', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: accordion(
				{},
				item( 'One', true ) + item( 'Two' ) + item( 'Three' )
			),
		} );
		await page.goto( `/?p=${ id }` );
		const items = page.locator( '.wp-block-webora-accordion-item' );
		await expect( items.nth( 0 ) ).toHaveAttribute( 'open', '' );
		await expect( page.locator( 'details[open]' ) ).toHaveCount( 1 );

		await page.getByText( 'Two', { exact: true } ).click();
		await expect( items.nth( 1 ) ).toHaveAttribute( 'open', '' );
		await expect( page.locator( 'details[open]' ) ).toHaveCount( 1 );

		await page.locator( 'summary' ).nth( 2 ).focus();
		await page.keyboard.press( 'Enter' );
		await expect( items.nth( 2 ) ).toHaveAttribute( 'open', '' );
		await expect( page.locator( 'details[open]' ) ).toHaveCount( 1 );

		await expect(
			items.nth( 0 ).locator( '.wb-accordion__icon svg' )
		).toHaveCount( 1 );
		await expect(
			page.locator( 'script[src*="build/blocks/"]' )
		).toHaveCount( 0 );
		await expect(
			page.locator( 'script[type="application/ld+json"]' )
		).toHaveCount( 0 );
	} );

	test( 'centered accordions and tabs keep their width', async ( {
		page,
		requestUtils,
	} ) => {
		const column = {
			version: 1,
			values: {
				display: { desktop: 'flex' },
				flexDirection: { desktop: 'column' },
			},
		};
		const centered = {
			version: 1,
			values: {
				maxWidth: { desktop: '500px' },
				margin: { desktop: { left: 'auto', right: 'auto' } },
			},
		};
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			title: 'Centered',
			content: `<!-- wp:webora/container ${ JSON.stringify( {
				wbStyle: column,
			} ) } --><div class="wp-block-webora-container">${ accordion(
				{ wbStyle: centered },
				item( 'One' ) + item( 'Two' )
			) }${ tabs( [ 'A', 'Longer name' ], {
				wbStyle: centered,
			} ) }</div><!-- /wp:webora/container -->`,
		} );
		await page.goto( `/?p=${ id }` );
		const list = page.locator( '.wp-block-webora-accordion' );
		const header = list.locator( 'summary' ).first();
		expect( await computed( list, 'width' ) ).toBe( '500px' );
		await header.click();
		expect( await computed( list, 'width' ) ).toBe( '500px' );
		await header.click();
		expect( await computed( list, 'width' ) ).toBe( '500px' );

		const tabList = page.locator( '.wp-block-webora-tabs' );
		expect( await computed( tabList, 'width' ) ).toBe( '500px' );
		await page.getByRole( 'tab', { name: 'Longer name' } ).click();
		expect( await computed( tabList, 'width' ) ).toBe( '500px' );
	} );

	test( 'a part state styles the open header on the site and in the editor', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: accordion(
				{ wbStyle: RED_OPEN_HEADER },
				item( 'One', true ) + item( 'Two' )
			),
		} );
		await page.goto( `/?p=${ id }` );
		const headers = page.locator( 'summary' );
		expect( await computed( headers.nth( 0 ), 'color' ) ).toBe(
			'rgb(255, 0, 0)'
		);
		expect( await computed( headers.nth( 1 ), 'color' ) ).not.toBe(
			'rgb(255, 0, 0)'
		);

		await admin.editPost( id );
		const header = editor.canvas
			.locator( '.wp-block-webora-accordion-item__header' )
			.first();
		await expect
			.poll( () => computed( header, 'color' ) )
			.toBe( 'rgb(255, 0, 0)' );
	} );

	test( 'the Styles tab edits a part in its own state', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'webora/accordion' } );
		await page.evaluate( () => {
			const { select, dispatch } = window.wp.data;
			const [ block ] = select( 'core/block-editor' ).getBlocks();
			dispatch( 'core/block-editor' ).selectBlock( block.clientId );
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar.getByRole( 'tab', { name: 'Styles' } ).click();
		await sidebar
			.getByRole( 'combobox', { name: 'Style element' } )
			.selectOption( 'header' );
		for ( const state of [ 'Normal', 'Hover', 'Focus', 'Open' ] ) {
			await expect(
				sidebar.getByRole( 'button', { name: state, exact: true } )
			).toBeVisible();
		}
		await sidebar
			.getByRole( 'button', { name: 'Open', exact: true } )
			.click();
		await sidebar
			.getByRole( 'group', { name: 'Text color' } )
			.getByRole( 'option' )
			.first()
			.click();

		const [ block ] = await editor.getBlocks();
		expect(
			block.attributes.wbStyle.parts.header.states.open.color
		).toEqual( {
			desktop: expect.stringMatching( /^var:preset\|color\|/ ),
		} );
		expect( block.attributes.wbStyle.values.display ).toEqual( {
			desktop: 'flex',
		} );
	} );

	test( 'FAQ schema prints one FAQPage', async ( { page, requestUtils } ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				accordion( { faq: true }, item( 'One' ) + item( 'Two' ) ) +
				accordion( { faq: true }, item( 'Three' ) ),
		} );
		await page.goto( `/?p=${ id }` );
		const scripts = page.locator( 'script[type="application/ld+json"]' );
		await expect( scripts ).toHaveCount( 1 );
		const data = JSON.parse( await scripts.textContent() );
		expect( data[ '@type' ] ).toBe( 'FAQPage' );
		expect( data.mainEntity.map( ( entry ) => entry.name ) ).toEqual( [
			'One',
			'Two',
			'Three',
		] );
		expect( data.mainEntity[ 0 ].acceptedAnswer.text ).toContain(
			'Answer to One'
		);
	} );

	test( 'tabs switch with the mouse, arrows and a page search', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: tabs( [ 'First', 'Second', 'Third' ] ),
		} );
		await page.goto( `/?p=${ id }` );
		await expect(
			page.locator( 'script[src*="build/blocks/tabs/view.js"]' )
		).toHaveCount( 1 );
		const list = page.getByRole( 'tablist' );
		const panel = ( name ) => page.getByText( `Panel ${ name }` );
		await expect( panel( 'First' ) ).toBeVisible();
		await expect( panel( 'Second' ) ).toBeHidden();

		await list.getByRole( 'tab', { name: 'Second' } ).click();
		await expect(
			list.getByRole( 'tab', { name: 'Second' } )
		).toHaveAttribute( 'aria-selected', 'true' );
		await expect( panel( 'Second' ) ).toBeVisible();
		await expect( panel( 'First' ) ).toBeHidden();

		await page.keyboard.press( 'ArrowRight' );
		await expect(
			list.getByRole( 'tab', { name: 'Third' } )
		).toBeFocused();
		await expect( panel( 'Third' ) ).toBeVisible();
		await page.keyboard.press( 'Home' );
		await expect(
			list.getByRole( 'tab', { name: 'First' } )
		).toBeFocused();
		await expect(
			page.getByRole( 'tabpanel', { name: 'First' } )
		).toBeVisible();

		await page
			.locator( '.wp-block-webora-tab' )
			.nth( 2 )
			.evaluate( ( element ) =>
				element.dispatchEvent( new Event( 'beforematch' ) )
			);
		await expect(
			list.getByRole( 'tab', { name: 'Third' } )
		).toHaveAttribute( 'aria-selected', 'true' );
	} );

	test( 'on mobile the tab list scrolls in one row', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: tabs(
				[ 1, 2, 3, 4, 5, 6 ].map(
					( n ) => `A rather long tab title ${ n }`
				)
			),
		} );
		await page.setViewportSize( { width: 375, height: 800 } );
		await page.goto( `/?p=${ id }` );
		const list = page.locator( '.wb-tabs__list' );
		const { scrolls, rows } = await list.evaluate( ( element ) => ( {
			scrolls: element.scrollWidth > element.clientWidth,
			rows: new Set(
				Array.from( element.children ).map( ( tab ) => tab.offsetTop )
			).size,
		} ) );
		expect( scrolls ).toBe( true );
		expect( rows ).toBe( 1 );
	} );

	test( 'tabs turn into an accordion on phones', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				tabs( [ 'First', 'Second', 'Third' ], {
					accordionOn: 'mobile',
				} ) + tabs( [ 'Plain', 'Other' ] ),
		} );
		await page.setViewportSize( { width: 375, height: 800 } );
		await page.goto( `/?p=${ id }` );
		const narrow = page.locator( '.wp-block-webora-tabs' ).first();
		const plain = page.locator( '.wp-block-webora-tabs' ).nth( 1 );
		const panel = ( name ) => page.getByText( `Panel ${ name }` );
		const header = ( name ) =>
			narrow.getByRole( 'button', { name, exact: true } );

		await expect( narrow.getByRole( 'tablist' ) ).toBeHidden();
		await expect( header( 'First' ) ).toHaveAttribute(
			'aria-expanded',
			'true'
		);
		await expect( panel( 'First' ) ).toBeVisible();
		await expect(
			page.getByRole( 'region', { name: 'First' } )
		).toBeVisible();
		await expect( panel( 'Second' ) ).toBeHidden();

		await header( 'Second' ).click();
		await expect( panel( 'Second' ) ).toBeVisible();
		await expect( panel( 'First' ) ).toBeHidden();
		await expect( header( 'First' ) ).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		// Tabs without the setting stay tabs on phones.
		await expect( plain.getByRole( 'tablist' ) ).toBeVisible();
		await expect( plain.locator( '.wb-tabs__toggle' ) ).toHaveCount( 0 );

		// Wider screens show tabs with the same panel selected.
		await page.setViewportSize( { width: 1280, height: 800 } );
		await expect( header( 'Second' ) ).toBeHidden();
		await expect(
			narrow.getByRole( 'tab', { name: 'Second' } )
		).toHaveAttribute( 'aria-selected', 'true' );
		await expect(
			page.getByRole( 'tabpanel', { name: 'Second' } )
		).toBeVisible();
	} );

	test( 'inserted blocks save without validation errors', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'webora/accordion' } );
		await editor.insertBlock( { name: 'webora/tabs' } );
		await expect( editor.canvas.locator( '.wb-tabs__tab' ) ).toHaveCount(
			3
		);
		const postId = await editor.publishPost();
		await admin.editPost( postId );
		await expect(
			editor.canvas.locator( '[data-type="webora/accordion"]' )
		).toBeVisible();
		await expect(
			editor.canvas.locator( '.block-editor-warning' )
		).toHaveCount( 0 );

		await page.goto( `/?p=${ postId }` );
		await expect( page.locator( 'details' ) ).toHaveCount( 3 );
		await expect( page.getByRole( 'tab' ) ).toHaveCount( 3 );
	} );
} );
