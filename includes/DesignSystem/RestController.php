<?php
/**
 * REST endpoint for design tokens.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignSystem;

defined( 'ABSPATH' ) || exit;

/**
 * GET and PUT /webora-blocks/v1/design-tokens.
 */
final class RestController {

	const NAMESPACE = 'webora-blocks/v1';
	const ROUTE     = '/design-tokens';

	/**
	 * Registers the route.
	 */
	public function register_routes(): void {
		register_rest_route(
			self::NAMESPACE,
			self::ROUTE,
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'read' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => 'PUT',
					'callback'            => array( $this, 'update' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'tokens'   => array(
							'type'     => 'object',
							'required' => true,
						),
						'revision' => array(
							'type'     => 'integer',
							'required' => true,
						),
					),
				),
			)
		);
		register_rest_route(
			self::NAMESPACE,
			'/breakpoints',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'read_breakpoints' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'update_breakpoints' ),
					'permission_callback' => array( $this, 'can_manage' ),
					// Values are checked by Breakpoints::validate() for errors per field.
					'args'                => array(
						'revision' => array(
							'type'     => 'integer',
							'required' => true,
						),
					),
				),
			)
		);
	}

	/**
	 * Only users who can edit global styles manage tokens.
	 */
	public function can_manage(): bool {
		return current_user_can( 'edit_theme_options' );
	}

	/**
	 * GET handler.
	 */
	public function read(): \WP_REST_Response {
		return new \WP_REST_Response( Tokens::get() );
	}

	/**
	 * GET handler of the breakpoints.
	 */
	public function read_breakpoints(): \WP_REST_Response {
		return new \WP_REST_Response( Breakpoints::settings() );
	}

	/**
	 * POST handler of the breakpoints.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function update_breakpoints( \WP_REST_Request $request ) {
		$result = Breakpoints::save(
			array(
				'tablet' => $request->get_param( 'tablet' ),
				'mobile' => $request->get_param( 'mobile' ),
			),
			(int) $request->get_param( 'revision' )
		);
		return is_wp_error( $result ) ? $result : new \WP_REST_Response( Breakpoints::settings( $result ) );
	}

	/**
	 * PUT handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function update( \WP_REST_Request $request ) {
		$result = Tokens::save( $request->get_param( 'tokens' ), (int) $request->get_param( 'revision' ) );
		return is_wp_error( $result ) ? $result : new \WP_REST_Response( $result );
	}
}
