<?php
/**
 * Style presets: validation and storage.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StylePresets;

use Webora\Blocks\StyleEngine\Migrator;
use Webora\Blocks\StyleEngine\Sanitizer;
use Webora\Blocks\StyleEngine\Schema;

defined( 'ABSPATH' ) || exit;

/**
 * Stores named wbStyle sets in one option. Every write runs under a database
 * lock on a freshly read option, so requests that change different presets
 * at the same time do not overwrite each other.
 */
final class Presets {

	const OPTION    = 'webora_blocks_style_presets';
	const LIMIT     = 100;
	const MAX_BYTES = 20480;
	const ID        = '/^[a-z0-9-]{1,40}$/D';

	/**
	 * Stored presets.
	 *
	 * @return array[]
	 */
	public static function all(): array {
		$stored = get_option( self::OPTION, array() );
		$list   = is_array( $stored ) && isset( $stored['presets'] ) && is_array( $stored['presets'] ) ? $stored['presets'] : array();
		return array_values( array_filter( $list, array( self::class, 'is_preset' ) ) );
	}

	/**
	 * Preset by id.
	 *
	 * @param string $id Preset id.
	 */
	public static function find( string $id ): ?array {
		foreach ( self::all() as $preset ) {
			if ( $preset['id'] === $id ) {
				return $preset;
			}
		}
		return null;
	}

	/**
	 * Style of a preset for a block, or null when the id is invalid, unknown
	 * or belongs to another block type.
	 *
	 * @param string $block_name Block name.
	 * @param mixed  $id         Value of the wbPreset attribute.
	 */
	public static function style_for( string $block_name, $id ): ?array {
		if ( ! is_string( $id ) || ! preg_match( self::ID, $id ) ) {
			return null;
		}
		$preset = self::find( $id );
		if ( null === $preset || $preset['block'] !== $block_name ) {
			return null;
		}

		/**
		 * Filters a style preset before it is merged with a block's own values.
		 *
		 * @param array  $style      Preset style.
		 * @param string $id         Preset id.
		 * @param string $block_name Block name.
		 */
		$style = apply_filters( 'webora_blocks_style_preset', $preset['style'], $id, $block_name );
		return is_array( $style ) ? $style : null;
	}

	/**
	 * Whether a registered block declares the wbPreset attribute.
	 *
	 * @param string $block_name Block name.
	 */
	public static function supports( string $block_name ): bool {
		$type = \WP_Block_Type_Registry::get_instance()->get_registered( $block_name );
		return null !== $type && isset( $type->attributes['wbPreset'] );
	}

	/**
	 * Titles of blocks that support presets, keyed by block name.
	 *
	 * @return array<string, string>
	 */
	public static function blocks(): array {
		$blocks = array();
		foreach ( \WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $type ) {
			if ( isset( $type->attributes['wbPreset'] ) ) {
				$blocks[ $name ] = (string) $type->title;
			}
		}
		return $blocks;
	}

	/**
	 * Creates a preset.
	 *
	 * @param mixed $input Raw { name, block, style }.
	 * @return array|\WP_Error
	 */
	public static function create( $input ) {
		$input = is_array( $input ) ? $input : array();
		return self::transaction(
			static function ( array $presets ) use ( $input ) {
				if ( count( $presets ) >= self::LIMIT ) {
					return self::limit_error();
				}
				$errors = array();
				$block  = isset( $input['block'] ) && is_string( $input['block'] ) ? $input['block'] : '';
				if ( ! self::supports( $block ) ) {
					$errors['block'] = __( 'This block does not support style presets.', 'webora-blocks' );
				}
				$name  = self::check_name( $input['name'] ?? null, $block, $presets, '', $errors );
				$style = self::check_style( $input['style'] ?? array(), $errors );
				if ( $errors ) {
					return self::invalid( $errors );
				}
				$preset    = array(
					'id'       => self::free_id( $name, $presets ),
					'name'     => $name,
					'block'    => $block,
					'revision' => 1,
					'style'    => $style,
				);
				$presets[] = $preset;
				return array( $presets, $preset );
			}
		);
	}

