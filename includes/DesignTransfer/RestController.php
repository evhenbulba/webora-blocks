<?php
/**
 * REST endpoints for design export and import.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignTransfer;

defined( 'ABSPATH' ) || exit;

/**
 * GET /design-export, POST /design-import/preview and POST /design-import.
 */
final class RestController {

	const NAMESPACE = 'webora-blocks/v1';

	/**
	 * Registers the routes.
	 */
	public function register_routes(): void {
		$data      = array(
			'type'     => 'object',
			'required' => true,
		);
		$decisions = array(
			'type'    => 'object',
			'default' => array(),
		);
		register_rest_route(
			self::NAMESPACE,
			'/design-export',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'export' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'tokens'      => array(
							'type'    => 'boolean',
							'default' => true,
						),
						'presets'     => array(
							'type'    => 'boolean',
							'default' => true,
						),
						'breakpoints' => array(
							'type'    => 'boolean',
							'default' => true,
						),
						'icons'       => array(
							'type'    => 'boolean',
							'default' => true,
						),
					),
				),
			)
		);
		register_rest_route(
			self::NAMESPACE,
			'/design-import/preview',
			array(
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'preview' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'data'      => $data,
						'decisions' => $decisions,
					),
				),
			)
		);
		register_rest_route(
			self::NAMESPACE,
			'/design-import',
			array(
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'import' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'data'      => $data,
						'decisions' => $decisions,
						'base'      => array(
							'type'     => 'string',
							'required' => true,
						),
					),
				),
			)
		);
	}

	/**
	 * Tokens and presets are managed by users who can edit global styles.
	 */
	public function can_manage(): bool {
		return current_user_can( 'edit_theme_options' );
	}

	/**
	 * Export handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	public function export( \WP_REST_Request $request ): \WP_REST_Response {
		return new \WP_REST_Response( Exporter::export( (bool) $request['tokens'], (bool) $request['presets'], (bool) $request['breakpoints'], (bool) $request['icons'] ) );
	}

	/**
	 * Preview handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function preview( \WP_REST_Request $request ) {
		$error = self::too_large( $request );
		return $error ? $error : self::respond( Importer::preview( $request['data'], $request['decisions'] ) );
	}

	/**
	 * Import handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function import( \WP_REST_Request $request ) {
		$error = self::too_large( $request );
		return $error ? $error : self::respond( Importer::import( $request['data'], $request['decisions'], (string) $request['base'] ) );
	}

	/**
	 * Error when the request body is larger than the design file limit.
	 *
	 * @param \WP_REST_Request $request Request.
	 */
	private static function too_large( \WP_REST_Request $request ): ?\WP_Error {
		if ( strlen( (string) $request->get_body() ) <= Importer::MAX_BYTES ) {
			return null;
		}
		return new \WP_Error(
			'webora_import_too_large',
			__( 'The design file is larger than 5 MB.', 'webora-blocks' ),
			array( 'status' => 400 )
		);
	}

	/**
	 * Wraps a result in a response.
	 *
	 * @param array|\WP_Error $result Result.
	 * @return \WP_REST_Response|\WP_Error
	 */
	private static function respond( $result ) {
		return is_wp_error( $result ) ? $result : new \WP_REST_Response( $result );
	}
}
