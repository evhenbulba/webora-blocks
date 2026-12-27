<?php

use Webora\Blocks\StylePresets\Presets;

class PresetsRestControllerTest extends WP_UnitTestCase {

	private static $admin;
	private static $author;

	public static function wpSetUpBeforeClass( WP_UnitTest_Factory $factory ): void {
		self::$admin  = $factory->user->create( array( 'role' => 'administrator' ) );
		self::$author = $factory->user->create( array( 'role' => 'author' ) );
	}

	public function tear_down(): void {
		delete_option( Presets::OPTION );
		parent::tear_down();
	}

	private function request( string $method, string $path = '', array $body = array(), array $query = array() ): WP_REST_Response {
		$request = new WP_REST_Request( $method, '/webora-blocks/v1/style-presets' . $path );
		if ( $body ) {
			$request->set_body_params( $body );
		}
		if ( $query ) {
			$request->set_query_params( $query );
		}
		return rest_get_server()->dispatch( $request );
	}

	private function cta(): array {
		return array(
			'name'  => 'CTA',
			'block' => 'webora/button',
			'style' => array( 'values' => array( 'color' => array( 'desktop' => '#000000' ) ) ),
		);
	}

	public function test_authors_read_but_do_not_write(): void {
		$this->assertSame( 401, $this->request( 'GET' )->get_status() );
		$this->assertSame( 401, $this->request( 'POST', '', $this->cta() )->get_status() );

		wp_set_current_user( self::$author );
		Presets::create( $this->cta() );
		$this->assertSame( 200, $this->request( 'GET' )->get_status() );
		$this->assertSame( 403, $this->request( 'POST', '', $this->cta() )->get_status() );
		$this->assertSame( 403, $this->request( 'PUT', '/cta', array( 'name' => 'X', 'revision' => 1 ) )->get_status() );
		$this->assertSame( 403, $this->request( 'POST', '/cta/duplicate' )->get_status() );
		$this->assertSame( 403, $this->request( 'DELETE', '/cta', array(), array( 'revision' => 1 ) )->get_status() );
		$this->assertCount( 1, Presets::all() );
	}

	public function test_admin_manages_presets(): void {
		wp_set_current_user( self::$admin );
		$this->assertSame( array( 'presets' => array() ), $this->request( 'GET' )->get_data() );

		$created = $this->request( 'POST', '', $this->cta() );
		$this->assertSame( 201, $created->get_status() );
		$this->assertSame( 'cta', $created->get_data()['id'] );

		$updated = $this->request( 'PUT', '/cta', array( 'name' => 'Main', 'revision' => 1 ) );
		$this->assertSame( 200, $updated->get_status() );
		$this->assertSame( array( 'Main', 2 ), array( $updated->get_data()['name'], $updated->get_data()['revision'] ) );
		$this->assertSame( $created->get_data()['style'], $updated->get_data()['style'], 'Style is kept when not sent.' );

		$copy = $this->request( 'POST', '/cta/duplicate' );
		$this->assertSame( 201, $copy->get_status() );
		$this->assertSame( 'Main (copy)', $copy->get_data()['name'] );

		$deleted = $this->request( 'DELETE', '/cta', array(), array( 'revision' => 2 ) );
		$this->assertSame( array( 'deleted' => true, 'id' => 'cta' ), $deleted->get_data() );
		$this->assertSame( array( 'main-copy' ), wp_list_pluck( $this->request( 'GET' )->get_data()['presets'], 'id' ) );
	}

	public function test_errors(): void {
		wp_set_current_user( self::$admin );
		$invalid = $this->request( 'POST', '', array( 'name' => '', 'block' => 'core/paragraph', 'style' => array() ) );
		$this->assertSame( 400, $invalid->get_status() );
		$this->assertSame( 'webora_invalid_preset', $invalid->get_data()['code'] );
		$this->assertSame( array( 'block', 'name' ), array_keys( $invalid->get_data()['data']['errors'] ) );

		$this->assertSame( 404, $this->request( 'PUT', '/missing', array( 'name' => 'X', 'revision' => 1 ) )->get_status() );

		$this->request( 'POST', '', $this->cta() );
		$conflict = $this->request( 'PUT', '/cta', array( 'name' => 'X', 'revision' => 7 ) );
		$this->assertSame( 409, $conflict->get_status() );
		$this->assertSame( 'cta', $conflict->get_data()['data']['preset']['id'] );

		$this->assertSame( 400, $this->request( 'PUT', '/cta', array( 'name' => 'X' ) )->get_status(), 'revision is required' );
		$this->assertSame( 404, $this->request( 'PUT', '/Bad_Id', array( 'revision' => 1 ) )->get_status(), 'id outside the route pattern' );
	}
}
