<?php
/**
 * Design import: file parsing, plan and merge.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignTransfer;

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\Icons\SvgSanitizer;
use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StylePresets\Presets;

defined( 'ABSPATH' ) || exit;

/**
 * Compares a design file with the site and merges it. Nothing is deleted:
 * new items are added and existing ones are replaced only on request.
 */
final class Importer {

	const FORMAT    = 'webora-blocks-design';
	const VERSION   = 1;
	const MAX_BYTES = 5242880;

	/**
	 * Token type of each preset type used in `var:preset|<type>|<slug>`.
	 */
	const PRESET_TYPES = array(
		'color'     => 'colors',
		'gradient'  => 'gradients',
		'font-size' => 'fontSizes',
		'spacing'   => 'spacing',
		'shadow'    => 'shadows',
	);

	/**
	 * Plan of an import with the given decisions; nothing is written.
	 *
	 * @param mixed $data      Decoded design file.
	 * @param mixed $decisions Decisions keyed by item key.
	 * @return array|\WP_Error
	 */
	public static function preview( $data, $decisions = array() ) {
		$file = self::parse( $data );
		if ( is_wp_error( $file ) ) {
			return $file;
		}
		$tokens  = Tokens::get();
		$presets = Presets::all();
		$plan    = self::plan( $file, $tokens, $presets, is_array( $decisions ) ? $decisions : array() );
		return self::public_plan( $plan ) + array( 'base' => self::base( $tokens, $presets ) );
	}

	/**
	 * Applies the plan under the presets lock: breakpoints, icons and tokens
	 * are saved first, then the preset list. Rejected when the stored design changed after the preview.
	 *
	 * @param mixed  $data      Decoded design file.
	 * @param mixed  $decisions Decisions keyed by item key.
	 * @param string $base      Fingerprint from the preview.
	 * @return array|\WP_Error { summary, tokens, presets }.
	 */
	public static function import( $data, $decisions, string $base ) {
		$file = self::parse( $data );
		if ( is_wp_error( $file ) ) {
			return $file;
		}
		$decisions = is_array( $decisions ) ? $decisions : array();
		return Presets::transaction(
			static function ( array $presets ) use ( $file, $decisions, $base ) {
				$tokens = Tokens::get();
				if ( self::base( $tokens, $presets ) !== $base ) {
					return new \WP_Error(
						'webora_import_stale',
						__( 'The design of this site changed after the preview. Preview the file again.', 'webora-blocks' ),
						array( 'status' => 409 )
					);
				}
				$plan = self::plan( $file, $tokens, $presets, $decisions );
				if ( $plan['limits'] ) {
					return new \WP_Error(
						'webora_import_limit',
						__( 'The import exceeds the limits. Add fewer items.', 'webora-blocks' ),
						array(
							'status' => 400,
							'errors' => $plan['limits'],
						)
					);
				}
				if ( null !== $plan['_breakpoints'] ) {
					$saved = Breakpoints::save( $plan['_breakpoints'], Breakpoints::get()['revision'] );
					if ( is_wp_error( $saved ) ) {
						return $saved;
					}
				}
				if ( null !== $plan['_icons'] ) {
					CustomIcons::replace_all( $plan['_icons'] );
				}
				if ( $plan['_tokens_changed'] ) {
					$saved = Tokens::save( $plan['_tokens'], $tokens['revision'] );
					if ( is_wp_error( $saved ) ) {
						return $saved;
					}
				}
				return array(
					$plan['_presets'],
					array(
						'summary' => $plan['summary'],
						'tokens'  => Tokens::get()['tokens'],
						'presets' => $plan['_presets'],
					),
				);
			}
		);
	}

	/**
	 * Fingerprint of the stored design; an import is rejected
	 * when it changed after the preview.
	 *
	 * @param array $tokens  Result of Tokens::get().
	 * @param array $presets All presets.
	 */
	public static function base( array $tokens, array $presets ): string {
		$revisions = array();
		foreach ( $presets as $preset ) {
			$revisions[] = $preset['id'] . ':' . $preset['revision'];
		}
		return md5( (string) wp_json_encode( array( $tokens['revision'], $revisions, Breakpoints::get()['revision'], CustomIcons::all() ) ) );
	}

