/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

test.describe( 'Container link', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'the whole card is clickable and inner buttons keep their links', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const card = await requestUtils.createPost( {
			title: 'Card target',
			status: 'publish',
		} );
		const inner = await requestUtils.createPost( {
			title: 'Button target',
			status: 'publish',
		} );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/container',
			attributes: { url: `/?p=${ card.id }` },
			innerBlocks: [
				{
					name: 'webora/heading',
					attributes: { content: 'Card title', level: 3 },
				},
				{ name: 'webora/text', attributes: { content: 'Card text' } },
				{
					name: 'webora/button',
					attributes: { text: 'Inner', url: `/?p=${ inner.id }` },
				},
			],
		} );

		// Inner blocks stay editable: no stretched link in the editor.
		await editor.canvas.getByText( 'Card text' ).click();
		expect(
			await page.evaluate(
				() =>
					window.wp.data
						.select( 'core/block-editor' )
						.getSelectedBlock()?.name
			)
		).toBe( 'webora/text' );

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		await expect( page.locator( 'a a' ) ).toHaveCount( 0 );
		await expect(
			page.getByRole( 'link', { name: 'Card title' } )
		).toHaveCount( 1 );

		// The stretched link covers the text, as intended: click where the text is.
		const text = await page.getByText( 'Card text' ).boundingBox();
		await page.mouse.click(
			text.x + text.width / 2,
			text.y + text.height / 2
		);
		// /?p=ID redirects to the permalink when pretty permalinks are on.
		await expect( page ).toHaveURL( card.link );

		await page.goto( `/?p=${ postId }` );
		await page.getByRole( 'link', { name: 'Inner' } ).click();
		// /?p=ID redirects to the permalink when pretty permalinks are on.
		await expect( page ).toHaveURL( inner.link );

		await page.goto( `/?p=${ postId }` );
		const link = page.locator( '.wb-container__link' );
		await page.getByRole( 'link', { name: 'Inner' } ).focus();
		// The card link is the last element of the card: right after the button.
		await page.keyboard.press( 'Tab' );
		await expect( link ).toBeFocused();
		expect(
			await link.evaluate(
				( element ) => window.getComputedStyle( element ).outlineStyle
			)
		).toBe( 'solid' );
	} );

	test( 'the link is set from the toolbar', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/container',
			innerBlocks: [
				{ name: 'webora/text', attributes: { content: 'Inside' } },
			],
		} );
		await page.evaluate( () => {
			const { select, dispatch } = window.wp.data;
			const [ block ] = select( 'core/block-editor' ).getBlocks();
			dispatch( 'core/block-editor' ).selectBlock( block.clientId );
		} );
		await editor.clickBlockToolbarButton( 'Link' );
		await page
			.getByRole( 'combobox', { name: 'URL' } )
			.fill( 'example.com/card' );
		await page.getByRole( 'button', { name: 'Apply' } ).click();

		const [ block ] = await editor.getBlocks();
		expect( block.attributes.url ).toBe( 'http://example.com/card' );

		await editor.openDocumentSettingsSidebar();
		// Notices are also announced in an a11y live region with the same text.
		await expect(
			page.locator( '.components-notice__content' )
		).toHaveText(
			'Add a link label or a heading: without them screen readers read out the address.'
		);
	} );
} );
