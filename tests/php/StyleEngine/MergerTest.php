<?php

use Webora\Blocks\StyleEngine\Merger;
use Webora\Blocks\StyleEngine\Schema;

class MergerTest extends WP_UnitTestCase {

	public static function data_fixtures(): array {
		$fixtures = array();
		foreach ( glob( dirname( __DIR__, 2 ) . '/fixtures/merge/*.json' ) as $file ) {
			$fixtures[ basename( $file ) ] = array( $file );
		}
		return $fixtures;
	}

	/**
	 * @dataProvider data_fixtures
	 */
	public function test_fixture_merges_to_expected_style( string $file ): void {
		$fixture = wp_json_file_decode( $file, array( 'associative' => true ) );
		// assertEquals: key order does not matter, Sanitizer orders keys by the schema.
		$this->assertEquals(
			$fixture['expected'],
			( new Merger( Schema::get() ) )->merge( $fixture['preset'], $fixture['style'] ),
			$fixture['description']
		);
	}
}
