<?php
/**
 * Link of a whole Container.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

defined( 'ABSPATH' ) || exit;

/**
 * Renderer decorator for webora/container: adds a link stretched over the
 * container (the "stretched link" pattern) instead of wrapping the content
 * in <a>, which would nest the links and buttons of the card.
 */
final class ContainerLink {

	const TAGS         = array( 'div', 'section', 'article', 'header', 'footer', 'main', 'aside', 'nav' );
	const REL          = array( 'nofollow', 'noopener', 'noreferrer', 'sponsored', 'ugc', 'external' );
	const LABEL_LENGTH = 150;

	/**
	 * Adds the link before the closing tag of the container.
	 *
	 * @param string $html       Rendered markup.
	 * @param array  $attributes Block attributes.
	 */
	public static function decorate( string $html, array $attributes ): string {
		$raw = isset( $attributes['url'] ) && is_string( $attributes['url'] ) ? trim( $attributes['url'] ) : '';
		$url = '' === $raw ? '' : esc_url_raw( $raw, Renderer::PROTOCOLS );
		if ( '' === $url ) {
			return $html;
		}
		$tag     = isset( $attributes['tagName'] ) && in_array( $attributes['tagName'], self::TAGS, true ) ? $attributes['tagName'] : 'div';
		$closing = '#(</' . $tag . '>\s*)$#D';
		if ( ! preg_match( $closing, $html ) ) {
			return $html;
		}
		$tags = new \WP_HTML_Tag_Processor( $html );
		if ( ! $tags->next_tag() ) {
			return $html;
		}
		$tags->add_class( 'wb-has-link' );
		$html = $tags->get_updated_html();

		$blank = isset( $attributes['linkTarget'] ) && '_blank' === $attributes['linkTarget'];
		$rel   = self::rel( $attributes['rel'] ?? '', $blank );
		$link  = '<a class="wb-container__link" href="' . esc_url( $url ) . '"'
			. ( $blank ? ' target="_blank"' : '' )
			. ( '' !== $rel ? ' rel="' . esc_attr( $rel ) . '"' : '' )
			. '><span class="screen-reader-text">' . esc_html( self::label( $attributes, $html, $url ) ) . '</span></a>';

		return (string) preg_replace_callback(
			$closing,
			static function ( $matches ) use ( $link ) {
				return $link . $matches[1];
			},
			$html,
			1
		);
	}

	/**
	 * Accessible name: the label, the first heading or the address.
	 *
	 * @param array  $attributes Block attributes.
	 * @param string $html       Rendered markup.
	 * @param string $url        Sanitized address.
	 */
	private static function label( array $attributes, string $html, string $url ): string {
		$label = isset( $attributes['linkLabel'] ) && is_string( $attributes['linkLabel'] ) ? sanitize_text_field( $attributes['linkLabel'] ) : '';
		if ( '' === $label && preg_match( '#<h[1-6]\b[^>]*>(.*?)</h[1-6]>#is', $html, $match ) ) {
			$text  = html_entity_decode( wp_strip_all_tags( $match[1] ), ENT_QUOTES, 'UTF-8' );
			$label = trim( (string) preg_replace( '/\s+/u', ' ', $text ) );
		}
		if ( '' === $label ) {
			$label = (string) preg_replace( '#^[a-z][a-z0-9+.-]*:(//)?#i', '', $url );
		}
		return mb_substr( $label, 0, self::LABEL_LENGTH, 'UTF-8' );
	}

	/**
	 * Allowed rel words in their order; a new tab adds noopener noreferrer.
	 *
	 * @param mixed $raw   Raw rel.
	 * @param bool  $blank Whether the link opens in a new tab.
	 */
	private static function rel( $raw, bool $blank ): string {
		$words = is_string( $raw ) ? preg_split( '/\s+/', strtolower( trim( $raw ) ) ) : array();
		if ( $blank ) {
			$words[] = 'noopener';
			$words[] = 'noreferrer';
		}
		return implode( ' ', array_unique( array_intersect( (array) $words, self::REL ) ) );
	}
}
