<?php
/**
 * Design tokens: validation and storage.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignSystem;

use Webora\Blocks\StyleEngine\Validator;

defined( 'ABSPATH' ) || exit;

/**
 * Stores the site's design tokens in one option and validates every write.
 */
final class Tokens {

	const OPTION = 'webora_blocks_design_tokens';
	const PREFIX = 'webora-';
	const LIMIT  = 50;
	const TYPES  = array( 'colors', 'gradients', 'fontSizes', 'spacing', 'shadows' );

	/**
	 * Theme.json preset path and value key for each token type.
	 */
	const THEME_JSON = array(
		'colors'    => array( 'color.palette', 'color' ),
		'gradients' => array( 'color.gradients', 'gradient' ),
		'fontSizes' => array( 'typography.fontSizes', 'size' ),
		'spacing'   => array( 'spacing.spacingSizes', 'size' ),
		'shadows'   => array( 'shadow.presets', 'shadow' ),
	);

	/**
	 * Empty token set.
	 */
	public static function empty_set(): array {
		return array_fill_keys( self::TYPES, array() );
	}

	/**
	 * Stored tokens and revision.
	 *
	 * @return array{tokens: array, revision: int}
	 */
	public static function get(): array {
		$stored = get_option( self::OPTION, array() );
		$stored = is_array( $stored ) ? $stored : array();
		$tokens = self::empty_set();
		foreach ( self::TYPES as $type ) {
			if ( isset( $stored[ $type ] ) && is_array( $stored[ $type ] ) ) {
				$tokens[ $type ] = $stored[ $type ];
			}
		}
		return array(
			'tokens'   => $tokens,
			'revision' => isset( $stored['revision'] ) ? (int) $stored['revision'] : 0,
		);
	}

	/**
	 * Validates and normalizes a token set.
	 *
	 * @param mixed $input Raw token set.
	 * @return array{tokens: array, errors: array<string, string>}
	 */
	public static function validate( $input ): array {
		$input   = is_array( $input ) ? $input : array();
		$tokens  = self::empty_set();
		$errors  = array();
		$invalid = __( 'Invalid value', 'webora-blocks' );

		foreach ( self::TYPES as $type ) {
			$list = $input[ $type ] ?? array();
			if ( ! is_array( $list ) || ( $list && array_keys( $list ) !== range( 0, count( $list ) - 1 ) ) ) {
				$errors[ $type ] = $invalid;
				continue;
			}
			if ( count( $list ) > self::LIMIT ) {
				/* translators: %d: maximum number of tokens. */
				$errors[ $type ] = sprintf( __( 'No more than %d tokens.', 'webora-blocks' ), self::LIMIT );
				continue;
			}
			$slugs = array();
			foreach ( $list as $index => $item ) {
				$key = $type . '[' . $index . ']';
				if ( ! is_array( $item ) ) {
					$errors[ $key ] = $invalid;
					continue;
				}
				$slug = isset( $item['slug'] ) && is_string( $item['slug'] ) ? $item['slug'] : '';
				if ( ! preg_match( '/^[a-z0-9-]{1,40}$/D', $slug ) ) {
					$errors[ $key . '.slug' ] = __( 'Use 1–40 lowercase letters, numbers and hyphens.', 'webora-blocks' );
				} elseif ( in_array( $slug, $slugs, true ) ) {
					$errors[ $key . '.slug' ] = __( 'This slug is already used.', 'webora-blocks' );
				}
				$slugs[] = $slug;

				$name = isset( $item['name'] ) && is_string( $item['name'] ) ? sanitize_text_field( $item['name'] ) : '';
				if ( '' === $name || mb_strlen( $name, 'UTF-8' ) > 100 ) {
					$errors[ $key . '.name' ] = __( 'Enter a name up to 100 characters.', 'webora-blocks' );
				}

				$token = array(
					'slug' => $slug,
					'name' => $name,
				);
				foreach ( self::validate_value( $type, $item ) as $field => $value ) {
					if ( null === $value ) {
						$errors[ $key . '.' . $field ] = $invalid;
					} else {
						$token[ $field ] = $value;
					}
				}
				$tokens[ $type ][] = $token;
			}
		}
		return array(
			'tokens' => $tokens,
			'errors' => $errors,
		);
	}