	/**
	 * Changes the name and/or style of a preset.
	 *
	 * @param string $id       Preset id.
	 * @param mixed  $input    Raw { name?, style? }.
	 * @param int    $revision Revision the client edited.
	 * @return array|\WP_Error
	 */
	public static function update( string $id, $input, int $revision ) {
		$input = is_array( $input ) ? $input : array();
		return self::transaction(
			static function ( array $presets ) use ( $id, $input, $revision ) {
				$index = self::index_of( $presets, $id );
				if ( null === $index ) {
					return self::not_found();
				}
				$preset = $presets[ $index ];
				if ( (int) $preset['revision'] !== $revision ) {
					return self::conflict( $preset );
				}
				$errors = array();
				if ( array_key_exists( 'name', $input ) ) {
					$preset['name'] = self::check_name( $input['name'], $preset['block'], $presets, $id, $errors );
				}
				if ( array_key_exists( 'style', $input ) ) {
					$preset['style'] = self::check_style( $input['style'], $errors );
				}
				if ( $errors ) {
					return self::invalid( $errors );
				}
				$preset['revision'] = (int) $preset['revision'] + 1;
				$presets[ $index ]  = $preset;
				return array( $presets, $preset );
			}
		);
	}

	/**
	 * Copies a preset under a new name.
	 *
	 * @param string      $id   Preset id.
	 * @param string|null $name Name of the copy; "<name> (copy)" when empty.
	 * @return array|\WP_Error
	 */
	public static function duplicate( string $id, $name = null ) {
		return self::transaction(
			static function ( array $presets ) use ( $id, $name ) {
				$index = self::index_of( $presets, $id );
				if ( null === $index ) {
					return self::not_found();
				}
				if ( count( $presets ) >= self::LIMIT ) {
					return self::limit_error();
				}
				$source = $presets[ $index ];
				$errors = array();
				$name   = self::check_name( null === $name || '' === $name ? self::copy_name( $source, $presets ) : $name, $source['block'], $presets, '', $errors );
				if ( $errors ) {
					return self::invalid( $errors );
				}
				$copy      = array(
					'id'       => self::free_id( $name, $presets ),
					'name'     => $name,
					'block'    => $source['block'],
					'revision' => 1,
					'style'    => $source['style'],
				);
				$presets[] = $copy;
				return array( $presets, $copy );
			}
		);
	}

	/**
	 * Deletes a preset. Blocks that use it keep only their own styles.
	 *
	 * @param string $id       Preset id.
	 * @param int    $revision Revision the client saw.
	 * @return array|\WP_Error
	 */
	public static function delete( string $id, int $revision ) {
		return self::transaction(
			static function ( array $presets ) use ( $id, $revision ) {
				$index = self::index_of( $presets, $id );
				if ( null === $index ) {
					return self::not_found();
				}
				if ( (int) $presets[ $index ]['revision'] !== $revision ) {
					return self::conflict( $presets[ $index ] );
				}
				array_splice( $presets, $index, 1 );
				return array(
					$presets,
					array(
						'deleted' => true,
						'id'      => $id,
					),
				);
			}
		);
	}

