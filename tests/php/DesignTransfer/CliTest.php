<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\DesignTransfer\Cli;
use Webora\Blocks\DesignTransfer\Importer;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\StylePresets\Presets;

class CliTest extends WP_UnitTestCase {

	/**
	 * Temporary files to remove.
	 *
	 * @var string[]
	 */
	private $files = array();

	public function set_up(): void {
		parent::set_up();
		WP_CLI::reset();
	}

	public function tear_down(): void {
		foreach ( $this->files as $file ) {
			wp_delete_file( $file );
		}
		delete_option( Breakpoints::OPTION );
		delete_option( Tokens::OPTION );
		delete_option( Presets::OPTION );
		delete_option( CustomIcons::OPTION );
		CustomIcons::reset();
		WP_CLI::reset();
		parent::tear_down();
	}

	private function path(): string {
		$file          = wp_tempnam( 'webora-design' );
		$this->files[] = $file;
		wp_delete_file( $file );
		return $file;
	}

	private function write( $data ): string {
		$file = $this->path();
		file_put_contents( $file, is_string( $data ) ? $data : wp_json_encode( $data ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions -- A local test file.
		return $file;
	}

	private function read( string $file ): array {
		return json_decode( file_get_contents( $file ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions -- A local test file.
	}

	private function file( array $presets ): array {
		return array(
			'format'        => Importer::FORMAT,
			'version'       => 1,
			'schemaVersion' => 1,
			'tokens'        => array(
				'colors' => array(
					array(
						'slug'  => 'brand',
						'name'  => 'Brand',
						'color' => '#1e40af',
					),
				),
			),
			'presets'       => $presets,
		);
	}

	private function preset( string $id, string $color ): array {
		return array(
			'id'    => $id,
			'name'  => strtoupper( $id ),
			'block' => 'webora/button',
			'style' => array(
				'version' => 1,
				'values'  => array( 'color' => array( 'desktop' => $color ) ),
			),
		);
	}

	private function site_preset( string $name, string $color ): array {
		$preset = Presets::create(
			array(
				'name'  => $name,
				'block' => 'webora/button',
				'style' => array( 'values' => array( 'color' => array( 'desktop' => $color ) ) ),
			)
		);
		$this->assertIsArray( $preset );
		return $preset;
	}

	/**
	 * Messages of one output type.
	 *
	 * @param string $type line, log, success, warning, error, confirm or table.
	 */
	private function output( string $type ): array {
		$messages = array();
		foreach ( WP_CLI::$output as $call ) {
			if ( $type === $call[0] ) {
				$messages[] = $call[1];
			}
		}
		return $messages;
	}

	/**
	 * Runs a command that is expected to stop with an error.
	 *
	 * @param callable $command Command.
	 */
	private function expect_error( callable $command ): string {
		try {
			$command();
		} catch ( WP_CLI\ExitException $exit ) {
			return $exit->getMessage();
		}
		$this->fail( 'The command did not stop.' );
	}

	public function test_decisions_cover_new_and_conflicting_items(): void {
		$preview = array(
			'tokens'  => array(
				array(
					'key'    => 'tokens/colors/a',
					'status' => 'new',
				),
				array(
					'key'    => 'tokens/colors/b',
					'status' => 'identical',
				),
			),
			'presets' => array(
				array(
					'key'    => 'presets/c',
					'status' => 'conflict',
				),
				array(
					'key'    => 'presets/#1',
					'status' => 'invalid',
				),
			),
		);
		$this->assertSame(
			array(
				'tokens/colors/a' => 'skip',
				'presets/c'       => 'replace',
			),
			Cli::decisions( $preview, 'skip', 'replace' )
		);
	}

	public function test_rows_show_actions_names_and_notes(): void {
		$rows = Cli::rows(
			array(
				'tokens'  => array(
					array(
						'key'      => 'tokens/colors/a',
						'status'   => 'new',
						'decision' => 'add',
						'name'     => 'A',
					),
				),
				'presets' => array(
					array(
						'key'       => 'presets/cta',
						'id'        => 'cta',
						'status'    => 'new',
						'decision'  => 'add',
						'name'      => 'CTA',
						'finalId'   => 'cta-2',
						'finalName' => 'CTA (2)',
					),
					array(
						'key'    => 'presets/#1',
						'id'     => '',
						'status' => 'invalid',
						'name'   => '',
						'errors' => array( 'Bad id.', 'Bad name.' ),
					),
				),
			)
		);
		$this->assertSame(
			array(
				array(
					'key'    => 'tokens/colors/a',
					'status' => 'new',
					'action' => 'add',
					'name'   => 'A',
					'note'   => '',
				),
				array(
					'key'    => 'presets/cta',
					'status' => 'new',
					'action' => 'add',
					'name'   => 'CTA (2)',
					'note'   => 'id: cta-2',
				),
				array(
					'key'    => 'presets/#1',
					'status' => 'invalid',
					'action' => '',
					'name'   => '',
					'note'   => 'Bad id.; Bad name.',
				),
			),
			$rows
		);
	}

	public function test_read_file_errors(): void {
		$this->assertSame( 'webora_cli_no_file', Cli::read_file( '/nope/design.json' )->get_error_code() );
		$this->assertSame( 'webora_cli_no_file', Cli::read_file( '' )->get_error_code() );
		$this->assertSame( 'webora_import_too_large', Cli::read_file( $this->write( str_repeat( ' ', Importer::MAX_BYTES + 1 ) ) )->get_error_code() );
		$this->assertSame( 'webora_import_invalid_file', Cli::read_file( $this->write( '{oops' ) )->get_error_code() );
		$this->assertSame( array( 'a' => 1 ), Cli::read_file( $this->write( '{"a":1}' ) ) );
	}

	public function test_export_prints_the_file(): void {
		$this->site_preset( 'Primary', '#ff0000' );
		( new Cli() )->export( array(), array() );
		$lines = $this->output( 'line' );
		$this->assertCount( 1, $lines );
		$data = json_decode( $lines[0], true );
		$this->assertSame( Importer::FORMAT, $data['format'] );
		$this->assertSame( 'Primary', $data['presets'][0]['name'] );
		$this->assertStringContainsString( "\n", $lines[0], 'Pretty printed.' );
	}

	public function test_export_writes_a_file_and_keeps_existing_ones(): void {
		$file = $this->path();
		( new Cli() )->export( array( $file ), array( 'presets' => false ) );
		$data = $this->read( $file );
		$this->assertArrayHasKey( 'tokens', $data );
		$this->assertArrayNotHasKey( 'presets', $data );
		$this->assertStringContainsString( 'to ' . $file . '.', $this->output( 'success' )[0] );

		$this->assertStringContainsString( 'Use --force', $this->expect_error( fn() => ( new Cli() )->export( array( $file ), array() ) ) );
		( new Cli() )->export( array( $file ), array( 'force' => true ) );
		$this->assertArrayHasKey( 'presets', $this->read( $file ) );
	}

	public function test_export_needs_something_to_export(): void {
		$this->assertStringContainsString(
			'Nothing to export',
			$this->expect_error(
				fn() => ( new Cli() )->export(
					array(),
					array(
						'tokens'      => false,
						'presets'     => false,
						'breakpoints' => false,
						'icons'       => false,
					)
				)
			)
		);
	}

	public function test_export_leaves_breakpoints_out(): void {
		( new Cli() )->export( array(), array( 'breakpoints' => false ) );
		$this->assertArrayNotHasKey( 'breakpoints', json_decode( $this->output( 'line' )[0], true ) );
	}

	public function test_import_replaces_breakpoints(): void {
		$file = $this->write(
			$this->file( array() ) + array(
				'breakpoints' => array(
					'tablet' => 900,
					'mobile' => 600,
				),
			)
		);
		( new Cli() )->import(
			array( $file ),
			array(
				'conflicts' => 'replace',
				'yes'       => true,
			)
		);
		$this->assertContains( 'breakpoints', array_column( $this->output( 'table' )[0], 'key' ) );
		$this->assertSame( 600, Breakpoints::get()['mobile'] );
	}

	public function test_dry_run_writes_nothing(): void {
		$file = $this->write( $this->file( array( $this->preset( 'cta', '#00ff00' ) ) ) );
		( new Cli() )->import( array( $file ), array( 'dry-run' => true ) );
		$this->assertSame( array(), Presets::all() );
		$this->assertSame( array(), Tokens::get()['tokens']['colors'] );
		$table = $this->output( 'table' )[0];
		$this->assertSame( array( 'tokens/colors/brand', 'presets/cta' ), array_column( $table, 'key' ) );
		$this->assertSame( array( 'add', 'add' ), array_column( $table, 'action' ) );
		$this->assertContains( 'add: 2, replace: 0, keep: 0, skip: 0, identical: 0, invalid: 0', $this->output( 'log' ) );
		$this->assertSame( array(), $this->output( 'confirm' ) );
	}

	public function test_import_adds_new_items_after_confirmation(): void {
		$file = $this->write( $this->file( array( $this->preset( 'cta', '#00ff00' ) ) ) );
		( new Cli() )->import( array( $file ), array() );
		$this->assertSame( array( 'Import 2 items?' ), $this->output( 'confirm' ) );
		$this->assertSame( array( 'Imported: 2 added, 0 replaced.' ), $this->output( 'success' ) );
		$this->assertSame( 'cta', Presets::all()[0]['id'] );
		$this->assertSame( 'brand', Tokens::get()['tokens']['colors'][0]['slug'] );

		// The same file again: everything is identical.
		WP_CLI::reset();
		( new Cli() )->import( array( $file ), array( 'yes' => true ) );
		$this->assertSame( array( 'Nothing to import.' ), $this->output( 'success' ) );
	}

	public function test_without_confirmation_nothing_is_written(): void {
		WP_CLI::$confirm = false;
		$file            = $this->write( $this->file( array() ) );
		$this->expect_error( fn() => ( new Cli() )->import( array( $file ), array() ) );
		$this->assertSame( array(), Tokens::get()['tokens']['colors'] );
	}

	public function test_skip_new_items(): void {
		$file = $this->write( $this->file( array( $this->preset( 'cta', '#00ff00' ) ) ) );
		( new Cli() )->import(
			array( $file ),
			array(
				'new' => 'skip',
				'yes' => true,
			)
		);
		$this->assertSame( array( 'Nothing to import.' ), $this->output( 'success' ) );
		$this->assertSame( array(), Presets::all() );
	}

	public function test_conflicts_are_kept_or_replaced(): void {
		$site = $this->site_preset( 'CTA', '#ff0000' );
		$file = $this->write( $this->file( array( $this->preset( $site['id'], '#00ff00' ) ) ) );

		( new Cli() )->import( array( $file ), array( 'yes' => true ) );
		$this->assertSame( '#ff0000', Presets::all()[0]['style']['values']['color']['desktop'] );

		( new Cli() )->import(
			array( $file ),
			array(
				'conflicts' => 'replace',
				'yes'       => true,
			)
		);
		$this->assertSame( '#00ff00', Presets::all()[0]['style']['values']['color']['desktop'] );
	}

	public function test_import_rejects_stale_preview(): void {
		$data = $this->file( array() );
		$this->assertStringContainsString(
			'changed after the preview',
			$this->expect_error( fn() => Cli::apply( $data, array(), 'wrong-base' ) )
		);
		$this->assertSame( array(), Tokens::get()['tokens']['colors'] );
	}

	public function test_invalid_file_lists_the_reasons(): void {
		$file  = $this->write( array( 'format' => 'other' ) );
		$error = $this->expect_error( fn() => ( new Cli() )->import( array( $file ), array( 'yes' => true ) ) );
		$this->assertStringStartsWith( 'The design file cannot be imported.', $error );
		$this->assertGreaterThan( strlen( 'The design file cannot be imported.' ), strlen( $error ) );
	}

	public function test_json_format_prints_the_preview(): void {
		$file = $this->write( $this->file( array() ) );
		( new Cli() )->import(
			array( $file ),
			array(
				'format'  => 'json',
				'dry-run' => true,
			)
		);
		$preview = json_decode( $this->output( 'line' )[0], true );
		$this->assertSame( 'new', $preview['tokens'][0]['status'] );
		$this->assertArrayHasKey( 'base', $preview );
		$this->assertSame( array(), $this->output( 'table' ) );
	}

	public function test_custom_icons_are_exported_and_imported(): void {
		CustomIcons::add( 'Logo', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16z"/></svg>' );
		$file = $this->path();
		( new Cli() )->export( array( $file ), array() );
		$this->assertStringContainsString( '1 custom icons', $this->output( 'success' )[0] );
		CustomIcons::delete( 'logo' );
		( new Cli() )->import( array( $file ), array( 'new' => 'skip' ) );
		$this->assertNull( CustomIcons::get( 'logo' ) );
		( new Cli() )->import( array( $file ), array( 'yes' => true ) );
		$this->assertContains( 'icons/logo', array_column( $this->output( 'table' )[0], 'key' ) );
		$this->assertSame( 'Logo', CustomIcons::get( 'logo' )['label'] );
	}
}
