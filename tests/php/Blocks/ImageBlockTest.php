<?php

class ImageBlockTest extends WP_UnitTestCase {

	public function test_image_is_registered(): void {
		$this->assertTrue( WP_Block_Type_Registry::get_instance()->is_registered( 'webora/image' ), 'Run `npm run build` before PHP tests.' );
	}

	public function test_render_adds_class_and_sanitizes_the_image_link(): void {
		$html = do_blocks( '<!-- wp:webora/image {"id":5,"wbStyle":{"version":1,"values":{"objectFit":{"desktop":"cover"}}}} --><figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="javascript:alert(1)"><img class="wp-image-5" src="https://example.com/a.jpg" alt=""/></a></figure><!-- /wp:webora/image -->' );
		$this->assertMatchesRegularExpression( '/^<figure class="wp-block-webora-image wb-[0-9a-f]{8}"><a class="wp-block-webora-image__link"\s*><img/', $html );
	}

	public function test_empty_image_renders_nothing(): void {
		$this->assertSame( '', do_blocks( '<!-- wp:webora/image /-->' ) );
	}
}
