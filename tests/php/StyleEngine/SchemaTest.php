<?php

use Webora\Blocks\StyleEngine\Schema;

class SchemaTest extends WP_UnitTestCase {

	public function tear_down(): void {
		remove_all_filters( 'webora_blocks_style_schema' );
		Schema::reset();
		parent::tear_down();
	}

	public function test_schema_declares_devices_breakpoints_and_states(): void {
		$schema = Schema::get();
		$this->assertSame( 1, $schema['version'] );
		$this->assertSame( array( 'desktop', 'tablet', 'mobile' ), $schema['devices'] );
		$this->assertSame( array( 'tablet' => 1024, 'mobile' => 767 ), $schema['breakpoints'] );
		$this->assertSame( array( 'hover' => ':hover', 'focus' => ':focus-visible' ), $schema['states'] );
	}

	public function test_every_property_has_a_known_type_and_css_target(): void {
		$types = array( 'length', 'color', 'enum', 'number', 'span', 'gridTracks', 'gradient', 'image', 'border', 'preset', 'transform', 'filter', 'transition', 'ratio', 'entrance' );
		foreach ( Schema::get()['properties'] as $name => $prop ) {
			$this->assertContains( $prop['type'], $types, $name );
			$this->assertTrue( isset( $prop['css'] ) || isset( $prop['sides'] ) || 'entrance' === $prop['type'], $name );
		}
	}

	public function test_schema_can_be_extended_with_a_filter(): void {
		Schema::reset();
		add_filter(
			'webora_blocks_style_schema',
			static function ( array $schema ) {
				$schema['properties']['zIndex'] = array( 'css' => 'z-index', 'type' => 'number', 'min' => -10, 'max' => 10, 'integer' => true );
				return $schema;
			}
		);
		$this->assertArrayHasKey( 'zIndex', Schema::get()['properties'] );
	}

	public function test_targets_come_from_the_declared_list(): void {
		$schema = Schema::get();
		$this->assertSame( array( '::before', ' a:where(:not(.wp-element-button))', ' a:where(:not(.wp-element-button)):hover', ' img', ' svg' ), $schema['targets'] );
		foreach ( $schema['properties'] as $name => $prop ) {
			if ( isset( $prop['target'] ) ) {
				$this->assertContains( $prop['target'], $schema['targets'], $name );
			}
		}
	}
}
