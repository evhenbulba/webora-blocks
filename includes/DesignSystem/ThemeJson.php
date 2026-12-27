<?php
/**
 * Adds design tokens to the theme's theme.json presets.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignSystem;

defined( 'ABSPATH' ) || exit;

/**
 * Appends Webora tokens to theme presets without replacing theme values.
 */
final class ThemeJson {

	/**
	 * Filter for wp_theme_json_data_theme.
	 *
	 * Core runs this filter on the active theme's own file only. A child
	 * theme's parent presets and a classic theme's add_theme_support() presets
	 * are merged *under* this layer afterwards and are replaced by any list we
	 * set, so they are used as the base when the theme file has no list.
	 *
	 * @param \WP_Theme_JSON_Data $data Theme layer data.
	 */
	public static function filter( $data ) {
		$presets = array_filter( Tokens::to_theme_json( Tokens::get()['tokens'] ) );
		if ( ! $presets || ! $data instanceof \WP_Theme_JSON_Data ) {
			return $data;
		}
		$sources  = array( $data->get_data() );
		$settings = array();
		foreach ( $presets as $path => $ours ) {
			$keys = array_merge( array( 'settings' ), explode( '.', $path ) );
			$base = null;
			for ( $index = 0; null === $base; $index++ ) {
				if ( ! isset( $sources[ $index ] ) ) {
					$next = self::fallback_source( $index );
					if ( null === $next ) {
						break;
					}
					$sources[ $index ] = $next;
				}
				$base = self::presets_at( $sources[ $index ], $keys );
			}
			_wp_array_set( $settings, explode( '.', $path ), array_merge( $base ?? array(), $ours ) );
		}
		return $data->update_with(
			array(
				'version'  => \WP_Theme_JSON::LATEST_SCHEMA,
				'settings' => $settings,
			)
		);
	}

	/**
	 * Filter for wp_theme_json_data_user.
	 *
	 * Editing the theme palette in Global Styles stores a copy of the theme
	 * presets, Webora tokens included, in the user's global styles. That copy
	 * would freeze the tokens, so its webora-* entries are replaced with the
	 * current tokens.
	 *
	 * @param \WP_Theme_JSON_Data $data User layer data.
	 */
	public static function filter_user( $data ) {
		if ( ! $data instanceof \WP_Theme_JSON_Data ) {
			return $data;
		}
		$user     = $data->get_data();
		$settings = array();
		foreach ( Tokens::to_theme_json( Tokens::get()['tokens'] ) as $path => $ours ) {
			$keys = array_merge( explode( '.', $path ), array( 'theme' ) );
			$copy = _wp_array_get( $user, array_merge( array( 'settings' ), $keys ), null );
			if ( ! is_array( $copy ) ) {
				continue;
			}
			$kept = array_values(
				array_filter(
					$copy,
					static function ( $preset ) {
						return ! isset( $preset['slug'] ) || 0 !== strpos( (string) $preset['slug'], Tokens::PREFIX );
					}
				)
			);
			_wp_array_set( $settings, $keys, array_merge( $kept, $ours ) );
		}
		if ( ! $settings ) {
			return $data;
		}
		return $data->update_with(
			array(
				'version'  => \WP_Theme_JSON::LATEST_SCHEMA,
				'settings' => $settings,
			)
		);
	}

	/**
	 * Theme presets at a settings path, unwrapped from origin grouping.
	 *
	 * @param array $source Theme.json data.
	 * @param array $keys   Path including "settings".
	 */
	private static function presets_at( array $source, array $keys ): ?array {
		$presets = _wp_array_get( $source, $keys, null );
		if ( is_array( $presets ) && isset( $presets['theme'] ) ) {
			$presets = $presets['theme'];
		}
		return is_array( $presets ) ? $presets : null;
	}

	/**
	 * Data merged under the theme layer: first the parent theme.json, then
	 * classic theme supports.
	 *
	 * @param int $index Source index after the theme's own data.
	 */
	private static function fallback_source( int $index ): ?array {
		if ( 1 === $index ) {
			return self::parent_theme_data();
		}
		if ( 2 === $index ) {
			return \WP_Theme_JSON::get_from_editor_settings( get_classic_theme_supports_block_editor_settings() );
		}
		return null;
	}

	/**
	 * The parent theme's translated theme.json data, or an empty array.
	 */
	private static function parent_theme_data(): array {
		$parent = wp_get_theme()->parent();
		if ( ! $parent ) {
			return array();
		}
		$file = $parent->get_file_path( 'theme.json' );
		$data = is_readable( $file ) ? wp_json_file_decode( $file, array( 'associative' => true ) ) : null;
		if ( ! is_array( $data ) ) {
			return array();
		}
		$schema = wp_json_file_decode( ABSPATH . WPINC . '/theme-i18n.json' );
		$data   = translate_settings_using_i18n_schema( $schema, $data, $parent->get( 'TextDomain' ) );
		return ( new \WP_Theme_JSON( $data ) )->get_raw_data();
	}
}
