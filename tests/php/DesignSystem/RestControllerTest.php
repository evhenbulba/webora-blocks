<?php

use Webora\Blocks\DesignSystem\Tokens;

class RestControllerTest extends WP_UnitTestCase {

	private static $admin;
	private static $author;

	public static function wpSetUpBeforeClass( WP_UnitTest_Factory $factory ): void {
		self::$admin  = $factory->user->create( array( 'role' => 'administrator' ) );
		self::$author = $factory->user->create( array( 'role' => 'author' ) );
	}

	public function tear_down(): void {
		delete_option( Tokens::OPTION );
		parent::tear_down();
	}

	private function request( string $method, array $body = array() ): WP_REST_Response {
		$request = new WP_REST_Request( $method, '/webora-blocks/v1/design-tokens' );
		if ( $body ) {
			$request->set_body_params( $body );
		}
		return rest_get_server()->dispatch( $request );
	}

	public function test_guest_and_author_are_rejected(): void {
		$this->assertSame( 401, $this->request( 'GET' )->get_status() );
		wp_set_current_user( self::$author );
		$this->assertSame( 403, $this->request( 'GET' )->get_status() );
		$this->assertSame( 403, $this->request( 'PUT', array( 'tokens' => array(), 'revision' => 0 ) )->get_status() );
	}

	public function test_admin_reads_and_saves(): void {
		wp_set_current_user( self::$admin );
		$this->assertSame( array( 'tokens' => Tokens::empty_set(), 'revision' => 0 ), $this->request( 'GET' )->get_data() );

		$response = $this->request(
			'PUT',
			array(
				'tokens'   => array( 'colors' => array( array( 'slug' => 'primary', 'name' => 'Primary', 'color' => '#1E40AF' ) ) ),
				'revision' => 0,
			)
		);
		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( 1, $response->get_data()['revision'] );
		$this->assertSame( '#1e40af', $response->get_data()['tokens']['colors'][0]['color'] );
	}

	public function test_invalid_and_conflicting_saves(): void {
		wp_set_current_user( self::$admin );
		$invalid = $this->request(
			'PUT',
			array(
				'tokens'   => array( 'colors' => array( array( 'slug' => 'x', 'name' => 'X', 'color' => 'red' ) ) ),
				'revision' => 0,
			)
		);
		$this->assertSame( 400, $invalid->get_status() );
		$this->assertSame( 'webora_invalid_tokens', $invalid->get_data()['code'] );
		$this->assertSame( array( 'colors[0].color' => 'Invalid value' ), $invalid->get_data()['data']['errors'] );

		$this->assertSame( 409, $this->request( 'PUT', array( 'tokens' => array(), 'revision' => 7 ) )->get_status() );
		$this->assertSame( 400, $this->request( 'PUT', array( 'tokens' => array() ) )->get_status() );
	}
}
