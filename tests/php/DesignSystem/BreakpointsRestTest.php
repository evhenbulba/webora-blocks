<?php

use Webora\Blocks\DesignSystem\Breakpoints;

class BreakpointsRestTest extends WP_UnitTestCase {

	private static $admin;
	private static $author;

	public static function wpSetUpBeforeClass( WP_UnitTest_Factory $factory ): void {
		self::$admin  = $factory->user->create( array( 'role' => 'administrator' ) );
		self::$author = $factory->user->create( array( 'role' => 'author' ) );
	}

	public function tear_down(): void {
		delete_option( Breakpoints::OPTION );
		parent::tear_down();
	}

	private function request( string $method, array $body = array() ): WP_REST_Response {
		$request = new WP_REST_Request( $method, '/webora-blocks/v1/breakpoints' );
		if ( $body ) {
			$request->set_body_params( $body );
		}
		return rest_get_server()->dispatch( $request );
	}

	public function test_guest_and_author_are_rejected(): void {
		$this->assertSame( 401, $this->request( 'GET' )->get_status() );
		wp_set_current_user( self::$author );
		$this->assertSame( 403, $this->request( 'GET' )->get_status() );
		$this->assertSame(
			403,
			$this->request(
				'POST',
				array(
					'tablet'   => 900,
					'mobile'   => 600,
					'revision' => 0,
				)
			)->get_status()
		);
	}

	public function test_admin_reads_and_saves(): void {
		wp_set_current_user( self::$admin );
		$this->assertSame(
			array(
				'tablet'   => 1024,
				'mobile'   => 767,
				'revision' => 0,
				'defaults' => Breakpoints::DEFAULTS,
				'ranges'   => Breakpoints::RANGES,
			),
			$this->request( 'GET' )->get_data()
		);

		$response = $this->request(
			'POST',
			array(
				'tablet'   => '900',
				'mobile'   => 600,
				'revision' => 0,
			)
		);
		$this->assertSame( 200, $response->get_status() );
		$this->assertSame( 900, $response->get_data()['tablet'] );
		$this->assertSame( 1, $response->get_data()['revision'] );
		$this->assertSame( 600, Breakpoints::get()['mobile'] );
	}

	public function test_invalid_and_stale_saves(): void {
		wp_set_current_user( self::$admin );
		$invalid = $this->request(
			'POST',
			array(
				'tablet'   => 2000,
				'mobile'   => 600,
				'revision' => 0,
			)
		);
		$this->assertSame( 400, $invalid->get_status() );
		$this->assertSame( array( 'tablet' ), array_keys( $invalid->get_data()['data']['errors'] ) );

		$stale = $this->request(
			'POST',
			array(
				'tablet'   => 900,
				'mobile'   => 600,
				'revision' => 4,
			)
		);
		$this->assertSame( 409, $stale->get_status() );
		$this->assertSame( 'webora_breakpoints_stale', $stale->get_data()['code'] );
	}
}