	/**
	 * Applies a change to freshly read presets under a lock and saves them.
	 * Also used by the design import, which saves tokens inside the same lock.
	 *
	 * @param callable $change Receives the presets; returns [ presets, result ] or WP_Error.
	 * @return array|\WP_Error Result of the change.
	 */
	public static function transaction( callable $change ) {
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- a named lock, not data.
		if ( '1' !== (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 5)', self::OPTION ) ) ) {
			return new \WP_Error(
				'webora_presets_busy',
				__( 'Style presets are being saved in another request. Try again.', 'webora-blocks' ),
				array( 'status' => 503 )
			);
		}
		try {
			// Another request may have saved the option after this one cached it.
			wp_cache_delete( 'alloptions', 'options' );
			wp_cache_delete( 'notoptions', 'options' );
			wp_cache_delete( self::OPTION, 'options' );
			$result = $change( self::all() );
			if ( is_wp_error( $result ) ) {
				return $result;
			}
			update_option(
				self::OPTION,
				array(
					'version' => 1,
					'presets' => $result[0],
				),
				true
			);
			return $result[1];
		} finally {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- a named lock, not data.
			$wpdb->get_var( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', self::OPTION ) );
		}
	}

	/**
	 * Validates a name; adds an error when it is empty, too long or taken.
	 *
	 * @param mixed  $raw     Raw name.
	 * @param string $block   Block name.
	 * @param array  $presets All presets.
	 * @param string $except  Id of the preset being renamed.
	 * @param array  $errors  Errors by field.
	 */
	private static function check_name( $raw, string $block, array $presets, string $except, array &$errors ): string {
		$name = is_string( $raw ) ? sanitize_text_field( $raw ) : '';
		if ( '' === $name || mb_strlen( $name, 'UTF-8' ) > 100 ) {
			$errors['name'] = __( 'Enter a name up to 100 characters.', 'webora-blocks' );
		} elseif ( self::name_taken( $name, $block, $presets, $except ) ) {
			$errors['name'] = __( 'This block already has a preset with this name.', 'webora-blocks' );
		}
		return $name;
	}

	/**
	 * Whether another preset of the block has the name, ignoring case.
	 *
	 * @param string $name    Name.
	 * @param string $block   Block name.
	 * @param array  $presets All presets.
	 * @param string $except  Id to skip.
	 */
	private static function name_taken( string $name, string $block, array $presets, string $except ): bool {
		foreach ( $presets as $preset ) {
			if ( $preset['id'] !== $except && $preset['block'] === $block && mb_strtolower( $preset['name'], 'UTF-8' ) === mb_strtolower( $name, 'UTF-8' ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Migrates and filters a style; adds an error when it is not an object
	 * or its input is larger than MAX_BYTES.
	 *
	 * @param mixed $raw    Raw style.
	 * @param array $errors Errors by field.
	 */
	private static function check_style( $raw, array &$errors ): array {
		if ( ! is_array( $raw ) ) {
			$errors['style'] = __( 'Invalid value', 'webora-blocks' );
			return array();
		}
		if ( strlen( (string) wp_json_encode( $raw ) ) > self::MAX_BYTES ) {
			$errors['style'] = __( 'The style is larger than 20 KB.', 'webora-blocks' );
			return array();
		}
		$schema  = Schema::get();
		$version = (int) $schema['version'];
		return array_merge(
			array( 'version' => $version ),
			// Stored in wbStyle form, not CSS-ready: the style is validated again when rendered.
			( new Sanitizer( $schema ) )->filter( ( new Migrator( $version ) )->migrate( $raw ) )
		);
	}

	/**
	 * Migrated and filtered style, or null when it is not an object or its
	 * input is larger than MAX_BYTES.
	 *
	 * @param mixed $raw Raw style.
	 */
	public static function normalize_style( $raw ): ?array {
		$errors = array();
		$style  = self::check_style( $raw, $errors );
		return $errors ? null : $style;
	}

	/**
	 * The name, or "<name> (2)", "<name> (3)"… when another preset of the
	 * block already uses it.
	 *
	 * @param string $name    Wanted name.
	 * @param string $block   Block name.
	 * @param array  $presets All presets.
	 * @param string $except  Id of the preset that may keep the name.
	 */
	public static function free_name( string $name, string $block, array $presets, string $except = '' ): string {
		$candidate = $name;
		$n         = 2;
		while ( self::name_taken( $candidate, $block, $presets, $except ) ) {
			$candidate = sprintf( '%1$s (%2$d)', $name, $n );
			++$n;
		}
		return $candidate;
	}

	/**
	 * Free name for a copy: "<name> (copy)", "<name> (copy 2)", …
	 *
	 * @param array $source  Copied preset.
	 * @param array $presets All presets.
	 */
	private static function copy_name( array $source, array $presets ): string {
		/* translators: %s: preset name. */
		$name = sprintf( __( '%s (copy)', 'webora-blocks' ), $source['name'] );
		$n    = 2;
		while ( self::name_taken( $name, $source['block'], $presets, '' ) ) {
			/* translators: 1: preset name, 2: copy number. */
			$name = sprintf( __( '%1$s (copy %2$d)', 'webora-blocks' ), $source['name'], $n );
			++$n;
		}
		return $name;
	}

	/**
	 * Free id from a name or a wanted id: lowercase ASCII letters, digits and
	 * hyphens, unique.
	 *
	 * @param string $base    Preset name or wanted id.
	 * @param array  $presets All presets.
	 */
	public static function free_id( string $base, array $presets ): string {
		$slug  = trim( (string) preg_replace( '/[^a-z0-9]+/', '-', strtolower( remove_accents( $base ) ) ), '-' );
		$slug  = '' === $slug ? 'preset' : rtrim( substr( $slug, 0, 40 ), '-' );
		$taken = wp_list_pluck( $presets, 'id' );
		$id    = $slug;
		$n     = 2;
		while ( in_array( $id, $taken, true ) ) {
			$id = rtrim( substr( $slug, 0, 39 - strlen( (string) $n ) ), '-' ) . '-' . $n;
			++$n;
		}
		return $id;
	}

	/**
	 * Position of a preset in the list.
	 *
	 * @param array  $presets All presets.
	 * @param string $id      Preset id.
	 */
	private static function index_of( array $presets, string $id ): ?int {
		foreach ( $presets as $index => $preset ) {
			if ( $preset['id'] === $id ) {
				return $index;
			}
		}
		return null;
	}

	/**
	 * Whether a stored entry has every field of a preset.
	 *
	 * @param mixed $preset Stored entry.
	 */
	private static function is_preset( $preset ): bool {
		return is_array( $preset )
			&& isset( $preset['id'], $preset['name'], $preset['block'], $preset['revision'], $preset['style'] )
			&& is_string( $preset['id'] )
			&& is_string( $preset['name'] )
			&& is_string( $preset['block'] )
			&& is_array( $preset['style'] );
	}

	/**
	 * Validation error.
	 *
	 * @param array $errors Messages by field.
	 */
	private static function invalid( array $errors ): \WP_Error {
		return new \WP_Error(
			'webora_invalid_preset',
			__( 'The preset is invalid. Fix the highlighted fields.', 'webora-blocks' ),
			array(
				'status' => 400,
				'errors' => $errors,
			)
		);
	}

	/**
	 * Limit error.
	 */
	private static function limit_error(): \WP_Error {
		return new \WP_Error(
			'webora_presets_limit',
			/* translators: %d: maximum number of presets. */
			sprintf( __( 'No more than %d style presets.', 'webora-blocks' ), self::LIMIT ),
			array( 'status' => 400 )
		);
	}

	/**
	 * Unknown preset error.
	 */
	private static function not_found(): \WP_Error {
		return new \WP_Error(
			'webora_preset_not_found',
			__( 'The preset no longer exists.', 'webora-blocks' ),
			array( 'status' => 404 )
		);
	}

	/**
	 * Stale revision error with the current preset.
	 *
	 * @param array $preset Current preset.
	 */
	private static function conflict( array $preset ): \WP_Error {
		return new \WP_Error(
			'webora_preset_conflict',
			__( 'This preset was changed by someone else. The latest version is loaded; try again.', 'webora-blocks' ),
			array(
				'status' => 409,
				'preset' => $preset,
			)
		);
	}
}
