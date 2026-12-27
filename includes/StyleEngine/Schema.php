<?php
/**
 * Style schema loader.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

use Webora\Blocks\DesignSystem\Breakpoints;
use const Webora\Blocks\PLUGIN_DIR;

defined( 'ABSPATH' ) || exit;

/**
 * Loads schema/style-schema.json once and lets extensions modify it.
 */
final class Schema {

	/**
	 * Cached schema.
	 *
	 * @var array|null
	 */
	private static $schema = null;

	/**
	 * Cached base styles.
	 *
	 * @var array|null
	 */
	private static $base_styles = null;

	/**
	 * Returns base styles of block variants, keyed by block name.
	 */
	public static function base_styles(): array {
		if ( null === self::$base_styles ) {
			$styles = wp_json_file_decode( PLUGIN_DIR . '/schema/base-styles.json', array( 'associative' => true ) );

			/**
			 * Filters base styles of block variants.
			 *
			 * @param array $styles Entries with "modifier" and "style", keyed by block name.
			 */
			self::$base_styles = apply_filters( 'webora_blocks_base_styles', is_array( $styles ) ? $styles : array() );
		}
		return self::$base_styles;
	}

	/**
	 * Returns the filtered style schema.
	 */
	public static function get(): array {
		if ( null === self::$schema ) {
			$schema = wp_json_file_decode( PLUGIN_DIR . '/schema/style-schema.json', array( 'associative' => true ) );
			// Breakpoints saved on the Design System screen; same key order,
			// so the defaults keep the style hashes.
			if ( is_array( $schema ) && isset( $schema['breakpoints'] ) && is_array( $schema['breakpoints'] ) ) {
				$saved = Breakpoints::get();
				foreach ( array_keys( $schema['breakpoints'] ) as $device ) {
					$schema['breakpoints'][ $device ] = $saved[ $device ] ?? $schema['breakpoints'][ $device ];
				}
			}

			/**
			 * Filters the Webora style schema. Use it to register new style properties.
			 *
			 * @param array $schema Style schema.
			 */
			self::$schema = apply_filters( 'webora_blocks_style_schema', is_array( $schema ) ? $schema : array() );
		}
		return self::$schema;
	}

	/**
	 * Clears the cached schema.
	 */
	public static function reset(): void {
		self::$schema      = null;
		self::$base_styles = null;
	}
}
