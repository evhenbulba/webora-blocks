<?php
/**
 * Lightbox triggers for Advanced Image and Advanced Gallery.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

use Webora\Blocks\Core\LightboxAssets;

defined( 'ABSPATH' ) || exit;

/**
 * Renderer decorators that add a lightbox button over unlinked images. The
 * saved markup of the images does not change.
 */
final class Lightbox {

	/**
	 * Advanced Image decorator.
	 *
	 * @param string $html       Rendered markup.
	 * @param array  $attributes Block attributes.
	 */
	public static function image( string $html, array $attributes ): string {
		return empty( $attributes['lightbox'] ) ? $html : self::add_triggers( $html );
	}

	/**
	 * Advanced Gallery decorator: every unlinked image of the gallery.
	 *
	 * @param string $html       Rendered markup with the rendered images.
	 * @param array  $attributes Block attributes.
	 */
	public static function gallery( string $html, array $attributes ): string {
		return empty( $attributes['lightbox'] ) ? $html : self::add_triggers( $html );
	}

	/**
	 * Adds a trigger after the image of each Advanced Image figure that has
	 * no link and no trigger yet; enqueues the lightbox once when one is added.
	 *
	 * @param string $html Markup.
	 */
	public static function add_triggers( string $html ): string {
		$added = false;
		$html  = (string) preg_replace_callback(
			'#<figure\b[^>]*\bclass="[^"]*\bwp-block-webora-image\b[^"]*"[^>]*>.*?</figure>#s',
			static function ( $found ) use ( &$added ) {
				$result = self::trigger( $found[0] );
				$added  = $added || $result !== $found[0];
				return $result;
			},
			$html
		);
		if ( $added ) {
			LightboxAssets::enqueue();
		}
		return $html;
	}

	/**
	 * Adds the trigger to one figure.
	 *
	 * @param string $figure Figure markup.
	 */
	private static function trigger( string $figure ): string {
		if ( false !== strpos( $figure, 'wp-block-webora-image__link' ) || false !== strpos( $figure, 'wb-lightbox__trigger' ) ) {
			return $figure;
		}
		$tags = new \WP_HTML_Tag_Processor( $figure );
		if ( ! $tags->next_tag( 'figure' ) ) {
			return $figure;
		}
		$tags->add_class( 'wb-has-lightbox' );
		if ( ! $tags->next_tag( 'img' ) ) {
			return $figure;
		}
		$src  = (string) $tags->get_attribute( 'src' );
		$alt  = trim( (string) $tags->get_attribute( 'alt' ) );
		$full = preg_match( '/\bwp-image-(\d+)\b/', (string) $tags->get_attribute( 'class' ), $id )
			? wp_get_attachment_image_url( (int) $id[1], 'full' )
			: false;
		$url  = esc_url( $full ? $full : $src );
		if ( '' === $url ) {
			return $figure;
		}
		/* translators: %s: alternative text of the image. */
		$label  = '' === $alt ? __( 'Enlarge image', 'webora-blocks' ) : sprintf( __( 'Enlarge image: %s', 'webora-blocks' ), $alt );
		$button = '<button type="button" class="wb-lightbox__trigger" aria-haspopup="dialog" aria-label="' . esc_attr( $label ) . '" data-wb-full="' . $url . '"></button>';
		return (string) preg_replace_callback(
			'#<img\b[^>]*>#',
			static function ( $img ) use ( $button ) {
				return $img[0] . $button;
			},
			$tags->get_updated_html(),
			1
		);
	}
}
