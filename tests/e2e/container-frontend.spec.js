/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const CONTENT =
	'<!-- wp:webora/container {"tagName":"section","wbStyle":{"version":1,"values":{"display":{"desktop":"flex"},"padding":{"desktop":{"top":"24px"}},"overlayColor":{"desktop":"rgba(0, 0, 0, 0.5)"}}}} -->' +
	'<section class="wp-block-webora-container"><!-- wp:paragraph --><p>Inside</p><!-- /wp:paragraph --></section>' +
	'<!-- /wp:webora/container -->';

const computed = ( locator, property ) =>
	locator.evaluate(
		( element, name ) =>
			window.getComputedStyle( element ).getPropertyValue( name ),
		property
	);

test.describe( 'Container on the front end', () => {
	let postId;

	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		( { id: postId } = await requestUtils.createPost( {
			content: CONTENT,
			status: 'publish',
		} ) );
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
		await requestUtils.deleteAllPosts();
	} );

	test( 'block theme prints styles in the head and no plugin JS', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.activateTheme( 'twentytwentyfour' );
		await page.goto( `/?p=${ postId }` );
		await expect(
			page.locator( 'head style[id^="webora-blocks-styles-"]' )
		).toHaveCount( 1 );
		await expect(
			page.locator( 'script[src*="webora-blocks"]' )
		).toHaveCount( 0 );
		const section = page.locator( 'section.wp-block-webora-container' );
		expect( await computed( section, 'display' ) ).toBe( 'flex' );
		expect( await computed( section, 'padding-top' ) ).toBe( '24px' );
		await expect( section ).toHaveClass( /wb-has-overlay/ );
		expect(
			await section.evaluate(
				( element ) =>
					window.getComputedStyle( element, '::before' )
						.backgroundColor
			)
		).toBe( 'rgba(0, 0, 0, 0.5)' );
	} );

	test( 'classic theme prints styles late and they still apply', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.activateTheme( 'twentytwentyone' );
		await page.goto( `/?p=${ postId }` );
		await expect(
			page.locator( 'style[id^="webora-blocks-styles-"]' )
		).toHaveCount( 1 );
		expect(
			await computed(
				page.locator( 'section.wp-block-webora-container' ),
				'display'
			)
		).toBe( 'flex' );
	} );

	test( 'content stays readable when the plugin is deactivated', async ( {
		page,
		requestUtils,
	} ) => {
		await requestUtils.deactivatePlugin( 'webora-blocks' );
		await page.goto( `/?p=${ postId }` );
		await expect( page.getByText( 'Inside' ) ).toBeVisible();
		await expect(
			page.locator( 'style[id^="webora-blocks-styles-"]' )
		).toHaveCount( 0 );
	} );
} );
