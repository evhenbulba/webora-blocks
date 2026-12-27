<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\Rendering\Tabs;
use const Webora\Blocks\PLUGIN_DIR;

class TabsTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		Tabs::reset();
		// Other tests replace wp_scripts, which drops the view script
		// registered with the block on init: register it again.
		$GLOBALS['wp_scripts'] = null;
		$metadata              = wp_json_file_decode( PLUGIN_DIR . '/build/blocks/tabs/block.json', array( 'associative' => true ) );
		$metadata['file']      = wp_normalize_path( PLUGIN_DIR . '/build/blocks/tabs/block.json' );
		register_block_script_handle( $metadata, 'viewScript' );
	}

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		Tabs::reset();
		parent::tear_down();
	}

	/**
	 * Renders tabs through WordPress so inner blocks and view scripts work.
	 *
	 * @param array  $titles Tab titles.
	 * @param array  $attrs  Tabs attributes.
	 * @param string $inner  Content of the first panel.
	 */
	private function render( array $titles, array $attrs = array(), string $inner = '<p>A</p>' ): string {
		return do_blocks( $this->markup( $titles, $attrs, $inner ) );
	}

	/**
	 * Block markup of tabs.
	 *
	 * @param array  $titles Tab titles.
	 * @param array  $attrs  Tabs attributes.
	 * @param string $inner  Content of the first panel.
	 */
	private function markup( array $titles, array $attrs = array(), string $inner = '<p>A</p>' ): string {
		$panels = '';
		foreach ( $titles as $index => $title ) {
			$panels .= '<!-- wp:webora/tab ' . wp_json_encode( array( 'title' => $title ) ) . ' --><div class="wp-block-webora-tab">' . ( 0 === $index ? $inner : '<p>B</p>' ) . '</div><!-- /wp:webora/tab -->';
		}
		$json = $attrs ? ' ' . wp_json_encode( $attrs ) : '';
		$id   = isset( $attrs['anchor'] ) ? ' id="' . $attrs['anchor'] . '"' : '';
		return '<!-- wp:webora/tabs' . $json . ' --><div class="wp-block-webora-tabs"' . $id . '>' . $panels . '</div><!-- /wp:webora/tabs -->';
	}

	/**
	 * ARIA attributes of the panels in the markup, in order.
	 *
	 * @param string $html Rendered markup.
	 */
	private function panels( string $html ): array {
		$tags   = new WP_HTML_Tag_Processor( $html );
		$panels = array();
		while ( $tags->next_tag( array( 'class_name' => 'wp-block-webora-tab' ) ) ) {
			$panel = array();
			foreach ( array( 'id', 'role', 'aria-labelledby', 'tabindex', 'hidden' ) as $name ) {
				$panel[ $name ] = $tags->get_attribute( $name );
			}
			$panels[] = $panel;
		}
		return $panels;
	}

	public function test_blocks_are_registered(): void {
		$tabs = WP_Block_Type_Registry::get_instance()->get_registered( 'webora/tabs' );
		$this->assertNotNull( $tabs, 'Run `npm run build` before PHP tests.' );
		$this->assertSame( array( 'list', 'tab', 'panel', 'toggle' ), array_keys( $tabs->supports['webora']['parts'] ) );
		$this->assertContains( 'webora-tabs-view-script', $tabs->view_script_handles );
		$this->assertTrue( WP_Block_Type_Registry::get_instance()->get_registered( 'webora/tab' )->is_dynamic() );
	}

	public function test_builds_the_tab_list_and_panel_attributes(): void {
		$html = $this->render( array( 'One & two', '' ) );
		$this->assertStringContainsString(
			'<div class="wb-tabs__list" role="tablist">'
			. '<button type="button" role="tab" class="wb-tabs__tab" id="wb-tabs-1-tab-1" aria-controls="wb-tabs-1-panel-1" aria-selected="true">One &amp; two</button>'
			. '<button type="button" role="tab" class="wb-tabs__tab" id="wb-tabs-1-tab-2" aria-controls="wb-tabs-1-panel-2" aria-selected="false" tabindex="-1">Tab 2</button>'
			. '</div>',
			$html
		);
		$this->assertMatchesRegularExpression( '/^<div class="wp-block-webora-tabs wb-[0-9a-f]{8}"><div class="wb-tabs__list"/', $html );
		$this->assertSame(
			array(
				array(
					'id'              => 'wb-tabs-1-panel-1',
					'role'            => 'tabpanel',
					'aria-labelledby' => 'wb-tabs-1-tab-1',
					'tabindex'        => '0',
					'hidden'          => null,
				),
				array(
					'id'              => 'wb-tabs-1-panel-2',
					'role'            => 'tabpanel',
					'aria-labelledby' => 'wb-tabs-1-tab-2',
					'tabindex'        => '0',
					'hidden'          => 'until-found',
				),
			),
			$this->panels( $html )
		);
		$this->assertTrue( wp_script_is( 'webora-tabs-view-script', 'enqueued' ), 'Run `npm run build` before PHP tests.' );
	}

	public function test_titles_are_escaped(): void {
		$html = $this->render( array( '<img src=x onerror=alert(1)>' ) );
		$this->assertStringContainsString( '>&lt;img src=x onerror=alert(1)&gt;</button>', $html );
	}

	public function test_anchor_prefixes_ids(): void {
		$html = $this->render( array( 'A' ), array( 'anchor' => 'pricing' ) );
		$this->assertStringContainsString( 'id="pricing-tab-1"', $html );
		$this->assertStringContainsString( 'id="pricing-panel-1"', $html );
	}

	public function test_nested_tabs_are_left_alone(): void {
		$inner = $this->markup( array( 'In' ), array(), '<p>I</p>' );
		$html  = $this->render( array( 'Out', 'Second' ), array(), $inner );
		$this->assertSame( 2, substr_count( $html, 'role="tablist"' ) );
		foreach ( array( 'wb-tabs-1', 'wb-tabs-2' ) as $prefix ) {
			$this->assertSame( 1, substr_count( $html, 'id="' . $prefix . '-panel-1"' ), $prefix );
		}
		$this->assertSame( 1, substr_count( $html, 'id="wb-tabs-2-panel-2"' ), 'The outer tabs render last.' );
	}

	public function test_accordion_adds_headers_before_panels(): void {
		$html = $this->render( array( 'One & two', '' ), array( 'accordionOn' => 'mobile' ) );
		$this->assertMatchesRegularExpression( '/^<div data-wb-media="\(max-width: 767px\)" class="wp-block-webora-tabs wb-[0-9a-f]{8} wb-tabs--accordion-mobile"><div class="wb-tabs__list"/', $html );
		$this->assertSame( 2, preg_match_all( '#<button type="button" class="wb-tabs__toggle" id="wb-tabs-1-toggle-(\d)" aria-controls="wb-tabs-1-panel-\1" aria-expanded="(true|false)"><span>([^<]*)</span><svg[^>]*>.*?</svg></button><div [^>]*id="wb-tabs-1-panel-\1"#', $html, $toggles ) );
		$this->assertSame( array( '1', '2' ), $toggles[1] );
		$this->assertSame( array( 'true', 'false' ), $toggles[2] );
		$this->assertSame( array( 'One &amp; two', 'Tab 2' ), $toggles[3] );
		// The panels keep their tab roles; the view script switches them.
		$this->assertSame( 'tabpanel', $this->panels( $html )[1]['role'] );
	}

	public function test_accordion_adds_its_media_query(): void {
		$this->assertStringContainsString( 'data-wb-media="(max-width: 767px)"', $this->render( array( 'A', 'B' ), array( 'accordionOn' => 'mobile' ) ) );
		$this->assertStringContainsString( 'data-wb-media="(max-width: 1024px)"', $this->render( array( 'A', 'B' ), array( 'accordionOn' => 'tablet' ) ) );
		$this->assertStringNotContainsString( 'data-wb-media', $this->render( array( 'A', 'B' ) ) );
		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		$this->assertStringContainsString( 'data-wb-media="(max-width: 600px)"', $this->render( array( 'A', 'B' ), array( 'accordionOn' => 'mobile' ) ) );
	}

	public function test_accordion_on_tablets(): void {
		$this->assertStringContainsString( 'wb-tabs--accordion-tablet', $this->render( array( 'A', 'B' ), array( 'accordionOn' => 'tablet' ) ) );
	}

	public function test_without_accordion_the_markup_is_unchanged(): void {
		$plain = $this->render( array( 'A', 'B' ) );
		Tabs::reset();
		$this->assertSame( $plain, $this->render( array( 'A', 'B' ), array( 'accordionOn' => 'none' ) ) );
		$this->assertStringNotContainsString( 'wb-tabs__toggle', $plain );
		$this->assertStringNotContainsString( 'wb-tabs--accordion', $plain );
	}

	public function test_unknown_accordion_value_is_ignored(): void {
		$html = $this->render( array( 'A', 'B' ), array( 'accordionOn' => 'desktop' ) );
		$this->assertStringContainsString( 'role="tablist"', $html );
		$this->assertStringNotContainsString( 'accordion', $html );
	}

	public function test_nested_tabs_get_their_own_headers(): void {
		$inner = $this->markup( array( 'In' ), array(), '<p>I</p>' );
		$html  = $this->render( array( 'Out', 'Second' ), array( 'accordionOn' => 'mobile' ), $inner );
		$this->assertSame( 2, substr_count( $html, 'class="wb-tabs__toggle"' ) );
		$this->assertStringContainsString( 'id="wb-tabs-2-toggle-1"', $html );
		$this->assertStringNotContainsString( 'wb-tabs-1-toggle', $html );
	}

	public function test_no_panels_render_nothing(): void {
		$this->assertSame( '', trim( do_blocks( '<!-- wp:webora/tabs --><div class="wp-block-webora-tabs"></div><!-- /wp:webora/tabs -->' ) ) );
	}

	public function test_pages_without_tabs_load_no_script(): void {
		do_blocks( '<!-- wp:webora/text --><p class="wp-block-webora-text">A</p><!-- /wp:webora/text -->' );
		$this->assertFalse( wp_script_is( 'webora-tabs-view-script', 'enqueued' ) );
	}
}
