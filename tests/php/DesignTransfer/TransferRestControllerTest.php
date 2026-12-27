<?php

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\DesignTransfer\Importer;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\StylePresets\Presets;

class TransferRestControllerTest extends WP_UnitTestCase {

	private static $admin;
	private static $author;

	public static function wpSetUpBeforeClass( WP_UnitTest_Factory $factory ): void {
		self::$admin  = $factory->user->create( array( 'role' => 'administrator' ) );
		self::$author = $factory->user->create( array( 'role' => 'author' ) );
	}

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		delete_option( Tokens::OPTION );
		delete_option( Presets::OPTION );
		delete_option( CustomIcons::OPTION );
		CustomIcons::reset();
		parent::tear_down();
	}

	private function request( string $method, string $path, ?array $body = null, array $query = array() ): WP_REST_Response {
		$request = new WP_REST_Request( $method, '/webora-blocks/v1' . $path );
		if ( null !== $body ) {
			$request->set_header( 'content-type', 'application/json' );
			$request->set_body( wp_json_encode( $body ) );
		}
		if ( $query ) {
			$request->set_query_params( $query );
		}
		return rest_get_server()->dispatch( $request );
	}

	private function file(): array {
		return array(
			'format'        => Importer::FORMAT,
			'version'       => 1,
			'schemaVersion' => 1,
			'tokens'        => array( 'colors' => array( array( 'slug' => 'red', 'name' => 'Red', 'color' => '#ff0000' ) ) ),
		);
	}

	public function test_requires_edit_theme_options(): void {
		$this->assertSame( 401, $this->request( 'GET', '/design-export' )->get_status() );
		wp_set_current_user( self::$author );
		$this->assertSame( 403, $this->request( 'GET', '/design-export' )->get_status() );
		$this->assertSame( 403, $this->request( 'POST', '/design-import/preview', array( 'data' => $this->file() ) )->get_status() );
		$this->assertSame( 403, $this->request( 'POST', '/design-import', array( 'data' => $this->file(), 'base' => 'x' ) )->get_status() );
	}

	public function test_export_preview_and_import(): void {
		wp_set_current_user( self::$admin );
		$export = $this->request( 'GET', '/design-export', null, array( 'presets' => 'false' ) )->get_data();
		$this->assertArrayHasKey( 'breakpoints', $export );
		$this->assertArrayNotHasKey( 'breakpoints', $this->request( 'GET', '/design-export', null, array( 'breakpoints' => 'false' ) )->get_data() );
		$this->assertArrayHasKey( 'icons', $export );
		$this->assertArrayNotHasKey( 'icons', $this->request( 'GET', '/design-export', null, array( 'icons' => 'false' ) )->get_data() );
		$this->assertSame( 'webora-blocks-design', $export['format'] );
		$this->assertArrayHasKey( 'tokens', $export );
		$this->assertArrayNotHasKey( 'presets', $export );

		$preview = $this->request( 'POST', '/design-import/preview', array( 'data' => $this->file(), 'decisions' => array( 'tokens/colors/red' => 'skip' ) ) );
		$this->assertSame( 200, $preview->get_status() );
		$this->assertSame( 'skip', $preview->get_data()['tokens'][0]['decision'] );

		$base   = $preview->get_data()['base'];
		$result = $this->request( 'POST', '/design-import', array( 'data' => $this->file(), 'base' => $base ) );
		$this->assertSame( 200, $result->get_status() );
		$this->assertSame( 1, $result->get_data()['summary']['add'] );
		$this->assertSame( 'red', Tokens::get()['tokens']['colors'][0]['slug'] );

		$stale = $this->request( 'POST', '/design-import', array( 'data' => $this->file(), 'base' => $base ) );
		$this->assertSame( 409, $stale->get_status() );
		$this->assertSame( 'webora_import_stale', $stale->get_data()['code'] );
	}

	public function test_errors(): void {
		wp_set_current_user( self::$admin );
		$invalid = $this->request( 'POST', '/design-import/preview', array( 'data' => array( 'format' => 'other' ) ) );
		$this->assertSame( 400, $invalid->get_status() );
		$this->assertSame( 'webora_import_invalid_file', $invalid->get_data()['code'] );

		$large = $this->file();
		$large['padding'] = str_repeat( 'a', Importer::MAX_BYTES );
		$too_large        = $this->request( 'POST', '/design-import/preview', array( 'data' => $large ) );
		$this->assertSame( 400, $too_large->get_status() );
		$this->assertSame( 'webora_import_too_large', $too_large->get_data()['code'] );

		$this->assertSame( 400, $this->request( 'POST', '/design-import', array( 'data' => $this->file() ) )->get_status(), 'base is required' );
	}
}
