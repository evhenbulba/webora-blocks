<?php
/**
 * REST API of custom icons.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Icons;

defined( 'ABSPATH' ) || exit;

/**
 * Lists custom icons for everyone who edits posts; uploading, renaming and
 * deleting them is for users who manage the site design.
 */
final class RestController {

	const NAMESPACE = 'webora-blocks/v1';

	/**
	 * Registers the routes.
	 */
	public function register_routes(): void {
		register_rest_route(
			self::NAMESPACE,
			'/custom-icons',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'list_icons' ),
					'permission_callback' => array( $this, 'can_use' ),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'add' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'label' => array(
							'type'    => 'string',
							'default' => '',
						),
						'svg'   => array(
							'type'     => 'string',
							'required' => true,
						),
					),
				),
			)
		);
		register_rest_route(
			self::NAMESPACE,
			'/custom-icons/(?P<slug>[a-z0-9-]+)',
			array(
				array(
					'methods'             => 'PATCH',
					'callback'            => array( $this, 'rename' ),
					'permission_callback' => array( $this, 'can_manage' ),
					'args'                => array(
						'label' => array(
							'type'     => 'string',
							'required' => true,
						),
					),
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete' ),
					'permission_callback' => array( $this, 'can_manage' ),
				),
			)
		);
	}

	/**
	 * Everyone who edits posts can pick custom icons.
	 */
	public function can_use(): bool {
		return current_user_can( 'edit_posts' );
	}

	/**
	 * Users who manage the site design manage custom icons.
	 */
	public function can_manage(): bool {
		return current_user_can( 'edit_theme_options' );
	}

	/**
	 * GET handler.
	 */
	public function list_icons(): \WP_REST_Response {
		return new \WP_REST_Response( CustomIcons::all() );
	}

	/**
	 * POST handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function add( \WP_REST_Request $request ) {
		$icon = CustomIcons::add( (string) $request['label'], (string) $request['svg'] );
		return is_wp_error( $icon ) ? $icon : new \WP_REST_Response( $icon, 201 );
	}

	/**
	 * PATCH handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function rename( \WP_REST_Request $request ) {
		$icon = CustomIcons::rename( (string) $request['slug'], (string) $request['label'] );
		return is_wp_error( $icon ) ? $icon : new \WP_REST_Response( $icon );
	}

	/**
	 * DELETE handler.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function delete( \WP_REST_Request $request ) {
		$result = CustomIcons::delete( (string) $request['slug'] );
		if ( is_wp_error( $result ) ) {
			return $result;
		}
		return new \WP_REST_Response(
			array(
				'deleted' => true,
				'slug'    => (string) $request['slug'],
			)
		);
	}
}
