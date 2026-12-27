<?php

use Webora\Blocks\Rendering\Renderer;
use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StyleEngine\Stylesheet;

class BaseStylesTest extends WP_UnitTestCase {

	public function tear_down(): void {
		remove_all_filters( 'webora_blocks_base_styles' );
		Schema::reset();
		parent::tear_down();
	}

	public function test_base_css_matches_shared_fixture(): void {
		$fixture    = wp_json_file_decode( dirname( __DIR__, 2 ) . '/fixtures/base-styles/button.json', array( 'associative' => true ) );
		$stylesheet = new Stylesheet( Schema::get(), Schema::base_styles() );
		$this->assertSame( implode( '', $fixture['expected'] ), $stylesheet->base_css( $fixture['block'], $fixture['root'] ) );
	}

	public function test_add_base_once_before_user_rules(): void {
		$stylesheet = new Stylesheet( Schema::get(), Schema::base_styles() );
		$stylesheet->add_base();
		$stylesheet->add_base();
		$result = $stylesheet->process( array( 'values' => array( 'border' => array( 'desktop' => array( 'top' => array( 'color' => '#ff0000' ) ) ) ) ) );
		$css    = $stylesheet->pending_css();

		$this->assertSame( 1, substr_count( $css, '.is-style-outline)' ) );
		$this->assertLessThan( strpos( $css, '.' . $result['class'] . '{' ), strpos( $css, '.is-style-outline)' ) );
	}

	public function test_invalid_entries_are_ignored(): void {
		$stylesheet = new Stylesheet(
			Schema::get(),
			array(
				'x/y' => array(
					array( 'modifier' => '{}', 'style' => array( 'values' => array( 'color' => array( 'desktop' => '#000' ) ) ) ),
					array( 'modifier' => '.ok' ),
					'broken',
				),
			)
		);
		$this->assertSame( '', $stylesheet->base_css( 'x/y', '.r' ) );
		$this->assertSame( '', $stylesheet->base_css( 'unknown/block', '.r' ) );
	}

	public function test_renderer_adds_base_styles_for_the_rendered_block(): void {
		$stylesheet = new Stylesheet(
			Schema::get(),
			array( 'core/paragraph' => array( array( 'modifier' => '', 'style' => array( 'values' => array( 'color' => array( 'desktop' => '#111' ) ) ) ) ) )
		);
		( new Renderer( $stylesheet ) )->render( array(), '<p>x</p>', 'core/paragraph' );
		$this->assertStringContainsString( ':root :where(.wp-block-paragraph){color:#111;}', $stylesheet->pending_css() );
	}

	public function test_base_styles_can_be_filtered(): void {
		add_filter(
			'webora_blocks_base_styles',
			static function ( array $styles ) {
				$styles['webora/text'] = array();
				return $styles;
			}
		);
		Schema::reset();
		$this->assertArrayHasKey( 'webora/text', Schema::base_styles() );
	}

	public function test_base_styles_precede_a_user_rule_shared_with_an_earlier_block(): void {
		$stylesheet = new Stylesheet( Schema::get(), Schema::base_styles() );
		$renderer   = new Renderer( $stylesheet );
		$attributes = array( 'wbStyle' => array( 'values' => array( 'color' => array( 'desktop' => '#ff0000' ) ) ) );
		$renderer->render( $attributes, '<div class="wp-block-webora-container"></div>', 'webora/container' );
		$renderer->render( $attributes, '<a class="wp-block-webora-button is-style-outline">Go</a>', 'webora/button' );
		$css = $stylesheet->pending_css();

		$this->assertNotFalse( strpos( $css, '.is-style-outline)' ) );
		$this->assertLessThan( strpos( $css, '{color:#ff0000;}' ), strpos( $css, '.is-style-outline)' ) );
	}

}
