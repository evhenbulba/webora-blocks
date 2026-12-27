/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

// Padding per device: 40px desktop, 30px tablet, 20px phone.
const CONTAINER =
	'<!-- wp:webora/container {"wbStyle":{"version":1,"values":{"padding":{"desktop":{"top":"40px"},"tablet":{"top":"30px"},"mobile":{"top":"20px"}}}}} -->' +
	'<div class="wp-block-webora-container"><!-- wp:paragraph --><p>Inside</p><!-- /wp:paragraph --></div>' +
	'<!-- /wp:webora/container -->';

const TABS =
	'<!-- wp:webora/tabs {"accordionOn":"mobile"} --><div class="wp-block-webora-tabs">' +
	[ 'First', 'Second' ]
		.map(
			( title ) =>
				`<!-- wp:webora/tab {"title":"${ title }"} --><div class="wp-block-webora-tab"><!-- wp:paragraph --><p>Panel ${ title }</p><!-- /wp:paragraph --></div><!-- /wp:webora/tab -->`
		)
		.join( '' ) +
	'</div><!-- /wp:webora/tabs -->';

const SLIDER =
	'<!-- wp:webora/slider --><div class="wp-block-webora-slider"><div class="wb-slider__track">' +
	[ 1, 2, 3, 4 ]
		.map(
			( n ) =>
				`<!-- wp:webora/slide --><div class="wp-block-webora-slide"><!-- wp:paragraph --><p>Slide ${ n }</p><!-- /wp:paragraph --></div><!-- /wp:webora/slide -->`
		)
		.join( '' ) +
	'</div></div><!-- /wp:webora/slider -->';

const paddingTop = ( locator ) =>
	locator.evaluate(
		( element ) => window.getComputedStyle( element ).paddingTop
	);

async function setBreakpoints( requestUtils, values ) {
	const { revision } = await requestUtils.rest( {
		path: '/webora-blocks/v1/breakpoints',
	} );
	return requestUtils.rest( {
		method: 'POST',
		path: '/webora-blocks/v1/breakpoints',
		data: { ...values, revision },
	} );
}

const DEFAULTS = { tablet: 1024, mobile: 767 };

test.describe( 'Breakpoints', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test.afterEach( async ( { requestUtils } ) => {
		await setBreakpoints( requestUtils, DEFAULTS );
	} );

	test( 'site styles follow the saved breakpoints', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await admin.visitAdminPage( 'admin.php', 'page=webora-blocks' );
		await page.getByRole( 'tab', { name: 'Breakpoints' } ).click();
		await page.getByLabel( 'Tablet — up to (px)' ).fill( '900' );
		await page.getByLabel( 'Phone — up to (px)' ).fill( '600' );
		await expect(
			page.getByText(
				'Desktop: from 901px · Tablet: 601–900px · Phone: up to 600px'
			)
		).toBeVisible();
		await page.getByRole( 'button', { name: 'Save breakpoints' } ).click();
		await expect(
			page.locator( '.components-notice__content' )
		).toContainText( 'Breakpoints saved.' );

		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: CONTAINER,
		} );
		const container = page.locator( '.wp-block-webora-container' );
		for ( const [ width, padding ] of [
			[ 950, '40px' ],
			[ 850, '30px' ],
			[ 650, '30px' ],
			[ 550, '20px' ],
		] ) {
			await page.setViewportSize( { width, height: 800 } );
			await page.goto( `/?p=${ id }` );
			expect( await paddingTop( container ), `${ width }px` ).toBe(
				padding
			);
		}
	} );

	test( 'tabs and slider arrows follow the breakpoints', async ( {
		page,
		requestUtils,
	} ) => {
		await setBreakpoints( requestUtils, { tablet: 900, mobile: 600 } );
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: TABS + SLIDER,
		} );
		const arrow = page.locator( '.wb-slider__arrow--next' );
		const position = () =>
			arrow.evaluate(
				( element ) => window.getComputedStyle( element ).position
			);

		await page.setViewportSize( { width: 650, height: 800 } );
		await page.goto( `/?p=${ id }` );
		await expect( page.getByRole( 'tablist' ) ).toBeVisible();
		await expect( page.locator( '.wb-tabs__toggle' ).first() ).toBeHidden();
		expect( await position() ).toBe( 'absolute' );

		await page.setViewportSize( { width: 550, height: 800 } );
		await expect( page.getByRole( 'tablist' ) ).toBeHidden();
		await page.getByRole( 'button', { name: 'Second' } ).click();
		await expect( page.getByText( 'Panel Second' ) ).toBeVisible();
		await expect( page.getByText( 'Panel First' ) ).toBeHidden();
		expect( await position() ).toBe( 'static' );
	} );

	// The ends of the allowed ranges too: the editor previews Tablet 778px and
	// Mobile 358px wide on WordPress 6.6, 781px and 479px on 7.1.
	for ( const values of [
		DEFAULTS,
		{ tablet: 900, mobile: 600 },
		{ tablet: 781, mobile: 480 },
		{ tablet: 1600, mobile: 777 },
	] ) {
		test( `the editor previews tablet and phone styles (${ values.tablet } / ${ values.mobile })`, async ( {
			admin,
			editor,
			page,
			requestUtils,
		} ) => {
			await setBreakpoints( requestUtils, values );
			await admin.createNewPost();
			await editor.setContent( CONTAINER );
			const container = editor.canvas.locator(
				'.wp-block-webora-container'
			);
			for ( const [ device, padding ] of [
				[ 'Tablet', '30px' ],
				[ 'Mobile', '20px' ],
			] ) {
				await page.evaluate(
					( type ) =>
						window.wp.data
							.dispatch( 'core/editor' )
							.setDeviceType( type ),
					device
				);
				await expect
					.poll( () => paddingTop( container ), { message: device } )
					.toBe( padding );
			}
		} );
	}

	test( 'the design file carries the breakpoints', async ( {
		requestUtils,
	} ) => {
		await setBreakpoints( requestUtils, { tablet: 900, mobile: 600 } );
		const file = await requestUtils.rest( {
			path: '/webora-blocks/v1/design-export',
		} );
		expect( file.breakpoints ).toEqual( { tablet: 900, mobile: 600 } );

		await setBreakpoints( requestUtils, DEFAULTS );
		const preview = await requestUtils.rest( {
			method: 'POST',
			path: '/webora-blocks/v1/design-import/preview',
			data: { data: file, decisions: { breakpoints: 'replace' } },
		} );
		expect( preview.breakpoints[ 0 ].status ).toBe( 'conflict' );
		await requestUtils.rest( {
			method: 'POST',
			path: '/webora-blocks/v1/design-import',
			data: {
				data: file,
				decisions: { breakpoints: 'replace' },
				base: preview.base,
			},
		} );
		const saved = await requestUtils.rest( {
			path: '/webora-blocks/v1/breakpoints',
		} );
		expect( saved ).toMatchObject( { tablet: 900, mobile: 600 } );
	} );
} );
