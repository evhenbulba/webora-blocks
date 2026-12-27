<?php
/**
 * REST endpoints for style presets.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StylePresets;

defined( 'ABSPATH' ) || exit;

/**
 * /webora-blocks/v1/style-presets: list and create; /<id>: update and delete;
 * /<id>/duplicate: copy. Anyone who edits posts can read presets to apply
 * them; only users who can edit global styles change them.
 */
final class RestController {

	const NAMESPACE = 'webora-blocks/v1';
	const ROUTE     = '/style-presets';
	const ID        = '/(?P<id>[a-z0-9-]{1,40})';

	/**
	 * Registers the routes.
	 */
	public function register_routes(): void {
		$revision = array(
			'type'     => 'integer',
			'required' => true,
		);
		register_rest_route(
			self::NAMESPACE,
			self::ROUTE,
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'read' ),
					'permission_callback' => array( $this, 'can_read' ),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'name'  => array(
							'type'     => 'string',
							'required' => true,
						),
						'block' => array(
							'type'     => 'string',
							'required' => true,
						),
						'style' => array(
							'type'     => 'object',
							'required' => true,
						),
					),
				),
			)
		);
		register_rest_route(
			self::NAMESPACE,
			self::ROUTE . self::ID,
			array(
				array(
					'methods'             => 'PUT',
					'callback'            => array( $this, 'update' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'revision' => $revision,
						'name'     => array( 'type' => 'string' ),
						'style'    => array( 'type' => 'object' ),
					),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array( 'revision' => $revision ),
				),
			)
		);
		register_rest_route(
			self::NAMESPACE,
			self::ROUTE . self::ID . '/duplicate',
			array(
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'duplicate' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array( 'name' => array( 'type' => 'string' ) ),
				),
			)
		);
	}

	/**
	 * Editors apply presets.
	 */
	public function can_read(): bool {
		return current_user_can( 'edit_posts' );
	}

	/**
	 * Presets change every block that uses them, like global styles.
	 */
	public function can_manage(): bool {
		return current_user_can( 'edit_theme_options' );
	}

	/**
	 * GET handler.
	 */
	public function read(): \WP_REST_Response {
		return new \WP_REST_Response( array( 'presets' => Presets::all() ) );
	}

	/**
	 * POST handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function create( \WP_REST_Request $request ) {
		return self::respond(
			Presets::create(
				array(
					'name'  => $request->get_param( 'name' ),
					'block' => $request->get_param( 'block' ),
					'style' => $request->get_param( 'style' ),
				)
			),
			201
		);
	}

	/**
	 * PUT handler: changes only the fields that were sent.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function update( \WP_REST_Request $request ) {
		$changes = array();
		foreach ( array( 'name', 'style' ) as $key ) {
			if ( null !== $request->get_param( $key ) ) {
				$changes[ $key ] = $request->get_param( $key );
			}
		}
		return self::respond( Presets::update( (string) $request['id'], $changes, (int) $request['revision'] ) );
	}

	/**
	 * Duplicate handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function duplicate( \WP_REST_Request $request ) {
		return self::respond( Presets::duplicate( (string) $request['id'], $request->get_param( 'name' ) ), 201 );
	}

	/**
	 * DELETE handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function delete( \WP_REST_Request $request ) {
		return self::respond( Presets::delete( (string) $request['id'], (int) $request['revision'] ) );
	}

	/**
	 * Wraps a result of Presets in a response.
	 *
	 * @param array|\WP_Error $result Result.
	 * @param int             $status Status on success.
	 * @return \WP_REST_Response|\WP_Error
	 */
	private static function respond( $result, int $status = 200 ) {
		return is_wp_error( $result ) ? $result : new \WP_REST_Response( $result, $status );
	}
}
