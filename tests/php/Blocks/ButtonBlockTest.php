<?php

use Webora\Blocks\Core\Plugin;

class ButtonBlockTest extends WP_UnitTestCase {

	public function test_button_is_registered_with_render_callback(): void {
		$block = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/button' );
		$this->assertNotNull( $block, 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $block->is_dynamic() );
	}

	public function test_render_strips_unsafe_href_and_queues_base_styles_once(): void {
		$block = '<!-- wp:webora/button {"className":"is-style-outline"} --><a class="wp-block-webora-button wp-element-button has-size-medium is-style-outline" href="javascript:alert(1)">Go</a><!-- /wp:webora/button -->';
		$html  = do_blocks( $block . $block );
		$css   = Plugin::instance()->stylesheet()->pending_css();

		$this->assertStringNotContainsString( 'javascript:', $html );
		$this->assertSame( 2, substr_count( $html, '<a class="wp-block-webora-button' ) );
		$this->assertSame( 1, substr_count( $css, ':root :where(.wp-block-webora-button.is-style-outline)' ) );
	}

	public function test_render_adds_the_icon_after_the_text(): void {
		$html = do_blocks( '<!-- wp:webora/button {"icon":"arrow-right"} --><a class="wp-block-webora-button wp-element-button has-size-medium" href="#x">Go</a><!-- /wp:webora/button -->' );
		$this->assertMatchesRegularExpression( '/>Go<svg [^>]*aria-hidden="true"[^>]*>.*<\/svg><\/a>$/s', $html );
	}
}
