<?php
/**
 * Front-end script of the "Load more" pagination.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Core;

use const Webora\Blocks\PLUGIN_DIR;
use const Webora\Blocks\PLUGIN_FILE;

defined( 'ABSPATH' ) || exit;

/**
 * Loads the "Load more" script only when a rendered Loop Builder uses it.
 */
final class LoopMoreAssets {

	const HANDLE = 'webora-blocks-loop-more';

	/**
	 * Enqueues the script once per request.
	 */
	public static function enqueue(): void {
		if ( wp_script_is( self::HANDLE, 'enqueued' ) ) {
			return;
		}
		$file = PLUGIN_DIR . '/build/loop-more/index.asset.php';
		if ( ! file_exists( $file ) ) {
			return;
		}
		$asset = require $file;
		wp_enqueue_script(
			self::HANDLE,
			plugins_url( 'build/loop-more/index.js', PLUGIN_FILE ),
			$asset['dependencies'],
			$asset['version'],
			array( 'strategy' => 'defer' )
		);
	}
}
