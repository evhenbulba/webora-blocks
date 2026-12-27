<?php

use Webora\Blocks\StyleEngine\Validator;

class EntranceValidatorTest extends WP_UnitTestCase {

	public static function data_cases(): array {
		$cases = wp_json_file_decode( dirname( __DIR__, 2 ) . '/fixtures/validators/entrance.json', array( 'associative' => true ) );
		$named = array();
		foreach ( $cases as $index => $case ) {
			$named[ 'case ' . $index ] = array( $case['input'], $case['expected'] );
		}
		return $named;
	}

	/**
	 * @dataProvider data_cases
	 */
	public function test_entrance( $input, $expected ): void {
		$this->assertSame( $expected, Validator::entrance( $input ) );
		$this->assertSame( $expected, Validator::validate( array( 'type' => 'entrance' ), $input ) );
	}
}