	/**
	 * Validates the value fields of one token.
	 *
	 * @param string $type Token type.
	 * @param array  $item Raw token.
	 * @return array<string, mixed> Field => normalized value, or null when invalid.
	 */
	private static function validate_value( string $type, array $item ): array {
		$size = array( 'keywords' => array() );
		switch ( $type ) {
			case 'colors':
				return array( 'color' => Validator::color( $item['color'] ?? null, false ) );
			case 'gradients':
				$gradient = Validator::gradient( $item['gradient'] ?? null );
				return array( 'gradient' => null !== $gradient && 0 !== strpos( $gradient, 'var(' ) ? $gradient : null );
			case 'spacing':
				return array( 'size' => Validator::length( $item['size'] ?? null, $size ) );
			case 'fontSizes':
				$fields = array( 'size' => Validator::length( $item['size'] ?? null, $size ) );
				if ( ! empty( $item['fluid'] ) ) {
					$min             = Validator::length( $item['fluid']['min'] ?? null, $size );
					$max             = Validator::length( $item['fluid']['max'] ?? null, $size );
					$fields['fluid'] = null !== $min && null !== $max
						? array(
							'min' => $min,
							'max' => $max,
						)
						: null;
				}
				return $fields;
			case 'shadows':
				$raw = $item['shadow'] ?? null;
				if ( null === Validator::shadow( $raw ) ) {
					return array( 'shadow' => null );
				}
				return array(
					'shadow' => array(
						'x'      => Validator::length( $raw['x'] ?? '0', array( 'negative' => true ) ),
						'y'      => Validator::length( $raw['y'] ?? '0', array( 'negative' => true ) ),
						'blur'   => Validator::length( $raw['blur'] ?? '0' ),
						'spread' => Validator::length( $raw['spread'] ?? '0', array( 'negative' => true ) ),
						'color'  => Validator::color( $raw['color'], false ),
						'inset'  => ! empty( $raw['inset'] ),
					),
				);
		}
		return array();
	}

	/**
	 * Saves a token set when it is valid and the revision is current.
	 *
	 * @param mixed $input    Raw token set.
	 * @param int   $revision Revision the client edited.
	 * @return array{tokens: array, revision: int}|\WP_Error
	 */
	public static function save( $input, int $revision ) {
		$current = self::get();
		if ( $revision !== $current['revision'] ) {
			return new \WP_Error(
				'webora_tokens_conflict',
				__( 'Design tokens were changed by someone else. Reload the page to see the latest version.', 'webora-blocks' ),
				array( 'status' => 409 )
			);
		}
		$result = self::validate( $input );
		if ( $result['errors'] ) {
			return new \WP_Error(
				'webora_invalid_tokens',
				__( 'Some tokens are invalid. Fix the highlighted fields.', 'webora-blocks' ),
				array(
					'status' => 400,
					'errors' => $result['errors'],
				)
			);
		}
		$stored = array_merge(
			array(
				'version'  => 1,
				'revision' => $current['revision'] + 1,
			),
			$result['tokens']
		);
		update_option( self::OPTION, $stored, true );
		wp_clean_theme_json_cache();
		return array(
			'tokens'   => $result['tokens'],
			'revision' => $stored['revision'],
		);
	}

	/**
	 * Theme.json presets for a validated token set, keyed by dotted path.
	 *
	 * @param array $tokens Validated tokens.
	 * @return array<string, array>
	 */
	public static function to_theme_json( array $tokens ): array {
		$presets = array();
		foreach ( self::THEME_JSON as $type => $target ) {
			list( $path, $key ) = $target;
			$presets[ $path ]   = array();
			foreach ( $tokens[ $type ] ?? array() as $token ) {
				$preset = array(
					'slug' => self::PREFIX . $token['slug'],
					'name' => $token['name'],
					$key   => 'shadows' === $type ? Validator::shadow( $token['shadow'] ) : $token[ $key ],
				);
				if ( 'fontSizes' === $type && ! empty( $token['fluid'] ) ) {
					$preset['fluid'] = $token['fluid'];
				}
				$presets[ $path ][] = $preset;
			}
		}
		return $presets;
	}
}
