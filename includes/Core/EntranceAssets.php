<?php
/**
 * Front-end assets of entrance animations.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Core;

use const Webora\Blocks\PLUGIN_DIR;
use const Webora\Blocks\PLUGIN_FILE;

defined( 'ABSPATH' ) || exit;

/**
 * Loads the entrance script and styles only when a rendered block needs them.
 */
final class EntranceAssets {

	const HANDLE = 'webora-blocks-entrance';

	/**
	 * Enqueues the script and styles once per request. Called by the renderer.
	 */
	public static function enqueue(): void {
		if ( wp_script_is( self::HANDLE, 'enqueued' ) ) {
			return;
		}
		$asset = self::asset();
		if ( null === $asset ) {
			return;
		}
		wp_enqueue_script(
			self::HANDLE,
			plugins_url( 'build/entrance/index.js', PLUGIN_FILE ),
			$asset['dependencies'],
			$asset['version'],
			array( 'strategy' => 'defer' )
		);
		self::enqueue_style( $asset );
	}

	/**
	 * Keyframes for the editor preview, in the editor iframe only. Blocks are
	 * never hidden there: the hiding class is added only when rendering.
	 */
	public static function enqueue_editor(): void {
		if ( ! is_admin() ) {
			return;
		}
		$asset = self::asset();
		if ( null !== $asset ) {
			self::enqueue_style( $asset );
		}
	}

	/**
	 * Build asset data, or null before the first build.
	 */
	private static function asset(): ?array {
		$file = PLUGIN_DIR . '/build/entrance/index.asset.php';
		return file_exists( $file ) ? require $file : null;
	}

	/**
	 * Enqueues the stylesheet.
	 *
	 * @param array $asset Build asset data.
	 */
	private static function enqueue_style( array $asset ): void {
		wp_enqueue_style(
			self::HANDLE,
			plugins_url( 'build/entrance/style-index.css', PLUGIN_FILE ),
			array(),
			$asset['version']
		);
	}
}
