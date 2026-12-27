<?php
/**
 * CSS compiler for normalized wbStyle values.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

defined( 'ABSPATH' ) || exit;

/**
 * Compiles sanitized values into CSS rules. Mirrored by src/style-engine/compile.js.
 */
final class Compiler {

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
	 * Compiles normalized values into rules for a selector: the root first,
	 * then each part in declaration order with its own selector and states.
	 *
	 * @param array  $normalized Output of Sanitizer::sanitize().
	 * @param string $selector   Base selector.
	 * @param array  $parts      Parts of the block, from Parts::normalize().
	 * @return array[] Rules with selector, declarations and optional rules_group.
	 */
	public function compile( array $normalized, string $selector, array $parts = array() ): array {
		$rules  = array();
		$states = array();
		foreach ( $this->schema['states'] as $state => $pseudo ) {
			$states[ $state ] = $selector . $pseudo;
		}
		$this->compile_group( $rules, $normalized, $selector, $states );
		foreach ( $parts as $name => $part ) {
			if ( empty( $normalized['parts'][ $name ] ) ) {
				continue;
			}
			$part_states = array();
			foreach ( $part['states'] as $state => $part_selector ) {
				$part_states[ $state ] = $selector . $part_selector;
			}
			$this->compile_group( $rules, $normalized['parts'][ $name ], $selector . $part['selector'], $part_states );
		}
		return $rules;
	}

	/**
	 * Appends the rules of the root or of one part, device by device.
	 *
	 * @param array[] $rules    Rules, by reference.
	 * @param array   $group    Normalized values and states.
	 * @param string  $selector Selector of the values.
	 * @param array   $states   Selectors keyed by state.
	 */
	private function compile_group( array &$rules, array $group, string $selector, array $states ): void {
		$values = $group['values'] ?? array();
		foreach ( $this->schema['devices'] as $device ) {
			$media = isset( $this->schema['breakpoints'][ $device ] )
				? sprintf( '@media (max-width: %dpx)', $this->schema['breakpoints'][ $device ] )
				: '';
			$this->add_rules( $rules, $this->declarations( $values, $device, $values ), $selector, $media );
			foreach ( $states as $state => $state_selector ) {
				$this->add_rules( $rules, $this->declarations( $group['states'][ $state ] ?? array(), $device, $values ), $state_selector, $media );
			}
		}
	}

	/**
	 * Serializes rules to compact CSS.
	 *
	 * @param array[] $rules Rules from compile().
	 */
	public static function to_css( array $rules ): string {
		$css = '';
		foreach ( $rules as $rule ) {
			$block = $rule['selector'] . '{';
			foreach ( $rule['declarations'] as $property => $value ) {
				$block .= $property . ':' . $value . ';';
			}
			$block .= '}';
			$css   .= isset( $rule['rules_group'] ) ? $rule['rules_group'] . '{' . $block . '}' : $block;
		}
		return $css;
	}

	/**
	 * Collects declarations for one device, grouped by selector target.
	 *
	 * @param array  $group  Property values (base values or one state).
	 * @param string $device Device name.
	 * @param array  $base   Base values used to evaluate `when` conditions.
	 * @return array<string, array<string, string>>
	 */
	private function declarations( array $group, string $device, array $base ): array {
		$by_target = array();
		foreach ( $this->schema['properties'] as $name => $prop ) {
			if ( ! isset( $group[ $name ][ $device ] ) || ! $this->is_active( $prop, $device, $base ) ) {
				continue;
			}
			$target = $prop['target'] ?? '';
			if ( '' !== $target && ! in_array( $target, $this->schema['targets'] ?? array(), true ) ) {
				continue;
			}
			foreach ( $this->expand( $prop, $group[ $name ][ $device ] ) as $property => $value ) {
				$by_target[ $target ][ $property ] = isset( $by_target[ $target ][ $property ] )
					? $by_target[ $target ][ $property ] . ', ' . $value
					: $value;
			}
		}
		return $by_target;
	}

	/**
	 * Expands a value into CSS property/value pairs: sides, a set of
	 * declarations from the type, or one declaration.
	 *
	 * @param array        $prop  Property definition.
	 * @param string|array $value Sanitized value.
	 */
	private function expand( array $prop, $value ): array {
		if ( empty( $prop['sides'] ) ) {
			// Types such as entrance validate to a set of declarations.
			return is_array( $value ) ? $value : array( $prop['css'] => $value );
		}
		$declarations = array();
		foreach ( $prop['sides'] as $side => $property ) {
			if ( ! isset( $value[ $side ] ) ) {
				continue;
			}
			if ( is_array( $value[ $side ] ) ) {
				foreach ( $value[ $side ] as $part => $part_value ) {
					$declarations[ $property . '-' . $part ] = $part_value;
				}
			} else {
				$declarations[ $property ] = $value[ $side ];
			}
		}
		return $declarations;
	}

	/**
	 * Checks the property's `when` condition for a device.
	 *
	 * @param array  $prop   Property definition.
	 * @param string $device Device name.
	 * @param array  $base   Base values.
	 */
	private function is_active( array $prop, string $device, array $base ): bool {
		if ( empty( $prop['when'] ) ) {
			return true;
		}
		foreach ( $prop['when'] as $dependency => $allowed ) {
			if ( ! in_array( $this->effective( $base, $dependency, $device ), $allowed, true ) ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Returns the value a device inherits for a property.
	 *
	 * @param array  $values Base values.
	 * @param string $name   Property name.
	 * @param string $device Device name.
	 * @return mixed
	 */
	private function effective( array $values, string $name, string $device ) {
		$result = null;
		foreach ( $this->schema['devices'] as $candidate ) {
			if ( isset( $values[ $name ][ $candidate ] ) ) {
				$result = $values[ $name ][ $candidate ];
			}
			if ( $candidate === $device ) {
				break;
			}
		}
		return $result;
	}

	/**
	 * Appends one rule per selector target.
	 *
	 * @param array[] $rules     Rules, by reference.
	 * @param array   $by_target Declarations grouped by target.
	 * @param string  $selector  Selector including state pseudo-class.
	 * @param string  $group     Media query or empty string.
	 */
	private function add_rules( array &$rules, array $by_target, string $selector, string $group ): void {
		foreach ( $by_target as $target => $declarations ) {
			$rule = array(
				'selector'     => $selector . $target,
				'declarations' => $declarations,
			);
			if ( '' !== $group ) {
				$rule['rules_group'] = $group;
			}
			$rules[] = $rule;
		}
	}
}
