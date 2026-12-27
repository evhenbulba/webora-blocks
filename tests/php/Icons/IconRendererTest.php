<?php

use Webora\Blocks\Icons\IconRenderer;

class IconRendererTest extends WP_UnitTestCase {

	public function test_icon_block_inserts_svg_inside_the_root(): void {
		$html = IconRenderer::icon_block( '<span class="wp-block-webora-icon wb-1"></span>', array( 'icon' => 'arrow-right' ) );
		$this->assertMatchesRegularExpression( '/^<span class="wp-block-webora-icon wb-1"><svg [^>]*aria-hidden="true"[^>]*>.*<\/svg><\/span>$/s', $html );

		$link = IconRenderer::icon_block( '<a class="wp-block-webora-icon" href="#x"></a>', array( 'icon' => 'arrow-right', 'label' => 'Next' ) );
		$this->assertMatchesRegularExpression( '/^<a class="wp-block-webora-icon" href="#x"><svg [^>]*aria-label="Next"[^>]*>.*<\/svg><\/a>$/s', $link );
	}

	public function test_unknown_icon_keeps_markup(): void {
		$html = '<span class="wp-block-webora-icon"></span>';
		$this->assertSame( $html, IconRenderer::icon_block( $html, array( 'icon' => 'no-such-icon' ) ) );
		$this->assertSame( $html, IconRenderer::icon_block( $html, array() ) );
	}

	public function test_button_icon_before_or_after_text(): void {
		$button = '<a class="wp-block-webora-button" href="#x">Go</a>';
		$this->assertMatchesRegularExpression( '/^<a class="wp-block-webora-button" href="#x">Go<svg .*<\/svg><\/a>$/s', IconRenderer::button( $button, array( 'icon' => 'arrow-right' ) ) );
		$this->assertMatchesRegularExpression( '/^<a class="wp-block-webora-button" href="#x"><svg .*<\/svg>Go<\/a>$/s', IconRenderer::button( $button, array( 'icon' => 'arrow-right', 'iconPosition' => 'before' ) ) );
		$this->assertSame( $button, IconRenderer::button( $button, array() ) );
	}
}
