<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StyleEngine\Stylesheet;
use const Webora\Blocks\PLUGIN_DIR;

class BreakpointsTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		remove_all_filters( 'webora_blocks_style_schema' );
		Schema::reset();
		parent::tear_down();
	}

	public function test_defaults(): void {
		$this->assertSame(
			array(
				'tablet'   => 1024,
				'mobile'   => 767,
				'revision' => 0,
			),
			Breakpoints::get()
		);
		update_option( Breakpoints::OPTION, 'x' );
		$this->assertSame( 1024, Breakpoints::get()['tablet'] );
		update_option(
			Breakpoints::OPTION,
			array(
				'tablet'   => 'a',
				'mobile'   => 600,
				'revision' => 3,
			)
		);
		$this->assertSame(
			array(
				'tablet'   => 1024,
				'mobile'   => 767,
				'revision' => 3,
			),
			Breakpoints::get()
		);
	}

	/**
	 * @dataProvider data_validate
	 */
	public function test_validate( $input, array $values, array $errors ): void {
		$result = Breakpoints::validate( $input );
		$this->assertSame( $values, $result['values'] );
		$this->assertSame( $errors, array_keys( $result['errors'] ) );
	}

	public function data_validate(): array {
		return array(
			'valid'         => array(
				array(
					'tablet' => 900,
					'mobile' => 600,
				),
				array(
					'tablet' => 900,
					'mobile' => 600,
				),
				array(),
			),
			'digit strings' => array(
				array(
					'tablet' => '900',
					'mobile' => '600',
				),
				array(
					'tablet' => 900,
					'mobile' => 600,
				),
				array(),
			),
			'lowest'        => array(
				array(
					'tablet' => 781,
					'mobile' => 480,
				),
				array(
					'tablet' => 781,
					'mobile' => 480,
				),
				array(),
			),
			'highest'       => array(
				array(
					'tablet' => 1600,
					'mobile' => 777,
				),
				array(
					'tablet' => 1600,
					'mobile' => 777,
				),
				array(),
			),
			'out of range'  => array(
				array(
					'tablet' => 780,
					'mobile' => 778,
				),
				array(),
				array( 'tablet', 'mobile' ),
			),
			'too wide'      => array(
				array(
					'tablet' => 1601,
					'mobile' => 479,
				),
				array(),
				array( 'tablet', 'mobile' ),
			),
			'not whole'     => array(
				array(
					'tablet' => 900.5,
					'mobile' => '600px',
				),
				array(),
				array( 'tablet', 'mobile' ),
			),
			'missing'       => array(
				array( 'tablet' => 900 ),
				array( 'tablet' => 900 ),
				array( 'mobile' ),
			),
			'not an array'  => array( null, array(), array( 'tablet', 'mobile' ) ),
		);
	}

	public function test_save_bumps_revision_only_on_change(): void {
		$saved = Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		$this->assertSame(
			array(
				'tablet'   => 900,
				'mobile'   => 600,
				'revision' => 1,
			),
			$saved
		);
		$this->assertSame(
			1,
			Breakpoints::save(
				array(
					'tablet' => '900',
					'mobile' => 600,
				),
				1
			)['revision']
		);
		$this->assertSame( $saved, Breakpoints::get() );
	}

	public function test_save_rejects_stale_revision(): void {
		$error = Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			5
		);
		$this->assertSame( 'webora_breakpoints_stale', $error->get_error_code() );
		$this->assertSame( 409, $error->get_error_data()['status'] );
	}

	public function test_save_rejects_invalid_values(): void {
		$error = Breakpoints::save(
			array(
				'tablet' => 700,
				'mobile' => 600,
			),
			0
		);
		$this->assertSame( 'webora_breakpoints_invalid', $error->get_error_code() );
		$this->assertSame( 400, $error->get_error_data()['status'] );
		$this->assertSame( array( 'tablet' ), array_keys( $error->get_error_data()['errors'] ) );
		$this->assertFalse( get_option( Breakpoints::OPTION ) );
	}

	public function test_media(): void {
		$this->assertSame( '@media (max-width: 767px)', Breakpoints::media( 'mobile' ) );
		$this->assertSame( '@media (max-width: 1024px)', Breakpoints::media( 'tablet' ) );
		$this->assertSame( '', Breakpoints::media( 'desktop' ) );
		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		$this->assertSame( '@media (max-width: 600px)', Breakpoints::media( 'mobile' ) );
	}

	public function test_schema_uses_saved_breakpoints(): void {
		$this->assertSame(
			array(
				'tablet' => 1024,
				'mobile' => 767,
			),
			Schema::get()['breakpoints']
		);
		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		$this->assertSame(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			Schema::get()['breakpoints']
		);
	}

	public function test_filter_overrides_saved_breakpoints(): void {
		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		add_filter(
			'webora_blocks_style_schema',
			static function ( array $schema ) {
				$schema['breakpoints']['mobile'] = 500;
				return $schema;
			}
		);
		Schema::reset();
		$this->assertSame( 500, Schema::get()['breakpoints']['mobile'] );
	}

	public function test_default_breakpoints_keep_hashes(): void {
		$file  = wp_json_file_decode( PLUGIN_DIR . '/schema/style-schema.json', array( 'associative' => true ) );
		$style = array( 'padding' => array( 'desktop' => array( 'top' => '10px' ) ) );
		$hash  = ( new Stylesheet( Schema::get(), array() ) )->hash( $style );
		$this->assertSame( ( new Stylesheet( $file, array() ) )->hash( $style ), $hash );

		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		$this->assertNotSame( $hash, ( new Stylesheet( Schema::get(), array() ) )->hash( $style ) );
	}
}
