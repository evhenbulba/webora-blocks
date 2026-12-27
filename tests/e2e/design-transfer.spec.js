/**
 * External dependencies
 */
const fs = require( 'fs' );

/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const TOKENS = '/webora-blocks/v1/design-tokens';
const PRESETS = '/webora-blocks/v1/style-presets';
const ICONS = '/webora-blocks/v1/custom-icons';

const computed = ( locator, property ) =>
	locator.evaluate(
		( element, name ) =>
			window.getComputedStyle( element ).getPropertyValue( name ),
		property
	);

async function setTokens( requestUtils, tokens ) {
	const { revision } = await requestUtils.rest( { path: TOKENS } );
	return requestUtils.rest( {
		path: TOKENS,
		method: 'PUT',
		data: { tokens, revision },
	} );
}

async function clearDesign( requestUtils ) {
	await setTokens( requestUtils, {} );
	const { presets } = await requestUtils.rest( { path: PRESETS } );
	for ( const preset of presets ) {
		await requestUtils.rest( {
			path: `${ PRESETS }/${ preset.id }`,
			method: 'DELETE',
			params: { revision: preset.revision },
		} );
	}
	for ( const icon of await requestUtils.rest( { path: ICONS } ) ) {
		await requestUtils.rest( {
			path: `${ ICONS }/${ icon.slug }`,
			method: 'DELETE',
		} );
	}
}

const brand = ( color ) => ( {
	colors: [ { slug: 'brand', name: 'Brand', color } ],
} );

async function chooseFile( page, design ) {
	await page.getByLabel( 'Design file' ).setInputFiles( {
		name: 'design.json',
		mimeType: 'application/json',
		buffer: Buffer.from( JSON.stringify( design ) ),
	} );
}

test.describe( 'Design import and export', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test.afterEach( async ( { requestUtils } ) => {
		await clearDesign( requestUtils );
	} );

	test( 'an exported design comes back after the site is cleared', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await setTokens( requestUtils, brand( '#ff0000' ) );
		await requestUtils.rest( {
			path: PRESETS,
			method: 'POST',
			data: {
				name: 'Brand CTA',
				block: 'webora/button',
				style: {
					version: 1,
					values: {
						backgroundColor: {
							desktop: 'var:preset|color|webora-brand',
						},
					},
				},
			},
		} );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/button',
			attributes: { text: 'Go', wbPreset: 'brand-cta' },
		} );
		const postId = await editor.publishPost();

		await admin.visitAdminPage(
			'admin.php',
			'page=webora-blocks-transfer'
		);
		const [ download ] = await Promise.all( [
			page.waitForEvent( 'download' ),
			page.getByRole( 'button', { name: 'Download' } ).click(),
		] );
		expect( download.suggestedFilename() ).toMatch(
			/^webora-design-localhost-\d{4}-\d{2}-\d{2}\.json$/
		);
		const design = JSON.parse(
			fs.readFileSync( await download.path(), 'utf8' )
		);
		expect( design.presets[ 0 ].id ).toBe( 'brand-cta' );

		await clearDesign( requestUtils );
		await page.reload();
		await chooseFile( page, design );
		// The breakpoints of the file are the site's defaults.
		await expect(
			page.getByText( '2 new, 0 conflicts, 1 identical, 0 invalid.' )
		).toBeVisible();
		await page
			.getByRole( 'button', { name: 'Import', exact: true } )
			.click();
		await expect(
			page.locator( '.components-notice__content' ).first()
		).toContainText( 'Imported: 2 added, 0 replaced.' );

		await page.goto( `/?p=${ postId }` );
		expect(
			await computed(
				page.locator( '.wp-block-webora-button' ),
				'background-color'
			)
		).toBe( 'rgb(255, 0, 0)' );
	} );

	test( 'a custom icon moves with the design and shows in its blocks', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await requestUtils.rest( {
			path: ICONS,
			method: 'POST',
			data: {
				label: 'Brand',
				svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 16"><path d="M0 0h32v16H0z"/></svg>',
			},
		} );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/icon',
			attributes: { icon: 'custom:brand' },
		} );
		const postId = await editor.publishPost();
		const design = await requestUtils.rest( {
			path: '/webora-blocks/v1/design-export',
		} );

		await clearDesign( requestUtils );
		const icon = page.locator( '.wp-block-webora-icon svg path' );
		await page.goto( `/?p=${ postId }` );
		await expect( icon ).toHaveCount( 0 );

		await admin.visitAdminPage(
			'admin.php',
			'page=webora-blocks-transfer'
		);
		await chooseFile( page, design );
		await expect(
			page.locator( '#webora-blocks-admin svg.wb-icon--custom' )
		).toBeVisible();
		await page
			.getByRole( 'button', { name: 'Import', exact: true } )
			.click();
		await expect(
			page.locator( '.components-notice__content' ).first()
		).toContainText( 'Imported: 1 added, 0 replaced.' );

		await page.goto( `/?p=${ postId }` );
		await expect( icon ).toHaveAttribute( 'd', 'M0 0h32v16H0z' );
	} );

	test( 'a conflict is kept unless it is replaced', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await setTokens( requestUtils, brand( '#ff0000' ) );
		const design = {
			format: 'webora-blocks-design',
			version: 1,
			schemaVersion: 1,
			tokens: brand( '#00ff00' ),
		};
		await admin.visitAdminPage(
			'admin.php',
			'page=webora-blocks-transfer'
		);
		await chooseFile( page, design );
		await expect( page.getByText( 'On this site: #ff0000' ) ).toBeVisible();
		await expect(
			page.getByRole( 'button', { name: 'Import', exact: true } )
		).toBeDisabled();

		await page
			.getByRole( 'combobox', { name: 'Action for Brand' } )
			.selectOption( 'replace' );
		await expect( page.getByText( 'Add 0, replace 1' ) ).toBeVisible();
		await page
			.getByRole( 'button', { name: 'Import', exact: true } )
			.click();
		await expect(
			page.locator( '.components-notice__content' ).first()
		).toContainText( 'Imported: 0 added, 1 replaced.' );

		const { tokens } = await requestUtils.rest( { path: TOKENS } );
		expect( tokens.colors[ 0 ].color ).toBe( '#00ff00' );
	} );
} );
