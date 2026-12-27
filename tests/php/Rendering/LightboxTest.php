<?php

use Webora\Blocks\Core\LightboxAssets;
use Webora\Blocks\Rendering\Lightbox;

class LightboxTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_scripts'] = null;
		$GLOBALS['wp_styles']  = null;
	}

	private function figure( string $img = '<img src="https://example.com/a.jpg" alt="A &amp; B"/>', string $inner = '' ): string {
		return '<figure class="wp-block-webora-image wb-1a2b3c4d">' . $img . $inner . '</figure>';
	}

	public function test_adds_a_trigger_after_the_image(): void {
		$html = Lightbox::image( $this->figure( '<img src="https://example.com/a.jpg" alt="A &amp; B"/>', '<figcaption class="wp-element-caption">Cap</figcaption>' ), array( 'lightbox' => true ) );
		$this->assertSame(
			'<figure class="wp-block-webora-image wb-1a2b3c4d wb-has-lightbox"><img src="https://example.com/a.jpg" alt="A &amp; B"/>'
			. '<button type="button" class="wb-lightbox__trigger" aria-haspopup="dialog" aria-label="Enlarge image: A &amp; B" data-wb-full="https://example.com/a.jpg"></button>'
			. '<figcaption class="wp-element-caption">Cap</figcaption></figure>',
			$html
		);
		$this->assertTrue( wp_script_is( LightboxAssets::HANDLE, 'enqueued' ), 'Run `npm run build` before PHP tests.' );
		$this->assertStringContainsString( 'window.weboraBlocksLightbox = {"labels":', implode( '', wp_scripts()->get_data( LightboxAssets::HANDLE, 'before' ) ) );
	}

	public function test_uses_the_full_size_of_the_attachment(): void {
		$id   = self::factory()->attachment->create_upload_object( DIR_TESTDATA . '/images/canola.jpg' );
		$full = wp_get_attachment_image_url( $id, 'full' );
		$html = Lightbox::image( $this->figure( '<img class="wp-image-' . $id . '" src="https://example.com/small.jpg" alt=""/>' ), array( 'lightbox' => true ) );
		$this->assertStringContainsString( 'aria-label="Enlarge image"', $html );
		$this->assertStringContainsString( 'data-wb-full="' . esc_url( $full ) . '"', $html );
		wp_delete_attachment( $id, true );
	}

	public function test_linked_images_keep_their_link(): void {
		$linked = '<figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="https://example.com"><img src="https://example.com/a.jpg" alt="A"/></a></figure>';
		$this->assertSame( $linked, Lightbox::image( $linked, array( 'lightbox' => true ) ) );
	}

	public function test_no_lightbox_no_assets(): void {
		$figure = $this->figure();
		$this->assertSame( $figure, Lightbox::image( $figure, array() ) );
		$this->assertSame( $figure, Lightbox::gallery( $figure, array( 'lightbox' => false ) ) );
		$this->assertFalse( wp_script_is( LightboxAssets::HANDLE, 'enqueued' ) );
		$this->assertFalse( wp_style_is( LightboxAssets::HANDLE, 'enqueued' ) );
	}

	public function test_gallery_adds_triggers_once_to_every_unlinked_image(): void {
		$own     = Lightbox::image( $this->figure( '<img src="https://example.com/own.jpg" alt="Own"/>' ), array( 'lightbox' => true ) );
		$plain   = $this->figure( '<img src="https://example.com/plain.jpg" alt="Plain"/>' );
		$linked  = '<figure class="wp-block-webora-image"><a class="wp-block-webora-image__link" href="#x"><img src="https://example.com/l.jpg" alt="L"/></a></figure>';
		$gallery = Lightbox::gallery( '<div class="wp-block-webora-gallery">' . $own . $plain . $linked . '</div>', array( 'lightbox' => true ) );

		$this->assertSame( 2, substr_count( $gallery, 'class="wb-lightbox__trigger"' ) );
		$this->assertStringContainsString( 'data-wb-full="https://example.com/plain.jpg"', $gallery );
		$this->assertStringNotContainsString( 'l.jpg"></button>', $gallery );
	}

	public function test_attributes_are_escaped(): void {
		$html = Lightbox::image( $this->figure( '<img src="https://example.com/a.jpg?x=&quot;y" alt="&quot;&gt;&lt;script&gt;"/>' ), array( 'lightbox' => true ) );
		$this->assertStringNotContainsString( '<script>', $html );
		$this->assertStringContainsString( 'aria-label="Enlarge image: &quot;&gt;&lt;script&gt;"', $html );
	}

	public function test_rendered_image_block_gets_the_trigger(): void {
		$html = do_blocks( '<!-- wp:webora/image {"lightbox":true} --><figure class="wp-block-webora-image"><img src="https://example.com/a.jpg" alt="A"/></figure><!-- /wp:webora/image -->' );
		$this->assertStringContainsString( 'wb-lightbox__trigger', $html );
	}
}
