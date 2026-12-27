<?php
/**
 * Normalizes raw wbStyle attributes.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

defined( 'ABSPATH' ) || exit;

/**
 * Turns a raw wbStyle attribute into validated, CSS-ready values ordered by
 * the schema. Unknown or invalid entries are skipped here but never removed
 * from the stored attribute.
 */
final class Sanitizer {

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
	 * Sanitizes a wbStyle attribute.
	 *
	 * @param array $style Raw attribute.
	 * @param array $parts Parts of the block, from Parts::normalize().
	 */
	public function sanitize( array $style, array $parts = array() ): array {
		$result = $this->sanitize_root( $style, array_keys( $this->schema['states'] ), false );
		foreach ( $parts as $name => $part ) {
			$raw   = $style['parts'][ $name ] ?? null;
			$group = is_array( $raw ) ? $this->sanitize_root( $raw, array_keys( $part['states'] ), true ) : array();
			if ( $group ) {
				$result['parts'][ $name ] = $group;
			}
		}
		return $result;
	}

	/**
	 * Values and states of the root or of one part.
	 *
	 * @param array    $style   Raw values and states.
	 * @param string[] $states  Allowed states.
	 * @param bool     $in_part Whether the group belongs to a part.
	 */
	private function sanitize_root( array $style, array $states, bool $in_part ): array {
		$result = array();
		$values = $this->sanitize_group( $style['values'] ?? null, false, $in_part );
		if ( $values ) {
			$result['values'] = $values;
		}
		foreach ( $states as $state ) {
			$group = $this->sanitize_group( $style['states'][ $state ] ?? null, true, $in_part );
			if ( $group ) {
				$result['states'][ $state ] = $group;
			}
		}
		return $result;
	}

	/**
	 * Valid entries of a wbStyle attribute in their stored form: the same shape
	 * as the input without invalid or unknown values. Used where styles are
	 * stored (style presets); sanitize() returns CSS-ready values instead, which
	 * are not valid input again (tokens become var(), transforms become strings).
	 *
	 * @param array $style Raw attribute.
	 */
	public function filter( array $style ): array {
		$result = $this->filter_root( $style, array_keys( $this->schema['states'] ), false );
		foreach ( isset( $style['parts'] ) && is_array( $style['parts'] ) ? $style['parts'] : array() as $name => $raw ) {
			if ( ! is_string( $name ) || ! preg_match( Parts::NAME, $name ) || ! is_array( $raw ) ) {
				continue;
			}
			// Stored parts do not depend on the block's declarations: a preset
			// or a design file may be saved before its block is registered.
			$states = array_filter(
				array_keys( isset( $raw['states'] ) && is_array( $raw['states'] ) ? $raw['states'] : array() ),
				static function ( $state ) {
					return is_string( $state ) && preg_match( Parts::NAME, $state );
				}
			);
			$group  = $this->filter_root( $raw, $states, true );
			if ( $group ) {
				$result['parts'][ $name ] = $group;
			}
		}
		return $result;
	}

	/**
	 * Stored values and states of the root or of one part.
	 *
	 * @param array    $style   Raw values and states.
	 * @param string[] $states  Allowed states.
	 * @param bool     $in_part Whether the group belongs to a part.
	 */
	private function filter_root( array $style, array $states, bool $in_part ): array {
		$result = array();
		$values = $this->filter_group( $style['values'] ?? null, false, $in_part );
		if ( $values ) {
			$result['values'] = $values;
		}
		foreach ( $states as $state ) {
			$group = $this->filter_group( $style['states'][ $state ] ?? null, true, $in_part );
			if ( $group ) {
				$result['states'][ $state ] = $group;
			}
		}
		return $result;
	}

