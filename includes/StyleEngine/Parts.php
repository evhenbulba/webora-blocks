<?php
/**
 * Declarations of block parts.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

defined( 'ABSPATH' ) || exit;

/**
 * Reads and checks the parts a block declares in block.json
 * (supports.webora.parts): inner elements styled by wbStyle.parts.<name>.
 * Selectors are appended to the block's hashed class, so they must stay one
 * selector without a list, a block or escapes.
 */
final class Parts {

	const NAME     = '/^[a-z][a-z0-9-]*$/D';
	const SELECTOR = '/^[ a-z0-9_>.:()\[\]="-]+$/D';

	/**
	 * Normalized parts keyed by block name.
	 *
	 * @var array<string, array>
	 */
	private static $cache = array();

	/**
	 * Keeps valid parts: a name, a selector and states with selectors.
	 *
	 * @param mixed $parts Raw declarations.
	 * @return array<string, array{selector: string, states: array<string, string>}>
	 */
	public static function normalize( $parts ): array {
		$result = array();
		foreach ( is_array( $parts ) ? $parts : array() as $name => $part ) {
			if ( ! is_string( $name ) || ! preg_match( self::NAME, $name ) || ! is_array( $part ) || ! self::is_selector( $part['selector'] ?? null ) ) {
				continue;
			}
			$states = array();
			foreach ( isset( $part['states'] ) && is_array( $part['states'] ) ? $part['states'] : array() as $state => $selector ) {
				if ( is_string( $state ) && preg_match( self::NAME, $state ) && self::is_selector( $selector ) ) {
					$states[ $state ] = $selector;
				}
			}
			$result[ $name ] = array(
				'selector' => $part['selector'],
				'states'   => $states,
			);
		}
		return $result;
	}

	/**
	 * Parts of a registered block type.
	 *
	 * @param string $block_name Block name.
	 */
	public static function for_block( string $block_name ): array {
		if ( ! isset( self::$cache[ $block_name ] ) ) {
			$type                       = \WP_Block_Type_Registry::get_instance()->get_registered( $block_name );
			self::$cache[ $block_name ] = $type ? self::normalize( $type->supports['webora']['parts'] ?? null ) : array();
		}
		return self::$cache[ $block_name ];
	}

	/**
	 * Clears the cache (block types registered later, tests).
	 */
	public static function reset(): void {
		self::$cache = array();
	}

	/**
	 * Whether a value is a safe part selector.
	 *
	 * @param mixed $selector Selector.
	 */
	private static function is_selector( $selector ): bool {
		return is_string( $selector ) && '' !== trim( $selector ) && 1 === preg_match( self::SELECTOR, $selector );
	}
}
