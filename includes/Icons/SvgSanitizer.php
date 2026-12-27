<?php
/**
 * Sanitizer of uploaded SVG icons.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Icons;

defined( 'ABSPATH' ) || exit;

// DOM properties (localName, childNodes, namespaceURI…) are named by PHP.
// phpcs:disable WordPress.NamingConventions.ValidVariableName.UsedPropertyNotSnakeCase

/**
 * Turns an uploaded SVG into icon data: the viewBox, the paint mode and the
 * shapes as [ tag, attributes, children? ] nodes. Only shapes, groups and
 * geometry survive; scripts, styles, links, text, images and every other
 * element or attribute are dropped, and colors become currentColor.
 */
final class SvgSanitizer {

	const MAX_BYTES    = 102400;
	const MAX_ELEMENTS = 1000;
	const MAX_DEPTH    = 8;
	const MAX_DATA     = 51200;

	const TAGS = array( 'path', 'circle', 'line', 'polyline', 'polygon', 'rect', 'ellipse', 'g' );

	const NUMBERS = array( 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height' );

	const ATTRIBUTES = array(
		'd',
		'points',
		'cx',
		'cy',
		'r',
		'rx',
		'ry',
		'x',
		'y',
		'x1',
		'y1',
		'x2',
		'y2',
		'width',
		'height',
		'fill',
		'stroke',
		'fill-rule',
		'clip-rule',
		'stroke-width',
		'stroke-linecap',
		'stroke-linejoin',
		'transform',
		'opacity',
		'fill-opacity',
		'stroke-opacity',
	);

	const ENUMS = array(
		'fill-rule'       => array( 'nonzero', 'evenodd' ),
		'clip-rule'       => array( 'nonzero', 'evenodd' ),
		'stroke-linecap'  => array( 'butt', 'round', 'square' ),
		'stroke-linejoin' => array( 'miter', 'round', 'bevel', 'miter-clip', 'arcs' ),
	);

	const NUMBER = '/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/D';

	/**
	 * Elements read from the current file.
	 *
	 * @var int
	 */
	private static $elements = 0;

	/**
	 * Icon data of an SVG file.
	 *
	 * @param string $svg SVG markup.
	 * @return array|\WP_Error { viewBox, mode, stroke?, nodes }.
	 */
	public static function sanitize( string $svg ) {
		if ( strlen( $svg ) > self::MAX_BYTES ) {
			return self::error( 'webora_svg_too_large', __( 'The SVG is larger than 100 KB.', 'webora-blocks' ) );
		}
		if ( ! class_exists( '\DOMDocument' ) ) {
			return self::error( 'webora_svg_unsupported', __( 'The server cannot read SVG files: the PHP DOM extension is missing.', 'webora-blocks' ) );
		}
		// No DTDs: entities are how XML files read local files or blow up.
		if ( '' === trim( $svg ) || false !== stripos( $svg, '<!DOCTYPE' ) || false !== stripos( $svg, '<!ENTITY' ) ) {
			return self::invalid();
		}
		$document = new \DOMDocument();
		$previous = libxml_use_internal_errors( true );
		$loaded   = $document->loadXML( $svg, LIBXML_NONET );
		libxml_clear_errors();
		libxml_use_internal_errors( $previous );
		// A DTD that slipped past the text check (another encoding) is refused too.
		$root = $loaded && null === $document->doctype ? $document->documentElement : null;
		if ( ! $root || 'svg' !== $root->localName || ! self::in_svg_namespace( $root ) ) {
			return self::invalid();
		}

		$view_box = self::view_box( $root->getAttribute( 'viewBox' ), $root->getAttribute( 'width' ), $root->getAttribute( 'height' ) );
		if ( null === $view_box ) {
			return self::error( 'webora_svg_invalid', __( 'Add a viewBox to the SVG.', 'webora-blocks' ) );
		}
		$icon   = array(
			'viewBox' => $view_box,
			'mode'    => 'fill',
		);
		$stroke = $root->getAttribute( 'stroke' );
		if ( 'none' === trim( $root->getAttribute( 'fill' ) ) && '' !== trim( $stroke ) && 'none' !== trim( $stroke ) ) {
			$icon['mode']   = 'stroke';
			$icon['stroke'] = self::stroke( $root->getAttribute( 'stroke-width' ), $root->getAttribute( 'stroke-linecap' ), $root->getAttribute( 'stroke-linejoin' ) );
		}

		self::$elements = 0;
		return self::with_nodes( $icon, self::children( $root, 1 ) );
	}

	/**
	 * Icon data that did not come from an SVG file (a design file), cleaned by
	 * the same rules and limits.
	 *
	 * @param mixed $data Raw { viewBox, mode, stroke?, nodes }.
	 * @return array|\WP_Error { viewBox, mode, stroke?, nodes }.
	 */
	public static function sanitize_data( $data ) {
		$data     = is_array( $data ) ? $data : array();
		$mode     = $data['mode'] ?? null;
		$view_box = isset( $data['viewBox'] ) && is_string( $data['viewBox'] ) ? self::view_box( $data['viewBox'] ) : null;
		if ( null === $view_box || ! in_array( $mode, array( 'fill', 'stroke' ), true ) || ! isset( $data['nodes'] ) || ! is_array( $data['nodes'] ) ) {
			return self::error( 'webora_svg_invalid', __( 'The icon data is invalid.', 'webora-blocks' ) );
		}
		$icon = array(
			'viewBox' => $view_box,
			'mode'    => $mode,
		);
		if ( 'stroke' === $mode ) {
			$stroke         = isset( $data['stroke'] ) && is_array( $data['stroke'] ) ? $data['stroke'] : array();
			$icon['stroke'] = self::stroke( $stroke['width'] ?? '', $stroke['linecap'] ?? '', $stroke['linejoin'] ?? '' );
		}
		self::$elements = 0;
		return self::with_nodes( $icon, self::clean_nodes( $data['nodes'], 1 ) );
	}

	/**
	 * Stroke of an outline icon; SVG defaults replace what is not allowed.
	 *
	 * @param mixed $width    Raw width.
	 * @param mixed $linecap  Raw cap.
	 * @param mixed $linejoin Raw join.
	 */
	private static function stroke( $width, $linecap, $linejoin ): array {
		return array(
			'width'    => self::value( 'stroke-width', $width ) ?? '2',
			'linecap'  => self::value( 'stroke-linecap', $linecap ) ?? 'butt',
			'linejoin' => self::value( 'stroke-linejoin', $linejoin ) ?? 'miter',
		);
	}

	/**
	 * The icon with its nodes, or an error when they draw nothing or are too many.
	 *
	 * @param array      $icon  Icon without nodes.
	 * @param array|null $nodes Clean nodes; null over the element limit.
	 * @return array|\WP_Error
	 */
	private static function with_nodes( array $icon, ?array $nodes ) {
		if ( null === $nodes ) {
			return self::error( 'webora_svg_too_large', __( 'The SVG has too many elements.', 'webora-blocks' ) );
		}
		if ( ! self::has_shape( $nodes ) ) {
			return self::error( 'webora_svg_empty', __( 'The SVG has no shapes that can be used as an icon.', 'webora-blocks' ) );
		}
		if ( strlen( (string) wp_json_encode( $nodes ) ) > self::MAX_DATA ) {
			return self::error( 'webora_svg_too_large', __( 'The SVG has too many elements.', 'webora-blocks' ) );
		}
		$icon['nodes'] = $nodes;
		return $icon;
	}

	/**
	 * A checked attribute value, or null when it is not allowed. Used when
	 * cleaning a file and again when an icon is rendered.
	 *
	 * @param string $attribute Attribute name.
	 * @param mixed  $value     Raw value.
	 */
	public static function value( string $attribute, $value ): ?string {
		if ( ! in_array( $attribute, self::ATTRIBUTES, true ) || ! is_scalar( $value ) ) {
			return null;
		}
		$value = trim( (string) $value );
		if ( '' === $value ) {
			return null;
		}
		switch ( $attribute ) {
			case 'd':
				return preg_match( '/^[MmZzLlHhVvCcSsQqTtAaEe0-9\s,.+-]+$/D', $value ) ? $value : null;
			case 'points':
				return preg_match( '/^[0-9eE\s,.+-]+$/D', $value ) ? $value : null;
			case 'fill':
			case 'stroke':
				return 'none' === $value ? 'none' : 'currentColor';
			case 'transform':
				return preg_match( '/^(?:\s*(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([0-9eE\s,.+-]*\)\s*,?)+\s*$/D', $value ) ? $value : null;
			case 'stroke-width':
				return self::number( $value, 0, 100 );
			case 'opacity':
			case 'fill-opacity':
			case 'stroke-opacity':
				return self::number( $value, 0, 1 );
		}
		if ( isset( self::ENUMS[ $attribute ] ) ) {
			return in_array( $value, self::ENUMS[ $attribute ], true ) ? $value : null;
		}
		// Coordinates and sizes; a "px" unit is dropped.
		$value = preg_replace( '/px$/D', '', $value );
		return preg_match( self::NUMBER, $value ) ? $value : null;
	}

	/**
	 * Allowed children of an element as nodes; null over the element limit.
	 *
	 * @param \DOMElement $element Parent element.
	 * @param int         $depth   Depth of the children.
	 */
	private static function children( \DOMElement $element, int $depth ): ?array {
		$nodes = array();
		foreach ( $element->childNodes as $child ) {
			if ( ! $child instanceof \DOMElement ) {
				continue;
			}
			if ( ++self::$elements > self::MAX_ELEMENTS ) {
				return null;
			}
			if ( ! self::in_svg_namespace( $child ) || ! in_array( $child->localName, self::TAGS, true ) ) {
				continue;
			}
			$attributes = array();
			foreach ( $child->attributes as $attribute ) {
				if ( null !== $attribute->namespaceURI ) {
					continue;
				}
				$value = self::value( $attribute->localName, $attribute->value );
				if ( null !== $value ) {
					$attributes[ $attribute->localName ] = $value;
				}
			}
			if ( 'g' !== $child->localName ) {
				$nodes[] = array( $child->localName, $attributes );
				continue;
			}
			if ( $depth >= self::MAX_DEPTH ) {
				continue;
			}
			$inner = self::children( $child, $depth + 1 );
			if ( null === $inner ) {
				return null;
			}
			if ( $inner ) {
				$nodes[] = array( 'g', $attributes, $inner );
			}
		}
		return $nodes;
	}

	/**
	 * Allowed nodes of decoded icon data; null over the element limit.
	 *
	 * @param array $raw   Raw nodes.
	 * @param int   $depth Depth of the nodes.
	 */
	private static function clean_nodes( array $raw, int $depth ): ?array {
		$nodes = array();
		foreach ( $raw as $node ) {
			if ( ++self::$elements > self::MAX_ELEMENTS ) {
				return null;
			}
			if ( ! is_array( $node ) || ! isset( $node[0], $node[1] ) || ! is_array( $node[1] ) || ! in_array( $node[0], self::TAGS, true ) ) {
				continue;
			}
			$attributes = array();
			foreach ( $node[1] as $name => $value ) {
				$value = self::value( (string) $name, $value );
				if ( null !== $value ) {
					$attributes[ $name ] = $value;
				}
			}
			if ( 'g' !== $node[0] ) {
				$nodes[] = array( $node[0], $attributes );
				continue;
			}
			if ( $depth >= self::MAX_DEPTH || ! isset( $node[2] ) || ! is_array( $node[2] ) ) {
				continue;
			}
			$inner = self::clean_nodes( $node[2], $depth + 1 );
			if ( null === $inner ) {
				return null;
			}
			if ( $inner ) {
				$nodes[] = array( 'g', $attributes, $inner );
			}
		}
		return $nodes;
	}

	/**
	 * Whether the nodes draw anything.
	 *
	 * @param array $nodes Nodes.
	 */
	private static function has_shape( array $nodes ): bool {
		foreach ( $nodes as $node ) {
			if ( 'g' !== $node[0] || self::has_shape( $node[2] ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * A checked viewBox, or one made from the width and height.
	 *
	 * @param string $view_box Raw viewBox.
	 * @param string $width    Raw width.
	 * @param string $height   Raw height.
	 */
	private static function view_box( string $view_box, string $width = '', string $height = '' ): ?string {
		$parts = preg_split( '/[\s,]+/', trim( $view_box ) );
		if ( 4 !== count( $parts ) ) {
			$width  = preg_replace( '/px$/D', '', trim( $width ) );
			$height = preg_replace( '/px$/D', '', trim( $height ) );
			$parts  = array( '0', '0', $width, $height );
		}
		foreach ( $parts as $part ) {
			if ( ! preg_match( self::NUMBER, $part ) ) {
				return null;
			}
		}
		return (float) $parts[2] > 0 && (float) $parts[3] > 0 ? implode( ' ', $parts ) : null;
	}

	/**
	 * A number within limits as a string, or null.
	 *
	 * @param string $value Raw value.
	 * @param float  $min   Smallest value.
	 * @param float  $max   Largest value.
	 */
	private static function number( string $value, float $min, float $max ): ?string {
		return preg_match( self::NUMBER, $value ) && (float) $value >= $min && (float) $value <= $max ? $value : null;
	}

	/**
	 * Whether an element is an SVG element (or has no namespace).
	 *
	 * @param \DOMElement $element Element.
	 */
	private static function in_svg_namespace( \DOMElement $element ): bool {
		return null === $element->namespaceURI || 'http://www.w3.org/2000/svg' === $element->namespaceURI;
	}

	/**
	 * Error of a file that is not a usable SVG.
	 */
	private static function invalid(): \WP_Error {
		return self::error( 'webora_svg_invalid', __( 'This file is not a valid SVG image.', 'webora-blocks' ) );
	}

	/**
	 * Upload error.
	 *
	 * @param string $code    Error code.
	 * @param string $message Message.
	 */
	private static function error( string $code, string $message ): \WP_Error {
		return new \WP_Error( $code, $message, array( 'status' => 400 ) );
	}
}