	/**
	 * Keeps the raw values of one group that pass validation.
	 *
	 * @param mixed $group    Raw group.
	 * @param bool  $is_state Whether the group belongs to a state.
	 * @param bool  $in_part  Whether the group belongs to a part.
	 */
	private function filter_group( $group, bool $is_state, bool $in_part = false ): array {
		if ( ! is_array( $group ) ) {
			return array();
		}
		$result = array();
		foreach ( $this->schema['properties'] as $name => $prop ) {
			if ( ! $this->applies( $group, $name, $prop, $is_state, $in_part ) ) {
				continue;
			}
			foreach ( $this->schema['devices'] as $device ) {
				if ( ! array_key_exists( $device, $group[ $name ] ) ) {
					continue;
				}
				$raw = $group[ $name ][ $device ];
				if ( empty( $prop['sides'] ) ) {
					if ( null !== Validator::validate( $prop, $raw ) ) {
						$result[ $name ][ $device ] = $raw;
					}
					continue;
				}
				$sides = array();
				foreach ( is_array( $raw ) ? array_keys( $prop['sides'] ) : array() as $side ) {
					if ( array_key_exists( $side, $raw ) && null !== Validator::validate( $prop, $raw[ $side ] ) ) {
						$sides[ $side ] = $raw[ $side ];
					}
				}
				if ( $sides ) {
					$result[ $name ][ $device ] = $sides;
				}
			}
		}
		return $result;
	}

	/**
	 * Sanitizes one group of property values.
	 *
	 * @param mixed $group    Raw group.
	 * @param bool  $is_state Whether the group belongs to a state.
	 * @param bool  $in_part  Whether the group belongs to a part.
	 */
	private function sanitize_group( $group, bool $is_state, bool $in_part = false ): array {
		if ( ! is_array( $group ) ) {
			return array();
		}
		$result = array();
		foreach ( $this->schema['properties'] as $name => $prop ) {
			if ( ! $this->applies( $group, $name, $prop, $is_state, $in_part ) ) {
				continue;
			}
			foreach ( $this->schema['devices'] as $device ) {
				if ( ! array_key_exists( $device, $group[ $name ] ) ) {
					continue;
				}
				$value = $this->sanitize_value( $prop, $group[ $name ][ $device ] );
				if ( null !== $value ) {
					$result[ $name ][ $device ] = $value;
				}
			}
		}
		return $result;
	}

	/**
	 * Whether a group has device values for a property that it may use.
	 * Parts never use the entrance animation or the ::before overlay: both
	 * belong to the root, which alone gets their classes.
	 *
	 * @param array  $group    Raw group.
	 * @param string $name     Property name.
	 * @param array  $prop     Property definition.
	 * @param bool   $is_state Whether the group belongs to a state.
	 * @param bool   $in_part  Whether the group belongs to a part.
	 */
	private function applies( array $group, string $name, array $prop, bool $is_state, bool $in_part ): bool {
		if ( ! isset( $group[ $name ] ) || ! is_array( $group[ $name ] ) || ( $is_state && empty( $prop['states'] ) ) ) {
			return false;
		}
		return ! $in_part || ( 'entrance' !== ( $prop['type'] ?? '' ) && '::before' !== ( $prop['target'] ?? '' ) );
	}

	/**
	 * Sanitizes a single device value, expanding sides when needed.
	 *
	 * @param array $prop Property definition.
	 * @param mixed $raw  Raw value.
	 * @return string|array|null
	 */
	private function sanitize_value( array $prop, $raw ) {
		if ( empty( $prop['sides'] ) ) {
			return Validator::validate( $prop, $raw );
		}
		if ( ! is_array( $raw ) ) {
			return null;
		}
		$sides = array();
		foreach ( array_keys( $prop['sides'] ) as $side ) {
			if ( ! array_key_exists( $side, $raw ) ) {
				continue;
			}
			$value = Validator::validate( $prop, $raw[ $side ] );
			if ( null !== $value ) {
				$sides[ $side ] = $value;
			}
		}
		return $sides ? $sides : null;
	}
}
