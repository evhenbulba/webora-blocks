/**
 * External dependencies
 */
const os = require( 'os' );
const path = require( 'path' );

/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const TITLE =
	'<!-- wp:webora/heading {"wbDynamic":{"content":{"source":"post-title"}}} --><h2 class="wp-block-webora-heading"></h2><!-- /wp:webora/heading -->';
const EXCERPT =
	'<!-- wp:webora/text {"wbDynamic":{"content":{"source":"post-excerpt"}}} --><p class="wp-block-webora-text"></p><!-- /wp:webora/text -->';
const IMAGE =
	'<!-- wp:webora/image {"wbDynamic":{"image":{"source":"featured-image"},"url":{"source":"post-permalink"}}} /-->';

const loop = ( attributes ) =>
	`<!-- wp:webora/loop ${ JSON.stringify(
		attributes
	) } --><div class="wp-block-webora-loop">${ IMAGE }${ TITLE }${ EXCERPT }</div><!-- /wp:webora/loop -->`;

test.describe( 'Loop Builder', () => {
	const posts = [];
	let category;
	let media;

	test.beforeAll( async ( { requestUtils, browser } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
		await requestUtils.deleteAllPosts();
		await requestUtils.deleteAllPages();
		const file = path.join( os.tmpdir(), 'webora-e2e-loop.png' );
		const page = await browser.newPage();
		await page.goto( '/' );
		await page.screenshot( { path: file } );
		await page.close();
		media = await requestUtils.uploadMedia( file );
		category = await requestUtils.rest( {
			method: 'POST',
			path: '/wp/v2/categories',
			data: { name: 'Loop picked' },
		} );
		for ( let i = 1; i <= 4; i++ ) {
			posts[ i ] = await requestUtils.rest( {
				method: 'POST',
				path: '/wp/v2/posts',
				data: {
					title: `Loop post ${ i }`,
					excerpt: `Excerpt ${ i }`,
					status: 'publish',
					date: `2026-01-0${ i }T10:00:00`,
					featured_media: media.id,
					categories: i <= 2 ? [ category.id ] : [],
				},
			} );
		}
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllPosts();
		await requestUtils.deleteAllPages();
		await requestUtils.deleteAllMedia();
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/categories/${ category.id }`,
			params: { force: true },
		} );
	} );

	test( 'shows posts in a grid with their data and pages through them', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Loop page',
			status: 'publish',
			content: loop( {
				queryId: 1,
				pagination: 'numbers',
				query: { perPage: 3 },
			} ),
		} );
		await page.setViewportSize( { width: 1200, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
		const grid = page.locator( '.wp-block-webora-loop' );
		const items = grid.locator( '.wb-loop__item' );
		await expect( items ).toHaveCount( 3 );
		await expect( items.first().locator( 'h2' ) ).toHaveText(
			'Loop post 4'
		);
		await expect( items.first().locator( 'p' ) ).toHaveText( 'Excerpt 4' );
		await expect(
			items.first().locator( 'a.wp-block-webora-image__link' )
		).toHaveAttribute( 'href', posts[ 4 ].link );
		await expect( items.first().locator( 'img' ) ).toHaveClass(
			`wp-image-${ media.id }`
		);
		const columns = () =>
			grid.evaluate(
				( element ) =>
					window
						.getComputedStyle( element )
						.gridTemplateColumns.split( ' ' ).length
			);
		expect( await columns() ).toBe( 3 );

		await page
			.getByRole( 'navigation', { name: 'Posts pagination' } )
			.getByRole( 'link', { name: '2' } )
			.click();
		await expect( page ).toHaveURL( /wb-loop-1=2/ );
		await expect( items ).toHaveCount( 1 );
		await expect( items.first().locator( 'h2' ) ).toHaveText(
			'Loop post 1'
		);

		await page.setViewportSize( { width: 375, height: 800 } );
		expect( await columns() ).toBe( 1 );
	} );

	test( 'filters by category', async ( { page, requestUtils } ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Picked page',
			status: 'publish',
			content: loop( {
				queryId: 1,
				query: { terms: { category: [ category.id ] } },
			} ),
		} );
		await page.goto( `/?page_id=${ id }` );
		await expect(
			page.locator( '.wp-block-webora-loop .wb-loop__item h2' )
		).toHaveText( [ 'Loop post 2', 'Loop post 1' ] );
	} );

	test( 'a dynamic heading outside a loop shows the current post', async ( {
		page,
		requestUtils,
	} ) => {
		const post = await requestUtils.createPost( {
			title: 'Own title',
			status: 'publish',
			content:
				'<!-- wp:webora/heading {"wbDynamic":{"content":{"source":"post-title"}}} --><h2 class="wp-block-webora-heading">Static</h2><!-- /wp:webora/heading -->',
		} );
		await page.goto( `/?p=${ post.id }` );
		await expect( page.locator( 'h2.wp-block-webora-heading' ) ).toHaveText(
			'Own title'
		);
		// The editor test below expects the four loop posts only.
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/posts/${ post.id }`,
			params: { force: true },
		} );
	} );

	test( 'load more appends the next page in place', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Load more page',
			status: 'publish',
			content: loop( {
				queryId: 1,
				pagination: 'load-more',
				query: { perPage: 2 },
			} ),
		} );
		await page.goto( `/?page_id=${ id }` );
		const items = page.locator( '.wp-block-webora-loop .wb-loop__item' );
		await expect( items ).toHaveCount( 2 );

		await page
			.getByRole( 'link', { name: 'Load more', exact: true } )
			.click();
		await expect( items ).toHaveCount( 4 );
		await expect( items.locator( 'h2' ) ).toHaveText( [
			'Loop post 4',
			'Loop post 3',
			'Loop post 2',
			'Loop post 1',
		] );
		await expect( items.nth( 2 ) ).toBeFocused();
		await expect( page.getByRole( 'status' ) ).toHaveText(
			'2 more posts loaded.'
		);
		await expect( page ).not.toHaveURL( /wb-loop-1/ );
		await expect(
			page.getByRole( 'link', { name: 'Load more', exact: true } )
		).toHaveCount( 0 );
	} );

	test( 'load more without the script opens the next page', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPage( {
			title: 'Load more without script',
			status: 'publish',
			content: loop( {
				queryId: 1,
				pagination: 'load-more',
				query: { perPage: 2 },
			} ),
		} );
		await page.route( '**/build/loop-more/index.js*', ( route ) =>
			route.abort()
		);
		await page.goto( `/?page_id=${ id }` );
		await page
			.getByRole( 'link', { name: 'Load more', exact: true } )
			.click();
		await expect( page ).toHaveURL( /wb-loop-1=2/ );
		await expect(
			page.locator( '.wp-block-webora-loop .wb-loop__item h2' )
		).toHaveText( [ 'Loop post 2', 'Loop post 1' ] );
	} );

	test( 'loaded cards with an entrance animation become visible', async ( {
		page,
		requestUtils,
	} ) => {
		const animated =
			'<!-- wp:webora/heading {"wbDynamic":{"content":{"source":"post-title"}},"wbStyle":{"version":1,"values":{"entrance":{"desktop":{"effect":"fade-up","duration":300}}}}} --><h2 class="wp-block-webora-heading"></h2><!-- /wp:webora/heading -->';
		const { id } = await requestUtils.createPage( {
			title: 'Load more with entrance',
			status: 'publish',
			content: `<!-- wp:webora/loop ${ JSON.stringify( {
				queryId: 1,
				pagination: 'load-more',
				query: { perPage: 2 },
			} ) } --><div class="wp-block-webora-loop">${ animated }</div><!-- /wp:webora/loop -->`,
		} );
		// The @wordpress/scripts Playwright config emulates reduced motion.
		await page.emulateMedia( { reducedMotion: 'no-preference' } );
		await page.goto( `/?page_id=${ id }` );
		await page
			.getByRole( 'link', { name: 'Load more', exact: true } )
			.click();
		const loaded = page.locator( '.wb-loop__item h2' ).nth( 3 );
		await expect( loaded ).toHaveClass( /wb-has-entrance/ );
		await loaded.scrollIntoViewIfNeeded();
		await expect( loaded ).toHaveClass( /is-entered/ );
		await expect
			.poll( () =>
				loaded.evaluate(
					( element ) => window.getComputedStyle( element ).opacity
				)
			)
			.toBe( '1' );
	} );

	test( 'a slider shows the posts of its Loop Builder as slides', async ( {
		page,
		requestUtils,
	} ) => {
		const inSlider = ( inner ) =>
			`<!-- wp:webora/slider --><div class="wp-block-webora-slider"><div class="wb-slider__track">${ inner }</div></div><!-- /wp:webora/slider -->`;
		const { id } = await requestUtils.createPage( {
			title: 'Posts slider',
			status: 'publish',
			content:
				inSlider( loop( { queryId: 1, pagination: 'numbers' } ) ) +
				inSlider(
					`<!-- wp:webora/slide --><div class="wp-block-webora-slide">${ loop(
						{ queryId: 2, query: { perPage: 2 } }
					) }</div><!-- /wp:webora/slide -->`
				),
		} );
		await page.setViewportSize( { width: 1280, height: 900 } );
		await page.goto( `/?page_id=${ id }` );
		const carousel = page.locator( '.wp-block-webora-slider' ).first();
		const nested = page.locator( '.wp-block-webora-slider' ).nth( 1 );
		const slides = carousel.locator( '[aria-roledescription="slide"]' );
		await expect( slides ).toHaveCount( 4 );
		await expect( slides.first() ).toHaveAttribute(
			'aria-label',
			'1 of 4'
		);
		await expect( slides.first().locator( 'h2' ) ).toHaveText(
			'Loop post 4'
		);
		await expect( carousel.locator( '.wb-loop__pagination' ) ).toHaveCount(
			0
		);
		// Three slides per view by default: two dot positions.
		await expect( carousel.locator( '.wb-slider__dot' ) ).toHaveCount( 2 );
		const track = carousel.locator( '.wb-slider__track' ).first();
		await carousel
			.getByRole( 'button', { name: 'Next slide' } )
			.first()
			.click();
		await expect
			.poll( () => track.evaluate( ( element ) => element.scrollLeft ) )
			.toBeGreaterThan( 0 );

		// A Loop Builder inside a slide stays a grid of cards.
		await expect(
			nested.locator( '.wp-block-webora-loop .wb-loop__item' )
		).toHaveCount( 2 );
		await expect(
			nested.locator( '[aria-roledescription="slide"]' )
		).toHaveCount( 1 );
	} );

	test( 'the slider switches to posts in the editor', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'webora/slider' } );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar
			.getByRole( 'combobox', { name: 'Content' } )
			.selectOption( 'posts' );
		const cards = editor.canvas.locator(
			'.wb-slider__track > .wp-block-webora-loop > .wb-loop__item'
		);
		await expect( cards ).toHaveCount( 4 );
		await expect(
			editor.canvas.locator( '.wp-block-webora-slide' )
		).toHaveCount( 0 );
		await expect(
			editor.canvas.getByRole( 'button', { name: 'Add slide' } )
		).toHaveCount( 0 );
		// Cards sit in one row, three per view.
		const tops = await cards.evaluateAll( ( elements ) =>
			elements.map( ( element ) =>
				Math.round( element.getBoundingClientRect().top )
			)
		);
		expect( new Set( tops ).size ).toBe( 1 );
		const track = editor.canvas.locator( '.wb-slider__track' );
		// Each card is one slide wide (the canvas may use tablet values).
		const { card, slide } = await track.evaluate( ( element ) => {
			const style = window.getComputedStyle( element );
			const slides = parseFloat(
				style.getPropertyValue( '--wb-slides' )
			);
			const gap = parseFloat( style.columnGap );
			return {
				card: element
					.querySelector( '.wb-loop__item' )
					.getBoundingClientRect().width,
				slide: ( element.clientWidth - ( slides - 1 ) * gap ) / slides,
			};
		} );
		expect( Math.abs( card - slide ) ).toBeLessThan( 2 );
		await editor.canvas
			.getByRole( 'button', { name: 'Next slide' } )
			.click();
		await expect
			.poll( () => track.evaluate( ( element ) => element.scrollLeft ) )
			.toBeGreaterThan( 0 );

		const postId = await editor.publishPost();
		await admin.editPost( postId );
		await expect(
			editor.canvas.locator( '.block-editor-warning' )
		).toHaveCount( 0 );
		await page.goto( `/?p=${ postId }` );
		// The four posts and this one.
		await expect(
			page.locator( '[aria-roledescription="slide"]' )
		).toHaveCount( 5 );
		// The editor test below expects the four loop posts only.
		await requestUtils.rest( {
			method: 'DELETE',
			path: `/wp/v2/posts/${ postId }`,
			params: { force: true },
		} );
	} );

	test( 'the editor previews each post with its own data', async ( {
		admin,
		editor,
	} ) => {
		await admin.createNewPost( { postType: 'page' } );
		await editor.insertBlock( { name: 'webora/loop' } );
		const items = editor.canvas.locator(
			'.wp-block-webora-loop .wb-loop__item'
		);
		await expect( items ).toHaveCount( 4 );
		await expect(
			items.first().locator( '.wp-block-webora-heading' )
		).toHaveText( 'Loop post 4' );
		await expect(
			items
				.nth( 1 )
				.locator( 'iframe' )
				.contentFrame()
				.locator( '.wp-block-webora-heading' )
		).toHaveText( 'Loop post 3' );
	} );
} );
