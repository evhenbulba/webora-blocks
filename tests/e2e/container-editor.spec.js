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

test.describe( 'Container in the editor', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test.beforeEach( async ( { admin } ) => {
		await admin.createNewPost();
	} );

	test( 'grid and responsive padding survive save, reload and match the front end', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'webora/container',
			innerBlocks: [ 1, 2, 3 ].map( ( n ) => ( {
				name: 'core/paragraph',
				attributes: { content: `Item ${ n }` },
			} ) ),
		} );
		await editor.selectBlocks(
			editor.canvas.locator( '[data-type="webora/container"]' )
		);
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'combobox', { name: 'Display' } )
			.selectOption( 'grid' );
		await page.getByRole( 'button', { name: '3 columns' } ).click();

		await page.getByRole( 'tab', { name: 'Styles' } ).click();
		await page.getByRole( 'textbox', { name: 'Padding' } ).fill( '40px' );
		await page
			.getByRole( 'region', { name: 'Editor settings' } )
			.getByRole( 'button', { name: 'Mobile' } )
			.first()
			.click();
		await page.getByRole( 'textbox', { name: 'Padding' } ).fill( '12px' );
		await page
			.getByRole( 'region', { name: 'Editor settings' } )
			.getByRole( 'button', { name: 'Desktop' } )
			.first()
			.click();

		const container = editor.canvas.locator(
			'[data-type="webora/container"]'
		);
		await expect
			.poll( () => computed( container, 'display' ) )
			.toBe( 'grid' );
		await expect
			.poll( () => computed( container, 'padding-top' ) )
			.toBe( '40px' );
		await expect( container.locator( ':scope > style' ) ).toHaveCount( 0 );

		const postId = await editor.publishPost();
		await page.reload();
		await expect(
			editor.canvas.locator( '.block-editor-warning' )
		).toHaveCount( 0 );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes.wbStyle.values.padding ).toEqual( {
			desktop: {
				top: '40px',
				right: '40px',
				bottom: '40px',
				left: '40px',
			},
			mobile: {
				top: '12px',
				right: '12px',
				bottom: '12px',
				left: '12px',
			},
		} );

		await page.goto( `/?p=${ postId }` );
		const front = page.locator( '.wp-block-webora-container' );
		await page.setViewportSize( { width: 1280, height: 900 } );
		expect( await computed( front, 'display' ) ).toBe( 'grid' );
		expect(
			( await computed( front, 'grid-template-columns' ) ).split( ' ' )
		).toHaveLength( 3 );
		expect( await computed( front, 'padding-top' ) ).toBe( '40px' );
		await page.setViewportSize( { width: 900, height: 900 } );
		expect( await computed( front, 'padding-top' ) ).toBe( '40px' );
		await page.setViewportSize( { width: 375, height: 800 } );
		expect( await computed( front, 'padding-top' ) ).toBe( '12px' );
	} );

	test( 'an empty container offers layouts and keeps its other styles', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'webora/container',
			attributes: {
				wbStyle: {
					version: 1,
					values: { maxWidth: { desktop: '900px' } },
				},
			},
		} );
		const picker = editor.canvas.getByRole( 'group', {
			name: 'Choose a layout',
		} );
		await picker.getByRole( 'button', { name: '3 columns' } ).click();
		await expect( picker ).toBeHidden();
		const container = editor.canvas.locator(
			'[data-type="webora/container"]'
		);
		await expect( container ).toBeFocused();
		await expect
			.poll( () => computed( container, 'display' ) )
			.toBe( 'grid' );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes.wbStyle.values ).toMatchObject( {
			maxWidth: { desktop: '900px' },
			display: { desktop: 'grid' },
			gridTemplateColumns: {
				desktop: 'repeat(3, 1fr)',
				tablet: 'repeat(2, 1fr)',
				mobile: '1fr',
			},
		} );
		await expect(
			container.getByRole( 'button', { name: 'Add block' } )
		).toBeVisible();

		await page.keyboard.press( 'ControlOrMeta+z' );
		await picker.getByRole( 'button', { name: 'Skip' } ).click();
		await expect( picker ).toBeHidden();
		await expect(
			container.getByRole( 'button', { name: 'Add block' } )
		).toBeVisible();
	} );

	test( 'switching flex and grid keeps inner blocks and grid settings', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'webora/container',
			attributes: {
				wbStyle: {
					version: 1,
					values: {
						display: { desktop: 'grid' },
						gridTemplateColumns: { desktop: 'repeat(2, 1fr)' },
					},
				},
			},
			innerBlocks: [
				{ name: 'core/paragraph', attributes: { content: 'Kept' } },
			],
		} );
		await editor.selectBlocks(
			editor.canvas.locator( '[data-type="webora/container"]' )
		);
		await editor.openDocumentSettingsSidebar();
		const display = page.getByRole( 'combobox', { name: 'Display' } );
		await display.selectOption( 'flex' );
		await display.selectOption( 'grid' );

		const [ block ] = await editor.getBlocks();
		expect( block.innerBlocks ).toHaveLength( 1 );
		expect( block.attributes.wbStyle.values.gridTemplateColumns ).toEqual( {
			desktop: 'repeat(2, 1fr)',
		} );
	} );

	test( 'duplicated containers share one class and one CSS rule', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'webora/container',
			attributes: {
				wbStyle: {
					version: 1,
					values: { minHeight: { desktop: '120px' } },
				},
			},
			innerBlocks: [
				{
					name: 'webora/container',
					attributes: {
						wbStyle: {
							version: 1,
							values: { display: { desktop: 'flex' } },
						},
					},
				},
			],
		} );
		await editor.selectBlocks(
			editor.canvas.locator( '[data-type="webora/container"]' ).first()
		);
		await editor.clickBlockOptionsMenuItem( 'Duplicate' );
		const postId = await editor.publishPost();

		await page.goto( `/?p=${ postId }` );
		const classes = await page
			.locator( 'body .wp-block-webora-container' )
			.evaluateAll( ( elements ) =>
				elements.map(
					( element ) =>
						element.className.match( /wb-[0-9a-f]{8}/ )?.[ 0 ]
				)
			);
		expect( classes ).toHaveLength( 4 );
		expect( classes[ 0 ] ).toBe( classes[ 2 ] );
		expect( classes[ 1 ] ).toBe( classes[ 3 ] );

		const html = await page.content();
		expect( html.split( `.${ classes[ 0 ] }{` ) ).toHaveLength( 2 );
	} );
} );
