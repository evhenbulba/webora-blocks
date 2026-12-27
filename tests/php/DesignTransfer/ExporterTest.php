<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\DesignTransfer\Exporter;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\StylePresets\Presets;

class ExporterTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		delete_option( Tokens::OPTION );
		delete_option( Presets::OPTION );
		delete_option( CustomIcons::OPTION );
		CustomIcons::reset();
		parent::tear_down();
	}

	public function test_exports_tokens_and_presets_without_revisions(): void {
		Tokens::save( array( 'colors' => array( array( 'slug' => 'red', 'name' => 'Red', 'color' => '#ff0000' ) ) ), 0 );
		Presets::create( array( 'name' => 'CTA', 'block' => 'webora/button', 'style' => array( 'values' => array( 'color' => array( 'desktop' => '#000000' ) ) ) ) );

		$file = Exporter::export();
		$this->assertSame( 'webora-blocks-design', $file['format'] );
		$this->assertSame( 1, $file['version'] );
		$this->assertSame( 1, $file['schemaVersion'] );
		$this->assertSame( home_url(), $file['site'] );
		$this->assertMatchesRegularExpression( '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/', $file['exportedAt'] );
		$this->assertSame( array( array( 'slug' => 'red', 'name' => 'Red', 'color' => '#ff0000' ) ), $file['tokens']['colors'] );
		$this->assertArrayNotHasKey( 'revision', $file['tokens'] );
		$this->assertSame(
			array(
				array(
					'id'    => 'cta',
					'name'  => 'CTA',
					'block' => 'webora/button',
					'style' => array( 'version' => 1, 'values' => array( 'color' => array( 'desktop' => '#000000' ) ) ),
				),
			),
			$file['presets']
		);
	}

	public function test_exports_breakpoints(): void {
		$this->assertSame(
			array(
				'tablet' => 1024,
				'mobile' => 767,
			),
			Exporter::export()['breakpoints']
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
			Exporter::export()['breakpoints']
		);
		$this->assertArrayNotHasKey( 'breakpoints', Exporter::export( true, true, false ) );
	}

	public function test_parts_can_be_left_out(): void {
		$this->assertArrayNotHasKey( 'presets', Exporter::export( true, false ) );
		$this->assertArrayNotHasKey( 'tokens', Exporter::export( false, true ) );
	}

	public function test_exports_custom_icons(): void {
		$icon = CustomIcons::add( 'Logo', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16z"/></svg>' );
		$this->assertSame( array( $icon ), Exporter::export()['icons'] );
		$this->assertArrayNotHasKey( 'icons', Exporter::export( true, true, true, false ) );
	}
}
