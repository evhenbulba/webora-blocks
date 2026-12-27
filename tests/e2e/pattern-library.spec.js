/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const openLibrary = async ( page ) => {
	await page
		.getByRole( 'region', { name: 'Editor top bar' } )
		.getByRole( 'button', { name: 'Options' } )
		.click();
	const item = page.getByRole( 'menuitem', { name: 'Webora Library' } );
	// WordPress 7.2 moved plugin items to the Panels submenu.
	const panels = page.getByRole( 'menuitem', { name: 'Panels' } );
	await expect( item.or( panels ) ).toBeVisible();
	if ( await panels.isVisible() ) {
		await panels.click();
	}
	await item.click();
	return page.getByRole( 'dialog', { name: 'Webora Library' } );
};

test.describe( 'Pattern library', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
		await requestUtils.deleteAllPosts();
		await requestUtils.deleteAllPages();
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
		await requestUtils.deleteAllPages();
		await requestUtils.deleteAllBlocks();
	} );

	test( 'every Webora pattern opens without block validation errors', async ( {
		admin,
		page,
	} ) => {
		await admin.createNewPost();
		const result = await page.evaluate( async () => {
			const patterns = await window.wp.apiFetch( {
				path: '/wp/v2/block-patterns/patterns',
			} );
			const webora = patterns.filter( ( { name } ) =>
				name.startsWith( 'webora-blocks/' )
			);
			const invalid = [];
			const walk = ( blocks, name ) =>
				blocks.forEach( ( block ) => {
					if ( ! block.isValid ) {
						invalid.push( `${ name }: ${ block.name }` );
					}
					walk( block.innerBlocks, name );
				} );
			webora.forEach( ( { name, content } ) =>
				walk( window.wp.blocks.parse( content ), name )
			);
			return { count: webora.length, invalid };
		} );
		expect( result.count ).toBe( 37 );
		expect( result.invalid ).toEqual( [] );
	} );

	test( 'opens from the Options menu, searches and inserts a pattern', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		const dialog = await openLibrary( page );
		await dialog
			.getByRole( 'searchbox', { name: 'Search patterns' } )
			.fill( 'pricing' );
		await dialog
			.getByRole( 'button', { name: 'Insert Pricing: three plans' } )
			.click();
		await expect( dialog ).toBeHidden();
		await expect( page.locator( '.components-snackbar' ) ).toContainText(
			'Pattern "Pricing: three plans" inserted.'
		);

		const blocks = await editor.getBlocks();
		expect( blocks.map( ( { name } ) => name ) ).toEqual( [
			'webora/container',
		] );
		const selected = await page.evaluate( () => {
			const store = window.wp.data.select( 'core/block-editor' );
			return (
				store.getSelectedBlockClientId() === store.getBlockOrder()[ 0 ]
			);
		} );
		expect( selected ).toBe( true );
	} );

	test( 'opens from the command palette and lists My patterns', async ( {
		admin,
		page,
		pageUtils,
		requestUtils,
	} ) => {
		await requestUtils.rest( {
			method: 'POST',
			path: '/wp/v2/blocks',
			data: {
				title: 'My footer',
				status: 'publish',
				content:
					'<!-- wp:paragraph --><p>Footer</p><!-- /wp:paragraph -->',
				meta: { wp_pattern_sync_status: 'unsynced' },
			},
		} );
		await admin.createNewPost();
		await pageUtils.pressKeys( 'primary+k' );
		await page
			.getByRole( 'combobox', { name: 'Search commands and settings' } )
			.fill( 'Webora' );
		await page
			.getByRole( 'option', { name: 'Open Webora Library' } )
			.click();
		const dialog = page.getByRole( 'dialog', { name: 'Webora Library' } );
		await dialog.getByRole( 'button', { name: 'My patterns' } ).click();
		await expect(
			dialog.getByRole( 'button', { name: 'Insert My footer' } )
		).toBeVisible();
	} );

	test( 'sections render on the site', async ( { page, requestUtils } ) => {
		for ( let i = 1; i <= 3; i++ ) {
			await requestUtils.createPost( {
				title: `Pattern post ${ i }`,
				status: 'publish',
			} );
		}
		const patterns = await requestUtils.rest( {
			path: '/wp/v2/block-patterns/patterns',
		} );
		const content = [
			'webora-blocks/hero-split',
			'webora-blocks/posts-grid',
		]
			.map(
				( name ) =>
					patterns.find( ( pattern ) => pattern.name === name )
						.content
			)
			.join( '\n\n' );
		const { link } = await requestUtils.createPage( {
			title: 'Patterns page',
			status: 'publish',
			content,
		} );

		await page.goto( link );
		await expect(
			page.getByRole( 'heading', {
				name: 'Launch faster with pages that convert',
			} )
		).toBeVisible();
		await expect(
			page.getByRole( 'link', { name: 'Start for free' } )
		).toBeVisible();
		const illustration = page.locator(
			'img[src*="assets/patterns/hero.svg"]'
		);
		await expect( illustration ).toBeVisible();
		expect(
			await illustration.evaluate( ( img ) => img.naturalWidth )
		).toBeGreaterThan( 0 );
		await expect( page.locator( '.wb-loop__item' ) ).toHaveCount( 3 );
	} );

	test( 'new pages offer the Webora page patterns', async ( {
		admin,
		page,
	} ) => {
		await admin.visitAdminPage( 'post-new.php', 'post_type=page' );
		const modal = page.getByRole( 'dialog', { name: 'Choose a pattern' } );
		await expect(
			modal.getByRole( 'option', { name: 'Landing page' } )
		).toBeVisible();
	} );
} );
