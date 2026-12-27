/**
 * External dependencies
 */
const os = require( 'os' );
const path = require( 'path' );

/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const image = ( attributes, src, alt ) =>
	`<!-- wp:webora/image ${ JSON.stringify(
		attributes
	) } --><figure class="wp-block-webora-image"><img class="wp-image-${
		attributes.id
	}" src="${ src }" alt="${ alt }"/></figure><!-- /wp:webora/image -->`;

const gallery = ( attributes, inner ) =>
	`<!-- wp:webora/gallery ${ JSON.stringify(
		attributes
	) } --><div class="wp-block-webora-gallery">${ inner }</div><!-- /wp:webora/gallery -->`;

test.describe( 'Gallery and lightbox', () => {
	let media;

	test.beforeAll( async ( { requestUtils, browser } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
		const file = path.join( os.tmpdir(), 'webora-e2e-gallery.png' );
		const page = await browser.newPage();
		await page.setViewportSize( { width: 1200, height: 800 } );
		await page.goto( '/' );
		await page.screenshot( { path: file } );
		await page.close();
		media = [];
		for ( let i = 0; i < 3; i++ ) {
			media.push( await requestUtils.uploadMedia( file ) );
		}
	} );

	test.afterAll( async ( { requestUtils } ) => {
		await requestUtils.deleteAllMedia();
	} );

	const images = () =>
		media
			.map( ( item, index ) =>
				image(
					{ id: item.id },
					item.media_details.sizes.medium?.source_url ??
						item.source_url,
					`Image ${ index + 1 }`
				)
			)
			.join( '' );

	test( 'columns follow the device and the lightbox browses the gallery', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: gallery( { lightbox: true }, images() ),
		} );
		await page.goto( `/?p=${ id }` );
		const grid = page.locator( '.wp-block-webora-gallery' );
		const columns = () =>
			grid.evaluate(
				( element ) =>
					window
						.getComputedStyle( element )
						.gridTemplateColumns.split( ' ' ).length
			);
		expect( await columns() ).toBe( 3 );

		const triggers = page.getByRole( 'button', { name: /Enlarge image/ } );
		await expect( triggers ).toHaveCount( 3 );
		await triggers.nth( 1 ).click();
		const viewer = page.getByRole( 'dialog', { name: 'Image viewer' } );
		await expect( viewer ).toBeVisible();
		await expect( viewer.locator( 'img' ) ).toHaveAttribute(
			'src',
			media[ 1 ].source_url
		);
		await expect( viewer.locator( '.wb-lightbox__counter' ) ).toHaveText(
			'2 / 3'
		);
		await page.keyboard.press( 'ArrowRight' );
		await expect( viewer.locator( '.wb-lightbox__counter' ) ).toHaveText(
			'3 / 3'
		);
		await page.keyboard.press( 'Escape' );
		await expect( viewer ).toBeHidden();
		await expect( triggers.nth( 1 ) ).toBeFocused();

		await page.setViewportSize( { width: 375, height: 800 } );
		expect( await columns() ).toBe( 2 );
	} );

	test( 'a single image opens alone and a linked image opens its link', async ( {
		page,
		requestUtils,
	} ) => {
		const target = await requestUtils.createPost( {
			title: 'Linked target',
			status: 'publish',
		} );
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				image(
					{ id: media[ 0 ].id, lightbox: true },
					media[ 0 ].source_url,
					'Solo'
				) +
				`<!-- wp:webora/image ${ JSON.stringify( {
					id: media[ 1 ].id,
					lightbox: true,
				} ) } --><figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="${
					target.link
				}"><img class="wp-image-${ media[ 1 ].id }" src="${
					media[ 1 ].source_url
				}" alt="Linked"/></a></figure><!-- /wp:webora/image -->`,
		} );
		await page.goto( `/?p=${ id }` );
		await expect(
			page.getByRole( 'button', { name: /Enlarge image/ } )
		).toHaveCount( 1 );
		await page
			.getByRole( 'button', { name: 'Enlarge image: Solo' } )
			.click();
		const viewer = page.getByRole( 'dialog', { name: 'Image viewer' } );
		await expect( viewer ).toBeVisible();
		await expect(
			viewer.getByRole( 'button', { name: 'Next image' } )
		).toBeHidden();
		await viewer.getByRole( 'button', { name: 'Close' } ).click();

		await page.getByRole( 'link', { name: 'Linked', exact: true } ).click();
		await expect( page ).toHaveURL( target.link );
	} );

	test( 'pages without a lightbox load no lightbox assets', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: gallery( {}, images() ),
		} );
		await page.goto( `/?p=${ id }` );
		expect( await page.content() ).not.toContain( 'build/lightbox' );
	} );
} );
