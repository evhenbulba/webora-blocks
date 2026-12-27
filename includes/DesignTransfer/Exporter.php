<?php
/**
 * Design export.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\DesignTransfer;

use Webora\Blocks\DesignSystem\Breakpoints;
use Webora\Blocks\DesignSystem\Tokens;
use Webora\Blocks\Icons\CustomIcons;
use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StylePresets\Presets;

defined( 'ABSPATH' ) || exit;

/**
 * Builds a design file: tokens, presets, breakpoints and custom icons without revisions or prefixes.
 */
final class Exporter {

	/**
	 * Design file of this site.
	 *
	 * @param bool $tokens      Whether to include design tokens.
	 * @param bool $presets     Whether to include style presets.
	 * @param bool $breakpoints Whether to include the breakpoints.
	 * @param bool $icons       Whether to include the custom icons.
	 */
	public static function export( bool $tokens = true, bool $presets = true, bool $breakpoints = true, bool $icons = true ): array {
		$file = array(
			'format'        => Importer::FORMAT,
			'version'       => Importer::VERSION,
			'exportedAt'    => gmdate( 'Y-m-d\TH:i:s\Z' ),
			'site'          => home_url(),
			'schemaVersion' => (int) Schema::get()['version'],
		);
		if ( $tokens ) {
			$file['tokens'] = Tokens::get()['tokens'];
		}
		if ( $breakpoints ) {
			$file['breakpoints'] = array_intersect_key( Breakpoints::get(), Breakpoints::DEFAULTS );
		}
		if ( $presets ) {
			$file['presets'] = array_map(
				static function ( array $preset ): array {
					return array(
						'id'    => $preset['id'],
						'name'  => $preset['name'],
						'block' => $preset['block'],
						'style' => $preset['style'],
					);
				},
				Presets::all()
			);
		}
		if ( $icons ) {
			$file['icons'] = array_map(
				static function ( array $icon ): array {
					return array_intersect_key( $icon, array_flip( array( 'slug', 'label', 'viewBox', 'mode', 'stroke', 'nodes' ) ) );
				},
				CustomIcons::all()
			);
		}
		return $file;
	}
}
