/**
 * WordPress dependencies
 */
const { test, expect } = require( '@wordpress/e2e-test-utils-playwright' );

const ENDPOINT = '/webora-blocks/v1/style-presets';

const computed = ( locator, property ) =>
	locator.evaluate(
		( element, name ) =>
			window.getComputedStyle( element ).getPropertyValue( name ),
		property
	);

async function clearPresets( requestUtils ) {
	const { presets } = await requestUtils.rest( { path: ENDPOINT } );
	for ( const preset of presets ) {
		await requestUtils.rest( {
			path: `${ ENDPOINT }/${ preset.id }`,
			method: 'DELETE',
			params: { revision: preset.revision },
		} );
	}
}

const createPreset = ( requestUtils, data ) =>
	requestUtils.rest( { path: ENDPOINT, method: 'POST', data } );

// Selects the n-th top-level block and opens the Styles tab (blocks without
// Settings panels show styles without tabs).
async function openStyles( page, editor, index ) {
	await page.evaluate( ( n ) => {
		const { select, dispatch } = window.wp.data;
		const block = select( 'core/block-editor' ).getBlocks()[ n ];
		dispatch( 'core/block-editor' ).selectBlock( block.clientId );
	}, index );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
	const tab = sidebar.getByRole( 'tab', { name: 'Styles' } );
	if ( await tab.count() ) {
		await tab.click();
	}
	return sidebar;
}

async function setOwnStyle( page, index, wbStyle ) {
	await page.evaluate(
		( [ n, style ] ) => {
			const { select, dispatch } = window.wp.data;
			const block = select( 'core/block-editor' ).getBlocks()[ n ];
			dispatch( 'core/block-editor' ).updateBlockAttributes(
				block.clientId,
				{ wbStyle: style }
			);
		},
		[ index, wbStyle ]
	);
}

