<?php
/**
 * Value validators for the Webora Style Engine.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

defined( 'ABSPATH' ) || exit;

/**
 * Validates one raw value against a schema property definition and returns a
 * CSS-ready value, or null when the value must not reach the stylesheet.
 *
 * Every rule here is mirrored in src/style-engine/validators.js and both are
 * checked against tests/fixtures/style.
 */
final class Validator {

	const UNITS            = 'px|em|rem|%|vw|vh|svh|dvh';
	const FORBIDDEN        = '/[;{}<>\\\\]|\/\*|javascript:|expression\(|url\(/i';
	const BORDER           = array( 'none', 'solid', 'dashed', 'dotted', 'double' );
	const FILTERS          = array(
		'blur'       => array( 0, 50, 'px' ),
		'brightness' => array( 0, 200, '%' ),
		'contrast'   => array( 0, 200, '%' ),
		'grayscale'  => array( 0, 100, '%' ),
		'saturate'   => array( 0, 200, '%' ),
	);
	const TRANSITIONS      = array( 'color', 'background-color', 'border-color', 'box-shadow', 'transform', 'filter', 'opacity' );
	const ENTRANCE_EFFECTS = array( 'none', 'fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom-in', 'zoom-out' );
	const ENTRANCE_EASINGS = array( 'ease', 'ease-out', 'ease-in-out', 'linear' );

	/**
	 * Validates a value according to the property type.
	 *
	 * @param array $prop  Property definition.
	 * @param mixed $value Raw value.
	 * @return string|array|null
	 */
	public static function validate( array $prop, $value ) {
		switch ( $prop['type'] ) {
			case 'length':
				return self::length( $value, $prop );
			case 'color':
				return self::color( $value );
			case 'enum':
				return self::enum( $value, $prop['values'] );
			case 'number':
				return self::number( $value, $prop );
			case 'span':
				return self::span( $value );
			case 'gridTracks':
				return self::grid_tracks( $value );
			case 'gradient':
				return self::gradient( $value );
			case 'image':
				return self::image( $value );
			case 'border':
				return self::border( $value );
			case 'entrance':
				return self::entrance( $value );
			case 'transform':
				return self::transform( $value );
			case 'filter':
				return self::filter( $value );
			case 'transition':
				return self::transition( $value );
			case 'ratio':
				return self::ratio( $value );
			case 'preset':
				return self::preset( $value, array( $prop['preset'] ) );
		}
		return null;
	}

	/**
	 * Converts scalars to a trimmed string and rejects dangerous input.
	 *
	 * @param mixed $value Raw value.
	 * @param int   $max   Maximum length.
	 */
	private static function clean( $value, int $max = 200 ): ?string {
		if ( is_int( $value ) || is_float( $value ) ) {
			$value = (string) $value;
		}
		if ( ! is_string( $value ) ) {
			return null;
		}
		$value = trim( $value );
		if ( '' === $value || strlen( $value ) > $max || preg_match( self::FORBIDDEN, $value ) ) {
			return null;
		}
		return $value;
	}

	/**
	 * Resolves a `var:preset|type|slug` reference.
	 *
	 * @param mixed $value Raw value.
	 * @param array $types Allowed preset types.
	 */
	public static function preset( $value, array $types ): ?string {
		$value = self::clean( $value );
		if ( null === $value || ! preg_match( '/^var:preset\|([a-z0-9-]+)\|([a-z0-9-]+)$/', $value, $matches ) ) {
			return null;
		}
		if ( ! in_array( $matches[1], $types, true ) ) {
			return null;
		}
		return 'var(--wp--preset--' . $matches[1] . '--' . $matches[2] . ')';
	}