	/**
	 * Checks the file envelope.
	 *
	 * @param mixed $data Decoded design file.
	 * @return array|\WP_Error { breakpoints, icons, source, schema, tokens, presets }.
	 */
	private static function parse( $data ) {
		if ( ! is_array( $data ) || self::FORMAT !== ( $data['format'] ?? null ) ) {
			return self::invalid_file( array( __( 'This is not a Webora Blocks design file.', 'webora-blocks' ) ) );
		}
		$errors  = array();
		$version = $data['version'] ?? null;
		if ( ! is_int( $version ) || $version < 1 || $version > self::VERSION ) {
			$errors[] = __( 'This design file version is not supported. Update Webora Blocks and try again.', 'webora-blocks' );
		}
		$schema = $data['schemaVersion'] ?? 1;
		if ( ! is_int( $schema ) || $schema < 1 || $schema > (int) Schema::get()['version'] ) {
			$errors[] = __( 'The styles in this file use a newer style schema. Update Webora Blocks and try again.', 'webora-blocks' );
		}
		$tokens = $data['tokens'] ?? null;
		if ( null !== $tokens && ! is_array( $tokens ) ) {
			$errors[] = __( 'The design tokens part of the file is invalid.', 'webora-blocks' );
		}
		$presets = $data['presets'] ?? null;
		if ( null !== $presets && ! self::is_list( $presets ) ) {
			$errors[] = __( 'The style presets part of the file is invalid.', 'webora-blocks' );
		}
		$breakpoints = $data['breakpoints'] ?? null;
		if ( null !== $breakpoints && ! is_array( $breakpoints ) ) {
			$errors[] = __( 'The breakpoints part of the file is invalid.', 'webora-blocks' );
		}
		$icons = $data['icons'] ?? null;
		if ( null !== $icons && ! self::is_list( $icons ) ) {
			$errors[] = __( 'The custom icons part of the file is invalid.', 'webora-blocks' );
		}
		if ( $errors ) {
			return self::invalid_file( $errors );
		}
		return array(
			'breakpoints' => $breakpoints,
			'icons'       => $icons,
			'source'      => array(
				'site'       => isset( $data['site'] ) && is_string( $data['site'] ) ? esc_url_raw( $data['site'] ) : '',
				'exportedAt' => isset( $data['exportedAt'] ) && is_string( $data['exportedAt'] ) ? sanitize_text_field( $data['exportedAt'] ) : '',
			),
			'schema'      => $schema,
			'tokens'      => $tokens,
			'presets'     => $presets,
		);
	}

	/**
	 * Whether a decoded value is a list (keys 0, 1, 2…).
	 *
	 * @param mixed $value Value.
	 */
	private static function is_list( $value ): bool {
		return is_array( $value ) && ( ! $value || array_keys( $value ) === range( 0, count( $value ) - 1 ) );
	}

	/**
	 * Builds the plan: items with statuses and decisions, the final token set
	 * and preset list, warnings and limit errors.
	 *
	 * @param array $file      Parsed file.
	 * @param array $tokens    Result of Tokens::get().
	 * @param array $presets   All presets.
	 * @param array $decisions Decisions keyed by item key.
	 */
	private static function plan( array $file, array $tokens, array $presets, array $decisions ): array {
		$plan = array(
			'source'          => $file['source'],
			'tokens'          => array(),
			'presets'         => array(),
			'breakpoints'     => array(),
			'icons'           => array(),
			'warnings'        => array(),
			'limits'          => array(),
			'summary'         => array_fill_keys( array( 'add', 'replace', 'keep', 'skip', 'identical', 'invalid' ), 0 ),
			'_tokens'         => $tokens['tokens'],
			'_tokens_changed' => false,
			'_presets'        => $presets,
			'_breakpoints'    => null,
			'_icons'          => null,
		);
		if ( null !== $file['tokens'] ) {
			self::plan_tokens( $plan, $file['tokens'], $decisions );
		}
		if ( null !== $file['breakpoints'] ) {
			self::plan_breakpoints( $plan, $file['breakpoints'], $decisions );
		}
		foreach ( Tokens::TYPES as $type ) {
			if ( count( $plan['_tokens'][ $type ] ) > Tokens::LIMIT ) {
				/* translators: %d: maximum number of tokens of one type. */
				$plan['limits'][ $type ] = sprintf( __( 'No more than %d tokens of each type.', 'webora-blocks' ), Tokens::LIMIT );
			}
		}
		if ( null !== $file['presets'] ) {
			self::plan_presets( $plan, $file['presets'], (int) $file['schema'], $decisions );
		}
		if ( count( $plan['_presets'] ) > Presets::LIMIT ) {
			/* translators: %d: maximum number of style presets. */
			$plan['limits']['presets'] = sprintf( __( 'No more than %d style presets.', 'webora-blocks' ), Presets::LIMIT );
		}
		if ( null !== $file['icons'] ) {
			self::plan_icons( $plan, $file['icons'], $decisions );
		}
		return $plan;
	}

