<?php
/**
 * Breakpoints of the tablet and phone styles.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignSystem;

use Webora\Blocks\StyleEngine\Schema;

defined( 'ABSPATH' ) || exit;

/**
 * Widths up to which tablet and phone styles apply. They replace the
 * breakpoints of the style schema, so every responsive style follows them.
 */
final class Breakpoints {

	const OPTION = 'webora_blocks_breakpoints';

	const DEFAULTS = array(
		'tablet' => 1024,
		'mobile' => 767,
	);

	// The editor previews Tablet 778px and Mobile 358px wide on WordPress
	// 6.6, 781px and 479px on 7.1: within these ranges each preview shows
	// the styles of its device (tests/e2e/breakpoints.spec.js).
	const RANGES = array(
		'tablet' => array( 781, 1600 ),
		'mobile' => array( 480, 777 ),
	);

	/**
	 * Saved breakpoints, or the defaults when none are saved or valid.
	 *
	 * @return array{tablet: int, mobile: int, revision: int}
	 */
	public static function get(): array {
		$stored = get_option( self::OPTION, array() );
		$stored = is_array( $stored ) ? $stored : array();
		$result = self::validate( array_intersect_key( $stored, self::DEFAULTS ) + self::DEFAULTS );
		return ( $result['errors'] ? self::DEFAULTS : $result['values'] ) + array(
			'revision' => isset( $stored['revision'] ) ? (int) $stored['revision'] : 0,
		);
	}

	/**
	 * Saved breakpoints with their defaults and ranges, for the settings screen.
	 *
	 * @param array|null $values Result of get() or save(); null reads them.
	 */
	public static function settings( ?array $values = null ): array {
		return ( $values ?? self::get() ) + array(
			'defaults' => self::DEFAULTS,
			'ranges'   => self::RANGES,
		);
	}

	/**
	 * Checks raw breakpoints: whole numbers of pixels within RANGES.
	 *
	 * @param mixed $input Raw values keyed by device.
	 * @return array{values: array, errors: array} Values and messages keyed by device.
	 */
	public static function validate( $input ): array {
		$input  = is_array( $input ) ? $input : array();
		$values = array();
		$errors = array();
		foreach ( self::RANGES as $device => list( $min, $max ) ) {
			$value = $input[ $device ] ?? null;
			if ( is_string( $value ) && preg_match( '/^\d+$/', $value ) ) {
				$value = (int) $value;
			}
			if ( ! is_int( $value ) || $value < $min || $value > $max ) {
				/* translators: 1: smallest width, 2: largest width. */
				$errors[ $device ] = sprintf( __( 'Use a whole number from %1$d to %2$d.', 'webora-blocks' ), $min, $max );
				continue;
			}
			$values[ $device ] = $value;
		}
		return array(
			'values' => $values,
			'errors' => $errors,
		);
	}

	/**
	 * Saves breakpoints when they are valid and the revision is current.
	 *
	 * @param mixed $input    Raw values keyed by device.
	 * @param int   $revision Revision the client edited.
	 * @return array{tablet: int, mobile: int, revision: int}|\WP_Error
	 */
	public static function save( $input, int $revision ) {
		$current = self::get();
		if ( $revision !== $current['revision'] ) {
			return new \WP_Error(
				'webora_breakpoints_stale',
				__( 'Breakpoints were changed in another window. Reload the page.', 'webora-blocks' ),
				array( 'status' => 409 )
			);
		}
		$result = self::validate( $input );
		if ( $result['errors'] ) {
			return new \WP_Error(
				'webora_breakpoints_invalid',
				__( 'Some breakpoints are invalid. Fix the highlighted fields.', 'webora-blocks' ),
				array(
					'status' => 400,
					'errors' => $result['errors'],
				)
			);
		}
		$values = array_merge( self::DEFAULTS, $result['values'] );
		if ( array_intersect_key( $current, self::DEFAULTS ) === $values ) {
			return $current;
		}
		$stored = $values + array( 'revision' => $current['revision'] + 1 );
		update_option( self::OPTION, $stored, true );
		Schema::reset();
		return $stored;
	}

	/**
	 * Media query of a device for the CSS of blocks.
	 *
	 * @param string $device tablet or mobile.
	 * @return string For example "@media (max-width: 767px)"; empty for other devices.
	 */
	public static function media( string $device ): string {
		$values = self::get();
		return isset( self::DEFAULTS[ $device ] ) ? sprintf( '@media (max-width: %dpx)', $values[ $device ] ) : '';
	}
}
