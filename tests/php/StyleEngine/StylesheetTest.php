<?php

use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StyleEngine\Stylesheet;

class StylesheetTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		$GLOBALS['wp_styles'] = null;
		wp_cache_flush();
	}

	private function style( string $padding ): array {
		return array(
			'version' => 1,
			'values'  => array( 'padding' => array( 'desktop' => array( 'top' => $padding ) ) ),
		);
	}

	public function test_returns_null_without_valid_styles(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$this->assertNull( $stylesheet->process( array() ) );
		$this->assertNull( $stylesheet->process( array( 'values' => array( 'width' => array( 'desktop' => '12' ) ) ) ) );
		$this->assertSame( '', $stylesheet->pending_css() );
	}

	public function test_identical_styles_share_one_rule(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$first      = $stylesheet->process( $this->style( '10px' ) );
		$second     = $stylesheet->process( $this->style( '10px' ) );
		$other      = $stylesheet->process( $this->style( '20px' ) );

		$this->assertMatchesRegularExpression( '/^wb-[0-9a-f]{8}$/', $first['class'] );
		$this->assertSame( $first['class'], $second['class'] );
		$this->assertNotSame( $first['class'], $other['class'] );
		$this->assertSame( 1, substr_count( $stylesheet->pending_css(), '.' . $first['class'] . '{' ) );
	}

	public function test_hash_without_parts_is_unchanged(): void {
		$schema     = Schema::get();
		$stylesheet = new Stylesheet( $schema );
		$normalized = array( 'values' => array( 'width' => array( 'desktop' => '50%' ) ) );
		$expected   = substr( md5( (string) wp_json_encode( array( $normalized, $schema['compilerVersion'], $schema['version'], $schema['breakpoints'] ) ) ), 0, 8 );
		$parts      = array(
			'header' => array(
				'selector' => ' > .h',
				'states'   => array(),
			),
		);
		$this->assertSame( $expected, $stylesheet->hash( $normalized, $parts ) );
	}

	public function test_hash_depends_on_part_declarations(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$normalized = array( 'parts' => array( 'header' => array( 'values' => array( 'width' => array( 'desktop' => '50%' ) ) ) ) );
		$part       = static function ( string $selector ): array {
			return array(
				'selector' => $selector,
				'states'   => array(),
			);
		};
		$this->assertNotSame(
			$stylesheet->hash( $normalized, array( 'header' => $part( ' > .a' ) ) ),
			$stylesheet->hash( $normalized, array( 'header' => $part( ' > .b' ) ) )
		);
		// Declarations of parts the style does not use do not matter.
		$this->assertSame(
			$stylesheet->hash( $normalized, array( 'header' => $part( ' > .a' ) ) ),
			$stylesheet->hash(
				$normalized,
				array(
					'header' => $part( ' > .a' ),
					'icon'   => $part( ' > .i' ),
				)
			)
		);
	}

	public function test_style_with_only_parts_gets_a_class(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$result     = $stylesheet->process(
			array( 'parts' => array( 'header' => array( 'values' => array( 'width' => array( 'desktop' => '50%' ) ) ) ) ),
			array(
				'header' => array(
					'selector' => ' > .h',
					'states'   => array(),
				),
			)
		);
		$this->assertNotNull( $result );
		$this->assertStringContainsString( '.' . $result['class'] . ' > .h{width:50%;}', $stylesheet->pending_css() );
		$this->assertFalse( $result['has_entrance'] );
	}

	public function test_hash_depends_on_compiler_version(): void {
		$schema     = Schema::get();
		$normalized = array( 'values' => array( 'display' => array( 'desktop' => 'grid' ) ) );
		$current    = ( new Stylesheet( $schema ) )->hash( $normalized );
		++$schema['compilerVersion'];
		$this->assertNotSame( $current, ( new Stylesheet( $schema ) )->hash( $normalized ) );
	}

	public function test_reports_overlay(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$this->assertTrue( $stylesheet->process( array( 'values' => array( 'overlayOpacity' => array( 'desktop' => 0.5 ) ) ) )['has_overlay'] );
		$this->assertFalse( $stylesheet->process( $this->style( '1px' ) )['has_overlay'] );
	}

	public function test_flush_enqueues_inline_style_and_clears_pending(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$result     = $stylesheet->process( $this->style( '10px' ) );
		$stylesheet->flush();

		$this->assertTrue( wp_style_is( 'webora-blocks-styles-1', 'enqueued' ) );
		$this->assertStringContainsString( '.' . $result['class'] . '{padding-top:10px;}', implode( '', wp_styles()->get_data( 'webora-blocks-styles-1', 'after' ) ) );
		$this->assertSame( '', $stylesheet->pending_css() );
	}

	public function test_second_flush_uses_new_handle(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$stylesheet->process( $this->style( '10px' ) );
		$stylesheet->flush();
		$stylesheet->flush();
		$this->assertFalse( wp_style_is( 'webora-blocks-styles-2', 'registered' ) );

		$late = $stylesheet->process( $this->style( '30px' ) );
		$stylesheet->flush();
		$this->assertTrue( wp_style_is( 'webora-blocks-styles-2', 'enqueued' ) );
		$this->assertStringContainsString( '.' . $late['class'] . '{', implode( '', wp_styles()->get_data( 'webora-blocks-styles-2', 'after' ) ) );
	}

	public function test_link_targets_do_not_add_overlay(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$result     = $stylesheet->process( array( 'values' => array( 'linkColor' => array( 'desktop' => '#000' ) ) ) );
		$this->assertFalse( $result['has_overlay'] );
	}

	public function test_merge_puts_block_values_over_the_preset(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$merged     = $stylesheet->merge(
			array( 'values' => array( 'color' => array( 'desktop' => '#000000' ), 'width' => array( 'desktop' => '50%' ) ) ),
			array( 'values' => array( 'color' => array( 'desktop' => '#ffffff' ) ) )
		);
		$this->assertEquals(
			array( 'values' => array( 'color' => array( 'desktop' => '#ffffff' ), 'width' => array( 'desktop' => '50%' ) ) ),
			$merged
		);
	}

	public function test_reports_entrance(): void {
		$stylesheet = new Stylesheet( Schema::get() );
		$this->assertTrue( $stylesheet->process( array( 'values' => array( 'entrance' => array( 'mobile' => array( 'effect' => 'fade' ) ) ) ) )['has_entrance'] );
		$this->assertFalse( $stylesheet->process( array( 'values' => array( 'opacity' => array( 'desktop' => 0.5 ) ) ) )['has_entrance'] );
		$this->assertNull( $stylesheet->process( array( 'values' => array( 'entrance' => array( 'desktop' => array( 'effect' => 'spin' ) ) ) ) ), 'An invalid entrance gives no style.' );
	}
}
