<?php

use Webora\Blocks\StyleEngine\Sanitizer;
use Webora\Blocks\StyleEngine\Schema;

class SanitizerTest extends WP_UnitTestCase {

	private function sanitize( array $style ): array {
		return ( new Sanitizer( Schema::get() ) )->sanitize( $style );
	}

	public function test_orders_by_schema_and_drops_invalid_values(): void {
		$result = $this->sanitize(
			array(
				'values' => array(
					'padding' => array(
						'mobile'  => array( 'top' => '8px' ),
						'desktop' => array(
							'left'   => '4px',
							'top'    => '16px',
							'bottom' => 'oops',
						),
					),
					'display' => array(
						'desktop'    => 'grid',
						'widescreen' => 'flex',
					),
					'unknown' => array( 'desktop' => 'x' ),
					'width'   => array( 'desktop' => '12' ),
				),
			)
		);
		$this->assertSame(
			array(
				'values' => array(
					'display' => array( 'desktop' => 'grid' ),
					'padding' => array(
						'desktop' => array(
							'top'  => '16px',
							'left' => '4px',
						),
						'mobile'  => array( 'top' => '8px' ),
					),
				),
			),
			$result
		);
	}

	public function test_states_accept_only_stateful_properties(): void {
		$result = $this->sanitize(
			array(
				'states' => array(
					'hover'  => array(
						'backgroundColor' => array( 'desktop' => '#111' ),
						'padding'         => array( 'desktop' => array( 'top' => '1px' ) ),
					),
					'active' => array( 'backgroundColor' => array( 'desktop' => '#222' ) ),
				),
			)
		);
		$this->assertSame( array( 'states' => array( 'hover' => array( 'backgroundColor' => array( 'desktop' => '#111' ) ) ) ), $result );
	}

	public function test_malformed_input_is_ignored_without_notices(): void {
		$this->assertSame( array(), $this->sanitize( array( 'values' => 'broken' ) ) );
		$this->assertSame( array(), $this->sanitize( array( 'values' => array( 'padding' => 'x' ) ) ) );
		$this->assertSame( array(), $this->sanitize( array( 'states' => 'broken' ) ) );
		$this->assertSame( array(), $this->sanitize( array( 'values' => array( 'padding' => array( 'desktop' => 'not-sides' ) ) ) ) );
	}

	public function test_parts_skip_entrance_and_overlay(): void {
		$entrance = wp_json_file_decode( dirname( __DIR__, 2 ) . '/fixtures/style/entrance.json', array( 'associative' => true ) )['input']['values']['entrance'];
		$parts    = array(
			'header' => array(
				'selector' => ' > .h',
				'states'   => array(),
			),
		);
		$result   = ( new Sanitizer( Schema::get() ) )->sanitize(
			array(
				'parts' => array(
					'header' => array(
						'values' => array(
							'entrance'       => $entrance,
							'overlayOpacity' => array( 'desktop' => 0.5 ),
							'opacity'        => array( 'desktop' => 0.5 ),
						),
					),
				),
			),
			$parts
		);
		$this->assertSame( array( 'parts' => array( 'header' => array( 'values' => array( 'opacity' => array( 'desktop' => '0.5' ) ) ) ) ), $result );
	}

	public function test_filter_keeps_parts_without_declarations(): void {
		$style = array(
			'values' => array( 'width' => array( 'desktop' => '50%' ) ),
			'parts'  => array(
				'header' => array(
					'values' => array(
						'color' => array( 'desktop' => '#000000' ),
						'width' => array( 'desktop' => 'nope' ),
					),
					'states' => array(
						'open' => array( 'color' => array( 'desktop' => '#ff0000' ) ),
						'Bad'  => array( 'color' => array( 'desktop' => '#ff0000' ) ),
					),
				),
				'Bad'    => array( 'values' => array( 'color' => array( 'desktop' => '#000000' ) ) ),
				'empty'  => array( 'values' => array( 'width' => array( 'desktop' => 'nope' ) ) ),
			),
		);
		$this->assertSame(
			array(
				'values' => array( 'width' => array( 'desktop' => '50%' ) ),
				'parts'  => array(
					'header' => array(
						'values' => array( 'color' => array( 'desktop' => '#000000' ) ),
						'states' => array( 'open' => array( 'color' => array( 'desktop' => '#ff0000' ) ) ),
					),
				),
			),
			( new Sanitizer( Schema::get() ) )->filter( $style )
		);
	}

	public function test_slides_per_view_accepts_whole_numbers_from_1_to_6(): void {
		$result = $this->sanitize(
			array(
				'values' => array(
					'slidesPerView' => array(
						'desktop' => 0,
						'tablet'  => 2.5,
						'mobile'  => '3',
					),
				),
			)
		);
		$this->assertSame( array( 'values' => array( 'slidesPerView' => array( 'mobile' => '3' ) ) ), $result );
		$this->assertSame( array(), $this->sanitize( array( 'values' => array( 'slidesPerView' => array( 'desktop' => 7 ) ) ) ) );
	}
}
