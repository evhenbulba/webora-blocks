/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const ENDPOINT = '/webora-blocks/v1/design-tokens';

const computed = ( locator, property ) =>
	locator.evaluate(
		( element, name ) =>
			window.getComputedStyle( element ).getPropertyValue( name ),
		property
	);

async function setTokens( requestUtils, tokens ) {
	const { revision } = await requestUtils.rest( { path: ENDPOINT } );
	return requestUtils.rest( {
		path: ENDPOINT,
		method: 'PUT',
		data: { tokens, revision },
	} );
}

test.describe( 'Design System', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test.afterEach( async ( { requestUtils } ) => {
		await setTokens( requestUtils, {} );
	} );

	test( 'a color added on the screen is offered in the editor and works on the site', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.visitAdminPage( 'admin.php', 'page=webora-blocks' );
		await page.getByRole( 'button', { name: 'Add token' } ).click();
		await page.getByRole( 'textbox', { name: 'Name' } ).fill( 'Brand Red' );
		await page
			.getByRole( 'textbox', { name: 'Hex color' } )
			.fill( 'ff0000' );
		await page.getByRole( 'button', { name: 'Save token' } ).click();
		await page.getByRole( 'button', { name: 'Save changes' } ).click();
		await expect(
			page.locator( '.components-notice__content' )
		).toHaveText( 'Design tokens saved.' );

		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/text',
			attributes: { content: 'Brand' },
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar.getByRole( 'tab', { name: 'Styles' } ).click();
		await sidebar
			.getByRole( 'button', { name: 'Color', exact: true } )
			.click();
		await sidebar
			.getByRole( 'group', { name: 'Text color' } )
			.getByRole( 'option', { name: 'Brand Red' } )
			.click();
		const [ block ] = await editor.getBlocks();
		expect( block.attributes.wbStyle.values.color ).toEqual( {
			desktop: 'var:preset|color|webora-brand-red',
		} );

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		expect(
			await computed( page.locator( '.wp-block-webora-text' ), 'color' )
		).toBe( 'rgb(255, 0, 0)' );
	} );

	test( 'every style panel opens and a shadow token can be picked', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await setTokens( requestUtils, {
			shadows: [
				{
					slug: 'card',
					name: 'Card',
					shadow: { y: '4px', blur: '12px', color: '#000000' },
				},
			],
		} );
		await admin.createNewPost();
		await editor.insertBlock( { name: 'webora/text' } );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar.getByRole( 'tab', { name: 'Styles' } ).click();
		for ( const name of [ 'Color', 'Spacing', 'Dimensions', 'Border' ] ) {
			await sidebar.getByRole( 'button', { name, exact: true } ).click();
		}
		await sidebar
			.getByRole( 'combobox', { name: 'Shadow' } )
			.selectOption( 'Card' );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes.wbStyle.values.boxShadow ).toEqual( {
			desktop: 'var:preset|shadow|webora-card',
		} );
	} );

	test( 'a generated spacing scale is saved as tokens', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await admin.visitAdminPage( 'admin.php', 'page=webora-blocks' );
		await page.getByRole( 'tab', { name: 'Spacing' } ).click();
		await page.getByText( 'Generate a scale' ).click();
		await page.getByRole( 'button', { name: 'Apply scale' } ).click();
		await page.getByRole( 'button', { name: 'Save changes' } ).click();
		await expect(
			page.locator( '.components-notice__content' )
		).toHaveText( 'Design tokens saved.' );
		const { tokens } = await requestUtils.rest( { path: ENDPOINT } );
		expect( tokens.spacing.map( ( token ) => token.slug ) ).toEqual( [
			'10',
			'20',
			'30',
			'40',
			'50',
		] );
	} );

	test( 'saving from a stale tab reports a conflict', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await admin.visitAdminPage( 'admin.php', 'page=webora-blocks' );
		await setTokens( requestUtils, {
			colors: [ { slug: 'other', name: 'Other', color: '#00ff00' } ],
		} );
		await page.getByRole( 'button', { name: 'Add token' } ).click();
		await page.getByRole( 'textbox', { name: 'Name' } ).fill( 'Mine' );
		await page.getByRole( 'button', { name: 'Save token' } ).click();
		await page.getByRole( 'button', { name: 'Save changes' } ).click();
		await expect(
			page.getByRole( 'button', { name: 'Reload' } )
		).toBeVisible();
	} );

	test( 'tokens reach a classic theme too', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.activateTheme( 'twentytwentyone' );
		await setTokens( requestUtils, {
			colors: [ { slug: 'brand', name: 'Brand', color: '#123456' } ],
		} );
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				'<!-- wp:webora/text {"wbStyle":{"version":1,"values":{"color":{"desktop":"var:preset|color|webora-brand"}}}} --><p class="wp-block-webora-text">Brand</p><!-- /wp:webora/text -->',
		} );
		await page.goto( `/?p=${ id }` );
		expect(
			await computed( page.locator( '.wp-block-webora-text' ), 'color' )
		).toBe( 'rgb(18, 52, 86)' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'other admin screens load no admin bundle', async ( {
		admin,
		page,
	} ) => {
		await admin.visitAdminPage( 'edit.php' );
		await expect( page.locator( '#webora-blocks-admin-css' ) ).toHaveCount(
			0
		);
		await expect(
			page.locator( 'script[src*="build/admin/index.js"]' )
		).toHaveCount( 0 );
	} );
} );
