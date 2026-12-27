<?php

use Webora\Blocks\Core\Plugin;

class GalleryBlockTest extends WP_UnitTestCase {

	public function test_gallery_is_registered_with_render_callback(): void {
		$block = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/gallery' );
		$this->assertNotNull( $block, 'Run `npm run build` before PHP tests.' );
		$this->assertTrue( $block->is_dynamic() );
	}

	public function test_default_layout_is_a_responsive_grid(): void {
		$html = do_blocks( '<!-- wp:webora/gallery --><div class="wp-block-webora-gallery"></div><!-- /wp:webora/gallery -->' );
		$this->assertMatchesRegularExpression( '/<div class="wp-block-webora-gallery wb-[0-9a-f]{8}"><\/div>/', $html );
		$css = Plugin::instance()->stylesheet()->pending_css();
		$this->assertStringContainsString( 'display:grid;row-gap:16px;column-gap:16px;grid-template-columns:repeat(3, 1fr);', $css );
		$this->assertStringContainsString( '@media (max-width: 767px){', $css );
		$this->assertStringContainsString( 'grid-template-columns:repeat(2, 1fr);', $css );
	}
}
