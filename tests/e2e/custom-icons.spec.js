/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const PATH = '/webora-blocks/v1/custom-icons';

// A colored logo with a script and an event handler that must not survive.
const SVG =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 16" onload="alert(1)">' +
	'<script>alert(1)</script>' +
	'<path d="M0 0h32v16H0z" fill="#ff0000"/>' +
	'</svg>';

async function clearIcons( requestUtils ) {
	const icons = await requestUtils.rest( { path: PATH } );
	for ( const icon of icons ) {
		await requestUtils.rest( {
			method: 'DELETE',
			path: `${ PATH }/${ icon.slug }`,
		} );
	}
}

async function openPicker( page, editor ) {
	await editor.openDocumentSettingsSidebar();
	await page
		.getByRole( 'region', { name: 'Editor settings' } )
		.getByRole( 'button', { name: /Replace icon|Choose icon/ } )
		.click();
	const dialog = page.getByRole( 'dialog', { name: 'Choose icon' } );
	await dialog.getByRole( 'tab', { name: 'Custom' } ).click();
	return dialog;
}

test.describe( 'Custom icons', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
		await clearIcons( requestUtils );
	} );

	test.afterEach( async ( { requestUtils } ) => {
		await clearIcons( requestUtils );
	} );

	test( 'an uploaded SVG becomes a safe icon in the color of the text', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'webora/icon' } );
		const dialog = await openPicker( page, editor );
		await expect(
			dialog.getByText( 'No custom icons yet.' )
		).toBeVisible();
		await dialog.locator( 'input[type="file"]' ).setInputFiles( {
			name: 'brand.svg',
			mimeType: 'image/svg+xml',
			buffer: Buffer.from( SVG ),
		} );
		await expect( dialog ).toBeHidden();
		await expect(
			editor.canvas.locator( '.wp-block-webora-icon svg.wb-icon--custom' )
		).toBeVisible();
		const [ block ] = await editor.getBlocks();
		expect( block.attributes.icon ).toBe( 'custom:brand' );

		await editor.insertBlock( {
			name: 'webora/button',
			attributes: { text: 'Go', icon: 'custom:brand' },
		} );
		const postId = await editor.publishPost();

		await page.goto( `/?p=${ postId }` );
		const icon = page.locator( '.wp-block-webora-icon svg' );
		await expect( icon ).toHaveClass( 'wb-icon wb-icon--custom' );
		await expect( icon ).toHaveAttribute( 'viewBox', '0 0 32 16' );
		await expect( icon ).toHaveAttribute( 'fill', 'currentColor' );
		await expect( icon ).not.toHaveAttribute( 'onload' );
		const { html, fill, color } = await icon.evaluate( ( svg ) => ( {
			html: svg.innerHTML,
			fill: window.getComputedStyle( svg.querySelector( 'path' ) ).fill,
			color: window.getComputedStyle( svg ).color,
		} ) );
		// The script is gone and the red fill follows the text color.
		expect( html ).toBe(
			'<path d="M0 0h32v16H0z" fill="currentColor"></path>'
		);
		expect( fill ).toBe( color );
		await expect(
			page.locator( '.wp-block-webora-button svg.wb-icon--custom' )
		).toHaveCount( 1 );
	} );

	test( 'a deleted icon leaves the block without an icon', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const icon = await requestUtils.rest( {
			method: 'POST',
			path: PATH,
			data: { label: 'Logo', svg: SVG },
		} );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/icon',
			attributes: { icon: `custom:${ icon.slug }` },
		} );
		const dialog = await openPicker( page, editor );
		page.once( 'dialog', ( confirm ) => confirm.accept() );
		await dialog.getByRole( 'button', { name: 'Delete Logo' } ).click();
		await expect(
			dialog.getByText( 'No custom icons yet.' )
		).toBeVisible();
		await dialog.getByRole( 'button', { name: 'Close' } ).click();
		const postId = await editor.publishPost();

		await admin.editPost( postId );
		// Without an icon the block has no size: count it instead.
		await expect(
			editor.canvas.locator( '[data-type="webora/icon"]' )
		).toHaveCount( 1 );
		await expect(
			editor.canvas.locator( '.block-editor-warning' )
		).toHaveCount( 0 );
		await page.goto( `/?p=${ postId }` );
		await expect( page.locator( '.wp-block-webora-icon' ) ).toHaveCount(
			1
		);
		await expect( page.locator( '.wp-block-webora-icon svg' ) ).toHaveCount(
			0
		);
	} );

	test( 'authors pick custom icons but do not manage them', async ( {
		baseURL,
		browser,
		requestUtils,
	} ) => {
		await requestUtils.rest( {
			method: 'POST',
			path: PATH,
			data: { label: 'Logo', svg: SVG },
		} );
		const username = `author${ Date.now() }`;
		const user = await requestUtils.createUser( {
			username,
			email: `${ username }@example.com`,
			password: 'password',
			roles: [ 'author' ],
		} );
		// Without the saved administrator session of the test config.
		const context = await browser.newContext( {
			baseURL,
			storageState: { cookies: [], origins: [] },
		} );
		const page = await context.newPage();
		try {
			await page.goto( '/wp-login.php' );
			await page.locator( '#user_login' ).fill( username );
			await page.locator( '#user_pass' ).fill( 'password' );
			await page.locator( '#wp-submit' ).click();
			await page.goto( '/wp-admin/post-new.php' );
			// A new user sees the welcome guide, and it can open late.
			const guide = page
				.getByRole( 'dialog' )
				.filter( { hasText: /Welcome to the (block )?editor/ } );
			await page.addLocatorHandler( guide, () =>
				guide.getByRole( 'button', { name: 'Close' } ).click()
			);
			await page.waitForFunction( () => window.wp?.blocks );
			await page.evaluate( () => {
				const { dispatch } = window.wp.data;
				dispatch( 'core/block-editor' ).insertBlocks(
					window.wp.blocks.createBlock( 'webora/icon' )
				);
			} );
			await page
				.getByRole( 'region', { name: 'Editor settings' } )
				.getByRole( 'button', { name: 'Replace icon' } )
				.click();
			const dialog = page.getByRole( 'dialog', { name: 'Choose icon' } );
			await dialog.getByRole( 'tab', { name: 'Custom' } ).click();
			await expect(
				dialog.getByRole( 'button', { name: 'Logo', exact: true } )
			).toBeVisible();
			await expect( dialog.getByText( 'Upload SVG' ) ).toHaveCount( 0 );
			await expect(
				dialog.getByRole( 'button', { name: 'Delete Logo' } )
			).toHaveCount( 0 );
		} finally {
			await context.close();
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/users/${ user.id }`,
				params: { force: true, reassign: 1 },
			} );
		}
	} );
} );
