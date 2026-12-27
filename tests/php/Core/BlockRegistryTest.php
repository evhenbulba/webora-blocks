<?php

use Webora\Blocks\Core\BlockRegistry;

class BlockRegistryTest extends WP_UnitTestCase {

	public function test_webora_category_is_first(): void {
		$categories = get_block_categories( new WP_Block_Editor_Context( array( 'name' => 'core/edit-post' ) ) );
		$this->assertSame( BlockRegistry::CATEGORY, $categories[0]['slug'] );
		$this->assertSame( 'Webora Blocks', $categories[0]['title'] );
	}

	public function test_every_webora_block_is_in_the_category(): void {
		$checked = 0;
		foreach ( WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $block ) {
			// Skips blocks that other tests register.
			if ( 0 === strpos( $name, 'webora/' ) && is_dir( dirname( __DIR__, 3 ) . '/src/blocks/' . substr( $name, 7 ) ) ) {
				$this->assertSame( BlockRegistry::CATEGORY, $block->category, $name );
				++$checked;
			}
		}
		$this->assertSame( 16, $checked );
	}
}
