<?php
/**
 * Merges a style preset with a block's own wbStyle.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

defined( 'ABSPATH' ) || exit;

/**
 * Puts a block's own values over a preset's values; parts merge by name the
 * same way as the root. Mirrored by src/style-engine/merge.js; shared cases
 * live in tests/fixtures/merge.
 */
final class Merger {

	/**
	 * Style schema.
	 *
	 * @var array
	 */
	private $schema;

	/**
	 * Constructor.
	 *
	 * @param array $schema Style schema.
	 */
	public function __construct( array $schema ) {
		$this->schema = $schema;
	}

	/**
	 * Merges two migrated styles.
	 *
	 * @param array $preset Preset style.
	 * @param array $style  Block wbStyle.
	 */
	public function merge( array $preset, array $style ): array {
		$result = array_merge( $preset, $style );
		$values = $this->merge_group( $preset['values'] ?? null, $style['values'] ?? null );
		if ( $values ) {
			$result['values'] = $values;
		} else {
			unset( $result['values'] );
		}

		$preset_states = isset( $preset['states'] ) && is_array( $preset['states'] ) ? $preset['states'] : array();
		$own_states    = isset( $style['states'] ) && is_array( $style['states'] ) ? $style['states'] : array();
		$states        = array();
		foreach ( array_unique( array_merge( array_keys( $preset_states ), array_keys( $own_states ) ) ) as $state ) {
			$group = $this->merge_group( $preset_states[ $state ] ?? null, $own_states[ $state ] ?? null );
			if ( $group ) {
				$states[ $state ] = $group;
			}
		}
		if ( $states ) {
			$result['states'] = $states;
		} else {
			unset( $result['states'] );
		}

		$preset_parts = isset( $preset['parts'] ) && is_array( $preset['parts'] ) ? $preset['parts'] : array();
		$own_parts    = isset( $style['parts'] ) && is_array( $style['parts'] ) ? $style['parts'] : array();
		$parts        = array();
		foreach ( array_unique( array_merge( array_keys( $preset_parts ), array_keys( $own_parts ) ) ) as $name ) {
			$part = $this->merge(
				isset( $preset_parts[ $name ] ) && is_array( $preset_parts[ $name ] ) ? $preset_parts[ $name ] : array(),
				isset( $own_parts[ $name ] ) && is_array( $own_parts[ $name ] ) ? $own_parts[ $name ] : array()
			);
			if ( $part ) {
				$parts[ $name ] = $part;
			}
		}
		if ( $parts ) {
			$result['parts'] = $parts;
		} else {
			unset( $result['parts'] );
		}
		return $result;
	}

	/**
	 * Merges one group of property values.
	 *
	 * @param mixed $base Preset group.
	 * @param mixed $over Block group.
	 */
	private function merge_group( $base, $over ): array {
		$result = is_array( $base ) ? $base : array();
		if ( ! is_array( $over ) ) {
			return $result;
		}
		foreach ( $over as $name => $devices ) {
			if ( ! is_array( $devices ) || ! isset( $result[ $name ] ) || ! is_array( $result[ $name ] ) ) {
				$result[ $name ] = $devices;
				continue;
			}
			foreach ( $devices as $device => $value ) {
				$result[ $name ][ $device ] = array_key_exists( $device, $result[ $name ] )
					? $this->merge_value( (string) $name, $result[ $name ][ $device ], $value )
					: $value;
			}
		}
		return $result;
	}

	/**
	 * Sides inherit independently, so they merge by key; a border side also
	 * merges by part. Other values replace the preset value.
	 *
	 * @param string $name  Property name.
	 * @param mixed  $base  Preset value.
	 * @param mixed  $value Block value.
	 * @return mixed
	 */
	private function merge_value( string $name, $base, $value ) {
		$prop = $this->schema['properties'][ $name ] ?? array();
		if ( empty( $prop['sides'] ) || ! is_array( $base ) || ! is_array( $value ) ) {
			return $value;
		}
		foreach ( $value as $side => $part ) {
			$base[ $side ] = 'border' === ( $prop['type'] ?? '' ) && isset( $base[ $side ] ) && is_array( $base[ $side ] ) && is_array( $part )
				? array_merge( $base[ $side ], $part )
				: $part;
		}
		return $base;
	}
}
