<?php

class IconBlockTest extends WP_UnitTestCase {

	public function test_icon_is_registered(): void {
		$this->assertTrue( WP_Block_Type_Registry::get_instance()->is_registered( 'webora/icon' ), 'Run `npm run build` before PHP tests.' );
	}

	public function test_render_inserts_svg_and_sanitizes_the_link(): void {
		$html = do_blocks( '<!-- wp:webora/icon {"icon":"arrow-right","label":"Next"} --><a class="wp-block-webora-icon" href="javascript:alert(1)"></a><!-- /wp:webora/icon -->' );
		$this->assertStringNotContainsString( 'javascript:', $html );
		$this->assertMatchesRegularExpression( '/^<a class="wp-block-webora-icon"\s*><svg [^>]*aria-label="Next"/', $html );
	}
}