	/**
	 * Adds token items to the plan and applies their decisions to the final set.
	 *
	 * @param array $plan      Plan.
	 * @param array $input     Tokens part of the file.
	 * @param array $decisions Decisions.
	 */
	private static function plan_tokens( array &$plan, array $input, array $decisions ): void {
		$result = Tokens::validate( $input );
		foreach ( Tokens::TYPES as $type ) {
			$key = 'tokens/' . $type;
			if ( isset( $result['errors'][ $type ] ) ) {
				self::add_item(
					$plan,
					'tokens',
					array(
						'key'    => $key,
						'type'   => $type,
						'slug'   => '',
						'name'   => $type,
						'status' => 'invalid',
						'errors' => array( $result['errors'][ $type ] ),
					)
				);
				continue;
			}
			// Valid tokens by slug; the first of duplicate slugs is the valid one.
			$valid = array();
			foreach ( $result['tokens'][ $type ] as $token ) {
				if ( ! isset( $valid[ $token['slug'] ] ) ) {
					$valid[ $token['slug'] ] = $token;
				}
			}
			foreach ( isset( $input[ $type ] ) && is_array( $input[ $type ] ) ? $input[ $type ] : array() as $index => $raw ) {
				$slug   = is_array( $raw ) && isset( $raw['slug'] ) && is_string( $raw['slug'] ) ? $raw['slug'] : '';
				$errors = self::errors_for( $result['errors'], $type . '[' . $index . ']' );
				$item   = array(
					'key'  => $key . '/' . ( '' === $slug ? '#' . $index : $slug ),
					'type' => $type,
					'slug' => $slug,
					'name' => is_array( $raw ) && isset( $raw['name'] ) && is_string( $raw['name'] ) ? sanitize_text_field( $raw['name'] ) : $slug,
				);
				if ( $errors || ! isset( $valid[ $slug ] ) ) {
					self::add_item(
						$plan,
						'tokens',
						$item + array(
							'status' => 'invalid',
							'errors' => $errors ? $errors : array( __( 'Invalid value', 'webora-blocks' ) ),
						)
					);
					continue;
				}
				$token            = $valid[ $slug ];
				$item['name']     = $token['name'];
				$item['incoming'] = $token;
				$current          = self::token_index( $plan['_tokens'][ $type ], $slug );
				if ( null === $current ) {
					$item['status']   = 'new';
					$item['decision'] = self::decision( $decisions, $item['key'], array( 'add', 'skip' ), 'add' );
					if ( 'add' === $item['decision'] ) {
						$plan['_tokens'][ $type ][] = $token;
						$plan['_tokens_changed']    = true;
					}
				} elseif ( $plan['_tokens'][ $type ][ $current ] == $token ) { // phpcs:ignore Universal.Operators.StrictComparisons.LooseEqual -- key order may differ.
					$item['status'] = 'identical';
				} else {
					$item['status']   = 'conflict';
					$item['current']  = $plan['_tokens'][ $type ][ $current ];
					$item['decision'] = self::decision( $decisions, $item['key'], array( 'keep', 'replace' ), 'keep' );
					if ( 'replace' === $item['decision'] ) {
						$plan['_tokens'][ $type ][ $current ] = $token;
						$plan['_tokens_changed']              = true;
					}
				}
				self::add_item( $plan, 'tokens', $item );
			}
		}
	}

	/**
	 * Adds the breakpoints item: identical or a conflict to keep or replace.
	 *
	 * @param array $plan      Plan.
	 * @param array $input     Breakpoints part of the file.
	 * @param array $decisions Decisions.
	 */
	private static function plan_breakpoints( array &$plan, array $input, array $decisions ): void {
		$result = Breakpoints::validate( $input );
		$item   = array(
			'key'  => 'breakpoints',
			'name' => __( 'Breakpoints', 'webora-blocks' ),
		);
		if ( $result['errors'] ) {
			$labels = array(
				'tablet' => __( 'Tablet', 'webora-blocks' ),
				'mobile' => __( 'Phone', 'webora-blocks' ),
			);
			$errors = array();
			foreach ( $result['errors'] as $device => $message ) {
				$errors[] = $labels[ $device ] . ': ' . $message;
			}
			self::add_item(
				$plan,
				'breakpoints',
				$item + array(
					'status' => 'invalid',
					'errors' => $errors,
				)
			);
			return;
		}
		$current          = array_intersect_key( Breakpoints::get(), Breakpoints::DEFAULTS );
		$item['incoming'] = $result['values'];
		if ( $current === $result['values'] ) {
			$item['status'] = 'identical';
		} else {
			$item['status']   = 'conflict';
			$item['current']  = $current;
			$item['decision'] = self::decision( $decisions, $item['key'], array( 'keep', 'replace' ), 'keep' );
			if ( 'replace' === $item['decision'] ) {
				$plan['_breakpoints'] = $result['values'];
			}
		}
		self::add_item( $plan, 'breakpoints', $item );
	}