	/**
	 * Validates a CSS length.
	 *
	 * @param mixed $value Raw value.
	 * @param array $prop  Property definition (keywords, tokens, negative).
	 */
	public static function length( $value, array $prop = array() ): ?string {
		$value = self::clean( $value );
		if ( null === $value ) {
			return null;
		}
		if ( ! empty( $prop['tokens'] ) && 0 === strpos( $value, 'var:' ) ) {
			return self::preset( $value, $prop['tokens'] );
		}
		$lower = strtolower( $value );
		if ( in_array( $lower, $prop['keywords'] ?? array(), true ) ) {
			return $lower;
		}
		if ( '0' === $lower ) {
			return '0';
		}
		if ( ! preg_match( '/^(-?)(\d*\.?\d+)(' . self::UNITS . ')$/', $lower, $matches ) ) {
			return null;
		}
		if ( '-' === $matches[1] && empty( $prop['negative'] ) ) {
			return null;
		}
		if ( (float) $matches[2] > 10000 ) {
			return null;
		}
		return $lower;
	}

	/**
	 * Validates a CSS color.
	 *
	 * @param mixed $value        Raw value.
	 * @param bool  $allow_tokens Whether color presets are accepted.
	 */
	public static function color( $value, bool $allow_tokens = true ): ?string {
		$value = self::clean( $value );
		if ( null === $value ) {
			return null;
		}
		if ( $allow_tokens && 0 === strpos( $value, 'var:' ) ) {
			return self::preset( $value, array( 'color' ) );
		}
		$lower = strtolower( $value );
		if ( in_array( $lower, array( 'transparent', 'currentcolor' ), true ) ) {
			return $lower;
		}
		if ( preg_match( '/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/', $lower ) ) {
			return $lower;
		}
		if ( preg_match( '/^(rgba?|hsla?)\((?:[\d.%\s,\/+-]|deg)+\)$/', $lower ) ) {
			return $lower;
		}
		return null;
	}

	/**
	 * Accepts only listed values.
	 *
	 * @param mixed $value   Raw value.
	 * @param array $allowed Allowed values.
	 */
	public static function enum( $value, array $allowed ): ?string {
		return is_string( $value ) && in_array( $value, $allowed, true ) ? $value : null;
	}

	/**
	 * Validates a number within the property range.
	 *
	 * @param mixed $value Raw value.
	 * @param array $prop  Property definition (min, max, integer).
	 */
	public static function number( $value, array $prop ): ?string {
		if ( is_string( $value ) && preg_match( '/^-?\d*\.?\d+$/', trim( $value ) ) ) {
			$value = (float) trim( $value );
		}
		if ( ( ! is_int( $value ) && ! is_float( $value ) ) || ! is_finite( (float) $value ) ) {
			return null;
		}
		if ( ! empty( $prop['integer'] ) && floor( $value ) !== (float) $value ) {
			return null;
		}
		if ( $value < $prop['min'] || $value > $prop['max'] ) {
			return null;
		}
		$rounded = round( (float) $value, 3 );
		if ( floor( $rounded ) === $rounded ) {
			return (string) (int) $rounded;
		}
		return rtrim( rtrim( number_format( $rounded, 3, '.', '' ), '0' ), '.' );
	}

	/**
	 * Validates a grid placement span.
	 *
	 * @param mixed $value Raw value: integer 1-12, "auto" or "full".
	 */
	public static function span( $value ): ?string {
		if ( 'auto' === $value ) {
			return 'auto';
		}
		if ( 'full' === $value ) {
			return '1 / -1';
		}
		if ( is_string( $value ) && preg_match( '/^\d+$/', $value ) ) {
			$value = (int) $value;
		}
		if ( is_float( $value ) && floor( $value ) === $value ) {
			$value = (int) $value;
		}
		if ( is_int( $value ) && $value >= 1 && $value <= 12 ) {
			return 'span ' . $value;
		}
		return null;
	}

	/**
	 * Validates a grid track list.
	 *
	 * @param mixed $value Raw value.
	 */
	public static function grid_tracks( $value ): ?string {
		$value = self::clean( $value );
		if ( null === $value ) {
			return null;
		}
		preg_match_all( '/[a-z-]+\(|[(),]|[^\s(),]+/', strtolower( $value ), $matches );
		$tokens   = $matches[0];
		$position = 0;
		$tracks   = self::track_list( $tokens, $position, true );
		if ( null === $tracks || count( $tokens ) !== $position || count( $tracks ) > 12 ) {
			return null;
		}
		return implode( ' ', $tracks );
	}