test.describe( 'Style presets', () => {
	test.beforeAll( async ( { requestUtils } ) => {
		await requestUtils.activatePlugin( 'webora-blocks' );
		await requestUtils.activateTheme( 'twentytwentyfour' );
	} );

	test.afterEach( async ( { requestUtils } ) => {
		await clearPresets( requestUtils );
	} );

	test( 'a preset links blocks, keeps overrides and updates every block', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/button',
			attributes: {
				text: 'One',
				wbStyle: {
					version: 1,
					values: { backgroundColor: { desktop: '#ff0000' } },
				},
			},
		} );
		await editor.insertBlock( {
			name: 'webora/button',
			attributes: { text: 'Two' },
		} );

		let sidebar = await openStyles( page, editor, 0 );
		await sidebar
			.getByRole( 'button', { name: 'Save as new preset' } )
			.click();
		await page
			.getByRole( 'dialog' )
			.getByRole( 'textbox', { name: 'Name' } )
			.fill( 'Red CTA' );
		await page.getByRole( 'button', { name: 'Save preset' } ).click();
		await expect
			.poll( async () => ( await editor.getBlocks() )[ 0 ].attributes )
			.toMatchObject( { wbPreset: 'red-cta', wbStyle: {} } );

		sidebar = await openStyles( page, editor, 1 );
		await sidebar
			.getByRole( 'combobox', { name: 'Preset', exact: true } )
			.fill( 'Red' );
		await page.getByRole( 'option', { name: 'Red CTA' } ).click();
		await setOwnStyle( page, 1, {
			version: 1,
			values: { color: { desktop: '#0000ff' } },
		} );

		const buttons = editor.canvas.locator( '.wp-block-webora-button' );
		await expect
			.poll( () => computed( buttons.nth( 1 ), 'background-color' ) )
			.toBe( 'rgb(255, 0, 0)' );

		// The first block overrides its background, then writes it into the preset.
		await setOwnStyle( page, 0, {
			version: 1,
			values: { backgroundColor: { desktop: '#00aa00' } },
		} );
		sidebar = await openStyles( page, editor, 0 );
		page.once( 'dialog', ( dialog ) => dialog.accept() );
		await sidebar.getByRole( 'button', { name: 'Update preset' } ).click();
		await expect
			.poll( () => computed( buttons.nth( 1 ), 'background-color' ) )
			.toBe( 'rgb(0, 170, 0)' );
		expect( await computed( buttons.nth( 1 ), 'color' ) ).toBe(
			'rgb(0, 0, 255)'
		);

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		const front = page.locator( '.wp-block-webora-button' );
		expect( await computed( front.nth( 0 ), 'background-color' ) ).toBe(
			'rgb(0, 170, 0)'
		);
		expect( await computed( front.nth( 1 ), 'background-color' ) ).toBe(
			'rgb(0, 170, 0)'
		);
		expect( await computed( front.nth( 1 ), 'color' ) ).toBe(
			'rgb(0, 0, 255)'
		);
	} );

	test( 'detaching copies the preset values into the block', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await createPreset( requestUtils, {
			name: 'Big',
			block: 'webora/heading',
			style: { version: 1, values: { fontSize: { desktop: '40px' } } },
		} );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/heading',
			attributes: {
				content: 'Hi',
				wbPreset: 'big',
				wbStyle: {
					version: 1,
					values: { color: { desktop: '#ff0000' } },
				},
			},
		} );
		const sidebar = await openStyles( page, editor, 0 );
		await sidebar.getByRole( 'button', { name: 'Detach' } ).click();

		const [ block ] = await editor.getBlocks();
		expect( block.attributes.wbPreset ).toBe( '' );
		expect( block.attributes.wbStyle.values ).toEqual( {
			fontSize: { desktop: '40px' },
			color: { desktop: '#ff0000' },
		} );
	} );

	test( 'a deleted preset leaves the block with its own styles', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		await createPreset( requestUtils, {
			name: 'Big',
			block: 'webora/text',
			style: { version: 1, values: { fontSize: { desktop: '40px' } } },
		} );
		await admin.createNewPost();
		await editor.insertBlock( {
			name: 'webora/text',
			attributes: {
				content: 'Hi',
				wbPreset: 'big',
				wbStyle: {
					version: 1,
					values: { color: { desktop: '#ff0000' } },
				},
			},
		} );
		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );
		const text = page.locator( '.wp-block-webora-text' );
		expect( await computed( text, 'font-size' ) ).toBe( '40px' );

		await admin.visitAdminPage( 'admin.php', 'page=webora-blocks-presets' );
		await expect(
			page.getByRole( 'heading', { name: 'Advanced Text' } )
		).toBeVisible();
		page.once( 'dialog', ( dialog ) => dialog.accept() );
		await page.getByRole( 'button', { name: 'Delete' } ).click();
		await expect( page.getByText( /No presets yet/ ) ).toBeVisible();

		await page.goto( `/?p=${ postId }` );
		expect( await computed( text, 'font-size' ) ).not.toBe( '40px' );
		expect( await computed( text, 'color' ) ).toBe( 'rgb(255, 0, 0)' );

		await admin.editPost( postId );
		await openStyles( page, editor, 0 );
		await expect(
			page.locator( '.components-notice__content' )
			// WordPress 6.6 renders the notice actions inside the content.
		).toContainText(
			'The preset "big" no longer exists. The block uses only its own styles.'
		);
	} );

	test( 'presets are renamed and duplicated on the settings screen', async ( {
		admin,
		page,
		requestUtils,
	} ) => {
		await createPreset( requestUtils, {
			name: 'CTA',
			block: 'webora/button',
			style: { version: 1 },
		} );
		await admin.visitAdminPage( 'admin.php', 'page=webora-blocks-presets' );

		await page.getByRole( 'button', { name: 'Duplicate' } ).click();
		await expect( page.getByText( 'CTA (copy)' ) ).toBeVisible();

		await page.getByRole( 'button', { name: 'Rename' } ).first().click();
		await page
			.getByRole( 'textbox', { name: 'Preset name' } )
			.fill( 'Main CTA' );
		await page.getByRole( 'button', { name: 'Save', exact: true } ).click();
		await expect(
			page.locator( '.components-notice__content' )
		).toHaveText( 'Preset renamed.' );

		const { presets } = await requestUtils.rest( { path: ENDPOINT } );
		expect( presets.map( ( preset ) => preset.name ) ).toEqual( [
			'Main CTA',
			'CTA (copy)',
		] );
	} );
} );
