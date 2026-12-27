<?php
/**
 * Shared render callback for Webora blocks.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

use Webora\Blocks\Core\EntranceAssets;
use Webora\Blocks\StyleEngine\Parts;
use Webora\Blocks\StyleEngine\Stylesheet;
use Webora\Blocks\StylePresets\Presets;

defined( 'ABSPATH' ) || exit;

/**
 * Adds the hashed style class (the block's values over its style preset) to a
 * static block's saved markup, keeps the block's own links on allowed
 * protocols and applies per-block decorators.
 */
final class Renderer {

	const PROTOCOLS = array( 'http', 'https', 'mailto', 'tel' );

	/**
	 * Stylesheet.
	 *
	 * @var Stylesheet
	 */
	private $stylesheet;

	/**
	 * Markup decorators keyed by block name.
	 *
	 * @var array<string, callable>
	 */
	private $decorators = array();

	/**
	 * Constructor.
	 *
	 * @param Stylesheet $stylesheet Stylesheet.
	 */
	public function __construct( Stylesheet $stylesheet ) {
		$this->stylesheet = $stylesheet;
	}

	/**
	 * Registers a function that changes a block's rendered markup.
	 *
	 * @param string   $block_name Block name.
	 * @param callable $decorator  Receives ( string $html, array $attributes, ?\WP_Block $block ), returns HTML.
	 */
	public function add_decorator( string $block_name, callable $decorator ): void {
		$this->decorators[ $block_name ] = $decorator;
	}

	/**
	 * Render callback.
	 *
	 * @param array          $attributes Block attributes.
	 * @param string         $content    Saved block markup.
	 * @param string         $block_name Block name.
	 * @param \WP_Block|null $block      Block instance (context of the post).
	 */
	public function render( array $attributes, string $content, string $block_name = '', ?\WP_Block $block = null ): string {
		$resolved = Dynamic::apply( $block_name, $attributes, $content, $block );
		if ( null === $resolved ) {
			return '';
		}
		list( $attributes, $content ) = $resolved;

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}

		$this->stylesheet->add_base();

		$style  = isset( $attributes['wbStyle'] ) && is_array( $attributes['wbStyle'] ) ? $attributes['wbStyle'] : array();
		$preset = Presets::style_for( $block_name, $attributes['wbPreset'] ?? null );
		if ( null !== $preset ) {
			// Merged before hashing: the block's values win regardless of CSS order.
			$style = $this->stylesheet->merge( $preset, $style );
		}
		$result = $this->stylesheet->process( $style, Parts::for_block( $block_name ) );
		if ( null !== $result ) {
			$tags->add_class( $result['class'] );
			if ( $result['has_overlay'] ) {
				$tags->add_class( 'wb-has-overlay' );
			}
			if ( $result['has_entrance'] ) {
				$tags->add_class( 'wb-has-entrance' );
				EntranceAssets::enqueue();
			}
		}
		$this->sanitize_href( $tags );

		while ( $tags->next_tag( 'a' ) ) {
			if ( $this->is_own_link( $tags ) ) {
				$this->sanitize_href( $tags );
			}
		}

		$html = $tags->get_updated_html();
		if ( isset( $this->decorators[ $block_name ] ) ) {
			$html = (string) call_user_func( $this->decorators[ $block_name ], $html, $attributes, $block );
		}
		return $html;
	}

	/**
	 * Whether the current tag is a link element of a Webora block.
	 *
	 * @param \WP_HTML_Tag_Processor $tags Processor positioned on an <a>.
	 */
	private function is_own_link( \WP_HTML_Tag_Processor $tags ): bool {
		foreach ( $tags->class_list() as $class_name ) {
			if ( preg_match( '/^wp-block-webora-[a-z0-9-]+__link$/D', $class_name ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Keeps href on an allowed protocol or removes it.
	 *
	 * @param \WP_HTML_Tag_Processor $tags Processor positioned on a tag.
	 */
	private function sanitize_href( \WP_HTML_Tag_Processor $tags ): void {
		$href = $tags->get_attribute( 'href' );
		if ( ! is_string( $href ) ) {
			return;
		}
		// esc_url_raw, not esc_url: set_attribute() escapes for HTML itself.
		$clean = esc_url_raw( $href, self::PROTOCOLS );
		if ( '' === $clean ) {
			$tags->remove_attribute( 'href' );
		} else {
			$tags->set_attribute( 'href', $clean );
		}
	}
}
