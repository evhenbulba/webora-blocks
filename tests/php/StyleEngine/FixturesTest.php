<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\StyleEngine\Compiler;
use Webora\Blocks\StyleEngine\Parts;
use Webora\Blocks\StyleEngine\Sanitizer;
use Webora\Blocks\StyleEngine\Schema;

class FixturesTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		Schema::reset();
		parent::tear_down();
	}

	public static function data_fixtures(): array {
		$fixtures = array();
		foreach ( glob( dirname( __DIR__, 2 ) . '/fixtures/style/*.json' ) as $file ) {
			$fixtures[ basename( $file ) ] = array( $file );
		}
		return $fixtures;
	}

	/**
	 * @dataProvider data_fixtures
	 */
	public function test_fixture_compiles_to_expected_css( string $file ): void {
		$fixture    = wp_json_file_decode( $file, array( 'associative' => true ) );
		$schema     = Schema::get();
		$parts      = Parts::normalize( $fixture['parts'] ?? array() );
		$normalized = ( new Sanitizer( $schema ) )->sanitize( $fixture['input'], $parts );
		$rules      = ( new Compiler( $schema ) )->compile( $normalized, '{{selector}}', $parts );

		$this->assertSame( implode( '', $fixture['expected'] ), Compiler::to_css( $rules ), $fixture['description'] );
	}

	public function test_custom_breakpoints(): void {
		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		$schema = Schema::get();
		foreach ( self::data_fixtures() as list( $file ) ) {
			$fixture    = wp_json_file_decode( $file, array( 'associative' => true ) );
			$parts      = Parts::normalize( $fixture['parts'] ?? array() );
			$normalized = ( new Sanitizer( $schema ) )->sanitize( $fixture['input'], $parts );
			$css        = Compiler::to_css( ( new Compiler( $schema ) )->compile( $normalized, '{{selector}}', $parts ) );
			// Same as JS: tests/js/style-engine/fixtures.test.js.
			$expected = str_replace(
				array( '(max-width: 1024px)', '(max-width: 767px)' ),
				array( '(max-width: 900px)', '(max-width: 600px)' ),
				implode( '', $fixture['expected'] )
			);
			$this->assertSame( $expected, $css, basename( $file ) );
		}
	}

	public function test_media_rules_carry_rules_group(): void {
		$schema = Schema::get();
		$rules  = ( new Compiler( $schema ) )->compile( array( 'values' => array( 'minHeight' => array( 'mobile' => '10px' ) ) ), '.x' );
		$this->assertSame(
			array(
				array(
					'selector'     => '.x',
					'declarations' => array( 'min-height' => '10px' ),
					'rules_group'  => '@media (max-width: 767px)',
				),
			),
			$rules
		);
	}

	public function test_undeclared_target_is_ignored(): void {
		$schema                              = Schema::get();
		$schema['properties']['scriptColor'] = array( 'css' => 'color', 'type' => 'color', 'target' => ' script' );
		$rules                               = ( new Compiler( $schema ) )->compile( array( 'values' => array( 'scriptColor' => array( 'desktop' => '#000' ) ) ), '.x' );
		$this->assertSame( array(), $rules );
	}
}
