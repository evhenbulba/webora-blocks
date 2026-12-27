/**
 * External dependencies
 */
const path = require( 'path' );
const os = require( 'os' );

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

const block = ( name, attributes, html ) =>
	`<!-- wp:${ name } ${ JSON.stringify( attributes ) } -->${ html }<!-- /wp:${ name } -->`;

test.describe( 'Media blocks', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'icon is chosen by search and rendered as SVG', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'webora/icon' } );
		await editor.openDocumentSettingsSidebar();
		const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
		await sidebar.getByRole( 'button', { name: 'Replace icon' } ).click();
		await page
			.getByRole( 'searchbox', { name: 'Search icons' } )
			.fill( 'rocket' );
		await page
			.getByRole( 'button', { name: 'rocket', exact: true } )
			.click();
		await expect(
			editor.canvas.locator( '.wp-block-webora-icon svg' )
		).toBeVisible();

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		const svg = page.locator( '.wp-block-webora-icon svg' );
		await expect( svg ).toHaveAttribute( 'aria-hidden', 'true' );
		await expect( svg.locator( 'path' ).first() ).toBeAttached();
	} );

	test( 'icon size and color, button icon after text', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				block(
					'webora/icon',
					{
						icon: 'rocket',
						wbStyle: {
							version: 1,
							values: {
								fontSize: { desktop: '48px' },
								color: { desktop: '#ff0000' },
							},
						},
					},
					'<span class="wp-block-webora-icon"></span>'
				) +
				block(
					'webora/button',
					{ icon: 'arrow-right' },
					'<a class="wp-block-webora-button wp-element-button has-size-medium" href="#x">Go</a>'
				),
		} );
		await page.goto( `/?p=${ id }` );
		const icon = page.locator( '.wp-block-webora-icon svg' );
		expect( await computed( icon, 'width' ) ).toBe( '48px' );
		expect( await computed( icon, 'color' ) ).toBe( 'rgb(255, 0, 0)' );
		const button = page.locator( 'a.wp-block-webora-button' );
		await expect( button.locator( 'svg' ) ).toHaveCount( 1 );
		expect(
			await button.evaluate(
				( element ) => element.lastElementChild?.tagName
			)
		).toBe( 'svg' );
	} );

	test( 'image has srcset, zooms on hover and shows the caption', async ( {
		page,
		requestUtils,
	} ) => {
		const file = path.join( os.tmpdir(), 'webora-e2e-image.png' );
		await page.setViewportSize( { width: 1600, height: 1000 } );
		await page.goto( '/' );
		await page.screenshot( { path: file } );
		const media = await requestUtils.uploadMedia( file );
		const url =
			media.media_details.sizes.large?.source_url ?? media.source_url;
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: block(
				'webora/image',
				{
					id: media.id,
					sizeSlug: 'large',
					wbStyle: {
						version: 1,
						values: {
							aspectRatio: { desktop: '1/1' },
							objectFit: { desktop: 'cover' },
						},
						states: {
							hover: {
								imageTransform: { desktop: { scale: 1.2 } },
							},
						},
					},
				},
				`<figure class="wp-block-webora-image"><img class="wp-image-${ media.id }" src="${ url }" alt="Shot"/><figcaption class="wp-element-caption">Caption</figcaption></figure>`
			),
		} );
		await page.goto( `/?p=${ id }` );
		const image = page.locator( '.wp-block-webora-image img' );
		await expect( image ).toHaveAttribute( 'srcset', /\d+w/ );
		await expect(
			page.getByText( 'Caption', { exact: true } )
		).toBeVisible();
		expect( await computed( image, 'object-fit' ) ).toBe( 'cover' );
		await page.locator( '.wp-block-webora-image' ).hover();
		await expect
			.poll( () => computed( image, 'transform' ) )
			.toBe( 'matrix(1.2, 0, 0, 1.2, 0, 0)' );
	} );

	test( 'spacer height follows the device', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: block(
				'webora/spacer',
				{
					wbStyle: {
						version: 1,
						values: {
							height: { desktop: '120px', mobile: '40px' },
						},
					},
				},
				'<div aria-hidden="true" class="wp-block-webora-spacer"></div>'
			),
		} );
		await page.goto( `/?p=${ id }` );
		const spacer = page.locator( '.wp-block-webora-spacer' );
		await page.setViewportSize( { width: 1280, height: 900 } );
		expect( await computed( spacer, 'height' ) ).toBe( '120px' );
		await page.setViewportSize( { width: 375, height: 800 } );
		expect( await computed( spacer, 'height' ) ).toBe( '40px' );
	} );

	test( 'divider shows only a top line, in the editor and on the site', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const wbStyle = {
			version: 1,
			values: {
				border: {
					desktop: {
						top: {
							style: 'dashed',
							width: '3px',
							color: '#ff0000',
						},
					},
				},
			},
		};
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: block(
				'webora/divider',
				{ wbStyle },
				'<hr class="wp-block-webora-divider"/>'
			),
		} );
		await page.goto( `/?p=${ id }` );
		const line = page.locator( 'hr.wp-block-webora-divider' );
		expect( await computed( line, 'border-top-style' ) ).toBe( 'dashed' );
		expect( await computed( line, 'border-top-width' ) ).toBe( '3px' );
		expect( await computed( line, 'border-top-color' ) ).toBe(
			'rgb(255, 0, 0)'
		);
		expect( await computed( line, 'border-left-width' ) ).toBe( '0px' );
		expect( await computed( line, 'border-bottom-width' ) ).toBe( '0px' );

		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/divider',
			attributes: { wbStyle },
		} );
		const editorLine = editor.canvas.locator(
			'hr.wp-block-webora-divider'
		);
		await expect
			.poll( () => computed( editorLine, 'border-top-style' ) )
			.toBe( 'dashed' );
		expect( await computed( editorLine, 'border-left-width' ) ).toBe(
			'0px'
		);
	} );
} );

test.describe( 'Media blocks accessibility', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test( 'linked image shows a focus ring inside the figure', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content: block(
				'webora/image',
				{},
				'<figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="#x"><img src="https://example.com/a.jpg" alt="Go"/></a></figure>'
			),
		} );
		await page.goto( `/?p=${ id }` );
		const link = page.locator( '.wp-block-webora-image__link' );
		await link.focus();
		expect( await computed( link, 'display' ) ).toBe( 'block' );
		expect( await computed( link, 'outline-offset' ) ).toBe( '-2px' );
	} );

	test( 'linked icon keeps the text color', async ( {
		page,
		requestUtils,
	} ) => {
		const { id } = await requestUtils.createPost( {
			status: 'publish',
			content:
				'<!-- wp:webora/container {"wbStyle":{"version":1,"values":{"color":{"desktop":"#123456"}}}} --><div class="wp-block-webora-container">' +
				block(
					'webora/icon',
					{ icon: 'rocket', label: 'Go' },
					'<a class="wp-block-webora-icon" href="#x" aria-label="Go"></a>'
				) +
				'</div><!-- /wp:webora/container -->',
		} );
		await page.goto( `/?p=${ id }` );
		expect(
			await computed( page.locator( 'a.wp-block-webora-icon' ), 'color' )
		).toBe( 'rgb(18, 52, 86)' );
	} );
} );
