<?php
/**
 * Tabs markup at render time.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\Icons\Icons;

defined( 'ABSPATH' ) || exit;

/**
 * Renderer decorator of the tabs block: builds the tab list from the titles
 * of its panels and renders the first tab selected, so nothing jumps before
 * the view script loads. With an accordion on small screens it also adds a
 * header button before each panel; CSS shows them instead of the tab list.
 */
final class Tabs {

	/**
	 * Tabs blocks rendered in this request.
	 *
	 * @var int
	 */
	private static $count = 0;

	/**
	 * Tabs decorator.
	 *
	 * @param string         $html       Rendered markup.
	 * @param array          $attributes Block attributes.
	 * @param \WP_Block|null $block      Block instance with its inner blocks.
	 */
	public static function render( string $html, array $attributes, ?\WP_Block $block = null ): string {
		$titles = array();
		foreach ( $block ? $block->inner_blocks : array() as $inner ) {
			if ( 'webora/tab' === $inner->name ) {
				$titles[] = (string) ( $inner->attributes['title'] ?? '' );
			}
		}
		if ( ! $titles ) {
			return '';
		}
		++self::$count;
		$anchor = isset( $attributes['anchor'] ) ? sanitize_title( (string) $attributes['anchor'] ) : '';
		$prefix = '' !== $anchor ? $anchor : 'wb-tabs-' . self::$count;
		$mode   = in_array( $attributes['accordionOn'] ?? 'none', array( 'mobile', 'tablet' ), true ) ? $attributes['accordionOn'] : '';

		// Panels are the root's direct child divs; deeper divs, nested tabs
		// included, are skipped by counting div depth (the root is depth 0).
		$tags   = new \WP_HTML_Tag_Processor( $html );
		$depth  = -1;
		$panels = 0;
		while ( $tags->next_tag(
			array(
				'tag_name'    => 'div',
				'tag_closers' => 'visit',
			)
		) ) {
			if ( $tags->is_tag_closer() ) {
				--$depth;
				continue;
			}
			++$depth;
			if ( 0 === $depth && '' !== $mode ) {
				$tags->add_class( 'wb-tabs--accordion-' . $mode );
				// The script follows the same query as the CSS (BlockCss::tabs()).
				$tags->set_attribute( 'data-wb-media', substr( Breakpoints::media( $mode ), strlen( '@media ' ) ) );
			}
			if ( 1 === $depth && $tags->has_class( 'wp-block-webora-tab' ) && $panels < count( $titles ) ) {
				++$panels;
				$tags->set_attribute( 'id', $prefix . '-panel-' . $panels );
				$tags->set_attribute( 'role', 'tabpanel' );
				$tags->set_attribute( 'aria-labelledby', $prefix . '-tab-' . $panels );
				$tags->set_attribute( 'tabindex', '0' );
				if ( $panels > 1 ) {
					// Page search still finds text in hidden panels.
					$tags->set_attribute( 'hidden', 'until-found' );
				}
			}
		}
		$html = $tags->get_updated_html();

		$labels = array();
		for ( $index = 1; $index <= $panels; $index++ ) {
			$title = trim( $titles[ $index - 1 ] );
			/* translators: %d: number of the tab. */
			$labels[ $index ] = '' !== $title ? $title : sprintf( __( 'Tab %d', 'webora-blocks' ), $index );
		}
		if ( '' !== $mode ) {
			$html = self::add_toggles( $html, $prefix, $labels );
		}

		$list = '<div class="wb-tabs__list" role="tablist">';
		foreach ( $labels as $index => $label ) {
			$list .= sprintf(
				'<button type="button" role="tab" class="wb-tabs__tab" id="%1$s-tab-%2$d" aria-controls="%1$s-panel-%2$d" aria-selected="%3$s"%4$s>%5$s</button>',
				esc_attr( $prefix ),
				$index,
				1 === $index ? 'true' : 'false',
				1 === $index ? '' : ' tabindex="-1"',
				esc_html( $label )
			);
		}
		$list .= '</div>';
		return (string) preg_replace( '/^(\s*<div\b[^>]*>)/', '$1' . str_replace( array( '\\', '$' ), array( '\\\\', '\$' ), $list ), $html, 1 );
	}

	/**
	 * Inserts an accordion header before each panel, found by its id.
	 *
	 * @param string $html   Markup with panel ids.
	 * @param string $prefix Id prefix.
	 * @param array  $labels Tab labels keyed by number, from 1.
	 */
	private static function add_toggles( string $html, string $prefix, array $labels ): string {
		$icon = Icons::svg( 'chevron-down' );
		// From the last panel, so earlier offsets stay valid.
		foreach ( array_reverse( $labels, true ) as $index => $label ) {
			if ( ! preg_match( '#<div\b[^>]*\bid="' . preg_quote( $prefix . '-panel-' . $index, '#' ) . '"#', $html, $match, PREG_OFFSET_CAPTURE ) ) {
				continue;
			}
			$toggle = sprintf(
				'<button type="button" class="wb-tabs__toggle" id="%1$s-toggle-%2$d" aria-controls="%1$s-panel-%2$d" aria-expanded="%3$s"><span>%4$s</span>%5$s</button>',
				esc_attr( $prefix ),
				$index,
				1 === $index ? 'true' : 'false',
				esc_html( $label ),
				$icon
			);
			$html   = substr_replace( $html, $toggle, $match[0][1], 0 );
		}
		return $html;
	}

	/**
	 * Clears the request counter (tests).
	 */
	public static function reset(): void {
		self::$count = 0;
	}
}