	/**
	 * Adds preset items to the plan and applies their decisions to the final list.
	 *
	 * @param array $plan      Plan.
	 * @param array $input     Presets part of the file.
	 * @param int   $schema    Schema version of the file.
	 * @param array $decisions Decisions.
	 */
	private static function plan_presets( array &$plan, array $input, int $schema, array $decisions ): void {
		$seen = array();
		foreach ( $input as $index => $raw ) {
			$raw    = is_array( $raw ) ? $raw : array();
			$id     = isset( $raw['id'] ) && is_string( $raw['id'] ) ? $raw['id'] : '';
			$block  = isset( $raw['block'] ) && is_string( $raw['block'] ) ? $raw['block'] : '';
			$name   = isset( $raw['name'] ) && is_string( $raw['name'] ) ? sanitize_text_field( $raw['name'] ) : '';
			$errors = array();
			if ( ! preg_match( Presets::ID, $id ) ) {
				$errors[] = __( 'Use an id of 1–40 lowercase letters, numbers and hyphens.', 'webora-blocks' );
			} elseif ( isset( $seen[ $id ] ) ) {
				$errors[] = __( 'Duplicate id in the file.', 'webora-blocks' );
			}
			$seen[ $id ] = true;
			if ( ! Presets::supports( $block ) ) {
				/* translators: %s: block name. */
				$errors[] = sprintf( __( 'Block %s is not available on this site.', 'webora-blocks' ), '' === $block ? '—' : $block );
			}
			if ( '' === $name || mb_strlen( $name, 'UTF-8' ) > 100 ) {
				$errors[] = __( 'Enter a name up to 100 characters.', 'webora-blocks' );
			}
			$raw_style = $raw['style'] ?? array();
			if ( is_array( $raw_style ) && ! isset( $raw_style['version'] ) ) {
				$raw_style['version'] = $schema;
			}
			$style = Presets::normalize_style( $raw_style );
			if ( null === $style ) {
				$errors[] = __( 'The style is invalid or larger than 20 KB.', 'webora-blocks' );
			}
			$item = array(
				'key'   => 'presets/' . ( '' === $id ? '#' . $index : $id ),
				'id'    => $id,
				'block' => $block,
				'name'  => $name,
			);
			if ( $errors ) {
				self::add_item(
					$plan,
					'presets',
					$item + array(
						'status' => 'invalid',
						'errors' => $errors,
					)
				);
				continue;
			}
			$item['incoming'] = array(
				'name'  => $name,
				'style' => $style,
			);
			$current          = null;
			foreach ( $plan['_presets'] as $position => $preset ) {
				if ( $preset['id'] === $id && $preset['block'] === $block ) {
					$current = $position;
				}
			}
			if ( null === $current ) {
				// A preset of another block may own the id: it is never replaced.
				$item['status']    = 'new';
				$item['decision']  = self::decision( $decisions, $item['key'], array( 'add', 'skip' ), 'add' );
				$item['finalId']   = Presets::free_id( $id, $plan['_presets'] );
				$item['finalName'] = Presets::free_name( $name, $block, $plan['_presets'] );
				if ( 'add' === $item['decision'] ) {
					$plan['_presets'][] = array(
						'id'       => $item['finalId'],
						'name'     => $item['finalName'],
						'block'    => $block,
						'revision' => 1,
						'style'    => $style,
					);
					if ( $item['finalId'] !== $id ) {
						/* translators: 1: preset name, 2: new preset id. */
						$plan['warnings'][] = sprintf( __( 'Preset "%1$s" gets the id "%2$s": its id is used by a preset of another block.', 'webora-blocks' ), $name, $item['finalId'] );
					}
					if ( $item['finalName'] !== $name ) {
						/* translators: 1: preset name, 2: new preset name. */
						$plan['warnings'][] = sprintf( __( 'Preset "%1$s" is renamed to "%2$s": the name is taken.', 'webora-blocks' ), $name, $item['finalName'] );
					}
				}
			} else {
				$existing        = $plan['_presets'][ $current ];
				$item['current'] = array(
					'name'  => $existing['name'],
					'style' => $existing['style'],
				);
				if ( $existing['name'] === $name && $existing['style'] == $style ) { // phpcs:ignore Universal.Operators.StrictComparisons.LooseEqual -- key order may differ.
					$item['status'] = 'identical';
					self::add_item( $plan, 'presets', $item );
					continue;
				}
				$item['status']    = 'conflict';
				$item['decision']  = self::decision( $decisions, $item['key'], array( 'keep', 'replace' ), 'keep' );
				$item['finalId']   = $id;
				$item['finalName'] = Presets::free_name( $name, $block, $plan['_presets'], $id ) === $name ? $name : $existing['name'];
				if ( 'replace' === $item['decision'] ) {
					$plan['_presets'][ $current ] = array_merge(
						$existing,
						array(
							'name'     => $item['finalName'],
							'style'    => $style,
							'revision' => (int) $existing['revision'] + 1,
						)
					);
				}
			}
			if ( in_array( $item['decision'], array( 'add', 'replace' ), true ) ) {
				$missing = self::missing_tokens( $style, $plan['_tokens'] );
				if ( $missing ) {
					/* translators: 1: preset name, 2: list of token names. */
					$plan['warnings'][] = sprintf( __( 'Preset "%1$s" uses tokens that are not on this site: %2$s.', 'webora-blocks' ), $name, implode( ', ', $missing ) );
				}
			}
			self::add_item( $plan, 'presets', $item );
		}
	}

