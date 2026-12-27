<?php

use Webora\Blocks\Core\Plugin;

class ContainerBlockTest extends WP_UnitTestCase {

	public function test_container_block_is_registered_with_render_callback(): void {
		$block = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/container' );
		$this->assertNotNull( $block, 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $block->is_dynamic() );
		$this->assertContains( 'webora-container-style', $block->style_handles );
	}

	public function test_render_adds_style_class_and_queues_css(): void {
		$html = do_blocks( '<!-- wp:webora/container {"tagName":"section","wbStyle":{"version":1,"values":{"display":{"desktop":"grid"}}}} --><section class="wp-block-webora-container"><p>Hi</p></section><!-- /wp:webora/container -->' );
		$this->assertMatchesRegularExpression( '/<section class="wp-block-webora-container wb-[0-9a-f]{8}"><p>Hi<\/p><\/section>/', $html );
		$this->assertStringContainsString( '{display:grid;}', Plugin::instance()->stylesheet()->pending_css() );
	}

	public function test_invalid_attribute_type_renders_saved_markup(): void {
		$html = do_blocks( '<!-- wp:webora/container {"wbStyle":"broken"} --><div class="wp-block-webora-container"></div><!-- /wp:webora/container -->' );
		$this->assertSame( '<div class="wp-block-webora-container"></div>', $html );
	}

	public function test_extensions_can_register_blocks(): void {
		$seen = null;
		add_action(
			'webora_blocks_register_blocks',
			static function ( $registry ) use ( &$seen ) {
				$seen = $registry;
			}
		);
		Plugin::instance()->init();
		$this->assertInstanceOf( \Webora\Blocks\Core\BlockRegistry::class, $seen );
	}
}
