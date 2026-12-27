<?php

use Webora\Blocks\Icons\CustomIcons;

class CustomIconsRestTest extends WP_UnitTestCase {

	const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16z"/></svg>';

	private static $admin;
	private static $author;
	private static $subscriber;

	public static function wpSetUpBeforeClass( WP_UnitTest_Factory $factory ): void {
		self::$admin      = $factory->user->create( array( 'role' => 'administrator' ) );
		self::$author     = $factory->user->create( array( 'role' => 'author' ) );
		self::$subscriber = $factory->user->create( array( 'role' => 'subscriber' ) );
	}

	public function set_up(): void {
		parent::set_up();
		CustomIcons::reset();
	}

	public function tear_down(): void {
		delete_option( CustomIcons::OPTION );
		CustomIcons::reset();
		parent::tear_down();
	}

	private function request( string $method, string $path = '', array $body = array() ): WP_REST_Response {
		$request = new WP_REST_Request( $method, '/webora-blocks/v1/custom-icons' . $path );
		if ( $body ) {
			$request->set_body_params( $body );
		}
		return rest_get_server()->dispatch( $request );
	}

	public function test_permissions(): void {
		$this->assertSame( 401, $this->request( 'GET' )->get_status() );
		wp_set_current_user( self::$subscriber );
		$this->assertSame( 403, $this->request( 'GET' )->get_status() );

		wp_set_current_user( self::$author );
		$this->assertSame( 200, $this->request( 'GET' )->get_status() );
		$upload = array(
			'label' => 'Logo',
			'svg'   => self::SVG,
		);
		$this->assertSame( 403, $this->request( 'POST', '', $upload )->get_status() );
		$this->assertSame( 403, $this->request( 'PATCH', '/logo', array( 'label' => 'X' ) )->get_status() );
		$this->assertSame( 403, $this->request( 'DELETE', '/logo' )->get_status() );
		$this->assertSame( array(), CustomIcons::all() );
	}

	public function test_admin_uploads_renames_and_deletes(): void {
		wp_set_current_user( self::$admin );
		$added = $this->request(
			'POST',
			'',
			array(
				'label' => 'Logo',
				'svg'   => self::SVG,
			)
		);
		$this->assertSame( 201, $added->get_status() );
		$this->assertSame( 'logo', $added->get_data()['slug'] );
		$this->assertSame( array( 'logo' ), wp_list_pluck( $this->request( 'GET' )->get_data(), 'slug' ) );

		$renamed = $this->request( 'PATCH', '/logo', array( 'label' => 'Brand' ) );
		$this->assertSame( 'Brand', $renamed->get_data()['label'] );

		$deleted = $this->request( 'DELETE', '/logo' );
		$this->assertSame(
			array(
				'deleted' => true,
				'slug'    => 'logo',
			),
			$deleted->get_data()
		);
		$this->assertSame( 404, $this->request( 'DELETE', '/logo' )->get_status() );
	}

	public function test_upload_errors(): void {
		wp_set_current_user( self::$admin );
		$response = $this->request(
			'POST',
			'',
			array(
				'label' => 'Bad',
				'svg'   => '<html/>',
			)
		);
		$this->assertSame( 400, $response->get_status() );
		$this->assertSame( 'webora_svg_invalid', $response->get_data()['code'] );
		$this->assertSame( 400, $this->request( 'POST', '', array( 'label' => 'No file' ) )->get_status() );
	}
}
