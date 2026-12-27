<?php

use Webora\Blocks\Rendering\Accordion;
use Webora\Blocks\Rendering\FaqSchema;

class AccordionTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		// Other tests render patterns with accordions, which advance the counter.
		Accordion::reset();
	}

	public function tear_down(): void {
		Accordion::reset();
		FaqSchema::reset();
		parent::tear_down();
	}

	private function item( string $title = 'Q', string $content = '<p>A</p>', bool $open = false ): string {
		return '<details' . ( $open ? ' open' : '' ) . ' class="wp-block-webora-accordion-item"><summary class="wp-block-webora-accordion-item__header"><span class="wp-block-webora-accordion-item__title">' . $title . '</span></summary><div class="wp-block-webora-accordion-item__content">' . $content . '</div></details>';
	}

	private function accordion( string $inner ): string {
		return '<div class="wp-block-webora-accordion">' . $inner . '</div>';
	}

	/**
	 * A WP_Block of an accordion item with the given context.
	 *
	 * @param array $context Context.
	 */
	private function block( array $context ): WP_Block {
		return new WP_Block(
			array(
				'blockName'    => 'webora/accordion-item',
				'attrs'        => array(),
				'innerBlocks'  => array(),
				'innerHTML'    => '',
				'innerContent' => array(),
			),
			$context
		);
	}

	public function test_single_mode_names_items_and_keeps_one_open(): void {
		$html = Accordion::accordion( $this->accordion( $this->item( 'A', '', true ) . $this->item( 'B', '', true ) ), array( 'single' => true ) );
		$this->assertSame( 2, substr_count( $html, 'name="wb-accordion-1"' ) );
		$this->assertSame( 1, preg_match_all( '/<details[^>]*\sopen[\s>]/', $html ) );
		$this->assertMatchesRegularExpression( '/^<div class="wp-block-webora-accordion"><details[^>]*\sopen[\s>][^<]*<summary[^>]*><span[^>]*>A</', $html, 'The first open item stays open.' );

		$second = Accordion::accordion( $this->accordion( $this->item() ), array() );
		$this->assertStringContainsString( 'name="wb-accordion-2"', $second, 'Single mode is the default.' );
	}

	public function test_anchor_names_the_group(): void {
		$html = Accordion::accordion(
			$this->accordion( $this->item() ),
			array(
				'single' => true,
				'anchor' => 'FAQ list',
			)
		);
		$this->assertStringContainsString( 'name="wb-accordion-faq-list"', $html );
	}

	public function test_multiple_mode_leaves_items_alone(): void {
		$markup = $this->accordion( $this->item( 'A', '', true ) . $this->item( 'B', '', true ) );
		$this->assertSame( $markup, Accordion::accordion( $markup, array( 'single' => false ) ) );
	}

	public function test_nested_accordion_keeps_its_own_name(): void {
		$inner = Accordion::accordion( $this->accordion( $this->item( 'In' ) ), array( 'single' => true ) );
		$html  = Accordion::accordion( $this->accordion( $this->item( 'Out', $inner ) ), array( 'single' => true ) );
		$this->assertSame( 1, substr_count( $html, 'name="wb-accordion-1"' ) );
		$this->assertSame( 1, substr_count( $html, 'name="wb-accordion-2"' ) );
		$this->assertMatchesRegularExpression( '/<details[^>]*name="wb-accordion-2"[^>]*><summary[^>]*><span[^>]*>Out/', $html );
	}

	/**
	 * @dataProvider data_icons
	 *
	 * @param string $icon     Icon setting.
	 * @param string $position Icon position.
	 * @param string $pattern  Expected markup.
	 */
	public function test_adds_the_icon_from_context( string $icon, string $position, string $pattern ): void {
		$block = $this->block(
			array(
				'webora/accordionIcon'         => $icon,
				'webora/accordionIconPosition' => $position,
			)
		);
		$this->assertMatchesRegularExpression( $pattern, Accordion::item( $this->item(), array(), $block ) );
	}

	public static function data_icons(): array {
		return array(
			'chevron at the end' => array( 'chevron', 'end', '#__title">Q</span><span class="wb-accordion__icon wb-accordion__icon--chevron" aria-hidden="true"><svg[^>]*><path d="m6 9 6 6 6-6"/></svg></span></summary>#' ),
			'plus at the start'  => array( 'plus', 'start', '#__header"><span class="wb-accordion__icon wb-accordion__icon--plus" aria-hidden="true"><svg#' ),
			'none'               => array( 'none', 'end', '#__header"><span class="wp-block-webora-accordion-item__title">Q</span></summary>#' ),
			'unknown'            => array( 'star', 'end', '#__header"><span class="wp-block-webora-accordion-item__title">Q</span></summary>#' ),
		);
	}

	public function test_without_context_uses_the_chevron_at_the_end(): void {
		$this->assertStringContainsString( 'wb-accordion__icon--chevron', Accordion::item( $this->item(), array() ) );
	}

	public function test_collects_faq_items_only_when_enabled(): void {
		Accordion::item( $this->item( 'Q', '<p class="x">A</p>' ), array(), $this->block( array( 'webora/accordionFaq' => false ) ) );
		$this->assertNull( FaqSchema::data() );

		Accordion::item( $this->item( 'Q &amp; <em>A</em>', '<p class="x">Answer</p>' ), array(), $this->block( array( 'webora/accordionFaq' => true ) ) );
		$this->assertSame(
			array(
				'@type'          => 'Question',
				'name'           => 'Q & A',
				'acceptedAnswer' => array(
					'@type' => 'Answer',
					'text'  => '<div><p>Answer</p></div>',
				),
			),
			FaqSchema::data()['mainEntity'][0]
		);
	}
}
