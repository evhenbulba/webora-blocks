<?php

class HeadingBlockTest extends WP_UnitTestCase {

	public function test_heading_is_registered_with_render_callback(): void {
		$block = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/heading' );
		$this->assertNotNull( $block, 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $block->is_dynamic() );
	}

	public function test_render_adds_style_class(): void {
		$html = do_blocks( '<!-- wp:webora/heading {"level":3,"wbStyle":{"version":1,"values":{"fontSize":{"desktop":"40px"}}}} --><h3 class="wp-block-webora-heading">Hello</h3><!-- /wp:webora/heading -->' );
		$this->assertMatchesRegularExpression( '/^<h3 class="wp-block-webora-heading wb-[0-9a-f]{8}">Hello<\/h3>$/', $html );
	}
}
