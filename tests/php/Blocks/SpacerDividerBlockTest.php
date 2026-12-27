<?php

use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StyleEngine\Stylesheet;

class SpacerDividerBlockTest extends WP_UnitTestCase {

	public function test_blocks_are_registered(): void {
		$registry = WP_Block_Type_Registry::get_instance();
		$this->assertTrue( $registry->is_registered( 'webora/spacer' ), 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $registry->is_registered( 'webora/divider' ) );
	}

	public function test_base_styles_match_shared_fixture(): void {
		$fixture    = wp_json_file_decode( dirname( __DIR__, 2 ) . '/fixtures/base-styles/spacer-divider.json', array( 'associative' => true ) );
		$stylesheet = new Stylesheet( Schema::get(), Schema::base_styles() );
		foreach ( $fixture['blocks'] as $name => $css ) {
			$this->assertSame( $css, $stylesheet->base_css( $name, '.' . wp_get_block_default_classname( $name ) ), $name );
		}
	}
}
