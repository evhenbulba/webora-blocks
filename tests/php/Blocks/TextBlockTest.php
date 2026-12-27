<?php

class TextBlockTest extends WP_UnitTestCase {

	public function test_text_is_registered_with_render_callback(): void {
		$block = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/text' );
		$this->assertNotNull( $block, 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $block->is_dynamic() );
	}

	public function test_render_adds_style_class(): void {
		$html = do_blocks( '<!-- wp:webora/text {"wbStyle":{"version":1,"values":{"color":{"desktop":"#222"}}}} --><p class="wp-block-webora-text">Hello</p><!-- /wp:webora/text -->' );
		$this->assertMatchesRegularExpression( '/^<p class="wp-block-webora-text wb-[0-9a-f]{8}">Hello<\/p>$/', $html );
	}
}