	/**
	 * Parses tracks until the end of input or a closing parenthesis.
	 *
	 * @param array $tokens       Tokens.
	 * @param int   $position     Current position, advanced by reference.
	 * @param bool  $allow_repeat Whether repeat() is allowed here.
	 */
	private static function track_list( array $tokens, int &$position, bool $allow_repeat ): ?array {
		$tracks = array();
		$total  = count( $tokens );
		while ( $position < $total && ')' !== $tokens[ $position ] ) {
			$track = self::track( $tokens, $position, $allow_repeat );
			if ( null === $track ) {
				return null;
			}
			$tracks[] = $track;
		}
		return $tracks ? $tracks : null;
	}

	/**
	 * Parses one track: repeat(), minmax() or a size.
	 *
	 * @param array $tokens       Tokens.
	 * @param int   $position     Current position, advanced by reference.
	 * @param bool  $allow_repeat Whether repeat() is allowed here.
	 */
	private static function track( array $tokens, int &$position, bool $allow_repeat ): ?string {
		$token = $tokens[ $position++ ];
		if ( 'repeat(' === $token && $allow_repeat ) {
			$count = $tokens[ $position++ ] ?? '';
			$valid = in_array( $count, array( 'auto-fill', 'auto-fit' ), true )
				|| ( preg_match( '/^\d+$/', $count ) && (int) $count >= 1 && (int) $count <= 24 );
			if ( ! $valid || ',' !== ( $tokens[ $position++ ] ?? '' ) ) {
				return null;
			}
			$inner = self::track_list( $tokens, $position, false );
			if ( null === $inner || ')' !== ( $tokens[ $position++ ] ?? '' ) ) {
				return null;
			}
			return 'repeat(' . $count . ', ' . implode( ' ', $inner ) . ')';
		}
		if ( 'minmax(' === $token ) {
			$min = self::track_size( $tokens[ $position++ ] ?? '' );
			if ( null === $min || ',' !== ( $tokens[ $position++ ] ?? '' ) ) {
				return null;
			}
			$max = self::track_size( $tokens[ $position++ ] ?? '' );
			if ( null === $max || ')' !== ( $tokens[ $position++ ] ?? '' ) ) {
				return null;
			}
			return 'minmax(' . $min . ', ' . $max . ')';
		}
		return self::track_size( $token );
	}

	/**
	 * Validates a single track size.
	 *
	 * @param string $token Token.
	 */
	private static function track_size( string $token ): ?string {
		if ( in_array( $token, array( 'auto', 'min-content', 'max-content' ), true ) ) {
			return $token;
		}
		if ( preg_match( '/^\d*\.?\d+fr$/', $token ) ) {
			return $token;
		}
		return self::length( $token );
	}

	/**
	 * Validates a linear or radial gradient.
	 *
	 * @param mixed $value Raw value.
	 */
	public static function gradient( $value ): ?string {
		$value = self::clean( $value, 500 );
		if ( null === $value ) {
			return null;
		}
		if ( 0 === strpos( $value, 'var:' ) ) {
			return self::preset( $value, array( 'gradient' ) );
		}
		$lower = preg_replace( '/\s+/', ' ', strtolower( $value ) );
		if ( ! preg_match( '/^(linear|radial)-gradient\((.+)\)$/', $lower, $matches ) ) {
			return null;
		}
		$args = self::split_args( $matches[2] );
		if ( null === $args ) {
			return null;
		}
		$parts     = array();
		$direction = 'linear' === $matches[1]
			? '/^(-?\d*\.?\d+deg|to (top|bottom|left|right)( (top|bottom|left|right))?)$/'
			: '/^(circle|ellipse)( at center)?$/';
		if ( preg_match( $direction, $args[0] ) ) {
			$parts[] = array_shift( $args );
		}
		if ( count( $args ) < 2 ) {
			return null;
		}
		foreach ( $args as $stop ) {
			$position = '';
			if ( preg_match( '/^(.*\S) (\d*\.?\d+%)$/', $stop, $stop_matches ) ) {
				$stop     = $stop_matches[1];
				$position = ' ' . $stop_matches[2];
			}
			$color = self::color( $stop, false );
			if ( null === $color ) {
				return null;
			}
			$parts[] = $color . $position;
		}
		return $matches[1] . '-gradient(' . implode( ', ', $parts ) . ')';
	}

