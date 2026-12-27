<?php

use Webora\Blocks\StyleEngine\Validator;

class ShadowValidatorTest extends WP_UnitTestCase {

	public static function data_cases(): array {
		$cases = wp_json_file_decode( dirname( __DIR__, 2 ) . '/fixtures/validators/shadow.json', array( 'associative' => true ) );
		$named = array();
		foreach ( $cases as $index => $case ) {
			$named[ 'case ' . $index ] = array( $case['input'], $case['expected'] );
		}
		return $named;
	}

	/**
	 * @dataProvider data_cases
	 */
	public function test_shadow( $input, $expected ): void {
		$this->assertSame( $expected, Validator::shadow( $input ) );
	}
}
