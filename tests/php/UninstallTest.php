<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\StylePresets\Presets;

class UninstallTest extends WP_UnitTestCase {

	public function test_uninstall_deletes_plugin_options(): void {
		update_option( Tokens::OPTION, array( 'revision' => 1 ) );
		update_option(
			Presets::OPTION,
			array(
				'version' => 1,
				'presets' => array(),
			)
		);
		update_option( Breakpoints::OPTION, array( 'revision' => 1 ) );
		update_option( CustomIcons::OPTION, array( 'icons' => array() ) );
		if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
			define( 'WP_UNINSTALL_PLUGIN', 'webora-blocks/webora-blocks.php' );
		}
		require \Webora\Blocks\PLUGIN_DIR . '/uninstall.php';
		$this->assertFalse( get_option( Tokens::OPTION ) );
		$this->assertFalse( get_option( Presets::OPTION ) );
		$this->assertFalse( get_option( Breakpoints::OPTION ) );
		$this->assertFalse( get_option( CustomIcons::OPTION ) );
	}
}