	/**
	 * Splits function arguments on top-level commas.
	 *
	 * @param string $inner Text between the outer parentheses.
	 */
	private static function split_args( string $inner ): ?array {
		$args    = array();
		$depth   = 0;
		$current = '';
		foreach ( str_split( $inner ) as $char ) {
			if ( '(' === $char ) {
				++$depth;
			} elseif ( ')' === $char ) {
				--$depth;
				if ( $depth < 0 ) {
					return null;
				}
			} elseif ( ',' === $char && 0 === $depth ) {
				$args[]  = trim( $current );
				$current = '';
				continue;
			}
			$current .= $char;
		}
		if ( 0 !== $depth ) {
			return null;
		}
		$args[] = trim( $current );
		return in_array( '', $args, true ) ? null : $args;
	}

	/**
	 * Validates a background image reference.
	 *
	 * @param mixed $value Raw value: array with "url" (and optional "id").
	 */
	public static function image( $value ): ?string {
		if ( ! is_array( $value ) || ! isset( $value['url'] ) || ! is_string( $value['url'] ) ) {
			return null;
		}
		$url = trim( $value['url'] );
		if ( strlen( $url ) > 2000 || ! preg_match( '#^https?://[^\s"\'()\\\\<>;{}]+$#i', $url ) ) {
			return null;
		}
		return 'url("' . $url . '")';
	}

	/**
	 * Builds a transform from translateX, translateY, rotate (deg) and scale.
	 *
	 * @param mixed $value Raw value: array of parts.
	 */
	public static function transform( $value ): ?string {
		if ( ! is_array( $value ) ) {
			return null;
		}
		$negative = array( 'negative' => true );
		$x        = isset( $value['translateX'] ) ? self::length( $value['translateX'], $negative ) : null;
		$y        = isset( $value['translateY'] ) ? self::length( $value['translateY'], $negative ) : null;
		$rotate   = isset( $value['rotate'] ) ? self::number(
			$value['rotate'],
			array(
				'min' => -360,
				'max' => 360,
			)
		) : null;
		$scale    = isset( $value['scale'] ) ? self::number(
			$value['scale'],
			array(
				'min' => 0,
				'max' => 3,
			)
		) : null;
		$parts    = array();
		if ( null !== $x || null !== $y ) {
			$parts[] = 'translate(' . ( $x ?? '0' ) . ', ' . ( $y ?? '0' ) . ')';
		}
		if ( null !== $rotate ) {
			$parts[] = 'rotate(' . $rotate . 'deg)';
		}
		if ( null !== $scale ) {
			$parts[] = 'scale(' . $scale . ')';
		}
		return $parts ? implode( ' ', $parts ) : null;
	}

	/**
	 * Builds a filter list from the allowed filter functions.
	 *
	 * @param mixed $value Raw value: array of filter amounts.
	 */
	public static function filter( $value ): ?string {
		if ( ! is_array( $value ) ) {
			return null;
		}
		$parts = array();
		foreach ( self::FILTERS as $name => $range ) {
			if ( ! isset( $value[ $name ] ) ) {
				continue;
			}
			$amount = self::number(
				$value[ $name ],
				array(
					'min' => $range[0],
					'max' => $range[1],
				)
			);
			if ( null !== $amount ) {
				$parts[] = $name . '(' . $amount . $range[2] . ')';
			}
		}
		return $parts ? implode( ' ', $parts ) : null;
	}

	/**
	 * Builds a transition shorthand for the animatable properties.
	 *
	 * @param mixed $value Duration in milliseconds.
	 */
	public static function transition( $value ): ?string {
		$ms = self::number(
			$value,
			array(
				'min'     => 0,
				'max'     => 3000,
				'integer' => true,
			)
		);
		if ( null === $ms ) {
			return null;
		}
		$parts = array();
		foreach ( self::TRANSITIONS as $property ) {
			$parts[] = $property . ' ' . $ms . 'ms';
		}
		return implode( ', ', $parts );
	}

