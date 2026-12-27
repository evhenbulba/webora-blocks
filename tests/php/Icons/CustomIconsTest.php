<?php

use Webora\Blocks\Icons\CustomIcons;

class CustomIconsTest extends WP_UnitTestCase {

	const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16z"/></svg>';

	public function set_up(): void {
		parent::set_up();
		CustomIcons::reset();
	}

	public function tear_down(): void {
		delete_option( CustomIcons::OPTION );
		CustomIcons::reset();
		parent::tear_down();
	}

	public function test_adds_icons_with_free_slugs(): void {
		$icon = CustomIcons::add( ' Brand Logo ', self::SVG );
		$this->assertSame( 'brand-logo', $icon['slug'] );
		$this->assertSame( 'Brand Logo', $icon['label'] );
		$this->assertSame( '0 0 16 16', $icon['viewBox'] );
		$this->assertSame( 'fill', $icon['mode'] );
		$this->assertSame( 'brand-logo-2', CustomIcons::add( 'Brand logo', self::SVG )['slug'] );
		$this->assertSame( 'icon', CustomIcons::add( '!!!', self::SVG )['slug'] );
		$this->assertSame( 'Icon', CustomIcons::add( '', self::SVG )['label'] );

		CustomIcons::reset();
		$this->assertSame( array( 'brand-logo', 'brand-logo-2', 'icon', 'icon-2' ), wp_list_pluck( CustomIcons::all(), 'slug' ) );
		$this->assertSame( 'Brand Logo', CustomIcons::get( 'brand-logo' )['label'] );
		$this->assertNull( CustomIcons::get( 'nope' ) );
	}

	public function test_passes_sanitizer_errors_on(): void {
		$this->assertSame( 'webora_svg_invalid', CustomIcons::add( 'Bad', '<html/>' )->get_error_code() );
		$this->assertSame( array(), CustomIcons::all() );
	}

	public function test_limit(): void {
		$icons = array();
		for ( $i = 0; $i < CustomIcons::LIMIT; $i++ ) {
			$icons[] = array(
				'slug'    => 'icon-' . $i,
				'label'   => 'Icon',
				'viewBox' => '0 0 1 1',
				'mode'    => 'fill',
				'nodes'   => array(),
			);
		}
		update_option( CustomIcons::OPTION, array( 'icons' => $icons ) );
		$this->assertSame( 'webora_icons_limit', CustomIcons::add( 'One more', self::SVG )->get_error_code() );
	}

	public function test_rename_and_delete(): void {
		CustomIcons::add( 'Logo', self::SVG );
		$this->assertSame( 'New name', CustomIcons::rename( 'logo', 'New name' )['label'] );
		$this->assertSame( 'logo', CustomIcons::get( 'logo' )['slug'] );
		$this->assertSame( 'webora_icon_not_found', CustomIcons::rename( 'nope', 'X' )->get_error_code() );

		$this->assertTrue( CustomIcons::delete( 'logo' ) );
		$this->assertNull( CustomIcons::get( 'logo' ) );
		$this->assertSame( 404, CustomIcons::delete( 'logo' )->get_error_data()['status'] );
	}

	public function test_icons_are_not_autoloaded(): void {
		CustomIcons::add( 'Logo', self::SVG );
		wp_cache_delete( 'alloptions', 'options' );
		$this->assertArrayNotHasKey( CustomIcons::OPTION, wp_load_alloptions() );
	}

	public function test_broken_option_reads_as_empty(): void {
		update_option( CustomIcons::OPTION, array( 'icons' => array( 'x', array( 'slug' => 'a' ) ) ) );
		$this->assertSame( array(), CustomIcons::all() );
	}
}
