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

test.describe( 'Heading and Text', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test.beforeEach( async ( { admin } ) => {
		await admin.createNewPost();
	} );

	test( 'heading level, alignment and responsive font size survive save and reload', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'webora/heading',
			attributes: { content: 'Hello' },
		} );
		await editor.clickBlockToolbarButton( 'Change level' );
		await page.getByRole( 'menuitem', { name: 'Heading 3' } ).click();
		await editor.clickBlockToolbarButton( 'Align text' );
		await page
			.getByRole( 'menuitemradio', { name: 'Align text center' } )
			.click();

		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		// Settings holds the Dynamic data panel; font size is in Styles.
		await sidebar.getByRole( 'tab', { name: 'Styles' } ).click();
		await sidebar
			.getByRole( 'textbox', { name: 'Font size' } )
			.fill( '40px' );
		await sidebar.getByRole( 'button', { name: 'Mobile' } ).first().click();
		await sidebar
			.getByRole( 'textbox', { name: 'Font size' } )
			.fill( '24px' );
		await sidebar
			.getByRole( 'button', { name: 'Desktop' } )
			.first()
			.click();

		const postId = await editor.publishPost();
		await page.reload();
		await expect(
			editor.canvas.locator( '.block-editor-warning' )
		).toHaveCount( 0 );
		const [ block ] = await editor.getBlocks();
		expect( block.attributes.level ).toBe( 3 );
		expect( block.attributes.wbStyle.values ).toEqual( {
			textAlign: { desktop: 'center' },
			fontSize: { desktop: '40px', mobile: '24px' },
		} );

		await page.goto( `/?p=${ postId }` );
		const heading = page.locator( 'h3.wp-block-webora-heading' );
		await page.setViewportSize( { width: 1280, height: 900 } );
		expect( await computed( heading, 'font-size' ) ).toBe( '40px' );
		expect( await computed( heading, 'text-align' ) ).toBe( 'center' );
		await page.setViewportSize( { width: 375, height: 800 } );
		expect( await computed( heading, 'font-size' ) ).toBe( '24px' );
	} );

	test( 'heading without settings matches the theme heading', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				'<!-- wp:webora/heading --><h2 class="wp-block-webora-heading">Mine</h2><!-- /wp:webora/heading -->' +
				'<!-- wp:heading --><h2 class="wp-block-heading">Core</h2><!-- /wp:heading -->',
		} );
		await page.goto( `/?p=${ id }` );
		const mine = page.getByRole( 'heading', { name: 'Mine' } );
		const core = page.getByRole( 'heading', { name: 'Core' } );
		for ( const property of [
			'font-size',
			'font-family',
			'font-weight',
		] ) {
			expect( await computed( mine, property ) ).toBe(
				await computed( core, property )
			);
		}
	} );

	test( 'Enter in the middle of text leaves a core paragraph tail', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'webora/text',
			attributes: { content: 'Hello world' },
		} );
		await editor.canvas.locator( '.wp-block-webora-text' ).click();
		await page.keyboard.press( 'End' );
		for ( let i = 0; i < 5; i++ ) {
			await page.keyboard.press( 'ArrowLeft' );
		}
		await page.keyboard.press( 'Enter' );
		const blocks = await editor.getBlocks();
		expect( blocks.map( ( block ) => block.name ) ).toEqual( [
			'webora/text',
			'core/paragraph',
		] );
	} );

	test( 'container typography is inherited by core paragraphs', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				'<!-- wp:webora/container {"wbStyle":{"version":1,"values":{"color":{"desktop":"#ff0000"},"fontSize":{"desktop":"30px"}}}} -->' +
				'<div class="wp-block-webora-container"><!-- wp:paragraph --><p>Inherited</p><!-- /wp:paragraph --></div>' +
				'<!-- /wp:webora/container -->',
		} );
		await page.goto( `/?p=${ id }` );
		const paragraph = page.getByText( 'Inherited', { exact: true } );
		expect( await computed( paragraph, 'color' ) ).toBe( 'rgb(255, 0, 0)' );
		expect( await computed( paragraph, 'font-size' ) ).toBe( '30px' );
	} );

	test( 'container typography is inherited by core paragraphs in the editor', async ( {
		editor,
	} ) => {
		await editor.insertBlock( {
			name: 'webora/container',
			attributes: {
				wbStyle: {
					version: 1,
					values: {
						color: { desktop: '#ff0000' },
						fontSize: { desktop: '30px' },
					},
				},
			},
			innerBlocks: [
				{
					name: 'core/paragraph',
					attributes: { content: 'Inherited' },
				},
			],
		} );
		const paragraph = editor.canvas.getByText( 'Inherited', {
			exact: true,
		} );
		await expect
			.poll( () => computed( paragraph, 'color' ) )
			.toBe( 'rgb(255, 0, 0)' );
		expect( await computed( paragraph, 'font-size' ) ).toBe( '30px' );
	} );
} );
