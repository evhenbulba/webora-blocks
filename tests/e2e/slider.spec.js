/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const slider = ( count, attributes = {} ) =>
	`<!-- wp:webora/slider ${ JSON.stringify(
		attributes
	) } --><div class="wp-block-webora-slider"><div class="wb-slider__track">${ Array.from(
		{ length: count },
		( _, i ) =>
			`<!-- wp:webora/slide --><div class="wp-block-webora-slide"><!-- wp:webora/text --><p class="wp-block-webora-text">Slide ${
				i + 1
			}</p><!-- /wp:webora/text --></div><!-- /wp:webora/slide -->`
	).join( '' ) }</div></div><!-- /wp:webora/slider -->`;

const scrollLeft = ( track ) =>
	track.evaluate( ( element ) => Math.abs( element.scrollLeft ) );

const activeDot = ( page ) =>
	page
		.locator( '.wb-slider__dot' )
		.evaluateAll( ( dots ) =>
			dots.findIndex(
				( dot ) => dot.getAttribute( 'aria-current' ) === 'true'
			)
		);

test.describe( 'Slider', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'shows three slides on desktop and loops with the arrows', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: slider( 6, { label: 'Reviews' } ),
		} );
		await page.goto( `/?p=${ id }` );
		const region = page.getByRole( 'region', { name: 'Reviews' } );
		await expect( region ).toHaveAttribute(
			'aria-roledescription',
			'carousel'
		);
		const track = page.locator( '.wb-slider__track' );
		const { trackWidth, slideWidth } = await track.evaluate(
			( element ) => ( {
				trackWidth: element.clientWidth,
				slideWidth:
					element.firstElementChild.getBoundingClientRect().width,
			} )
		);
		expect(
			Math.abs( slideWidth - ( trackWidth - 2 * 24 ) / 3 )
		).toBeLessThan( 2 );
		await expect( page.locator( '.wb-slider__dot' ) ).toHaveCount( 4 );
		expect( await activeDot( page ) ).toBe( 0 );

		const next = page.getByRole( 'button', { name: 'Next slide' } );
		await next.click();
		await expect.poll( () => activeDot( page ) ).toBe( 1 );
		expect( await scrollLeft( track ) ).toBeGreaterThan( 0 );
		await next.click();
		await expect.poll( () => activeDot( page ) ).toBe( 2 );
		await next.click();
		await expect.poll( () => activeDot( page ) ).toBe( 3 );
		await next.click();
		await expect.poll( () => activeDot( page ) ).toBe( 0 );
		await expect.poll( () => scrollLeft( track ) ).toBeLessThan( 1 );

		await page.getByRole( 'button', { name: 'Go to slide 3' } ).click();
		await expect.poll( () => activeDot( page ) ).toBe( 2 );
	} );

	test( 'shows one slide on phones', async ( { page, requestUtils } ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: slider( 6 ),
		} );
		await page.setViewportSize( { width: 375, height: 800 } );
		await page.goto( `/?p=${ id }` );
		const track = page.locator( '.wb-slider__track' );
		const { trackWidth, slideWidth } = await track.evaluate(
			( element ) => ( {
				trackWidth: element.clientWidth,
				slideWidth:
					element.firstElementChild.getBoundingClientRect().width,
			} )
		);
		expect( Math.abs( slideWidth - trackWidth ) ).toBeLessThan( 2 );
		await expect( page.locator( '.wb-slider__dot' ) ).toHaveCount( 6 );
	} );

	test( 'autoplay moves the slides until it is paused', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: slider( 6, { autoplay: true, interval: 2000 } ),
		} );
		// The test config asks for reduced motion: autoplay waits for Play.
		await page.goto( `/?p=${ id }` );
		await expect(
			page.getByRole( 'button', { name: 'Play' } )
		).toBeVisible();
		await expect( page.locator( '.wb-slider__track' ) ).toHaveAttribute(
			'aria-live',
			'polite'
		);

		await page.emulateMedia( { reducedMotion: 'no-preference' } );
		await page.reload();
		const track = page.locator( '.wb-slider__track' );
		await expect( track ).toHaveAttribute( 'aria-live', 'off' );
		await expect
			.poll( () => scrollLeft( track ), { timeout: 5000 } )
			.toBeGreaterThan( 0 );

		const pause = page.locator( '.wb-slider__pause' );
		await expect( pause ).toHaveAttribute( 'aria-label', 'Pause' );
		await pause.click();
		await expect( pause ).toHaveAttribute( 'aria-label', 'Play' );
		await page.mouse.move( 0, 0 );
		// Let a smooth scroll that was under way finish.
		await page.waitForTimeout( 1000 );
		const stopped = await scrollLeft( track );
		await page.waitForTimeout( 3000 );
		expect( await scrollLeft( track ) ).toBe( stopped );
		await expect( track ).toHaveAttribute( 'aria-live', 'polite' );
	} );

	test( 'works as a scrollable strip without the script', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: slider( 6 ),
		} );
		await page.route( '**/build/blocks/slider/view.js*', ( route ) =>
			route.abort()
		);
		await page.goto( `/?p=${ id }` );
		await expect( page.locator( '.wb-slider__controls' ) ).toBeHidden();
		const track = page.locator( '.wb-slider__track' );
		await track.evaluate( ( element ) => element.scrollBy( 500, 0 ) );
		await expect.poll( () => scrollLeft( track ) ).toBeGreaterThan( 0 );
	} );

	test( 'styles the active dot as a part', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: slider( 6, {
				wbStyle: {
					version: 1,
					parts: {
						dot: {
							states: {
								active: {
									backgroundColor: { desktop: '#ff0000' },
								},
							},
						},
					},
				},
			} ),
		} );
		await page.goto( `/?p=${ id }` );
		const dots = page.locator( '.wb-slider__dot' );
		await expect( dots.first() ).toHaveCSS(
			'background-color',
			'rgb(255, 0, 0)'
		);
		await expect( dots.nth( 1 ) ).not.toHaveCSS(
			'background-color',
			'rgb(255, 0, 0)'
		);
	} );

	test( 'the editor adds slides and saves without validation errors', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'webora/slider' } );
		const slides = editor.canvas.locator( '.wp-block-webora-slide' );
		await expect( slides ).toHaveCount( 3 );
		await editor.canvas
			.getByRole( 'button', { name: 'Add slide' } )
			.click();
		await expect( slides ).toHaveCount( 4 );

		await page.evaluate( () => {
			const { select, dispatch } = window.wp.data;
			const [ block ] = select( 'core/block-editor' ).getBlocks();
			dispatch( 'core/block-editor' ).selectBlock( block.clientId );
		} );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar
			.getByRole( 'textbox', { name: 'Slides per view' } )
			.fill( '2' );
		const track = editor.canvas.locator( '.wb-slider__track' );
		await expect
			.poll( () =>
				track.evaluate(
					( element ) =>
						element.firstElementChild.getBoundingClientRect()
							.width /
						( element.clientWidth - 24 )
				)
			)
			.toBeCloseTo( 0.5, 1 );

		const postId = await editor.publishPost();
		await admin.editPost( postId );
		await expect(
			editor.canvas.locator( '[data-type="webora/slider"]' )
		).toBeVisible();
		await expect(
			editor.canvas.locator( '.block-editor-warning' )
		).toHaveCount( 0 );

		await page.goto( `/?p=${ postId }` );
		await expect(
			page.locator( '[aria-roledescription="slide"]' )
		).toHaveCount( 4 );
		await expect( page.locator( '.wb-slider__dot' ) ).toHaveCount( 3 );
	} );
} );