	/**
	 * Adds custom icon items to the plan and applies their decisions to the
	 * final list. Slugs never change: blocks refer to "custom:<slug>".
	 *
	 * @param array $plan      Plan.
	 * @param array $input     Icons part of the file.
	 * @param array $decisions Decisions.
	 */
	private static function plan_icons( array &$plan, array $input, array $decisions ): void {
		$icons     = CustomIcons::all();
		$positions = array_flip( array_column( $icons, 'slug' ) );
		$changed   = false;
		$seen      = array();
		foreach ( $input as $index => $raw ) {
			$raw    = is_array( $raw ) ? $raw : array();
			$slug   = isset( $raw['slug'] ) && is_string( $raw['slug'] ) ? $raw['slug'] : '';
			$name   = isset( $raw['label'] ) && is_string( $raw['label'] ) ? trim( sanitize_text_field( $raw['label'] ) ) : '';
			$errors = array();
			if ( ! preg_match( '/^[a-z0-9-]{1,60}$/D', $slug ) ) {
				$errors[] = __( 'Use a slug of 1–60 lowercase letters, numbers and hyphens.', 'webora-blocks' );
			} elseif ( isset( $seen[ $slug ] ) ) {
				$errors[] = __( 'Duplicate slug in the file.', 'webora-blocks' );
			}
			$seen[ $slug ] = true;
			if ( '' === $name || mb_strlen( $name, 'UTF-8' ) > 100 ) {
				$errors[] = __( 'Enter a name up to 100 characters.', 'webora-blocks' );
			}
			$data = SvgSanitizer::sanitize_data( $raw );
			if ( is_wp_error( $data ) ) {
				$errors[] = $data->get_error_message();
			}
			$item = array(
				'key'  => 'icons/' . ( '' === $slug ? '#' . $index : $slug ),
				'slug' => $slug,
				'name' => '' === $name ? $slug : $name,
			);
			if ( $errors ) {
				self::add_item(
					$plan,
					'icons',
					$item + array(
						'status' => 'invalid',
						'errors' => $errors,
					)
				);
				continue;
			}
			$icon             = array(
				'slug'  => $slug,
				'label' => $name,
			) + $data;
			$item['incoming'] = $icon;
			$position         = $positions[ $slug ] ?? null;
			if ( null === $position ) {
				$item['status']   = 'new';
				$item['decision'] = self::decision( $decisions, $item['key'], array( 'add', 'skip' ), 'add' );
				if ( 'add' === $item['decision'] ) {
					$icons[] = $icon;
					$changed = true;
				}
			} elseif ( $icons[ $position ] === $icon ) {
				$item['status'] = 'identical';
			} else {
				$item['status']   = 'conflict';
				$item['current']  = $icons[ $position ];
				$item['decision'] = self::decision( $decisions, $item['key'], array( 'keep', 'replace' ), 'keep' );
				if ( 'replace' === $item['decision'] ) {
					$icons[ $position ] = $icon;
					$changed            = true;
				}
			}
			self::add_item( $plan, 'icons', $item );
		}
		if ( $changed ) {
			$plan['_icons'] = $icons;
			if ( count( $icons ) > CustomIcons::LIMIT ) {
				/* translators: %d: maximum number of custom icons. */
				$plan['limits']['icons'] = sprintf( __( 'No more than %d custom icons.', 'webora-blocks' ), CustomIcons::LIMIT );
			}
		}
	}

