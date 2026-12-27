<?php

use Webora\Blocks\StyleEngine\Migrator;

class MigratorTest extends WP_UnitTestCase {

	public function test_unversioned_style_is_treated_as_version_one(): void {
		$style = array( 'values' => array( 'display' => array( 'desktop' => 'flex' ) ) );
		$this->assertSame( $style, ( new Migrator( 1 ) )->migrate( $style ) );
	}

	public function test_runs_migrations_in_order_and_keeps_unknown_keys(): void {
		$migrator = new Migrator(
			3,
			array(
				1 => static function ( array $style ) {
					$style['trail'][] = 'v1-v2';
					return $style;
				},
				2 => static function ( array $style ) {
					$style['trail'][] = 'v2-v3';
					return $style;
				},
			)
		);
		$result = $migrator->migrate( array( 'version' => 1, 'custom' => 'kept' ) );
		$this->assertSame( 3, $result['version'] );
		$this->assertSame( array( 'v1-v2', 'v2-v3' ), $result['trail'] );
		$this->assertSame( 'kept', $result['custom'] );
	}

	public function test_future_version_is_left_untouched(): void {
		$style = array( 'version' => 9, 'values' => array() );
		$this->assertSame( $style, ( new Migrator( 1 ) )->migrate( $style ) );
	}
}
