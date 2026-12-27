<?php

use Webora\Blocks\Core\Assets;
use Webora\Blocks\StylePresets\Presets;

class AssetsTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_scripts'] = null;
	}

	public function tear_down(): void {
		delete_option( Presets::OPTION );
		$GLOBALS['current_screen'] = null;
		parent::tear_down();
	}

	public function test_library_loads_in_block_editors_only(): void {
		set_current_screen( 'post' );
		( new Assets() )->enqueue_library();
		$this->assertTrue( wp_script_is( Assets::LIBRARY_HANDLE, 'enqueued' ), 'Run `npm run build` before PHP tests.' );

		$GLOBALS['wp_scripts'] = null;
		set_current_screen( 'widgets' );
		( new Assets() )->enqueue_library();
		$this->assertFalse( wp_script_is( Assets::LIBRARY_HANDLE, 'enqueued' ) );
	}

	public function test_library_is_off_without_patterns(): void {
		add_filter( 'webora_blocks_patterns', '__return_empty_array' );
		\Webora\Blocks\Patterns\Library::register();
		set_current_screen( 'post' );
		( new Assets() )->enqueue_library();
		$this->assertFalse( wp_script_is( Assets::LIBRARY_HANDLE, 'enqueued' ) );
		remove_filter( 'webora_blocks_patterns', '__return_empty_array' );
		\Webora\Blocks\Patterns\Library::register();
	}

	private function inline(): string {
		( new Assets() )->enqueue_editor();
		$this->assertTrue( wp_script_is( Assets::EDITOR_HANDLE, 'enqueued' ), 'Run `npm run build` before PHP tests.' );
		return implode( '', wp_scripts()->get_data( Assets::EDITOR_HANDLE, 'before' ) );
	}

	public function test_editor_receives_presets_and_rights(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
		$this->assertStringContainsString( 'window.weboraBlocksStylePresets = {"presets":[],"canManage":false};', $this->inline() );
	}

	public function test_administrators_manage_presets(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		Presets::create( array( 'name' => 'CTA', 'block' => 'webora/button', 'style' => array() ) );
		$inline = $this->inline();
		$this->assertStringContainsString( '"id":"cta"', $inline );
		$this->assertStringContainsString( '"canManage":true', $inline );
	}

	public function test_editor_receives_custom_icons_and_rights(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
		$this->assertStringContainsString( 'window.weboraBlocksCustomIcons = {"icons":[],"canManage":false};', $this->inline() );

		$GLOBALS['wp_scripts'] = null;
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		\Webora\Blocks\Icons\CustomIcons::add( 'Logo', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path d="M0 0h8"/></svg>' );
		$inline = $this->inline();
		$this->assertStringContainsString( 'window.weboraBlocksCustomIcons = {"icons":[{"slug":"logo"', $inline );
		$this->assertStringContainsString( '"canManage":true};', $inline );
		delete_option( \Webora\Blocks\Icons\CustomIcons::OPTION );
		\Webora\Blocks\Icons\CustomIcons::reset();
	}
}
