<?php
/**
 * Media queries in the CSS of blocks.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

use Webora\Blocks\DesignSystem\Breakpoints;

defined( 'ABSPATH' ) || exit;

/**
 * CSS of blocks that depends on the breakpoints. A media query cannot use
 * custom properties, so it is built here and attached to the block's
 * stylesheet, which loads only with the block, on the site and in the editor.
 */
final class BlockCss {

	/**
	 * Tabs that turn into an accordion: the headers replace the tab list.
	 * Two classes: the list part compiles to .wb-<hash> > .wb-tabs__list and
	 * its default display must not bring the list back.
	 */
	public static function tabs(): string {
		$css = '';
		// Tablet first: on phones both apply and the later one wins.
		foreach ( array( 'tablet', 'mobile' ) as $device ) {
			$root = '.wp-block-webora-tabs.wb-tabs--accordion-' . $device;
			$css .= Breakpoints::media( $device ) . '{' . $root . '>.wb-tabs__list{display:none}' . $root . '>.wb-tabs__toggle{display:flex}}';
		}
		return $css;
	}

	/**
	 * From tablets up, side arrows sit in a gutter beside the track, centered
	 * vertically; on phones they join the row below the track.
	 */
	public static function slider(): string {
		$root = '.wb-slider--arrows-sides';
		return sprintf( '@media (min-width: %dpx){', Breakpoints::get()['mobile'] + 1 )
			. ':where(' . $root . '){padding-inline:56px}'
			. $root . '>.wb-slider__controls>.wb-slider__arrow{position:absolute;top:calc(50% - 36px)}'
			. $root . '>.wb-slider__controls>.wb-slider__arrow--prev{inset-inline-start:0}'
			. $root . '>.wb-slider__controls>.wb-slider__arrow--next{inset-inline-end:0}'
			. '}';
	}

	/**
	 * Attaches the CSS to the stylesheets of the blocks (init, after the
	 * blocks are registered).
	 */
	public static function register(): void {
		wp_add_inline_style( generate_block_asset_handle( 'webora/tabs', 'style' ), self::tabs() );
		wp_add_inline_style( generate_block_asset_handle( 'webora/slider', 'style' ), self::slider() );
	}
}
