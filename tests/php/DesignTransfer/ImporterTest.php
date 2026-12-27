<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\DesignTransfer\Exporter;
use Webora\Blocks\DesignTransfer\Importer;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\StylePresets\Presets;

class ImporterTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		delete_option( Tokens::OPTION );
		delete_option( Presets::OPTION );
		delete_option( CustomIcons::OPTION );
		CustomIcons::reset();
		parent::tear_down();
	}

	private function file( array $parts = array() ): array {
		return array_merge(
			array(
				'format'        => Importer::FORMAT,
				'version'       => 1,
				'schemaVersion' => 1,
				'site'          => 'https://source.test',
				'exportedAt'    => '2026-10-25T12:00:00Z',
			),
			$parts
		);
	}

	private function color( string $slug, string $color, string $name = '' ): array {
		return array(
			'slug'  => $slug,
			'name'  => '' === $name ? ucfirst( $slug ) : $name,
			'color' => $color,
		);
	}

	private function preset( string $id, string $color = '#000000', string $block = 'webora/button', string $name = '' ): array {
		return array(
			'id'    => $id,
			'name'  => '' === $name ? strtoupper( $id ) : $name,
			'block' => $block,
			'style' => array(
				'version' => 1,
				'values'  => array( 'color' => array( 'desktop' => $color ) ),
			),
		);
	}

	private function site_preset( string $name, string $color = '#000000', string $block = 'webora/button' ): array {
		$preset = Presets::create(
			array(
				'name'  => $name,
				'block' => $block,
				'style' => array( 'values' => array( 'color' => array( 'desktop' => $color ) ) ),
			)
		);
		$this->assertIsArray( $preset );
		return $preset;
	}

	private function by_key( array $items ): array {
		$result = array();
		foreach ( $items as $item ) {
			$result[ $item['key'] ] = $item;
		}
		return $result;
	}

	private function base(): string {
		return Importer::base( Tokens::get(), Presets::all() );
	}

	/**
	 * @dataProvider data_invalid_files
	 */
	public function test_rejects_invalid_files( $data ): void {
		$error = Importer::preview( $data );
		$this->assertWPError( $error );
		$this->assertSame( 'webora_import_invalid_file', $error->get_error_code() );
		$this->assertSame( 400, $error->get_error_data()['status'] );
		$this->assertNotEmpty( $error->get_error_data()['errors'] );
	}

	public static function data_invalid_files(): array {
		$base = array( 'format' => 'webora-blocks-design', 'version' => 1, 'schemaVersion' => 1 );
		return array(
			'not an object'      => array( 'text' ),
			'another format'     => array( array( 'format' => 'elementor' ) ),
			'newer version'      => array( array_merge( $base, array( 'version' => 2 ) ) ),
			'string version'     => array( array_merge( $base, array( 'version' => '1' ) ) ),
			'newer schema'       => array( array_merge( $base, array( 'schemaVersion' => 99 ) ) ),
			'presets not a list' => array( array_merge( $base, array( 'presets' => array( 'a' => 1 ) ) ) ),
			'tokens not object'  => array( array_merge( $base, array( 'tokens' => 'x' ) ) ),
		);
	}

	public function test_preview_reports_token_statuses_without_writing(): void {
		Tokens::save( array( 'colors' => array( $this->color( 'red', '#ff0000' ), $this->color( 'blue', '#0000ff' ) ) ), 0 );
		$plan = Importer::preview(
			$this->file(
				array(
					'tokens' => array(
						'colors' => array(
							$this->color( 'red', '#ff0000' ),
							$this->color( 'blue', '#00ffff' ),
							$this->color( 'green', '#00ff00' ),
							$this->color( 'Bad', '#000000' ),
						),
					),
				)
			)
		);

		$items = $this->by_key( $plan['tokens'] );
		$this->assertSame( 'identical', $items['tokens/colors/red']['status'] );
		$this->assertSame( array( 'conflict', 'keep' ), array( $items['tokens/colors/blue']['status'], $items['tokens/colors/blue']['decision'] ) );
		$this->assertSame( '#0000ff', $items['tokens/colors/blue']['current']['color'] );
		$this->assertSame( '#00ffff', $items['tokens/colors/blue']['incoming']['color'] );
		$this->assertSame( array( 'new', 'add' ), array( $items['tokens/colors/green']['status'], $items['tokens/colors/green']['decision'] ) );
		$this->assertSame( 'invalid', $items['tokens/colors/Bad']['status'] );
		$this->assertNotEmpty( $items['tokens/colors/Bad']['errors'] );
		$this->assertSame(
			array( 'add' => 1, 'replace' => 0, 'keep' => 1, 'skip' => 0, 'identical' => 1, 'invalid' => 1 ),
			$plan['summary']
		);
		$this->assertSame( array( 'site' => 'https://source.test', 'exportedAt' => '2026-10-25T12:00:00Z' ), $plan['source'] );
		$this->assertSame( $this->base(), $plan['base'] );
		$this->assertSame( 1, Tokens::get()['revision'], 'Preview does not write.' );
	}

	public function test_preview_follows_decisions(): void {
		Tokens::save( array( 'colors' => array( $this->color( 'blue', '#0000ff' ) ) ), 0 );
		$plan = Importer::preview(
			$this->file( array( 'tokens' => array( 'colors' => array( $this->color( 'blue', '#00ffff' ), $this->color( 'green', '#00ff00' ) ) ) ) ),
			array(
				'tokens/colors/blue'  => 'replace',
				'tokens/colors/green' => 'skip',
				'tokens/colors/red'   => 'bogus',
			)
		);
		$items = $this->by_key( $plan['tokens'] );
		$this->assertSame( 'replace', $items['tokens/colors/blue']['decision'] );
		$this->assertSame( 'skip', $items['tokens/colors/green']['decision'] );
		$this->assertSame( 1, $plan['summary']['replace'] );
		$this->assertSame( 1, $plan['summary']['skip'] );
	}

	public function test_type_errors_become_one_invalid_item(): void {
		$plan  = Importer::preview( $this->file( array( 'tokens' => array( 'spacing' => 'broken' ) ) ) );
		$items = $this->by_key( $plan['tokens'] );
		$this->assertSame( 'invalid', $items['tokens/spacing']['status'] );
	}

	public function test_preview_reports_preset_statuses(): void {
		$this->site_preset( 'CTA' );
		$this->site_preset( 'Main' );
		$this->site_preset( 'Same' );
		$plan = Importer::preview(
			$this->file(
				array(
					'presets' => array(
						$this->preset( 'cta', '#111111', 'webora/button', 'CTA' ),
						$this->preset( 'hero', '#000000', 'webora/heading', 'Hero' ),
						$this->preset( 'main', '#000000', 'webora/heading', 'Main' ),
						$this->preset( 'promo', '#000000', 'webora/button', 'cta' ),
						$this->preset( 'same', '#000000', 'webora/button', 'Same' ),
						$this->preset( 'gallery', '#000000', 'core/gallery', 'Gallery' ),
						$this->preset( 'hero', '#000000', 'webora/heading', 'Hero again' ),
						$this->preset( 'Bad Id' ),
					),
				)
			)
		);

		$items = $plan['presets'];
		$this->assertSame(
			array( 'conflict', 'new', 'new', 'new', 'identical', 'invalid', 'invalid', 'invalid' ),
			wp_list_pluck( $items, 'status' )
		);
		$this->assertSame( array( 'presets/cta', 'presets/hero', 'presets/main', 'presets/promo', 'presets/same', 'presets/gallery', 'presets/hero', 'presets/Bad Id' ), wp_list_pluck( $items, 'key' ) );
		$this->assertSame( 'main-2', $items[2]['finalId'], 'The id belongs to another block.' );
		$this->assertSame( 'cta (2)', $items[3]['finalName'], 'The name is taken, ignoring case.' );
		$this->assertSame( 'hero', $items[1]['finalId'] );
		$this->assertStringContainsString( 'not available', $items[5]['errors'][0] );
		$this->assertStringContainsString( 'Duplicate', $items[6]['errors'][0] );
		$this->assertCount( 2, $plan['warnings'] );
		$this->assertCount( 3, Presets::all(), 'Preview does not write.' );
	}

	public function test_warns_about_missing_tokens(): void {
		$preset                    = $this->preset( 'cta' );
		$preset['style']['values'] = array(
			'backgroundColor' => array( 'desktop' => 'var:preset|color|webora-brand' ),
			'padding'         => array( 'desktop' => array( 'top' => 'var:preset|spacing|webora-40' ) ),
		);

		$plan = Importer::preview( $this->file( array( 'presets' => array( $preset ) ) ) );
		$this->assertCount( 1, $plan['warnings'] );
		$this->assertStringContainsString( 'webora-brand', $plan['warnings'][0] );
		$this->assertStringContainsString( 'webora-40', $plan['warnings'][0] );

		$plan = Importer::preview(
			$this->file(
				array(
					'tokens'  => array(
						'colors'  => array( $this->color( 'brand', '#ff0000' ) ),
						'spacing' => array( array( 'slug' => '40', 'name' => '40', 'size' => '1rem' ) ),
					),
					'presets' => array( $preset ),
				)
			)
		);
		$this->assertSame( array(), $plan['warnings'] );
	}

	public function test_import_applies_decisions(): void {
		Tokens::save( array( 'colors' => array( $this->color( 'red', '#ff0000' ), $this->color( 'blue', '#0000ff' ) ) ), 0 );
		$this->site_preset( 'CTA' );
		$file = $this->file(
			array(
				'tokens'  => array( 'colors' => array( $this->color( 'blue', '#00ffff' ), $this->color( 'green', '#00ff00' ), $this->color( 'pink', '#ff00ff' ) ) ),
				'presets' => array( $this->preset( 'cta', '#111111', 'webora/button', 'CTA' ), $this->preset( 'hero', '#222222', 'webora/heading', 'Hero' ) ),
			)
		);

		$result = Importer::import(
			$file,
			array(
				'tokens/colors/blue' => 'replace',
				'tokens/colors/pink' => 'skip',
				'presets/cta'        => 'replace',
			),
			$this->base()
		);

		$this->assertSame( array( 'add' => 2, 'replace' => 2, 'keep' => 0, 'skip' => 1, 'identical' => 0, 'invalid' => 0 ), $result['summary'] );
		$this->assertSame( array( 'red', 'blue', 'green' ), wp_list_pluck( Tokens::get()['tokens']['colors'], 'slug' ) );
		$this->assertSame( '#00ffff', Tokens::get()['tokens']['colors'][1]['color'] );
		$this->assertSame( 2, Tokens::get()['revision'] );
		$this->assertSame( array( 'desktop' => '#111111' ), Presets::find( 'cta' )['style']['values']['color'] );
		$this->assertSame( 2, Presets::find( 'cta' )['revision'] );
		$this->assertSame( 1, Presets::find( 'hero' )['revision'] );
		$this->assertSame( wp_list_pluck( Presets::all(), 'id' ), wp_list_pluck( $result['presets'], 'id' ) );
		$this->assertSame( Tokens::get()['tokens'], $result['tokens'] );
	}

	public function test_identical_import_changes_nothing(): void {
		Tokens::save( array( 'colors' => array( $this->color( 'red', '#ff0000' ) ) ), 0 );
		$this->site_preset( 'CTA' );
		$file = Exporter::export();

		$result = Importer::import( $file, array(), $this->base() );
		// Tokens, the preset and the breakpoints.
		$this->assertSame( 3, $result['summary']['identical'] );
		$this->assertSame( 1, Tokens::get()['revision'] );
		$this->assertSame( 1, Presets::find( 'cta' )['revision'] );
	}

	public function test_breakpoints_are_left_out_without_the_key(): void {
		$this->assertSame( array(), Importer::preview( $this->file() )['breakpoints'] );
	}

	public function test_breakpoints_identical_and_conflict(): void {
		$same = Importer::preview(
			$this->file(
				array(
					'breakpoints' => array(
						'tablet' => 1024,
						'mobile' => 767,
					),
				)
			)
		);
		$this->assertSame( 'identical', $same['breakpoints'][0]['status'] );
		$this->assertSame( 'breakpoints', $same['breakpoints'][0]['key'] );

		$file    = $this->file(
			array(
				'breakpoints' => array(
					'tablet' => 900,
					'mobile' => 600,
				),
			)
		);
		$preview = Importer::preview( $file );
		$item    = $preview['breakpoints'][0];
		$this->assertSame( 'conflict', $item['status'] );
		$this->assertSame( 'keep', $item['decision'] );
		$this->assertSame(
			array(
				'tablet' => 1024,
				'mobile' => 767,
			),
			$item['current']
		);
		$this->assertSame(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			$item['incoming']
		);
		$this->assertSame( 1, $preview['summary']['keep'] );

		Importer::import( $file, array(), $this->base() );
		$this->assertSame( 0, Breakpoints::get()['revision'] );

		$result = Importer::import( $file, array( 'breakpoints' => 'replace' ), $this->base() );
		$this->assertSame( 1, $result['summary']['replace'] );
		$this->assertSame(
			array(
				'tablet'   => 900,
				'mobile'   => 600,
				'revision' => 1,
			),
			Breakpoints::get()
		);
	}

	public function test_invalid_breakpoints(): void {
		$preview = Importer::preview(
			$this->file(
				array(
					'breakpoints' => array(
						'tablet' => 100,
						'mobile' => 600,
					),
				)
			)
		);
		$this->assertSame( 'invalid', $preview['breakpoints'][0]['status'] );
		$this->assertStringStartsWith( 'Tablet: ', $preview['breakpoints'][0]['errors'][0] );
		$this->assertSame( 'webora_import_invalid_file', Importer::preview( $this->file( array( 'breakpoints' => 'wide' ) ) )->get_error_code() );
	}

	public function test_changed_breakpoints_make_the_preview_stale(): void {
		$base = $this->base();
		Breakpoints::save(
			array(
				'tablet' => 900,
				'mobile' => 600,
			),
			0
		);
		$error = Importer::import( $this->file(), array(), $base );
		$this->assertSame( 'webora_import_stale', $error->get_error_code() );
	}

	public function test_stale_preview_is_rejected(): void {
		$base = $this->base();
		$this->site_preset( 'CTA' );
		$error = Importer::import( $this->file( array( 'tokens' => array( 'colors' => array( $this->color( 'red', '#ff0000' ) ) ) ) ), array(), $base );
		$this->assertSame( 'webora_import_stale', $error->get_error_code() );
		$this->assertSame( 409, $error->get_error_data()['status'] );
		$this->assertSame( array(), Tokens::get()['tokens']['colors'] );
	}

	public function test_limits_count_the_final_set(): void {
		$colors = array();
		for ( $i = 0; $i < Tokens::LIMIT - 1; $i++ ) {
			$colors[] = $this->color( 'c' . $i, '#000000' );
		}
		Tokens::save( array( 'colors' => $colors ), 0 );
		$file = $this->file( array( 'tokens' => array( 'colors' => array( $this->color( 'x', '#111111' ), $this->color( 'y', '#222222' ) ) ) ) );

		$this->assertArrayHasKey( 'colors', Importer::preview( $file )['limits'] );
		$error = Importer::import( $file, array(), $this->base() );
		$this->assertSame( 'webora_import_limit', $error->get_error_code() );
		$this->assertArrayHasKey( 'colors', $error->get_error_data()['errors'] );

		$this->assertSame( array(), Importer::preview( $file, array( 'tokens/colors/y' => 'skip' ) )['limits'] );
		$result = Importer::import( $file, array( 'tokens/colors/y' => 'skip' ), $this->base() );
		$this->assertSame( 1, $result['summary']['add'] );
		$this->assertCount( Tokens::LIMIT, Tokens::get()['tokens']['colors'] );
	}

	public function test_round_trip_restores_the_design(): void {
		Tokens::save( array( 'colors' => array( $this->color( 'brand', '#ff0000' ) ) ), 0 );
		$this->site_preset( 'CTA' );
		$tokens  = Tokens::get()['tokens'];
		$presets = Presets::all();
		$file    = Exporter::export();

		Tokens::save( array(), 1 );
		Presets::delete( 'cta', 1 );
		$result = Importer::import( $file, array(), $this->base() );

		$this->assertSame( 2, $result['summary']['add'] );
		$this->assertSame( $tokens, Tokens::get()['tokens'] );
		$this->assertSame( $presets, Presets::all() );
	}

	public function test_invalid_file_is_not_imported(): void {
		$error = Importer::import( array( 'format' => 'other' ), array(), $this->base() );
		$this->assertSame( 'webora_import_invalid_file', $error->get_error_code() );
	}

	private function icon( string $slug, string $path = 'M0 0h16v16z' ): array {
		return array(
			'slug'    => $slug,
			'label'   => ucfirst( $slug ),
			'viewBox' => '0 0 16 16',
			'mode'    => 'fill',
			'nodes'   => array( array( 'path', array( 'd' => $path ) ) ),
		);
	}

	public function test_custom_icons_come_back_with_their_slugs(): void {
		CustomIcons::add( 'Logo', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="red"><g><path d="M0 0h16v16z"/></g><circle/></svg>' );
		CustomIcons::add( 'Logo', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path d="M0 0h8v8z"/></svg>' );
		$icons = CustomIcons::all();
		// As the browser and WP-CLI send it.
		$file = json_decode( wp_json_encode( Exporter::export() ), true );
		$this->assertSame( 3, Importer::preview( $file )['summary']['identical'], 'Two icons and the breakpoints.' );

		CustomIcons::delete( 'logo' );
		CustomIcons::delete( 'logo-2' );
		$result = Importer::import( $file, array(), $this->base() );
		$this->assertSame( 2, $result['summary']['add'] );
		CustomIcons::reset();
		$this->assertSame( $icons, CustomIcons::all() );
	}

	public function test_icon_conflicts_are_kept_unless_replaced(): void {
		CustomIcons::replace_all( array( $this->icon( 'logo' ), $this->icon( 'other' ) ) );
		$file = $this->file( array( 'icons' => array( $this->icon( 'logo', 'M1 1h2' ) ) ) );
		$item = Importer::preview( $file )['icons'][0];
		$this->assertSame( 'conflict', $item['status'] );
		$this->assertSame( 'keep', $item['decision'] );
		$this->assertSame( $this->icon( 'logo' ), $item['current'] );

		Importer::import( $file, array(), $this->base() );
		$this->assertSame( $this->icon( 'logo' ), CustomIcons::get( 'logo' ) );
		Importer::import( $file, array( 'icons/logo' => 'replace' ), $this->base() );
		$this->assertSame( array( $this->icon( 'logo', 'M1 1h2' ), $this->icon( 'other' ) ), CustomIcons::all() );
	}

	public function test_imported_icons_are_sanitized(): void {
		$evil          = $this->icon( 'evil' );
		$evil['extra'] = 'x';
		$evil['nodes'] = array(
			array( 'script', array(), array( array( 'path', array( 'd' => 'M0 0' ) ) ) ),
			array(
				'path',
				array(
					'd'       => 'M0 0h1',
					'onclick' => 'alert(1)',
					'fill'    => 'url(https://evil.test)',
				),
			),
		);
		Importer::import( $this->file( array( 'icons' => array( $evil ) ) ), array(), $this->base() );
		$expected          = $this->icon( 'evil' );
		$expected['nodes'] = array(
			array(
				'path',
				array(
					'd'    => 'M0 0h1',
					'fill' => 'currentColor',
				),
			),
		);
		$this->assertSame( array( $expected ), CustomIcons::all() );
	}

	public function test_invalid_icons_are_skipped(): void {
		$empty             = $this->icon( 'empty' );
		$empty['nodes']    = array( array( 'script', array() ) );
		$no_name           = $this->icon( 'no-name' );
		$no_name['label']  = '';
		$no_box            = $this->icon( 'no-box' );
		$no_box['viewBox'] = '0 0 0 "';
		$file              = $this->file( array( 'icons' => array( $this->icon( 'ok' ), $this->icon( 'ok' ), $this->icon( '../x' ), $empty, $no_name, $no_box, 'x' ) ) );
		$preview           = Importer::preview( $file );
		$this->assertSame( array( 'new', 'invalid', 'invalid', 'invalid', 'invalid', 'invalid', 'invalid' ), array_column( $preview['icons'], 'status' ) );
		Importer::import( $file, array(), $this->base() );
		$this->assertSame( array( $this->icon( 'ok' ) ), CustomIcons::all() );
		$this->assertSame( 'webora_import_invalid_file', Importer::preview( $this->file( array( 'icons' => array( 'a' => 1 ) ) ) )->get_error_code() );
	}

	public function test_icon_limit_and_stale_preview(): void {
		$icons = array();
		for ( $i = 0; $i < CustomIcons::LIMIT; $i++ ) {
			$icons[] = $this->icon( 'i' . $i );
		}
		$base = $this->base();
		CustomIcons::replace_all( $icons );
		$file = $this->file( array( 'icons' => array( $this->icon( 'one-more' ) ) ) );
		$this->assertSame( 'webora_import_stale', Importer::import( $file, array(), $base )->get_error_code() );
		$this->assertArrayHasKey( 'icons', Importer::import( $file, array(), $this->base() )->get_error_data()['errors'] );
		$this->assertSame( array(), Importer::preview( $file, array( 'icons/one-more' => 'skip' ) )['limits'] );
	}
}
