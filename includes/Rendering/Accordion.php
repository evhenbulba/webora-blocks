<?php
/**
 * Accordion markup at render time.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

use Webora\Blocks\Icons\Icons;

defined( 'ABSPATH' ) || exit;

/**
 * Renderer decorators of the accordion: the group name of single mode, one
 * open item, the icon and FAQ questions. None of it is in saved markup:
 * kses drops `name` on details for authors without unfiltered_html, and the
 * icon follows the accordion settings.
 */
final class Accordion {

	const ICONS = array(
		'chevron' => 'chevron-down',
		'plus'    => 'plus',
	);

	/**
	 * Accordions rendered in this request.
	 *
	 * @var int
	 */
	private static $count = 0;

	/**
	 * Accordion decorator: in single mode its own items share a name and only
	 * the first open item stays open. Items of nested accordions are skipped.
	 *
	 * @param string $html       Rendered markup.
	 * @param array  $attributes Block attributes.
	 */
	public static function accordion( string $html, array $attributes ): string {
		if ( isset( $attributes['single'] ) && ! $attributes['single'] ) {
			return $html;
		}
		++self::$count;
		$anchor = isset( $attributes['anchor'] ) ? sanitize_title( (string) $attributes['anchor'] ) : '';
		$name   = 'wb-accordion-' . ( '' !== $anchor ? $anchor : self::$count );
		$tags   = new \WP_HTML_Tag_Processor( $html );
		$depth  = 0;
		$open   = false;
		while ( $tags->next_tag(
			array(
				'tag_name'    => 'details',
				'tag_closers' => 'visit',
			)
		) ) {
			if ( $tags->is_tag_closer() ) {
				--$depth;
				continue;
			}
			if ( 0 === $depth++ ) {
				$tags->set_attribute( 'name', $name );
				if ( null !== $tags->get_attribute( 'open' ) ) {
					if ( $open ) {
						$tags->remove_attribute( 'open' );
					}
					$open = true;
				}
			}
		}
		return $tags->get_updated_html();
	}

	/**
	 * Accordion item decorator: the icon in the summary and, with FAQ schema,
	 * the question and answer.
	 *
	 * @param string         $html       Rendered markup.
	 * @param array          $attributes Block attributes.
	 * @param \WP_Block|null $block      Block instance with the accordion context.
	 */
	public static function item( string $html, array $attributes, ?\WP_Block $block = null ): string {
		$context = $block ? $block->context : array();
		if ( ! empty( $context['webora/accordionFaq'] ) ) {
			self::collect( $html, (string) ( $attributes['title'] ?? '' ) );
		}
		$icon = (string) ( $context['webora/accordionIcon'] ?? 'chevron' );
		$svg  = isset( self::ICONS[ $icon ] ) ? Icons::svg( self::ICONS[ $icon ] ) : '';
		if ( '' === $svg ) {
			return $html;
		}
		$markup = '<span class="wb-accordion__icon wb-accordion__icon--' . $icon . '" aria-hidden="true">' . $svg . '</span>';
		if ( 'start' === ( $context['webora/accordionIconPosition'] ?? 'end' ) ) {
			return (string) preg_replace( '/(<summary\b[^>]*>)/', '$1' . str_replace( array( '\\', '$' ), array( '\\\\', '\$' ), $markup ), $html, 1 );
		}
		$end = strpos( $html, '</summary>' );
		return false === $end ? $html : substr_replace( $html, $markup, $end, 0 );
	}

	/**
	 * Clears the request counter (tests).
	 */
	public static function reset(): void {
		self::$count = 0;
	}

	/**
	 * Passes the item's question and answer to FaqSchema. The answer is the
	 * markup after the summary; the question falls back to the title in the
	 * markup.
	 *
	 * @param string $html  Item markup.
	 * @param string $title Title attribute.
	 */
	private static function collect( string $html, string $title ): void {
		$start = strpos( $html, '</summary>' );
		$end   = strrpos( $html, '</details>' );
		if ( false === $start || false === $end || $end < $start ) {
			return;
		}
		if ( '' === $title && preg_match( '#<span class="wp-block-webora-accordion-item__title">(.*?)</span>#s', $html, $matches ) ) {
			$title = $matches[1];
		}
		$start += strlen( '</summary>' );
		FaqSchema::add( $title, substr( $html, $start, $end - $start ) );
	}
}
