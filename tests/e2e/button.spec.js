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

const button = ( attributes, html ) =>
	`<!-- wp:webora/button ${ JSON.stringify( attributes ) } -->${ html }<!-- /wp:webora/button -->`;

test.describe( 'Advanced Button', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'link opens in a new tab and unsafe links are rejected', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await requestUtils.activateTheme( 'twentytwentyfour' );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/button',
			attributes: { text: 'Go' },
		} );

		await editor.clickBlockToolbarButton( 'Link' );
		const urlInput = page.getByRole( 'combobox', { name: 'URL' } );
		await urlInput.fill( 'javascript:alert(1)' );
		await page.getByRole( 'button', { name: 'Apply' } ).click();
		await expect(
			page
				.getByRole( 'alert' )
				.filter( { hasText: 'This link type is not allowed' } )
		).toBeVisible();

		await urlInput.fill( 'example.com' );
		await page.getByRole( 'checkbox', { name: 'Open in new tab' } ).check();
		await page.getByRole( 'button', { name: 'Apply' } ).click();

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		const link = page.locator( 'a.wp-block-webora-button' );
		await expect( link ).toHaveAttribute( 'href', 'http://example.com' );
		await expect( link ).toHaveAttribute( 'target', '_blank' );
		await expect( link ).toHaveAttribute( 'rel', /noopener/ );
	} );

	for ( const theme of [ 'twentytwentyfour', 'twentytwentyone' ] ) {
		test( `outline is transparent in ${ theme }`, async ( {
			page,
			requestUtils,
		} ) => {
			await requestUtils.activateTheme( theme );
			const { id } = await requestUtils.createPost( {
				status: 'publish',
				content: button(
					{ className: 'is-style-outline' },
					'<a class="wp-block-webora-button wp-element-button has-size-medium is-style-outline" href="#x">Outline</a>'
				),
			} );
			await page.goto( `/?p=${ id }` );
			const link = page.locator( 'a.wp-block-webora-button' );
			expect( await computed( link, 'background-color' ) ).toBe(
				'rgba(0, 0, 0, 0)'
			);
			expect( await computed( link, 'border-top-width' ) ).toBe( '2px' );
		} );
	}

	test( 'outline border color can be overridden', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.activateTheme( 'twentytwentyfour' );
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: button(
				{
					className: 'is-style-outline',
					wbStyle: {
						version: 1,
						values: {
							border: { desktop: { top: { color: '#ff0000' } } },
						},
					},
				},
				'<a class="wp-block-webora-button wp-element-button has-size-medium is-style-outline" href="#x">Red</a>'
			),
		} );
		await page.goto( `/?p=${ id }` );
		expect(
			await computed(
				page.locator( 'a.wp-block-webora-button' ),
				'border-top-color'
			)
		).toBe( 'rgb(255, 0, 0)' );
	} );

	test( 'hover background applies', async ( { page, requestUtils } ) => {
		await requestUtils.activateTheme( 'twentytwentyfour' );
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: button(
				{
					wbStyle: {
						version: 1,
						states: {
							hover: { backgroundColor: { desktop: '#ff0000' } },
						},
					},
				},
				'<a class="wp-block-webora-button wp-element-button has-size-medium" href="#x">Hover</a>'
			),
		} );
		await page.goto( `/?p=${ id }` );
		const link = page.locator( 'a.wp-block-webora-button' );
		await link.hover();
		await expect
			.poll( () => computed( link, 'background-color' ) )
			.toBe( 'rgb(255, 0, 0)' );
	} );

	test( 'unsafe href in saved content is removed', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.activateTheme( 'twentytwentyfour' );
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: button(
				{},
				'<a class="wp-block-webora-button wp-element-button has-size-medium" href="javascript:alert(1)">Bad</a>'
			),
		} );
		await page.goto( `/?p=${ id }` );
		await expect(
			page.locator( 'a.wp-block-webora-button' )
		).not.toHaveAttribute( 'href', /.*/ );
	} );
} );

test.describe( 'Advanced Button in the editor', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'user background and outline variant win over theme button styles', async ( {
		admin,
		editor,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/button',
			attributes: {
				text: 'Red',
				wbStyle: {
					version: 1,
					values: { backgroundColor: { desktop: '#ff0000' } },
				},
			},
		} );
		await editor.insertBlock( {
			name: 'webora/button',
			attributes: { text: 'Outline', className: 'is-style-outline' },
		} );
		const buttons = editor.canvas.locator( '.wp-block-webora-button' );
		await expect
			.poll( () => computed( buttons.nth( 0 ), 'background-color' ) )
			.toBe( 'rgb(255, 0, 0)' );
		await expect
			.poll( () => computed( buttons.nth( 1 ), 'background-color' ) )
			.toBe( 'rgba(0, 0, 0, 0)' );
		expect( await computed( buttons.nth( 1 ), 'border-top-width' ) ).toBe(
			'2px'
		);
	} );

	test( 'link rel accepts several values', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/button',
			attributes: { text: 'Go' },
		} );
		await editor.clickBlockToolbarButton( 'Link' );
		await page
			.getByRole( 'textbox', { name: 'Link rel' } )
			.pressSequentially( 'nofollow sponsored' );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes.rel ).toBe( 'nofollow sponsored' );
	} );
} );
