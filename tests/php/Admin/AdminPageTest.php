<?php

use Webora\Blocks\Admin\AdminPage;

class AdminPageTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_scripts'] = null;
		$GLOBALS['wp_styles']  = null;
	}

	public function test_menu_requires_edit_theme_options(): void {
		global $menu, $submenu;
		$menu    = array();
		$submenu = array();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		( new AdminPage() )->register_menu();
		$this->assertSame( 'edit_theme_options', $menu[ array_key_last( $menu ) ][1] );
		$this->assertSame( 'Design System', $submenu['webora-blocks'][0][0] );
	}

	public function test_assets_load_only_on_the_page(): void {
		$page = new AdminPage();
		$page->enqueue( 'edit.php' );
		$this->assertFalse( wp_script_is( 'webora-blocks-admin', 'enqueued' ) );

		$page->enqueue( AdminPage::HOOK );
		$this->assertTrue( wp_script_is( 'webora-blocks-admin', 'enqueued' ), 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( wp_style_is( 'webora-blocks-admin', 'enqueued' ) );
		$this->assertStringContainsString( 'window.weboraBlocksDesignTokens', implode( '', wp_scripts()->get_data( 'webora-blocks-admin', 'before' ) ) );
		$this->assertStringContainsString( 'window.weboraBlocksBreakpoints = {"tablet":1024,"mobile":767,"revision":0,"defaults":', implode( '', wp_scripts()->get_data( 'webora-blocks-admin', 'before' ) ) );
	}

	public function test_presets_screen_gets_its_own_data(): void {
		global $menu, $submenu;
		$menu    = array();
		$submenu = array();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$page = new AdminPage();
		$page->register_menu();
		$this->assertSame( 'Style Presets', $submenu['webora-blocks'][1][0] );

		$page->enqueue( 'webora-blocks_page_webora-blocks-presets' );
		$before = implode( '', wp_scripts()->get_data( 'webora-blocks-admin', 'before' ) );
		$this->assertStringContainsString( 'window.weboraBlocksStylePresets', $before );
		$this->assertStringContainsString( '"webora\/button":"Advanced Button"', $before );
		$this->assertStringNotContainsString( 'window.weboraBlocksDesignTokens', $before );
	}

	public function test_pages_mark_their_screen(): void {
		$page = new AdminPage();
		ob_start();
		$page->render();
		$page->render_presets();
		$html = (string) ob_get_clean();
		$this->assertStringContainsString( 'data-screen="design-system"', $html );
		$this->assertStringContainsString( 'data-screen="style-presets"', $html );
	}

	public function test_transfer_screen_gets_its_own_data(): void {
		global $menu, $submenu;
		$menu    = array();
		$submenu = array();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		$page = new AdminPage();
		$page->register_menu();
		$this->assertSame( 'Import & Export', $submenu['webora-blocks'][2][0] );

		$page->enqueue( 'webora-blocks_page_webora-blocks-transfer' );
		$before = implode( '', wp_scripts()->get_data( 'webora-blocks-admin', 'before' ) );
		$this->assertStringContainsString( 'window.weboraBlocksTransfer = {"counts":{"tokens":0,"presets":0,"icons":0},"host":"' . wp_parse_url( home_url(), PHP_URL_HOST ) . '"', $before );
		$this->assertStringNotContainsString( 'window.weboraBlocksDesignTokens', $before );

		ob_start();
		$page->render_transfer();
		$this->assertStringContainsString( 'data-screen="import-export"', (string) ob_get_clean() );
	}
}
