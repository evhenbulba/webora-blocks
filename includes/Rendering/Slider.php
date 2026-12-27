<?php
/**
 * Slider markup at render time.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

use Webora\Blocks\Icons\Icons;

defined( 'ABSPATH' ) || exit;

/**
 * Renderer decorator of the slider block: adds the WAI-ARIA carousel roles,
 * slide labels and the controls (arrows, dots container, pause button) with
 * translated labels. The view script builds the dots and does the scrolling.
 */
final class Slider {

	/**
	 * Sliders rendered in this request.
	 *
	 * @var int
	 */
	private static $count = 0;

	/**
	 * Slider decorator.
	 *
	 * @param string $html       Rendered markup.
	 * @param array  $attributes Block attributes.
	 */
	public static function render( string $html, array $attributes ): string {
		// Slides come from the markup: a Loop Builder renders posts as slides.
		$count = self::count_slides( $html );
		if ( ! $count ) {
			return $html;
		}
		++self::$count;
		$anchor   = isset( $attributes['anchor'] ) ? sanitize_title( (string) $attributes['anchor'] ) : '';
		$track_id = ( '' !== $anchor ? $anchor : 'wb-slider-' . self::$count ) . '-track';
		$arrows   = in_array( $attributes['arrows'] ?? 'sides', array( 'sides', 'below', 'none' ), true ) ? ( $attributes['arrows'] ?? 'sides' ) : 'sides';
		$controls = $count > 1;
		$autoplay = $controls && ! empty( $attributes['autoplay'] );
		$label    = trim( (string) ( $attributes['label'] ?? '' ) );

		// The track is the root's direct child div, slides are its direct
		// child divs; deeper divs, nested sliders included, are skipped by
		// counting div depth (the root is depth 0).
		$tags     = new \WP_HTML_Tag_Processor( $html );
		$depth    = -1;
		$in_track = false;
		$slide    = 0;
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
			if ( 0 === $depth ) {
				$tags->set_attribute( 'role', 'region' );
				$tags->set_attribute( 'aria-roledescription', __( 'carousel', 'webora-blocks' ) );
				$tags->set_attribute( 'aria-label', '' !== $label ? $label : __( 'Carousel', 'webora-blocks' ) );
				if ( 'none' !== $arrows ) {
					$tags->add_class( 'wb-slider--arrows-' . $arrows );
				}
				if ( $controls && ! empty( $attributes['loop'] ?? true ) ) {
					$tags->set_attribute( 'data-wb-loop', true );
				}
				if ( $autoplay ) {
					$tags->set_attribute( 'data-wb-autoplay', (string) self::interval( $attributes['interval'] ?? 5000 ) );
				}
			} elseif ( 1 === $depth ) {
				$in_track = $tags->has_class( 'wb-slider__track' );
				if ( $in_track ) {
					$tags->set_attribute( 'id', $track_id );
					$tags->set_attribute( 'tabindex', '0' );
					$tags->set_attribute( 'aria-live', $autoplay ? 'off' : 'polite' );
				}
			} elseif ( 2 === $depth && $in_track && $tags->has_class( 'wp-block-webora-slide' ) && $slide < $count ) {
				++$slide;
				$tags->set_attribute( 'role', 'group' );
				$tags->set_attribute( 'aria-roledescription', __( 'slide', 'webora-blocks' ) );
				/* translators: 1: number of the slide, 2: number of slides. */
				$tags->set_attribute( 'aria-label', sprintf( __( '%1$d of %2$d', 'webora-blocks' ), $slide, $count ) );
			}
		}
		$html = $tags->get_updated_html();
		if ( ! $controls ) {
			return $html;
		}

		$markup = '<div class="wb-slider__controls">';
		if ( 'none' !== $arrows ) {
			foreach (
				array(
					'prev' => array( 'chevron-left', __( 'Previous slide', 'webora-blocks' ) ),
					'next' => array( 'chevron-right', __( 'Next slide', 'webora-blocks' ) ),
				) as $direction => list( $icon, $text )
			) {
				$markup .= sprintf(
					'<button type="button" class="wb-slider__arrow wb-slider__arrow--%1$s" aria-controls="%2$s" aria-label="%3$s">%4$s</button>',
					$direction,
					esc_attr( $track_id ),
					esc_attr( $text ),
					Icons::svg( $icon )
				);
			}
		}
		if ( ! empty( $attributes['dots'] ?? true ) ) {
			/* translators: %d: number of the slide. Keep %d as is. */
			$markup .= '<div class="wb-slider__dots" data-wb-label="' . esc_attr( __( 'Go to slide %d', 'webora-blocks' ) ) . '"></div>';
		}
		if ( $autoplay ) {
			$markup .= sprintf(
				'<button type="button" class="wb-slider__pause" aria-controls="%1$s" aria-label="%2$s" data-wb-play-label="%3$s"><span class="wb-slider__icon wb-slider__icon--pause">%4$s</span><span class="wb-slider__icon wb-slider__icon--play">%5$s</span></button>',
				esc_attr( $track_id ),
				esc_attr( __( 'Pause', 'webora-blocks' ) ),
				esc_attr( __( 'Play', 'webora-blocks' ) ),
				Icons::svg( 'pause' ),
				Icons::svg( 'play' )
			);
		}
		$markup .= '</div>';

		$end = strrpos( $html, '</div>' );
		return false === $end ? $html : substr_replace( $html, $markup, $end, 0 );
	}

	/**
	 * Number of slides: direct child divs of the track with the slide class.
	 *
	 * @param string $html Rendered markup of the slider.
	 */
	private static function count_slides( string $html ): int {
		$tags     = new \WP_HTML_Tag_Processor( $html );
		$depth    = -1;
		$in_track = false;
		$count    = 0;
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
			if ( 1 === $depth ) {
				$in_track = $tags->has_class( 'wb-slider__track' );
			} elseif ( 2 === $depth && $in_track && $tags->has_class( 'wp-block-webora-slide' ) ) {
				++$count;
			}
		}
		return $count;
	}

	/**
	 * Autoplay interval in milliseconds, kept within 2-15 seconds.
	 *
	 * @param mixed $interval Raw attribute.
	 */
	private static function interval( $interval ): int {
		return max( 2000, min( 15000, is_numeric( $interval ) ? (int) $interval : 5000 ) );
	}

	/**
	 * Clears the request counter (tests).
	 */
	public static function reset(): void {
		self::$count = 0;
	}
}
