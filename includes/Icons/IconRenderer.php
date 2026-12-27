<?php
/**
 * Inserts icons into rendered block markup.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Icons;

defined( 'ABSPATH' ) || exit;

/**
 * Renderer decorators for blocks that show a Lucide icon.
 */
final class IconRenderer {

	/**
	 * Icon block: the SVG goes inside the root element.
	 *
	 * @param string $html       Rendered markup.
	 * @param array  $attributes Block attributes.
	 */
	public static function icon_block( string $html, array $attributes ): string {
		$svg = Icons::svg( (string) ( $attributes['icon'] ?? '' ), (string) ( $attributes['label'] ?? '' ) );
		if ( '' === $svg ) {
			return $html;
		}
		return (string) preg_replace_callback(
			'/^(\s*<(?:span|a)\b[^>]*>)/',
			static function ( $matches ) use ( $svg ) {
				return $matches[1] . $svg;
			},
			$html,
			1
		);
	}

	/**
	 * Button: the SVG goes before or after the text inside <a>.
	 *
	 * @param string $html       Rendered markup.
	 * @param array  $attributes Block attributes.
	 */
	public static function button( string $html, array $attributes ): string {
		$svg = Icons::svg( (string) ( $attributes['icon'] ?? '' ) );
		if ( '' === $svg ) {
			return $html;
		}
		$before = 'before' === ( $attributes['iconPosition'] ?? 'after' );
		return (string) preg_replace_callback(
			$before ? '/^(\s*<a\b[^>]*>)/' : '/(<\/a>\s*)$/',
			static function ( $matches ) use ( $svg, $before ) {
				return $before ? $matches[1] . $svg : $svg . $matches[1];
			},
			$html,
			1
		);
	}
}