	/**
	 * Builds a box-shadow from x, y, blur, spread, color and inset.
	 *
	 * @param mixed $value Raw value: array of parts.
	 */
	public static function shadow( $value ): ?string {
		if ( ! is_array( $value ) || ! isset( $value['color'] ) ) {
			return null;
		}
		if ( isset( $value['inset'] ) && ! is_bool( $value['inset'] ) ) {
			return null;
		}
		$negative = array( 'negative' => true );
		$parts    = array(
			isset( $value['x'] ) ? self::length( $value['x'], $negative ) : '0',
			isset( $value['y'] ) ? self::length( $value['y'], $negative ) : '0',
			isset( $value['blur'] ) ? self::length( $value['blur'] ) : '0',
			isset( $value['spread'] ) ? self::length( $value['spread'], $negative ) : '0',
			self::color( $value['color'], false ),
		);
		if ( in_array( null, $parts, true ) ) {
			return null;
		}
		return ( ! empty( $value['inset'] ) ? 'inset ' : '' ) . implode( ' ', $parts );
	}

	/**
	 * Validates an entrance animation and returns its custom properties.
	 * Every field must be valid; missing fields get their defaults.
	 *
	 * @param mixed $value Raw value: { effect, duration?, delay?, easing?, distance? }.
	 * @return array<string, string>|null
	 */
	public static function entrance( $value ): ?array {
		if ( ! is_array( $value ) || ! isset( $value['effect'] ) ) {
			return null;
		}
		$effect   = self::enum( $value['effect'], self::ENTRANCE_EFFECTS );
		$duration = self::number(
			$value['duration'] ?? 600,
			array(
				'min'     => 100,
				'max'     => 3000,
				'integer' => true,
			)
		);
		$delay    = self::number(
			$value['delay'] ?? 0,
			array(
				'min'     => 0,
				'max'     => 3000,
				'integer' => true,
			)
		);
		$easing   = self::enum( $value['easing'] ?? 'ease-out', self::ENTRANCE_EASINGS );
		$distance = self::length( $value['distance'] ?? '32px' );
		if ( null !== $distance && '0' !== $distance && ( ! preg_match( '/^(\d*\.?\d+)px$/D', $distance, $match ) || (float) $match[1] > 200 ) ) {
			$distance = null;
		}
		if ( null === $effect || null === $duration || null === $delay || null === $easing || null === $distance ) {
			return null;
		}
		return array(
			'--wb-enter-name'     => 'none' === $effect ? 'none' : 'wb-enter-' . $effect,
			'--wb-enter-hide'     => 'none' === $effect ? '0' : '1',
			'--wb-enter-duration' => $duration . 'ms',
			'--wb-enter-delay'    => $delay . 'ms',
			'--wb-enter-easing'   => $easing,
			'--wb-enter-distance' => $distance,
		);
	}

	/**
	 * Validates an aspect ratio: "<int>/<int>" or "auto".
	 *
	 * @param mixed $value Raw value.
	 */
	public static function ratio( $value ): ?string {
		$value = self::clean( $value );
		if ( null === $value ) {
			return null;
		}
		if ( 'auto' === strtolower( $value ) ) {
			return 'auto';
		}
		if ( ! preg_match( '/^(\d+)\s*\/\s*(\d+)$/D', $value, $matches ) || 0 === (int) $matches[1] || 0 === (int) $matches[2] ) {
			return null;
		}
		return (int) $matches[1] . '/' . (int) $matches[2];
	}

	/**
	 * Validates one border side.
	 *
	 * @param mixed $value Raw value: array with width, style, color.
	 */
	public static function border( $value ): ?array {
		if ( ! is_array( $value ) ) {
			return null;
		}
		$parts = array();
		$width = isset( $value['width'] ) ? self::length( $value['width'] ) : null;
		$style = isset( $value['style'] ) ? self::enum( $value['style'], self::BORDER ) : null;
		$color = isset( $value['color'] ) ? self::color( $value['color'] ) : null;
		if ( null !== $width ) {
			$parts['width'] = $width;
		}
		if ( null !== $style ) {
			$parts['style'] = $style;
		}
		if ( null !== $color ) {
			$parts['color'] = $color;
		}
		return $parts ? $parts : null;
	}
}
