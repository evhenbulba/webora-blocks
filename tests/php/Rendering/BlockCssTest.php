<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\Rendering\BlockCss;

class BlockCssTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		parent::tear_down();
	}

	private function save(): void {
		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
	}

	public function test_tabs_css_follows_breakpoints(): void {
		$this->assertSame(
			'@media (max-width: 1024px){.wp-block-webora-tabs.wb-tabs--accordion-tablet>.wb-tabs__list{display:none}.wp-block-webora-tabs.wb-tabs--accordion-tablet>.wb-tabs__toggle{display:flex}}'
			. '@media (max-width: 767px){.wp-block-webora-tabs.wb-tabs--accordion-mobile>.wb-tabs__list{display:none}.wp-block-webora-tabs.wb-tabs--accordion-mobile>.wb-tabs__toggle{display:flex}}',
			BlockCss::tabs()
		);
		$this->save();
		$this->assertStringContainsString( '@media (max-width: 900px){.wp-block-webora-tabs.wb-tabs--accordion-tablet>', BlockCss::tabs() );
		$this->assertStringContainsString( '@media (max-width: 600px){.wp-block-webora-tabs.wb-tabs--accordion-mobile>', BlockCss::tabs() );
	}

	public function test_slider_css_starts_above_mobile(): void {
		$this->assertSame(
			'@media (min-width: 768px){:where(.wb-slider--arrows-sides){padding-inline:56px}.wb-slider--arrows-sides>.wb-slider__controls>.wb-slider__arrow{position:absolute;top:calc(50% - 36px)}.wb-slider--arrows-sides>.wb-slider__controls>.wb-slider__arrow--prev{inset-inline-start:0}.wb-slider--arrows-sides>.wb-slider__controls>.wb-slider__arrow--next{inset-inline-end:0}}',
			BlockCss::slider()
		);
		$this->save();
		$this->assertStringStartsWith( '@media (min-width: 601px){', BlockCss::slider() );
	}

	public function test_register_attaches_css_to_block_styles(): void {
		$GLOBALS['wp_styles'] = null;
		foreach ( array( 'tabs', 'slider' ) as $block ) {
			wp_register_style( generate_block_asset_handle( 'webora/' . $block, 'style' ), false, array(), '1' );
		}
		BlockCss::register();
		$this->assertSame( array( BlockCss::tabs() ), wp_styles()->get_data( 'webora-tabs-style', 'after' ) );
		$this->assertSame( array( BlockCss::slider() ), wp_styles()->get_data( 'webora-slider-style', 'after' ) );
		$GLOBALS['wp_styles'] = null;
	}

	public function test_block_styles_print_the_css(): void {
		$this->assertNotFalse( has_action( 'init', array( BlockCss::class, 'register' ) ) );
	}
}
