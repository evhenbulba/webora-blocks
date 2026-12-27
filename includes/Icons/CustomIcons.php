<?php
/**
 * Library of custom icons.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Icons;

defined( 'ABSPATH' ) || exit;

/**
 * Custom icons of the site: sanitized SVG data stored in one option that is
 * not autoloaded. Blocks refer to them as "custom:<slug>".
 */
final class CustomIcons {

	const OPTION = 'webora_blocks_custom_icons';
	const PREFIX = 'custom:';
	const LIMIT  = 200;

	/**
	 * Icons read in this request.
	 *
	 * @var array[]|null
	 */
	private static $icons = null;

	/**
	 * All icons in the order they were added.
	 *
	 * @return array[] Icons { slug, label, viewBox, mode, stroke?, nodes }.
	 */
	public static function all(): array {
		if ( null === self::$icons ) {
			$stored      = get_option( self::OPTION, array() );
			$icons       = is_array( $stored ) && isset( $stored['icons'] ) && is_array( $stored['icons'] ) ? $stored['icons'] : array();
			self::$icons = array_values(
				array_filter(
					$icons,
					static function ( $icon ) {
						return is_array( $icon ) && isset( $icon['slug'], $icon['label'], $icon['viewBox'], $icon['mode'], $icon['nodes'] ) && is_array( $icon['nodes'] );
					}
				)
			);
		}
		return self::$icons;
	}

	/**
	 * One icon, or null.
	 *
	 * @param string $slug Icon slug (without the prefix).
	 */
	public static function get( string $slug ): ?array {
		foreach ( self::all() as $icon ) {
			if ( $icon['slug'] === $slug ) {
				return $icon;
			}
		}
		return null;
	}

	/**
	 * Adds an icon from an SVG file.
	 *
	 * @param string $label Name shown in the icon picker.
	 * @param string $svg   SVG markup.
	 * @return array|\WP_Error The icon.
	 */
	public static function add( string $label, string $svg ) {
		$icons = self::all();
		if ( count( $icons ) >= self::LIMIT ) {
			return new \WP_Error(
				'webora_icons_limit',
				/* translators: %d: maximum number of custom icons. */
				sprintf( __( 'No more than %d custom icons.', 'webora-blocks' ), self::LIMIT ),
				array( 'status' => 400 )
			);
		}
		$data = SvgSanitizer::sanitize( $svg );
		if ( is_wp_error( $data ) ) {
			return $data;
		}
		$label   = self::label( $label );
		$icon    = array(
			'slug'  => self::free_slug( $label, $icons ),
			'label' => $label,
		) + $data;
		$icons[] = $icon;
		self::save( $icons );
		return $icon;
	}

	/**
	 * Renames an icon; its slug stays, so blocks keep it.
	 *
	 * @param string $slug  Icon slug.
	 * @param string $label New name.
	 * @return array|\WP_Error The icon.
	 */
	public static function rename( string $slug, string $label ) {
		$icons = self::all();
		foreach ( $icons as $index => $icon ) {
			if ( $icon['slug'] === $slug ) {
				$icons[ $index ]['label'] = self::label( $label );
				self::save( $icons );
				return $icons[ $index ];
			}
		}
		return self::not_found();
	}

	/**
	 * Deletes an icon. Blocks that use it show no icon.
	 *
	 * @param string $slug Icon slug.
	 * @return true|\WP_Error
	 */
	public static function delete( string $slug ) {
		$icons = self::all();
		$left  = array_values(
			array_filter(
				$icons,
				static function ( array $icon ) use ( $slug ) {
					return $icon['slug'] !== $slug;
				}
			)
		);
		if ( count( $left ) === count( $icons ) ) {
			return self::not_found();
		}
		self::save( $left );
		return true;
	}

	/**
	 * Replaces the whole list (design import). The icons must already be clean:
	 * see SvgSanitizer::sanitize_data().
	 *
	 * @param array[] $icons Icons with unique slugs.
	 */
	public static function replace_all( array $icons ): void {
		self::save( $icons );
	}

	/**
	 * Clears the request cache (tests).
	 */
	public static function reset(): void {
		self::$icons = null;
	}

	/**
	 * A clean name of up to 100 characters.
	 *
	 * @param string $label Raw name.
	 */
	private static function label( string $label ): string {
		$label = mb_substr( trim( sanitize_text_field( $label ) ), 0, 100 );
		return '' !== $label ? $label : __( 'Icon', 'webora-blocks' );
	}

	/**
	 * A slug made from the name that no other icon uses.
	 *
	 * @param string  $label Icon name.
	 * @param array[] $icons Existing icons.
	 */
	private static function free_slug( string $label, array $icons ): string {
		$base   = substr( sanitize_title( $label ), 0, 40 );
		$base   = preg_match( '/^[a-z0-9-]+$/D', $base ) ? trim( $base, '-' ) : '';
		$base   = '' !== $base ? $base : 'icon';
		$used   = wp_list_pluck( $icons, 'slug' );
		$slug   = $base;
		$number = 2;
		while ( in_array( $slug, $used, true ) ) {
			$slug = $base . '-' . $number;
			++$number;
		}
		return $slug;
	}

	/**
	 * Stores the icons without autoloading them.
	 *
	 * @param array[] $icons Icons.
	 */
	private static function save( array $icons ): void {
		$value = array(
			'version' => 1,
			'icons'   => array_values( $icons ),
		);
		if ( false === get_option( self::OPTION ) ) {
			add_option( self::OPTION, $value, '', false );
		} else {
			update_option( self::OPTION, $value, false );
		}
		self::$icons = $value['icons'];
	}

	/**
	 * Error of an unknown icon.
	 */
	private static function not_found(): \WP_Error {
		return new \WP_Error( 'webora_icon_not_found', __( 'The icon does not exist.', 'webora-blocks' ), array( 'status' => 404 ) );
	}
}