	/**
	 * Webora tokens a style refers to that are not in the token set.
	 *
	 * @param array $style  Preset style.
	 * @param array $tokens Final token set.
	 * @return string[] Slugs with the webora- prefix.
	 */
	private static function missing_tokens( array $style, array $tokens ): array {
		$missing = array();
		foreach ( self::token_refs( $style ) as $ref ) {
			list( $preset_type, $slug ) = explode( '|', $ref );
			$type                       = self::PRESET_TYPES[ $preset_type ] ?? null;
			if ( null === $type || null === self::token_index( $tokens[ $type ], $slug ) ) {
				$missing[] = 'webora-' . $slug;
			}
		}
		return array_values( array_unique( $missing ) );
	}

	/**
	 * "type|slug" of every `var:preset|<type>|webora-<slug>` value in a style.
	 *
	 * @param mixed $value Style or part of it.
	 * @return string[]
	 */
	private static function token_refs( $value ): array {
		if ( is_string( $value ) ) {
			return preg_match( '/^var:preset\|([a-z-]+)\|webora-([a-z0-9-]+)$/D', $value, $match ) ? array( $match[1] . '|' . $match[2] ) : array();
		}
		$refs = array();
		foreach ( is_array( $value ) ? $value : array() as $item ) {
			$refs = array_merge( $refs, self::token_refs( $item ) );
		}
		return $refs;
	}

	/**
	 * Position of a token in a list by slug.
	 *
	 * @param array  $tokens Tokens of one type.
	 * @param string $slug   Slug.
	 */
	private static function token_index( array $tokens, string $slug ): ?int {
		foreach ( $tokens as $index => $token ) {
			if ( $token['slug'] === $slug ) {
				return $index;
			}
		}
		return null;
	}

	/**
	 * Error messages of Tokens::validate() for one item.
	 *
	 * @param array  $errors Errors by path.
	 * @param string $prefix Item path, e.g. "colors[2]".
	 * @return string[]
	 */
	private static function errors_for( array $errors, string $prefix ): array {
		$result = array();
		foreach ( $errors as $path => $message ) {
			if ( $path === $prefix || 0 === strpos( $path, $prefix . '.' ) ) {
				$result[] = $message;
			}
		}
		return $result;
	}

	/**
	 * Decision for an item, or the default when it is missing or not allowed.
	 *
	 * @param array    $decisions Decisions.
	 * @param string   $key       Item key.
	 * @param string[] $allowed   Allowed decisions.
	 * @param string   $fallback  Default decision.
	 */
	private static function decision( array $decisions, string $key, array $allowed, string $fallback ): string {
		$value = $decisions[ $key ] ?? null;
		return is_string( $value ) && in_array( $value, $allowed, true ) ? $value : $fallback;
	}

	/**
	 * Appends an item and counts it in the summary.
	 *
	 * @param array  $plan Plan.
	 * @param string $part "tokens", "presets", "breakpoints" or "icons".
	 * @param array  $item Item.
	 */
	private static function add_item( array &$plan, string $part, array $item ): void {
		$plan[ $part ][] = $item;
		++$plan['summary'][ $item['decision'] ?? $item['status'] ];
	}

	/**
	 * The plan without the final sets used for writing.
	 *
	 * @param array $plan Plan.
	 */
	private static function public_plan( array $plan ): array {
		return array_diff_key( $plan, array_flip( array( '_tokens', '_tokens_changed', '_presets', '_breakpoints', '_icons' ) ) );
	}

	/**
	 * File error.
	 *
	 * @param string[] $errors Messages.
	 */
	private static function invalid_file( array $errors ): \WP_Error {
		return new \WP_Error(
			'webora_import_invalid_file',
			__( 'The design file cannot be imported.', 'webora-blocks' ),
			array(
				'status' => 400,
				'errors' => $errors,
			)
		);
	}
}
