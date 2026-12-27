<?php
/**
 * WP-CLI commands for design files.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignTransfer;

defined( 'ABSPATH' ) || exit;

/**
 * Exports and imports design tokens, style presets, breakpoints and custom icons.
 *
 * Uses the file format, rules and limits of Webora Blocks → Import & Export.
 */
final class Cli {

	const FIELDS = array( 'key', 'status', 'action', 'name', 'note' );

	const JSON_FLAGS = JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;

	/**
	 * Exports the design file.
	 *
	 * WP-CLI reads --no-<flag> as <flag>=false, so the flags are declared
	 * without "no-".
	 *
	 * ## OPTIONS
	 *
	 * [<file>]
	 * : Where to write the file. Prints it when left out.
	 *
	 * [--tokens]
	 * : Include the design tokens (default). Leave them out with --no-tokens.
	 *
	 * [--presets]
	 * : Include the style presets (default). Leave them out with --no-presets.
	 *
	 * [--breakpoints]
	 * : Include the breakpoints (default). Leave them out with --no-breakpoints.
	 *
	 * [--icons]
	 * : Include the custom icons (default). Leave them out with --no-icons.
	 *
	 * [--force]
	 * : Overwrite an existing file.
	 *
	 * ## EXAMPLES
	 *
	 *     wp webora-blocks design export design.json
	 *     wp webora-blocks design export --no-presets > tokens.json
	 *
	 * @param array $args       Positional arguments.
	 * @param array $assoc_args Flags.
	 */
	public function export( $args, $assoc_args ): void {
		$tokens      = (bool) ( $assoc_args['tokens'] ?? true );
		$presets     = (bool) ( $assoc_args['presets'] ?? true );
		$breakpoints = (bool) ( $assoc_args['breakpoints'] ?? true );
		$icons       = (bool) ( $assoc_args['icons'] ?? true );
		if ( ! $tokens && ! $presets && ! $breakpoints && ! $icons ) {
			\WP_CLI::error( 'Nothing to export: leave out --no-tokens, --no-presets, --no-breakpoints or --no-icons.' );
		}
		$data = Exporter::export( $tokens, $presets, $breakpoints, $icons );
		$json = (string) wp_json_encode( $data, self::JSON_FLAGS );
		$file = (string) ( $args[0] ?? '' );
		if ( '' === $file ) {
			\WP_CLI::line( $json );
			return;
		}
		if ( file_exists( $file ) && empty( $assoc_args['force'] ) ) {
			\WP_CLI::error( sprintf( '%s exists. Use --force to overwrite it.', $file ) );
		}
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- WP-CLI writes a local file.
		if ( false === file_put_contents( $file, $json . "\n" ) ) {
			\WP_CLI::error( sprintf( 'Cannot write %s.', $file ) );
		}
		$count = 0;
		foreach ( (array) ( $data['tokens'] ?? array() ) as $list ) {
			$count += count( (array) $list );
		}
		\WP_CLI::success( sprintf( 'Exported %1$d tokens, %2$d presets and %3$d custom icons to %4$s.', $count, count( $data['presets'] ?? array() ), count( $data['icons'] ?? array() ), $file ) );
	}

	/**
	 * Imports a design file.
	 *
	 * New items are added and existing ones are kept unless
	 * --conflicts=replace; nothing is deleted.
	 *
	 * ## OPTIONS
	 *
	 * <file>
	 * : Design file, or - to read STDIN.
	 *
	 * [--dry-run]
	 * : Show what would change and write nothing.
	 *
	 * [--new=<action>]
	 * : What to do with items the site does not have.
	 * ---
	 * default: add
	 * options:
	 *   - add
	 *   - skip
	 * ---
	 *
	 * [--conflicts=<action>]
	 * : What to do with items that differ from the site.
	 * ---
	 * default: keep
	 * options:
	 *   - keep
	 *   - replace
	 * ---
	 *
	 * [--format=<format>]
	 * : How to show the preview.
	 * ---
	 * default: table
	 * options:
	 *   - table
	 *   - json
	 * ---
	 *
	 * [--yes]
	 * : Do not ask for confirmation.
	 *
	 * ## EXAMPLES
	 *
	 *     wp webora-blocks design import design.json --dry-run
	 *     wp webora-blocks design import design.json --conflicts=replace --yes
	 *
	 * @param array $args       Positional arguments.
	 * @param array $assoc_args Flags.
	 */
	public function import( $args, $assoc_args ): void {
		$data = self::read_file( (string) ( $args[0] ?? '' ) );
		if ( is_wp_error( $data ) ) {
			self::fail( $data );
		}
		$preview = Importer::preview( $data );
		if ( is_wp_error( $preview ) ) {
			self::fail( $preview );
		}
		$new       = $assoc_args['new'] ?? 'add';
		$conflicts = $assoc_args['conflicts'] ?? 'keep';
		$decisions = self::decisions(
			$preview,
			'skip' === $new ? 'skip' : 'add',
			'replace' === $conflicts ? 'replace' : 'keep'
		);
		// Final ids, names and limits depend on the decisions.
		$preview = Importer::preview( $data, $decisions );
		if ( is_wp_error( $preview ) ) {
			self::fail( $preview );
		}

		if ( 'json' === ( $assoc_args['format'] ?? 'table' ) ) {
			\WP_CLI::line( (string) wp_json_encode( $preview, self::JSON_FLAGS ) );
		} else {
			\WP_CLI\Utils\format_items( 'table', self::rows( $preview ), self::FIELDS );
			foreach ( array_merge( $preview['warnings'], array_values( $preview['limits'] ) ) as $warning ) {
				\WP_CLI::warning( $warning );
			}
			$summary = array();
			foreach ( $preview['summary'] as $name => $count ) {
				$summary[] = $name . ': ' . $count;
			}
			\WP_CLI::log( implode( ', ', $summary ) );
		}
		if ( ! empty( $assoc_args['dry-run'] ) ) {
			return;
		}
		$count = $preview['summary']['add'] + $preview['summary']['replace'];
		if ( 0 === $count ) {
			\WP_CLI::success( 'Nothing to import.' );
			return;
		}
		if ( empty( $assoc_args['yes'] ) ) {
			\WP_CLI::confirm( sprintf( 'Import %d items?', $count ) );
		}
		self::apply( $data, $decisions, (string) $preview['base'] );
	}

