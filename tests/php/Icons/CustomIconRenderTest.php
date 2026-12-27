<?php

use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\Icons\IconRenderer;
use Webora\Blocks\Icons\Icons;

class CustomIconRenderTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		Icons::reset();
	}

	public function tear_down(): void {
		delete_option( CustomIcons::OPTION );
		Icons::reset();
		parent::tear_down();
	}

	private function store( array $icon ): void {
		update_option(
			CustomIcons::OPTION,
			array(
				'icons' => array(
					$icon + array(
						'slug'    => 'logo',
						'label'   => 'Logo',
						'viewBox' => '0 0 32 16',
						'mode'    => 'fill',
					),
				),
			)
		);
		Icons::reset();
	}

	public function test_filled_icon(): void {
		$this->store(
			array(
				'nodes' => array(
					array( 'path', array( 'd' => 'M0 0h4' ) ),
					array(
						'g',
						array( 'transform' => 'translate(2 2)' ),
						array( array( 'circle', array( 'r' => '2' ) ) ),
					),
				),
			)
		);
		$this->assertSame(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 16" width="1em" height="1em" fill="currentColor" class="wb-icon wb-icon--custom" aria-hidden="true" focusable="false">'
			. '<path d="M0 0h4"/><g transform="translate(2 2)"><circle r="2"/></g></svg>',
			Icons::svg( 'custom:logo' )
		);
		$this->assertStringContainsString( 'role="img" aria-label="Our &amp; logo"', Icons::svg( 'custom:logo', 'Our & logo' ) );
	}

	public function test_stroked_icon(): void {
		$this->store(
			array(
				'mode'   => 'stroke',
				'stroke' => array(
					'width'    => '1.5',
					'linecap'  => 'round',
					'linejoin' => 'bogus',
				),
				'nodes'  => array( array( 'line', array( 'x2' => '4' ) ) ),
			)
		);
		$this->assertStringStartsWith(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" class="wb-icon wb-icon--custom"',
			Icons::svg( 'custom:logo' )
		);
	}

	public function test_custom_icon_values_are_checked_again(): void {
		$this->store(
			array(
				'viewBox' => '0 0 16 16',
				'nodes'   => array(
					array(
						'path',
						array(
							'd'       => 'M0 0"/><script>alert(1)</script>',
							'onclick' => 'alert(1)',
							'fill'    => 'url(javascript:x)',
						),
					),
					array( 'script', array( 'src' => 'x.js' ) ),
					array( 'image', array( 'href' => 'x.png' ) ),
					'junk',
				),
			)
		);
		$svg = Icons::svg( 'custom:logo' );
		$this->assertStringContainsString( '<path fill="currentColor"/>', $svg );
		$this->assertStringNotContainsString( 'script', $svg );
		$this->assertStringNotContainsString( 'alert', $svg );
		$this->assertStringNotContainsString( 'image', $svg );
	}

	public function test_bad_view_box_and_unknown_icons_render_nothing(): void {
		$this->store(
			array(
				'viewBox' => '0 0 16 16" onload="x',
				'nodes'   => array( array( 'path', array( 'd' => 'M0 0h1' ) ) ),
			)
		);
		$this->assertSame( '', Icons::svg( 'custom:logo' ) );
		$this->assertSame( '', Icons::svg( 'custom:nope' ) );
		$this->assertSame( '', Icons::svg( 'custom:../x' ) );
		$this->assertNull( Icons::nodes( 'custom:nope' ) );
	}

	public function test_groups_deeper_than_the_limit_are_left_out(): void {
		$node = array( 'path', array( 'd' => 'M9 9h1' ) );
		for ( $i = 0; $i < 9; $i++ ) {
			$node = array( 'g', array(), array( $node ) );
		}
		$this->store( array( 'nodes' => array( $node ) ) );
		$this->assertStringNotContainsString( 'M9 9h1', Icons::svg( 'custom:logo' ) );
	}

	public function test_blocks_show_custom_icons(): void {
		$this->store( array( 'nodes' => array( array( 'path', array( 'd' => 'M0 0h4' ) ) ) ) );
		$this->assertStringContainsString(
			'<span class="wp-block-webora-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 16"',
			IconRenderer::icon_block( '<span class="wp-block-webora-icon"></span>', array( 'icon' => 'custom:logo' ) )
		);
		$this->assertStringContainsString( 'wb-icon--custom', IconRenderer::button( '<a class="wp-block-webora-button" href="#">Go</a>', array( 'icon' => 'custom:logo' ) ) );

		delete_option( CustomIcons::OPTION );
		Icons::reset();
		$html = '<span class="wp-block-webora-icon"></span>';
		$this->assertSame( $html, IconRenderer::icon_block( $html, array( 'icon' => 'custom:logo' ) ) );
	}
}
