<?php
/**
 * Bundled block patterns.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Patterns;

use const Webora\Blocks\PLUGIN_DIR;
use const Webora\Blocks\PLUGIN_FILE;
use const Webora\Blocks\VERSION;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the patterns of patterns/manifest.php with the core Block Patterns API.
 * A pattern file is read only when the editor asks for its content (filePath).
 */
final class Library {

	const PREFIX = 'webora-blocks/';

	/**
	 * Categories registered by the last register() call.
	 *
	 * @var string[]
	 */
	private static $categories = array();

	/**
	 * Pattern categories; only those with patterns are registered.
	 *
	 * @return array<string, string> Slug => label.
	 */
	public static function categories(): array {
		return array(
			'webora-hero'         => __( 'Webora: Hero', 'webora-blocks' ),
			'webora-features'     => __( 'Webora: Features', 'webora-blocks' ),
			'webora-cta'          => __( 'Webora: Call to action', 'webora-blocks' ),
			'webora-testimonials' => __( 'Webora: Testimonials', 'webora-blocks' ),
			'webora-pricing'      => __( 'Webora: Pricing', 'webora-blocks' ),
			'webora-team'         => __( 'Webora: Team', 'webora-blocks' ),
			'webora-stats'        => __( 'Webora: Numbers', 'webora-blocks' ),
			'webora-logos'        => __( 'Webora: Logos', 'webora-blocks' ),
			'webora-gallery'      => __( 'Webora: Gallery', 'webora-blocks' ),
			'webora-posts'        => __( 'Webora: Posts', 'webora-blocks' ),
			'webora-faq'          => __( 'Webora: FAQ', 'webora-blocks' ),
			'webora-contact'      => __( 'Webora: Contact', 'webora-blocks' ),
			'webora-pages'        => __( 'Webora: Pages', 'webora-blocks' ),
		);
	}

	/**
	 * Bundled patterns after the webora_blocks_patterns filter.
	 *
	 * @return array<string, array> Slug => registration arguments.
	 */
	public static function patterns(): array {
		$patterns = require PLUGIN_DIR . '/patterns/manifest.php';

		/**
		 * Filters the bundled patterns before registration. Return an empty array to
		 * turn the patterns and the Webora Library off.
		 *
		 * @param array $patterns Slug => array( title, categories, keywords, viewportWidth, blocks,
		 *                        postTypes?, blockTypes?, filePath? ). Without filePath the file is
		 *                        patterns/<slug>.php of this plugin.
		 */
		$patterns = apply_filters( 'webora_blocks_patterns', is_array( $patterns ) ? $patterns : array() );
		return is_array( $patterns ) ? $patterns : array();
	}

	/**
	 * URL of a bundled illustration.
	 *
	 * @param string $file File name in assets/patterns.
	 */
	public static function asset( string $file ): string {
		return plugins_url( 'assets/patterns/' . basename( $file ), PLUGIN_FILE );
	}

	/**
	 * Translated text for a block attribute in pattern markup, such as a tab
	 * title: JSON-escaped the way core escapes block comments, without the
	 * quotes around it.
	 *
	 * @param string $text Text.
	 */
	public static function json_text( string $text ): string {
		// The trailing "x" keeps a final backslash away from the closing quote:
		// WordPress 6.6 turns that backslash and quote into ".
		return substr( serialize_block_attributes( array( 't' => $text . 'x' ) ), 6, -3 );
	}

	/**
	 * Registers the patterns and the categories they use.
	 *
	 * @return string[] Registered category slugs.
	 */
	public static function register(): array {
		$blocks = \WP_Block_Type_Registry::get_instance();
		$labels = self::categories();
		$used   = array();
		foreach ( self::patterns() as $slug => $pattern ) {
			$slug    = sanitize_key( (string) $slug );
			$pattern = is_array( $pattern ) ? $pattern : array();
			$file    = isset( $pattern['filePath'] ) ? (string) $pattern['filePath'] : PLUGIN_DIR . '/patterns/' . $slug . '.php';
			$missing = array_filter(
				isset( $pattern['blocks'] ) ? (array) $pattern['blocks'] : array(),
				static function ( $name ) use ( $blocks ) {
					return ! $blocks->is_registered( (string) $name );
				}
			);
			if ( '' === $slug || empty( $pattern['title'] ) || ! is_readable( $file ) || $missing ) {
				_doing_it_wrong(
					__METHOD__,
					esc_html(
						sprintf(
							/* translators: %s: pattern slug. */
							__( 'Pattern "%s" was skipped: its title, file or blocks are missing.', 'webora-blocks' ),
							$slug
						)
					),
					esc_html( VERSION )
				);
				continue;
			}
			$args = array(
				'title'         => (string) $pattern['title'],
				'filePath'      => $file,
				'categories'    => array_values( (array) ( $pattern['categories'] ?? array() ) ),
				'keywords'      => array_values( (array) ( $pattern['keywords'] ?? array() ) ),
				'viewportWidth' => (int) ( $pattern['viewportWidth'] ?? 1400 ),
			);
			foreach ( array( 'postTypes', 'blockTypes' ) as $key ) {
				if ( ! empty( $pattern[ $key ] ) ) {
					$args[ $key ] = array_values( (array) $pattern[ $key ] );
				}
			}
			register_block_pattern( self::PREFIX . $slug, $args );
			$used = array_merge( $used, $args['categories'] );
		}

		self::$categories = array_values( array_intersect( array_keys( $labels ), $used ) );
		foreach ( self::$categories as $category ) {
			register_block_pattern_category( $category, array( 'label' => $labels[ $category ] ) );
		}
		return self::$categories;
	}

	/**
	 * Categories registered by the last register() call; empty when the library is off.
	 *
	 * @return string[]
	 */
	public static function registered_categories(): array {
		return self::$categories;
	}
}