	/**
	 * Imports with the decisions; fails when the design changed after the
	 * preview the base fingerprint comes from.
	 *
	 * @param array  $data      Decoded design file.
	 * @param array  $decisions Decisions keyed by item key.
	 * @param string $base      Fingerprint from the preview.
	 */
	public static function apply( array $data, array $decisions, string $base ): void {
		$result = Importer::import( $data, $decisions, $base );
		if ( is_wp_error( $result ) ) {
			self::fail( $result );
		}
		\WP_CLI::success( sprintf( 'Imported: %1$d added, %2$d replaced.', $result['summary']['add'], $result['summary']['replace'] ) );
	}

	/**
	 * Decisions for every new and conflicting item of a preview.
	 *
	 * @param array  $preview   Result of Importer::preview().
	 * @param string $add       add or skip, for new items.
	 * @param string $conflicts keep or replace, for conflicts.
	 * @return array<string, string> Decisions keyed by item key.
	 */
	public static function decisions( array $preview, string $add, string $conflicts ): array {
		$decisions = array();
		foreach ( array_merge( $preview['tokens'], $preview['presets'], $preview['breakpoints'] ?? array(), $preview['icons'] ?? array() ) as $item ) {
			if ( 'new' === $item['status'] ) {
				$decisions[ $item['key'] ] = $add;
			} elseif ( 'conflict' === $item['status'] ) {
				$decisions[ $item['key'] ] = $conflicts;
			}
		}
		return $decisions;
	}

	/**
	 * Table rows of a preview.
	 *
	 * @param array $preview Result of Importer::preview().
	 * @return array[] Rows with the FIELDS keys.
	 */
	public static function rows( array $preview ): array {
		$rows = array();
		foreach ( array_merge( $preview['tokens'], $preview['presets'], $preview['breakpoints'] ?? array(), $preview['icons'] ?? array() ) as $item ) {
			$note = implode( '; ', $item['errors'] ?? array() );
			if ( '' === $note && isset( $item['finalId'] ) && $item['finalId'] !== $item['id'] ) {
				$note = 'id: ' . $item['finalId'];
			}
			$rows[] = array(
				'key'    => $item['key'],
				'status' => $item['status'],
				'action' => $item['decision'] ?? '',
				'name'   => $item['finalName'] ?? $item['name'] ?? '',
				'note'   => $note,
			);
		}
		return $rows;
	}

	/**
	 * Reads and decodes a design file.
	 *
	 * @param string $path File path, or - for STDIN.
	 * @return array|\WP_Error Decoded file.
	 */
	public static function read_file( string $path ) {
		if ( '-' !== $path && ( '' === $path || ! is_file( $path ) || ! is_readable( $path ) ) ) {
			return new \WP_Error( 'webora_cli_no_file', sprintf( 'Cannot read %s.', $path ) );
		}
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- WP-CLI reads a local file.
		$json = file_get_contents( '-' === $path ? 'php://stdin' : $path, false, null, 0, Importer::MAX_BYTES + 1 );
		if ( false === $json ) {
			return new \WP_Error( 'webora_cli_no_file', sprintf( 'Cannot read %s.', $path ) );
		}
		if ( strlen( $json ) > Importer::MAX_BYTES ) {
			return new \WP_Error( 'webora_import_too_large', __( 'The design file is larger than 5 MB.', 'webora-blocks' ) );
		}
		$data = json_decode( $json, true );
		if ( ! is_array( $data ) ) {
			return new \WP_Error(
				'webora_import_invalid_file',
				__( 'The design file cannot be imported.', 'webora-blocks' ),
				array( 'errors' => array( 'The file is not valid JSON.' ) )
			);
		}
		return $data;
	}

	/**
	 * Stops with the message of an error and its reasons.
	 *
	 * @param \WP_Error $error Error.
	 */
	private static function fail( \WP_Error $error ): void {
		$data    = $error->get_error_data();
		$reasons = is_array( $data ) && isset( $data['errors'] ) ? array_map( 'strval', array_values( (array) $data['errors'] ) ) : array();
		\WP_CLI::error( trim( $error->get_error_message() . ' ' . implode( ' ', $reasons ) ) );
	}
}
