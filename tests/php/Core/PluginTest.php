<?php

use Webora\Blocks\Core\Plugin;

class PluginTest extends WP_UnitTestCase {

	public function test_plugin_boots_once(): void {
		$this->assertInstanceOf( Plugin::class, Plugin::instance() );
		Plugin::boot();
		$this->assertSame( Plugin::instance(), Plugin::instance() );
	}

	public function test_constants_are_defined(): void {
		$this->assertSame( '1.0.0', \Webora\Blocks\VERSION );
		$this->assertFileExists( \Webora\Blocks\PLUGIN_DIR . '/webora-blocks.php' );
	}
}
