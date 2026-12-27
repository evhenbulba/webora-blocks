/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const opacity = ( locator ) =>
	locator.evaluate(
		( element ) => window.getComputedStyle( element ).opacity
	);

const entrance = ( desktop, mobile ) => ( {
	version: 1,
	values: { entrance: { desktop, ...( mobile ? { mobile } : {} ) } },
} );

async function publish( admin, editor, wbStyle ) {
	await admin.createNewPost();
	await editor.insertBlock( {
		name: 'webora/spacer',
		attributes: {
			wbStyle: { version: 1, values: { height: { desktop: '1500px' } } },
		},
	} );
	await editor.insertBlock( {
		name: 'webora/text',
		attributes: { content: 'Animated', wbStyle },
	} );
	return editor.publishPost();
}

// Blocks without Settings panels show their styles without tabs.
async function openStyles( page, editor ) {
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
	const tab = sidebar.getByRole( 'tab', { name: 'Styles' } );
	if ( await tab.count() ) {
		await tab.click();
	}
	return sidebar;
}

test.describe( 'Entrance animations', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'a block below the fold appears when scrolled into view', async ( {
		admin,
		editor,
		page,
	} ) => {
		const postId = await publish(
			admin,
			editor,
			entrance( { effect: 'fade-up', duration: 300 } )
		);
		// The @wordpress/scripts Playwright config emulates reduced motion.
		await page.emulateMedia( { reducedMotion: 'no-preference' } );
		await page.goto( `/?p=${ postId }` );
		await expect(
			page.locator( 'script[src*="build/entrance/index.js"]' )
		).toHaveCount( 1 );
		const text = page.locator( '.wp-block-webora-text' );
		await expect( text ).toHaveClass( /wb-has-entrance/ );
		await expect( text ).not.toHaveClass( /is-entered/ );
		expect( await opacity( text ) ).toBe( '0' );

		await text.scrollIntoViewIfNeeded();
		await expect( text ).toHaveClass( /is-entered/ );
		await expect.poll( () => opacity( text ) ).toBe( '1' );
	} );

	test( 'reduced motion and a mobile "none" keep the block visible', async ( {
		admin,
		editor,
		page,
	} ) => {
		const postId = await publish(
			admin,
			editor,
			entrance( { effect: 'fade' }, { effect: 'none' } )
		);
		const text = page.locator( '.wp-block-webora-text' );

		await page.emulateMedia( { reducedMotion: 'reduce' } );
		await page.goto( `/?p=${ postId }` );
		expect( await opacity( text ) ).toBe( '1' );

		await page.emulateMedia( { reducedMotion: 'no-preference' } );
		await page.setViewportSize( { width: 375, height: 800 } );
		await page.goto( `/?p=${ postId }` );
		expect( await opacity( text ) ).toBe( '1' );
	} );

	test( 'pages without animations load no entrance assets', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/text',
			attributes: { content: 'Static' },
		} );
		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		expect( await page.content() ).not.toContain( 'build/entrance' );
	} );

	test( 'the editor never hides blocks and previews the animation', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/text',
			attributes: {
				content: 'Preview',
				wbStyle: entrance( { effect: 'zoom-in', duration: 1000 } ),
			},
		} );
		const block = editor.canvas.locator( '.wp-block-webora-text' );
		expect( await opacity( block ) ).toBe( '1' );

		const sidebar = await openStyles( page, editor );
		await sidebar.getByRole( 'button', { name: 'Animation' } ).click();
		await sidebar.getByRole( 'button', { name: 'Play' } ).click();
		await expect( block ).toHaveClass( /is-entered/ );
		await expect( block ).not.toHaveClass( /is-entered/, {
			timeout: 3000,
		} );
	} );
} );
