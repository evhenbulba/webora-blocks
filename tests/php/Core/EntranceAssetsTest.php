<?php

use Webora\Blocks\Core\EntranceAssets;

class EntranceAssetsTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_scripts'] = null;
		$GLOBALS['wp_styles']  = null;
	}

	public function test_enqueues_script_and_style_once(): void {
		EntranceAssets::enqueue();
		EntranceAssets::enqueue();
		$this->assertTrue( wp_script_is( EntranceAssets::HANDLE, 'enqueued' ), 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( wp_style_is( EntranceAssets::HANDLE, 'enqueued' ) );
		$this->assertSame( 'defer', wp_scripts()->get_data( EntranceAssets::HANDLE, 'strategy' ) );
		$this->assertStringContainsString( 'build/entrance/index.js', wp_scripts()->registered[ EntranceAssets::HANDLE ]->src );
	}

	public function test_editor_gets_only_the_style_in_admin(): void {
		EntranceAssets::enqueue_editor();
		$this->assertFalse( wp_style_is( EntranceAssets::HANDLE, 'enqueued' ), 'Not on the front end.' );

		set_current_screen( 'edit-post' );
		EntranceAssets::enqueue_editor();
		$this->assertTrue( wp_style_is( EntranceAssets::HANDLE, 'enqueued' ) );
		$this->assertFalse( wp_script_is( EntranceAssets::HANDLE, 'enqueued' ) );
		set_current_screen( 'front' );
	}
}
